package com.yasome.finalrom.chd

/**
 * Kotlin side of the fastchd JNI bridge (libfastchd_jni.so).
 *
 * Symbols are implemented in cpp/jni_bridge.cpp over the tested C ABI in
 * fastchd_ffi.cpp; every heavy codec loop runs in native C++.
 */
object FastchdNative {
    init {
        System.loadLibrary("fastchd_jni")
    }

    external fun nativeAvailable(): Boolean

    /** Live progress 0..1000, polled while nativeRun executes on a worker thread. */
    external fun nativeGetProgress(): Int

    /** Ask the running job to stop (encoder checks the flag between hunks). */
    external fun nativeRequestCancel()

    /**
     * @return 0 OK, 1 error, 2 cancelled. Report text (or error) lands in [msg].
     */
    external fun nativeRun(
        inPath: String,
        outPath: String,
        auxPath: String?,
        progress: IntArray,   // cell 0: 0..1000 permille
        cancel: IntArray,     // cell 0: write non-zero to cancel
        cmd: Int,
        dvd: Int,
        profile: Int,
        threads: Int,
        maxSize: Long,
        ensure: Int,
        hunk: Int,
        codec: Int,
        zstdLevel: Int,
        gate: Int,
        dedup: Int,
        sha1: Int,
        platform: String,
        msg: ByteArray
    ): Int

    const val OK = 0
    const val ERR = 1
    const val CANCELLED = 2

    const val CMD_CREATE_CHD = 1
    const val CMD_CONVERT = 2
    const val CMD_EXTRACT_CUE = 3
    const val CMD_UNPACK = 4
    const val CMD_PACK = 5
    const val CMD_VERIFY = 6
    const val CMD_MAKE_CUE = 7

    const val CODEC_LZMA = 0
    const val CODEC_ZSTD = 1

    const val DVD_AUTO = -1
    const val DVD_CD = 0
    const val DVD_DVD = 1
}
