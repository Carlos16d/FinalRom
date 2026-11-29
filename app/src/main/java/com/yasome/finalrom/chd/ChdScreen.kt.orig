package com.yasome.finalrom.chd

import android.content.Context
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.yasome.finalrom.R
import com.yasome.finalrom.ui.GlassSurface
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File

enum class ChdMode(val labelRes: Int) {
    CONVERT(R.string.fchd_mode_convert),
    VERIFY(R.string.fchd_mode_verify),
    UNPACK(R.string.fchd_mode_unpack),
    PACK(R.string.fchd_mode_pack)
}

private data class PickedFile(val uri: Uri, val name: String, val size: Long)

private class ChdState {
    var mode by mutableStateOf(ChdMode.CONVERT)
    var profile by mutableIntStateOf(3)
    var threads by mutableStateOf("0")
    var maxMiB by mutableStateOf("0")
    var hunk by mutableStateOf("0")
    var zstdLevel by mutableStateOf("3")
    var codec by mutableIntStateOf(FastchdNative.CODEC_LZMA)
    var platform by mutableStateOf("")
    var ensure by mutableStateOf(true)
    var gate by mutableStateOf(true)
    var dedup by mutableStateOf(true)
    var sha1 by mutableStateOf(true)
    val files = mutableStateListOf<PickedFile>()
    var folderUri by mutableStateOf<Uri?>(null)
    var running by mutableStateOf(false)
    var progress by mutableFloatStateOf(0f)
    var status by mutableStateOf("")
    var report by mutableStateOf<String?>(null)
    val outputs = mutableStateListOf<File>()
    var cancelFlag = IntArray(1)
    var progressCell = IntArray(1)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChdScreen() {
    val ctx = LocalContext.current
    val s = remember { ChdState() }
    val scope = rememberCoroutineScope()

    val pickFiles = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenMultipleDocuments()
    ) { uris ->
        uris?.forEach { uri ->
            val name = queryName(ctx, uri)
            val size = querySize(ctx, uri)
            if (s.files.none { it.uri == uri }) s.files.add(PickedFile(uri, name, size))
        }
    }
    val pickFolder = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocumentTree()
    ) { uri -> if (uri != null) s.folderUri = uri }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        GlassSurface {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(R.string.chd_engine), style = androidx.compose.material3.MaterialTheme.typography.titleMedium)
                Text(stringResource(R.string.chd_engine_fastchd))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ChdMode.entries.forEach { m ->
                        FilterChip(
                            selected = s.mode == m,
                            onClick = { s.mode = m; s.report = null },
                            label = { Text(stringResource(m.labelRes)) }
                        )
                    }
                }
            }
        }

        GlassSurface {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(R.string.fchd_profile), style = androidx.compose.material3.MaterialTheme.typography.titleMedium)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(1 to "1 Turbo", 2 to "2 Fast", 3 to "3 Balanced", 4 to "4 Max").forEach { (p, label) ->
                        FilterChip(selected = s.profile == p, onClick = { s.profile = p }, label = { Text(label) })
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = s.threads,
                        onValueChange = { s.threads = it.filter(Char::isDigit) },
                        label = { Text(stringResource(R.string.fchd_threads)) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.width(140.dp)
                    )
                    OutlinedTextField(
                        value = s.maxMiB,
                        onValueChange = { s.maxMiB = it.filter(Char::isDigit) },
                        label = { Text(stringResource(R.string.fchd_max_size)) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.width(160.dp)
                    )
                }
                OutlinedTextField(
                    value = s.hunk,
                    onValueChange = { s.hunk = it.filter(Char::isDigit) },
                    label = { Text(stringResource(R.string.fchd_hunk)) },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    FilterChip(s.codec == FastchdNative.CODEC_LZMA, { s.codec = FastchdNative.CODEC_LZMA }, { Text("LZMA") })
                    Spacer(Modifier.width(8.dp))
                    FilterChip(s.codec == FastchdNative.CODEC_ZSTD, { s.codec = FastchdNative.CODEC_ZSTD }, { Text("Zstd") })
                    Spacer(Modifier.width(8.dp))
                    OutlinedTextField(
                        value = s.zstdLevel,
                        onValueChange = { s.zstdLevel = it.filter(Char::isDigit) },
                        label = { Text("Zstd level") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.width(110.dp)
                    )
                }
                PlatformSelector(s)
                ToggleRow(stringResource(R.string.fchd_ensure), s.ensure) { s.ensure = it }
                ToggleRow(stringResource(R.string.fchd_gate), s.gate) { s.gate = it }
                ToggleRow(stringResource(R.string.fchd_dedup), s.dedup) { s.dedup = it }
                ToggleRow(stringResource(R.string.fchd_sha1), s.sha1) { s.sha1 = it }
            }
        }

        GlassSurface {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (s.mode == ChdMode.PACK) {
                        Button(onClick = { pickFolder.launch(arrayOf("*/*")) }) {
                            Text(stringResource(R.string.fchd_source_folder))
                        }
                    } else {
                        Button(onClick = { pickFiles.launch(arrayOf("*/*")) }) {
                            Text(stringResource(R.string.btn_browse))
                        }
                    }
                    OutlinedButton(onClick = { s.files.clear(); s.folderUri = null; s.outputs.clear() }) {
                        Text(stringResource(R.string.btn_clear))
                    }
                }
                s.folderUri?.let { Text("${stringResource(R.string.fchd_source_folder)}: ${it.lastPathSegment ?: "pasta"}") }
                LazyColumn(modifier = Modifier.height(180.dp)) {
                    items(s.files) { f ->
                        Card(Modifier.fillMaxWidth().padding(vertical = 2.dp)) {
                            Text(f.name, modifier = Modifier.padding(8.dp), maxLines = 1)
                        }
                    }
                }
                if (s.running) {
                    LinearProgressIndicator(progress = { s.progress }, modifier = Modifier.fillMaxWidth())
                    Text(s.status)
                    OutlinedButton(onClick = { s.cancelFlag[0] = 1 }) {
                        Text(stringResource(R.string.btn_cancel))
                    }
                } else {
                    Button(
                        onClick = { runJobs(ctx, s, scope) },
                        modifier = Modifier.fillMaxWidth(),
                        enabled = s.files.isNotEmpty() || s.folderUri != null
                    ) { Text(stringResource(R.string.btn_run)) }
                }
                s.outputs.forEach { out ->
                    TextButton(onClick = { UriTools.shareFile(ctx, out) }) {
                        Text("Compartilhar: ${out.name}")
                    }
                }
            }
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

