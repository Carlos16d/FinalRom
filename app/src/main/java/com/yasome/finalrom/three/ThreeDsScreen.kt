package com.yasome.finalrom.three

import androidx.compose.runtime.Composable
import com.yasome.finalrom.ui.PlaceholderScreen

@Composable
fun ThreeDsScreen() = PlaceholderScreen(
    title = "Nintendo 3DS (decrypt .3ds/.cci)",
    missing = listOf("mbedtls (AES-128 CTR) nativo", "keys.cfg / seeddb loader")
)
