package com.yasome.final_rom;

import android.content.ContentResolver;
import android.content.Context;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.FileInputStream;
import java.io.IOException;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Queue;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;

import javax.crypto.Cipher;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;

public final class FinalRomCrypto3ds {

    private static final int SLAB_BYTES = 4 * 1024 * 1024; // 4 MiB slabs for multi-core pipeline
    private static final BigInteger MASK_128 = BigInteger.ONE.shiftLeft(128).subtract(BigInteger.ONE);
    private static final BigInteger PLAIN_COUNTER = new BigInteger("0100000000000000", 16);
    private static final BigInteger EXEFS_COUNTER = new BigInteger("0200000000000000", 16);
    private static final BigInteger ROMFS_COUNTER = new BigInteger("0300000000000000", 16);
    private static final byte[] CODE_FILENAME = new byte[]{0x2e, 0x63, 0x6f, 0x64, 0x65, 0, 0, 0};
    private static final byte[] ICON_FILENAME = new byte[]{0x69, 0x63, 0x6f, 0x6e, 0, 0, 0, 0};

    public interface ProgressCallback {
        void onProgress(double fraction, String message);
    }

    public static final class ThreeDsKeys {
        public BigInteger generator;
        public BigInteger keyX0x18;
        public BigInteger keyX0x1B;
        public BigInteger keyX0x25;
        public BigInteger keyX0x2C;
        public BigInteger keyX0x3D;
        public final Map<Integer, BigInteger> commonKeys = new HashMap<>();
        public final Map<Integer, BigInteger> commonNormalKeys = new HashMap<>();
    }

