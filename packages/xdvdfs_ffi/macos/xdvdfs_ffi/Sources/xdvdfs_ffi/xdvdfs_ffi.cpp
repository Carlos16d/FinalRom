// Forwarder for SwiftPM. The real implementation is the shared C++ source in the
// plugin's src/ directory, reused across every platform. Path is relative to THIS
// file: Sources/xdvdfs_ffi/ -> xdvdfs_ffi/ -> macos/ -> xdvdfs_ffi/ (plugin root)
#include "../../../../src/xdvdfs_ffi.cpp"
