#
# To learn more about a Podspec see http://guides.cocoapods.org/syntax/podspec.html.
# Run `pod lib lint xdvdfs_ffi.podspec` to validate before publishing.
#
Pod::Spec.new do |s|
  s.name             = 'xdvdfs_ffi'
  s.version          = '0.1.0'
  s.summary          = 'Original Xbox (XDVDFS / XISO) disc image support.'
  s.description      = <<-DESC
List, extract, create and rebuild lean Original Xbox disc images (XDVDFS / XISO).
                       DESC
  s.homepage         = 'https://github.com/yasome'
  s.license          = { :file => '../LICENSE' }
  s.author           = { 'yasome' => 'aldwalshafy@gmail.com' }
  s.source           = { :path => '.' }

  s.source_files = '../src/xdvdfs_ffi.{h,cpp}'
  s.public_header_files = '../src/xdvdfs_ffi.h'

  s.dependency 'FlutterMacOS'
  s.platform = :osx, '10.15'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++17',
  }
  s.swift_version = '5.0'
end
