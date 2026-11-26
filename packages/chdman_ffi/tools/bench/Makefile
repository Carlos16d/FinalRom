SRC=../../src
CHD=$(SRC)/chd
O=obj
CF=-O2 -DNDEBUG -fPIC -w
INC=-I$(CHD)/util -I$(CHD)/osd -I$(CHD)/3rdparty -I$(CHD)/3rdparty/flac/include -I$(CHD)/3rdparty/utf8proc -I$(CHD)/3rdparty/zstd/lib -I$(CHD)/3rdparty/lzma/C -I$(SRC)
DEF=-DCHDMAN_AVAILABLE=1 -DZ7_ST -D_7ZIP_ST -DFLAC__NO_DLL -DCRLF=3 -DUTF8PROC_STATIC
ZSTD_SRCS=$(wildcard $(CHD)/3rdparty/zstd/lib/common/*.c $(CHD)/3rdparty/zstd/lib/compress/*.c $(CHD)/3rdparty/zstd/lib/decompress/*.c)
LZMA_SRCS=$(addprefix $(CHD)/3rdparty/lzma/C/,LzmaDec.c LzmaEnc.c LzFind.c Alloc.c CpuArch.c)
FLAC_DIR=$(CHD)/3rdparty/flac/src/libFLAC
FLAC_SRCS=$(addprefix $(FLAC_DIR)/,bitmath.c bitreader.c bitwriter.c cpu.c crc.c fixed.c float.c format.c lpc.c md5.c memory.c metadata_iterators.c metadata_object.c stream_decoder.c stream_encoder.c stream_encoder_framing.c window.c)
MAME_SRCS=$(addprefix $(CHD)/util/,chd.cpp chdcodec.cpp cdrom.cpp hashing.cpp flac.cpp huffman.cpp corefile.cpp corestr.cpp path.cpp vecstream.cpp coreutil.cpp ioprocs.cpp ioprocsfilter.cpp strformat.cpp md5.cpp unicode.cpp) $(CHD)/osd/osdcore.cpp $(CHD)/osd/osdsync.cpp $(CHD)/osd/strconv.cpp $(CHD)/osd_file_stdio.cpp
C_OBJS=$(patsubst %.c,$(O)/%.o,$(notdir $(ZSTD_SRCS) $(LZMA_SRCS) $(FLAC_SRCS))) $(O)/utf8proc.o
CPP_OBJS=$(patsubst %.cpp,$(O)/%.o,$(notdir $(MAME_SRCS))) $(O)/chdman_ffi.o $(O)/bench_main.o
vpath %.c $(dir $(ZSTD_SRCS)) $(CHD)/3rdparty/lzma/C $(FLAC_DIR) $(CHD)/3rdparty/utf8proc
vpath %.cpp $(CHD)/util $(CHD)/osd $(CHD) $(SRC) .
all: bench
$(O):
	mkdir -p $(O)
$(O)/%.o: %.c | $(O)
	gcc $(CF) $(DEF) -DZSTD_DISABLE_ASM=1 -DZSTD_LEGACY_SUPPORT=0 -DHAVE_CONFIG_H -Iflaccfg -I$(FLAC_DIR)/include $(INC) -c $< -o $@
$(O)/%.o: %.cpp | $(O)
	g++ -std=c++20 $(CF) $(DEF) $(INC) -MMD -MP -c $< -o $@
bench: $(C_OBJS) $(CPP_OBJS)
	g++ -o $@ $^ -lz -lpthread
-include $(wildcard $(O)/*.d)
clean:
	rm -rf $(O) bench
