// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Portuguese (`pt`).
class AppLocalizationsPt extends AppLocalizations {
  AppLocalizationsPt([String locale = 'pt']) : super(locale);

  @override
  String get appTitle => 'Final ROM';

  @override
  String get tabSingleFile => 'Arquivo único';

  @override
  String get tabThreeDs => '3DS';

  @override
  String get tabBatchMode => 'Em lote';

  @override
  String get tabPatcher => 'Patches';

  @override
  String get tabHasher => 'Hash';

  @override
  String get btnDecrypt => 'Descriptografar';

  @override
  String get btnEncrypt => 'Criptografar';

  @override
  String get btnCancel => 'Cancelar';

  @override
  String get btnClearQueue => 'Limpar';

  @override
  String get btnBrowse => 'Adicionar arquivos';

  @override
  String get btnBrowseFolder => 'Pasta';

  @override
  String get settingsTitle => 'Configurações';

  @override
  String get trimPadding => 'Remover preenchimento final (ao descriptografar)';

  @override
  String get trimPaddingDesc =>
      'Remove o preenchimento vazio (0xFF) do final do arquivo e economiza espaço.';

  @override
  String get outputHandling => 'Como salvar o resultado';

  @override
  String get outputHandlingNewFile => 'Criar um novo arquivo';

  @override
  String get outputHandlingOverwrite => 'Substituir o original (destrutivo)';

  @override
  String get outputLocation => 'Onde salvar';

  @override
  String get outputLocationNextToSource => 'Ao lado do arquivo original';

  @override
  String get outputLocationCustom => 'Pasta personalizada';

  @override
  String get outputLocationAppDocs =>
      'Pasta do dispositivo (armazenamento do app)';

  @override
  String get conflictBehavior => 'Se o arquivo já existir';

  @override
  String get conflictAsk => 'Perguntar';

  @override
  String get conflictOverwrite => 'Substituir';

  @override
  String get conflictRename => 'Renomear automaticamente';

  @override
  String get parallelism => 'Paralelismo';

  @override
  String get parallelismDesc => 'Arquivos processados ao mesmo tempo';

  @override
  String get themeMode => 'Aparência';

  @override
  String get themeSystem => 'Padrão do sistema';

  @override
  String get themeLight => 'Claro';

  @override
  String get themeDark => 'Escuro';

  @override
  String get dynamicColor => 'Usar cores dinâmicas do Material You';

  @override
  String get language => 'Idioma';

  @override
  String get languageSystem => 'Padrão do sistema';

  @override
  String get statusIdle => 'Aguardando';

  @override
  String get statusDone => 'Concluído';

  @override
  String get statusError => 'Erro';

  @override
  String get statusSaving => 'Salvando...';

  @override
  String statusFileSelected(String size) {
    return '$size MiB';
  }

  @override
  String trimMessage(String saved) {
    return 'Removidos $saved bytes de preenchimento';
  }

  @override
  String batchSummary(int success, int failed, String time) {
    return '$success com sucesso, $failed com falha (em ${time}s)';
  }

  @override
  String batchProgress(int current, int total) {
    return 'Processados $current de $total';
  }

  @override
  String get errNoFileSelected => 'Nenhum arquivo selecionado';

  @override
  String get errOutputFolderNotSelected => 'Pasta de saída não selecionada';

  @override
  String get confirmOverwriteTitle => 'Substituir o arquivo?';

  @override
  String get confirmOverwriteContent =>
      'Isto vai sobrescrever o arquivo ROM original de forma irreversível. Tem certeza de que deseja continuar?';

  @override
  String get btnYes => 'Sim';

  @override
  String get btnNo => 'Não';

  @override
  String get errInvalidRom => 'ROM de 3DS inválida';

  @override
  String get fileConflictTitle => 'O arquivo já existe';

  @override
  String fileConflictContent(String filename) {
    return 'O arquivo $filename já existe. O que você deseja fazer?';
  }

  @override
  String get actionCancel => 'Cancelar';

  @override
  String get actionOverwrite => 'Substituir';

  @override
  String get actionRename => 'Renomear';

