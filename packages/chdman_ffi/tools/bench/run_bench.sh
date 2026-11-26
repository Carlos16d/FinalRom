#!/bin/bash
# Compara o chdman padrão com os perfis do Final ROM e confere a ida-e-volta.
# Uso: ./run_bench.sh   (depois de `python3 gen_testdata.py` e `make`)
cd "$(dirname "$0")/data" || exit 1
B=../bench
r() { $B "$@" | sed 's/entrada=[0-9]* //'; }

echo "## DVD (s16.iso): padrão do chdman vs perfis   [args: modo entrada saída codecs bloco threads zstd lzma adaptivo]"
r dvd s16.iso /tmp/b_std.chd   -    0     1 0 0 0   # chdman padrão (lzma,zlib,huff,flac; bloco 4 KB)
r dvd s16.iso /tmp/b_cmp.chd   lzma 131072 1 0 0 1  # Compacto
r dvd s16.iso /tmp/b_fast.chd  lzma 65536  1 0 3 1  # Rápido
r dvd s16.iso /tmp/b_turbo.chd zstd 65536  1 9 0 1  # Turbo

echo "## DVD com muito vídeo (v12.iso)"
r dvd v12.iso /tmp/v_std.chd  -    0     1 0 0 0
r dvd v12.iso /tmp/v_fast.chd lzma 65536 1 0 3 1

echo "## CD de dados com setores brutos (cd_raw.cue)"
r cd cd_raw.cue /tmp/c_std.chd  cdlz,cdzl,cdfl 0     1 0 0 0
r cd cd_raw.cue /tmp/c_fast.chd cdlz           78336 1 0 3 1
r cd cd_raw.cue /tmp/c_turbo.chd cdzs          78336 1 9 0 1

echo "## Ida-e-volta (extrai e compara com o original)"
for f in b_cmp b_fast b_turbo; do
  $B xdvd /tmp/$f.chd /tmp/rt.iso - 0 1 >/dev/null && cmp /tmp/rt.iso s16.iso && echo "OK $f"
done
$B xdvd /tmp/v_fast.chd /tmp/rt.iso - 0 1 >/dev/null && cmp /tmp/rt.iso v12.iso && echo "OK v_fast"
for f in c_fast c_turbo; do
  $B xcd /tmp/$f.chd /tmp/rtc.cue - 0 1 >/dev/null && cmp -n "$(stat -c %s cd_raw.bin)" /tmp/rtc.cue.bin cd_raw.bin && echo "OK $f"
done