@Composable
private fun PlatformSelector(s: ChdState) {
    var expanded by remember { mutableStateOf(false) }
    val options = listOf("" to stringResource(R.string.fchd_platform_auto),
        "psp" to stringResource(R.string.fchd_platform_psp),
        "ps2" to stringResource(R.string.fchd_platform_ps2))
    Box {
        OutlinedButton(onClick = { expanded = true }) {
            Text(options.firstOrNull { it.first == s.platform }?.second ?: "Auto")
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            options.forEach { (value, label) ->
                DropdownMenuItem(text = { Text(label) }, onClick = { s.platform = value; expanded = false })
            }
        }
    }
}

@Composable
private fun ToggleRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Checkbox(checked = checked, onCheckedChange = onChange)
        Text(label)
    }
}

private fun runJobs(ctx: Context, s: ChdState, scope: CoroutineScope) {
    scope.launch {
        s.running = true
        s.progress = 0f
        s.outputs.clear()
        s.cancelFlag = IntArray(1)
        s.progressCell = IntArray(1)
        try {
            when (s.mode) {
                ChdMode.PACK -> runPack(ctx, s)
                ChdMode.VERIFY -> s.files.forEach { runOne(ctx, s, it, FastchdNative.CMD_VERIFY) }
                ChdMode.UNPACK -> s.files.forEach { runOne(ctx, s, it, FastchdNative.CMD_UNPACK) }
                ChdMode.CONVERT -> s.files.forEach { f ->
                    val cmd = if (f.name.endsWith(".chd", true)) FastchdNative.CMD_EXTRACT_CUE
                    else FastchdNative.CMD_CREATE_CHD
                    runOne(ctx, s, f, cmd)
                }
            }
            s.status = ctx.getString(R.string.state_done)
        } catch (t: Throwable) {
            s.status = "${ctx.getString(R.string.state_failed)}: ${t.message}"
            s.report = t.message
        } finally {
            s.running = false
        }
    }
}