  @override
  String queueFileProgress(int current, int total) {
    return 'Arquivo $current de $total';
  }

  @override
  String queueDoneSummary(int ok, int total) {
    return '$ok de $total concluídos';
  }

  @override
  String queueFailuresSummary(int failed, int total) {
    return '$failed de $total falharam';
  }

  @override
  String get aboutTitle => 'Sobre';

  @override
  String get aboutContent =>
      'Este app funciona totalmente offline e não coleta dados pessoais.';

  @override
  String get dragDropHintSingle => 'Solte aqui o arquivo ROM .3ds';

  @override
  String get dragDropHintBatch => 'Solte aqui os arquivos ROM .3ds';

  @override
  String get dragDropHintRom => 'Solte aqui o arquivo ROM';

  @override
  String get dragDropHintPatch => 'Solte aqui o arquivo de patch';

  @override
  String get dragDropHintHash => 'Solte aqui o arquivo para calcular o hash';

  @override
  String get dragDropOnly3ds => 'Apenas arquivos .3ds são aceitos';

  @override
  String get dragDropSubtext => 'Solte o botão do mouse para enviar';

  @override
  String get romFile => 'ROM base';

  @override
  String get patchFile =>
      'Arquivo de patch (.ips, .ups, .bps, .ppf, .aps, .ebp, .dps, .xdelta)';

  @override
  String get btnBrowseRom => 'Escolher ROM';

  @override
  String get btnBrowsePatch => 'Escolher patch';

  @override
  String get btnPatch => 'Aplicar patch';

  @override
  String get errNoPatchSelected => 'Nenhum patch selecionado';

  @override
  String get statusPatching => 'Aplicando patch...';

  @override
  String get fileToHash => 'Arquivo para calcular o hash';

  @override
  String get statusHashing => 'Calculando hashes...';

  @override
  String get ignoreChecksum => 'Ignorar checksum';

  @override
  String get ignoreChecksumSubtitle => 'Pula a verificação da ROM e do patch';

  @override
  String get errUnsupportedPatch => 'Formato de patch não suportado';

  @override
  String patchReportFormat(String format) {
    return 'Formato: $format';
  }

  @override
  String get patchReportNoChecksums =>
      'Este formato não tem checksums embutidos para verificar.';

  @override
  String get checkOutcomePassed => 'Aprovado';

  @override
  String get checkOutcomeSkipped => 'Ignorado';

  @override
  String get tabChd => 'CHD';

  @override
  String get tabSwitch => 'Switch';

  @override
  String get chdCreate => 'Criar CHD';

  @override
  String get chdExtract => 'Extrair CHD';

  @override
  String get btnCreate => 'Criar';

  @override
  String get btnExtract => 'Extrair';

  @override
  String get btnMerge => 'Mesclar';

  @override
  String get btnUnmerge => 'Separar';

  @override
  String get btnCompress => 'Comprimir';

  @override
  String get btnDecompress => 'Descomprimir';

  @override
  String get chdCreateHint => 'Solte aqui um arquivo .cue, .gdi ou .iso';

  @override
  String get chdExtractHint => 'Solte aqui um arquivo .chd';

  @override
  String get chdDiscType => 'Tipo de disco';

  @override
  String get chdDiscTypeCd => 'CD';

  @override
  String get chdDiscTypeDvd => 'DVD';

  @override
  String get chdBinNeedsCue =>
      'Um .bin é apenas uma trilha — adicione o arquivo .cue correspondente.';

  @override
  String get switchMergeTab => 'Mesclar';

  @override
  String get switchSplitTab => 'Separar';

  @override
  String get switchCompressTab => 'Comprimir';

  @override
  String get switchDecompressTab => 'Descomprimir';

  @override
  String get switchMergeHint =>
      'Solte aqui os arquivos .nsp / .xci do jogo base e das atualizações';

  @override
  String get switchUnmergeHint => 'Solte aqui um arquivo .nsp mesclado';

  @override
  String get switchCompressHint => 'Solte aqui um arquivo .nsp';

  @override
  String get switchDecompressHint => 'Solte aqui um arquivo .nsz';

