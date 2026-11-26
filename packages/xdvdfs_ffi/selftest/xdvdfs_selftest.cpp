// Self-test for the native XDVDFS engine (no Flutter needed).
//
//   g++ -std=c++17 -O2 -I../src ../src/xdvdfs_ffi.cpp xdvdfs_selftest.cpp -o xdvdfs_selftest
//   ./xdvdfs_selftest
//
// It builds a synthetic game folder, packs it, then checks the image the way a
// console would read it: an independent binary-search lookup of every path (the
// original Xbox walks the directory tables as a search tree), sector alignment,
// extent overlaps, byte-exact extraction, determinism of the rebuild and the
// XGD1/2/3 offsets of redump-style images.
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <functional>
#include <iterator>
#include <map>
#include <string>
#include <vector>

#include "xdvdfs_ffi.h"

namespace fs = std::filesystem;

static int g_failures = 0;
#define CHECK(cond, msg)                                                          \
  do {                                                                            \
    if (!(cond)) {                                                                \
      std::printf("  FALHOU: %s (linha %d)\n", msg, __LINE__);                    \
      ++g_failures;                                                               \
    }                                                                             \
  } while (0)

static std::vector<uint8_t> pattern(size_t n, unsigned seed) {
  std::vector<uint8_t> v(n);
  uint32_t x = seed * 2654435761u + 12345u;
  for (size_t i = 0; i < n; ++i) {
    x = x * 1664525u + 1013904223u;
    v[i] = uint8_t((x >> 24) ^ (i >> 9));
  }
  return v;
}

static void write_file(const fs::path& p, const std::vector<uint8_t>& data) {
  fs::create_directories(p.parent_path());
  std::ofstream f(p, std::ios::binary);
  f.write(reinterpret_cast<const char*>(data.data()), (std::streamsize)data.size());
}

