package com.yasome.finalrom.chd

import android.content.Context
import android.net.Uri
import android.os.Environment
import android.provider.DocumentsContract
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.yasome.finalrom.R
import com.yasome.finalrom.ui.GlassSurface
import kotlinx.coroutines.*
import java.io.File

enum class ChdMode(val labelRes: Int) {
    CONVERT(R.string.fchd_mode_convert),
    EXTRACT(R.string.fchd_mode_extract_cue),
    MAKE_CUE(R.string.fchd_mode_make_cue)
}

private data class PickedFile(val uri: Uri, val name: String, val size: Long)

private class ChdState {
    var mode by mutableStateOf(ChdMode.CONVERT)
    val files = mutableStateListOf<PickedFile>()
    var running by mutableStateOf(false)
    var progress by mutableFloatStateOf(0f)
    var status by mutableStateOf("")
    var report by mutableStateOf<String?>(null)
    val outputs = mutableStateListOf<File>()
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ChdScreen() {
    val ctx = LocalContext.current
    val s = remember { ChdState() }
    val scope = rememberCoroutineScope()
    val pickFiles = rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        uris?.forEach { uri ->
            val name = queryName(ctx, uri)
            val size = querySize(ctx, uri)
            if (s.files.none { it.uri == uri }) s.files.add(PickedFile(uri, name, size))
        }
    }
    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        GlassSurface {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(R.string.chd_engine), style = MaterialTheme.typography.titleMedium)
                Text(stringResource(R.string.chd_engine_fastchd))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ChdMode.entries.forEach { m ->
                        FilterChip(selected = s.mode == m, onClick = { s.mode = m; s.report = null }, label = { Text(stringResource(m.labelRes)) })
                    }
                }
                Text("PS1/PS2 CD: selecione o .cue com os .bin ou use Gerar .cue para .bin solto.", style = MaterialTheme.typography.bodySmall)
            }
        }
        GlassSurface {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { pickFiles.launch(arrayOf("*/*")) }) { Text(stringResource(R.string.btn_browse)) }
                    if (s.files.isNotEmpty()) OutlinedButton(onClick = { s.files.clear(); s.outputs.clear() }) { Text(stringResource(R.string.btn_clear)) }
                }
                s.files.forEach { f ->
                    Card(Modifier.fillMaxWidth()) {
                        Row(Modifier.padding(horizontal = 10.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text("${f.name} (${formatBytes(f.size)})", Modifier.weight(1f))
                            TextButton(onClick = { s.files.remove(f) }) { Text("×") }
                        }
                    }
                }
            }
        }
        if (s.running) {
            LinearProgressIndicator(progress = { s.progress }, modifier = Modifier.fillMaxWidth())
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(s.status.ifEmpty { stringResource(R.string.state_running) }, Modifier.weight(1f))
                OutlinedButton(onClick = { FastchdNative.nativeRequestCancel() }) { Text(stringResource(R.string.btn_cancel)) }
            }
        }
        Button(modifier = Modifier.fillMaxWidth(), enabled = !s.running && s.files.isNotEmpty(), onClick = { startBatch(ctx, scope, s) }) {
            Text(stringResource(R.string.btn_run))
        }
        s.outputs.forEach { out -> TextButton(onClick = { UriTools.shareFile(ctx, out) }) { Text("Compartilhar: ${out.name}") } }
    }
    s.report?.let { report ->
        AlertDialog(onDismissRequest = { s.report = null }, confirmButton = { TextButton(onClick = { s.report = null }) { Text("OK") } }, title = { Text(stringResource(R.string.fchd_report)) }, text = { Text(report) })
    }
}
private fun startBatch(ctx: Context, scope: CoroutineScope, s: ChdState) {
    scope.launch {
        s.running = true; s.progress = 0f; s.outputs.clear()
        try {
            val toProcess = if (s.mode == ChdMode.CONVERT && s.files.any { it.name.endsWith(".cue", true) }) {
                s.files.filterNot { it.name.endsWith(".bin", true) }
            } else s.files.toList()
            toProcess.forEach { f -> runOne(ctx, s, f) }
            s.status = ctx.getString(R.string.state_done)
        } catch (t: Throwable) {
            s.status = "${ctx.getString(R.string.state_failed)}: ${t.message}"; s.report = t.message
        } finally { s.running = false }
    }
}

