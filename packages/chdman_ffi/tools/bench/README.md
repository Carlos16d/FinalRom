# Benchmark do motor CHD

Compila o **mesmo código nativo** do plugin (`../../src`) como um programa de linha de comando para
medir velocidade e tamanho, e confere se cada CHD volta idêntico ao original. Veja
[`docs/CHD_DESEMPENHO.md`](../../../../docs/CHD_DESEMPENHO.md) para os resultados.

Requisitos: Linux/macOS, `g++` com C++20, `make`, `python3` com `numpy`, e a biblioteca zlib
(`zlib1g-dev`). Zstandard, LZMA, FLAC e utf8proc usam as cópias vendoradas.

```bash
python3 gen_testdata.py   # imagens sintéticas em ./data
make -j"$(nproc)"         # gera ./bench
./run_bench.sh
```

Uso direto:

```
./bench <dvd|cd|xdvd|xcd> <entrada> <saída> <codecs|-> <bloco> <threads> [zstd] [lzma] [adaptivo]
```

`xdvd` / `xcd` extraem um CHD de DVD / CD. Os parâmetros finais são os campos novos de
`chdman_options`: nível do zstd (1–22), esforço do LZMA (2–9) e codificador adaptativo (0/1).
