package com.yasome.finalrom.patcher

/**
 * Minimal pure-Kotlin IPS (International Patching System) applier.
 * Supports standard records and RLE records (size == 0x0000).
 * Other formats (UPS/BPS/APS/PPF/EBP/DPS/xdelta) need their native codecs and
 * are listed as roadmap items in this native build.
 */
object IpsPatcher {

    fun apply(rom: ByteArray, patch: ByteArray): ByteArray {
        val validHeader = patch.size >= 5 &&
                patch[0] == 'P'.code.toByte() && patch[1] == 'A'.code.toByte() &&
                patch[2] == 'T'.code.toByte() && patch[3] == 'C'.code.toByte() &&
                patch[4] == 'H'.code.toByte()
        if (!validHeader) error("Arquivo IPS inválido (sem header PATCH)")

        var out = rom.copyOf(rom.size)
        fun grow(at: Int) {
            if (at >= out.size) {
                val target = maxOf(out.size * 2, at + 1)
                out = out.copyOf(target)
            }
        }

        var pos = 5
        while (pos + 5 <= patch.size) {
            val offset = ((patch[pos].toInt() and 0xFF) shl 16) or
                    ((patch[pos + 1].toInt() and 0xFF) shl 8) or
                    (patch[pos + 2].toInt() and 0xFF)
            if (offset == 0x454F46) break // ASCII "EOF"
            pos += 3
            val size = ((patch[pos].toInt() and 0xFF) shl 8) or (patch[pos + 1].toInt() and 0xFF)
            pos += 2

            if (size == 0) {
                val count = ((patch[pos].toInt() and 0xFF) shl 8) or (patch[pos + 1].toInt() and 0xFF)
                pos += 2
                val value = patch[pos++]
                grow(offset + count)
                for (i in 0 until count) out[offset + i] = value
            } else {
                grow(offset + size)
                System.arraycopy(patch, pos, out, offset, size)
                pos += size
            }
        }
        return out
    }
}
