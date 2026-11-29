package com.yasome.finalrom.ui.theme

import androidx.compose.ui.graphics.Color

val SeedBlue = Color(0xFF3D5AFE)
val DeepBlue = Color(0xFF1A237E)
val GlassTintLight = Color(0xFFE8ECFF)
val GlassTintDark = Color(0xFF1B2038)

val LightColors = androidx.compose.material3.lightColorScheme(
    primary = SeedBlue,
    secondary = Color(0xFF7C8CFF),
    tertiary = Color(0xFF00BFA5),
    background = Color(0xFFF3F5FF),
    surface = Color(0xFFFFFFFF),
)

val DarkColors = androidx.compose.material3.darkColorScheme(
    primary = Color(0xFF8FA2FF),
    secondary = Color(0xFFAAB6FF),
    tertiary = Color(0xFF4DD0E1),
    background = Color(0xFF12142A),
    surface = Color(0xFF1C2038),
)