private suspend fun runPack(ctx: Context, s: ChdState) {
    val tree = s.folderUri ?: return
    val local = UriTools.copyTreeToFiles(ctx, tree, "fastchd/pack_src")
    val outDir = UriTools.ensureWorkDir(ctx, "fastchd/out")
    val outFile = File(outDir, (tree.lastPathSegment ?: "rom") + ".chd")
    val rc = callNative(ctx, s, local.absolutePath, outFile.absolutePath, null)
    if (rc == FastchdNative.OK) s.outputs.add(outFile)
}

private suspend fun runOne(ctx: Context, s: ChdState, f: PickedFile, cmd: Int) {
    val local = UriTools.copyUriToFiles(ctx, f.uri, "fastchd/in", f.name)
    val outDir = UriTools.ensureWorkDir(ctx, "fastchd/out")
    val base = f.name.substringBeforeLast('.')
    val (outPath, outFile) = when (cmd) {
        FastchdNative.CMD_CREATE_CHD -> {
            val f2 = File(outDir, "$base.chd"); f2.absolutePath to f2
        }
        FastchdNative.CMD_EXTRACT_CUE -> {
            val f2 = File(outDir, "$base.cue"); f2.absolutePath to f2
        }
        FastchdNative.CMD_UNPACK -> {
            val dir = File(outDir, base); dir.mkdirs(); dir.absolutePath to dir
        }
        FastchdNative.CMD_VERIFY -> local.absolutePath to null
        else -> { val f2 = File(outDir, "$base.chd"); f2.absolutePath to f2 }
    }
    val rc = callNative(ctx, s, local.absolutePath, outPath, null)
    if (rc == FastchdNative.OK && outFile != null && outFile.exists()) s.outputs.add(outFile)
}

private suspend fun callNative(
    ctx: Context, s: ChdState, inPath: String, outPath: String, aux: String?
): Int = withContext(Dispatchers.IO) {
    val msg = ByteArray(8192)
    val cmd = when (s.mode) {
        ChdMode.CONVERT -> if (inPath.endsWith(".chd", true)) FastchdNative.CMD_EXTRACT_CUE else FastchdNative.CMD_CREATE_CHD
        ChdMode.VERIFY -> FastchdNative.CMD_VERIFY
        ChdMode.UNPACK -> FastchdNative.CMD_UNPACK
        ChdMode.PACK -> FastchdNative.CMD_PACK
    }
    val job = launch(Dispatchers.IO) {
        while (isActive && s.running) {
            s.progress = s.progressCell[0] / 1000f
            delay(150)
        }
    }
    val rc = FastchdNative.nativeRun(
        inPath, outPath, aux,
        s.progressCell, s.cancelFlag,
        cmd, FastchdNative.DVD_AUTO, s.profile,
        s.threads.toIntOrNull() ?: 0,
        ((s.maxMiB.toLongOrNull() ?: 0L) * 1024L * 1024L),
        if (s.ensure) 1 else 0,
        s.hunk.toIntOrNull() ?: 0,
        s.codec, s.zstdLevel.toIntOrNull() ?: 3,
        if (s.gate) 1 else 0, if (s.dedup) 1 else 0, if (s.sha1) 1 else 0,
        s.platform, msg
    )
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
    } ?: uri.lastPathSegment ?: "rom"

private fun querySize(ctx: Context, uri: Uri): Long =
    ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
        val idx = c.getColumnIndex(android.provider.OpenableColumns.SIZE)
        if (idx >= 0 && c.moveToFirst()) c.getLong(idx) else 0L
    } ?: 0L
