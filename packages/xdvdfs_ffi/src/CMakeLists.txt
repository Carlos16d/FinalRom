# The Flutter tooling requires that developers have CMake 3.10 or later
# installed. You should not increase this version, as doing so will cause
# the plugin to fail to compile for some customers of the plugin.
cmake_minimum_required(VERSION 3.10)

project(xdvdfs_ffi_library VERSION 0.1.0 LANGUAGES CXX)

if (ANDROID)
  # Force Android 15's 16 KB page size requirement.
  set(CMAKE_SHARED_LINKER_FLAGS "${CMAKE_SHARED_LINKER_FLAGS} -Wl,-z,max-page-size=16384")
  set(CMAKE_MODULE_LINKER_FLAGS "${CMAKE_MODULE_LINKER_FLAGS} -Wl,-z,max-page-size=16384")
endif()

add_library(xdvdfs_ffi SHARED
  "xdvdfs_ffi.cpp"
)

set_target_properties(xdvdfs_ffi PROPERTIES
  PUBLIC_HEADER xdvdfs_ffi.h
  OUTPUT_NAME "xdvdfs_ffi"
  CXX_STANDARD 17
  CXX_STANDARD_REQUIRED ON
  CXX_VISIBILITY_PRESET hidden
)

target_compile_definitions(xdvdfs_ffi PUBLIC DART_SHARED_LIB)

if (NOT MSVC)
  # Debug builds of the app would otherwise copy gigabytes of disc data
  # unoptimised; the engine is small, so always optimise it.
  target_compile_options(xdvdfs_ffi PRIVATE $<$<CONFIG:Debug>:-O2>)
endif()

# GCC 8's <filesystem> lives in a separate library.
if (CMAKE_CXX_COMPILER_ID STREQUAL "GNU" AND CMAKE_CXX_COMPILER_VERSION VERSION_LESS 9.0)
  target_link_libraries(xdvdfs_ffi PRIVATE stdc++fs)
endif()
