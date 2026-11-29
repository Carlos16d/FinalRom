# Keep JNI entry points and the native bridge classes.
-keepclasseswithmembernames, classmembers class * {
    native <methods>;
}

-keep class com.yasome.finalrom.** { *; }
-keep class com.yasome.finalrom.FastchdNative { *; }

# Fastchd C++ symbols live in libfastchd_jni.so; never strip via R8.
-dontwarn **
