package com.yasome.finalrom.settings

import android.content.Context

enum class ThemeMode { SYSTEM, LIGHT, DARK }

object Prefs {
    private const val FILE = "final_rom_prefs"

    private fun sp(ctx: Context) =
        ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    fun getThemeMode(ctx: Context): ThemeMode = runCatching {
        ThemeMode.valueOf(sp(ctx).getString("theme_mode", ThemeMode.SYSTEM.name)!!)
    }.getOrDefault(ThemeMode.SYSTEM)

    fun setThemeMode(ctx: Context, mode: ThemeMode) =
        sp(ctx).edit().putString("theme_mode", mode.name).apply()

    fun getLanguage(ctx: Context): String = sp(ctx).getString("language", "pt-BR") ?: "pt-BR"

    fun setLanguage(ctx: Context, tag: String) =
        sp(ctx).edit().putString("language", tag).apply()

    fun getThreads(ctx: Context): Int = sp(ctx).getInt("fchd_threads", 0)
    fun setThreads(ctx: Context, v: Int) = sp(ctx).edit().putInt("fchd_threads", v).apply()

    fun getProfile(ctx: Context): Int = sp(ctx).getInt("fchd_profile", 3)
    fun setProfile(ctx: Context, v: Int) = sp(ctx).edit().putInt("fchd_profile", v).apply()
}
