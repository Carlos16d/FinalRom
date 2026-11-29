// JNI bridge: Kotlin (FastchdNative) <-> tested C ABI (fchd_ffi_run).
//
// Kotlin runs calls on Dispatchers.IO; progress_permille/cancel_flag are
// mutable IntArray cells that Kotlin reads/polls and writes for cancellation.
#include <jni.h>
#include <cstring>
#include <string>

#include "fastchd_ffi.h"

namespace {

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
Java_com_yasome_finalrom_FastchdNative_nativeAvailable(JNIEnv*, jclass) {
    return fchd_ffi_available() ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT jint JNICALL
Java_com_yasome_finalrom_FastchdNative_nativeRun(
        JNIEnv* env, jclass,
        jstring jIn, jstring jOut, jstring jAux,
        jintArray jProgress, jintArray jCancel,
        jint cmd, jint dvd, jint profile, jint threads, jlong maxSize,
        jint ensure, jint hunk, jint codec, jint zstdLevel,
        jint gate, jint dedup, jint sha1, jstring jPlatform,
        jbyteArray jMsg) {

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

    jint* progress = jProgress ? env->GetIntArrayElements(jProgress, nullptr) : nullptr;
    jint* cancel = jCancel ? env->GetIntArrayElements(jCancel, nullptr) : nullptr;
    if (progress) progress[0] = 0;
    if (cancel) cancel[0] = 0;

    char msg[8192];
    memset(msg, 0, sizeof(msg));
    const int rc = fchd_ffi_run(&opt, in.p, out.p, aux.p,
                                progress, cancel, msg, sizeof(msg) - 1);

    if (progress) env->ReleaseIntArrayElements(jProgress, progress, JNI_COMMIT);
    if (cancel) env->ReleaseIntArrayElements(jCancel, cancel, JNI_COMMIT);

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
