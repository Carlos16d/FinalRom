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

### Aba CHD (motor fastchd)

- Converter imagem → `.chd`; extrair `.chd` → `.cue/.bin` (DVD → `.iso`)
- Verificar `.chd` (relatório de erros/danos)
- Unpack imagem → pasta; Pack pasta → `.chd`
- Perfis 1 Turbo / 2 Fast / 3 Balanced / 4 Max
- Codecs LZMA e Zstd (nível configurável), threads (0 = todos), tamanho
  máximo com retry de perfil mais forte, hunk override, plataforma auto/PSP/PS2
- Filtro de entropia (gate), dedup de hunks, SHA-1 no cabeçalho
- Fila sequencial com progresso 0–1000 permille e cancelamento em tempo real

SAF (`content://`) é copiado para armazenamento privado do app antes da
chamada nativa, porque o fastchd usa `fopen` com caminho absoluto. Os
resultados ficam em `filesDir/fastchd/out/` e podem ser compartilhados pela
folha de sistema (FileProvider) — não há permissões de storage legadas.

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
