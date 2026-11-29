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

enum class ChdMode(val labelRes: Int, val hintRes: Int) {
    CHD(R.string.fchd_mode_chd, R.string.fchd_hint_chd),
    ISO(R.string.fchd_mode_iso, R.string.fchd_hint_iso),
    CSO(R.string.fchd_mode_cso, R.string.fchd_hint_cso),
    BIN_CUE(R.string.fchd_mode_extract_cue, R.string.fchd_hint_cue),
    UNPACK(R.string.fchd_mode_unpack, R.string.fchd_hint_unpack),
    PACK(R.string.fchd_mode_pack, R.string.fchd_hint_pack),
    VERIFY(R.string.fchd_mode_verify, R.string.fchd_hint_verify),
    MAKE_CUE(R.string.fchd_mode_make_cue, R.string.fchd_hint_make_cue)
}

private data class PickedFile(val uri: Uri, val name: String, val size: Long)

private class ChdState {
    var mode by mutableStateOf(ChdMode.CHD)
    val files = mutableStateListOf<PickedFile>()
    var folderUri by mutableStateOf<Uri?>(null)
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
    val pickFolder = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->
        if (uri != null) { s.folderUri = uri; s.files.clear() }
    }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        GlassSurface {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(R.string.chd_engine), style = MaterialTheme.typography.titleMedium)
                Text(stringResource(R.string.chd_engine_fastchd))
                Text(stringResource(R.string.fchd_profile2_note), style = MaterialTheme.typography.bodySmall)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ChdMode.entries.forEach { m ->
                        FilterChip(
                            selected = s.mode == m,
                            onClick = { s.mode = m; s.report = null; s.outputs.clear() },
                            label = { Text(stringResource(m.labelRes)) }
                        )
                    }
                }
                Text(stringResource(s.mode.hintRes), style = MaterialTheme.typography.bodySmall)
            }
        }

        GlassSurface {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (s.mode == ChdMode.PACK) {
                        Button(onClick = { pickFolder.launch(null) }) { Text(stringResource(R.string.fchd_pick_folder)) }
                    } else {
                        Button(onClick = { pickFiles.launch(arrayOf("*/*")) }) { Text(stringResource(R.string.btn_browse)) }
                    }
                    if (s.files.isNotEmpty() || s.folderUri != null) {
                        OutlinedButton(onClick = { s.files.clear(); s.folderUri = null; s.outputs.clear() }) {
                            Text(stringResource(R.string.btn_clear))
                        }
                    }
                }
                s.folderUri?.let {
                    Text("${stringResource(R.string.fchd_source_folder)}: ${it.lastPathSegment ?: "pasta"}")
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

        val canRun = !s.running && (if (s.mode == ChdMode.PACK) s.folderUri != null else s.files.isNotEmpty())
        Button(modifier = Modifier.fillMaxWidth(), enabled = canRun, onClick = { startBatch(ctx, scope, s) }) {
            Text(stringResource(R.string.btn_run))
        }

        s.outputs.forEach { out ->
            TextButton(onClick = { UriTools.shareFile(ctx, out) }) { Text("Compartilhar: ${out.name}") }
        }
    }

    s.report?.let { report ->
        AlertDialog(
            onDismissRequest = { s.report = null },
            confirmButton = { TextButton(onClick = { s.report = null }) { Text("OK") } },
            title = { Text(stringResource(R.string.fchd_report)) },
            text = { Text(report) }
        )
    }
}

private fun startBatch(ctx: Context, scope: CoroutineScope, s: ChdState) {
    scope.launch {
        s.running = true; s.progress = 0f; s.outputs.clear()
        try {
            if (s.mode == ChdMode.PACK) runPack(ctx, s) else s.files.forEach { f -> runOne(ctx, s, f) }
            s.status = ctx.getString(R.string.state_done)
        } catch (t: Throwable) {
            s.status = "${ctx.getString(R.string.state_failed)}: ${t.message}"
            s.report = t.message
        } finally { s.running = false }
    }
}

private suspend fun runPack(ctx: Context, s: ChdState) {
    val tree = s.folderUri ?: return
    val local = UriTools.copyTreeToFiles(ctx, tree, "fastchd/pack_src")
    val outDir = UriTools.ensureWorkDir(ctx, "fastchd/out")
    val leaf = tree.lastPathSegment ?: "rom"
    val outFile = File(outDir, "$leaf.chd")
    if (callNative(s, local.absolutePath, outFile.absolutePath, null, FastchdNative.CMD_PACK) == FastchdNative.OK
        && outFile.exists()
    ) s.outputs.add(outFile)
}