static std::vector<uint8_t> read_file(const fs::path& p) {
  std::ifstream f(p, std::ios::binary);
  return std::vector<uint8_t>((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>());
}

// relative path (UTF-8, '/') -> size, for files only; directories as size -1
static std::map<std::string, int64_t> snapshot(const fs::path& root) {
  std::map<std::string, int64_t> m;
  for (auto& e : fs::recursive_directory_iterator(root)) {
    std::string rel = fs::relative(e.path(), root).generic_string();
    m[rel] = e.is_directory() ? -1 : (int64_t)e.file_size();
  }
  return m;
}

static bool same_tree(const fs::path& a, const fs::path& b) {
  auto sa = snapshot(a), sb = snapshot(b);
  if (sa != sb) return false;
  for (auto& kv : sa) {
    if (kv.second < 0) continue;
    if (read_file(a / kv.first) != read_file(b / kv.first)) return false;
  }
  return true;
}

static void make_game_tree(const fs::path& root) {
  write_file(root / "default.xbe", pattern(3500000, 1));
  write_file(root / "Readme.TXT", {});
  write_file(root / "media" / "intro.bik", pattern(5000000, 2));
  write_file(root / "media" / "Sounds" / "a.wav", pattern(2047, 3));
  write_file(root / "media" / "Sounds" / "b.wav", pattern(2048, 4));
  write_file(root / "media" / "Sounds" / "c.wav", pattern(2049, 5));
  fs::create_directories(root / "media" / "empty_dir");
  write_file(root / "Donn\xC3\xA9" "es" / "caf\xC3\xA9.txt", pattern(100, 6));
  write_file(root / "Donn\xC3\xA9" "es" / "\xC3\x91" "and\xC3\xBA.bin", pattern(10, 7));
  write_file(root / "Donn\xC3\xA9" "es" / "\xE2\x82\xAC" "uro.txt", pattern(33, 8));
  write_file(root / "mix" / "Zeta.txt", pattern(5, 9));
  write_file(root / "mix" / "alpha.TXT", pattern(6, 10));
  write_file(root / "mix" / "Beta.txt", pattern(7, 11));
  write_file(root / "mix" / "beta2.txt", pattern(8, 12));
  for (int i = 0; i < 3000; ++i) {
    char name[64];
    std::snprintf(name, sizeof name, "file_%04d.dat", i);
    write_file(root / "many" / name, pattern(size_t(1 + (i * 37) % 300), unsigned(100 + i)));
  }
}

// ------------------------------------------------ independent image checker

static std::string to_cp1252(const std::string& s) {
  std::string out;
  for (size_t i = 0; i < s.size(); ++i) {
    unsigned char c = (unsigned char)s[i];
    if (c < 0x80) out.push_back(char(c));
    else if (c == 0xC3 && i + 1 < s.size()) out.push_back(char((unsigned char)s[++i] + 0x40));
    else if (c == 0xE2 && i + 2 < s.size() && (unsigned char)s[i + 1] == 0x82 && (unsigned char)s[i + 2] == 0xAC) {
      out.push_back(char(0x80));
      i += 2;
    } else out.push_back('?');
  }
  return out;
}

static int cmp_names(const std::string& a, const std::string& b) {
  auto up = [](unsigned char c) { return (c >= 'a' && c <= 'z') ? c - 32 : c; };
  size_t n = std::min(a.size(), b.size());
  for (size_t i = 0; i < n; ++i)
    if (up((unsigned char)a[i]) != up((unsigned char)b[i])) return up((unsigned char)a[i]) < up((unsigned char)b[i]) ? -1 : 1;
  return a.size() == b.size() ? 0 : (a.size() < b.size() ? -1 : 1);
}

struct Found { bool ok = false; uint32_t sector = 0, size = 0; uint8_t attr = 0; };

static Found lookup(const std::vector<uint8_t>& img, int64_t base, uint32_t tsector, uint32_t tsize,
                    const std::string& name) {
  Found f;
  uint32_t off = 0;
  for (int step = 0; step < 200000; ++step) {
    if (off + 14 > tsize) return f;
    const uint8_t* p = &img[size_t(base + int64_t(tsector) * 2048 + off)];
    uint16_t left = uint16_t(p[0] | p[1] << 8), right = uint16_t(p[2] | p[3] << 8);
    uint32_t sec = p[4] | p[5] << 8 | p[6] << 16 | uint32_t(p[7]) << 24;
    uint32_t sz = p[8] | p[9] << 8 | p[10] << 16 | uint32_t(p[11]) << 24;
    std::string nm(reinterpret_cast<const char*>(p + 14), p[13]);
    // entries must be 4-byte aligned and must not cross a sector boundary
    if (off % 4 != 0) return f;
    if ((off % 2048) + 14 + nm.size() > 2048) return f;
    int c = cmp_names(name, nm);
    if (c == 0) { f.ok = true; f.sector = sec; f.size = sz; f.attr = p[12]; return f; }
    uint16_t nxt = c < 0 ? left : right;
    if (nxt == 0) return f;
    off = uint32_t(nxt) * 4;
  }
  return f;
}

struct Extent { uint64_t first, count; std::string what; };

// Verifies an XISO that starts at byte `base` of `iso_path` against the source folder.
static void verify_image(const fs::path& iso_path, int64_t base, const fs::path& src, const char* label) {
  std::printf("  verificando '%s' como o console leria...\n", label);
  std::vector<uint8_t> img = read_file(iso_path);
  CHECK(img.size() >= size_t(base + 33 * 2048), "imagem pequena demais");
  if (img.size() < size_t(base + 33 * 2048)) return;
  const uint8_t* vd = &img[size_t(base + 32 * 2048)];
  const char magic[] = "MICROSOFT*XBOX*MEDIA";
  CHECK(std::memcmp(vd, magic, 20) == 0 && std::memcmp(vd + 0x7EC, magic, 20) == 0, "magic do descritor de volume");
  uint32_t root_sector = vd[0x14] | vd[0x15] << 8 | vd[0x16] << 16 | uint32_t(vd[0x17]) << 24;
  uint32_t root_size = vd[0x18] | vd[0x19] << 8 | vd[0x1A] << 16 | uint32_t(vd[0x1B]) << 24;
  CHECK(root_size % 2048 == 0 && root_size > 0, "tabela raiz com tamanho múltiplo de 2048");
  CHECK((img.size() - size_t(base)) % (32 * 2048) == 0 || base != 0, "imagem alinhada a 32 setores");

  std::vector<Extent> extents;
  extents.push_back({33, 0, ""});
  extents.pop_back();
  extents.push_back({root_sector, root_size / 2048, "<raiz>"});

  std::function<void(const fs::path&, uint32_t, uint32_t, const std::string&)> walk;
  walk = [&](const fs::path& dir, uint32_t tsector, uint32_t tsize, const std::string& rel) {
    for (auto& e : fs::directory_iterator(dir)) {
      std::string name = e.path().filename().string();
      Found f = lookup(img, base, tsector, tsize, to_cp1252(name));
      std::string relpath = rel.empty() ? name : rel + "/" + name;
      if (!f.ok) { std::printf("    não achou pela busca binária: %s\n", relpath.c_str()); ++g_failures; continue; }
      if (e.is_directory()) {
        CHECK((f.attr & 0x10) != 0, "atributo de diretório");
        CHECK(f.size % 2048 == 0 && f.size > 0, "tabela de diretório múltipla de 2048");
        extents.push_back({f.sector, f.size / 2048, relpath});
        walk(e.path(), f.sector, f.size, relpath);
      } else {
        CHECK((f.attr & 0x10) == 0, "arquivo não pode ter atributo de diretório");
        CHECK(f.size == e.file_size(), "tamanho do arquivo");
        uint64_t secs = std::max<uint64_t>(1, (f.size + 2047) / 2048);
        extents.push_back({f.sector, secs, relpath});
        if (f.size > 0) {
          std::vector<uint8_t> want = read_file(e.path());
          size_t at = size_t(base + int64_t(f.sector) * 2048);
          bool same = at + f.size <= img.size() && std::memcmp(&img[at], want.data(), f.size) == 0;
          if (!same) std::printf("    conteúdo diferente: %s\n", relpath.c_str());
          CHECK(same, "conteúdo do arquivo");
          // padding up to the sector boundary must be zero
          size_t pad = size_t((2048 - f.size % 2048) % 2048);
          bool zero = true;
          for (size_t i = 0; i < pad; ++i) zero = zero && img[at + f.size + i] == 0;
          CHECK(zero, "padding do setor zerado");
        }
      }
    }
  };
  walk(src, root_sector, root_size, "");

  std::sort(extents.begin(), extents.end(), [](const Extent& a, const Extent& b) { return a.first < b.first; });
  bool overlap = false;
  for (size_t i = 1; i < extents.size(); ++i)
    if (extents[i].first < extents[i - 1].first + extents[i - 1].count) overlap = true;
  CHECK(!overlap, "extents sobrepostos");
  CHECK(extents.front().first >= 33, "nada antes do setor 33");
}

// ------------------------------------------------------------------ tests

static int run_pack(const fs::path& src, const fs::path& iso, int32_t* cancel = nullptr) {
  int32_t prog = 0;
  int rc = xdvdfs_pack_dir(src.string().c_str(), iso.string().c_str(), &prog, cancel);
  if (rc == 0) CHECK(prog == 1000, "progresso termina em 1000");
  return rc;
}

int main() {
  const fs::path work = fs::temp_directory_path() / "xdvdfs_selftest";
  fs::remove_all(work);
  fs::create_directories(work);
  const fs::path game = work / "game";
  std::printf("[1] criando árvore de teste...\n");
  make_game_tree(game);
  auto snap = snapshot(game);
  int expect_files = 0, expect_dirs = 0;
  int64_t expect_bytes = 0;
  for (auto& kv : snap) {
    if (kv.second < 0) ++expect_dirs; else { ++expect_files; expect_bytes += kv.second; }
  }

  std::printf("[2] empacotar pasta -> XISO\n");
  const fs::path iso = work / "game.iso";
  CHECK(run_pack(game, iso) == 0, "pack_dir retornou OK");
  CHECK(xdvdfs_probe(iso.string().c_str()) == 1, "probe reconhece a imagem");
  CHECK(fs::file_size(iso) % (32 * 2048) == 0, "tamanho múltiplo de 64 KB");
  verify_image(iso, 0, game, "game.iso");

  std::printf("[3] abrir / listar\n");
  xdvdfs_image* im = nullptr;
  CHECK(xdvdfs_open(iso.string().c_str(), &im) == 0 && im, "open");
  xdvdfs_info info{};
  CHECK(xdvdfs_get_info(im, &info) == 0, "get_info");
  CHECK(info.file_count == expect_files, "contagem de arquivos");
  CHECK(info.dir_count == expect_dirs, "contagem de diretórios");
  CHECK(info.files_bytes == expect_bytes, "soma de bytes");
  CHECK(info.layout == XDVDFS_LAYOUT_XISO && info.volume_offset == 0, "layout XISO");
  CHECK(info.trimmed_bytes == (int64_t)fs::file_size(iso), "estimativa de tamanho enxuto == tamanho real");
  const int n = xdvdfs_entry_count(im);
  CHECK(n == expect_files + expect_dirs, "total de entradas");
  std::map<std::string, int64_t> listed;
  for (int i = 0; i < n; ++i) {
    char buf[1024]; int64_t sz = 0; int32_t isdir = 0;
    CHECK(xdvdfs_entry(im, i, buf, sizeof buf, &sz, &isdir) == 0, "entry");
    listed[buf] = isdir ? -1 : sz;
  }
  CHECK(listed == snap, "listagem == pasta original (inclui acentos e €)");
  char tiny[2];
  CHECK(xdvdfs_entry(im, 0, tiny, sizeof tiny, nullptr, nullptr) == XDVDFS_FFI_ERR_INVALID_ARG, "buffer pequeno é recusado");
  xdvdfs_close(im);

  std::printf("[4] extrair\n");
  const fs::path out = work / "out";
  int32_t prog = 0;
  CHECK(xdvdfs_unpack(iso.string().c_str(), out.string().c_str(), &prog, nullptr) == 0, "unpack OK");
  CHECK(prog == 1000, "progresso do unpack termina em 1000");
  CHECK(same_tree(game, out), "arquivos extraídos idênticos aos originais");

  std::printf("[5] reconstruir (rewrite) é determinístico\n");
  const fs::path iso2 = work / "game_rewritten.iso";
  CHECK(xdvdfs_rewrite(iso.string().c_str(), iso2.string().c_str(), nullptr, nullptr) == 0, "rewrite OK");
  CHECK(read_file(iso) == read_file(iso2), "rewrite de uma imagem enxuta gera os mesmos bytes");
  CHECK(xdvdfs_rewrite(iso.string().c_str(), iso.string().c_str(), nullptr, nullptr) == XDVDFS_FFI_ERR_INVALID_ARG,
        "rewrite não aceita saída == entrada");

  std::printf("[6] imagens estilo redump (XGD1/2/3) com partição de vídeo\n");
  const std::vector<uint8_t> iso_bytes = read_file(iso);
  const int64_t offsets[3] = {405798912LL, 265879552LL, 34078720LL};
  for (int k = 0; k < 3; ++k) {
    const fs::path big = work / ("redump_xgd" + std::to_string(k + 1) + ".iso");
    {
      std::ofstream f(big, std::ios::binary);
      f.close();
      fs::resize_file(big, (uintmax_t)offsets[k]);  // sparse "video partition"
      std::ofstream a(big, std::ios::binary | std::ios::app);
      a.write(reinterpret_cast<const char*>(iso_bytes.data()), (std::streamsize)iso_bytes.size());
    }
    CHECK(xdvdfs_probe(big.string().c_str()) == 1, "probe vê o volume no offset XGD");
    xdvdfs_image* bi = nullptr;
    CHECK(xdvdfs_open(big.string().c_str(), &bi) == 0, "open XGD");
    xdvdfs_info bin{};
    xdvdfs_get_info(bi, &bin);
    CHECK(bin.layout == k + 1 && bin.volume_offset == offsets[k], "layout/offset detectados");
    CHECK(bin.file_count == expect_files, "arquivos no XGD");
    xdvdfs_close(bi);
    const fs::path lean = work / ("lean_xgd" + std::to_string(k + 1) + ".iso");
    CHECK(xdvdfs_rewrite(big.string().c_str(), lean.string().c_str(), nullptr, nullptr) == 0, "rewrite XGD");
    CHECK(read_file(lean) == iso_bytes, "XGD reduzido == XISO original (mesmos bytes)");
    fs::remove(big);
  }

  std::printf("[7] erros esperados\n");
  {
    const fs::path d = work / "dup";
    write_file(d / "a.txt", pattern(10, 1));
    write_file(d / "A.TXT", pattern(10, 2));
    int rc = run_pack(d, work / "dup.iso");
    if (rc == 0) std::printf("  (sistema de arquivos sem distinção de maiúsculas: teste de duplicata ignorado)\n");
    else CHECK(rc == XDVDFS_FFI_ERR_NAME, "nomes duplicados (sem distinguir maiúsculas) dão ERR_NAME");
    CHECK(!fs::exists(work / "dup.iso"), "nenhuma saída parcial após erro");
  }
  {
    const fs::path d = work / "japa";
    write_file(d / "\xE6\x97\xA5\xE6\x9C\xAC.txt", pattern(10, 1));
    CHECK(run_pack(d, work / "japa.iso") == XDVDFS_FFI_ERR_NAME, "nome fora do Windows-1252 dá ERR_NAME");
  }
  {
    const fs::path d = work / "toomany";
    for (int i = 0; i < 12000; ++i) {
      char name[32];
      std::snprintf(name, sizeof name, "f%05d.bin", i);
      write_file(d / name, {1});
    }
    CHECK(run_pack(d, work / "toomany.iso") == XDVDFS_FFI_ERR_TOO_LARGE, "diretório com entradas demais dá ERR_TOO_LARGE");
  }
  {
    int32_t cancel = 1;
    CHECK(run_pack(game, work / "cancelled.iso", &cancel) == XDVDFS_FFI_ERR_CANCELLED, "cancelamento");
    CHECK(!fs::exists(work / "cancelled.iso"), "saída parcial removida ao cancelar");
    CHECK(run_pack(game, game / "inside.iso") == XDVDFS_FFI_ERR_INVALID_ARG, "saída dentro da pasta de origem é recusada");
  }
  {
    std::ofstream(work / "notxbox.bin", std::ios::binary) << std::string(200000, 'x');
    CHECK(xdvdfs_probe((work / "notxbox.bin").string().c_str()) == 0, "probe recusa arquivo qualquer");
    xdvdfs_image* bad = nullptr;
    CHECK(xdvdfs_open((work / "notxbox.bin").string().c_str(), &bad) == XDVDFS_FFI_ERR_INVALID_IMAGE && !bad,
          "open recusa arquivo qualquer");
    CHECK(xdvdfs_probe((work / "nao_existe.iso").string().c_str()) == XDVDFS_FFI_ERR_OPEN_INPUT, "probe de arquivo inexistente");
  }

  std::printf("[8] imagem truncada não derruba nada\n");
  {
    std::vector<uint8_t> cut(iso_bytes.begin(), iso_bytes.begin() + (long)(iso_bytes.size() / 2));
    write_file(work / "cut.iso", cut);
    xdvdfs_image* ci = nullptr;
    int rc = xdvdfs_open((work / "cut.iso").string().c_str(), &ci);
    CHECK(rc == XDVDFS_FFI_ERR_INVALID_IMAGE, "imagem truncada é detectada");
    if (ci) xdvdfs_close(ci);
  }

  fs::remove_all(work);
  if (g_failures == 0) std::printf("\nTUDO OK\n");
  else std::printf("\n%d verificação(ões) falharam\n", g_failures);
  return g_failures == 0 ? 0 : 1;
}