  @override
  String get switchKeysRequired =>
      'O arquivo prod.keys é necessário para esta operação';

  @override
  String get keysFile => 'Arquivo prod.keys';

  @override
  String get btnBrowseKeys => 'Escolher chaves';

  @override
  String get compressionLevel => 'Nível de compressão';

  @override
  String get statusCompressing => 'Comprimindo...';

  @override
  String get statusExtracting => 'Extraindo...';

  @override
  String get statusMerging => 'Mesclando...';

  @override
  String get statusUnmerging => 'Separando...';

  @override
  String get statusDecompressing => 'Descomprimindo...';

  @override
  String unmergeSavedMessage(int count, String dir) {
    return '$count arquivos NSP salvos em $dir';
  }

  @override
  String unmergeMissingNcaWarning(int count) {
    return '$count título(s) referenciam NCAs que não estão no NSP de origem';
  }

  @override
  String get patchCompatibilityChecking =>
      'Verificando a compatibilidade da ROM...';

  @override
  String get patchCompatibilityCompatible =>
      'O patch é compatível com a ROM selecionada';

  @override
  String get patchCompatibilityIncompatible =>
      'Aviso: o checksum da ROM não confere. Este patch pode ser incompatível.';

  @override
  String get patchCompatibilityUnverifiable =>
      'Este formato de patch não permite verificação prévia';

  @override
  String get btnShare => 'Compartilhar';

  @override
  String savedToFile(String name) {
    return 'Salvo: $name';
  }

  @override
  String get alreadyDecryptedMessage =>
      'Já descriptografado — nenhum arquivo novo foi criado';

  @override
  String get clearCache => 'Limpar cache';

  @override
  String get clearCacheSubtitle => 'Remove arquivos temporários e em cache';

  @override
  String get cacheCleared => 'Cache limpo';

  @override
  String get btnSave => 'Salvar';

  @override
  String get btnShowInFolder => 'Mostrar na pasta';

  @override
  String get statusCancelling => 'Cancelando…';

  @override
  String get errInvalidFileType =>
      'Tipo de arquivo inválido para a ação escolhida';

  @override
  String get keysRequired3ds =>
      'O arquivo 3dskeys.txt é necessário para esta operação';

  @override
  String copiedToClipboard(String label) {
    return '$label copiado para a área de transferência';
  }

  @override
  String get chdCodecsTitle => 'Codecs de compressão';

  @override
  String get chdCodecsHelper =>
      'Separados por vírgula: cdlz, cdzl, cdfl, cdzs, none';

  @override
  String get chdHunkTitle => 'Tamanho do bloco (bytes)';

  @override
  String get chdHunkHelper => 'Deixe vazio para o padrão';

  @override
  String get tabArchive => 'Arquivos';

  @override
  String get archiveFormat => 'Formato';

  @override
  String get archiveCompressHint =>
      'Solte aqui qualquer arquivo para comprimir';

  @override
  String get archiveDecompressHint => 'Solte aqui um arquivo .zip / .gz / .zst';

  @override
  String get tabXbox => 'Xbox';

  @override
  String get btnRemove => 'Remover';

  @override
  String get btnClose => 'Fechar';

  @override
  String sizeChange(String before, String after, String percent) {
    return '$before → $after ($percent)';
  }

  @override
  String etaRemaining(String time) {
    return 'Faltam cerca de $time';
  }

  @override
  String etaSecondsLeft(String seconds) {
    return 'faltam ${seconds}s';
  }

  @override
  String doneInSeconds(String seconds) {
    return 'Concluído em ${seconds}s';
  }

  @override
  String get batchOverallTitle => 'Progresso geral do lote';

  @override
  String overallProgress(String percent) {
    return 'Progresso geral: $percent%';
  }

  @override
  String get chdDiscTypeAuto => 'Automático';

  @override
  String get chdDiscTypeAutoHelp => 'Detecta CD ou DVD em cada arquivo.';

  @override
  String get chdDiscTypeXbox => 'DVD de Xbox';

  @override
  String get chdProfileTitle => 'Perfil de compressão';

  @override
  String get chdProfileTurbo => 'Turbo';

