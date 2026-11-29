package com.yasome.finalrom.nav

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.FactCheck
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Smartphone
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.Storage
import androidx.compose.material.icons.filled.VideogameAsset
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import com.yasome.finalrom.R
import com.yasome.finalrom.chd.ChdScreen
import com.yasome.finalrom.hasher.HasherScreen
import com.yasome.finalrom.patcher.PatcherScreen
import com.yasome.finalrom.settings.SettingsScreen
import com.yasome.finalrom.switch_.SwitchScreen
import com.yasome.finalrom.three.ThreeDsScreen
import com.yasome.finalrom.ui.theme.FinalRomTheme
import com.yasome.finalrom.xbox.XboxScreen

private enum class Dest(val labelRes: Int, val icon: ImageVector) {
    CHD(R.string.tab_chd, Icons.Filled.Storage),
    HASH(R.string.tab_hasher, Icons.Filled.FactCheck),
    PATCH(R.string.tab_patcher, Icons.Filled.Build),
    SWITCH(R.string.tab_switch, Icons.Filled.VideogameAsset),
    THREE(R.string.tab_3ds, Icons.Filled.Smartphone),
    XBOX(R.string.tab_xbox, Icons.Filled.SportsEsports)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppRoot() {
    var current by remember { mutableStateOf(Dest.CHD) }
    var showSettings by remember { mutableStateOf(false) }

    FinalRomTheme {
        Scaffold(
            topBar = {
                TopAppBar(
                    title = { Text(if (showSettings) "Final ROM · Configurações" else "Final ROM") },
                    actions = {
                        IconButton(onClick = { showSettings = !showSettings }) {
                            Icon(Icons.Filled.Settings, contentDescription = "Settings")
                        }
                    }
                )
            },
            bottomBar = {
                NavigationBar(containerColor = androidx.compose.material3.MaterialTheme.colorScheme.surface.copy(alpha = 0.75f)) {
                    Dest.entries.forEach { d ->
                        NavigationBarItem(
                            selected = current == d && !showSettings,
                            onClick = { current = d; showSettings = false },
                            icon = { Icon(d.icon, contentDescription = null) },
                            label = { Text(androidx.compose.ui.res.stringResource(d.labelRes)) }
                        )
                    }
                }
            }
        ) { pad ->
            Box(Modifier.fillMaxSize().padding(pad)) {
                when {
                    showSettings -> SettingsScreen(onBack = { showSettings = false })
                    current == Dest.CHD -> ChdScreen()
                    current == Dest.HASH -> HasherScreen()
                    current == Dest.PATCH -> PatcherScreen()
                    current == Dest.SWITCH -> SwitchScreen()
                    current == Dest.THREE -> ThreeDsScreen()
                    current == Dest.XBOX -> XboxScreen()
                }
            }
        }
    }
}
