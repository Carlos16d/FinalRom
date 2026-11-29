package com.yasome.finalrom.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun PlaceholderScreen(title: String, missing: List<String>) {
    GlassSurface(Modifier.fillMaxSize().padding(12.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(10.dp)) {
            Text(title, style = MaterialTheme.typography.titleLarge)
            Text("Em breve nesta versão nativa. Estão faltando os codecs nativos:")
            missing.forEach { Text("• $it") }
            Text("Nesta build somente o fastchd (conversor CHD) está compilado em nativo; o restante será portado na próxima etapa.")
        }
    }
}
