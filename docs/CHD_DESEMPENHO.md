# CHD: como ficou mais rápido (e menor)

Este documento explica **o que mudou** na criação de arquivos CHD do Final ROM e
**como reproduzir as medições**.

> **Resumo:** o perfil **Rápido** (padrão) cria CHD cerca de **5× mais rápido** que o
> `chdman` padrão e com arquivo **menor**; o **Turbo** chega a **~9×**; o **Compacto** gera o
> menor arquivo (**~19% menor**) e ainda é mais rápido que o padrão. Todos os perfis geram
> **CHD v5 padrão**, que o `chdman`, o MAME e os emuladores baseados em libchdr leem normalmente.

## Por que não criei um formato novo

CHD é um formato aberto lido por dezenas de emuladores. Um formato próprio (ou um codec
próprio dentro do CHD) faria os arquivos **não abrirem em nenhum emulador**. Por isso o "método
novo" está **todo no codificador** (o lado que cria o arquivo): o decodificador, e portanto
qualquer emulador, continua igual.

## O que o `chdman` padrão faz (e por que é lento)

1. **Experimenta todos os codecs em cada bloco** e guarda o menor. Em DVD isso é
   `lzma,zlib,huff,flac`; em CD, `cdlz,cdzl,cdfl`. O LZMA quase sempre vence, então
   o tempo gasto com os outros é desperdício.
2. **LZMA em nível alto fixo** em blocos minúsculos (4 KB em DVD; 19 584 bytes em CD): a
   compressão é pior (pouco contexto por bloco) e o custo por bloco é alto.
3. **Zstandard no nível 22 fixo** (o máximo): lento demais para ser útil.
4. **Tenta comprimir tudo**, até vídeo e áudio já comprimidos (que o LZMA não consegue
   reduzir), que é o pior caso de tempo.

## O que o Final ROM faz agora

Tudo isso é *só do codificador* (`packages/chdman_ffi/src/chd/util/chdcodec.cpp`):

| Técnica | Efeito |
|---|---|
| **Blocos maiores** (64 KB em DVD, 32 quadros em CD) | Menos blocos, mais contexto: arquivo bem menor e mais rápido. |
| **LZMA em modo rápido** (`lzmaLevel: 3`) | ~3× mais rápido que o nível padrão, ~5% maior. Só o *esforço* do codificador muda; o decodificador não vê diferença. |
| **Zstandard configurável** (`zstdLevel`) | Em vez do nível 22 fixo, nível 9 no Turbo. O nível não é gravado no arquivo. |
| **Codificador adaptativo** (`adaptive`) | Descarta rápido blocos que não comprimem (vídeo/áudio já comprimidos) sem rodar o LZMA, e em setores de dados de CD não perde tempo com FLAC/Deflate. Ver abaixo. |
| **Todos os núcleos** | O perfil "Equilibrado" de desempenho usa `núcleos − 1` threads (antes, metade). |

### O codificador adaptativo

* **Teste de incompressibilidade.** Antes de gastar tempo com o LZMA, cada bloco passa por dois
  testes baratos: (1) uma estimativa de entropia com contexto de 1 byte (o que o codificador
  de literais do LZMA consegue aproveitar) e (2) uma passada rápida de zstd nível 1 com
  literais em Huffman. Só se **ambos** disserem que o bloco não encolhe, ele é gravado sem
  compressão. Qualquer dúvida → o bloco segue para o codec de verdade, então o **tamanho final
  não muda** (nos testes ficou idêntico, byte a byte).
* **Atalho em CD.** Se todos os quadros do bloco começam com o padrão de sincronismo de setor de
  dados, só o primeiro codec (`cdlz`/`cdzs`) é tentado. Blocos de áudio (ou sem sincronismo)
  continuam tentando todos, inclusive `cdfl` (FLAC), para não perder compressão em áudio.

## Perfis

| Perfil | DVD | CD | Quando usar |
|---|---|---|---|
| **Turbo** | zstd nível 9, blocos de 64 KB | `cdzs,cdfl`, 32 quadros | O mais rápido. Exige emulador que leia CHD com zstd (versões recentes). |
| **Rápido** *(padrão)* | LZMA modo rápido, 64 KB | `cdlz,cdfl`, 32 quadros | Melhor equilíbrio; funciona em qualquer emulador. |
| **Compacto** | LZMA normal, 128 KB | `cdlz,cdfl`, 64 quadros | Menor arquivo possível. |
| **Padrão (chdman)** | Lista e bloco padrão do chdman | idem | Para ferramentas que exigem exatamente isso. |
| **Personalizado** | Codecs e bloco das Configurações | idem | Uso avançado. |

> Blocos grandes deixam a leitura *aleatória* um pouco mais lenta no emulador (ele descomprime o
> bloco inteiro para ler um setor). Se notar engasgos num celular fraco, use **Padrão (chdman)**.

