package com.yasome.finalrom.patcher

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.yasome.finalrom.chd.UriTools
import com.yasome.finalrom.ui.GlassSurface
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File

@Composable
fun PatcherScreen() {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var romName by remember { mutableStateOf<String?>(null) }
    var patchName by remember { mutableStateOf<String?>(null) }
    var romBytes by remember { mutableStateOf<ByteArray?>(null) }
    var patchBytes by remember { mutableStateOf<ByteArray?>(null) }
    var result by remember { mutableStateOf<File?>(null) }
    var message by remember { mutableStateOf("") }

    val pickRom = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri ?: return@rememberLauncherForActivityResult
        scope.launch {
            val f = withContext(Dispatchers.IO) {
                UriTools.copyUriToFiles(ctx, uri, "patch/rom", uri.lastPathSegment ?: "rom")
            }
            romBytes = f.readBytes()
            romName = f.name
            result = null
        }
    }
    val pickPatch = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri ?: return@rememberLauncherForActivityResult
        scope.launch {
            val f = withContext(Dispatchers.IO) {
                UriTools.copyUriToFiles(ctx, uri, "patch/ips", uri.lastPathSegment ?: "patch.ips")
            }
            patchBytes = f.readBytes()
            patchName = f.name
            result = null
        }
    }

    GlassSurface(Modifier.fillMaxSize().padding(12.dp)) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Button(onClick = { pickRom.launch(arrayOf("*/*")) }) { Text("ROM base") }
            romName?.let { Text(it) }
            Button(onClick = { pickPatch.launch(arrayOf("*/*")) }) { Text("Patch IPS") }
            patchName?.let { Text(it) }
            Button(
                enabled = romBytes != null && patchBytes != null,
                onClick = {
                    scope.launch {
                        runCatching {
                            val patched = withContext(Dispatchers.IO) {
                                IpsPatcher.apply(romBytes!!, patchBytes!!)
                            }
                            val dir = File(ctx.filesDir, "patch/out").apply { mkdirs() }
                            val out = File(dir, (romName ?: "rom") + ".patched")
                            out.writeBytes(patched)
                            out
                        }.onSuccess { result = it; message = "Aplicado com sucesso" }
                            .onFailure { message = "Falha: ${it.message}" }
                    }
                }
            ) { Text("Aplicar IPS") }
            result?.let { f ->
                TextButton(onClick = { UriTools.shareFile(ctx, f) }) { Text("Compartilhar ${f.name}") }
            }
            if (message.isNotBlank()) Text(message)
            Text("UPS, BPS, APS, PPF, EBP, DPS e xdelta: aguardam codec nativo nesta versão.")
        }
    }
}
