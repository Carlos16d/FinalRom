# Native build for Final ROM (Android, Kotlin/Compose app).
#
# Vendored fastchd C++ core + a thin JNI bridge (jni_bridge.cpp) exposed to
# Kotlin as libfastchd_jni.so. zlib and zstd are built statically from the
# vendored copies so the APK has no external native dependencies.

cmake_minimum_required(VERSION 3.10)
project(fastchd_jni LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_C_STANDARD 11)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

# Release-grade codec loops in every build: asserts and -O0 make the encoder
# ~5-10x slower; this app's whole purpose is fast compression.
if(NOT MSVC)
  foreach(_flag CMAKE_C_FLAGS_DEBUG CMAKE_CXX_FLAGS_DEBUG)
    set(${_flag} "${${_flag}} -O3 -DNDEBUG")
  endforeach()
endif()

set(FASTCHD_DIR "${CMAKE_CURRENT_SOURCE_DIR}/fastchd")
set(THIRD_PARTY "${CMAKE_CURRENT_SOURCE_DIR}/3rdparty")

# ---- zlib (static) ----
file(GLOB FASTCHD_ZLIB_SOURCES
  "${THIRD_PARTY}/zlib/adler32.c"
  "${THIRD_PARTY}/zlib/compress.c"
  "${THIRD_PARTY}/zlib/crc32.c"
  "${THIRD_PARTY}/zlib/deflate.c"
  "${THIRD_PARTY}/zlib/gzclose.c"
  "${THIRD_PARTY}/zlib/gzlib.c"
  "${THIRD_PARTY}/zlib/gzread.c"
  "${THIRD_PARTY}/zlib/gzwrite.c"
  "${THIRD_PARTY}/zlib/infback.c"
  "${THIRD_PARTY}/zlib/inffast.c"
  "${THIRD_PARTY}/zlib/inflate.c"
  "${THIRD_PARTY}/zlib/inftrees.c"
  "${THIRD_PARTY}/zlib/trees.c"
  "${THIRD_PARTY}/zlib/uncompr.c"
  "${THIRD_PARTY}/zlib/zutil.c")
add_library(fastchd_zlib STATIC ${FASTCHD_ZLIB_SOURCES})
target_include_directories(fastchd_zlib PUBLIC "${THIRD_PARTY}/zlib")
target_compile_definitions(fastchd_zlib PUBLIC ZLIB_DLL=0)

# ---- zstd (static; DVD codec + zstd CHD reader) ----
set(ZSTD_LIB "${THIRD_PARTY}/zstd/lib")
file(GLOB FASTCHD_ZSTD_SOURCES
  "${ZSTD_LIB}/common/*.c"
  "${ZSTD_LIB}/compress/*.c"
  "${ZSTD_LIB}/decompress/*.c")
add_library(fastchd_zstd STATIC ${FASTCHD_ZSTD_SOURCES})
target_compile_definitions(fastchd_zstd PUBLIC ZSTD_DISABLE_ASM=1 ZSTD_LEGACY_SUPPORT=0)
target_include_directories(fastchd_zstd PUBLIC "${ZSTD_LIB}" "${ZSTD_LIB}/common")

# ---- fastchd core (static) ----
set(FASTCHD_CORE_SOURCES
  "${FASTCHD_DIR}/src/fastchd.cpp"
  "${FASTCHD_DIR}/src/verify.cpp"
  "${FASTCHD_DIR}/src/chd_format.cpp"
  "${FASTCHD_DIR}/src/lzma_enc.cpp"
  "${FASTCHD_DIR}/src/deflate_lit.cpp"
  "${FASTCHD_DIR}/src/chd_read.cpp"
  "${FASTCHD_DIR}/src/iso9660.cpp"
  "${FASTCHD_DIR}/src/folder.cpp"
  "${FASTCHD_DIR}/src/cso.cpp"
  "${FASTCHD_DIR}/src/disc.cpp"
  "${FASTCHD_DIR}/src/input.cpp"
  "${FASTCHD_DIR}/src/convert.cpp")

add_library(fastchd_core STATIC ${FASTCHD_CORE_SOURCES})
target_include_directories(fastchd_core PUBLIC
  "${FASTCHD_DIR}/include"
  "${FASTCHD_DIR}/src"
  "${THIRD_PARTY}/zlib"
  "${ZSTD_LIB}"
  "${ZSTD_LIB}/common")
target_compile_definitions(fastchd_core PRIVATE
  _FILE_OFFSET_BITS=64 FASTCHD_WITH_ZSTD=1)
find_package(Threads REQUIRED)
target_link_libraries(fastchd_core PUBLIC Threads::Threads fastchd_zlib fastchd_zstd)

# ---- JNI shared library ----
add_library(fastchd_jni SHARED
  jni_bridge.cpp
  fastchd_ffi.cpp)
set_target_properties(fastchd_jni PROPERTIES OUTPUT_NAME "fastchd_jni")
target_include_directories(fastchd_jni PRIVATE
  "${CMAKE_CURRENT_SOURCE_DIR}"
  "${FASTCHD_DIR}/include")
target_link_libraries(fastchd_jni PRIVATE fastchd_core)
if(ANDROID)
  target_link_libraries(fastchd_jni PRIVATE log)
endif()

# -O3 + hidden visibility on every build: codec throughput matters more than debug speed.
# ThinLTO was removed: it is not handled identically by every NDK/clang mix on CI runners,
# while -O3 alone keeps the codec loops at full speed.
if(NOT MSVC)
  target_compile_options(fastchd_core PRIVATE -fvisibility=hidden -O3)
  target_compile_options(fastchd_jni PRIVATE -fvisibility=hidden -O3)
  target_link_options(fastchd_jni PRIVATE "-Wl,--exclude-libs,ALL")
endif()

if(ANDROID)
  # Android 15 16 KB page alignment for the shared library.
  target_link_options(fastchd_jni PRIVATE "-Wl,-z,max-page-size=16384")
endif()
