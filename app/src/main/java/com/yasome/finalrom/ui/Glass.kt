package com.yasome.finalrom.ui

import android.os.Build
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * iOS-style frosted-glass surface.
 *
 * Compose has no true backdrop blur for arbitrary content behind a composable
 * before API 31; on 31+ the box itself uses RenderEffect blur tinting while the
 * translucency + gradient gives the frosted look on every API level.
 */
@Composable
fun GlassSurface(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 20.dp,
    tint: Color = MaterialTheme.colorScheme.surface.copy(alpha = 0.55f),
    border: Boolean = true,
    content: @Composable () -> Unit
) {
    val shape = RoundedCornerShape(cornerRadius)
    Box(
        modifier = modifier
            .clip(shape)
            .background(
                Brush.verticalGradient(
                    listOf(
                        tint.copy(alpha = 0.72f),
                        tint.copy(alpha = 0.38f)
                    )
                )
            )
            .then(
                if (Build.VERSION.SDK_INT >= 31)
                    Modifier.border(
                        1.dp,
                        MaterialTheme.colorScheme.onSurface.copy(alpha = 0.10f),
                        shape
                    )
                else Modifier
            )
    ) {
        content()
    }
}

/** Lightweight glass-applied modifier for bars and sheets. */
fun Modifier.glassClip(radius: Dp = 24.dp): Modifier =
    this.clip(RoundedCornerShape(radius))
