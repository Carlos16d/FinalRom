package com.yasome.finalrom

import android.content.Context
import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.yasome.finalrom.settings.Prefs
import com.yasome.finalrom.ui.theme.FinalRomTheme
import com.yasome.finalrom.nav.AppRoot
import java.util.Locale

class MainActivity : ComponentActivity() {

    override fun attachBaseContext(base: Context) {
        val locale = Locale.forLanguageTag(Prefs.getLanguage(base))
        val config = Configuration(base.resources.configuration).apply { setLocale(locale) }
        super.attachBaseContext(base.createConfigurationContext(config))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            FinalRomTheme {
                AppRoot()
            }
        }
    }
}
