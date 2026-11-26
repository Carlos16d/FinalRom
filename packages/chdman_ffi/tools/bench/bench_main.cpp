// Harness de benchmark: chama o mesmo wrapper C do plugin (chdman_ffi.cpp).
#include "chdman_ffi.h"
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <sys/stat.h>
static long long fsize(const char* p){ struct stat st; return stat(p,&st)==0 ? (long long)st.st_size : -1; }
int main(int argc, char** argv) {
  if (argc < 7) { std::fprintf(stderr, "uso: bench <dvd|cd|xdvd|xcd> in out codecs hunk threads\n"); return 2; }
  const char* mode = argv[1]; const char* in = argv[2]; const char* out = argv[3];
  chdman_options o; std::memset(&o, 0, sizeof o);
  o.codecs = (strcmp(argv[4], "-") == 0) ? nullptr : argv[4];
  o.hunk_bytes = atoi(argv[5]); o.num_processors = atoi(argv[6]); o.force = 1;
  if (argc > 7) o.zstd_level = atoi(argv[7]);
  if (argc > 8) o.lzma_level = atoi(argv[8]);
  if (argc > 9) o.adaptive = atoi(argv[9]);
  if (argc > 10) o.probe_permille = atoi(argv[10]);

  volatile int prog = 0, cancel = 0; int rc = 0;
  auto t0 = std::chrono::steady_clock::now();
  if (!strcmp(mode, "dvd")) rc = chdman_create_dvd_ex(in, out, &o, &prog, &cancel);
  else if (!strcmp(mode, "cd")) rc = chdman_create_cd_ex(in, out, &o, &prog, &cancel);
  else if (!strcmp(mode, "xdvd")) rc = chdman_extract_dvd_ex(in, out, &o, &prog, &cancel);
  else if (!strcmp(mode, "xcd")) { std::string bin = std::string(out) + ".bin"; rc = chdman_extract_cd_ex(in, out, bin.c_str(), &o, &prog, &cancel); }
  double s = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
  long long a = fsize(in), b = fsize(out);
  std::printf("%s rc=%d codecs=%s hunk=%d np=%d zl=%d ll=%d ad=%d tempo=%.2fs entrada=%lld saida=%lld razao=%.4f veloc=%.1fMB/s\n",
    mode, rc, argv[4], o.hunk_bytes, o.num_processors, o.zstd_level, o.lzma_level, o.adaptive, s, a, b, a>0 ? (double)b/a : 0.0, s>0 ? a/1048576.0/s : 0.0);
  if (rc != 0) std::printf("erro: %s\n", chdman_last_error());
  return rc == 0 ? 0 : 1;
}
