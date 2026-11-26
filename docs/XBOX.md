# Xbox (original): reduzir ISO, extrair e criar XISO

A aba **Xbox** trabalha com imagens de disco do **Xbox original** (sistema de arquivos XDVDFS).
O motor é uma implementação própria em C++ (`packages/xdvdfs_ffi`), escrita a partir do
formato e das convenções de empacotamento do projeto
[xdvdfs](https://github.com/antangelo/xdvdfs) de antangelo (licença MIT), por isso funciona em
todas as plataformas do app sem precisar de Rust.

## O que dá para fazer

| Ação | O que faz |
|---|---|
| **Reduzir ISO** | Lê um dump completo (Redump, com a "partição de vídeo" na frente) ou uma XISO e grava uma **XISO enxuta**: sem a partição de vídeo e sem setores vazios/preenchimento. Os arquivos do jogo não mudam. Mostra o tamanho estimado antes de começar. |
| **Extrair arquivos** | Copia todos os arquivos do jogo (`default.xbe`, mídia…) para uma pasta. |
| **Criar ISO** | Monta uma XISO a partir de uma pasta com os arquivos do jogo. |
| **Ver arquivos** | Lista o conteúdo da imagem (ícone de lista ao lado do arquivo). |

Também há detecção automática na aba **CHD**: uma `.iso` de Xbox é reconhecida e gravada como
**CHD de DVD**.

## Formatos reconhecidos

* XISO simples (volume no início do arquivo).
* Dumps completos com a partição de vídeo: XGD1 (`0x18300000`), XGD2 (`0x0FD90000`) e
  XGD3 (`0x02080000`). O offset é detectado sozinho.

## Limites

* Só **Xbox original** (não Xbox 360).
* Arquivos de até **4 GiB** (limite do formato) e cerca de 64 KB de entradas por pasta.
* Nomes em **Windows-1252**, únicos sem diferenciar maiúsculas de minúsculas.
* A compressão **CCI/CSO** do `xdvdfs compress` **não** foi incluída.
* A soma de verificação (`md5`) do `xdvdfs` não foi incluída (use a aba **Hash**).
* Criar ISO a partir de pasta não está disponível no iOS (não há seletor de pastas).

## Como foi testado

`packages/xdvdfs_ffi/selftest/xdvdfs_selftest.cpp` (nativo, sem Flutter) monta uma pasta de jogo
sintética (arquivos de 0, 2047, 2048, 2049 bytes e vários MB, nomes com acentos e `€`, um diretório
com 3000 arquivos, pastas vazias) e verifica:

* a imagem **como o console a lê**: busca binária independente de cada caminho nas tabelas de
  diretório, alinhamento de entradas, extents sem sobreposição e conteúdo byte a byte;
* a extração idêntica ao original;
* a reconstrução **determinística** (reescrever uma XISO enxuta gera os mesmos bytes);
* imagens XGD1/2/3 reduzidas ficam **idênticas** à XISO original;
* erros esperados (nomes duplicados, nomes fora do Windows-1252, diretório grande demais,
  cancelamento, saída dentro da pasta de origem, arquivo truncado).

```bash
cd packages/xdvdfs_ffi/selftest
g++ -std=c++17 -O2 -I../src ../src/xdvdfs_ffi.cpp xdvdfs_selftest.cpp -o xdvdfs_selftest && ./xdvdfs_selftest
```

> **Importante:** eu não tinha um console nem um emulador para testar as imagens geradas. A
> validação é pelo formato e pela leitura independente descrita acima; antes de gravar um disco
> ou depender de uma XISO nova, teste-a no **xemu**.
