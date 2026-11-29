# fastchd — CHD / ISO / CSO / pasta para PS1, PS2 e PSP

Converte imagens de disco **bem mais rápido** que o `chdman` padrão, com o mesmo tamanho (ou menor), e faz o caminho de volta.
C++17, só precisa de zlib (zstd é opcional). CLI + API C (`libfastchd.so`) para Flutter/Dart/JNI.

| comando | faz |
|---|---|
| `fastchd create jogo.iso\|.cso\|.cue\|.bin jogo.chd` | ISO / CSO / BIN+CUE → CHD |
| `fastchd convert <entrada> <saída>` | qualquer imagem → `.iso`, `.cso`, `.chd` ou `.cue`(+`.bin`, a partir de um CHD). `extract` é sinônimo |
| `fastchd unpack <entrada> pasta/` | ISO / CSO / CHD / BIN+CUE → **pasta** com os arquivos do disco |
| `fastchd pack pasta/ saída.iso\|.cso\|.chd` | **pasta** → ISO, CSO ou CHD (arquivos podem ter sido editados) |
| `fastchd verify jogo.chd [original]` | confere CRC16, SHA‑1 e (opcional) compara com a imagem original (ISO, CSO ou BIN/CUE) |
| `fastchd cue jogo.bin` | cria o `.cue` de um `.bin` solto (isso também é feito sozinho ao converter um `.bin` sem `.cue`) |

A entrada é detectada pelo conteúdo/extensão; a plataforma (PSP, PS2) é detectada olhando o disco.

## Por plataforma

**PS2** — `fastchd create jogo.iso jogo.chd --profile 2` → CHD tipo CD (NetherSX2/AetherSX2/PCSX2 antigo leem). `--dvd` gera tipo DVD (PCSX2 de abr/2023 em diante, ARMSX2).
`--max-size 1.14GiB --ensure` = "quero até X, o mais rápido possível".

**PSP** — CSO pode virar ISO ou CHD, e o contrário:
```sh
./fastchd convert jogo.cso jogo.iso        # CSO → ISO
./fastchd create  jogo.cso jogo.chd        # CSO/ISO → CHD (PSP detectado: tipo DVD, hunks de 16 KiB, o que o PPSSPP lê mais rápido)
./fastchd convert jogo.chd jogo.cso        # CHD → CSO   (ou .iso)
./fastchd unpack  jogo.cso "jogo/"         # → pasta (PSP_GAME/ ...)
./fastchd pack    "jogo/" jogo.iso         # pasta → ISO | .cso | .chd
```
CSO v1/v2 (deflate) é lido; ZSO (LZ4) não. CSO gravado: blocos de 2048 B, deflate nível 9.

**PS1** — `.bin/.cue`, vários `.bin` (um por faixa) ou `.bin` solto:
```sh
./fastchd create  jogo.cue jogo.chd        # todas as faixas (dados + áudio, pregaps) → CHD
./fastchd create  jogo.bin jogo.chd        # sem .cue: ele é criado ao lado do .bin
./fastchd convert jogo.cue jogo.iso        # ISO só da faixa de dados (2048 B/setor)
./fastchd unpack  jogo.cue "jogo/"         # pasta com os arquivos do disco
./fastchd convert jogo.chd jogo.cue        # CHD → jogo.bin + jogo.cue (um .bin, todas as faixas)
```
Para um `.bin` solto o programa olha os setores: dados (com sincronismo de CD) primeiro e, se o fim do arquivo não tiver sincronismo, uma faixa de áudio depois.
Não dá para descobrir onde cada faixa de áudio começa sem o `.cue`; nesse caso as faixas de áudio viram uma só (as faixas continuam todas no CHD).

## O que cada formato guarda (importante)

* **CHD de PS1 = disco completo** (dados + áudio). **ISO/pasta de PS1 = só os 2048 bytes de dados da faixa 1**: sem trilhas de áudio e sem os
  setores XA (vídeos/áudio de alguns jogos). Para guardar o jogo inteiro use CHD ou BIN/CUE.
* **Áudio de CD sai maior que no chdman**: ele usa FLAC (`cdfl`) e eu não escrevi um codificador FLAC (não consegui validar contra o libFLAC); o áudio vai com LZMA.
  Jogos sem trilhas de áudio ficam do mesmo tamanho.
* PS1 → pasta é só de ida e volta para ISO/CHD‑de‑dados (não regenera setores brutos de CD).

## Pasta: extrair, editar, reconstruir

`unpack` grava os arquivos e a pasta oculta `.fastchd/` (**não apague**): manifesto com o setor de cada arquivo + "esqueleto" do disco
(área de sistema, descritores, diretórios, folgas, dados escondidos). Por isso:

* pasta **sem alterações → ISO/CSO/CHD idêntico ao original, byte a byte** (testado);
* arquivo **do mesmo tamanho ou menor** → fica no mesmo setor, o registro de diretório é atualizado;
* arquivo **maior que isso** → vai para o **fim da imagem** e o diretório aponta para lá (os demais não mudam de lugar). Jogos que gravam o endereço
  desse arquivo no executável podem não achá‑lo (o programa avisa);
* arquivos novos que não existem no disco original são ignorados (com aviso).

Limites: só ISO9660 (o normal em PS1/PS2/PSP); árvore Joliet não é atualizada; CHDs com `flac`/`huff` (o chdman às vezes usa `cdfl` em áudio PCM) não
podem ser extraídos aqui — use `chdman extractcd`.

## Resultados

**POCO F6** (relatado por quem testou, PS2, perfil 2, contra o app que usava antes): God Hand 84,20 s → **26,36 s**, Colesão 251,67 s → **32,01 s**, mesmo tamanho
do chdman/Final ROM; os CHDs rodaram no NetherSX2 e no AetherSX2. `unpack` + `pack` para CHD do God Hand: 25 s, `verify` 18 s, idêntico à ISO.

**x86, 1 núcleo, imagens sintéticas** vs. emulação do `chdman createcd` (LZMA‑9 + zlib‑9): perfil 2 = 11–13× mais rápido e 0,7–1,5 % menor.
PSP/PS1 foram testados só com imagens sintéticas (ver abaixo); não tenho números de jogos reais.

## Compilar

```sh
# Termux ou terminal do AndroidIDE
pkg install clang zlib          # (opcional: pkg install zstd  e  ZSTD=1 ./build.sh)
./build.sh                      # gera ./fastchd e ./libfastchd.so
sh tests/run_tests.sh           # testes (precisa de python3)
```
`.github/workflows/build.yml` roda os testes e gera `fastchd` e `libfastchd.so` para **arm64-v8a** (workflow escrito, nunca executado por mim).
Opções de CHD: `--profile 1..4`, `--max-size`, `--ensure`, `--hunk BYTES` (use `--hunk 19584` para o mesmo hunk do chdman), `--dvd/--cd`, `--psp/--ps2`, `--threads`, `--zstd`.

## Como funciona (o "método")

1. **Um codec só por hunk** (o chdman tenta 4 e guarda o menor).
2. **Porta de entropia**: amostra de 4 KiB por hunk; mídia/arquivos já comprimidos não passam pelo LZMA. No tipo CD vão como `cdzl` (deflate só com literais e Huffman
   por hunk: ~8,00 bit/byte, ~12× mais rápido que o LZMA); no tipo DVD são gravados crus.
3. **LZMA próprio** (`src/lzma_enc.cpp`): guloso/lazy, cadeias de hash, rep‑matches, atalho para zeros, codificador de intervalo sem desvios. LZMA1 padrão (lc3 lp0 pb2).
4. **Hunks maiores** compensam o parser mais leve; **dedup** de hunks idênticos; **pipeline multi‑thread** com saída determinística; SHA‑1 em thread paralela; E/S por file descriptor.
5. `--max-size`: amostra ~2 % da imagem, estima o tamanho de cada perfil e usa o mais rápido que cabe.
6. PS1: faixas na convenção do chdman/libchdr (cada faixa alinhada a 4 frames, pregap com `INDEX 00` guardado como `PGTYPE:V…`, áudio em big‑endian), verificado
   contra a forma como o DuckStation lê os metadados.

## Validação

`tests/run_tests.sh`: CRC16/SHA‑1/mapa V5, encoders deflate e LZMA contra **zlib/liblzma**, CHD CD+DVD em 4 perfis conferidos pelo verificador C++ e por
`tools/chd_verify.py` (leitor independente, porte do libchdr, multi‑faixa), tamanhos ímpares, saída determinística, `--max-size`, extract/unpack/pack
(`tools/iso9660_ls.py` independente), **PSP** (CSO escrito por mim e por `tools/cso_tool.py`, alinhamento 0 e 2, CSO→CHD→ISO/CSO, pasta) e **PS1**
(3 faixas com pregaps, multi‑bin dá o mesmo CHD, `.bin` sem `.cue`, CHD→BIN/CUE→CHD idêntico, ISO/pasta). Ainda não rodei contra o `chdman` real, o libchdr nativo nem
emuladores de PS1/PSP; o SHA‑1 combinado do cabeçalho segue minha reconstrução da fórmula do MAME (o SHA‑1 bruto está certo).

## Estrutura

`src/lzma_enc.*` · `src/deflate_lit.*` · `src/chd_format.*` · `src/fastchd.cpp` (pipeline + API C) · `src/chd_read.*` (leitor, extração, BIN/CUE) · `src/verify.cpp` ·
`src/iso9660.*` · `src/folder.cpp` · `src/cso.*` · `src/disc.*` (BIN/CUE) · `src/input.*` (detecção) · `src/convert.cpp` · `include/fastchd.h` · `examples/dart_ffi.dart` · `tools/` · `tests/`.

MIT.