## Medições

Máquina de teste: 1 núcleo, dados **sintéticos** (mistura de executáveis, texto, áudio
PCM, texturas, zeros e dados aleatórios imitando vídeo). **Não são discos de jogos reais**: os
números absolutos variam conforme o conteúdo, mas as técnicas acima valem para qualquer disco.
Cada arquivo foi **extraído de volta e comparado byte a byte** com o original.

**DVD (amostra de 16 MiB, mistura realista), 1 núcleo**

| Configuração | Tempo | Tamanho | Velocidade vs. padrão | Tamanho vs. padrão |
|---|---:|---:|---:|---:|
| chdman padrão (`lzma,zlib,huff,flac`, bloco 4 KB) | 6,29 s | 5,55 MB | 1,0× | — |
| **Compacto** (LZMA, 128 KB) | 3,86 s | 4,47 MB | **1,6×** | **−19,4%** |
| **Rápido** (LZMA modo rápido, 64 KB) | 1,23 s | 4,80 MB | **5,1×** | **−13,5%** |
| **Turbo** (zstd 9, 64 KB) | 0,69 s | 5,40 MB | **9,1×** | −2,7% |

**DVD com muito vídeo (12 MiB, 72% incompressível)**

| Configuração | Tempo | Tamanho |
|---|---:|---:|
| chdman padrão | 4,58 s | 9,62 MB |
| **Rápido** (com codificador adaptativo) | 0,75 s (**6,1×**) | 9,27 MB (−3,6%) |

**CD de dados (16 MiB em setores brutos de 2352 bytes)**

| Configuração | Tempo | Tamanho |
|---|---:|---:|
| chdman padrão (`cdlz,cdzl,cdfl`) | 7,16 s | 5,04 MB |
| **Rápido** (`cdlz`, LZMA modo rápido, 32 quadros) | 1,34 s (**5,3×**) | 4,91 MB (−2,6%) |
| **Turbo** (`cdzs` nível 9) | 0,81 s (**8,8×**) | 5,50 MB (+9,1%) |

Em **CD de áudio** o resultado é o mesmo do padrão (o tempo é dominado pelo FLAC e o tamanho
não muda). Em máquinas com vários núcleos, as velocidades acima escalam com o número de threads,
porque cada bloco é comprimido de forma independente (a correção do modo multithread foi
verificada: o arquivo gerado é válido e idêntico ao extraído).

### Detalhes: tamanho do bloco e nível do zstd

Mesma amostra de DVD de 16 MiB, 1 núcleo.

**Tamanho do bloco (LZMA modo normal)**

| Bloco | Tempo | Tamanho |
|---:|---:|---:|
| 4 KB (padrão do chdman em DVD) | 3,00 s | 5,56 MB |
| 16 KB | 3,17 s | 4,92 MB |
| 32 KB | 3,35 s | 4,73 MB |
| 64 KB | 3,51 s | 4,58 MB |
| 128 KB | 3,86 s | 4,47 MB |
| 256 KB | 3,94 s | 4,39 MB |

Passar de 4 KB para 16 KB já encolhe o arquivo em ~11% e cada dobra seguinte em ~2% a 4%, quase sem
custo de tempo, mas blocos maiores deixam a leitura aleatória no emulador mais lenta; por isso os perfis ficam em 64 KB (Rápido, Turbo) e 128 KB (Compacto).

**Zstandard por nível (bloco de 64 KB)**

| Nível | Tempo | Tamanho |
|---:|---:|---:|
| 1 | 0,41 s | 6,05 MB |
| 3 | 0,45 s | 5,81 MB |
| 6 | 0,58 s | 5,43 MB |
| **9 (Turbo)** | **0,69 s** | **5,40 MB** |
| 12 | 1,14 s | 5,40 MB |
| 15 | 2,03 s | 5,10 MB |
| 19 | 4,45 s | 5,02 MB |
| 22 (fixo no chdman) | 4,77 s | 5,02 MB |

O nível 22 que o `chdman` usa é ~7× mais lento que o 9 para só ~7% de ganho; por isso ele deixou
de ser fixo.

### Reproduzir

```bash
cd packages/chdman_ffi/tools/bench
python3 gen_testdata.py                 # cria as imagens de teste em ./data
make -j"$(nproc)"                       # compila o motor CHD + o harness (Linux, precisa de zlib-dev)
./run_bench.sh                          # roda o padrão vs. perfis e confere a ida-e-volta
```

## Como usar a API nativa

`ChdOptions` (Dart) ganhou os campos `zstdLevel`, `lzmaLevel`, `adaptive` e `probePermille`; em C,
`chdman_options` ganhou os mesmos. Valor `0` em todos = comportamento original do chdman.
`ChdProfile.optionsFor(...)` (em `lib/settings/chd_profile.dart`) monta as opções de cada perfil.