    public static ThreeDsKeys parseKeys(String text) {
        if (text == null || text.trim().isEmpty()) return null;
        ThreeDsKeys k = new ThreeDsKeys();
        String[] lines = text.split("\\r?\\n");
        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty() || line.startsWith("#") || line.startsWith("//")) continue;
            int eq = line.indexOf('=');
            if (eq == -1) continue;
            String key = line.substring(0, eq).trim().toLowerCase(Locale.ROOT);
            String val = line.substring(eq + 1).trim();
            if (!val.matches("[0-9a-fA-F]+")) continue;
            BigInteger parsed = new BigInteger(val, 16);
            switch (key) {
                case "generator": k.generator = parsed; break;
                case "slot0x18keyx": case "keyx0x18": k.keyX0x18 = parsed; break;
                case "slot0x1bkeyx": case "keyx0x1b": k.keyX0x1B = parsed; break;
                case "slot0x25keyx": case "keyx0x25": k.keyX0x25 = parsed; break;
                case "slot0x2ckeyx": case "keyx0x2c": k.keyX0x2C = parsed; break;
                case "slot0x3dkeyx": case "keyx0x3d": k.keyX0x3D = parsed; break;
                case "slot0x3dkeyy": case "keyy0x3d":
                    if (!k.commonKeys.containsKey(0)) k.commonKeys.put(0, parsed);
                    break;
                case "slot0x3dkeyn": case "keyn0x3d":
                    k.commonNormalKeys.put(0, parsed);
                    break;
                default:
                    if (key.matches("common(?:_?key_?|key)?\\d+n")) {
                        int idx = Integer.parseInt(key.replaceAll("[^0-9]", ""));
                        k.commonNormalKeys.put(idx, parsed);
                    } else if (key.matches("common(?:_?key_?|key)?\\d+")) {
                        int idx = Integer.parseInt(key.replaceAll("[^0-9]", ""));
                        k.commonKeys.put(idx, parsed);
                    }
                    break;
            }
        }
        if (k.generator == null || k.keyX0x18 == null || k.keyX0x1B == null || k.keyX0x25 == null || k.keyX0x2C == null) {
            throw new IllegalArgumentException("Missing required keys (generator, slot0x18KeyX, slot0x1BKeyX, slot0x25KeyX, slot0x2CKeyX) in keys file.");
        }
        return k;
    }

    private static BigInteger rotateLeft128(BigInteger val, int bits) {
        BigInteger v = val.and(MASK_128);
        int b = bits % 128;
        if (b == 0) return v;
        return v.shiftLeft(b).and(MASK_128).or(v.shiftRight(128 - b));
    }

    private static BigInteger deriveNormalKey(ThreeDsKeys keys, BigInteger keyX, BigInteger keyY) {
        BigInteger inner = rotateLeft128(keyX, 2).xor(keyY).add(keys.generator);
        return rotateLeft128(inner, 87);
    }

    private static byte[] bigIntTo16Bytes(BigInteger val) {
        byte[] out = new byte[16];
        BigInteger tmp = val.and(MASK_128);
        BigInteger maskFF = BigInteger.valueOf(0xff);
        for (int i = 15; i >= 0; i--) {
            out[i] = tmp.and(maskFF).byteValue();
            tmp = tmp.shiftRight(8);
        }
        return out;
    }

    private static BigInteger bigIntFromBE(byte[] buf, int off, int len) {
        byte[] slice = new byte[len + 1];
        System.arraycopy(buf, off, slice, 1, len);
        return new BigInteger(slice);
    }

    private static BigInteger readUint64LEBigInt(byte[] buf, int off) {
        byte[] rev = new byte[9];
        for (int i = 0; i < 8; i++) rev[8 - i] = buf[off + i];
        return new BigInteger(rev);
    }

    private static int readUint32LE(byte[] b, int off) {
        return (b[off] & 0xff) | ((b[off + 1] & 0xff) << 8) | ((b[off + 2] & 0xff) << 16) | ((b[off + 3] & 0xff) << 24);
    }

    private static long readUint32LEU(byte[] b, int off) {
        return readUint32LE(b, off) & 0xffffffffL;
    }

    private static int readUint16BE(byte[] b, int off) {
        return ((b[off] & 0xff) << 8) | (b[off + 1] & 0xff);
    }

    private static int readUint32BE(byte[] b, int off) {
        return ((b[off] & 0xff) << 24) | ((b[off + 1] & 0xff) << 16) | ((b[off + 2] & 0xff) << 8) | (b[off + 3] & 0xff);
    }

    private static long readUint64BE(byte[] b, int off) {
        long v = 0;
        for (int i = 0; i < 8; i++) v = (v << 8) | (b[off + i] & 0xffL);
        return v;
    }

    private static void writeUint16BE(byte[] b, int off, int v) {
        b[off] = (byte) ((v >>> 8) & 0xff);
        b[off + 1] = (byte) (v & 0xff);
    }

    private static void writeUint32BE(byte[] b, int off, int v) {
        b[off] = (byte) ((v >>> 24) & 0xff);
        b[off + 1] = (byte) ((v >>> 16) & 0xff);
        b[off + 2] = (byte) ((v >>> 8) & 0xff);
        b[off + 3] = (byte) (v & 0xff);
    }

    private static void writeUint64BE(byte[] b, int off, long v) {
        for (int i = 7; i >= 0; i--) {
            b[off + i] = (byte) (v & 0xffL);
            v >>>= 8;
        }
    }

    private static void writeUint16LE(byte[] b, int off, int v) {
        b[off] = (byte) (v & 0xff);
        b[off + 1] = (byte) ((v >>> 8) & 0xff);
    }

    private static void writeUint32LE(byte[] b, int off, int v) {
        b[off] = (byte) (v & 0xff);
        b[off + 1] = (byte) ((v >>> 8) & 0xff);
        b[off + 2] = (byte) ((v >>> 16) & 0xff);
        b[off + 3] = (byte) ((v >>> 24) & 0xff);
    }

    private static void writeUint64LE(byte[] b, int off, long v) {
        for (int i = 0; i < 8; i++) {
            b[off + i] = (byte) (v & 0xffL);
            v >>>= 8;
        }
    }

    private static void writeAscii(byte[] b, int off, String s) {
        byte[] bytes = s.getBytes(StandardCharsets.US_ASCII);
        System.arraycopy(bytes, 0, b, off, bytes.length);
    }

    private static boolean asciiEquals(byte[] b, int off, String s) {
        if (off + s.length() > b.length) return false;
        for (int i = 0; i < s.length(); i++) {
            if ((b[off + i] & 0xff) != s.charAt(i)) return false;
        }
        return true;
    }

    private static long alignUp64(long n) {
        return ((n + 63L) / 64L) * 64L;
    }

    private static int getSigBlockSize(int sigType) {
        switch (sigType) {
            case 0x00010000:
            case 0x00010003:
                return 0x240;
            case 0x00010001:
            case 0x00010004:
                return 0x140;
            case 0x00010002:
            case 0x00010005:
                return 0x80;
            default:
                return 0x140;
        }
    }

    private static byte[] readChannel(FileChannel ch, long offset, int length) throws IOException {
        if (length <= 0) return new byte[0];
        long size = ch.size();
        if (offset >= size) return new byte[0];
        int actual = (int) Math.min(length, size - offset);
        byte[] buf = new byte[actual];
        ByteBuffer bb = ByteBuffer.wrap(buf);
        long pos = offset;
        while (bb.hasRemaining()) {
            int n = ch.read(bb, pos);
            if (n <= 0) break;
            pos += n;
        }
        return buf;
    }

    private static void writeChannel(FileChannel ch, byte[] data) throws IOException {
        ByteBuffer bb = ByteBuffer.wrap(data);
        while (bb.hasRemaining()) {
            ch.write(bb);
        }
    }

    private static void writeChannelZeros(FileChannel ch, long count) throws IOException {
        if (count <= 0) return;
        byte[] zeros = new byte[(int) Math.min(65536, count)];
        long rem = count;
        while (rem > 0) {
            int take = (int) Math.min(zeros.length, rem);
            ByteBuffer bb = ByteBuffer.wrap(zeros, 0, take);
            while (bb.hasRemaining()) ch.write(bb);
            rem -= take;
        }
    }

    private static byte[] aesCtrTransform(byte[] keyBytes, BigInteger counter, byte[] data) throws Exception {
        if (data.length == 0) return data;
        Cipher cipher = Cipher.getInstance("AES/CTR/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(keyBytes, "AES"), new IvParameterSpec(bigIntTo16Bytes(counter)));
        return cipher.doFinal(data);
    }

    private static byte[] aesCbcDecryptRaw(byte[] keyBytes, byte[] iv, byte[] data) throws Exception {
        int usable = data.length - (data.length % 16);
        if (usable == 0) return Arrays.copyOf(data, data.length);
        Cipher cipher = Cipher.getInstance("AES/CBC/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(keyBytes, "AES"), new IvParameterSpec(Arrays.copyOf(iv, 16)));
        byte[] dec = cipher.doFinal(data, 0, usable);
        if (usable == data.length) return dec;
        byte[] out = new byte[data.length];
        System.arraycopy(dec, 0, out, 0, usable);
        System.arraycopy(data, usable, out, usable, data.length - usable);
        return out;
    }

    private static BigInteger keyXForCryptoMethod(ThreeDsKeys keys, int method) {
        switch (method) {
            case 0x01: return keys.keyX0x25;
            case 0x0a: return keys.keyX0x18;
            case 0x0b: return keys.keyX0x1B;
            default: return keys.keyX0x2C;
        }
    }

    private static final class PartitionInfo {
        int index;
        long partOffSectors;
        long partLenSectors;
        long partBase;
        byte[] header;
        byte[] ncchFlags;
        BigInteger keyY;
        BigInteger titleId;
        BigInteger plainIV;
        BigInteger exefsIV;
        BigInteger romfsIV;
        long exhdrLen;
        long exefsOff;
        long exefsLen;
        long romfsOff;
        long romfsLen;
        boolean isNoCrypto;
        long sizeBytes;
    }

    private static PartitionInfo parsePartitionInfo(int idx, byte[] ncch, long offSec, long lenSec, int sectorSize, long fileSize) {
        PartitionInfo p = new PartitionInfo();
        p.index = idx;
        p.partOffSectors = offSec;
        p.partLenSectors = lenSec;
        p.partBase = offSec * sectorSize;
        p.header = ncch;
        p.ncchFlags = Arrays.copyOfRange(ncch, 0x188, 0x190);
        p.keyY = bigIntFromBE(ncch, 0, 16);
        p.titleId = readUint64LEBigInt(ncch, 0x108);
        BigInteger baseIv = p.titleId.shiftLeft(64);
        p.plainIV = baseIv.or(PLAIN_COUNTER).and(MASK_128);
        p.exefsIV = baseIv.or(EXEFS_COUNTER).and(MASK_128);
        p.romfsIV = baseIv.or(ROMFS_COUNTER).and(MASK_128);
        p.exhdrLen = readUint32LEU(ncch, 0x180);
        p.exefsOff = readUint32LEU(ncch, 0x1a0);
        p.exefsLen = readUint32LEU(ncch, 0x1a4);
        p.romfsOff = readUint32LEU(ncch, 0x1b0);
        p.romfsLen = readUint32LEU(ncch, 0x1b4);
        p.isNoCrypto = (ncch[0x18f] & 0x04) != 0;
        p.sizeBytes = Math.min(lenSec * sectorSize, Math.max(0L, fileSize - p.partBase));
        return p;
    }

    private static byte[] buildCiaCertChain() {
        byte[] cert = new byte[0xa00];
        writeUint32BE(cert, 0x000, 0x00010003);
        writeAscii(cert, 0x240, "Root");
        writeUint32BE(cert, 0x280, 0x00000001);
        writeAscii(cert, 0x284, "CA00000003");
        writeUint32BE(cert, 0x400, 0x00010004);
        writeAscii(cert, 0x540, "Root-CA00000003");
        writeUint32BE(cert, 0x580, 0x00000001);
        writeAscii(cert, 0x584, "XS0000000c");
        writeUint32BE(cert, 0x700, 0x00010004);
        writeAscii(cert, 0x840, "Root-CA00000003");
        writeUint32BE(cert, 0x880, 0x00000001);
        writeAscii(cert, 0x884, "CP0000000b");
        return cert;
    }

    private static byte[] buildCiaTicket(byte[] titleIdBE, int contentCount) {
        byte[] ticket = new byte[0x350];
        writeUint32BE(ticket, 0x000, 0x00010004);
        writeAscii(ticket, 0x140, "Root-CA00000003-XS0000000c");
        ticket[0x1bc] = 0x01;
        System.arraycopy(titleIdBE, 0, ticket, 0x1dc, 8);
        ticket[0x1f1] = 0x00;
        writeUint32BE(ticket, 0x2cc, 0x00010014);
        writeUint32BE(ticket, 0x2d0, 0x000000ac);
        writeUint32BE(ticket, 0x2d4, 0x00000014);
        writeUint32BE(ticket, 0x2d8, 0x00010014);
        writeUint32BE(ticket, 0x2e0, 0x00000028);
        writeUint32BE(ticket, 0x2e4, 0x00000001);
        writeUint32BE(ticket, 0x2e8, 0x00000084);
        writeUint32BE(ticket, 0x2f0, 0x00030000);
        int maskBytes = Math.min(0x20, (Math.max(1, contentCount) + 7) / 8);
        for (int i = 0; i < contentCount; i++) {
            int byteIdx = 0x310 + (i >> 3);
            if (byteIdx < ticket.length && (i >> 3) < maskBytes) {
                ticket[byteIdx] |= (byte) (0x80 >> (i & 7));
            }
        }
        return ticket;
    }

    private static void checkCancelled(AtomicBoolean cancelled) {
        if (cancelled.get()) throw new RuntimeException("Cancelled");
    }

    // -----------------------------------------------------------------------
    // .3DS -> .CIA (Multi-Core Native Hardware AES + SHA-256 + Single-Pass Write)
    // -----------------------------------------------------------------------
    public static void convert3dsToCia(
        Context ctx,
        Uri inputUri,
        ThreeDsKeys keys,
        FinalRomNativeOutput out,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor inPfd = resolver.openFileDescriptor(inputUri, "r");
             FileInputStream fis = new FileInputStream(inPfd.getFileDescriptor());
             FileChannel inCh = fis.getChannel()) {

            long fileSize = inCh.size();
            byte[] ncsd = readChannel(inCh, 0, 0x200);
            if (!asciiEquals(ncsd, 0x100, "NCSD")) {
                throw new IllegalArgumentException("Not a valid 3DS ROM (missing NCSD header).");
            }
            int sectorSize = 0x200 * (1 << (ncsd[0x18e] & 0xff));

            List<PartitionInfo> parts = new ArrayList<>();
            long totalWork = 0;
            for (int p = 0; p < 6; p++) {
                long off = readUint32LEU(ncsd, 0x120 + p * 8);
                long len = readUint32LEU(ncsd, 0x120 + p * 8 + 4);
                if (off <= 0 || len <= 0) continue;
                long base = off * sectorSize;
                if (base + 0x200 > fileSize) continue;
                byte[] ncch = readChannel(inCh, base, 0x200);
                if (!asciiEquals(ncch, 0x100, "NCCH")) continue;
                PartitionInfo info = parsePartitionInfo(p, ncch, off, len, sectorSize, fileSize);
                if (!info.isNoCrypto && keys == null) {
                    throw new IllegalStateException("Encrypted .3ds ROM requires aes_keys.txt / 3dskeys.txt to convert to .cia.");
                }
                parts.add(info);
                totalWork += info.sizeBytes;
            }

            if (parts.isEmpty()) {
                throw new IllegalArgumentException("No valid NCCH partitions found in .3ds ROM.");
            }

            byte[] titleIdBE = new byte[8];
            byte[] mainHeader = parts.get(0).header;
            for (int i = 0; i < 8; i++) titleIdBE[i] = mainHeader[0x108 + (7 - i)];

            int contentCount = parts.size();
            byte[] certChain = buildCiaCertChain();
            byte[] ticket = buildCiaTicket(titleIdBE, contentCount);
            int tmdSize = 0xb04 + contentCount * 0x30;

            long hdrAligned = alignUp64(0x2020);
            long certAligned = alignUp64(certChain.length);
            long tikAligned = alignUp64(ticket.length);
            long tmdAligned = alignUp64(tmdSize);
            long prefixSize = hdrAligned + certAligned + tikAligned + tmdAligned;

            FileChannel outCh = out.getChannel();
            writeChannelZeros(outCh, prefixSize);

            int threads = Math.min(8, Math.max(2, Runtime.getRuntime().availableProcessors()));
            ExecutorService pool = Executors.newFixedThreadPool(threads);

            byte[][] chunkHashes = new byte[contentCount][];
            long[] chunkSizes = new long[contentCount];
            int[] chunkIds = new int[contentCount];

            int saveDataSize = 0;
            byte[] metaDependencies = null;
            int metaCoreVersion = 2;
            byte[] metaIcon = null;

            long processed = 0;
            long totalContentSize = 0;

            try {
                for (int ci = 0; ci < contentCount; ci++) {
                    checkCancelled(cancelled);
                    PartitionInfo info = parts.get(ci);
                    chunkIds[ci] = info.index;
                    chunkSizes[ci] = info.sizeBytes;
                    totalContentSize += info.sizeBytes;

                    MessageDigest md = MessageDigest.getInstance("SHA-256");

                    if (info.isNoCrypto) {
                        if (info.index == 0 && info.exhdrLen > 0) {
                            byte[] exhdr = readChannel(inCh, (info.partOffSectors + 1) * sectorSize, 0x800);
                            if (exhdr.length >= 0x1c8) {
                                metaDependencies = Arrays.copyOfRange(exhdr, 0x40, 0x1c0);
                                saveDataSize = readUint32LE(exhdr, 0x1c0);
                                int cv = exhdr.length >= 0x3fc ? readUint32LE(exhdr, 0x3f8) : 0;
                                if (cv != 0) metaCoreVersion = cv;
                            }
                        }
                        if (info.index == 0 && info.exefsLen > 0) {
                            byte[] table = readChannel(inCh, (info.partOffSectors + info.exefsOff) * sectorSize, sectorSize);
                            for (int j = 0; j < 10; j++) {
                                int eOff = j * 0x10;
                                boolean isIcon = true;
                                for (int c = 0; c < 8; c++) {
                                    if (table[eOff + c] != ICON_FILENAME[c]) { isIcon = false; break; }
                                }
                                if (isIcon) {
                                    long iconOff = readUint32LEU(table, eOff + 8);
                                    long iconLen = readUint32LEU(table, eOff + 12);
                                    if (iconLen == 0x36c0) {
                                        metaIcon = readChannel(inCh, (info.partOffSectors + info.exefsOff + 1) * sectorSize + iconOff, 0x36c0);
                                    }
                                    break;
                                }
                            }
                        }

                        // Stream unencrypted partition directly + hardware SHA-256
                        for (long off = 0; off < info.sizeBytes; off += SLAB_BYTES) {
                            checkCancelled(cancelled);
                            int take = (int) Math.min(SLAB_BYTES, info.sizeBytes - off);
                            byte[] buf = readChannel(inCh, info.partBase + off, take);
                            md.update(buf);
                            writeChannel(outCh, buf);
                            processed += take;
                            double frac = totalWork > 0 ? Math.min(0.99, (double) processed / totalWork) : 1.0;
                            cb.onProgress(frac, "Partição " + info.index + ": " + (processed / (1024 * 1024)) + " / " + (totalWork / (1024 * 1024)) + " MB");
                        }
                        chunkHashes[ci] = md.digest();
                    } else {
                        int cryptoMethod = info.ncchFlags[3] & 0xff;
                        boolean fixedZeroKey = (info.ncchFlags[7] & 0x01) != 0;
                        BigInteger normalKey2C = fixedZeroKey ? BigInteger.ZERO : deriveNormalKey(keys, keys.keyX0x2C, info.keyY);
                        BigInteger normalKey = fixedZeroKey ? BigInteger.ZERO : deriveNormalKey(keys, keyXForCryptoMethod(keys, cryptoMethod), info.keyY);
                        byte[] key2CBytes = bigIntTo16Bytes(normalKey2C);
                        byte[] keyBytes = bigIntTo16Bytes(normalKey);

                        byte[] decHeader = Arrays.copyOf(info.header, info.header.length);
                        decHeader[0x18b] = 0x00;
                        decHeader[0x18f] = (byte) ((decHeader[0x18f] & ((0x01 | 0x20) ^ 0xff)) | 0x04);

                        // Decrypt pre-RomFS areas (Header, ExHeader, ExeFS) safely bounded against huge gaps
                        long romfsRelStart = info.romfsOff != 0 ? info.romfsOff * sectorSize : info.sizeBytes;
                        romfsRelStart = Math.min(romfsRelStart, info.sizeBytes);
                        long exefsEndRel = info.exefsLen > 0 ? (info.exefsOff + info.exefsLen) * sectorSize : sectorSize * 5L;
                        long preMemLimit = Math.min(romfsRelStart, Math.min(64L * 1024 * 1024, Math.max(exefsEndRel, sectorSize * 5L)));

                        byte[] preRomfs = readChannel(inCh, info.partBase, (int) preMemLimit);
                        System.arraycopy(decHeader, 0, preRomfs, 0, Math.min(decHeader.length, preRomfs.length));

                        if (info.exhdrLen > 0 && sectorSize + 0x800 <= preRomfs.length) {
                            byte[] exRaw = Arrays.copyOfRange(preRomfs, sectorSize, sectorSize + 0x800);
                            byte[] exDec = aesCtrTransform(key2CBytes, info.plainIV, exRaw);
                            System.arraycopy(exDec, 0, preRomfs, sectorSize, 0x800);
                            if (info.index == 0) {
                                metaDependencies = Arrays.copyOfRange(exDec, 0x40, 0x1c0);
                                saveDataSize = readUint32LE(exDec, 0x1c0);
                                int cv = readUint32LE(exDec, 0x3f8);
                                if (cv != 0) metaCoreVersion = cv;
                            }
                        }

                        if (info.exefsLen > 0) {
                            int tablePos = (int) (info.exefsOff * sectorSize);
                            if (tablePos + sectorSize <= preRomfs.length) {
                                byte[] tableDec = aesCtrTransform(key2CBytes, info.exefsIV, Arrays.copyOfRange(preRomfs, tablePos, tablePos + sectorSize));
                                System.arraycopy(tableDec, 0, preRomfs, tablePos, sectorSize);

                                int bodyRel = (int) ((info.exefsOff + 1) * sectorSize);
                                int bodyTotal = Math.max(0, (int) ((info.exefsLen - 1) * sectorSize));
                                int bodyEnd = Math.min(preRomfs.length, bodyRel + bodyTotal);
                                int bodyActual = Math.max(0, bodyEnd - bodyRel);

                                if (bodyActual > 0) {
                                    BigInteger bodyCtr = info.exefsIV.add(BigInteger.valueOf(sectorSize / 0x10)).and(MASK_128);
                                    byte[] bodyDec = aesCtrTransform(key2CBytes, bodyCtr, Arrays.copyOfRange(preRomfs, bodyRel, bodyEnd));
                                    System.arraycopy(bodyDec, 0, preRomfs, bodyRel, bodyActual);

                                    for (int j = 0; j < 10; j++) {
                                        int eOff = j * 0x10;
                                        boolean matchCode = true;
                                        boolean matchIcon = true;
                                        for (int col = 0; col < 8; col++) {
                                            if (tableDec[eOff + col] != CODE_FILENAME[col]) matchCode = false;
                                            if (tableDec[eOff + col] != ICON_FILENAME[col]) matchIcon = false;
                                        }
                                        if (matchCode && (cryptoMethod == 0x01 || cryptoMethod == 0x0a || cryptoMethod == 0x0b)) {
                                            int cOff = readUint32LE(tableDec, eOff + 8);
                                            int cLen = readUint32LE(tableDec, eOff + 12);
                                            if (cOff + cLen <= bodyActual) {
                                                BigInteger codeCtr = info.exefsIV.add(BigInteger.valueOf((cOff + sectorSize) / 0x10)).and(MASK_128);
                                                byte[] slice = Arrays.copyOfRange(preRomfs, bodyRel + cOff, bodyRel + cOff + cLen);
                                                byte[] step1 = aesCtrTransform(key2CBytes, codeCtr, slice);
                                                byte[] step2 = aesCtrTransform(keyBytes, codeCtr, step1);
                                                System.arraycopy(step2, 0, preRomfs, bodyRel + cOff, cLen);
                                            }
                                        } else if (matchIcon && info.index == 0) {
                                            int iOff = readUint32LE(tableDec, eOff + 8);
                                            int iLen = readUint32LE(tableDec, eOff + 12);
                                            if (iLen == 0x36c0 && iOff + iLen <= bodyActual) {
                                                metaIcon = Arrays.copyOfRange(preRomfs, bodyRel + iOff, bodyRel + iOff + iLen);
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        md.update(preRomfs);
                        writeChannel(outCh, preRomfs);
                        processed += preRomfs.length;

                        for (long gapOff = preRomfs.length; gapOff < romfsRelStart; gapOff += SLAB_BYTES) {
                            checkCancelled(cancelled);
                            int take = (int) Math.min(SLAB_BYTES, romfsRelStart - gapOff);
                            byte[] gapBuf = readChannel(inCh, info.partBase + gapOff, take);
                            md.update(gapBuf);
                            writeChannel(outCh, gapBuf);
                            processed += take;
                            double frac = totalWork > 0 ? Math.min(0.99, (double) processed / totalWork) : 1.0;
                            cb.onProgress(frac, "Partição " + info.index + ": " + (processed / (1024 * 1024)) + " / " + (totalWork / (1024 * 1024)) + " MB");
                        }

                        long cursor = romfsRelStart;
                        if (info.romfsOff != 0 && cursor < info.sizeBytes) {
                            long romfsTotal = Math.min(info.romfsLen * sectorSize, info.sizeBytes - cursor);
                            byte[] romfsKey = info.index > 0 ? bigIntTo16Bytes(deriveNormalKey(keys, keys.keyX0x2C, info.keyY)) : keyBytes;
                            long romfsAbs = info.partBase + cursor;
                            int slabCount = (int) ((romfsTotal + SLAB_BYTES - 1) / SLAB_BYTES);
                            int maxInFlight = threads * 2;
                            Queue<Future<byte[]>> inflight = new LinkedList<>();

                            for (int s = 0; s < slabCount; s++) {
                                checkCancelled(cancelled);
                                final long off = (long) s * SLAB_BYTES;
                                final int take = (int) Math.min(SLAB_BYTES, romfsTotal - off);
                                final byte[] raw = readChannel(inCh, romfsAbs + off, take);
                                final BigInteger ctr = info.romfsIV.add(BigInteger.valueOf(off >>> 4)).and(MASK_128);

                                inflight.add(pool.submit((Callable<byte[]>) () -> aesCtrTransform(romfsKey, ctr, raw)));
                                if (inflight.size() >= maxInFlight) {
                                    byte[] dec = inflight.poll().get();
                                    md.update(dec);
                                    writeChannel(outCh, dec);
                                    processed += dec.length;
                                    double frac = totalWork > 0 ? Math.min(0.99, (double) processed / totalWork) : 1.0;
                                    cb.onProgress(frac, "Partição " + info.index + ": " + (processed / (1024 * 1024)) + " / " + (totalWork / (1024 * 1024)) + " MB");
                                }
                            }
                            while (!inflight.isEmpty()) {
                                checkCancelled(cancelled);
                                byte[] dec = inflight.poll().get();
                                md.update(dec);
                                writeChannel(outCh, dec);
                                processed += dec.length;
                                double frac = totalWork > 0 ? Math.min(0.99, (double) processed / totalWork) : 1.0;
                                cb.onProgress(frac, "Partição " + info.index + ": " + (processed / (1024 * 1024)) + " / " + (totalWork / (1024 * 1024)) + " MB");
                            }
                            cursor += romfsTotal;
                        }

                        while (cursor < info.sizeBytes) {
                            checkCancelled(cancelled);
                            int take = (int) Math.min(SLAB_BYTES, info.sizeBytes - cursor);
                            byte[] tail = readChannel(inCh, info.partBase + cursor, take);
                            md.update(tail);
                            writeChannel(outCh, tail);
                            processed += tail.length;
                            cursor += take;
                        }
                        chunkHashes[ci] = md.digest();
                    }
                }
            } finally {
                pool.shutdownNow();
            }

            long modContent = totalContentSize % 64L;
            if (modContent != 0) {
                writeChannelZeros(outCh, 64L - modContent);
            }

            byte[] meta = null;
            if (metaDependencies != null || metaIcon != null) {
                meta = new byte[0x3ac0];
                if (metaDependencies != null) System.arraycopy(metaDependencies, 0, meta, 0, 0x180);
                writeUint32LE(meta, 0x300, metaCoreVersion);
                if (metaIcon != null) System.arraycopy(metaIcon, 0, meta, 0x400, 0x36c0);
                writeChannel(outCh, meta);
            }

            // Assemble TMD & CIA Header and write at offset 0
            byte[] tmd = new byte[tmdSize];
            writeUint32BE(tmd, 0x000, 0x00010004);
            writeAscii(tmd, 0x140, "Root-CA00000003-CP0000000b");
            tmd[0x180] = 0x01;
            System.arraycopy(titleIdBE, 0, tmd, 0x18c, 8);
            writeUint32BE(tmd, 0x194, 0x00000040);
            writeUint32LE(tmd, 0x19a, saveDataSize);
            writeUint16BE(tmd, 0x1dc, 0);
            writeUint16BE(tmd, 0x1de, contentCount);

            for (int i = 0; i < contentCount; i++) {
                int base = 0xb04 + i * 0x30;
                writeUint32BE(tmd, base, chunkIds[i]);
                writeUint16BE(tmd, base + 4, chunkIds[i]);
                writeUint16BE(tmd, base + 6, 0x0000);
                writeUint64BE(tmd, base + 8, chunkSizes[i]);
                System.arraycopy(chunkHashes[i], 0, tmd, base + 0x10, 32);
            }

            MessageDigest mdTmd = MessageDigest.getInstance("SHA-256");
            mdTmd.update(tmd, 0xb04, tmdSize - 0xb04);
            byte[] chunkRecordsHash = mdTmd.digest();
            writeUint16BE(tmd, 0x204, 0);
            writeUint16BE(tmd, 0x206, contentCount);
            System.arraycopy(chunkRecordsHash, 0, tmd, 0x208, 32);

            mdTmd.reset();
            mdTmd.update(tmd, 0x204, 0xb04 - 0x204);
            System.arraycopy(mdTmd.digest(), 0, tmd, 0x1e4, 32);

            byte[] header = new byte[0x2020];
            writeUint32LE(header, 0x00, 0x2020);
            writeUint32LE(header, 0x08, certChain.length);
            writeUint32LE(header, 0x0c, ticket.length);
            writeUint32LE(header, 0x10, tmd.length);
            writeUint32LE(header, 0x14, meta != null ? meta.length : 0);
            writeUint64LE(header, 0x18, totalContentSize);
            for (int cid : chunkIds) {
                header[0x20 + (cid >> 3)] |= (byte) (0x80 >> (cid & 7));
            }

            outCh.position(0);
            writeChannel(outCh, header);
            writeChannelZeros(outCh, hdrAligned - header.length);
            writeChannel(outCh, certChain);
            writeChannelZeros(outCh, certAligned - certChain.length);
            writeChannel(outCh, ticket);
            writeChannelZeros(outCh, tikAligned - ticket.length);
            writeChannel(outCh, tmd);
            writeChannelZeros(outCh, tmdAligned - tmd.length);

            cb.onProgress(1.0, "Concluído!");
        }
    }

    // -----------------------------------------------------------------------
    // .CIA -> .3DS (Hardware AES-CBC Multi-Core + Direct Stream Write)
    // -----------------------------------------------------------------------
    public static void convertCiaTo3ds(
        Context ctx,
        Uri inputUri,
        ThreeDsKeys keys,
        FinalRomNativeOutput out,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor inPfd = resolver.openFileDescriptor(inputUri, "r");
             FileInputStream fis = new FileInputStream(inPfd.getFileDescriptor());
             FileChannel inCh = fis.getChannel()) {

            long fileSize = inCh.size();
            if (fileSize < 0x2020) throw new IllegalArgumentException("Not a valid .cia file.");

            byte[] headCheck = readChannel(inCh, 0, 0x200);
            if (asciiEquals(headCheck, 0x100, "NCSD")) {
                throw new IllegalArgumentException("This file is already a .3ds (NCSD) ROM.");
            }
            int headerSize = readUint32LE(headCheck, 0x00);
            if (headerSize < 0x20 || headerSize > 0x4000) {
                throw new IllegalArgumentException("Not a valid .cia file (invalid header size).");
            }
            long certSize = readUint32LEU(headCheck, 0x08);
            long ticketSize = readUint32LEU(headCheck, 0x0c);
            long tmdSize = readUint32LEU(headCheck, 0x10);

            long certOff = alignUp64(headerSize);
            long ticketOff = alignUp64(certOff + certSize);
            long tmdOff = alignUp64(ticketOff + ticketSize);
            long contentOff = alignUp64(tmdOff + tmdSize);

            if (ticketSize > 0x100000 || tmdSize > 0x400000) {
                throw new IllegalArgumentException("Invalid .cia Ticket/TMD size.");
            }
            byte[] ticket = readChannel(inCh, ticketOff, (int) ticketSize);
            byte[] tmd = readChannel(inCh, tmdOff, (int) tmdSize);
            int tmdBody = tmd.length >= 4 ? getSigBlockSize(readUint32BE(tmd, 0)) : 0x140;
            int chunkRecordsStart = tmdBody + 0x9c4;
            if (tmd.length < chunkRecordsStart) throw new IllegalArgumentException("Invalid .cia TMD.");

            byte[] titleIdBE = Arrays.copyOfRange(tmd, tmdBody + 0x4c, tmdBody + 0x54);
            if ((titleIdBE[0] & 0xff) == 0x00 && (titleIdBE[1] & 0xff) == 0x04 && (titleIdBE[2] & 0xff) == 0x80) {
                throw new IllegalArgumentException("DSiWare/TWL .cia titles cannot be converted to .3ds.");
            }

            int contentCount = readUint16BE(tmd, tmdBody + 0x9e);
            if (contentCount == 0 || chunkRecordsStart + contentCount * 0x30 > tmd.length) {
                throw new IllegalArgumentException("Invalid .cia TMD content records.");
            }

            class CiaChunk {
                int contentIndex;
                int contentType;
                long size;
                long offset;
                int slot;
            }
            List<CiaChunk> chunks = new ArrayList<>();
            long cursor = contentOff;
            Set<Integer> usedSlots = new HashSet<>();
            for (int i = 0; i < contentCount; i++) {
                int base = chunkRecordsStart + i * 0x30;
                int cIdx = readUint16BE(tmd, base + 4);
                int cType = readUint16BE(tmd, base + 6);
                long sz = readUint64BE(tmd, base + 8);
                int slot = (cIdx < 8 && !usedSlots.contains(cIdx)) ? cIdx : -1;
                if (slot == -1) {
                    for (int s = 0; s < 8; s++) {
                        if (!usedSlots.contains(s)) { slot = s; break; }
                    }
                }
                if (slot != -1 && sz > 0 && cursor + sz <= fileSize) {
                    usedSlots.add(slot);
                    CiaChunk ch = new CiaChunk();
                    ch.contentIndex = cIdx;
                    ch.contentType = cType;
                    ch.size = sz;
                    ch.offset = cursor;
                    ch.slot = slot;
                    chunks.add(ch);
                }
                cursor += alignUp64(sz);
            }
            if (chunks.isEmpty()) throw new IllegalArgumentException("No NCCH partitions found in .cia.");

            int tikBody = ticket.length >= 4 ? getSigBlockSize(readUint32BE(ticket, 0)) : 0x140;
            int commonKeyIdx = ticket.length > tikBody + 0xb1 ? (ticket[tikBody + 0xb1] & 0xff) : 0;
            byte[] encTitleKey = Arrays.copyOfRange(ticket, tikBody + 0x7f, tikBody + 0x8f);
            byte[] ticketTitleId = Arrays.copyOfRange(ticket, tikBody + 0x9c, tikBody + 0xa4);

            boolean hasCbc = false;
            for (CiaChunk c : chunks) if ((c.contentType & 0x01) != 0) hasCbc = true;

            byte[] decryptedTitleKey = null;
            boolean forceUnencrypted = false;

            if (hasCbc) {
                CiaChunk probe = chunks.get(0);
                byte[] probe512 = readChannel(inCh, probe.offset, (int) Math.min(0x200, probe.size));
                if (asciiEquals(probe512, 0x100, "NCCH")) {
                    forceUnencrypted = true;
                } else {
                    List<BigInteger> candidates = new ArrayList<>();
                    BigInteger explicitN = keys != null ? keys.commonNormalKeys.get(commonKeyIdx) : null;
                    if (explicitN != null) candidates.add(explicitN);
                    BigInteger rawCommon = keys != null ? keys.commonKeys.get(commonKeyIdx) : null;
                    if (keys != null && keys.keyX0x3D != null && rawCommon != null) {
                        candidates.add(deriveNormalKey(keys, keys.keyX0x3D, rawCommon));
                    }
                    if (rawCommon != null) candidates.add(rawCommon);

                    if (candidates.isEmpty()) {
                        throw new IllegalStateException("Encrypted .cia (Common Key " + commonKeyIdx + "). Load aes_keys.txt with common" + commonKeyIdx + "N or slot0x3DKeyX.");
                    }
                    byte[] titleIv = new byte[16];
                    System.arraycopy(ticketTitleId.length == 8 ? ticketTitleId : titleIdBE, 0, titleIv, 0, 8);
                    byte[] chunkIv = new byte[16];
                    writeUint16BE(chunkIv, 0, probe.contentIndex);

                    for (BigInteger cand : candidates) {
                        byte[] tk = aesCbcDecryptRaw(bigIntTo16Bytes(cand), titleIv, encTitleKey);
                        byte[] test512 = aesCbcDecryptRaw(tk, chunkIv, probe512);
                        if (asciiEquals(test512, 0x100, "NCCH")) {
                            decryptedTitleKey = tk;
                            break;
                        }
                    }
                    if (decryptedTitleKey == null) {
                        if (rawCommon != null && keys.keyX0x3D == null && explicitN == null) {
                            throw new IllegalStateException("This .cia is encrypted (Common Key " + commonKeyIdx + "), and your keys file contains commonKey" + commonKeyIdx + " (KeyY) without slot0x3DKeyX or common" + commonKeyIdx + "N. Add slot0x3DKeyX=... or common" + commonKeyIdx + "N=... to your keys file, or use a decrypted .cia.");
                        }
                        throw new IllegalStateException("Failed to decrypt Content " + probe.contentIndex + " in .cia.");
                    }
                }
            }

            int sectorSize = 0x200;
            int ncsdPrefixSize = 0x4000;
            byte[] ncsdPrefix = new byte[ncsdPrefixSize];
            Arrays.fill(ncsdPrefix, 0x300, ncsdPrefixSize, (byte) 0xff);
            writeAscii(ncsdPrefix, 0x100, "NCSD");
            ncsdPrefix[0x18c] = 0x01;
            ncsdPrefix[0x18d] = 0x01;
            writeUint32LE(ncsdPrefix, 0x200, 0xffffffff);

            FileChannel outCh = out.getChannel();
            writeChannelZeros(outCh, ncsdPrefixSize);

            long currentSector = ncsdPrefixSize / sectorSize;
            long totalBytes = 0;
            for (CiaChunk c : chunks) totalBytes += c.size;
            long processed = 0;
            byte[] mainNcchHeader = null;

            int threads = Math.min(8, Math.max(2, Runtime.getRuntime().availableProcessors()));
            ExecutorService pool = Executors.newFixedThreadPool(threads);
            try {
                for (CiaChunk chunk : chunks) {
                    checkCancelled(cancelled);
                    boolean enc = !forceUnencrypted && (chunk.contentType & 0x01) != 0;
                    byte[] iv0 = new byte[16];
                    writeUint16BE(iv0, 0, chunk.contentIndex);
                    byte[] raw512 = readChannel(inCh, chunk.offset, (int) Math.min(0x200, chunk.size));
                    byte[] first512 = enc ? aesCbcDecryptRaw(decryptedTitleKey, iv0, raw512) : raw512;

                    if (!asciiEquals(first512, 0x100, "NCCH")) {
                        throw new IllegalStateException("Content " + chunk.contentIndex + " in .cia is not a standard NCCH partition.");
                    }
                    if (mainNcchHeader == null || chunk.slot == 0) {
                        mainNcchHeader = Arrays.copyOf(first512, first512.length);
                    }

                    long paddedSize = ((chunk.size + sectorSize - 1) / sectorSize) * sectorSize;
                    long lenSectors = paddedSize / sectorSize;
                    writeUint32LE(ncsdPrefix, 0x120 + chunk.slot * 8, (int) currentSector);
                    writeUint32LE(ncsdPrefix, 0x120 + chunk.slot * 8 + 4, (int) lenSectors);
                    System.arraycopy(first512, 0x108, ncsdPrefix, 0x190 + chunk.slot * 8, 8);
                    if (chunk.slot == 0) System.arraycopy(first512, 0x108, ncsdPrefix, 0x108, 8);

                    if (!enc) {
                        for (long off = 0; off < chunk.size; off += SLAB_BYTES) {
                            checkCancelled(cancelled);
                            int take = (int) Math.min(SLAB_BYTES, chunk.size - off);
                            byte[] buf = readChannel(inCh, chunk.offset + off, take);
                            writeChannel(outCh, buf);
                            processed += take;
                            double frac = totalBytes > 0 ? Math.min(0.99, (double) processed / totalBytes) : 1.0;
                            cb.onProgress(frac, "Partição " + chunk.slot + ": " + (processed / (1024 * 1024)) + " / " + (totalBytes / (1024 * 1024)) + " MB");
                        }
                    } else {
                        int slabCount = (int) ((chunk.size + SLAB_BYTES - 1) / SLAB_BYTES);
                        int maxInFlight = threads * 2;
                        Queue<Future<byte[]>> inflight = new LinkedList<>();
                        final byte[] tk = decryptedTitleKey;
                        for (int s = 0; s < slabCount; s++) {
                            checkCancelled(cancelled);
                            long off = (long) s * SLAB_BYTES;
                            int take = (int) Math.min(SLAB_BYTES, chunk.size - off);
                            byte[] iv = (s == 0) ? iv0 : readChannel(inCh, chunk.offset + off - 16, 16);
                            byte[] raw = readChannel(inCh, chunk.offset + off, take);
                            inflight.add(pool.submit((Callable<byte[]>) () -> aesCbcDecryptRaw(tk, iv, raw)));
                            if (inflight.size() >= maxInFlight) {
                                byte[] dec = inflight.poll().get();
                                writeChannel(outCh, dec);
                                processed += dec.length;
                                double frac = totalBytes > 0 ? Math.min(0.99, (double) processed / totalBytes) : 1.0;
                                cb.onProgress(frac, "Partição " + chunk.slot + ": " + (processed / (1024 * 1024)) + " / " + (totalBytes / (1024 * 1024)) + " MB");
                            }
                        }
                        while (!inflight.isEmpty()) {
                            checkCancelled(cancelled);
                            byte[] dec = inflight.poll().get();
                            writeChannel(outCh, dec);
                            processed += dec.length;
                            double frac = totalBytes > 0 ? Math.min(0.99, (double) processed / totalBytes) : 1.0;
                            cb.onProgress(frac, "Partição " + chunk.slot + ": " + (processed / (1024 * 1024)) + " / " + (totalBytes / (1024 * 1024)) + " MB");
                        }
                    }
                    long pad = paddedSize - chunk.size;
                    if (pad > 0) writeChannelZeros(outCh, pad);
                    currentSector += lenSectors;
                }
            } finally {
                pool.shutdownNow();
            }

            writeUint32LE(ncsdPrefix, 0x104, (int) currentSector);
            if (mainNcchHeader != null) {
                System.arraycopy(mainNcchHeader, 0, ncsdPrefix, 0x1000, mainNcchHeader.length);
            }
            outCh.position(0);
            writeChannel(outCh, ncsdPrefix);
            cb.onProgress(1.0, "Concluído!");
        }
    }

    // -----------------------------------------------------------------------
    // .3DS Decrypt / Encrypt (Direct Multi-Core Hardware AES-CTR)
    // -----------------------------------------------------------------------
    public static boolean process3dsRom(
        Context ctx,
        Uri inputUri,
        boolean encrypt,
        boolean trim,
        ThreeDsKeys keys,
        FinalRomNativeOutput out,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor inPfd = resolver.openFileDescriptor(inputUri, "r");
             FileInputStream fis = new FileInputStream(inPfd.getFileDescriptor());
             FileChannel inCh = fis.getChannel()) {

            long fileSize = inCh.size();
            byte[] ncsd = readChannel(inCh, 0, 0x200);
            if (!asciiEquals(ncsd, 0x100, "NCSD")) {
                throw new IllegalArgumentException("Not a valid 3DS ROM (missing NCSD header).");
            }
            int sectorSize = 0x200 * (1 << (ncsd[0x18e] & 0xff));
            byte[] backupHdr = encrypt ? readChannel(inCh, 0x1188, 8) : new byte[8];

            List<PartitionInfo> parts = new ArrayList<>();
            boolean allDecrypted = true;
            long maxEndSectors = 0;
            long totalWork = 0;

            for (int p = 0; p < 8; p++) {
                long off = readUint32LEU(ncsd, 0x120 + p * 8);
                long len = readUint32LEU(ncsd, 0x120 + p * 8 + 4);
                if (off <= 0) continue;
                if (off + len > maxEndSectors) maxEndSectors = off + len;
                long base = off * sectorSize;
                if (base + 0x200 > fileSize) continue;
                byte[] ncch = readChannel(inCh, base, 0x200);
                if (!asciiEquals(ncch, 0x100, "NCCH")) continue;
                PartitionInfo info = parsePartitionInfo(p, ncch, off, len, sectorSize, fileSize);
                if (!info.isNoCrypto) allDecrypted = false;
                boolean needs = encrypt ? info.isNoCrypto : !info.isNoCrypto;
                if (needs) {
                    parts.add(info);
                    totalWork += info.sizeBytes;
                }
            }
            if (!encrypt && allDecrypted) {
                return false; // already decrypted
            }

            long outputLength = fileSize;
            if (!encrypt && trim && maxEndSectors > 0) {
                long used = maxEndSectors * sectorSize;
                if (used > 0 && used < fileSize) outputLength = used;
            }

            FileChannel outCh = out.getChannel();
            int threads = Math.min(8, Math.max(2, Runtime.getRuntime().availableProcessors()));
            ExecutorService pool = Executors.newFixedThreadPool(threads);
            long cursor = 0;
            long processed = 0;

            try {
                for (PartitionInfo info : parts) {
                    checkCancelled(cancelled);
                    // Copy untouched gap before partition
                    while (cursor < info.partBase && cursor < outputLength) {
                        int take = (int) Math.min(SLAB_BYTES, Math.min(info.partBase, outputLength) - cursor);
                        writeChannel(outCh, readChannel(inCh, cursor, take));
                        cursor += take;
                    }

                    int cryptoMethod = encrypt ? (backupHdr[3] & 0xff) : (info.ncchFlags[3] & 0xff);
                    boolean fixedZeroKey = encrypt ? ((backupHdr[7] & 0x01) != 0) : ((info.ncchFlags[7] & 0x01) != 0);
                    BigInteger nKey2C = fixedZeroKey ? BigInteger.ZERO : deriveNormalKey(keys, keys.keyX0x2C, info.keyY);
                    BigInteger nKey = fixedZeroKey ? BigInteger.ZERO : deriveNormalKey(keys, keyXForCryptoMethod(keys, cryptoMethod), info.keyY);
                    byte[] k2C = bigIntTo16Bytes(nKey2C);
                    byte[] kMain = bigIntTo16Bytes(nKey);

                    long romfsRelStart = info.romfsOff != 0 ? info.romfsOff * sectorSize : info.sizeBytes;
                    romfsRelStart = Math.min(romfsRelStart, info.sizeBytes);
                    long exefsEndRel = info.exefsLen > 0 ? (info.exefsOff + info.exefsLen) * sectorSize : sectorSize * 5L;
                    long preMemLimit = Math.min(romfsRelStart, Math.min(64L * 1024 * 1024, Math.max(exefsEndRel, sectorSize * 5L)));
                    byte[] preRomfs = readChannel(inCh, info.partBase, (int) preMemLimit);

                    if (preRomfs.length >= 0x190) {
                        if (!encrypt) {
                            preRomfs[0x18b] = 0x00;
                            preRomfs[0x18f] = (byte) ((preRomfs[0x18f] & ((0x01 | 0x20) ^ 0xff)) | 0x04);
                        } else {
                            preRomfs[0x18b] = (byte) (info.index > 0 ? 0x00 : cryptoMethod);
                            preRomfs[0x18f] = (byte) ((preRomfs[0x18f] & ((0x01 | 0x20 | 0x04) ^ 0xff)) | ((0x01 | 0x20) & backupHdr[7]));
                        }
                    }

                    if (info.exhdrLen > 0 && sectorSize + 0x800 <= preRomfs.length) {
                        byte[] ex = aesCtrTransform(k2C, info.plainIV, Arrays.copyOfRange(preRomfs, sectorSize, sectorSize + 0x800));
                        System.arraycopy(ex, 0, preRomfs, sectorSize, 0x800);
                    }

                    if (info.exefsLen > 0) {
                        int tablePos = (int) (info.exefsOff * sectorSize);
                        if (tablePos + sectorSize <= preRomfs.length) {
                            byte[] tableRaw = Arrays.copyOfRange(preRomfs, tablePos, tablePos + sectorSize);
                            byte[] tableXor = aesCtrTransform(k2C, info.exefsIV, tableRaw);
                            byte[] plainTable = !encrypt ? tableXor : tableRaw;
                            System.arraycopy(tableXor, 0, preRomfs, tablePos, sectorSize);

                            int bodyRel = (int) ((info.exefsOff + 1) * sectorSize);
                            int bodyEnd = Math.min(preRomfs.length, (int) ((info.exefsOff + info.exefsLen) * sectorSize));
                            int bodyActual = Math.max(0, bodyEnd - bodyRel);
                            if (bodyActual > 0) {
                                BigInteger bCtr = info.exefsIV.add(BigInteger.valueOf(sectorSize / 0x10)).and(MASK_128);
                                byte[] bOut = aesCtrTransform(k2C, bCtr, Arrays.copyOfRange(preRomfs, bodyRel, bodyEnd));
                                System.arraycopy(bOut, 0, preRomfs, bodyRel, bodyActual);

                                if (cryptoMethod == 0x01 || cryptoMethod == 0x0a || cryptoMethod == 0x0b) {
                                    for (int j = 0; j < 10; j++) {
                                        int eOff = j * 0x10;
                                        boolean match = true;
                                        for (int col = 0; col < 8; col++) {
                                            if (plainTable[eOff + col] != CODE_FILENAME[col]) { match = false; break; }
                                        }
                                        if (match) {
                                            int cOff = readUint32LE(plainTable, eOff + 8);
                                            int cLen = readUint32LE(plainTable, eOff + 12);
                                            if (cOff + cLen <= bodyActual) {
                                                BigInteger cCtr = info.exefsIV.add(BigInteger.valueOf((cOff + sectorSize) / 0x10)).and(MASK_128);
                                                byte[] s1 = aesCtrTransform(k2C, cCtr, Arrays.copyOfRange(preRomfs, bodyRel + cOff, bodyRel + cOff + cLen));
                                                byte[] s2 = aesCtrTransform(kMain, cCtr, s1);
                                                System.arraycopy(s2, 0, preRomfs, bodyRel + cOff, cLen);
                                            }
                                            break;
                                        }
                                    }
                                }
                            }
                        }
                    }

                    writeChannel(outCh, preRomfs);
                    cursor = info.partBase + preRomfs.length;
                    processed += preRomfs.length;

                    while (cursor < info.partBase + romfsRelStart) {
                        checkCancelled(cancelled);
                        int take = (int) Math.min(SLAB_BYTES, (info.partBase + romfsRelStart) - cursor);
                        writeChannel(outCh, readChannel(inCh, cursor, take));
                        cursor += take;
                        processed += take;
                    }

                    if (info.romfsOff != 0 && cursor < info.partBase + info.sizeBytes) {
                        long romfsTotal = Math.min(info.romfsLen * sectorSize, (info.partBase + info.sizeBytes) - cursor);
                        byte[] rKey = info.index > 0 ? bigIntTo16Bytes(deriveNormalKey(keys, keys.keyX0x2C, info.keyY)) : kMain;
                        long romfsAbs = cursor;
                        int slabCount = (int) ((romfsTotal + SLAB_BYTES - 1) / SLAB_BYTES);
                        int maxInFlight = threads * 2;
                        Queue<Future<byte[]>> inflight = new LinkedList<>();
                        for (int s = 0; s < slabCount; s++) {
                            checkCancelled(cancelled);
                            long off = (long) s * SLAB_BYTES;
                            int take = (int) Math.min(SLAB_BYTES, romfsTotal - off);
                            byte[] raw = readChannel(inCh, romfsAbs + off, take);
                            BigInteger ctr = info.romfsIV.add(BigInteger.valueOf(off >>> 4)).and(MASK_128);
                            inflight.add(pool.submit((Callable<byte[]>) () -> aesCtrTransform(rKey, ctr, raw)));
                            if (inflight.size() >= maxInFlight) {
                                byte[] dec = inflight.poll().get();
                                writeChannel(outCh, dec);
                                cursor += dec.length;
                                processed += dec.length;
                                double frac = totalWork > 0 ? Math.min(0.99, (double) processed / totalWork) : 1.0;
                                cb.onProgress(frac, "Partição " + info.index + ": " + (processed / (1024 * 1024)) + " / " + (totalWork / (1024 * 1024)) + " MB");
                            }
                        }
                        while (!inflight.isEmpty()) {
                            checkCancelled(cancelled);
                            byte[] dec = inflight.poll().get();
                            writeChannel(outCh, dec);
                            cursor += dec.length;
                            processed += dec.length;
                            double frac = totalWork > 0 ? Math.min(0.99, (double) processed / totalWork) : 1.0;
                            cb.onProgress(frac, "Partição " + info.index + ": " + (processed / (1024 * 1024)) + " / " + (totalWork / (1024 * 1024)) + " MB");
                        }
                    }
                }
                while (cursor < outputLength) {
                    checkCancelled(cancelled);
                    int take = (int) Math.min(SLAB_BYTES, outputLength - cursor);
                    writeChannel(outCh, readChannel(inCh, cursor, take));
                    cursor += take;
                }
            } finally {
                pool.shutdownNow();
            }

            cb.onProgress(1.0, "Concluído!");
            return true;
        }
    }
}
