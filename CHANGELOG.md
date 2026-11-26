# Alterações

## Esta versão (fork em português + Xbox + CHD rápido)

### CHD
- Novos **perfis de compressão** (Turbo, Rápido, Compacto, Padrão, Personalizado), com Rápido como padrão.
- Motor nativo com **codificador adaptativo**, nível de LZMA e de zstd configuráveis (só do lado
  do codificador; o arquivo continua sendo CHD v5 padrão). ~5× mais rápido e menor que o `chdman`
  padrão nos testes sintéticos; ver `docs/CHD_DESEMPENHO.md`.
- Detecção automática de CD/DVD/Xbox por arquivo, fila com tipos misturados, tempo restante e
  resumo da economia de espaço.
- Perfil "Equilibrado" de desempenho passa a usar `núcleos − 1` threads (antes, metade).

### Xbox
- Nova aba **Xbox** e plugin `xdvdfs_ffi` (C++17): reduzir ISO (XGD1/2/3 → XISO enxuta),
  extrair arquivos, criar XISO a partir de pasta e listar o conteúdo. Autoteste nativo incluso.

### Interface
- Tradução completa para **português do Brasil** (`pt`), inclusive Configurações, créditos e o
  seletor de arquivos do Android. Textos novos ficam em inglês nos outros idiomas até serem traduzidos.
- Telas de CHD e Xbox com estados vazios explicativos, descrição de cada modo/perfil e botões
  rotulados em português.

### Outros
- Testes Dart para perfis de CHD, formatação e consistência da tradução.
- Workflow `native-selftest.yml` para o autoteste do motor Xbox.
