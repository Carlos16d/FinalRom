// swift-tools-version: 5.9
// Swift Package Manager manifest for the xdvdfs_ffi FFI plugin (macOS).
//
// The native source is shared across all platforms in ../../src. SwiftPM requires
// a target's sources to live inside the package directory, so Sources/xdvdfs_ffi/
// holds a thin forwarder that #includes the shared C++ implementation (the same
// technique chdman_ffi uses).
import PackageDescription

let package = Package(
    name: "xdvdfs_ffi",
    platforms: [
        .iOS("13.0"),
        .macOS("10.15"),
    ],
    products: [
        .library(name: "xdvdfs-ffi", type: .dynamic, targets: ["xdvdfs_ffi"])
    ],
    targets: [
        .target(
            name: "xdvdfs_ffi",
            cxxSettings: [
                .define("DART_SHARED_LIB"),
                .define("NDEBUG", to: "1"),
            ]
        ),
    ],
    cxxLanguageStandard: .cxx17
)