  @override
  String get chdProfileTurboDesc =>
      'A opção mais rápida (Zstandard). Exige um emulador recente o bastante para ler CHDs com zstd.';

  @override
  String get chdProfileFast => 'Rápido (recomendado)';

  @override
  String get chdProfileFastDesc =>
      'Cerca de 5× mais rápido que o chdman padrão e com arquivo menor. Funciona em qualquer emulador.';

  @override
  String get chdProfileCompact => 'Compacto';

  @override
  String get chdProfileCompactDesc =>
      'O menor arquivo possível. Mais lento que o Rápido, mas ainda mais veloz que o chdman padrão.';

  @override
  String get chdProfileCompatible => 'Padrão (chdman)';

  @override
  String get chdProfileCompatibleDesc =>
      'Mesmos codecs e tamanho de bloco do chdman original, para ferramentas que os exigem.';

  @override
  String get chdProfileCustom => 'Personalizado';

  @override
  String get chdProfileCustomDesc =>
      'Usa os codecs e o tamanho de bloco definidos em Configurações.';

  @override
  String get chdEmptyCreate =>
      'Arraste um .cue, .gdi ou .iso até aqui ou toque em "Adicionar arquivos".';

  @override
  String get chdEmptyExtract =>
      'Arraste um .chd até aqui ou toque em "Adicionar arquivos".';

  @override
  String get chdErrOpenInput => 'Não foi possível abrir o arquivo de entrada.';

  @override
  String get chdErrOpenOutput => 'Não foi possível criar o arquivo de saída.';

  @override
  String get chdErrInvalidInput =>
      'A entrada não é uma imagem de disco ou CHD válida.';

  @override
  String get chdErrOutputExists => 'O arquivo de saída já existe.';

  @override
  String get chdErrCodec => 'Um codec de compressão falhou.';

  @override
  String get chdErrInternal => 'O motor de CHD falhou com um erro interno.';

  @override
  String get chdErrLibUnavailable =>
      'A biblioteca de CHD não está disponível nesta plataforma.';

  @override
  String get chdCodecBest => 'Menor tamanho (LZMA)';

  @override
  String get chdCodecFastest => 'Mais rápido (Deflate)';

  @override
  String get chdCodecZstd => 'Zstandard';

  @override
  String get chdCodecCustom => 'Personalizado…';

  @override
  String get chdThreadsTitle => 'Threads da CPU';

  @override
  String get chdThreadsAll => 'Todos os núcleos disponíveis';

  @override
  String chdThreadsCount(int count) {
    return '$count thread(s)';
  }

  @override
  String get chdHunkSizeTitle => 'Tamanho do bloco (hunk)';

  @override
  String chdHunkBytesValue(int bytes) {
    return '$bytes bytes';
  }

  @override
  String get xboxModeRewrite => 'Reduzir ISO';

  @override
  String get xboxModeUnpack => 'Extrair arquivos';

  @override
  String get xboxModePack => 'Criar ISO';

  @override
  String get xboxModeRewriteDesc =>
      'Remove a partição de vídeo e o espaço vazio de uma imagem de disco do Xbox original e gera uma XISO enxuta, pronta para o xemu ou para um console desbloqueado. Os arquivos do jogo não são alterados.';

  @override
  String get xboxModeUnpackDesc =>
      'Copia todos os arquivos do jogo (default.xbe, mídia…) de uma ISO de Xbox para uma pasta.';

  @override
  String get xboxModePackDesc =>
      'Monta uma XISO a partir de uma pasta com os arquivos do jogo.';

  @override
  String get xboxAddFolder => 'Adicionar pasta';

  @override
  String get xboxEmptyImages =>
      'Arraste uma .iso de Xbox até aqui ou toque em "Adicionar arquivos".';

  @override
  String get xboxEmptyFolders =>
      'Arraste a pasta do jogo até aqui ou toque em "Adicionar pasta".';

  @override
  String get xboxHintImages => 'Solte aqui uma .iso de Xbox';

  @override
  String get xboxHintFolder => 'Solte aqui a pasta do jogo';

