#include <jni.h>
#include <cstring>
#include <string>
#include "fastchd_ffi.h"

namespace {

// Single shared job state. The Kotlin side polls nativeGetProgress() while the
// encoder runs; nativeRequestCancel() flips the cancel flag the engine checks
// between hunks. No cross-thread racing correctness requirement beyond the
// flag itself, so plain int cells are enough.
static int g_progress_cell = 0;
static int g_cancel_cell = 0;

struct UtfChars {
    JNIEnv* env;
    jstring ref;
    const char* p;
    explicit UtfChars(JNIEnv* e, jstring s)
        : env(e), ref(s), p(s ? env->GetStringUTFChars(s, nullptr) : nullptr) {}
    ~UtfChars() { if (p) env->ReleaseStringUTFChars(ref, p); }
    const char* operator->() const { return p; }
    operator const char*() const { return p; }
};

}  // namespace

extern "C" {

JNIEXPORT jboolean JNICALL
Java_com_yasome_finalrom_chd_FastchdNative_nativeAvailable(JNIEnv*, jclass) {
    return fchd_ffi_available() ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT jint JNICALL
Java_com_yasome_finalrom_chd_FastchdNative_nativeGetProgress(JNIEnv*, jclass) {
    return g_progress_cell;
}

JNIEXPORT void JNICALL
Java_com_yasome_finalrom_chd_FastchdNative_nativeRequestCancel(JNIEnv*, jclass) {
    g_cancel_cell = 1;
}

JNIEXPORT jint JNICALL
Java_com_yasome_finalrom_chd_FastchdNative_nativeRun(
        JNIEnv* env, jclass,
        jstring jIn, jstring jOut, jstring jAux,
        jintArray jProgress, jintArray jCancel,
        jint cmd, jint dvd, jint profile, jint threads, jlong maxSize,
        jint ensure, jint hunk, jint codec, jint zstdLevel,
        jint gate, jint dedup, jint sha1, jstring jPlatform,
        jbyteArray jMsg) {

    // The Kotlin arrays are kept for API compatibility but the live state lives
    // in g_progress_cell / g_cancel_cell, which are readable while the job runs.
    (void)jProgress;
    (void)jCancel;

    if (!jIn || !jOut || !jMsg) return FCHD_FFI_ERR;

    UtfChars in(env, jIn);
    UtfChars out(env, jOut);
    UtfChars aux(env, jAux);
    UtfChars platform(env, jPlatform);

    FchdFfiOptions opt{};
    opt.command = cmd;
    opt.dvd = dvd;
    opt.profile = profile;
    opt.threads = threads;
    opt.max_size = static_cast<uint64_t>(maxSize > 0 ? maxSize : 0);
    opt.ensure = ensure;
    opt.hunk_bytes = static_cast<uint32_t>(hunk > 0 ? hunk : 0);
    opt.codec = codec;
    opt.zstd_level = zstdLevel;
    opt.gate = gate;
    opt.dedup = dedup;
    opt.sha1 = sha1;
    if (platform.p) {
        strncpy(opt.platform, platform.p, sizeof(opt.platform) - 1);
        opt.platform[sizeof(opt.platform) - 1] = '\0';
    }

    g_progress_cell = 0;
    g_cancel_cell = 0;

    char msg[8192];
    memset(msg, 0, sizeof(msg));
    const int rc = fchd_ffi_run(&opt, in.p, out.p, aux.p,
                                &g_progress_cell,
                                &g_cancel_cell,
                                msg, sizeof(msg) - 1);

    if (jMsg) {
        const jint cap = env->GetArrayLength(jMsg);
        const int len = static_cast<int>(strlen(msg));
        const int copyLen = len < cap - 1 ? len : cap - 1;
        env->SetByteArrayRegion(jMsg, 0, copyLen, reinterpret_cast<const jbyte*>(msg));
        env->SetByteArrayRegion(jMsg, copyLen, 1, reinterpret_cast<const jbyte*>(""));
    }
    return rc;
}

}  // extern "C"
