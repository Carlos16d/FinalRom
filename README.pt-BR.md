# Final ROM (versão em português)

O Final ROM é um utilitário **100% offline** para trabalhar com ROMs e imagens de jogos: tudo roda
no seu aparelho, sem contas, servidores ou internet. Esta versão traz a **interface em português
do Brasil**, o suporte a **imagens de Xbox original** e um **motor de CHD muito mais rápido**.

## Funcionalidades

- **3DS** – descriptografar e criptografar ROMs `.3ds`.
- **Switch** – comprimir/descomprimir NSP/NSZ e XCI/XCZ; mesclar e separar pacotes.
- **CHD** – criar e extrair CHD, com perfis **Turbo**, **Rápido**, **Compacto** e **Padrão (chdman)**.
  Detecta sozinho se o arquivo é de CD ou DVD (inclusive `.iso` de Xbox).
- **Xbox** – **reduzir ISO** (tira a partição de vídeo e o espaço vazio de um dump Redump),
  **extrair arquivos**, **criar ISO** a partir de uma pasta e **ver o conteúdo** da imagem.
- **Patches** – IPS, UPS, BPS, APS, PPF, EBP, DPS e xdelta.
- **Hash** – calcular hashes para conferir seus arquivos.

## Novidades desta versão

| | |
|---|---|
| **CHD ~5× mais rápido** | O perfil *Rápido* (padrão) cria CHD ~5× mais rápido que o `chdman` padrão e com arquivo menor; o *Turbo* chega a ~9× e o *Compacto* gera arquivos ~19% menores. O formato continua sendo CHD v5 padrão. Veja [docs/CHD_DESEMPENHO.md](docs/CHD_DESEMPENHO.md). |
| **Xbox original** | Nova aba **Xbox**. Veja [docs/XBOX.md](docs/XBOX.md). |
| **Português do Brasil** | Interface completa em `pt` (Configurações → Idioma → Português). Em aparelhos com o sistema em português, é escolhida automaticamente. |
| **Tempo restante e economia** | As abas de CHD e Xbox mostram o tempo restante e, no fim, quanto espaço foi economizado. |

## Como usar (resumo)

1. Escolha a aba (CHD, Xbox…).
2. Toque em **Adicionar arquivos** (ou arraste os arquivos para a janela).
3. Ajuste as opções (tipo de disco, perfil de compressão…).
4. Toque no botão de ação. Por padrão, o resultado é gravado **ao lado do arquivo original**,
   sem alterá-lo.

## Compilar

```bash
flutter pub get          # também gera os arquivos de tradução
flutter analyze
flutter test
flutter run -d <dispositivo>
```

Testes nativos (sem Flutter), úteis em CI:

```bash
cd packages/xdvdfs_ffi/selftest && g++ -std=c++17 -O2 -I../src ../src/xdvdfs_ffi.cpp xdvdfs_selftest.cpp -o /tmp/xdvdfs_selftest && /tmp/xdvdfs_selftest
```

Benchmark do motor CHD: `packages/chdman_ffi/tools/bench`.

## Avisos

- Você é responsável pelos arquivos que processa. Use apenas conteúdo que você possui legalmente.
- O Final ROM não inclui nem baixa jogos ou chaves de criptografia.
- Imagens de Xbox geradas pela aba **Xbox** foram validadas pelo formato; teste no **xemu** antes
  de depender delas (veja [docs/XBOX.md](docs/XBOX.md)).

## Licença e créditos

Este projeto é um *fork* do **Final ROM** de [Yasome](https://github.com/Yasome/FinalRom) e
mantém a licença **GPL-3.0-or-later** (arquivo [LICENSE](LICENSE)). Ao publicar sua versão,
**mantenha a licença e os créditos** do projeto original.

Créditos: [MAME](https://mamedev.org) (CHD), [xdvdfs](https://github.com/antangelo/xdvdfs)
(antangelo, MIT – formato XDVDFS), UniPatcher, NSZ, xdelta, Zstandard e b3DS, conforme
descrito em [README.md](README.md) e em `packages/xdvdfs_ffi/THIRD_PARTY_NOTICES.md`.