  @override
  String get xboxNeedFolder => 'Escolha uma pasta, não um arquivo.';

  @override
  String get xboxBtnRewrite => 'Reduzir';

  @override
  String get xboxBtnUnpack => 'Extrair';

  @override
  String get xboxBtnPack => 'Criar ISO';

  @override
  String get xboxStatusRewriting => 'Reduzindo a imagem…';

  @override
  String get xboxStatusUnpacking => 'Extraindo arquivos…';

  @override
  String get xboxStatusPacking => 'Montando a ISO…';

  @override
  String get xboxKindDump => 'Dump completo do disco';

  @override
  String xboxFilesSummary(int files, String size) {
    return '$files arquivos · $size';
  }

  @override
  String xboxReduceEstimate(String size) {
    return 'fica com cerca de $size';
  }

  @override
  String get xboxNotXboxImage =>
      'Este arquivo não é uma imagem de disco do Xbox original.';

  @override
  String get xboxViewContents => 'Ver arquivos';

  @override
  String xboxContentsSummary(int files, int dirs, String size) {
    return '$files arquivos em $dirs pastas · $size';
  }

  @override
  String xboxInvalidSelection(String name) {
    return '"$name" não é uma imagem de disco do Xbox original.';
  }

  @override
  String xboxExtractedTo(String name) {
    return 'Extraído para $name';
  }

  @override
  String get xboxErrOpenInput => 'Não foi possível abrir a entrada.';

  @override
  String get xboxErrOpenOutput => 'Não foi possível criar a saída.';

  @override
  String get xboxErrIo =>
      'Ocorreu um erro de leitura ou gravação (o disco está cheio?).';

  @override
  String get xboxErrInvalidArg =>
      'A saída não pode ser o mesmo arquivo da entrada nem ficar dentro da pasta de origem.';

  @override
  String get xboxErrTooLarge =>
      'O conteúdo excede o que o formato XDVDFS suporta (arquivos de até 4 GiB; cada pasta comporta cerca de 64 KB de entradas).';

  @override
  String get xboxErrName =>
      'Um nome de arquivo não pode ser gravado em uma imagem Xbox (os nomes devem usar caracteres Windows-1252 e ser únicos sem diferenciar maiúsculas de minúsculas).';

  @override
  String get xboxErrInternal => 'O motor do Xbox falhou com um erro interno.';

  @override
  String get settingsGroupAppearance => 'Aparência e idioma';

  @override
  String get settingsGroupProcessing => 'Opções de processamento';

  @override
  String get settingsGroupPerformance => 'Desempenho';

  @override
  String get settingsGroup3ds => 'Opções do 3DS';

  @override
  String get settingsGroupPatcher => 'Opções de patches';

  @override
  String get settingsGroupChd => 'Opções de CHD';

  @override
  String get settingsGroupSwitch => 'Opções do Switch';

  @override
  String get settingsGroupSystem => 'Sistema e sobre';

  @override
  String get accentColorTitle => 'Cor de destaque do tema';

  @override
  String get accentColorSubtitle =>
      'Escolha uma cor-base personalizada para o tema do app';

  @override
  String get performancePresetTitle => 'Nível de desempenho';

  @override
  String get performanceCustomNote =>
      'Usando os valores individuais definidos abaixo.';

  @override
  String get performanceAutoNote =>
      'Ajustado automaticamente por ROM — os valores manuais abaixo são ignorados.';

  @override
  String get presetWeak => 'Dispositivo fraco';

  @override
  String get presetMid => 'Equilibrado';

  @override
  String get presetHigh => 'Alto desempenho';

  @override
  String get presetCustom => 'Personalizado';

  @override
  String get presetWeakDesc =>
      'Uso baixo de RAM/CPU para celulares básicos; limita o paralelismo.';

  @override
  String get presetMidDesc =>
      'Equilíbrio entre velocidade e uso de recursos, ideal para a maioria dos aparelhos.';

  @override
  String get presetHighDesc =>
      'Usa todos os núcleos da CPU para converter o mais rápido possível em computadores e celulares potentes.';

  @override
  String get presetCustomDesc => 'Usa os valores individuais definidos abaixo.';