private fun resolveRealFile(uri: Uri): File? {
    if (uri.scheme == "file") return uri.path?.let { File(it) }
    val docId = runCatching { DocumentsContract.getDocumentId(uri) }.getOrNull() ?: return null
    val idx = docId.indexOf(':')
    if (idx < 0) return null
    val type = docId.substring(0, idx); val rel = docId.substring(idx + 1)
    val base = if (type.equals("primary", true)) Environment.getExternalStorageDirectory() else File("/storage/$type")
    val c = if (rel.isEmpty()) base else File(base, rel)
    return if (c.exists()) c else null
}

private suspend fun runOne(ctx: Context, s: ChdState, f: PickedFile) {
    val direct = resolveRealFile(f.uri)
    val canDirect = direct != null && direct.exists() && direct.canRead() && (direct.parentFile?.canWrite() == true)
    val local = if (canDirect) direct!! else UriTools.copyUriToFiles(ctx, f.uri, "fastchd/in", f.name)
    val outDir = if (canDirect) local.parentFile!! else UriTools.ensureWorkDir(ctx, "fastchd/out")
    val base = f.name.substringBeforeLast('.')
    val ext = f.name.substringAfterLast('.', "").lowercase()
    when (s.mode) {
        ChdMode.MAKE_CUE -> if (callNative(s, local.absolutePath, local.absolutePath, null, FastchdNative.CMD_MAKE_CUE) == FastchdNative.OK) {
            File(outDir, "$base.cue").takeIf { it.exists() }?.let { s.outputs.add(it) }
        }
        ChdMode.EXTRACT -> {
            val outCue = File(outDir, "$base.cue")
            if (callNative(s, local.absolutePath, outCue.absolutePath, null, FastchdNative.CMD_EXTRACT_CUE) == FastchdNative.OK) {
                if (outCue.exists()) s.outputs.add(outCue)
                File(outDir, "$base.bin").takeIf { it.exists() }?.let { s.outputs.add(it) }
            }
        }
        ChdMode.CONVERT -> {
            val isChd = ext == "chd"
            val outFile = if (isChd) File(outDir, "$base.cue") else File(outDir, "$base.chd")
            if (callNative(s, local.absolutePath, outFile.absolutePath, null, if (isChd) FastchdNative.CMD_EXTRACT_CUE else FastchdNative.CMD_CREATE_CHD) == FastchdNative.OK) {
                if (outFile.exists()) s.outputs.add(outFile)
                if (isChd) File(outDir, "$base.bin").takeIf { it.exists() && s.outputs.none { o -> o.absolutePath == it.absolutePath } }?.let { s.outputs.add(it) }
            }
        }
    }
}

private suspend fun callNative(s: ChdState, inPath: String, outPath: String, aux: String?, cmd: Int): Int = withContext(Dispatchers.IO) {
    val msg = ByteArray(8192)
    val job = launch(Dispatchers.IO) { while (isActive && s.running) { s.progress = FastchdNative.nativeGetProgress() / 1000f; delay(120) } }
    val rc = FastchdNative.nativeRun(inPath, outPath, aux, IntArray(1), IntArray(1), cmd, FastchdNative.DVD_AUTO, 2, 0, 0L, 0, 0, FastchdNative.CODEC_LZMA, 3, 1, 1, 0, "", msg)
    job.cancel()
    s.progress = if (rc == FastchdNative.CANCELLED) 0f else 1f
    val text = String(msg, Charsets.UTF_8).trimEnd('\u0000')
    if (text.isNotBlank()) s.report = text
    rc
}

private fun queryName(ctx: Context, uri: Uri): String =
    ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
        val idx = c.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
        if (idx >= 0 && c.moveToFirst()) c.getString(idx) else uri.lastPathSegment ?: "rom"
    } ?: (uri.lastPathSegment ?: "rom")

private fun querySize(ctx: Context, uri: Uri): Long =
    ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
        val idx = c.getColumnIndex(android.provider.OpenableColumns.SIZE)
        if (idx >= 0 && c.moveToFirst()) c.getLong(idx) else 0L
    } ?: 0L

private fun formatBytes(b: Long): String = when {
    b <= 0L -> "?"
    b < 1024L -> "$b B"
    b < 1024L * 1024L -> "${b / 1024L} KB"
    b < 1024L * 1024L * 1024L -> String.format("%.1f MB", b / (1024.0 * 1024.0))
    else -> String.format("%.2f GB", b / (1024.0 * 1024.0 * 1024.0))
}
