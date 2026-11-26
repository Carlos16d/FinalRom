// C ABI of the Original Xbox disc image (XDVDFS / "XISO") support used by
// Final ROM. Every function is synchronous: call it from a worker isolate.
//
// Progress / cancel contract (same as chdman_ffi): when `progress_permille` is
// non-null the native code writes 0..1000 into it as work proceeds; when
// `cancel_flag` is non-null the native code polls it and aborts as soon as it is
// non-zero, removing the partial output and returning XDVDFS_FFI_ERR_CANCELLED.
#ifndef XDVDFS_FFI_H_
#define XDVDFS_FFI_H_

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#if defined(_WIN32)
#define XDVDFS_FFI_EXPORT __declspec(dllexport)
#else
#define XDVDFS_FFI_EXPORT __attribute__((visibility("default"))) __attribute__((used))
#endif

#define XDVDFS_FFI_OK 0
#define XDVDFS_FFI_ERR_OPEN_INPUT -8001
#define XDVDFS_FFI_ERR_OPEN_OUTPUT -8002
#define XDVDFS_FFI_ERR_INVALID_IMAGE -8003
#define XDVDFS_FFI_ERR_IO -8004
#define XDVDFS_FFI_ERR_CANCELLED -8005
#define XDVDFS_FFI_ERR_INVALID_ARG -8006
#define XDVDFS_FFI_ERR_TOO_LARGE -8007
#define XDVDFS_FFI_ERR_NAME -8008
#define XDVDFS_FFI_ERR_INTERNAL -8009

/* Where the XDVDFS volume starts inside the image. */
#define XDVDFS_LAYOUT_XISO 0 /* plain XISO: volume at byte 0 */
#define XDVDFS_LAYOUT_XGD1 1 /* original Xbox redump image (video partition first) */
#define XDVDFS_LAYOUT_XGD2 2
#define XDVDFS_LAYOUT_XGD3 3

typedef struct xdvdfs_image xdvdfs_image; /* opaque handle */

typedef struct xdvdfs_info {
  int64_t image_bytes;   /* size of the input file */
  int64_t volume_offset; /* byte offset of the XDVDFS volume inside the file */
  int32_t layout;        /* XDVDFS_LAYOUT_* */
  int32_t file_count;
  int32_t dir_count;     /* directories, excluding the root */
  int64_t files_bytes;   /* sum of all file sizes */
  int64_t trimmed_bytes; /* size of the image after xdvdfs_rewrite() */
} xdvdfs_info;

/* Opens an image and reads its whole directory tree. Returns XDVDFS_FFI_OK and
 * stores a handle in *out (release it with xdvdfs_close). */
XDVDFS_FFI_EXPORT int32_t xdvdfs_open(const char* iso_path, xdvdfs_image** out);
XDVDFS_FFI_EXPORT void xdvdfs_close(xdvdfs_image* image);
XDVDFS_FFI_EXPORT int32_t xdvdfs_get_info(const xdvdfs_image* image, xdvdfs_info* out);

/* Directory listing in path order. `index` is 0 .. xdvdfs_entry_count()-1. The
 * path is UTF-8, uses '/' as separator and has no leading slash. Returns
 * XDVDFS_FFI_OK, or XDVDFS_FFI_ERR_INVALID_ARG when the buffer is too small. */
XDVDFS_FFI_EXPORT int32_t xdvdfs_entry_count(const xdvdfs_image* image);
XDVDFS_FFI_EXPORT int32_t xdvdfs_entry(const xdvdfs_image* image, int32_t index,
                                       char* path_buf, int32_t path_buf_cap,
                                       int64_t* size, int32_t* is_dir);

/* Extracts every file of the image into `out_dir` (created if needed). */
XDVDFS_FFI_EXPORT int32_t xdvdfs_unpack(const char* iso_path, const char* out_dir,
                                        int32_t* progress_permille, int32_t* cancel_flag);

/* Builds an XISO from the contents of a folder. */
XDVDFS_FFI_EXPORT int32_t xdvdfs_pack_dir(const char* src_dir, const char* out_iso,
                                          int32_t* progress_permille, int32_t* cancel_flag);

/* Rebuilds an image as a lean XISO: drops the video partition and every unused
 * or padding sector (what `xdvdfs pack` / extract-xiso -r do). */
XDVDFS_FFI_EXPORT int32_t xdvdfs_rewrite(const char* src_iso, const char* out_iso,
                                         int32_t* progress_permille, int32_t* cancel_flag);

/* Cheap check: 1 when the file holds an XDVDFS volume (XISO or XGD1/2/3), 0 when
 * not, or a negative XDVDFS_FFI_ERR_* code if the file cannot be read. */
XDVDFS_FFI_EXPORT int32_t xdvdfs_probe(const char* iso_path);

/* Detail of the last failed call on the calling thread ("" when none). */
XDVDFS_FFI_EXPORT const char* xdvdfs_last_error(void);

#ifdef __cplusplus
}
#endif

#endif /* XDVDFS_FFI_H_ */
