package com.yasome.finalrom.hasher

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.security.MessageDigest
import java.util.zip.CRC32

data class Hashes(
    val crc32: String,
    val md5: String,
    val sha1: String,
    val sha256: String
)

object HasherEngine {
    suspend fun compute(file: File): Hashes = withContext(Dispatchers.IO) {
        val crc = CRC32()
        val md5 = MessageDigest.getInstance("MD5")
        val sha1 = MessageDigest.getInstance("SHA-1")
        val sha256 = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buf = ByteArray(1 shl 16)
            while (true) {
                val n = input.read(buf)
                if (n < 0) break
                crc.update(buf, 0, n)
                md5.update(buf, 0, n)
                sha1.update(buf, 0, n)
                sha256.update(buf, 0, n)
            }
        }
        Hashes(
            "%08X".format(crc.value),
            md5.digest().toHex(),
            sha1.digest().toHex(),
            sha256.digest().toHex()
        )
    }

    private fun ByteArray.toHex(): String =
        joinToString("") { "%02x".format(it) }
}