private suspend fun runOne(ctx: Context, s: ChdState, f: PickedFile) {
    val direct = resolveRealFile(f.uri)
    val canDirect = direct != null && direct.exists() && direct.canRead() &&
        (direct.parentFile?.canWrite() == true)
    val local = if (canDirect) direct!! else UriTools.copyUriToFiles(ctx, f.uri, "fastchd/in", f.name)
    val outDir = if (canDirect) local.parentFile!! else UriTools.ensureWorkDir(ctx, "fastchd/out")
    val base = f.name.substringBeforeLast('.')

    when (s.mode) {
        ChdMode.CHD -> {
            val outFile = File(outDir, "$base.chd")
            if (callNative(s, local.absolutePath, outFile.absolutePath, null, FastchdNative.CMD_CONVERT) == FastchdNative.OK &&
                outFile.exists()
            ) s.outputs.add(outFile)
        }
        ChdMode.ISO -> {
            val outFile = File(outDir, "$base.iso")
            if (callNative(s, local.absolutePath, outFile.absolutePath, null, FastchdNative.CMD_CONVERT) == FastchdNative.OK &&
                outFile.exists()
            ) s.outputs.add(outFile)
        }
        ChdMode.CSO -> {
            val outFile = File(outDir, "$base.cso")
            if (callNative(s, local.absolutePath, outFile.absolutePath, null, FastchdNative.CMD_CONVERT) == FastchdNative.OK &&
                outFile.exists()
            ) s.outputs.add(outFile)
        }
        ChdMode.BIN_CUE -> {
            val outCue = File(outDir, "$base.cue")
            if (callNative(s, local.absolutePath, outCue.absolutePath, null, FastchdNative.CMD_EXTRACT_CUE) == FastchdNative.OK) {
                if (outCue.exists()) s.outputs.add(outCue)
                File(outDir, "$base.bin").takeIf { it.exists() }?.let { s.outputs.add(it) }
            }
        }
        ChdMode.UNPACK -> {
            val dir = File(outDir, base).apply { deleteRecursively(); mkdirs() }
            if (callNative(s, local.absolutePath, dir.absolutePath, null, FastchdNative.CMD_UNPACK) == FastchdNative.OK) {
                UriTools.walkFiles(dir).forEach { s.outputs.add(it) }
            }
        }
        ChdMode.VERIFY -> {
            callNative(s, local.absolutePath, local.absolutePath, null, FastchdNative.CMD_VERIFY)
        }
        ChdMode.MAKE_CUE -> {
            val rc = callNative(s, local.absolutePath, local.absolutePath, null, FastchdNative.CMD_MAKE_CUE)
            if (rc == FastchdNative.OK) {
                val siblingCue = File(local.parentFile ?: outDir, "$base.cue")
                if (siblingCue.exists()) {
                    val dst = if (canDirect) siblingCue else UriTools.copyToDir(siblingCue, outDir)
                    s.outputs.add(dst)
                }
            }
        }
        ChdMode.PACK -> return
    }
}

private suspend fun callNative(
    s: ChdState,
    inPath: String,
    outPath: String,
    aux: String?,
    cmd: Int
): Int = withContext(Dispatchers.IO) {
    val msg = ByteArray(8192)
    val job = launch(Dispatchers.IO) {
        while (isActive && s.running) {
            s.progress = FastchdNative.nativeGetProgress() / 1000f
            delay(120)
        }
    }
    // Perfil 2 Fast fixo: todos os núcleos, LZMA rápido, sem SHA-1 (evita a segunda leitura do disco).
    val rc = FastchdNative.nativeRun(
        inPath, outPath, aux,
        IntArray(1), IntArray(1),
        cmd, FastchdNative.DVD_AUTO, 2, 0, 0L, 0, 0,
        FastchdNative.CODEC_LZMA, 3, 1, 1, 0, "", msg
    )
    job.cancel()
    s.progress = if (rc == FastchdNative.CANCELLED) 0f else 1f
    val text = String(msg, Charsets.UTF_8).trimEnd('\u0000')
    if (text.isNotBlank()) s.report = text
    rc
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
