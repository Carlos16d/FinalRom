package com.yasome.finalrom.settings

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.material3.Button
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.yasome.finalrom.ui.GlassSurface

@Composable
fun SettingsScreen(onBack: () -> Unit) {
    val ctx = LocalContext.current
    var theme by remember { mutableStateOf(Prefs.getThemeMode(ctx)) }
    var lang by remember { mutableStateOf(Prefs.getLanguage(ctx)) }

    Column(Modifier.fillMaxSize().padding(12.dp), verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(12.dp)) {
        GlassSurface {
            Column(Modifier.padding(16.dp), verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                Text("Tema", style = androidx.compose.material3.MaterialTheme.typography.titleMedium)
                ThemeMode.entries.forEach { mode ->
                    RowSelect(mode.name, theme == mode) {
                        theme = mode; Prefs.setThemeMode(ctx, mode)
                    }
                }
            }
        }
        GlassSurface {
            Column(Modifier.padding(16.dp), verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                Text("Idioma", style = androidx.compose.material3.MaterialTheme.typography.titleMedium)
                RowSelect("Português (Brasil)", lang == "pt-BR") { lang = "pt-BR"; Prefs.setLanguage(ctx, "pt-BR") }
                RowSelect("English", lang == "en-US") { lang = "en-US"; Prefs.setLanguage(ctx, "en-US") }
                Text("O idioma é reaplicado ao reiniciar o app.")
            }
        }
        GlassSurface {
            Column(Modifier.padding(16.dp)) {
                Text("Sobre", style = androidx.compose.material3.MaterialTheme.typography.titleMedium)
                Text("Final ROM · build nativa Android (Kotlin + Compose)")
                Text("Motor nativo: fastchd C++17 (MIT, rtissera/fastchd) via JNI.")
                Text("Versão 1.2.0-native · AGP 8.7 · Compose Material 3")
            }
        }
        Button(onClick = onBack) { Text("Voltar") }
    }
}

@Composable
private fun RowSelect(label: String, selected: Boolean, onClick: () -> Unit) {
    androidx.compose.foundation.layout.Row(
        Modifier.selectable(selected = selected, onClick = onClick).padding(4.dp),
        verticalAlignment = androidx.compose.ui.Alignment.CenterVertically
    ) {
        RadioButton(selected = selected, onClick = onClick)
        Text(label, modifier = Modifier.padding(start = 8.dp))
    }
}