  @override
  String get settingsAll => 'Todos';

  @override
  String get settingsAuto => 'Auto';

  @override
  String get settingsDefault => 'Padrão';

  @override
  String get nszThreadsTitle => 'Threads do Zstandard';

  @override
  String get nszThreadsDefault => 'Padrão (núcleos − 2)';

  @override
  String get nszChunkTitle => 'Tamanho do bloco de E/S';

  @override
  String get nszParallelTitle => 'Compressão paralela de NCAs';

  @override
  String get nszParallelSubtitle =>
      'Comprime vários NCAs em paralelo usando isolates';

  @override
  String get nszBenchmarkTitle => 'Teste de desempenho do NSZ';

  @override
  String get nszBenchmarkSubtitle =>
      'Teste e compare as configurações de compressão NSZ';

  @override
  String get exportLogsTitle => 'Exportar logs do app';

  @override
  String get exportLogsSubtitle =>
      'Exporta os logs para ajudar a diagnosticar problemas';

  @override
  String logsExported(String path) {
    return 'Logs exportados de $path';
  }

  @override
  String get logsNone => 'Ainda não há logs disponíveis';

  @override
  String get creditsTitle => 'Créditos e agradecimentos';

  @override
  String get creditsSubtitle => 'Ver licenças de código aberto';

  @override
  String versionLabel(String version) {
    return 'Versão $version';
  }

  @override
  String get versionLoading => 'Versão …';

  @override
  String get creditMame =>
      'Pelo utilitário chdman usado para criar e extrair CHD.';

  @override
  String get creditUniPatcher =>
      'O módulo de patches de ROM (IPS, UPS, BPS, APS, PPF, EBP, DPS, despacho de xdelta, checksums) foi portado do UniPatcher.';

  @override
  String get creditNsz =>
      'Pela implementação em Python do NSZ, usada como base do compressor NSZ do Switch.';

  @override
  String get creditXdelta =>
      'Pelo formato de compressão delta xdelta e sua implementação de referência.';

  @override
  String get creditZstd =>
      'Pela biblioteca de compressão Zstandard usada para comprimir arquivos NSZ.';

  @override
  String get creditB3ds =>
      'Pelos scripts b3DSDecrypt/Encrypt, nos quais se baseia a lógica de descriptografia e criptografia do 3DS.';

  @override
  String get creditXdvdfs =>
      'Pelo formato XDVDFS (imagens de disco do Xbox original) e pelas convenções de empacotamento que a aba Xbox segue.';

  @override
  String get storageAccessTitle => 'Acesso a todos os arquivos';

  @override
  String get storageAccessGranted =>
      'Concedido — o app pode ler e gravar ROMs em qualquer lugar do aparelho.';

  @override
  String get storageAccessRequired =>
      'Necessário para ler e gravar ROMs fora da pasta do app.';

  @override
  String get storageGranted => 'Concedido';

  @override
  String get storageGrant => 'Conceder';

  @override
  String get pickerInternalStorage => 'Armazenamento interno';

  @override
  String pickerRemovableStorage(String id) {
    return 'Armazenamento removível ($id)';
  }

  @override
  String get pickerPermissionDenied =>
      'Permissão negada — não é possível ler esta pasta.';

  @override
  String pickerCouldNotOpen(String error) {
    return 'Não foi possível abrir a pasta: $error';
  }

  @override
  String get pickerSelectStorage => 'Escolha o armazenamento';

  @override
  String get pickerDeselectAll => 'Desmarcar tudo';

  @override
  String get pickerSelectAll => 'Selecionar tudo';

  @override
  String get pickerGoUp => 'Subir um nível';

  @override
  String get pickerNoVolumes => 'Nenhum armazenamento encontrado.';

  @override
  String pickerNoFilesOfType(String types) {
    return 'Nenhum arquivo $types nesta pasta.';
  }

  @override
  String get pickerFolderEmpty => 'Esta pasta está vazia.';

  @override
  String get pickerSelectFolder => 'Escolher esta pasta';

  @override
  String pickerSelectCount(int count) {
    return 'Escolher ($count)';
  }
}
