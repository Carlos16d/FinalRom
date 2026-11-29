package com.yasome.finalrom.hasher

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import com.yasome.finalrom.chd.UriTools
import com.yasome.finalrom.ui.GlassSurface
import kotlinx.coroutines.launch
import java.io.File

private data class HashRow(val name: String, val hashes: Hashes?, val error: String?)

@Composable
fun HasherScreen() {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val rows = remember { mutableStateListOf<HashRow>() }
    var working by remember { mutableStateOf(false) }

    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        if (uris.isNullOrEmpty()) return@rememberLauncherForActivityResult
        scope.launch {
            working = true
            uris.forEach { uri ->
                val name = uri.lastPathSegment ?: "file"
                rows.add(HashRow(name, null, null))
                runCatching {
                    val local = UriTools.copyUriToFiles(ctx, uri, "hash", name)
                    HasherEngine.compute(local)
                }.onSuccess { h -> rows[rows.lastIndex] = HashRow(name, h, null) }
                    .onFailure { e -> rows[rows.lastIndex] = HashRow(name, null, e.message) }
            }
            working = false
        }
    }

    Column(Modifier.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        GlassSurface {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { picker.launch(arrayOf("*/*")) }) { Text("Adicionar arquivos") }
                if (working) CircularProgressIndicator()
                Text("CRC32 · MD5 · SHA-1 · SHA-256 (puro Kotlin, sem lib externa)")
            }
        }
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(rows) { row ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(12.dp)) {
                        Text(row.name, style = androidx.compose.material3.MaterialTheme.typography.titleSmall)
                        row.hashes?.let { h ->
                            Text("CRC32  ${h.crc32}", fontFamily = FontFamily.Monospace)
                            Text("MD5    ${h.md5}", fontFamily = FontFamily.Monospace)
                            Text("SHA-1  ${h.sha1}", fontFamily = FontFamily.Monospace)
                            Text("SHA-256 ${h.sha256}", fontFamily = FontFamily.Monospace)
                        }
                        row.error?.let { Text(it) }
                    }
                }
            }
        }
    }
}
