# Final ROM — Native Android (Kotlin + Jetpack Compose)

Rewrite of the Final ROM app **100% nativo para Android**, sem Flutter/Dart.
UI em Kotlin + Compose Material 3, com visual de vidro fosco (glass) nativo, e
o motor pesado de compressão rodando em C++ (`fastchd`) chamado via JNI.

> Objetivo: o Android é a única plataforma; performance, tamanho de APK e
> aparência nativa vêm antes de multiplataforma.

## Requisitos de build

- Android Studio Ladybug (2024.2) ou mais novo
- JDK 17
- Android SDK 35 (`compileSdk = 35`, `minSdk = 24`, `targetSdk = 35`)
- NDK 26.x + CMake (Android Studio baixa automaticamente pelo plugin)
- Gradle 8.9 (wrapper incluso)

## Build

Abra a pasta `final-rom-native` no Android Studio (Ladybug+) e deixe ele
sincronizar o Gradle — ele gera o `gradlew`/wrapper automaticamente. Pela
linha de comando com Gradle 8.9 instalado:

```bash
cd final-rom-native
gradle assembleRelease
# APK: app/build/outputs/apk/release/app-release.apk
```

Debug:

```bash
gradle installDebug
```

Estados nativos: `arm64-v8a` (primário) e `armeabi-v7a`. Release usa R8 +
`shrinkResources`, LTO no `.so`, símbolos internos ocultos e alinhamento de
página 16 KB (Android 15).

## Arquitetura

```
app/src/main/
├─ cpp/
│  ├─ CMakeLists.txt        # zlib + zstd estáticos + fastchd core + libfastchd_jni.so
│  ├─ jni_bridge.cpp        # ponte JNI → fchd_ffi_run (ABI C testada)
│  ├─ fastchd_ffi.{h,cpp}   # wrapper C ABI reutilizado da fase Flutter
│  ├─ fastchd/              # fontes C++17 do fastchd (MIT, rtissera/fastchd)
│  └─ 3rdparty/{zlib,zstd}/ # codecs estáticos vendored
└─ java/com/yasome/finalrom/
   ├─ MainActivity.kt
   ├─ nav/AppRoot.kt               # NavigationBar + rotas das abas
   ├─ ui/                          # tema Material 3 + superfícies Glass
   ├─ chd/                         # aba CHD completa (fastchd nativo)
   ├─ hasher/                      # CRC32/MD5/SHA-1/SHA-256 em Kotlin puro
   ├─ patcher/                     # IPS nativo em Kotlin (outros = roadmap)
   ├─ switch_/, three/, xbox/     # placeholders com libs pendentes
   └─ settings/                    # SharedPreferences (tema/idioma/threads)
```

### Aba CHD (motor fastchd, focado em velocidade)

- **Perfil 2 (Fast) fixo**, todos os núcleos, LZMA rápido com boa compactação;
  build nativo `-O3` + ThinLTO em qualquer variável (Debug ou Release).
- Converter `.cue`/`.bin`/`.img`/`.iso`/`.cso` → `.chd`; `.chd` CD → `.cue` + `.bin`
- **PS1**: adicione o `.cue` e todos os `.bin` juntos na lista; o modo
  "Gerar .cue de .bin" cria a cue sheet de um `.bin` solto (com detecção de
  faixas de dados/áudio pelo motor)
- Extração de `.chd` de CD já escreve o `.bin` ao lado do `.cue`
- Filtro de entropia (gate) e dedup de hunks ligados; SHA-1 desligado na
  conversão para ganhar velocidade (a verificação nativa continua disponível
  na API C++)
- Progresso em tempo real (0–1000 permille) lido por polling JNI e
  cancelamento imediato, ambos sem travar a UI

SAF (`content://`) é copiado para `filesDir/fastchd/in/` antes da chamada
nativa (o fastchd usa `fopen` com caminho absoluto); os resultados ficam em
`filesDir/fastchd/out/` e são compartilhados pela folha de sistema
(FileProvider). Arquivos já com caminho direto legível são usados na origem.

### Outras abas

| Aba | Estado nesta build |
|---|---|
| Hasher | Implementada (Kotlin puro: CRC32/MD5/SHA-1/SHA-256) |
| Patcher | IPS implementado; UPS/BPS/APS/PPF/EBP/DPS/xdelta pendentes |
| Switch NSZ/XCZ | Placeholder (precisa zstd nativo) |
| 3DS decrypt | Placeholder (precisa mbedtls/AES) |
| Xbox XDVDFS | Placeholder (precisa xdvdfs) |

## Roadmap nativo

1. zstd compartilhado → NSZ/XCZ (Switch)
2. mbedtls vendored → decrypt 3DS (.3ds/.cci)
3. xdvdfs vendored → jogos Xbox (leitor de ISO/XBE)
4. xdelta3 + UPS/BPS no patcher
5. Exportação direta para pastas de mídia (SAF tree persistente)

## Licenças

- `cpp/fastchd/` e codecs: MIT / Zlib / BSD-3 (ver `cpp/fastchd/LICENSE` e
  cabeçalhos em `3rdparty/`).
- Código do app: fornecido sob os mesmos termos do projeto Final ROM.
