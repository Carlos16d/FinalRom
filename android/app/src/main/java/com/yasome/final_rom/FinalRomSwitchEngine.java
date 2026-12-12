package com.yasome.final_rom;

import android.content.ContentResolver;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.system.ErrnoException;
import android.system.Os;
import android.system.OsConstants;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedOutputStream;
import java.io.Closeable;
import java.io.File;
import java.io.FileDescriptor;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.channels.Channels;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.zip.CRC32;
import java.util.zip.Deflater;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import javax.crypto.Cipher;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;

public final class FinalRomSwitchEngine {

    private static final int IO_BUF_BYTES = 4 * 1024 * 1024;
    private static final int SLAB_BUF_BYTES = 4 * 1024 * 1024;
    private static final int IVFC_BLOCK = 0x4000;
    private static final int SLAB_SMALL_FILE_MAX = 2 * 1024 * 1024;
    private static final int SLAB_MAX_GAP = 512 * 1024;
    private static final long PARALLEL_LARGE_MIN_BYTES = 24L * 1024 * 1024;
    private static final long PARALLEL_CHUNK_BYTES = 16L * 1024 * 1024;
    private static final long FILE_WORK_EQUIV_BYTES = 384L * 1024L;

    private static final ThreadLocal<Cipher> NCA_CTR_CIPHER = new ThreadLocal<>();
    private static final ThreadLocal<byte[]> TL_ENC_BUF = new ThreadLocal<byte[]>() {
        @Override
        protected byte[] initialValue() {
            return new byte[SLAB_BUF_BYTES + 64];
        }
    };
    private static final ThreadLocal<byte[]> TL_DEC_BUF = new ThreadLocal<byte[]>() {
        @Override
        protected byte[] initialValue() {
            return new byte[SLAB_BUF_BYTES + 64];
        }
    };
    private static final ThreadLocal<byte[]> TL_WRITE_BUF = new ThreadLocal<byte[]>() {
        @Override
        protected byte[] initialValue() {
            return new byte[SLAB_BUF_BYTES];
        }
    };

    public interface ProgressCallback {
        void onProgress(double fraction, String message);
    }

    public static final class ContainerEntry {
        public final String name;
        public final long offset;
        public final long size;

        ContainerEntry(String name, long offset, long size) {
            this.name = name;
            this.offset = offset;
            this.size = size;
        }
    }

    // -----------------------------------------------------------------------
    // Binary & Crypto Primitives (Hardware AES + SHA-256 via BoringSSL)
    // -----------------------------------------------------------------------

    private static int readU16LE(byte[] b, int off) {
        return (b[off] & 0xff) | ((b[off + 1] & 0xff) << 8);
    }

    private static long readU32LE(byte[] b, int off) {
        return ((b[off] & 0xffL)
            | ((b[off + 1] & 0xffL) << 8)
            | ((b[off + 2] & 0xffL) << 16)
            | ((b[off + 3] & 0xffL) << 24));
    }

    private static long readU64LE(byte[] b, int off) {
        long v = 0;
        for (int i = 7; i >= 0; i--) {
            v = (v << 8) | (b[off + i] & 0xffL);
        }
        return v;
    }

    private static void writeU16LE(byte[] b, int off, int v) {
        b[off] = (byte) (v & 0xff);
        b[off + 1] = (byte) ((v >>> 8) & 0xff);
    }

    private static void writeU32LE(byte[] b, int off, long v) {
        b[off] = (byte) (v & 0xffL);
        b[off + 1] = (byte) ((v >>> 8) & 0xffL);
        b[off + 2] = (byte) ((v >>> 16) & 0xffL);
        b[off + 3] = (byte) ((v >>> 24) & 0xffL);
    }

    private static void writeU64LE(byte[] b, int off, long v) {
        for (int i = 0; i < 8; i++) {
            b[off + i] = (byte) (v & 0xffL);
            v >>>= 8;
        }
    }

    private static void writeU64BE(byte[] b, int off, long v) {
        for (int i = 7; i >= 0; i--) {
            b[off + i] = (byte) (v & 0xffL);
            v >>>= 8;
        }
    }

    private static long alignUp(long n, long align) {
        long rem = n % align;
        return rem == 0 ? n : n + (align - rem);
    }

    private static String readCString(byte[] table, int off) {
        int end = off;
        while (end < table.length && table[end] != 0) end++;
        return new String(table, off, end - off, StandardCharsets.UTF_8);
    }

    private static String bytesToHex(byte[] b, int off, int len) {
        StringBuilder sb = new StringBuilder(len * 2);
        for (int i = 0; i < len; i++) {
            int v = b[off + i] & 0xff;
            if (v < 16) sb.append('0');
            sb.append(Integer.toHexString(v));
        }
        return sb.toString();
    }

    private static byte[] hexToBytes(String hex) {
        int len = hex.length() / 2;
        byte[] out = new byte[len];
        for (int i = 0; i < len; i++) {
            out[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
        }
        return out;
    }

    private static int readFdOrChannelIntoKnownSize(
        FileDescriptor fd,
        FileChannel ch,
        long knownSize,
        long offset,
        byte[] dst,
        int dstOff,
        int length
    ) throws IOException {
        if (length <= 0) return 0;
        long size = knownSize >= 0 ? knownSize : ch.size();
        if (offset < 0 || offset >= size) return 0;
        int actual = (int) Math.min(length, size - offset);
        if (fd != null) {
            int total = 0;
            while (total < actual) {
                try {
                    int n = Os.pread(fd, dst, dstOff + total, actual - total, offset + total);
                    if (n <= 0) break;
                    total += n;
                } catch (ErrnoException e) {
                    if (e.errno == OsConstants.EINTR) continue;
                    if (total == 0 && (e.errno == OsConstants.ESPIPE || e.errno == OsConstants.ENOTSUP)) {
                        break;
                    }
                    throw new IOException("pread failed at " + (offset + total) + ": " + e.getMessage(), e);
                } catch (Exception e) {
                    if (total == 0) break;
                    throw new IOException("pread failed at " + (offset + total), e);
                }
            }
            if (total == actual || total > 0) {
                return total;
            }
        }
        ByteBuffer bb = ByteBuffer.wrap(dst, dstOff, actual);
        long pos = offset;
        while (bb.hasRemaining()) {
            int n = ch.read(bb, pos);
            if (n <= 0) break;
            pos += n;
        }
        return (int) (pos - offset);
    }

    private static byte[] readFdOrChannelSlice(FileDescriptor fd, FileChannel ch, long knownSize, long offset, int length) throws IOException {
        if (length <= 0) return new byte[0];
        long size = knownSize >= 0 ? knownSize : ch.size();
        if (offset < 0 || offset >= size) return new byte[0];
        int actual = (int) Math.min(length, size - offset);
        byte[] buf = new byte[actual];
        int got = readFdOrChannelIntoKnownSize(fd, ch, size, offset, buf, 0, actual);
        return got == actual ? buf : Arrays.copyOf(buf, got);
    }

    private static byte[] readChannelSlice(FileChannel ch, long offset, int length) throws IOException {
        if (length <= 0) return new byte[0];
        long size = ch.size();
        if (offset < 0 || offset >= size) return new byte[0];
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

    private static int readChannelIntoKnownSize(FileChannel ch, long knownSize, long offset, byte[] dst, int dstOff, int length) throws IOException {
        return readFdOrChannelIntoKnownSize(null, ch, knownSize, offset, dst, dstOff, length);
    }

    private static void writeAllOs(FileDescriptor fd, byte[] buf, int off, int len) throws IOException {
        int written = 0;
        while (written < len) {
            try {
                int n = Os.write(fd, buf, off + written, len - written);
                if (n <= 0) {
                    throw new IOException("Short write");
                }
                written += n;
            } catch (ErrnoException e) {
                if (e.errno == OsConstants.EINTR) continue;
                throw new IOException("Os.write failed: " + e.getMessage(), e);
            }
        }
    }

    private static void pwriteAllOs(FileDescriptor fd, byte[] buf, int off, int len, long fileOff) throws IOException {
        int written = 0;
        while (written < len) {
            try {
                int n = Os.pwrite(fd, buf, off + written, len - written, fileOff + written);
                if (n <= 0) {
                    throw new IOException("Short pwrite");
                }
                written += n;
            } catch (ErrnoException e) {
                if (e.errno == OsConstants.EINTR) continue;
                throw new IOException("Os.pwrite failed at " + (fileOff + written) + ": " + e.getMessage(), e);
            }
        }
    }

    private static void writeDirectFileFast(String path, byte[] buf, int off, int len) throws Exception {
        FileDescriptor fd = Os.open(path, OsConstants.O_WRONLY | OsConstants.O_CREAT | OsConstants.O_TRUNC, 0666);
        try {
            if (buf != null && len > 0) {
                writeAllOs(fd, buf, off, len);
            }
        } finally {
            try {
                Os.close(fd);
            } catch (Exception ignored) {
            }
        }
    }

    private static void writeChannel(FileChannel ch, byte[] data, int off, int len) throws IOException {
        if (len <= 0) return;
        ByteBuffer bb = ByteBuffer.wrap(data, off, len);
        while (bb.hasRemaining()) ch.write(bb);
    }

    private static byte[] aesEcb(byte[] key16, byte[] data, int mode) throws Exception {
        Cipher c = Cipher.getInstance("AES/ECB/NoPadding");
        c.init(mode, new SecretKeySpec(key16, 0, 16, "AES"));
        return c.doFinal(data);
    }

    private static void gf128MulAlphaLE(byte[] tweak) {
        int carry = tweak[15] & 0x80;
        for (int i = 15; i > 0; i--) {
            tweak[i] = (byte) (((tweak[i] & 0xff) << 1) | ((tweak[i - 1] & 0xff) >>> 7));
        }
        tweak[0] = (byte) (((tweak[0] & 0xff) << 1) ^ (carry != 0 ? 0x87 : 0));
    }

    private static byte[] nintendoXtsSector(byte[] headerKey, byte[] secBytes, long sectorNum, boolean encrypt) throws Exception {
        byte[] dataKey = Arrays.copyOfRange(headerKey, 0, 16);
        byte[] tweakKey = Arrays.copyOfRange(headerKey, 16, 32);

        byte[] rawTweak = new byte[16];
        writeU64BE(rawTweak, 8, sectorNum);
        byte[] t = aesEcb(tweakKey, rawTweak, Cipher.ENCRYPT_MODE);

        int len = secBytes.length;
        byte[] tweaks = new byte[len];
        byte[] buf = new byte[len];
        for (int off = 0; off < len; off += 16) {
            System.arraycopy(t, 0, tweaks, off, 16);
            for (int k = 0; k < 16; k++) {
                buf[off + k] = (byte) (secBytes[off + k] ^ t[k]);
            }
            gf128MulAlphaLE(t);
        }
        byte[] transformed = aesEcb(dataKey, buf, encrypt ? Cipher.ENCRYPT_MODE : Cipher.DECRYPT_MODE);
        for (int off = 0; off < len; off++) {
            transformed[off] ^= tweaks[off];
        }
        return transformed;
    }

    private static byte[] decryptNcaHeader(byte[] rawHeader, byte[] headerKey) throws Exception {
        String plainMagic = new String(rawHeader, 0x200, 4, StandardCharsets.US_ASCII);
        if ("NCA3".equals(plainMagic) || "NCA2".equals(plainMagic)) {
            return Arrays.copyOf(rawHeader, 0xc00);
        }
        byte[] out = new byte[0xc00];
        System.arraycopy(nintendoXtsSector(headerKey, Arrays.copyOfRange(rawHeader, 0, 0x200), 0, false), 0, out, 0, 0x200);
        System.arraycopy(nintendoXtsSector(headerKey, Arrays.copyOfRange(rawHeader, 0x200, 0x400), 1, false), 0, out, 0x200, 0x200);
        String magic = new String(out, 0x200, 4, StandardCharsets.US_ASCII);
        if (!"NCA3".equals(magic) && !"NCA2".equals(magic)) {
            throw new IllegalArgumentException("Failed to decrypt NCA header — check that prod.keys matches this title.");
        }
        boolean isNca2 = "NCA2".equals(magic);
        for (int sec = 2; sec < 6; sec++) {
            int off = sec * 0x200;
            System.arraycopy(
                nintendoXtsSector(headerKey, Arrays.copyOfRange(rawHeader, off, off + 0x200), isNca2 ? 0 : sec, false),
                0, out, off, 0x200
            );
        }
        return out;
    }

    private static byte[] encryptNca3Header(byte[] plainHeader, byte[] headerKey) throws Exception {
        byte[] out = new byte[0xc00];
        for (int sec = 0; sec < 6; sec++) {
            int off = sec * 0x200;
            System.arraycopy(
                nintendoXtsSector(headerKey, Arrays.copyOfRange(plainHeader, off, off + 0x200), sec, true),
                0, out, off, 0x200
            );
        }
        return out;
    }

    private static Map<String, byte[]> parseProdKeys(String text) {
        Map<String, byte[]> map = new HashMap<>();
        if (text == null) return map;
        for (String raw : text.split("\\r?\\n")) {
            String line = raw.trim();
            if (line.isEmpty() || line.startsWith("#")) continue;
            int eq = line.indexOf('=');
            if (eq == -1) continue;
            String k = line.substring(0, eq).trim().toLowerCase(Locale.ROOT);
            String v = line.substring(eq + 1).trim();
            if (v.matches("[0-9a-fA-F]+") && v.length() % 2 == 0) {
                map.put(k, hexToBytes(v));
            }
        }
        return map;
    }

    private static byte[] deriveKeyAreaKey(Map<String, byte[]> keys, int kaekIndex, int masterIdx) throws Exception {
        String typeName = kaekIndex == 0 ? "application" : (kaekIndex == 1 ? "ocean" : "system");
        String suffix = String.format(Locale.ROOT, "%02x", masterIdx);
        byte[] direct = keys.get("key_area_key_" + typeName + "_" + suffix);
        if (direct != null && direct.length >= 16) return Arrays.copyOf(direct, 16);

        byte[] master = keys.get("master_key_" + suffix);
        byte[] src = keys.get("key_area_key_" + typeName + "_source");
        byte[] kekGen = keys.get("aes_kek_generation_source");
        byte[] keyGen = keys.get("aes_key_generation_source");
        if (master == null || src == null || kekGen == null || keyGen == null) {
            throw new IllegalArgumentException("Missing key_area_key_" + typeName + "_" + suffix + " in prod.keys.");
        }
        byte[] kek = aesEcb(master, kekGen, Cipher.DECRYPT_MODE);
        byte[] srcKek = aesEcb(kek, src, Cipher.DECRYPT_MODE);
        return aesEcb(srcKek, keyGen, Cipher.DECRYPT_MODE);
    }

    private static byte[] deriveTitleKek(Map<String, byte[]> keys, int masterIdx) throws Exception {
        String suffix = String.format(Locale.ROOT, "%02x", masterIdx);
        byte[] direct = keys.get("titlekek_" + suffix);
        if (direct != null && direct.length >= 16) return Arrays.copyOf(direct, 16);
        byte[] master = keys.get("master_key_" + suffix);
        byte[] src = keys.get("titlekek_source");
        if (master == null || src == null) {
            throw new IllegalArgumentException("Missing titlekek_" + suffix + " in prod.keys.");
        }
        return aesEcb(master, src, Cipher.DECRYPT_MODE);
    }

    private static byte[] makeNcaCtrIv(byte[] upperNonce8, long alignedRelInNca, int generationOverride) {
        byte[] iv = new byte[16];
        if (generationOverride >= 0) {
            iv[0] = upperNonce8[7];
            iv[1] = upperNonce8[6];
            iv[2] = upperNonce8[5];
            iv[3] = upperNonce8[4];
            iv[4] = (byte) ((generationOverride >>> 24) & 0xff);
            iv[5] = (byte) ((generationOverride >>> 16) & 0xff);
            iv[6] = (byte) ((generationOverride >>> 8) & 0xff);
            iv[7] = (byte) (generationOverride & 0xff);
        } else {
            for (int i = 0; i < 8; i++) iv[i] = upperNonce8[7 - i];
        }
        long blockIdx = alignedRelInNca / 16L;
        writeU64BE(iv, 8, blockIdx);
        return iv;
    }

    private static byte[] decryptNcaCtrRange(
        FileChannel ch,
        long ncaFileStart,
        byte[] rawKey16,
        byte[] upperNonce8,
        long relStartInNca,
        int length,
        int generationOverride
    ) throws Exception {
        return decryptNcaCtrRangeCached(null, ch, -1L, ncaFileStart, rawKey16, upperNonce8, relStartInNca, length, generationOverride);
    }

    private static byte[] decryptNcaCtrRangeCached(
        FileDescriptor fd,
        FileChannel ch,
        long knownSize,
        long ncaFileStart,
        byte[] rawKey16,
        byte[] upperNonce8,
        long relStartInNca,
        int length,
        int generationOverride
    ) throws Exception {
        if (length <= 0) return new byte[0];
        if (rawKey16 == null) {
            return readFdOrChannelSlice(fd, ch, knownSize, ncaFileStart + relStartInNca, length);
        }
        int padFront = (int) (relStartInNca % 16L);
        long alignedRel = relStartInNca - padFront;
        byte[] enc = readFdOrChannelSlice(fd, ch, knownSize, ncaFileStart + alignedRel, padFront + length);
        byte[] iv = makeNcaCtrIv(upperNonce8, alignedRel, generationOverride);
        Cipher cipher = NCA_CTR_CIPHER.get();
        if (cipher == null) {
            cipher = Cipher.getInstance("AES/CTR/NoPadding");
            NCA_CTR_CIPHER.set(cipher);
        }
        cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(rawKey16, 0, 16, "AES"), new IvParameterSpec(iv));
        byte[] dec = cipher.doFinal(enc);
        if (padFront == 0 && dec.length == length) return dec;
        return Arrays.copyOfRange(dec, padFront, Math.min(dec.length, padFront + length));
    }

    private static int decryptNcaCtrIntoBuffer(
        FileDescriptor fd,
        FileChannel ch,
        long knownChSize,
        long ncaFileStart,
        SecretKeySpec keySpec,
        byte[] upperNonce8,
        long relStartInNca,
        int length,
        int generationOverride,
        byte[] encBuf,
        byte[] decBuf
    ) throws Exception {
        if (length <= 0) return 0;
        if (keySpec == null) {
            int got = readFdOrChannelIntoKnownSize(fd, ch, knownChSize, ncaFileStart + relStartInNca, decBuf, 0, length);
            if (got < length) {
                throw new IOException("Unexpected EOF while reading unencrypted NCA segment (" + got + " < " + length + ")");
            }
            return 0;
        }
        int padFront = (int) (relStartInNca % 16L);
        long alignedRel = relStartInNca - padFront;
        int needed = padFront + length;
        int got = readFdOrChannelIntoKnownSize(fd, ch, knownChSize, ncaFileStart + alignedRel, encBuf, 0, needed);
        if (got < needed) {
            throw new IOException("Unexpected EOF while reading encrypted NCA segment (" + got + " < " + needed + ")");
        }
        byte[] iv = makeNcaCtrIv(upperNonce8, alignedRel, generationOverride);
        Cipher cipher = NCA_CTR_CIPHER.get();
        if (cipher == null) {
            cipher = Cipher.getInstance("AES/CTR/NoPadding");
            NCA_CTR_CIPHER.set(cipher);
        }
        cipher.init(Cipher.DECRYPT_MODE, keySpec, new IvParameterSpec(iv));
        cipher.doFinal(encBuf, 0, got, decBuf, 0);
        return padFront;
    }

    // -----------------------------------------------------------------------
    // Container Parsers (PFS0 / NSP + HFS0 / XCI)
    // -----------------------------------------------------------------------

    public static List<ContainerEntry> readPfs0Entries(FileChannel ch) throws IOException {
        if (ch.size() < 0x10) throw new IllegalArgumentException("File too small to be a PFS0/NSP container.");
        byte[] hdr = readChannelSlice(ch, 0, 0x10);
        if (!"PFS0".equals(new String(hdr, 0, 4, StandardCharsets.US_ASCII))) {
            throw new IllegalArgumentException("Not a valid PFS0/NSP container.");
        }
        int count = (int) readU32LE(hdr, 0x04);
        int strSize = (int) readU32LE(hdr, 0x08);
        int entryTableSize = count * 0x18;
        long dataOffset = 0x10L + entryTableSize + strSize;
        byte[] meta = readChannelSlice(ch, 0x10, entryTableSize + strSize);
        byte[] strBytes = Arrays.copyOfRange(meta, entryTableSize, meta.length);

        List<ContainerEntry> list = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            int base = i * 0x18;
            long relOff = readU64LE(meta, base);
            long size = readU64LE(meta, base + 0x08);
            int nameOff = (int) readU32LE(meta, base + 0x10);
            list.add(new ContainerEntry(readCString(strBytes, nameOff), dataOffset + relOff, size));
        }
        return list;
    }

    private static List<ContainerEntry> readHfs0Entries(FileChannel ch, long startOffset) throws IOException {
        byte[] hdr = readChannelSlice(ch, startOffset, 16);
        if (!"HFS0".equals(new String(hdr, 0, 4, StandardCharsets.US_ASCII))) {
            throw new IllegalArgumentException("Invalid HFS0 magic.");
        }
        int count = (int) readU32LE(hdr, 4);
        int strSize = (int) readU32LE(hdr, 8);
        int entryTableSize = count * 64;
        long dataOffset = startOffset + 16L + entryTableSize + strSize;
        byte[] meta = readChannelSlice(ch, startOffset + 16L, entryTableSize + strSize);
        byte[] strBytes = Arrays.copyOfRange(meta, entryTableSize, meta.length);

        List<ContainerEntry> list = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            int base = i * 64;
            long relOff = readU64LE(meta, base);
            long size = readU64LE(meta, base + 8);
            int nameOff = (int) readU32LE(meta, base + 16);
            list.add(new ContainerEntry(readCString(strBytes, nameOff), dataOffset + relOff, size));
        }
        return list;
    }

    public static List<ContainerEntry> readXciEntries(FileChannel ch) throws IOException {
        long headOffset = -1;
        if ("HEAD".equals(new String(readChannelSlice(ch, 0x100, 4), StandardCharsets.US_ASCII))) headOffset = 0x100;
        else if ("HEAD".equals(new String(readChannelSlice(ch, 0x1100, 4), StandardCharsets.US_ASCII))) headOffset = 0x1100;
        if (headOffset == -1) throw new IllegalArgumentException("Not a valid XCI container.");
        long hfs0Offset = readU64LE(readChannelSlice(ch, headOffset + 0x30, 8), 0);
        List<ContainerEntry> root = readHfs0Entries(ch, hfs0Offset);
        ContainerEntry secure = null;
        for (ContainerEntry e : root) {
            if ("secure".equals(e.name)) { secure = e; break; }
        }
        if (secure == null) throw new IllegalArgumentException("Secure partition not found in XCI.");
        return readHfs0Entries(ch, secure.offset);
    }

    public static String inspectContainer(Context ctx, Uri uri, String name) {
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(uri, "r");
             FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
             FileChannel ch = fis.getChannel()) {

            boolean isXci = name != null && name.toLowerCase(Locale.ROOT).endsWith(".xci");
            List<ContainerEntry> entries = isXci ? readXciEntries(ch) : readPfs0Entries(ch);
            JSONArray arr = new JSONArray();
            for (ContainerEntry e : entries) {
                arr.put(new JSONObject().put("name", e.name).put("offset", e.offset).put("size", e.size));
            }
            return new JSONObject().put("entries", arr).toString();
        } catch (Exception e) {
            try {
                return new JSONObject().put("error", e.getMessage() != null ? e.getMessage() : "Invalid Switch file").toString();
            } catch (Exception ignored) {
                return "{\"error\":\"Invalid Switch file\"}";
            }
        }
    }

    private static byte[] buildAlignedPfs0Header(List<String> names, List<Long> sizes) {
        List<byte[]> encNames = new ArrayList<>(names.size());
        int[] nameOffs = new int[names.size()];
        int strLen = 0;
        for (int i = 0; i < names.size(); i++) {
            nameOffs[i] = strLen;
            byte[] b = names.get(i).getBytes(StandardCharsets.UTF_8);
            encNames.add(b);
            strLen += b.length + 1;
        }
        int unpadded = 0x10 + names.size() * 0x18 + strLen;
        int rem = unpadded % 0x20;
        int pad = rem == 0 ? 0x20 : 0x20 - rem;
        int strTableSize = strLen + pad;
        byte[] hdr = new byte[0x10 + names.size() * 0x18 + strTableSize];
        hdr[0] = 'P'; hdr[1] = 'F'; hdr[2] = 'S'; hdr[3] = '0';
        writeU32LE(hdr, 0x04, names.size());
        writeU32LE(hdr, 0x08, strTableSize);
        writeU32LE(hdr, 0x0c, 0);

        long running = 0;
        for (int i = 0; i < names.size(); i++) {
            int base = 0x10 + i * 0x18;
            writeU64LE(hdr, base, running);
            writeU64LE(hdr, base + 8, sizes.get(i));
            writeU32LE(hdr, base + 16, nameOffs[i]);
            writeU32LE(hdr, base + 20, 0);
            running += sizes.get(i);
        }
        int strPos = 0x10 + names.size() * 0x18;
        for (byte[] b : encNames) {
            System.arraycopy(b, 0, hdr, strPos, b.length);
            strPos += b.length + 1;
        }
        return hdr;
    }

    // -----------------------------------------------------------------------
    // Merge (.nsp / .xci -> merged .nsp)
    // -----------------------------------------------------------------------

    public static String mergePackages(
        Context ctx,
        List<Uri> uris,
        List<String> names,
        String outputName,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (uris.size() < 2) throw new IllegalArgumentException("Merging needs at least two NSP/XCI inputs.");
        ContentResolver resolver = ctx.getContentResolver();

        final class MemberSpec {
            final int fileIdx;
            final String name;
            final long offset;
            final long size;
            MemberSpec(int f, String n, long o, long s) { fileIdx = f; name = n; offset = o; size = s; }
        }

        Set<String> seen = new HashSet<>();
        List<MemberSpec> members = new ArrayList<>();
        List<String> mNames = new ArrayList<>();
        List<Long> mSizes = new ArrayList<>();
        long totalBytes = 0;

        for (int i = 0; i < uris.size(); i++) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(uris.get(i), "r");
                 FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                 FileChannel ch = fis.getChannel()) {
                boolean isXci = names.get(i).toLowerCase(Locale.ROOT).endsWith(".xci");
                List<ContainerEntry> entries = isXci ? readXciEntries(ch) : readPfs0Entries(ch);
                for (ContainerEntry e : entries) {
                    if (seen.add(e.name)) {
                        members.add(new MemberSpec(i, e.name, e.offset, e.size));
                        mNames.add(e.name);
                        mSizes.add(e.size);
                        totalBytes += e.size;
                    }
                }
            }
            cb.onProgress(0.05 * (i + 1) / uris.size(), "Lendo " + names.get(i));
        }

        byte[] pfsHdr = buildAlignedPfs0Header(mNames, mSizes);
        try (FinalRomNativeOutput out = FinalRomNativeOutput.open(ctx, outputName, "application/octet-stream", uris.get(0))) {
            FileChannel outCh = out.getChannel();
            writeChannel(outCh, pfsHdr, 0, pfsHdr.length);

            byte[] ioBuf = new byte[IO_BUF_BYTES];
            long copied = 0;
            long denom = Math.max(1L, totalBytes);

            for (int fIdx = 0; fIdx < uris.size(); fIdx++) {
                try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(uris.get(fIdx), "r");
                     FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                     FileChannel inCh = fis.getChannel()) {
                    for (MemberSpec m : members) {
                        if (m.fileIdx != fIdx) continue;
                        if (cancelled.get()) throw new RuntimeException("Cancelled");
                        long rem = m.size;
                        long pos = m.offset;
                        while (rem > 0) {
                            int take = (int) Math.min(ioBuf.length, rem);
                            ByteBuffer bb = ByteBuffer.wrap(ioBuf, 0, take);
                            int got = 0;
                            while (bb.hasRemaining()) {
                                int n = inCh.read(bb, pos + got);
                                if (n <= 0) break;
                                got += n;
                            }
                            if (got <= 0) break;
                            writeChannel(outCh, ioBuf, 0, got);
                            pos += got;
                            rem -= got;
                            copied += got;
                            cb.onProgress(0.05 + 0.94 * ((double) copied / denom), "Mesclando: " + m.name);
                        }
                    }
                }
            }

            cb.onProgress(1.0, "Concluído!");
            return new JSONObject()
                .put("savedPath", out.commit())
                .put("outputName", out.getFilename())
                .put("memberCount", members.size())
                .toString();
        }
    }

    // -----------------------------------------------------------------------
    // Split / Unmerge (.nsp -> Base / Update / DLC .nsp files in source folder)
    // -----------------------------------------------------------------------

    private static String classifyCnmtKind(int rawMetaType, long titleId) {
        if (rawMetaType == 0x80) return "base";
        if (rawMetaType == 0x81) return "update";
        if (rawMetaType == 0x82) return "dlc";
        long low = titleId & 0xfffL;
        if (low == 0L) return "base";
        if (low == 0x800L) return "update";
        return "dlc";
    }

    private static String extractTitleFromNacpBytes(byte[] nacp) {
        if (nacp == null || nacp.length < 0x300) return "";
        for (int lang = 0; lang < 16 && lang * 0x300 + 0x200 <= nacp.length; lang++) {
            int base = lang * 0x300;
            int end = base;
            while (end < base + 0x200 && nacp[end] != 0) end++;
            if (end > base) {
                String s = new String(nacp, base, end - base, StandardCharsets.UTF_8).trim();
                if (!s.isEmpty()) return s;
            }
        }
        return "";
    }

    private static String cleanSwitchTitleForNacp(String raw) {
        if (raw == null) return "Switch Title";
        String cleaned = raw.trim();
        String prev;
        do {
            prev = cleaned;
            cleaned = cleaned
                .replaceAll("(?i)(?:\\s*\\[[^\\]]+\\])+$", "")
                .replaceAll("(?i)(?:_(?:merged|folder|split|out))+$", "")
                .trim();
        } while (!cleaned.equals(prev));
        return cleaned.isEmpty() ? "Switch Title" : cleaned;
    }

    private static final class SplitPackageSpec {
        final String id;
        final String kind;
        final long titleId;
        final String titleIdHex;
        final long version;
        final String title;
        final String outName;
        final long totalBytes;
        final List<ContainerEntry> members;
        SplitPackageSpec(String id, String k, long tid, String tidHex, long v, String title, String out, long totalBytes, List<ContainerEntry> m) {
            this.id = id;
            this.kind = k;
            this.titleId = tid;
            this.titleIdHex = tidHex;
            this.version = v;
            this.title = title;
            this.outName = out;
            this.totalBytes = totalBytes;
            this.members = m;
        }
    }

    private static List<SplitPackageSpec> scanSplitPackages(
        FileChannel inCh,
        String folderStem,
        Map<String, byte[]> prodKeys,
        byte[] headerKey,
        AtomicBoolean cancelled
    ) throws Exception {
        List<ContainerEntry> entries = readPfs0Entries(inCh);

        Map<String, ContainerEntry> entryByLowerName = new LinkedHashMap<>();
        Map<String, ContainerEntry> tikByRights = new HashMap<>();
        Map<String, String> rightsByTikStem = new HashMap<>();
        Map<String, ContainerEntry> certByStem = new HashMap<>();
        List<ContainerEntry> ncaEntries = new ArrayList<>();

        for (ContainerEntry e : entries) {
            String lower = e.name.toLowerCase(Locale.ROOT);
            entryByLowerName.put(lower, e);
            if (lower.endsWith(".tik") && e.size >= 0x2c0) {
                byte[] tik = readChannelSlice(inCh, e.offset, 0x2c0);
                String rightsHex = bytesToHex(tik, 0x2a0, 16);
                tikByRights.put(rightsHex, e);
                String stem = lower.substring(0, lower.length() - 4);
                rightsByTikStem.put(stem, rightsHex);
            } else if (lower.endsWith(".cert")) {
                String stem = lower.substring(0, lower.length() - 5);
                certByStem.put(stem, e);
            } else if (lower.endsWith(".nca") && e.size >= 0xc00) {
                ncaEntries.add(e);
            }
        }

        final class SplitNcaMeta {
            final ContainerEntry entry;
            final byte[] decHdr;
            final int contentType;
            final long titleId;
            final int kaekIdx;
            final int mKeyIdx;
            final String rightsHex;
            SplitNcaMeta(ContainerEntry entry, byte[] decHdr, int ct, long tid, int kaek, int mk, String rHex) {
                this.entry = entry;
                this.decHdr = decHdr;
                this.contentType = ct;
                this.titleId = tid;
                this.kaekIdx = kaek;
                this.mKeyIdx = mk;
                this.rightsHex = rHex;
            }
        }

        Map<String, SplitNcaMeta> ncaByLowerName = new HashMap<>();
        List<SplitNcaMeta> metaNcas = new ArrayList<>();
        List<SplitNcaMeta> ctrlNcas = new ArrayList<>();

        for (ContainerEntry e : ncaEntries) {
            if (cancelled != null && cancelled.get()) throw new RuntimeException("Cancelled");
            byte[] rawHdr = readChannelSlice(inCh, e.offset, 0xc00);
            String plainMagic = new String(rawHdr, 0x200, 4, StandardCharsets.US_ASCII);
            byte[] decHdr;
            if ("NCA3".equals(plainMagic) || "NCA2".equals(plainMagic)) {
                decHdr = rawHdr;
            } else {
                if (headerKey == null || headerKey.length < 32) {
                    throw new IllegalArgumentException(
                        "Arquivo prod.keys (com header_key) é necessário para ler pacotes dentro deste .nsp criptografado."
                    );
                }
                decHdr = decryptNcaHeader(rawHdr, headerKey);
            }
            int ct = decHdr[0x205] & 0xff;
            long tid = readU64LE(decHdr, 0x210);
            int kaek = decHdr[0x207] & 0xff;
            int mk = Math.max(0, Math.max(decHdr[0x206] & 0xff, decHdr[0x220] & 0xff) - 1);
            boolean hasRights = false;
            for (int r = 0x230; r < 0x240; r++) {
                if (decHdr[r] != 0) { hasRights = true; break; }
            }
            String rHex = hasRights ? bytesToHex(decHdr, 0x230, 16) : null;
            SplitNcaMeta meta = new SplitNcaMeta(e, decHdr, ct, tid, kaek, mk, rHex);
            ncaByLowerName.put(e.name.toLowerCase(Locale.ROOT), meta);
            if (ct == 1 || e.name.toLowerCase(Locale.ROOT).endsWith(".cnmt.nca")) {
                metaNcas.add(meta);
            } else if (ct == 2) {
                ctrlNcas.add(meta);
            }
        }

        // Map Control NCA titles per lowercase filename + fallback overall game title
        Map<String, String> ctrlTitleByLowerName = new HashMap<>();
        String detectedTitle = "";
        for (SplitNcaMeta ctrl : ctrlNcas) {
            try {
                NcaSec rSec = null;
                for (int s = 0; s < 4; s++) {
                    NcaSec sec = parseNcaSec(ctrl.decHdr, s);
                    if (sec != null && sec.fsType == 0 && sec.hashType == 3) {
                        rSec = sec;
                        break;
                    }
                }
                if (rSec == null) continue;
                byte[] rawKey = null;
                if (rSec.encType != 1) {
                    if (ctrl.rightsHex != null) {
                        ContainerEntry tikE = tikByRights.get(ctrl.rightsHex);
                        if (tikE == null) continue;
                        byte[] encTitleKey = Arrays.copyOfRange(readChannelSlice(inCh, tikE.offset, 0x2c0), 0x180, 0x190);
                        rawKey = aesEcb(deriveTitleKek(prodKeys, ctrl.mKeyIdx), encTitleKey, Cipher.DECRYPT_MODE);
                    } else {
                        byte[] kaek = deriveKeyAreaKey(prodKeys, ctrl.kaekIdx, ctrl.mKeyIdx);
                        rawKey = aesEcb(kaek, Arrays.copyOfRange(ctrl.decHdr, 0x320, 0x330), Cipher.DECRYPT_MODE);
                    }
                }
                long romBase = rSec.startOffset + rSec.ivfcRelOffset;
                byte[] rHdr = rawKey == null
                    ? readChannelSlice(inCh, ctrl.entry.offset + romBase, 0x50)
                    : decryptNcaCtrRange(inCh, ctrl.entry.offset, rawKey, rSec.upperNonce8, romBase, 0x50, -1);
                long dOff = readU64LE(rHdr, 0x18);
                long dSz = readU64LE(rHdr, 0x20);
                long fOff = readU64LE(rHdr, 0x38);
                long fSz = readU64LE(rHdr, 0x40);
                long dStart = readU64LE(rHdr, 0x48);
                byte[] dTbl = rawKey == null
                    ? readChannelSlice(inCh, ctrl.entry.offset + romBase + dOff, (int) dSz)
                    : decryptNcaCtrRange(inCh, ctrl.entry.offset, rawKey, rSec.upperNonce8, romBase + dOff, (int) dSz, -1);
                byte[] fTbl = rawKey == null
                    ? readChannelSlice(inCh, ctrl.entry.offset + romBase + fOff, (int) fSz)
                    : decryptNcaCtrRange(inCh, ctrl.entry.offset, rawKey, rSec.upperNonce8, romBase + fOff, (int) fSz, -1);
                List<String> cPaths = new ArrayList<>();
                List<Long> cOffs = new ArrayList<>();
                List<Long> cSizes = new ArrayList<>();
                walkRomfsDirTyped(dTbl, fTbl, 0, "", dStart, cPaths, cOffs, cSizes);
                for (int idx = 0; idx < cPaths.size(); idx++) {
                    if ("control.nacp".equalsIgnoreCase(cPaths.get(idx)) && cSizes.get(idx) >= 0x300) {
                        byte[] nacpBytes = rawKey == null
                            ? readChannelSlice(inCh, ctrl.entry.offset + romBase + cOffs.get(idx), 0x300)
                            : decryptNcaCtrRange(inCh, ctrl.entry.offset, rawKey, rSec.upperNonce8, romBase + cOffs.get(idx), 0x300, -1);
                        String cand = extractTitleFromNacpBytes(nacpBytes);
                        if (!cand.isEmpty()) {
                            ctrlTitleByLowerName.put(ctrl.entry.name.toLowerCase(Locale.ROOT), cand);
                            if (detectedTitle.isEmpty()) detectedTitle = cand;
                            break;
                        }
                    }
                }
            } catch (Exception ignored) {
            }
        }

        List<SplitPackageSpec> allGroups = new ArrayList<>();
        String baseDisplayName = !detectedTitle.isEmpty()
            ? FinalRomNativeOutput.sanitizeFilename(detectedTitle)
            : FinalRomNativeOutput.sanitizeFilename(cleanSwitchTitleForNacp(folderStem));
        Set<String> usedOutNames = new HashSet<>();

        for (SplitNcaMeta meta : metaNcas) {
            if (cancelled != null && cancelled.get()) throw new RuntimeException("Cancelled");
            NcaSec pfsSec = null;
            for (int s = 0; s < 4; s++) {
                NcaSec sec = parseNcaSec(meta.decHdr, s);
                if (sec != null && sec.fsType == 1 && sec.hashType == 2) {
                    pfsSec = sec;
                    break;
                }
            }
            if (pfsSec == null) continue;

            byte[] metaCtrKey = null;
            if (pfsSec.encType != 1) {
                if (meta.rightsHex != null) {
                    ContainerEntry tikE = tikByRights.get(meta.rightsHex);
                    if (tikE == null) {
                        throw new IllegalArgumentException("Missing .tik for " + meta.rightsHex);
                    }
                    byte[] encTitleKey = Arrays.copyOfRange(readChannelSlice(inCh, tikE.offset, 0x2c0), 0x180, 0x190);
                    metaCtrKey = aesEcb(deriveTitleKek(prodKeys, meta.mKeyIdx), encTitleKey, Cipher.DECRYPT_MODE);
                } else {
                    byte[] kaek = deriveKeyAreaKey(prodKeys, meta.kaekIdx, meta.mKeyIdx);
                    metaCtrKey = aesEcb(kaek, Arrays.copyOfRange(meta.decHdr, 0x320, 0x330), Cipher.DECRYPT_MODE);
                }
            }

            long pfsBase = pfsSec.startOffset + pfsSec.pfs0Offset;
            byte[] pfsPrefix = metaCtrKey == null
                ? readChannelSlice(inCh, meta.entry.offset + pfsBase, 0x10)
                : decryptNcaCtrRange(inCh, meta.entry.offset, metaCtrKey, pfsSec.upperNonce8, pfsBase, 0x10, -1);
            if (!"PFS0".equals(new String(pfsPrefix, 0, 4, StandardCharsets.US_ASCII))) continue;

            int fCount = (int) readU32LE(pfsPrefix, 4);
            int strSize = (int) readU32LE(pfsPrefix, 8);
            int tblSize = fCount * 0x18 + strSize;
            byte[] pfsTbl = metaCtrKey == null
                ? readChannelSlice(inCh, meta.entry.offset + pfsBase + 0x10, tblSize)
                : decryptNcaCtrRange(inCh, meta.entry.offset, metaCtrKey, pfsSec.upperNonce8, pfsBase + 0x10, tblSize, -1);
            byte[] strBytes = Arrays.copyOfRange(pfsTbl, fCount * 0x18, pfsTbl.length);
            long dataBase = pfsBase + 0x10 + tblSize;

            byte[] cnmtBytes = null;
            for (int i = 0; i < fCount; i++) {
                long fOff = readU64LE(pfsTbl, i * 0x18);
                long fSz = readU64LE(pfsTbl, i * 0x18 + 8);
                int nOff = (int) readU32LE(pfsTbl, i * 0x18 + 16);
                String fn = readCString(strBytes, nOff);
                if (fn.toLowerCase(Locale.ROOT).endsWith(".cnmt") && fSz >= 0x20) {
                    cnmtBytes = metaCtrKey == null
                        ? readChannelSlice(inCh, meta.entry.offset + dataBase + fOff, (int) fSz)
                        : decryptNcaCtrRange(inCh, meta.entry.offset, metaCtrKey, pfsSec.upperNonce8, dataBase + fOff, (int) fSz, -1);
                    break;
                }
            }
            if (cnmtBytes == null || cnmtBytes.length < 0x20) continue;

            long tid = readU64LE(cnmtBytes, 0x00);
            long ver = readU32LE(cnmtBytes, 0x08);
            int rawMetaType = cnmtBytes[0x0c] & 0xff;
            int extSize = readU16LE(cnmtBytes, 0x0e);
            int contentCount = readU16LE(cnmtBytes, 0x10);
            String kind = classifyCnmtKind(rawMetaType, tid);

            Map<String, ContainerEntry> groupMembers = new LinkedHashMap<>();
            Set<String> groupRights = new LinkedHashSet<>();
            if (meta.rightsHex != null) groupRights.add(meta.rightsHex);

            String pkgTitle = "";
            int tableOff = 0x20 + extSize;
            for (int c = 0; c < contentCount; c++) {
                int recOff = tableOff + c * 0x38;
                if (recOff + 0x38 > cnmtBytes.length) break;
                String contentId = bytesToHex(cnmtBytes, recOff + 0x20, 16);
                String ncaKey = contentId + ".nca";
                ContainerEntry ce = entryByLowerName.get(ncaKey);
                if (ce != null) {
                    groupMembers.put(ce.name, ce);
                    SplitNcaMeta subMeta = ncaByLowerName.get(ncaKey);
                    if (subMeta != null && subMeta.rightsHex != null) {
                        groupRights.add(subMeta.rightsHex);
                    }
                    String ctTitle = ctrlTitleByLowerName.get(ncaKey);
                    if (pkgTitle.isEmpty() && ctTitle != null && !ctTitle.isEmpty()) {
                        pkgTitle = ctTitle;
                    }
                }
            }
            groupMembers.put(meta.entry.name, meta.entry);

            String tidHexLower = String.format(Locale.ROOT, "%016x", tid);
            for (String rHex : groupRights) {
                ContainerEntry tikE = tikByRights.get(rHex);
                if (tikE != null) {
                    groupMembers.put(tikE.name, tikE);
                    String tLower = tikE.name.toLowerCase(Locale.ROOT);
                    String stem = tLower.endsWith(".tik") ? tLower.substring(0, tLower.length() - 4) : tLower;
                    ContainerEntry certE = certByStem.get(stem);
                    if (certE == null) certE = certByStem.get(rHex);
                    if (certE != null) groupMembers.put(certE.name, certE);
                }
            }
            for (Map.Entry<String, String> rt : rightsByTikStem.entrySet()) {
                if (rt.getKey().startsWith(tidHexLower)) {
                    ContainerEntry tikE = tikByRights.get(rt.getValue());
                    if (tikE != null && !groupMembers.containsKey(tikE.name)) {
                        groupMembers.put(tikE.name, tikE);
                        ContainerEntry certE = certByStem.get(rt.getKey());
                        if (certE != null) groupMembers.put(certE.name, certE);
                    }
                }
            }

            if (pkgTitle.isEmpty()) pkgTitle = baseDisplayName;
            String safePkgTitle = FinalRomNativeOutput.sanitizeFilename(pkgTitle);
            String kindTag = "base".equals(kind) ? "Base" : ("update".equals(kind) ? "Update" : "DLC");
            String tidUpper = String.format(Locale.ROOT, "%016X", tid);
            String candidateName = safePkgTitle + " [" + kindTag + "][" + tidUpper + "][v" + ver + "].nsp";
            int dedup = 2;
            while (usedOutNames.contains(candidateName.toLowerCase(Locale.ROOT))) {
                candidateName = safePkgTitle + " [" + kindTag + "][" + tidUpper + "][v" + ver + "]_" + dedup + ".nsp";
                dedup++;
            }
            usedOutNames.add(candidateName.toLowerCase(Locale.ROOT));

            long sumBytes = 0;
            for (ContainerEntry m : groupMembers.values()) sumBytes += m.size;
            allGroups.add(new SplitPackageSpec(
                meta.entry.name,
                kind,
                tid,
                tidHexLower,
                ver,
                pkgTitle,
                candidateName,
                sumBytes,
                new ArrayList<>(groupMembers.values())
            ));
        }

        // Order cleanly: Base -> Update -> DLC, then TitleID, then version
        Collections.sort(allGroups, (a, b) -> {
            int ra = "base".equals(a.kind) ? 0 : ("update".equals(a.kind) ? 1 : 2);
            int rb = "base".equals(b.kind) ? 0 : ("update".equals(b.kind) ? 1 : 2);
            if (ra != rb) return Integer.compare(ra, rb);
            int tidCmp = Long.compareUnsigned(a.titleId, b.titleId);
            if (tidCmp != 0) return tidCmp;
            return Long.compare(a.version, b.version);
        });
        return allGroups;
    }

    public static String inspectSplitPackages(Context ctx, Uri uri, String name, String prodKeysText) {
        try {
            Map<String, byte[]> prodKeys = parseProdKeys(prodKeysText);
            byte[] headerKey = prodKeys.get("header_key");
            String folderStem = name != null ? name.replaceFirst("\\.[^.]+$", "") : "switch-game";
            ContentResolver resolver = ctx.getContentResolver();
            try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(uri, "r");
                 FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                 FileChannel inCh = fis.getChannel()) {
                List<SplitPackageSpec> groups = scanSplitPackages(inCh, folderStem, prodKeys, headerKey, null);
                JSONArray arr = new JSONArray();
                for (SplitPackageSpec g : groups) {
                    arr.put(new JSONObject()
                        .put("id", g.id)
                        .put("kind", g.kind)
                        .put("titleIdHex", g.titleIdHex)
                        .put("version", g.version)
                        .put("title", g.title)
                        .put("outputName", g.outName)
                        .put("totalBytes", g.totalBytes)
                        .put("memberCount", g.members.size())
                    );
                }
                return new JSONObject().put("packages", arr).toString();
            }
        } catch (Exception e) {
            String msg = e.getMessage() != null ? e.getMessage() : "Invalid Switch NSP";
            boolean needsKeys = msg.toLowerCase(Locale.ROOT).contains("prod.keys")
                || msg.toLowerCase(Locale.ROOT).contains("header_key")
                || msg.toLowerCase(Locale.ROOT).contains("titlekek")
                || msg.toLowerCase(Locale.ROOT).contains("key_area_key");
            try {
                return new JSONObject()
                    .put("error", msg)
                    .put("needsKeys", needsKeys)
                    .toString();
            } catch (Exception ignored) {
                return "{\"error\":\"Invalid Switch NSP\"}";
            }
        }
    }

    public static String splitPackage(
        Context ctx,
        Uri uri,
        String folderStem,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        return splitPackage(ctx, uri, folderStem, "", "all", cancelled, cb);
    }

    public static String splitPackage(
        Context ctx,
        Uri uri,
        String folderStem,
        String prodKeysText,
        String splitTarget,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        String rawTarget = splitTarget == null ? "" : splitTarget.trim();
        Set<String> selectedIds = null;
        if (rawTarget.startsWith("[")) {
            JSONArray arr = new JSONArray(rawTarget);
            selectedIds = new HashSet<>();
            for (int i = 0; i < arr.length(); i++) {
                selectedIds.add(arr.getString(i).toLowerCase(Locale.ROOT));
            }
        }
        String target = (selectedIds != null || rawTarget.isEmpty())
            ? "all"
            : rawTarget.toLowerCase(Locale.ROOT);

        Map<String, byte[]> prodKeys = parseProdKeys(prodKeysText);
        byte[] headerKey = prodKeys.get("header_key");

        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(uri, "r");
             FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
             FileChannel inCh = fis.getChannel()) {

            cb.onProgress(0.03, "Analisando pacotes dentro do .nsp…");
            List<SplitPackageSpec> allGroups = scanSplitPackages(inCh, folderStem, prodKeys, headerKey, cancelled);

            List<SplitPackageSpec> selected = new ArrayList<>();
            for (SplitPackageSpec g : allGroups) {
                if (selectedIds != null) {
                    if (selectedIds.contains(g.id.toLowerCase(Locale.ROOT))) {
                        selected.add(g);
                    }
                } else if ("all".equals(target) || g.kind.equals(target)) {
                    selected.add(g);
                }
            }

            if (selected.isEmpty()) {
                if (selectedIds != null) {
                    throw new IllegalArgumentException("Nenhum pacote selecionado para separar.");
                } else if ("base".equals(target)) {
                    throw new IllegalArgumentException("Nenhum Jogo Base encontrado neste .nsp.");
                } else if ("update".equals(target)) {
                    throw new IllegalArgumentException("Nenhum Update encontrado neste .nsp.");
                } else if ("dlc".equals(target)) {
                    throw new IllegalArgumentException("Nenhuma DLC encontrada neste .nsp.");
                } else {
                    throw new IllegalArgumentException("Nenhum pacote (.cnmt.nca) válido encontrado neste .nsp.");
                }
            }

            long totalBytes = 0;
            int totalMembers = 0;
            for (SplitPackageSpec g : selected) {
                for (ContainerEntry m : g.members) totalBytes += m.size;
                totalMembers += g.members.size();
            }
            long denom = Math.max(1L, totalBytes);
            long copied = 0;
            byte[] buf = new byte[IO_BUF_BYTES];

            String lastSavedPath = "";
            String lastOutputName = "";

            for (int gi = 0; gi < selected.size(); gi++) {
                SplitPackageSpec pkg = selected.get(gi);
                if (cancelled.get()) throw new RuntimeException("Cancelled");

                List<String> mNames = new ArrayList<>(pkg.members.size());
                List<Long> mSizes = new ArrayList<>(pkg.members.size());
                for (ContainerEntry m : pkg.members) {
                    mNames.add(m.name);
                    mSizes.add(m.size);
                }
                byte[] pfsHdr = buildAlignedPfs0Header(mNames, mSizes);

                try (FinalRomNativeOutput out = FinalRomNativeOutput.open(ctx, pkg.outName, "application/octet-stream", uri)) {
                    FileChannel outCh = out.getChannel();
                    writeChannel(outCh, pfsHdr, 0, pfsHdr.length);
                    for (ContainerEntry m : pkg.members) {
                        if (cancelled.get()) throw new RuntimeException("Cancelled");
                        long pos = m.offset;
                        long rem = m.size;
                        while (rem > 0) {
                            int take = (int) Math.min(buf.length, rem);
                            ByteBuffer rbb = ByteBuffer.wrap(buf, 0, take);
                            int got = 0;
                            while (rbb.hasRemaining()) {
                                int n = inCh.read(rbb, pos + got);
                                if (n <= 0) break;
                                got += n;
                            }
                            if (got <= 0) break;
                            writeChannel(outCh, buf, 0, got);
                            pos += got;
                            rem -= got;
                            copied += got;
                            cb.onProgress(
                                0.08 + 0.91 * ((double) copied / denom),
                                "Separando (" + (gi + 1) + "/" + selected.size() + "): " + pkg.outName
                            );
                        }
                    }
                    lastSavedPath = out.commit();
                    lastOutputName = out.getFilename();
                }
            }

            cb.onProgress(1.0, "Concluído!");
            String summaryPath = selected.size() == 1
                ? lastSavedPath
                : (lastSavedPath.contains("/")
                    ? lastSavedPath.substring(0, lastSavedPath.lastIndexOf('/') + 1)
                    : lastSavedPath);
            return new JSONObject()
                .put("savedPath", summaryPath)
                .put("outputName", selected.size() == 1 ? lastOutputName : (selected.size() + " .nsp"))
                .put("packageCount", selected.size())
                .put("memberCount", totalMembers)
                .toString();
        }
    }

    // -----------------------------------------------------------------------
    // NCA3 + ExeFS + RomFS (BKTR Update applied) -> Direct ExeFS + RomFS Folder
    // -----------------------------------------------------------------------

    private static final class NcaSec {
        long startOffset;
        int fsType;
        int hashType;
        int encType;
        long pfs0Offset;
        long pfs0Size;
        long ivfcRelOffset;
        long indirectOffset;
        long indirectSize;
        long aesCtrExOffset;
        long aesCtrExSize;
        byte[] upperNonce8;
    }

    private static final class ProgramNca {
        Uri uri;
        long ncaStart;
        long titleId;
        byte[] rawCtrKey;
        NcaSec exefs;
        NcaSec romfs;
        boolean isUpdateBktr;
    }

    private static final class SegmentSpec {
        Uri uri;
        long ncaStart;
        byte[] rawKey16;
        SecretKeySpec keySpec;
        byte[] upperNonce8;
        int generation; // -1 if none
        long relInNca;
        long length;

        SegmentSpec(Uri u, long ns, byte[] k, byte[] un, int gen, long rel, long len) {
            uri = u;
            ncaStart = ns;
            rawKey16 = k;
            keySpec = (k != null && k.length >= 16) ? new SecretKeySpec(k, 0, 16, "AES") : null;
            upperNonce8 = un;
            generation = gen;
            relInNca = rel;
            length = len;
        }
    }

    private static final class PlannedFile {
        final String relPath;
        final long size;
        final List<SegmentSpec> segments;
        PlannedFile(String p, long s, List<SegmentSpec> segs) { relPath = p; size = s; segments = segs; }
    }

    private static final class IndirectEntry {
        long virtualOffset;
        long physicalOffset;
        boolean isPatch;
    }

    private static final class CtrExEntry {
        long offset;
        int generation;
    }

    private static NcaSec parseNcaSec(byte[] header, int i) {
        int tblOff = 0x240 + i * 16;
        long startSec = readU32LE(header, tblOff);
        long endSec = readU32LE(header, tblOff + 4);
        if (startSec == 0 && endSec == 0) return null;
        int fsOff = 0x400 + i * 0x200;
        NcaSec s = new NcaSec();
        s.startOffset = startSec * 0x200L;
        s.fsType = header[fsOff + 0x02] & 0xff;
        s.hashType = header[fsOff + 0x03] & 0xff;
        s.encType = header[fsOff + 0x04] & 0xff;
        if (s.fsType == 1 && s.hashType == 2) {
            s.pfs0Offset = readU64LE(header, fsOff + 0x40);
            s.pfs0Size = readU64LE(header, fsOff + 0x48);
        } else if (s.fsType == 0 && s.hashType == 3) {
            int numLevels = (int) readU32LE(header, fsOff + 0x14);
            int idx = Math.max(0, Math.min(5, numLevels - 2));
            s.ivfcRelOffset = readU64LE(header, fsOff + 0x18 + idx * 0x18);
        }
        s.indirectOffset = readU64LE(header, fsOff + 0x100);
        s.indirectSize = readU64LE(header, fsOff + 0x108);
        s.aesCtrExOffset = readU64LE(header, fsOff + 0x120);
        s.aesCtrExSize = readU64LE(header, fsOff + 0x128);
        s.upperNonce8 = Arrays.copyOfRange(header, fsOff + 0x140, fsOff + 0x148);
        return s;
    }

    private static final class CachedReadHandle {
        final FileDescriptor fd;
        final FileChannel ch;
        final long size;
        CachedReadHandle(FileDescriptor fd, FileChannel ch, long size) {
            this.fd = fd;
            this.ch = ch;
            this.size = size;
        }
    }

    private static CachedReadHandle openReadHandle(
        ContentResolver res,
        Map<Uri, File> directInputFiles,
        Map<Uri, CachedReadHandle> cache,
        List<Closeable> opened,
        Uri uri
    ) throws IOException {
        CachedReadHandle existing = cache.get(uri);
        if (existing != null) return existing;
        File df = directInputFiles != null ? directInputFiles.get(uri) : null;
        FileDescriptor fd;
        FileChannel ch;
        if (df != null) {
            FileInputStream fis = new FileInputStream(df);
            opened.add(fis);
            fd = fis.getFD();
            ch = fis.getChannel();
        } else {
            ParcelFileDescriptor pfd = res.openFileDescriptor(uri, "r");
            if (pfd == null) throw new IOException("Null PFD for " + uri);
            opened.add(pfd);
            FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
            opened.add(fis);
            fd = pfd.getFileDescriptor();
            ch = fis.getChannel();
        }
        CachedReadHandle h = new CachedReadHandle(fd, ch, ch.size());
        cache.put(uri, h);
        return h;
    }

    private static byte[] readSecSlice(
        ContentResolver res,
        Map<Uri, File> directInputFiles,
        Map<Uri, CachedReadHandle> cache,
        List<Closeable> opened,
        ProgramNca nca,
        NcaSec sec,
        long relInSec,
        int len,
        int genOverride
    ) throws Exception {
        CachedReadHandle h = openReadHandle(res, directInputFiles, cache, opened, nca.uri);
        long relInNca = sec.startOffset + relInSec;
        if (sec.encType == 1 || nca.rawCtrKey == null) {
            return readFdOrChannelSlice(h.fd, h.ch, h.size, nca.ncaStart + relInNca, len);
        }
        return decryptNcaCtrRangeCached(h.fd, h.ch, h.size, nca.ncaStart, nca.rawCtrKey, sec.upperNonce8, relInNca, len, genOverride);
    }

    private static int findBucketEntry(long[] bucketStarts, List<? extends Object> buckets, long target, boolean isIndirect) {
        if (bucketStarts.length == 0) return -1;
        int lo = 0;
        int hi = bucketStarts.length - 1;
        int bIdx = 0;
        while (lo <= hi) {
            int mid = (lo + hi) >>> 1;
            if (bucketStarts[mid] <= target) {
                bIdx = mid;
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
        return bIdx;
    }

    private static List<SegmentSpec> resolveRomfsSegments(
        long romfsOffset,
        long length,
        ProgramNca baseNca,
        ProgramNca updateNca,
        long[] indStarts,
        List<List<IndirectEntry>> indBuckets,
        long[] ctrStarts,
        List<List<CtrExEntry>> ctrBuckets
    ) {
        List<SegmentSpec> segs = new ArrayList<>();
        if (length <= 0) return segs;
        if (updateNca == null || !updateNca.isUpdateBktr || updateNca.romfs == null) {
            ProgramNca nca = updateNca != null ? updateNca : baseNca;
            NcaSec sec = nca.romfs;
            segs.add(new SegmentSpec(
                nca.uri, nca.ncaStart, sec.encType == 1 ? null : nca.rawCtrKey,
                sec.upperNonce8, -1, sec.startOffset + sec.ivfcRelOffset + romfsOffset, length
            ));
            return segs;
        }

        NcaSec baseSec = baseNca.romfs;
        NcaSec updSec = updateNca.romfs;
        long updBase = updSec.ivfcRelOffset;
        long pos = 0;

        while (pos < length) {
            long curVirt = updBase + romfsOffset + pos;
            if (indStarts.length == 0) {
                segs.add(new SegmentSpec(
                    baseNca.uri, baseNca.ncaStart, baseSec.encType == 1 ? null : baseNca.rawCtrKey,
                    baseSec.upperNonce8, -1, baseSec.startOffset + baseSec.ivfcRelOffset + romfsOffset + pos, length - pos
                ));
                break;
            }
            int bIdx = findBucketEntry(indStarts, indBuckets, curVirt, true);
            List<IndirectEntry> entries = indBuckets.get(bIdx);
            if (entries.isEmpty()) break;
            int lo = 0, hi = entries.size() - 1, found = 0;
            while (lo <= hi) {
                int mid = (lo + hi) >>> 1;
                if (entries.get(mid).virtualOffset <= curVirt) { found = mid; lo = mid + 1; }
                else hi = mid - 1;
            }
            IndirectEntry ind = entries.get(found);
            long nextVirt = Long.MAX_VALUE;
            if (found + 1 < entries.size()) nextVirt = entries.get(found + 1).virtualOffset;
            else if (bIdx + 1 < indBuckets.size() && !indBuckets.get(bIdx + 1).isEmpty()) {
                nextVirt = indBuckets.get(bIdx + 1).get(0).virtualOffset;
            }
            long delta = curVirt - ind.virtualOffset;
            long avail = Math.min(length - pos, nextVirt - curVirt);
            if (avail <= 0) break;

            if (!ind.isPatch) {
                segs.add(new SegmentSpec(
                    baseNca.uri, baseNca.ncaStart, baseSec.encType == 1 ? null : baseNca.rawCtrKey,
                    baseSec.upperNonce8, -1, baseSec.startOffset + ind.physicalOffset + delta, avail
                ));
                pos += avail;
            } else {
                long secRel = ind.physicalOffset + delta;
                int gen = 0;
                long subLen = avail;
                if (ctrStarts.length > 0) {
                    int cbIdx = findBucketEntry(ctrStarts, ctrBuckets, secRel, false);
                    List<CtrExEntry> cEntries = ctrBuckets.get(cbIdx);
                    if (!cEntries.isEmpty()) {
                        int cLo = 0, cHi = cEntries.size() - 1, cFound = 0;
                        while (cLo <= cHi) {
                            int mid = (cLo + cHi) >>> 1;
                            if (cEntries.get(mid).offset <= secRel) { cFound = mid; cLo = mid + 1; }
                            else cHi = mid - 1;
                        }
                        gen = cEntries.get(cFound).generation;
                        long cNext = Long.MAX_VALUE;
                        if (cFound + 1 < cEntries.size()) cNext = cEntries.get(cFound + 1).offset;
                        else if (cbIdx + 1 < ctrBuckets.size() && !ctrBuckets.get(cbIdx + 1).isEmpty()) {
                            cNext = ctrBuckets.get(cbIdx + 1).get(0).offset;
                        }
                        subLen = Math.min(avail, cNext - secRel);
                    }
                }
                if (subLen <= 0) break;
                segs.add(new SegmentSpec(
                    updateNca.uri, updateNca.ncaStart, updSec.encType == 1 ? null : updateNca.rawCtrKey,
                    updSec.upperNonce8, gen, updSec.startOffset + secRel, subLen
                ));
                pos += subLen;
            }
        }
        return segs;
    }

    public static String extractToFolder(
        Context ctx,
        List<Uri> uris,
        List<String> names,
        String prodKeysText,
        String folderStem,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        return extractToFolder(ctx, uris, names, prodKeysText, folderStem, "both", cancelled, cb);
    }

    public static String extractToFolder(
        Context ctx,
        List<Uri> uris,
        List<String> names,
        String prodKeysText,
        String folderStem,
        String extractTarget,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        boolean wantNca = "nca".equalsIgnoreCase(extractTarget);
        boolean wantExefs = !wantNca && !"romfs".equalsIgnoreCase(extractTarget);
        boolean wantRomfs = !wantNca && !"exefs".equalsIgnoreCase(extractTarget);
        Map<String, byte[]> prodKeys = null;
        byte[] headerKey = null;
        if (!wantNca) {
            prodKeys = parseProdKeys(prodKeysText);
            headerKey = prodKeys.get("header_key");
            if (headerKey == null || headerKey.length < 32) {
                throw new IllegalArgumentException("header_key missing or invalid in prod.keys.");
            }
        }

        ContentResolver resolver = ctx.getContentResolver();
        final Map<Uri, File> directInputFiles = new HashMap<>();
        for (Uri u : uris) {
            File df = FinalRomNativeOutput.resolveSourceFileOrDir(ctx, u);
            if (df != null && df.isFile() && df.canRead()) {
                directInputFiles.put(u, df);
            }
        }

        final Map<Uri, CachedReadHandle> metaCache = new HashMap<>();
        final List<Closeable> metaCloseables = new ArrayList<>();
        List<PlannedFile> planned = new ArrayList<>();
        ProgramNca updateNca = null;
        long bestUpdVer = -1L;
        String displayVersion = "";

        try {
            if (wantNca) {
                Map<String, PlannedFile> ncaPlanned = new LinkedHashMap<>();
                cb.onProgress(0.04, "Listando arquivos do NSP/XCI…");
                for (int i = 0; i < uris.size(); i++) {
                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                    Uri u = uris.get(i);
                    CachedReadHandle h = openReadHandle(resolver, directInputFiles, metaCache, metaCloseables, u);
                    boolean isXci = names.get(i).toLowerCase(Locale.ROOT).endsWith(".xci");
                    List<ContainerEntry> entries = isXci ? readXciEntries(h.ch) : readPfs0Entries(h.ch);
                    for (ContainerEntry e : entries) {
                        String clean = e.name.replace('\\', '/');
                        int slash = clean.lastIndexOf('/');
                        String leaf = slash >= 0 ? clean.substring(slash + 1) : clean;
                        if (leaf.isEmpty()) continue;
                        List<SegmentSpec> segs = new ArrayList<>();
                        if (e.size > 0) {
                            segs.add(new SegmentSpec(u, 0L, null, new byte[8], -1, e.offset, e.size));
                        }
                        ncaPlanned.put(leaf.toLowerCase(Locale.ROOT), new PlannedFile(leaf, e.size, segs));
                    }
                }
                planned.addAll(ncaPlanned.values());
            } else {
            Map<String, byte[]> ticketMap = new HashMap<>();
            final class NcaRef {
                final Uri uri;
                final String name;
                final long offset;
                final long size;
                NcaRef(Uri u, String n, long o, long s) { uri = u; name = n; offset = o; size = s; }
            }
            List<NcaRef> ncaRefs = new ArrayList<>();

            cb.onProgress(0.04, "Analisando pacotes Switch & tickets…");
            for (int i = 0; i < uris.size(); i++) {
                if (cancelled.get()) throw new RuntimeException("Cancelled");
                Uri u = uris.get(i);
                CachedReadHandle h = openReadHandle(resolver, directInputFiles, metaCache, metaCloseables, u);
                boolean isXci = names.get(i).toLowerCase(Locale.ROOT).endsWith(".xci");
                List<ContainerEntry> entries = isXci ? readXciEntries(h.ch) : readPfs0Entries(h.ch);
                for (ContainerEntry e : entries) {
                    String lower = e.name.toLowerCase(Locale.ROOT);
                    if (lower.endsWith(".tik") && e.size >= 0x2c0) {
                        byte[] tik = readFdOrChannelSlice(h.fd, h.ch, h.size, e.offset, 0x2c0);
                        String rightsHex = bytesToHex(tik, 0x2a0, 16);
                        ticketMap.put(rightsHex, Arrays.copyOfRange(tik, 0x180, 0x190));
                    } else if (lower.endsWith(".nca") && e.size >= 0xc00) {
                        ncaRefs.add(new NcaRef(u, e.name, e.offset, e.size));
                    }
                }
            }

            List<ProgramNca> programs = new ArrayList<>();
            List<ProgramNca> controls = new ArrayList<>();
            List<ProgramNca> metas = new ArrayList<>();
            Map<String, ProgramNca> ncaByLowerName = new HashMap<>();
            for (NcaRef ref : ncaRefs) {
                if (cancelled.get()) throw new RuntimeException("Cancelled");
                CachedReadHandle h = openReadHandle(resolver, directInputFiles, metaCache, metaCloseables, ref.uri);
                byte[] rawHdr = readFdOrChannelSlice(h.fd, h.ch, h.size, ref.offset, 0xc00);
                byte[] decHdr = decryptNcaHeader(rawHdr, headerKey);
                int contentType = decHdr[0x205] & 0xff;
                if (contentType != 0 && contentType != 1 && contentType != 2) continue;

                int kaekIdx = decHdr[0x207] & 0xff;
                int mKeyIdx = Math.max(0, Math.max(decHdr[0x206] & 0xff, decHdr[0x220] & 0xff) - 1);
                boolean hasRightsId = false;
                for (int r = 0x230; r < 0x240; r++) {
                    if (decHdr[r] != 0) { hasRightsId = true; break; }
                }

                ProgramNca p = new ProgramNca();
                p.uri = ref.uri;
                p.ncaStart = ref.offset;
                p.titleId = readU64LE(decHdr, 0x210);
                for (int s = 0; s < 4; s++) {
                    NcaSec sec = parseNcaSec(decHdr, s);
                    if (sec == null) continue;
                    if (sec.fsType == 1 && sec.hashType == 2 && p.exefs == null) p.exefs = sec;
                    else if (sec.fsType == 0 && sec.hashType == 3 && p.romfs == null) p.romfs = sec;
                }

                boolean needsCrypto = (p.exefs != null && p.exefs.encType != 1)
                    || (p.romfs != null && p.romfs.encType != 1);
                if (needsCrypto) {
                    if (hasRightsId) {
                        String rightsHex = bytesToHex(decHdr, 0x230, 16);
                        byte[] encTitleKey = ticketMap.get(rightsHex);
                        if (encTitleKey == null) {
                            if (contentType == 1 || contentType == 2) continue;
                            throw new IllegalArgumentException("Missing .tik ticket for rights ID " + rightsHex);
                        }
                        p.rawCtrKey = aesEcb(deriveTitleKek(prodKeys, mKeyIdx), encTitleKey, Cipher.DECRYPT_MODE);
                    } else {
                        byte[] kaek = deriveKeyAreaKey(prodKeys, kaekIdx, mKeyIdx);
                        p.rawCtrKey = aesEcb(kaek, Arrays.copyOfRange(decHdr, 0x320, 0x330), Cipher.DECRYPT_MODE);
                    }
                }
                ncaByLowerName.put(ref.name.toLowerCase(Locale.ROOT), p);
                if (contentType == 0) {
                    p.isUpdateBktr = p.romfs != null && (p.romfs.encType == 4 || p.romfs.indirectSize >= 0x4000);
                    programs.add(p);
                } else if (contentType == 1) {
                    metas.add(p);
                } else if (p.romfs != null) {
                    controls.add(p);
                }
            }

            if (programs.isEmpty()) throw new IllegalArgumentException("No Program NCA found inside selected NSP/XCI files.");

            ProgramNca cnmtBaseProg = null;
            ProgramNca cnmtBaseCtrl = null;
            ProgramNca cnmtUpdProg = null;
            ProgramNca cnmtUpdCtrl = null;

            for (ProgramNca m : metas) {
                if (m.exefs == null) continue;
                try {
                    NcaSec pfsSec = m.exefs;
                    byte[] pfsPrefix = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, m, pfsSec, pfsSec.pfs0Offset, 0x10, -1);
                    if (!"PFS0".equals(new String(pfsPrefix, 0, 4, StandardCharsets.US_ASCII))) continue;
                    int fCount = (int) readU32LE(pfsPrefix, 4);
                    int strSize = (int) readU32LE(pfsPrefix, 8);
                    int tblSize = fCount * 0x18 + strSize;
                    byte[] pfsTbl = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, m, pfsSec, pfsSec.pfs0Offset + 0x10, tblSize, -1);
                    byte[] strBytes = Arrays.copyOfRange(pfsTbl, fCount * 0x18, pfsTbl.length);
                    long dataBase = pfsSec.pfs0Offset + 0x10 + tblSize;
                    byte[] cnmtBytes = null;
                    for (int i = 0; i < fCount; i++) {
                        long fOff = readU64LE(pfsTbl, i * 0x18);
                        long fSz = readU64LE(pfsTbl, i * 0x18 + 8);
                        int nOff = (int) readU32LE(pfsTbl, i * 0x18 + 16);
                        String fn = readCString(strBytes, nOff);
                        if (fn.toLowerCase(Locale.ROOT).endsWith(".cnmt") && fSz >= 0x20) {
                            cnmtBytes = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, m, pfsSec, dataBase + fOff, (int) fSz, -1);
                            break;
                        }
                    }
                    if (cnmtBytes == null || cnmtBytes.length < 0x20) continue;
                    long tid = readU64LE(cnmtBytes, 0x00);
                    long ver = readU32LE(cnmtBytes, 0x08);
                    int rawType = cnmtBytes[0x0c] & 0xff;
                    int extSize = readU16LE(cnmtBytes, 0x0e);
                    int cnt = readU16LE(cnmtBytes, 0x10);
                    String kind = classifyCnmtKind(rawType, tid);
                    if (!"base".equals(kind) && !"update".equals(kind)) continue;

                    ProgramNca foundProg = null;
                    ProgramNca foundCtrl = null;
                    int tableOff = 0x20 + extSize;
                    for (int c = 0; c < cnt; c++) {
                        int recOff = tableOff + c * 0x38;
                        if (recOff + 0x38 > cnmtBytes.length) break;
                        String cid = bytesToHex(cnmtBytes, recOff + 0x20, 16);
                        int recType = cnmtBytes[recOff + 0x36] & 0xff;
                        ProgramNca hit = ncaByLowerName.get(cid + ".nca");
                        if (hit == null) continue;
                        if (recType == 1 && foundProg == null) foundProg = hit;
                        else if (recType == 3 && foundCtrl == null) foundCtrl = hit;
                    }
                    if ("base".equals(kind) && foundProg != null && cnmtBaseProg == null) {
                        cnmtBaseProg = foundProg;
                        cnmtBaseCtrl = foundCtrl;
                    } else if ("update".equals(kind) && foundProg != null && ver >= bestUpdVer) {
                        bestUpdVer = ver;
                        cnmtUpdProg = foundProg;
                        cnmtUpdCtrl = foundCtrl;
                    }
                } catch (Exception ignored) {
                }
            }

            ProgramNca baseNca = cnmtBaseProg;
            updateNca = cnmtUpdProg;
            for (ProgramNca p : programs) {
                boolean looksPatch = p.isUpdateBktr || ((p.titleId & 0xfffL) == 0x800L);
                if (!looksPatch && baseNca == null) baseNca = p;
                else if (looksPatch) {
                    boolean matchesBase = baseNca == null || (p.titleId & ~0xfffL) == (baseNca.titleId & ~0xfffL);
                    if (updateNca == null || (cnmtUpdProg == null && matchesBase && (p.isUpdateBktr || !updateNca.isUpdateBktr))) {
                        updateNca = p;
                    }
                }
            }
            if (baseNca == updateNca) baseNca = null;
            if (baseNca == null && updateNca != null) {
                for (ProgramNca p : programs) {
                    if (p != updateNca) { baseNca = p; break; }
                }
            }
            if (updateNca != null && updateNca.isUpdateBktr && baseNca == null) {
                throw new IllegalArgumentException("Only an Update NCA was detected. Include the Base game NSP/XCI too.");
            }

            // 1. ExeFS entries
            ProgramNca exeNca = (updateNca != null && updateNca.exefs != null) ? updateNca : baseNca;
            if (wantExefs && exeNca != null && exeNca.exefs != null) {
                cb.onProgress(0.08, "Lendo ExeFS…");
                NcaSec sec = exeNca.exefs;
                byte[] pfsPrefix = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, exeNca, sec, sec.pfs0Offset, 0x10, -1);
                if ("PFS0".equals(new String(pfsPrefix, 0, 4, StandardCharsets.US_ASCII))) {
                    int fCount = (int) readU32LE(pfsPrefix, 4);
                    int strSize = (int) readU32LE(pfsPrefix, 8);
                    int metaSize = fCount * 0x18 + strSize;
                    byte[] meta = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, exeNca, sec, sec.pfs0Offset + 0x10, metaSize, -1);
                    byte[] strBytes = Arrays.copyOfRange(meta, fCount * 0x18, meta.length);
                    long dataBase = sec.pfs0Offset + 0x10 + metaSize;
                    for (int i = 0; i < fCount; i++) {
                        long off = readU64LE(meta, i * 0x18);
                        long sz = readU64LE(meta, i * 0x18 + 8);
                        int nOff = (int) readU32LE(meta, i * 0x18 + 16);
                        String fn = readCString(strBytes, nOff);
                        List<SegmentSpec> segs = new ArrayList<>();
                        if (sz > 0) {
                            segs.add(new SegmentSpec(
                                exeNca.uri, exeNca.ncaStart, sec.encType == 1 ? null : exeNca.rawCtrKey,
                                sec.upperNonce8, -1, sec.startOffset + dataBase + off, sz
                            ));
                        }
                        planned.add(new PlannedFile("exefs/" + fn, sz, segs));
                    }
                }
            }

            // 2. RomFS entries (with BKTR or full replacement update applied; falls back to base if update is ExeFS-only)
            ProgramNca activeRomfsUpd = (updateNca != null && updateNca.romfs != null) ? updateNca : null;
            ProgramNca romfsNca = activeRomfsUpd != null ? activeRomfsUpd : baseNca;
            if (wantRomfs && romfsNca != null && romfsNca.romfs != null) {
                cb.onProgress(0.12, activeRomfsUpd != null ? "Aplicando Update & indexando RomFS…" : "Indexando RomFS…");
                long[] indStarts = new long[0];
                List<List<IndirectEntry>> indBuckets = new ArrayList<>();
                long[] ctrStarts = new long[0];
                List<List<CtrExEntry>> ctrBuckets = new ArrayList<>();

                if (activeRomfsUpd != null && activeRomfsUpd.isUpdateBktr && activeRomfsUpd.romfs != null) {
                    NcaSec uSec = activeRomfsUpd.romfs;
                    if (uSec.indirectSize >= 0x4000) {
                        byte[] tbl = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, activeRomfsUpd, uSec, uSec.indirectOffset, (int) uSec.indirectSize, -1);
                        int bCnt = (int) readU32LE(tbl, 4);
                        indStarts = new long[bCnt];
                        for (int b = 0; b < bCnt; b++) indStarts[b] = readU64LE(tbl, 0x10 + b * 8);
                        for (int b = 0; b < bCnt; b++) {
                            int base = 0x4000 + b * 0x4000;
                            int cnt = base + 16 <= tbl.length ? (int) readU32LE(tbl, base + 4) : 0;
                            List<IndirectEntry> list = new ArrayList<>(cnt);
                            for (int e = 0; e < cnt; e++) {
                                int eOff = base + 16 + e * 20;
                                if (eOff + 20 > tbl.length) break;
                                IndirectEntry ie = new IndirectEntry();
                                ie.virtualOffset = readU64LE(tbl, eOff);
                                ie.physicalOffset = readU64LE(tbl, eOff + 8);
                                ie.isPatch = readU32LE(tbl, eOff + 16) != 0;
                                list.add(ie);
                            }
                            indBuckets.add(list);
                        }
                    }
                    if (uSec.aesCtrExSize >= 0x4000) {
                        byte[] tbl = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, activeRomfsUpd, uSec, uSec.aesCtrExOffset, (int) uSec.aesCtrExSize, -1);
                        int bCnt = (int) readU32LE(tbl, 4);
                        ctrStarts = new long[bCnt];
                        for (int b = 0; b < bCnt; b++) ctrStarts[b] = readU64LE(tbl, 0x10 + b * 8);
                        for (int b = 0; b < bCnt; b++) {
                            int base = 0x4000 + b * 0x4000;
                            int cnt = base + 16 <= tbl.length ? (int) readU32LE(tbl, base + 4) : 0;
                            List<CtrExEntry> list = new ArrayList<>(cnt);
                            for (int e = 0; e < cnt; e++) {
                                int eOff = base + 16 + e * 16;
                                if (eOff + 16 > tbl.length) break;
                                CtrExEntry ce = new CtrExEntry();
                                ce.offset = readU64LE(tbl, eOff);
                                ce.generation = (int) readU32LE(tbl, eOff + 12);
                                list.add(ce);
                            }
                            ctrBuckets.add(list);
                        }
                    }
                }

                byte[] hdr = readRomfsVirtualRange(resolver, directInputFiles, metaCache, metaCloseables, 0, 0x50, baseNca, activeRomfsUpd, indStarts, indBuckets, ctrStarts, ctrBuckets);
                long dirMetaOff = readU64LE(hdr, 0x18);
                long dirMetaSize = readU64LE(hdr, 0x20);
                long fileMetaOff = readU64LE(hdr, 0x38);
                long fileMetaSize = readU64LE(hdr, 0x40);
                long dataOffset = readU64LE(hdr, 0x48);

                byte[] dirTable = readRomfsVirtualRange(resolver, directInputFiles, metaCache, metaCloseables, dirMetaOff, (int) dirMetaSize, baseNca, activeRomfsUpd, indStarts, indBuckets, ctrStarts, ctrBuckets);
                byte[] fileTable = readRomfsVirtualRange(resolver, directInputFiles, metaCache, metaCloseables, fileMetaOff, (int) fileMetaSize, baseNca, activeRomfsUpd, indStarts, indBuckets, ctrStarts, ctrBuckets);

                List<String> rfPaths = new ArrayList<>();
                List<Long> rfOffs = new ArrayList<>();
                List<Long> rfSizes = new ArrayList<>();
                walkRomfsDirTyped(dirTable, fileTable, 0, "", dataOffset, rfPaths, rfOffs, rfSizes);

                Integer[] order = new Integer[rfPaths.size()];
                for (int i = 0; i < order.length; i++) order[i] = i;
                Arrays.sort(order, (a, b) -> Long.compare(rfOffs.get(a), rfOffs.get(b)));

                for (int idx : order) {
                    long sz = rfSizes.get(idx);
                    planned.add(new PlannedFile(
                        "romfs/" + rfPaths.get(idx),
                        sz,
                        resolveRomfsSegments(rfOffs.get(idx), sz, baseNca, activeRomfsUpd, indStarts, indBuckets, ctrStarts, ctrBuckets)
                    ));
                }
            }

            // 3. Control NCA entries (control.nacp + icon_*.dat) & DisplayVersion check
            ProgramNca selectedCtrl = cnmtUpdCtrl != null ? cnmtUpdCtrl : cnmtBaseCtrl;
            if (selectedCtrl == null && !controls.isEmpty()) {
                selectedCtrl = controls.get(0);
                if (updateNca != null) {
                    for (ProgramNca c : controls) {
                        if (c.uri.equals(updateNca.uri)) {
                            selectedCtrl = c;
                        }
                    }
                    if (selectedCtrl == controls.get(0) && controls.size() > 1) {
                        selectedCtrl = controls.get(controls.size() - 1);
                    }
                }
            }
            if (selectedCtrl != null && selectedCtrl.romfs != null) {
                ProgramNca ctrlNca = selectedCtrl;
                try {
                    NcaSec cSec = ctrlNca.romfs;
                    byte[] cHdr = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, ctrlNca, cSec, cSec.ivfcRelOffset, 0x50, -1);
                    long cDirOff = readU64LE(cHdr, 0x18);
                    long cDirSz = readU64LE(cHdr, 0x20);
                    long cFileOff = readU64LE(cHdr, 0x38);
                    long cFileSz = readU64LE(cHdr, 0x40);
                    long cDataOff = readU64LE(cHdr, 0x48);
                    byte[] cDirTbl = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, ctrlNca, cSec, cSec.ivfcRelOffset + cDirOff, (int) cDirSz, -1);
                    byte[] cFileTbl = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, ctrlNca, cSec, cSec.ivfcRelOffset + cFileOff, (int) cFileSz, -1);

                    List<String> cPaths = new ArrayList<>();
                    List<Long> cOffs = new ArrayList<>();
                    List<Long> cSizes = new ArrayList<>();
                    walkRomfsDirTyped(cDirTbl, cFileTbl, 0, "", cDataOff, cPaths, cOffs, cSizes);

                    for (int idx = 0; idx < cPaths.size(); idx++) {
                        long sz = cSizes.get(idx);
                        if ("control.nacp".equalsIgnoreCase(cPaths.get(idx)) && sz >= 0x3070) {
                            byte[] verBytes = readSecSlice(resolver, directInputFiles, metaCache, metaCloseables, ctrlNca, cSec, cSec.ivfcRelOffset + cOffs.get(idx) + 0x3060, 16, -1);
                            int z = 0;
                            while (z < verBytes.length && verBytes[z] != 0) z++;
                            if (z > 0) {
                                displayVersion = new String(verBytes, 0, z, StandardCharsets.UTF_8).trim();
                            }
                        }
                        if (wantExefs && wantRomfs) {
                            List<SegmentSpec> segs = new ArrayList<>();
                            if (sz > 0) {
                                segs.add(new SegmentSpec(
                                    ctrlNca.uri,
                                    ctrlNca.ncaStart,
                                    cSec.encType == 1 ? null : ctrlNca.rawCtrKey,
                                    cSec.upperNonce8,
                                    -1,
                                    cSec.startOffset + cSec.ivfcRelOffset + cOffs.get(idx),
                                    sz
                                ));
                            }
                            planned.add(new PlannedFile("control/" + cPaths.get(idx), sz, segs));
                        }
                    }
                } catch (Exception ignored) {
                }
            }
            }
        } finally {
            for (Closeable mc : metaCloseables) {
                try { mc.close(); } catch (Exception ignored) {}
            }
            metaCache.clear();
        }

        if (planned.isEmpty()) {
            throw new IllegalArgumentException(
                wantNca
                    ? "Nenhum arquivo encontrado dentro dos pacotes selecionados."
                    : !wantExefs
                    ? "Nenhuma partição RomFS encontrada nos arquivos selecionados."
                    : !wantRomfs
                        ? "Nenhuma partição ExeFS encontrada nos arquivos selecionados."
                        : "Nenhum arquivo ExeFS ou RomFS encontrado."
            );
        }

        long totalOutBytes = 0;
        for (PlannedFile pf : planned) totalOutBytes += pf.size;
        final int totalFiles = planned.size();
        final long denom = Math.max(1L, totalOutBytes);
        final long totalWork = Math.max(1L, totalOutBytes + (long) totalFiles * FILE_WORK_EQUIV_BYTES);

        // 4. Extract directly into <sourceDir>/<folderStem>/ using physical-order 4 MiB slabs, parallel large chunks, & FUSE-tuned pool
        File outDir = FinalRomNativeOutput.openWritableDirectory(ctx, uris.get(0), folderStem);
        if (outDir != null) {
            cb.onProgress(0.14, "Preparando pastas…");
            List<String> relPaths = new ArrayList<>(totalFiles);
            for (PlannedFile pf : planned) relPaths.add(pf.relPath);
            List<File> resolvedOutFiles = FinalRomNativeOutput.resolveSafeChildFilesFast(outDir, relPaths);

            // 6 workers pipeline FUSE open/close metadata IPCs & hardware AES-CTR without disk thrash
            int threads = Math.min(6, Math.max(4, Runtime.getRuntime().availableProcessors()));
            ExecutorService pool = Executors.newFixedThreadPool(threads);
            AtomicLong doneWork = new AtomicLong(0);
            AtomicLong lastUiMs = new AtomicLong(0);
            AtomicInteger doneCount = new AtomicInteger(0);

            final class ChannelHandle {
                final FileDescriptor fd;
                final FileChannel ch;
                final long size;
                ChannelHandle(FileDescriptor fd, FileChannel ch, long size) {
                    this.fd = fd;
                    this.ch = ch;
                    this.size = size;
                }
            }
            final class SlabSlice {
                final File outFile;
                final int offsetInSlab;
                final int length;
                SlabSlice(File f, int off, int len) { outFile = f; offsetInSlab = off; length = len; }
            }
            final class WorkTask {
                final long estWork;
                final Runnable body;
                WorkTask(long estWork, Runnable body) { this.estWork = estWork; this.body = body; }
            }
            final class SharedOutTarget implements Closeable {
                final FileDescriptor fd;
                final AtomicInteger remainingChunks;
                final AtomicBoolean closed = new AtomicBoolean(false);
                SharedOutTarget(FileDescriptor fd, int chunkCount) {
                    this.fd = fd;
                    this.remainingChunks = new AtomicInteger(chunkCount);
                }
                @Override
                public void close() {
                    if (closed.compareAndSet(false, true)) {
                        try { Os.close(fd); } catch (Exception ignored) {}
                    }
                }
            }

            final ThreadLocal<Map<Uri, ChannelHandle>> tlChannels = new ThreadLocal<Map<Uri, ChannelHandle>>() {
                @Override
                protected Map<Uri, ChannelHandle> initialValue() {
                    return new HashMap<>();
                }
            };
            final List<Closeable> allOpenedResources = Collections.synchronizedList(new ArrayList<>());

            try {
                List<Integer> zeroIndices = new ArrayList<>();
                List<Integer> smallSingleIndices = new ArrayList<>();
                List<Integer> largeOrMultiIndices = new ArrayList<>();

                for (int i = 0; i < totalFiles; i++) {
                    PlannedFile pf = planned.get(i);
                    if (pf.size == 0 || pf.segments.isEmpty()) {
                        zeroIndices.add(i);
                    } else if (pf.segments.size() == 1 && pf.size <= SLAB_SMALL_FILE_MAX) {
                        smallSingleIndices.add(i);
                    } else {
                        largeOrMultiIndices.add(i);
                    }
                }

                Map<Uri, Integer> uriOrder = new HashMap<>(uris.size() * 2 + 1);
                for (int i = 0; i < uris.size(); i++) {
                    uriOrder.put(uris.get(i), i);
                }

                // Sort small single-segment files strictly by physical file/NCA/generation/offset so BKTR updates
                // never fragment 4 MiB slabs and UFS reads remain monotonically sequential.
                Collections.sort(smallSingleIndices, (ia, ib) -> {
                    SegmentSpec sa = planned.get(ia).segments.get(0);
                    SegmentSpec sb = planned.get(ib).segments.get(0);
                    Integer oa = uriOrder.get(sa.uri);
                    Integer ob = uriOrder.get(sb.uri);
                    int uriCmp = Integer.compare(oa != null ? oa : 0, ob != null ? ob : 0);
                    if (uriCmp != 0) return uriCmp;
                    int ncaCmp = Long.compare(sa.ncaStart, sb.ncaStart);
                    if (ncaCmp != 0) return ncaCmp;
                    int genCmp = Integer.compare(sa.generation, sb.generation);
                    if (genCmp != 0) return genCmp;
                    return Long.compare(sa.relInNca, sb.relInNca);
                });

                List<WorkTask> largeTasks = new ArrayList<>(largeOrMultiIndices.size() + 8);
                for (int i : largeOrMultiIndices) {
                    final PlannedFile fpf = planned.get(i);
                    final File fOutFile = resolvedOutFiles.get(i);
                    if (fpf.segments.size() == 1 && fpf.size >= PARALLEL_LARGE_MIN_BYTES) {
                        final SegmentSpec seg = fpf.segments.get(0);
                        final int chunkCount = (int) ((seg.length + PARALLEL_CHUNK_BYTES - 1L) / PARALLEL_CHUNK_BYTES);
                        FileDescriptor sharedFd = Os.open(
                            fOutFile.getPath(),
                            OsConstants.O_WRONLY | OsConstants.O_CREAT | OsConstants.O_TRUNC,
                            0666
                        );
                        try { Os.ftruncate(sharedFd, fpf.size); } catch (Throwable ignored) {}
                        final SharedOutTarget target = new SharedOutTarget(sharedFd, chunkCount);
                        allOpenedResources.add(target);

                        for (int cIdx = 0; cIdx < chunkCount; cIdx++) {
                            final long chunkOff = cIdx * PARALLEL_CHUNK_BYTES;
                            final long chunkLen = Math.min(PARALLEL_CHUNK_BYTES, seg.length - chunkOff);
                            largeTasks.add(new WorkTask(chunkLen, () -> {
                                if (cancelled.get()) throw new RuntimeException("Cancelled");
                                Map<Uri, ChannelHandle> chMap = tlChannels.get();
                                byte[] encBuf = TL_ENC_BUF.get();
                                byte[] decBuf = TL_DEC_BUF.get();
                                try {
                                    ChannelHandle inHandle = chMap.get(seg.uri);
                                    if (inHandle == null) {
                                        File df = directInputFiles.get(seg.uri);
                                        FileDescriptor fd;
                                        FileChannel ch;
                                        if (df != null) {
                                            FileInputStream fis = new FileInputStream(df);
                                            allOpenedResources.add(fis);
                                            fd = fis.getFD();
                                            ch = fis.getChannel();
                                        } else {
                                            ParcelFileDescriptor pfd = resolver.openFileDescriptor(seg.uri, "r");
                                            if (pfd == null) throw new IOException("Null PFD for " + seg.uri);
                                            allOpenedResources.add(pfd);
                                            FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                                            allOpenedResources.add(fis);
                                            fd = pfd.getFileDescriptor();
                                            ch = fis.getChannel();
                                        }
                                        inHandle = new ChannelHandle(fd, ch, ch.size());
                                        chMap.put(seg.uri, inHandle);
                                    }

                                    long innerPos = 0;
                                    while (innerPos < chunkLen) {
                                        if (cancelled.get()) throw new RuntimeException("Cancelled");
                                        int take = (int) Math.min(SLAB_BUF_BYTES, chunkLen - innerPos);
                                        int padFront = decryptNcaCtrIntoBuffer(
                                            inHandle.fd, inHandle.ch, inHandle.size, seg.ncaStart, seg.keySpec, seg.upperNonce8,
                                            seg.relInNca + chunkOff + innerPos, take, seg.generation, encBuf, decBuf
                                        );
                                        pwriteAllOs(target.fd, decBuf, padFront, take, chunkOff + innerPos);
                                        innerPos += take;
                                        long w = doneWork.addAndGet(take);
                                        long now = System.currentTimeMillis();
                                        long prevMs = lastUiMs.get();
                                        if (now - prevMs >= 75 && lastUiMs.compareAndSet(prevMs, now)) {
                                            double frac = 0.15 + 0.84 * Math.min(1.0, (double) w / totalWork);
                                            cb.onProgress(frac, "Extraindo: " + Math.round(100.0 * w / totalWork) + "% · " + doneCount.get() + " / " + totalFiles);
                                        }
                                    }
                                    if (target.remainingChunks.decrementAndGet() == 0) {
                                        target.close();
                                        int c = doneCount.incrementAndGet();
                                        long w = doneWork.addAndGet(FILE_WORK_EQUIV_BYTES);
                                        long now = System.currentTimeMillis();
                                        long prevMs = lastUiMs.get();
                                        if (now - prevMs >= 75 && lastUiMs.compareAndSet(prevMs, now)) {
                                            double frac = 0.15 + 0.84 * Math.min(1.0, (double) w / totalWork);
                                            cb.onProgress(frac, "Extraindo: " + Math.round(100.0 * w / totalWork) + "% · " + c + " / " + totalFiles);
                                        }
                                    }
                                } catch (RuntimeException re) {
                                    throw re;
                                } catch (Exception e) {
                                    throw new RuntimeException(e);
                                }
                            }));
                        }
                        continue;
                    }

                    final long fileEstWork = fpf.size + FILE_WORK_EQUIV_BYTES;
                    largeTasks.add(new WorkTask(fileEstWork, () -> {
                        if (cancelled.get()) throw new RuntimeException("Cancelled");
                        Map<Uri, ChannelHandle> chMap = tlChannels.get();
                        byte[] encBuf = TL_ENC_BUF.get();
                        byte[] decBuf = TL_DEC_BUF.get();
                        final boolean useWriteBuf = fpf.segments.size() > 1;
                        byte[] writeBuf = useWriteBuf ? TL_WRITE_BUF.get() : null;
                        int writePos = 0;
                        long pendingReportBytes = 0;
                        try {
                            FileDescriptor outFd = Os.open(
                                fOutFile.getPath(),
                                OsConstants.O_WRONLY | OsConstants.O_CREAT | OsConstants.O_TRUNC,
                                0666
                            );
                            try {
                                try { Os.ftruncate(outFd, fpf.size); } catch (Throwable ignored) {}
                                for (SegmentSpec seg : fpf.segments) {
                                    ChannelHandle inHandle = chMap.get(seg.uri);
                                    if (inHandle == null) {
                                        File df = directInputFiles.get(seg.uri);
                                        FileDescriptor fd;
                                        FileChannel ch;
                                        if (df != null) {
                                            FileInputStream fis = new FileInputStream(df);
                                            allOpenedResources.add(fis);
                                            fd = fis.getFD();
                                            ch = fis.getChannel();
                                        } else {
                                            ParcelFileDescriptor pfd = resolver.openFileDescriptor(seg.uri, "r");
                                            if (pfd == null) throw new IOException("Null PFD for " + seg.uri);
                                            allOpenedResources.add(pfd);
                                            FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                                            allOpenedResources.add(fis);
                                            fd = pfd.getFileDescriptor();
                                            ch = fis.getChannel();
                                        }
                                        inHandle = new ChannelHandle(fd, ch, ch.size());
                                        chMap.put(seg.uri, inHandle);
                                    }
                                    long pos = 0;
                                    while (pos < seg.length) {
                                        if (cancelled.get()) throw new RuntimeException("Cancelled");
                                        int take = (int) Math.min(SLAB_BUF_BYTES, seg.length - pos);
                                        int padFront = decryptNcaCtrIntoBuffer(
                                            inHandle.fd, inHandle.ch, inHandle.size, seg.ncaStart, seg.keySpec, seg.upperNonce8,
                                            seg.relInNca + pos, take, seg.generation, encBuf, decBuf
                                        );
                                        if (writeBuf != null && take < SLAB_BUF_BYTES) {
                                            if (writePos + take > writeBuf.length) {
                                                writeAllOs(outFd, writeBuf, 0, writePos);
                                                writePos = 0;
                                            }
                                            System.arraycopy(decBuf, padFront, writeBuf, writePos, take);
                                            writePos += take;
                                        } else {
                                            if (writePos > 0) {
                                                writeAllOs(outFd, writeBuf, 0, writePos);
                                                writePos = 0;
                                            }
                                            writeAllOs(outFd, decBuf, padFront, take);
                                        }
                                        pos += take;
                                        pendingReportBytes += take;
                                        if (pendingReportBytes >= SLAB_BUF_BYTES || pos >= seg.length) {
                                            long add = pendingReportBytes;
                                            pendingReportBytes = 0;
                                            long w = doneWork.addAndGet(add);
                                            long now = System.currentTimeMillis();
                                            long prevMs = lastUiMs.get();
                                            if (now - prevMs >= 75 && lastUiMs.compareAndSet(prevMs, now)) {
                                                double frac = 0.15 + 0.84 * Math.min(1.0, (double) w / totalWork);
                                                cb.onProgress(frac, "Extraindo: " + Math.round(100.0 * w / totalWork) + "% · " + doneCount.get() + " / " + totalFiles);
                                            }
                                        }
                                    }
                                }
                                if (writePos > 0) {
                                    writeAllOs(outFd, writeBuf, 0, writePos);
                                }
                            } finally {
                                try { Os.close(outFd); } catch (Exception ignored) {}
                            }
                            if (pendingReportBytes > 0) {
                                doneWork.addAndGet(pendingReportBytes);
                            }
                            int c = doneCount.incrementAndGet();
                            long w = doneWork.addAndGet(FILE_WORK_EQUIV_BYTES);
                            long now = System.currentTimeMillis();
                            long prevMs = lastUiMs.get();
                            if (now - prevMs >= 75 && lastUiMs.compareAndSet(prevMs, now)) {
                                double frac = 0.15 + 0.84 * Math.min(1.0, (double) w / totalWork);
                                cb.onProgress(frac, "Extraindo: " + Math.round(100.0 * w / totalWork) + "% · " + c + " / " + totalFiles);
                            }
                        } catch (RuntimeException re) {
                            throw re;
                        } catch (Exception e) {
                            throw new RuntimeException(e);
                        }
                    }));
                }
                // Largest files/chunks start first across threads so all 6 threads finish together
                Collections.sort(largeTasks, (a, b) -> Long.compare(b.estWork, a.estWork));

                List<WorkTask> slabTasks = new ArrayList<>();
                int sIdx = 0;
                int sCount = smallSingleIndices.size();
                while (sIdx < sCount) {
                    int fi = smallSingleIndices.get(sIdx);
                    SegmentSpec headSeg = planned.get(fi).segments.get(0);
                    long slabStart = headSeg.relInNca;
                    long slabEnd = headSeg.relInNca + headSeg.length;
                    List<SlabSlice> slices = new ArrayList<>();
                    slices.add(new SlabSlice(resolvedOutFiles.get(fi), 0, (int) headSeg.length));
                    long batchPayload = headSeg.length;
                    sIdx++;

                    while (sIdx < sCount) {
                        int nfi = smallSingleIndices.get(sIdx);
                        SegmentSpec ns = planned.get(nfi).segments.get(0);
                        if (!ns.uri.equals(headSeg.uri)
                            || ns.ncaStart != headSeg.ncaStart
                            || ns.generation != headSeg.generation
                            || !Arrays.equals(ns.rawKey16, headSeg.rawKey16)
                            || !Arrays.equals(ns.upperNonce8, headSeg.upperNonce8)) {
                            break;
                        }
                        if (ns.relInNca < slabEnd || (ns.relInNca - slabEnd) > SLAB_MAX_GAP) break;
                        long candidateEnd = ns.relInNca + ns.length;
                        if (candidateEnd - slabStart > SLAB_BUF_BYTES) break;

                        slices.add(new SlabSlice(resolvedOutFiles.get(nfi), (int) (ns.relInNca - slabStart), (int) ns.length));
                        slabEnd = candidateEnd;
                        batchPayload += ns.length;
                        sIdx++;
                    }

                    final long finalSlabStart = slabStart;
                    final int finalSlabLen = (int) (slabEnd - slabStart);
                    final long slabEstWork = batchPayload + (long) slices.size() * FILE_WORK_EQUIV_BYTES;
                    slabTasks.add(new WorkTask(slabEstWork, () -> {
                        if (cancelled.get()) throw new RuntimeException("Cancelled");
                        Map<Uri, ChannelHandle> chMap = tlChannels.get();
                        try {
                            ChannelHandle inHandle = chMap.get(headSeg.uri);
                            if (inHandle == null) {
                                File df = directInputFiles.get(headSeg.uri);
                                FileDescriptor fd;
                                FileChannel ch;
                                if (df != null) {
                                    FileInputStream fis = new FileInputStream(df);
                                    allOpenedResources.add(fis);
                                    fd = fis.getFD();
                                    ch = fis.getChannel();
                                } else {
                                    ParcelFileDescriptor pfd = resolver.openFileDescriptor(headSeg.uri, "r");
                                    if (pfd == null) throw new IOException("Null PFD for " + headSeg.uri);
                                    allOpenedResources.add(pfd);
                                    FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                                    allOpenedResources.add(fis);
                                    fd = pfd.getFileDescriptor();
                                    ch = fis.getChannel();
                                }
                                inHandle = new ChannelHandle(fd, ch, ch.size());
                                chMap.put(headSeg.uri, inHandle);
                            }

                            byte[] encBuf = TL_ENC_BUF.get();
                            byte[] decBuf = TL_DEC_BUF.get();
                            int padFront = decryptNcaCtrIntoBuffer(
                                inHandle.fd, inHandle.ch, inHandle.size, headSeg.ncaStart, headSeg.keySpec, headSeg.upperNonce8,
                                finalSlabStart, finalSlabLen, headSeg.generation, encBuf, decBuf
                            );

                            int batchCnt = 0;
                            long batchWork = 0;
                            for (int s = 0; s < slices.size(); s++) {
                                if (cancelled.get()) throw new RuntimeException("Cancelled");
                                SlabSlice sl = slices.get(s);
                                writeDirectFileFast(sl.outFile.getPath(), decBuf, padFront + sl.offsetInSlab, sl.length);
                                batchCnt++;
                                batchWork += sl.length + FILE_WORK_EQUIV_BYTES;
                                if ((s & 15) == 15 || s == slices.size() - 1) {
                                    int c = doneCount.addAndGet(batchCnt);
                                    long w = doneWork.addAndGet(batchWork);
                                    batchCnt = 0;
                                    batchWork = 0;
                                    long now = System.currentTimeMillis();
                                    long prevMs = lastUiMs.get();
                                    if (now - prevMs >= 75 && lastUiMs.compareAndSet(prevMs, now)) {
                                        double frac = 0.15 + 0.84 * Math.min(1.0, (double) w / totalWork);
                                        cb.onProgress(frac, "Extraindo: " + Math.round(100.0 * w / totalWork) + "% · " + c + " / " + totalFiles);
                                    }
                                }
                            }
                        } catch (RuntimeException re) {
                            throw re;
                        } catch (Exception e) {
                            throw new RuntimeException(e);
                        }
                    }));
                }

                List<WorkTask> orderedTasks = new ArrayList<>(largeTasks.size() + slabTasks.size() + 8);
                orderedTasks.addAll(largeTasks);
                orderedTasks.addAll(slabTasks);

                if (!zeroIndices.isEmpty()) {
                    final int batch = 32;
                    for (int z = 0; z < zeroIndices.size(); z += batch) {
                        final int zEnd = Math.min(zeroIndices.size(), z + batch);
                        final List<File> sub = new ArrayList<>(zEnd - z);
                        for (int k = z; k < zEnd; k++) {
                            sub.add(resolvedOutFiles.get(zeroIndices.get(k)));
                        }
                        final long zWork = (long) sub.size() * FILE_WORK_EQUIV_BYTES;
                        orderedTasks.add(new WorkTask(zWork, () -> {
                            try {
                                for (File zf : sub) {
                                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                                    writeDirectFileFast(zf.getPath(), null, 0, 0);
                                }
                                int c = doneCount.addAndGet(sub.size());
                                long w = doneWork.addAndGet(zWork);
                                long now = System.currentTimeMillis();
                                long prevMs = lastUiMs.get();
                                if (now - prevMs >= 75 && lastUiMs.compareAndSet(prevMs, now)) {
                                    double frac = 0.15 + 0.84 * Math.min(1.0, (double) w / totalWork);
                                    cb.onProgress(frac, "Extraindo: " + Math.round(100.0 * w / totalWork) + "% · " + c + " / " + totalFiles);
                                }
                            } catch (RuntimeException re) {
                                throw re;
                            } catch (Exception e) {
                                throw new RuntimeException(e);
                            }
                        }));
                    }
                }

                cb.onProgress(0.15, "Extraindo: 0% · 0 / " + totalFiles);

                final AtomicInteger nextTaskIdx = new AtomicInteger(0);
                final int totalTaskCount = orderedTasks.size();
                List<Future<?>> workerFutures = new ArrayList<>(threads);
                for (int t = 0; t < threads; t++) {
                    workerFutures.add(pool.submit(() -> {
                        while (true) {
                            if (cancelled.get()) throw new RuntimeException("Cancelled");
                            int wi = nextTaskIdx.getAndIncrement();
                            if (wi >= totalTaskCount) break;
                            orderedTasks.get(wi).body.run();
                        }
                    }));
                }

                for (Future<?> f : workerFutures) f.get();
            } finally {
                pool.shutdownNow();
                for (Closeable resClose : allOpenedResources) {
                    try { resClose.close(); } catch (Exception ignored) {}
                }
            }

            FinalRomNativeOutput.scanFileOrDirectory(ctx, outDir);
            cb.onProgress(1.0, "Concluído!");
            JSONObject res = new JSONObject()
                .put("savedPath", FinalRomNativeOutput.formatReadablePath(outDir) + "/")
                .put("outputName", outDir.getName())
                .put("entryCount", totalFiles)
                .put("appliedUpdate", updateNca != null);
            if (updateNca != null && bestUpdVer > 0) {
                res.put("updateVersion", bestUpdVer);
            }
            if (!displayVersion.isEmpty()) {
                res.put("displayVersion", displayVersion);
            }
            return res.toString();
        }

        // Single-pass ZIP fallback if direct folder write isn't permitted
        try (FinalRomNativeOutput zipOut = FinalRomNativeOutput.open(ctx, folderStem + "_folder.zip", "application/zip", uris.get(0))) {
            BufferedOutputStream bos = new BufferedOutputStream(Channels.newOutputStream(zipOut.getChannel()), 1024 * 1024);
            ZipOutputStream zos = new ZipOutputStream(bos);
            zos.setMethod(ZipEntry.DEFLATED);
            zos.setLevel(Deflater.NO_COMPRESSION);
            byte[] encBuf = TL_ENC_BUF.get();
            byte[] decBuf = TL_DEC_BUF.get();
            long doneBytes = 0;
            Map<Uri, FileDescriptor> zipInFds = new HashMap<>();
            Map<Uri, FileChannel> zipInChannels = new HashMap<>();
            Map<Uri, Long> zipInSizes = new HashMap<>();
            List<Closeable> zipInCloseables = new ArrayList<>();

            try {
                for (int i = 0; i < totalFiles; i++) {
                    PlannedFile pf = planned.get(i);
                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                    ZipEntry ze = new ZipEntry(folderStem + "/" + pf.relPath);
                    ze.setMethod(ZipEntry.DEFLATED);
                    zos.putNextEntry(ze);
                    for (SegmentSpec seg : pf.segments) {
                        FileChannel inCh = zipInChannels.get(seg.uri);
                        FileDescriptor inFd = zipInFds.get(seg.uri);
                        Long inSz = zipInSizes.get(seg.uri);
                        if (inCh == null) {
                            ParcelFileDescriptor pfd = resolver.openFileDescriptor(seg.uri, "r");
                            if (pfd == null) throw new IOException("Null PFD for " + seg.uri);
                            zipInCloseables.add(pfd);
                            FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                            zipInCloseables.add(fis);
                            inFd = pfd.getFileDescriptor();
                            inCh = fis.getChannel();
                            inSz = inCh.size();
                            zipInFds.put(seg.uri, inFd);
                            zipInChannels.put(seg.uri, inCh);
                            zipInSizes.put(seg.uri, inSz);
                        }
                        long pos = 0;
                        while (pos < seg.length) {
                            int take = (int) Math.min(SLAB_BUF_BYTES, seg.length - pos);
                            int padFront = decryptNcaCtrIntoBuffer(
                                inFd, inCh, inSz, seg.ncaStart, seg.keySpec, seg.upperNonce8,
                                seg.relInNca + pos, take, seg.generation, encBuf, decBuf
                            );
                            zos.write(decBuf, padFront, take);
                            pos += take;
                            doneBytes += take;
                        }
                    }
                    zos.closeEntry();
                    if ((i & 31) == 0 || i == totalFiles - 1) {
                        cb.onProgress(0.15 + 0.84 * ((double) doneBytes / denom), "Empacotando ZIP: " + (i + 1) + "/" + totalFiles);
                    }
                }
            } finally {
                for (Closeable c : zipInCloseables) {
                    try { c.close(); } catch (Exception ignored) {}
                }
            }
            zos.finish();
            zos.flush();
            bos.flush();
            cb.onProgress(1.0, "Concluído!");
            JSONObject res = new JSONObject()
                .put("savedPath", zipOut.commit())
                .put("outputName", zipOut.getFilename())
                .put("entryCount", totalFiles)
                .put("appliedUpdate", updateNca != null);
            if (updateNca != null && bestUpdVer > 0) {
                res.put("updateVersion", bestUpdVer);
            }
            if (!displayVersion.isEmpty()) {
                res.put("displayVersion", displayVersion);
            }
            return res.toString();
        }
    }

    private static byte[] readRomfsVirtualRange(
        ContentResolver res,
        Map<Uri, File> directInputFiles,
        Map<Uri, CachedReadHandle> cache,
        List<Closeable> opened,
        long romfsOff,
        int len,
        ProgramNca baseNca,
        ProgramNca updateNca,
        long[] indStarts,
        List<List<IndirectEntry>> indBuckets,
        long[] ctrStarts,
        List<List<CtrExEntry>> ctrBuckets
    ) throws Exception {
        byte[] out = new byte[len];
        List<SegmentSpec> segs = resolveRomfsSegments(romfsOff, len, baseNca, updateNca, indStarts, indBuckets, ctrStarts, ctrBuckets);
        int pos = 0;
        for (SegmentSpec seg : segs) {
            CachedReadHandle h = openReadHandle(res, directInputFiles, cache, opened, seg.uri);
            byte[] dec = decryptNcaCtrRangeCached(h.fd, h.ch, h.size, seg.ncaStart, seg.rawKey16, seg.upperNonce8, seg.relInNca, (int) seg.length, seg.generation);
            System.arraycopy(dec, 0, out, pos, Math.min(dec.length, len - pos));
            pos += dec.length;
        }
        return out;
    }

    private static void walkRomfsDirTyped(
        byte[] dirTable,
        byte[] fileTable,
        int dirOff,
        String prefix,
        long dataOffset,
        List<String> outPaths,
        List<Long> outOffs,
        List<Long> outSizes
    ) {
        long curLong = dirOff & 0xffffffffL;
        while (curLong != 0xffffffffL && curLong + 0x18 <= dirTable.length) {
            int cur = (int) curLong;
            long nextSibling = readU32LE(dirTable, cur + 0x04);
            long firstChild = readU32LE(dirTable, cur + 0x08);
            long firstFile = readU32LE(dirTable, cur + 0x0c);
            int nameSize = (int) readU32LE(dirTable, cur + 0x14);
            String dirName = nameSize > 0
                ? new String(dirTable, cur + 0x18, nameSize, StandardCharsets.UTF_8).replace("\0", "")
                : "";
            String dirPath = prefix.isEmpty() ? dirName : (dirName.isEmpty() ? prefix : prefix + "/" + dirName);

            long fCurLong = firstFile;
            while (fCurLong != 0xffffffffL && fCurLong + 0x20 <= fileTable.length) {
                int fCur = (int) fCurLong;
                long fNext = readU32LE(fileTable, fCur + 0x04);
                long fOff = readU64LE(fileTable, fCur + 0x08);
                long fSz = readU64LE(fileTable, fCur + 0x10);
                int fNameSize = (int) readU32LE(fileTable, fCur + 0x1c);
                String fName = new String(fileTable, fCur + 0x20, fNameSize, StandardCharsets.UTF_8).replace("\0", "");
                outPaths.add(dirPath.isEmpty() ? fName : dirPath + "/" + fName);
                outOffs.add(dataOffset + fOff);
                outSizes.add(fSz);
                fCurLong = fNext;
            }

            if (firstChild != 0xffffffffL) {
                walkRomfsDirTyped(dirTable, fileTable, (int) firstChild, dirPath, dataOffset, outPaths, outOffs, outSizes);
            }
            curLong = (dirOff == 0) ? 0xffffffffL : nextSibling;
        }
    }

    // -----------------------------------------------------------------------
    // Folder (ExeFS + RomFS OR raw NCA folder) -> .NSP Packer (Native Fast)
    // -----------------------------------------------------------------------

    private static final class InputNode {
        final String relPath;
        final String baseName;
        final File diskFile;
        final Uri safUri;
        final long size;

        InputNode(String relPath, String baseName, File diskFile, Uri safUri, long size) {
            this.relPath = relPath;
            this.baseName = baseName;
            this.diskFile = diskFile;
            this.safUri = safUri;
            this.size = size;
        }

        byte[] readSlice(ContentResolver resolver, long offset, int len) throws IOException {
            if (len <= 0) return new byte[0];
            if (diskFile != null) {
                try (FileInputStream fis = new FileInputStream(diskFile);
                     FileChannel ch = fis.getChannel()) {
                    return readChannelSlice(ch, offset, len);
                }
            }
            try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(safUri, "r");
                 FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                 FileChannel ch = fis.getChannel()) {
                return readChannelSlice(ch, offset, len);
            }
        }
    }

    private static boolean shouldIgnoreName(String baseName) {
        if (baseName == null || baseName.isEmpty() || baseName.startsWith("._")) return true;
        String lower = baseName.toLowerCase(Locale.ROOT);
        return ".ds_store".equals(lower) || "thumbs.db".equals(lower) || "desktop.ini".equals(lower);
    }

    private static void collectInputNodesFromDisk(File dir, String relPrefix, List<InputNode> out, AtomicBoolean cancelled) {
        File[] children = dir.listFiles();
        if (children == null) return;
        for (File f : children) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            String name = f.getName();
            String rel = relPrefix.isEmpty() ? name : relPrefix + "/" + name;
            if (f.isDirectory()) {
                collectInputNodesFromDisk(f, rel, out, cancelled);
            } else if (f.isFile() && !shouldIgnoreName(name)) {
                out.add(new InputNode(rel, name, f, null, f.length()));
            }
        }
    }

    private static void collectInputNodesFromSaf(ContentResolver resolver, Uri treeUri, String docId, String relPrefix, List<InputNode> out, AtomicBoolean cancelled) {
        Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, docId);
        String[] proj = new String[]{
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_SIZE
        };
        try (Cursor c = resolver.query(childrenUri, proj, null, null, null)) {
            if (c == null) return;
            while (c.moveToNext()) {
                if (cancelled.get()) throw new RuntimeException("Cancelled");
                String cId = c.getString(0);
                String name = c.getString(1);
                String mime = c.getString(2);
                long sz = c.getLong(3);
                if (name == null) continue;
                String rel = relPrefix.isEmpty() ? name : relPrefix + "/" + name;
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    collectInputNodesFromSaf(resolver, treeUri, cId, rel, out, cancelled);
                } else if (!shouldIgnoreName(name)) {
                    Uri docUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, cId);
                    out.add(new InputNode(rel, name, null, docUri, Math.max(0L, sz)));
                }
            }
        }
    }

    private static long calcRomfsHash(long parentOffset, byte[] nameBytes) {
        long hash = (parentOffset ^ 123456789L) & 0xffffffffL;
        for (byte b : nameBytes) {
            int bv = b & 0xff;
            long rot = ((hash >>> 5) | ((hash << 27) & 0xffffffffL)) & 0xffffffffL;
            hash = (rot ^ bv) & 0xffffffffL;
        }
        return hash;
    }

    private static int getHashTableSize(int entryCount) {
        if (entryCount < 3) return 3;
        if (entryCount < 19) return entryCount | 1;
        int size = entryCount;
        while (size % 2 == 0 || size % 3 == 0 || size % 5 == 0 || size % 7 == 0
            || size % 11 == 0 || size % 13 == 0 || size % 17 == 0) {
            size++;
        }
        return size;
    }

    private static byte[] sha256Single(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        return md.digest(data);
    }

    private static byte[] hashSha256BlocksParallel(byte[] data, int len, int blockSize, ExecutorService pool, AtomicBoolean cancelled) throws Exception {
        int blockCount = (len + blockSize - 1) / blockSize;
        if (blockCount <= 0) return new byte[0];
        byte[] out = new byte[blockCount * 32];
        final ThreadLocal<MessageDigest> tlMd = new ThreadLocal<MessageDigest>() {
            @Override
            protected MessageDigest initialValue() {
                try {
                    return MessageDigest.getInstance("SHA-256");
                } catch (Exception e) {
                    throw new RuntimeException(e);
                }
            }
        };
        int chunkBlocks = Math.max(1, (blockCount + 7) / 8);
        List<Future<Void>> futures = new ArrayList<>();
        for (int start = 0; start < blockCount; start += chunkBlocks) {
            final int bStart = start;
            final int bEnd = Math.min(blockCount, start + chunkBlocks);
            futures.add(pool.submit((Callable<Void>) () -> {
                MessageDigest md = tlMd.get();
                byte[] zeroPad = null;
                for (int b = bStart; b < bEnd; b++) {
                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                    int off = b * blockSize;
                    int rem = len - off;
                    md.reset();
                    if (rem >= blockSize) {
                        md.update(data, off, blockSize);
                    } else {
                        if (zeroPad == null) zeroPad = new byte[blockSize];
                        Arrays.fill(zeroPad, (byte) 0);
                        System.arraycopy(data, off, zeroPad, 0, Math.max(0, rem));
                        md.update(zeroPad, 0, blockSize);
                    }
                    byte[] d = md.digest();
                    System.arraycopy(d, 0, out, b * 32, 32);
                }
                return null;
            }));
        }
        for (Future<Void> f : futures) f.get();
        return out;
    }

    private static byte[] buildNca3BaseHeader(int contentType, long titleId, long ncaSize) {
        byte[] hdr = new byte[0xc00];
        hdr[0x200] = 'N'; hdr[0x201] = 'C'; hdr[0x202] = 'A'; hdr[0x203] = '3';
        hdr[0x204] = 0; // Download distribution
        hdr[0x205] = (byte) contentType;
        hdr[0x206] = 0; // KeyGenerationOld
        hdr[0x207] = 0; // KeyAreaEncryptionKeyIndex
        writeU64LE(hdr, 0x208, ncaSize); // ContentSize
        writeU64LE(hdr, 0x210, titleId); // ProgramId
        writeU32LE(hdr, 0x218, 0); // ContentIndex
        writeU32LE(hdr, 0x21c, 0x000C1100L); // SdkAddonVersion
        hdr[0x220] = 0; // KeyGeneration
        return hdr;
    }

    private static void populateNca3SectionHashes(byte[] plainHeader) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        for (int i = 0; i < 4; i++) {
            int tblOff = 0x240 + i * 16;
            long startSec = readU32LE(plainHeader, tblOff);
            long endSec = readU32LE(plainHeader, tblOff + 4);
            long enabled = readU32LE(plainHeader, tblOff + 8);
            if (enabled != 0 || startSec != 0 || endSec != 0) {
                md.reset();
                md.update(plainHeader, 0x400 + i * 0x200, 0x200);
                System.arraycopy(md.digest(), 0, plainHeader, 0x280 + i * 0x20, 32);
            }
        }
    }

    private static byte[] buildSynthesizedNacp(String title, long titleId) {
        byte[] nacp = new byte[0x4000];
        String safeTitle = (title == null || title.trim().isEmpty()) ? "Switch Title" : title.trim();
        byte[] titleBytes = safeTitle.getBytes(StandardCharsets.UTF_8);
        if (titleBytes.length > 0x1ff) titleBytes = Arrays.copyOf(titleBytes, 0x1ff);
        byte[] pubBytes = "FinalROM".getBytes(StandardCharsets.UTF_8);
        for (int lang = 0; lang < 16; lang++) {
            int base = lang * 0x300;
            System.arraycopy(titleBytes, 0, nacp, base, titleBytes.length);
            System.arraycopy(pubBytes, 0, nacp, base + 0x200, pubBytes.length);
        }
        nacp[0x3025] = 0; // StartupUserAccount = None
        writeU32LE(nacp, 0x302c, 0x0000ffffL); // SupportedLanguageFlag (all 16)
        nacp[0x3034] = 0; // Screenshot = Allow
        nacp[0x3035] = 2; // VideoCapture = Enable
        writeU64LE(nacp, 0x3038, titleId); // PresenceGroupId
        Arrays.fill(nacp, 0x3040, 0x3060, (byte) 0xff); // RatingAge = -1 (unrated)
        byte[] verBytes = "1.0.0".getBytes(StandardCharsets.US_ASCII);
        System.arraycopy(verBytes, 0, nacp, 0x3060, verBytes.length); // DisplayVersion
        long baseTitleId = titleId & 0xfffffffffffff000L;
        writeU64LE(nacp, 0x3070, baseTitleId + 0x1000L); // AddOnContentBaseId
        writeU64LE(nacp, 0x3078, titleId); // SaveDataOwnerId
        writeU64LE(nacp, 0x3080, 0x400000L); // UserAccountSaveDataSize (4 MiB)
        writeU64LE(nacp, 0x3088, 0x400000L); // UserAccountSaveDataJournalSize (4 MiB)
        writeU64LE(nacp, 0x30b0, titleId); // LocalCommunicationId[0]
        nacp[0x30f0] = 2; // LogoType = Nintendo
        nacp[0x30f1] = 0; // LogoHandling = Auto
        return nacp;
    }

    private static byte[] buildSmallPfs0NcaBytes(
        int contentType,
        long titleId,
        List<String> names,
        List<byte[]> payloads,
        byte[] headerKey
    ) throws Exception {
        List<Long> sizes = new ArrayList<>(payloads.size());
        long filesSum = 0;
        for (byte[] p : payloads) {
            sizes.add((long) p.length);
            filesSum += p.length;
        }
        byte[] pfsHdr = buildAlignedPfs0Header(names, sizes);
        int pfsSize = pfsHdr.length + (int) filesSum;
        byte[] pfsData = new byte[pfsSize];
        System.arraycopy(pfsHdr, 0, pfsData, 0, pfsHdr.length);
        int pos = pfsHdr.length;
        for (byte[] p : payloads) {
            System.arraycopy(p, 0, pfsData, pos, p.length);
            pos += p.length;
        }

        int blockSize = 0x10000;
        int blockCount = Math.max(1, (pfsSize + blockSize - 1) / blockSize);
        byte[] hashTbl = new byte[blockCount * 32];
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        for (int b = 0; b < blockCount; b++) {
            int off = b * blockSize;
            int len = Math.max(0, Math.min(blockSize, pfsSize - off));
            md.reset();
            if (len > 0) md.update(pfsData, off, len);
            System.arraycopy(md.digest(), 0, hashTbl, b * 32, 32);
        }

        int hashPadLen = (int) alignUp(hashTbl.length, 0x200);
        long secPadLen = alignUp((long) hashPadLen + pfsSize, 0x200);
        long ncaSize = 0xc00L + secPadLen;

        byte[] plainHdr = buildNca3BaseHeader(contentType, titleId, ncaSize);
        writeU32LE(plainHdr, 0x240, 0xc00 / 0x200);
        writeU32LE(plainHdr, 0x244, ncaSize / 0x200);
        writeU32LE(plainHdr, 0x248, 1);

        writeU16LE(plainHdr, 0x400, 2);
        plainHdr[0x402] = 1; // PFS0
        plainHdr[0x403] = 2; // HierarchicalSha256
        plainHdr[0x404] = 1; // None
        System.arraycopy(sha256Single(hashTbl), 0, plainHdr, 0x408, 32);
        writeU32LE(plainHdr, 0x428, blockSize);
        writeU32LE(plainHdr, 0x42c, 2);
        writeU64LE(plainHdr, 0x430, 0);
        writeU64LE(plainHdr, 0x438, hashTbl.length);
        writeU64LE(plainHdr, 0x440, hashPadLen);
        writeU64LE(plainHdr, 0x448, pfsSize);
        populateNca3SectionHashes(plainHdr);

        byte[] finalHdr = (headerKey != null && headerKey.length >= 32)
            ? encryptNca3Header(plainHdr, headerKey)
            : plainHdr;

        byte[] ncaBytes = new byte[(int) ncaSize];
        System.arraycopy(finalHdr, 0, ncaBytes, 0, 0xc00);
        System.arraycopy(hashTbl, 0, ncaBytes, 0xc00, hashTbl.length);
        System.arraycopy(pfsData, 0, ncaBytes, 0xc00 + hashPadLen, pfsSize);
        return ncaBytes;
    }

    private static byte[] buildSmallRomfsNcaBytes(
        int contentType,
        long titleId,
        List<String> names,
        List<byte[]> payloads,
        byte[] headerKey
    ) throws Exception {
        final class DNode {
            final byte[] nameBytes;
            final int parentIdx;
            int metaOffset;
            final List<Integer> children = new ArrayList<>();
            final List<Integer> files = new ArrayList<>();
            DNode(byte[] nb, int p) { nameBytes = nb; parentIdx = p; }
        }
        final class FNode {
            final byte[] nameBytes;
            final int parentDirIdx;
            int metaOffset;
            final long dataOffset;
            final byte[] data;
            FNode(byte[] nb, int p, long d, byte[] bytes) { nameBytes = nb; parentDirIdx = p; dataOffset = d; data = bytes; }
        }

        List<DNode> dirs = new ArrayList<>();
        dirs.add(new DNode(new byte[0], 0));
        Map<String, Integer> dirMap = new HashMap<>();
        dirMap.put("", 0);
        List<FNode> fNodes = new ArrayList<>(names.size());

        long dataCursor = 0;
        for (int i = 0; i < names.size(); i++) {
            String clean = names.get(i).replace('\\', '/');
            while (clean.startsWith("/")) clean = clean.substring(1);
            int slash = clean.lastIndexOf('/');
            String dirPath = slash == -1 ? "" : clean.substring(0, slash);
            String baseName = slash == -1 ? clean : clean.substring(slash + 1);
            int parentDirIdx = 0;
            if (!dirPath.isEmpty()) {
                Integer hit = dirMap.get(dirPath);
                if (hit != null) {
                    parentDirIdx = hit;
                } else {
                    String[] segs = dirPath.split("/");
                    StringBuilder accum = new StringBuilder();
                    int curIdx = 0;
                    for (String seg : segs) {
                        if (seg.isEmpty()) continue;
                        if (accum.length() > 0) accum.append('/');
                        accum.append(seg);
                        String key = accum.toString();
                        Integer kHit = dirMap.get(key);
                        if (kHit != null) {
                            curIdx = kHit;
                        } else {
                            int nIdx = dirs.size();
                            dirs.add(new DNode(seg.getBytes(StandardCharsets.UTF_8), curIdx));
                            dirs.get(curIdx).children.add(nIdx);
                            dirMap.put(key, nIdx);
                            curIdx = nIdx;
                        }
                    }
                    parentDirIdx = curIdx;
                }
            }
            byte[] payload = payloads.get(i);
            long alignedOff = alignUp(dataCursor, 16);
            int fIdx = fNodes.size();
            fNodes.add(new FNode(baseName.getBytes(StandardCharsets.UTF_8), parentDirIdx, alignedOff, payload));
            dirs.get(parentDirIdx).files.add(fIdx);
            dataCursor = alignedOff + payload.length;
        }

        long dataEndAligned = alignUp(dataCursor, 4);

        int dirMetaLen = 0;
        for (DNode d : dirs) {
            d.metaOffset = dirMetaLen;
            dirMetaLen += (int) alignUp(0x18 + d.nameBytes.length, 4);
        }
        int fileMetaLen = 0;
        for (FNode f : fNodes) {
            f.metaOffset = fileMetaLen;
            fileMetaLen += (int) alignUp(0x20 + f.nameBytes.length, 4);
        }

        int dirHashCount = getHashTableSize(dirs.size());
        int fileHashCount = getHashTableSize(fNodes.size());
        byte[] dirHashTable = new byte[dirHashCount * 4];
        Arrays.fill(dirHashTable, (byte) 0xff);
        byte[] fileHashTable = new byte[fileHashCount * 4];
        Arrays.fill(fileHashTable, (byte) 0xff);

        byte[] dirMetaBuf = new byte[dirMetaLen];
        for (int i = 0; i < dirs.size(); i++) {
            DNode d = dirs.get(i);
            int off = d.metaOffset;
            int parentOff = dirs.get(d.parentIdx).metaOffset;
            List<Integer> siblings = dirs.get(d.parentIdx).children;
            int myPos = siblings.indexOf(i);
            long nextSib = (i == 0 || myPos == -1 || myPos + 1 >= siblings.size())
                ? 0xffffffffL : dirs.get(siblings.get(myPos + 1)).metaOffset;
            long firstChild = d.children.isEmpty() ? 0xffffffffL : dirs.get(d.children.get(0)).metaOffset;
            long firstFile = d.files.isEmpty() ? 0xffffffffL : fNodes.get(d.files.get(0)).metaOffset;

            int bucket = (int) (calcRomfsHash(parentOff, d.nameBytes) % dirHashCount);
            long prevHead = readU32LE(dirHashTable, bucket * 4);
            writeU32LE(dirHashTable, bucket * 4, off);

            writeU32LE(dirMetaBuf, off + 0x00, parentOff);
            writeU32LE(dirMetaBuf, off + 0x04, nextSib);
            writeU32LE(dirMetaBuf, off + 0x08, firstChild);
            writeU32LE(dirMetaBuf, off + 0x0c, firstFile);
            writeU32LE(dirMetaBuf, off + 0x10, prevHead);
            writeU32LE(dirMetaBuf, off + 0x14, d.nameBytes.length);
            System.arraycopy(d.nameBytes, 0, dirMetaBuf, off + 0x18, d.nameBytes.length);
        }

        byte[] fileMetaBuf = new byte[fileMetaLen];
        for (int i = 0; i < fNodes.size(); i++) {
            FNode f = fNodes.get(i);
            int off = f.metaOffset;
            int parentOff = dirs.get(f.parentDirIdx).metaOffset;
            List<Integer> siblings = dirs.get(f.parentDirIdx).files;
            int myPos = siblings.indexOf(i);
            long nextSib = (myPos == -1 || myPos + 1 >= siblings.size())
                ? 0xffffffffL : fNodes.get(siblings.get(myPos + 1)).metaOffset;

            int bucket = (int) (calcRomfsHash(parentOff, f.nameBytes) % fileHashCount);
            long prevHead = readU32LE(fileHashTable, bucket * 4);
            writeU32LE(fileHashTable, bucket * 4, off);

            writeU32LE(fileMetaBuf, off + 0x00, parentOff);
            writeU32LE(fileMetaBuf, off + 0x04, nextSib);
            writeU64LE(fileMetaBuf, off + 0x08, f.dataOffset);
            writeU64LE(fileMetaBuf, off + 0x10, f.data.length);
            writeU32LE(fileMetaBuf, off + 0x18, prevHead);
            writeU32LE(fileMetaBuf, off + 0x1c, f.nameBytes.length);
            System.arraycopy(f.nameBytes, 0, fileMetaBuf, off + 0x20, f.nameBytes.length);
        }

        final int DATA_OFFSET = 0x200;
        long dirHashOff = DATA_OFFSET + dataEndAligned;
        long dirMetaOff = dirHashOff + dirHashTable.length;
        long fileHashOff = dirMetaOff + dirMetaBuf.length;
        long fileMetaOff = fileHashOff + fileHashTable.length;
        long rawRomfsSize = fileMetaOff + fileMetaBuf.length;
        int totalRomfsSize = (int) alignUp(rawRomfsSize, IVFC_BLOCK);

        byte[] lvl5Bytes = new byte[totalRomfsSize];
        writeU64LE(lvl5Bytes, 0x00, 0x50L);
        writeU64LE(lvl5Bytes, 0x08, dirHashOff);
        writeU64LE(lvl5Bytes, 0x10, dirHashTable.length);
        writeU64LE(lvl5Bytes, 0x18, dirMetaOff);
        writeU64LE(lvl5Bytes, 0x20, dirMetaBuf.length);
        writeU64LE(lvl5Bytes, 0x28, fileHashOff);
        writeU64LE(lvl5Bytes, 0x30, fileHashTable.length);
        writeU64LE(lvl5Bytes, 0x38, fileMetaOff);
        writeU64LE(lvl5Bytes, 0x40, fileMetaBuf.length);
        writeU64LE(lvl5Bytes, 0x48, DATA_OFFSET);

        for (FNode f : fNodes) {
            System.arraycopy(f.data, 0, lvl5Bytes, DATA_OFFSET + (int) f.dataOffset, f.data.length);
        }
        int tPos = (int) dirHashOff;
        System.arraycopy(dirHashTable, 0, lvl5Bytes, tPos, dirHashTable.length); tPos += dirHashTable.length;
        System.arraycopy(dirMetaBuf, 0, lvl5Bytes, tPos, dirMetaBuf.length); tPos += dirMetaBuf.length;
        System.arraycopy(fileHashTable, 0, lvl5Bytes, tPos, fileHashTable.length); tPos += fileHashTable.length;
        System.arraycopy(fileMetaBuf, 0, lvl5Bytes, tPos, fileMetaBuf.length);

        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[][] levels = new byte[5][];
        byte[] child = lvl5Bytes;
        for (int l = 4; l >= 0; l--) {
            int blocks = Math.max(1, (child.length + IVFC_BLOCK - 1) / IVFC_BLOCK);
            int paddedLen = (int) alignUp(blocks * 32L, IVFC_BLOCK);
            byte[] lvl = new byte[paddedLen];
            for (int b = 0; b < blocks; b++) {
                int off = b * IVFC_BLOCK;
                int len = Math.min(IVFC_BLOCK, child.length - off);
                md.reset();
                if (len == IVFC_BLOCK) {
                    md.update(child, off, IVFC_BLOCK);
                } else {
                    byte[] z = new byte[IVFC_BLOCK];
                    if (len > 0) System.arraycopy(child, off, z, 0, len);
                    md.update(z, 0, IVFC_BLOCK);
                }
                System.arraycopy(md.digest(), 0, lvl, b * 32, 32);
            }
            levels[l] = lvl;
            child = lvl;
        }
        byte[] masterHash = sha256Single(levels[0]);

        long ivfcMetaTotal = 0;
        for (int l = 0; l < 5; l++) ivfcMetaTotal += levels[l].length;
        long secPadLen = alignUp(ivfcMetaTotal + totalRomfsSize, 0x200);
        long ncaSize = 0xc00L + secPadLen;

        byte[] plainHdr = buildNca3BaseHeader(contentType, titleId, ncaSize);
        writeU32LE(plainHdr, 0x240, 0xc00 / 0x200);
        writeU32LE(plainHdr, 0x244, ncaSize / 0x200);
        writeU32LE(plainHdr, 0x248, 1);

        int fsOff = 0x400;
        writeU16LE(plainHdr, fsOff, 2);
        plainHdr[fsOff + 2] = 0; // RomFS
        plainHdr[fsOff + 3] = 3; // HierarchicalIntegrity
        plainHdr[fsOff + 4] = 1; // None
        plainHdr[fsOff + 8] = 'I'; plainHdr[fsOff + 9] = 'V';
        plainHdr[fsOff + 10] = 'F'; plainHdr[fsOff + 11] = 'C';
        writeU32LE(plainHdr, fsOff + 12, 0x20000);
        writeU32LE(plainHdr, fsOff + 16, 0x20);
        writeU32LE(plainHdr, fsOff + 20, 7);

        long logOff = 0;
        for (int l = 0; l < 5; l++) {
            int lvlOff = fsOff + 0x18 + l * 0x18;
            writeU64LE(plainHdr, lvlOff, logOff);
            writeU64LE(plainHdr, lvlOff + 8, levels[l].length);
            writeU32LE(plainHdr, lvlOff + 16, 14);
            logOff += levels[l].length;
        }
        int lvl5HdrOff = fsOff + 0x18 + 5 * 0x18;
        writeU64LE(plainHdr, lvl5HdrOff, logOff);
        writeU64LE(plainHdr, lvl5HdrOff + 8, totalRomfsSize);
        writeU32LE(plainHdr, lvl5HdrOff + 16, 14);
        System.arraycopy(masterHash, 0, plainHdr, fsOff + 0xc0, 32);
        populateNca3SectionHashes(plainHdr);

        byte[] finalHdr = (headerKey != null && headerKey.length >= 32)
            ? encryptNca3Header(plainHdr, headerKey)
            : plainHdr;

        byte[] ncaBytes = new byte[(int) ncaSize];
        System.arraycopy(finalHdr, 0, ncaBytes, 0, 0xc00);
        int outPos = 0xc00;
        for (int l = 0; l < 5; l++) {
            System.arraycopy(levels[l], 0, ncaBytes, outPos, levels[l].length);
            outPos += levels[l].length;
        }
        System.arraycopy(lvl5Bytes, 0, ncaBytes, outPos, totalRomfsSize);
        return ncaBytes;
    }

    private static long parseTitleIdFromNpdm(ContentResolver resolver, InputNode npdm) {
        try {
            byte[] bytes = npdm.readSlice(resolver, 0, (int) Math.min(npdm.size, 0x400));
            if (bytes.length >= 0x80 && "META".equals(new String(bytes, 0, 4, StandardCharsets.US_ASCII))) {
                int aciOff = (int) readU32LE(bytes, 0x70);
                if (aciOff >= 0 && aciOff + 0x18 <= bytes.length
                    && "ACI0".equals(new String(bytes, aciOff, 4, StandardCharsets.US_ASCII))) {
                    return readU64LE(bytes, aciOff + 0x10);
                }
            }
        } catch (Exception ignored) {
        }
        return 0x0100000000010000L;
    }

    private static void copyInputNodeToChannel(ContentResolver resolver, InputNode node, FileChannel outCh, byte[] ioBuf, AtomicBoolean cancelled) throws IOException {
        if (node.size <= 0) return;
        if (node.diskFile != null) {
            try (FileInputStream fis = new FileInputStream(node.diskFile);
                 FileChannel inCh = fis.getChannel()) {
                long pos = 0;
                while (pos < node.size) {
                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                    int take = (int) Math.min(ioBuf.length, node.size - pos);
                    ByteBuffer bb = ByteBuffer.wrap(ioBuf, 0, take);
                    int got = 0;
                    while (bb.hasRemaining()) {
                        int n = inCh.read(bb, pos + got);
                        if (n <= 0) break;
                        got += n;
                    }
                    if (got <= 0) break;
                    writeChannel(outCh, ioBuf, 0, got);
                    pos += got;
                }
            }
            return;
        }
        try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(node.safUri, "r");
             FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
             FileChannel inCh = fis.getChannel()) {
            long pos = 0;
            while (pos < node.size) {
                if (cancelled.get()) throw new RuntimeException("Cancelled");
                int take = (int) Math.min(ioBuf.length, node.size - pos);
                ByteBuffer bb = ByteBuffer.wrap(ioBuf, 0, take);
                int got = 0;
                while (bb.hasRemaining()) {
                    int n = inCh.read(bb, pos + got);
                    if (n <= 0) break;
                    got += n;
                }
                if (got <= 0) break;
                writeChannel(outCh, ioBuf, 0, got);
                pos += got;
            }
        }
    }

    public static String packFolderToNsp(
        Context ctx,
        Uri treeUri,
        String folderName,
        String prodKeysText,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        ContentResolver resolver = ctx.getContentResolver();
        List<InputNode> allNodes = new ArrayList<>();
        cb.onProgress(0.02, "Mapeando arquivos da pasta…");

        File diskRoot = FinalRomNativeOutput.resolveSourceFileOrDir(ctx, treeUri);
        if (diskRoot != null && diskRoot.isDirectory() && diskRoot.canRead()) {
            collectInputNodesFromDisk(diskRoot, "", allNodes, cancelled);
        } else {
            String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
            collectInputNodesFromSaf(resolver, treeUri, treeDocId, "", allNodes, cancelled);
        }

        List<InputNode> exefsFiles = new ArrayList<>();
        List<InputNode> romfsFiles = new ArrayList<>();
        List<InputNode> controlFiles = new ArrayList<>();
        Map<String, InputNode> rawMap = new LinkedHashMap<>();

        for (InputNode n : allNodes) {
            String rel = n.relPath.replace('\\', '/');
            String[] parts = rel.split("/");
            int exIdx = -1, rmIdx = -1, ctIdx = -1;
            for (int i = 0; i < parts.length; i++) {
                if ("exefs".equalsIgnoreCase(parts[i]) && exIdx == -1) exIdx = i;
                else if ("romfs".equalsIgnoreCase(parts[i]) && rmIdx == -1) rmIdx = i;
                else if ("control".equalsIgnoreCase(parts[i]) && ctIdx == -1) ctIdx = i;
            }
            if (exIdx != -1 && exIdx + 1 < parts.length) {
                StringBuilder sb = new StringBuilder();
                for (int i = exIdx + 1; i < parts.length; i++) {
                    if (parts[i].isEmpty()) continue;
                    if (sb.length() > 0) sb.append('/');
                    sb.append(parts[i]);
                }
                if (sb.length() > 0) {
                    exefsFiles.add(new InputNode(sb.toString(), n.baseName, n.diskFile, n.safUri, n.size));
                }
            } else if (rmIdx != -1 && rmIdx + 1 < parts.length) {
                StringBuilder sb = new StringBuilder();
                for (int i = rmIdx + 1; i < parts.length; i++) {
                    if (parts[i].isEmpty()) continue;
                    if (sb.length() > 0) sb.append('/');
                    sb.append(parts[i]);
                }
                if (sb.length() > 0) {
                    romfsFiles.add(new InputNode(sb.toString(), n.baseName, n.diskFile, n.safUri, n.size));
                }
            } else if ((ctIdx != -1 && ctIdx + 1 < parts.length) || "control.nacp".equalsIgnoreCase(n.baseName)) {
                String cName = n.baseName;
                if (ctIdx != -1 && ctIdx + 1 < parts.length) {
                    StringBuilder sb = new StringBuilder();
                    for (int i = ctIdx + 1; i < parts.length; i++) {
                        if (parts[i].isEmpty()) continue;
                        if (sb.length() > 0) sb.append('/');
                        sb.append(parts[i]);
                    }
                    if (sb.length() > 0) cName = sb.toString();
                }
                controlFiles.add(new InputNode(cName, n.baseName, n.diskFile, n.safUri, n.size));
            }
            if (!rawMap.containsKey(n.baseName)) {
                rawMap.put(n.baseName, n);
            }
        }

        String rawStem = (folderName != null ? folderName : (diskRoot != null ? diskRoot.getName() : "switch-game"))
            .replaceAll("(?i)_folder$", "").trim();
        if (rawStem.isEmpty()) rawStem = "switch-game";
        String outFilename = rawStem + ".nsp";

        byte[] ioBuf = new byte[IO_BUF_BYTES];

        // Case 1: Flat NCA/ticket folder -> build PFS0 directly
        if (exefsFiles.isEmpty() && romfsFiles.isEmpty()) {
            if (rawMap.isEmpty()) {
                throw new IllegalArgumentException("No Switch files found inside the selected folder.");
            }
            List<InputNode> rawMembers = new ArrayList<>(rawMap.values());
            Collections.sort(rawMembers, Comparator.comparing(m -> m.baseName));
            List<String> mNames = new ArrayList<>(rawMembers.size());
            List<Long> mSizes = new ArrayList<>(rawMembers.size());
            long totalBytes = 0;
            for (InputNode m : rawMembers) {
                mNames.add(m.baseName);
                mSizes.add(m.size);
                totalBytes += m.size;
            }
            byte[] pfsHdr = buildAlignedPfs0Header(mNames, mSizes);
            try (FinalRomNativeOutput out = FinalRomNativeOutput.open(ctx, outFilename, "application/octet-stream", treeUri)) {
                FileChannel outCh = out.getChannel();
                writeChannel(outCh, pfsHdr, 0, pfsHdr.length);
                long copied = 0;
                long denom = Math.max(1L, totalBytes);
                for (int i = 0; i < rawMembers.size(); i++) {
                    InputNode m = rawMembers.get(i);
                    copyInputNodeToChannel(resolver, m, outCh, ioBuf, cancelled);
                    copied += m.size;
                    cb.onProgress(0.05 + 0.94 * ((double) copied / denom), "Empacotando: " + m.baseName);
                }
                cb.onProgress(1.0, "Concluído!");
                return new JSONObject()
                    .put("savedPath", out.commit())
                    .put("outputName", out.getFilename())
                    .put("entryCount", rawMembers.size())
                    .toString();
            }
        }

        // Case 2: ExeFS + RomFS folder -> Program NCA3 + CNMT NCA3 streamed straight to target .NSP
        long titleId = 0x0100000000010000L;
        for (InputNode n : exefsFiles) {
            if ("main.npdm".equalsIgnoreCase(n.baseName)) {
                titleId = parseTitleIdFromNpdm(resolver, n);
                break;
            }
        }

        Collections.sort(exefsFiles, Comparator.comparing(e -> e.relPath));
        Collections.sort(romfsFiles, Comparator.comparing(r -> r.relPath));

        int threads = Math.min(8, Math.max(2, Runtime.getRuntime().availableProcessors()));
        ExecutorService pool = Executors.newFixedThreadPool(threads);

        try {
            byte[] plainHeader = buildNca3BaseHeader(0, titleId, 0);
            long ncaCursor = 0xc00;

            // --- Section 0 (ExeFS) pre-calculation ---
            byte[] exefsHashBlock = new byte[0];
            byte[] exefsPfs0Hdr = new byte[0];
            long sec0TrailingZero = 0;
            if (!exefsFiles.isEmpty()) {
                cb.onProgress(0.06, "Construindo ExeFS…");
                List<String> eNames = new ArrayList<>(exefsFiles.size());
                List<Long> eSizes = new ArrayList<>(exefsFiles.size());
                long filesSum = 0;
                for (InputNode e : exefsFiles) {
                    eNames.add(e.relPath);
                    eSizes.add(e.size);
                    filesSum += e.size;
                }
                exefsPfs0Hdr = buildAlignedPfs0Header(eNames, eSizes);
                long exefsPfs0Size = exefsPfs0Hdr.length + filesSum;
                int blockSize = 0x10000;
                int exBlockCount = (int) ((exefsPfs0Size + blockSize - 1) / blockSize);
                byte[] exefsHashTable = new byte[exBlockCount * 32];
                // Stream ExeFS into 64 KiB digest blocks
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                int curBlock = 0;
                int inBlock = 0;
                // Feed header
                int hPos = 0;
                while (hPos < exefsPfs0Hdr.length) {
                    int take = Math.min(blockSize - inBlock, exefsPfs0Hdr.length - hPos);
                    md.update(exefsPfs0Hdr, hPos, take);
                    hPos += take;
                    inBlock += take;
                    if (inBlock == blockSize) {
                        System.arraycopy(md.digest(), 0, exefsHashTable, curBlock * 32, 32);
                        curBlock++;
                        inBlock = 0;
                    }
                }
                for (InputNode e : exefsFiles) {
                    long fPos = 0;
                    while (fPos < e.size) {
                        if (cancelled.get()) throw new RuntimeException("Cancelled");
                        int chunk = (int) Math.min(IO_BUF_BYTES, e.size - fPos);
                        byte[] data = e.readSlice(resolver, fPos, chunk);
                        int dOff = 0;
                        while (dOff < data.length) {
                            int take = Math.min(blockSize - inBlock, data.length - dOff);
                            md.update(data, dOff, take);
                            dOff += take;
                            inBlock += take;
                            if (inBlock == blockSize) {
                                System.arraycopy(md.digest(), 0, exefsHashTable, curBlock * 32, 32);
                                curBlock++;
                                inBlock = 0;
                            }
                        }
                        fPos += data.length;
                    }
                }
                if (inBlock > 0) {
                    // HierarchicalSha256 hashes only exact remaining bytes up to layer1_size
                    System.arraycopy(md.digest(), 0, exefsHashTable, curBlock * 32, 32);
                }

                int hashPad = (int) alignUp(exefsHashTable.length, 0x200);
                exefsHashBlock = new byte[hashPad];
                System.arraycopy(exefsHashTable, 0, exefsHashBlock, 0, exefsHashTable.length);
                byte[] masterHash = sha256Single(exefsHashTable);

                long secStart = ncaCursor;
                long secRaw = hashPad + exefsPfs0Size;
                long secEndPad = alignUp(secRaw, 0x200);
                sec0TrailingZero = secEndPad - secRaw;
                long secEnd = secStart + secEndPad;

                writeU32LE(plainHeader, 0x240, secStart / 0x200);
                writeU32LE(plainHeader, 0x244, secEnd / 0x200);
                writeU32LE(plainHeader, 0x248, 1);

                writeU16LE(plainHeader, 0x400, 2);
                plainHeader[0x402] = 1; // PFS0
                plainHeader[0x403] = 2; // HierarchicalSha256
                plainHeader[0x404] = 1; // None
                System.arraycopy(masterHash, 0, plainHeader, 0x408, 32);
                writeU32LE(plainHeader, 0x428, 0x10000);
                writeU32LE(plainHeader, 0x42c, 2);
                writeU64LE(plainHeader, 0x430, 0);
                writeU64LE(plainHeader, 0x438, exefsHashTable.length);
                writeU64LE(plainHeader, 0x440, hashPad);
                writeU64LE(plainHeader, 0x448, exefsPfs0Size);

                ncaCursor = secEnd;
            }

            // --- Section 1 (RomFS) metadata layout + exact IVFC level sizes ---
            byte[] romfsHeaderBuf = null;
            byte[] romfsTailMetaBuf = null;
            long[] romfsFileDataOffsets = null;
            long romfsDataEndAligned = 0;
            long totalRomfsSize = 0;
            long lvl5PaddedSize = 0;
            long[] ivfcLevelSizes = new long[5]; // lvl0..lvl4 padded sizes
            long ivfcMetaTotalSize = 0;
            long sec1Start = ncaCursor;
            long sec1TrailingZero = 0;
            int romfsSecIdx = exefsFiles.isEmpty() ? 0 : 1;

            if (!romfsFiles.isEmpty()) {
                cb.onProgress(0.12, "Indexando RomFS e preparando árvore IVFC…");

                final class DNode {
                    final byte[] nameBytes;
                    final int parentIdx;
                    int metaOffset;
                    final List<Integer> children = new ArrayList<>();
                    final List<Integer> files = new ArrayList<>();
                    DNode(byte[] nb, int p) { nameBytes = nb; parentIdx = p; }
                }
                final class FNode {
                    final byte[] nameBytes;
                    final int parentDirIdx;
                    int metaOffset;
                    final long dataOffset;
                    final long size;
                    FNode(byte[] nb, int p, long d, long s) { nameBytes = nb; parentDirIdx = p; dataOffset = d; size = s; }
                }

                List<DNode> dirs = new ArrayList<>();
                dirs.add(new DNode(new byte[0], 0));
                Map<String, Integer> dirMap = new HashMap<>();
                dirMap.put("", 0);
                List<FNode> fNodes = new ArrayList<>(romfsFiles.size());
                romfsFileDataOffsets = new long[romfsFiles.size()];

                long dataCursor = 0;
                for (int i = 0; i < romfsFiles.size(); i++) {
                    InputNode rf = romfsFiles.get(i);
                    String clean = rf.relPath;
                    while (clean.startsWith("/")) clean = clean.substring(1);
                    int slash = clean.lastIndexOf('/');
                    String dirPath = slash == -1 ? "" : clean.substring(0, slash);
                    String baseName = slash == -1 ? clean : clean.substring(slash + 1);

                    // Ensure ancestor directories iteratively
                    int parentDirIdx = 0;
                    if (!dirPath.isEmpty()) {
                        Integer hit = dirMap.get(dirPath);
                        if (hit != null) {
                            parentDirIdx = hit;
                        } else {
                            String[] segs = dirPath.split("/");
                            StringBuilder accum = new StringBuilder();
                            int curIdx = 0;
                            for (String seg : segs) {
                                if (seg.isEmpty()) continue;
                                if (accum.length() > 0) accum.append('/');
                                accum.append(seg);
                                String key = accum.toString();
                                Integer kHit = dirMap.get(key);
                                if (kHit != null) {
                                    curIdx = kHit;
                                } else {
                                    int nIdx = dirs.size();
                                    dirs.add(new DNode(seg.getBytes(StandardCharsets.UTF_8), curIdx));
                                    dirs.get(curIdx).children.add(nIdx);
                                    dirMap.put(key, nIdx);
                                    curIdx = nIdx;
                                }
                            }
                            parentDirIdx = curIdx;
                        }
                    }

                    long alignedOff = alignUp(dataCursor, 16);
                    romfsFileDataOffsets[i] = alignedOff;
                    int fIdx = fNodes.size();
                    fNodes.add(new FNode(baseName.getBytes(StandardCharsets.UTF_8), parentDirIdx, alignedOff, rf.size));
                    dirs.get(parentDirIdx).files.add(fIdx);
                    dataCursor = alignedOff + rf.size;
                }
                romfsDataEndAligned = alignUp(dataCursor, 4);

                int dirMetaLen = 0;
                for (DNode d : dirs) {
                    d.metaOffset = dirMetaLen;
                    dirMetaLen += (int) alignUp(0x18 + d.nameBytes.length, 4);
                }
                int fileMetaLen = 0;
                for (FNode f : fNodes) {
                    f.metaOffset = fileMetaLen;
                    fileMetaLen += (int) alignUp(0x20 + f.nameBytes.length, 4);
                }

                int dirHashCount = getHashTableSize(dirs.size());
                int fileHashCount = getHashTableSize(fNodes.size());
                byte[] dirHashTable = new byte[dirHashCount * 4];
                Arrays.fill(dirHashTable, (byte) 0xff);
                byte[] fileHashTable = new byte[fileHashCount * 4];
                Arrays.fill(fileHashTable, (byte) 0xff);

                byte[] dirMetaBuf = new byte[dirMetaLen];
                for (int i = 0; i < dirs.size(); i++) {
                    DNode d = dirs.get(i);
                    int off = d.metaOffset;
                    int parentOff = dirs.get(d.parentIdx).metaOffset;
                    List<Integer> siblings = dirs.get(d.parentIdx).children;
                    int myPos = siblings.indexOf(i);
                    long nextSib = (i == 0 || myPos == -1 || myPos + 1 >= siblings.size())
                        ? 0xffffffffL : dirs.get(siblings.get(myPos + 1)).metaOffset;
                    long firstChild = d.children.isEmpty() ? 0xffffffffL : dirs.get(d.children.get(0)).metaOffset;
                    long firstFile = d.files.isEmpty() ? 0xffffffffL : fNodes.get(d.files.get(0)).metaOffset;

                    int bucket = (int) (calcRomfsHash(parentOff, d.nameBytes) % dirHashCount);
                    long prevHead = readU32LE(dirHashTable, bucket * 4);
                    writeU32LE(dirHashTable, bucket * 4, off);

                    writeU32LE(dirMetaBuf, off + 0x00, parentOff);
                    writeU32LE(dirMetaBuf, off + 0x04, nextSib);
                    writeU32LE(dirMetaBuf, off + 0x08, firstChild);
                    writeU32LE(dirMetaBuf, off + 0x0c, firstFile);
                    writeU32LE(dirMetaBuf, off + 0x10, prevHead);
                    writeU32LE(dirMetaBuf, off + 0x14, d.nameBytes.length);
                    System.arraycopy(d.nameBytes, 0, dirMetaBuf, off + 0x18, d.nameBytes.length);
                }

                byte[] fileMetaBuf = new byte[fileMetaLen];
                for (int i = 0; i < fNodes.size(); i++) {
                    FNode f = fNodes.get(i);
                    int off = f.metaOffset;
                    int parentOff = dirs.get(f.parentDirIdx).metaOffset;
                    List<Integer> siblings = dirs.get(f.parentDirIdx).files;
                    int myPos = siblings.indexOf(i);
                    long nextSib = (myPos == -1 || myPos + 1 >= siblings.size())
                        ? 0xffffffffL : fNodes.get(siblings.get(myPos + 1)).metaOffset;

                    int bucket = (int) (calcRomfsHash(parentOff, f.nameBytes) % fileHashCount);
                    long prevHead = readU32LE(fileHashTable, bucket * 4);
                    writeU32LE(fileHashTable, bucket * 4, off);

                    writeU32LE(fileMetaBuf, off + 0x00, parentOff);
                    writeU32LE(fileMetaBuf, off + 0x04, nextSib);
                    writeU64LE(fileMetaBuf, off + 0x08, f.dataOffset);
                    writeU64LE(fileMetaBuf, off + 0x10, f.size);
                    writeU32LE(fileMetaBuf, off + 0x18, prevHead);
                    writeU32LE(fileMetaBuf, off + 0x1c, f.nameBytes.length);
                    System.arraycopy(f.nameBytes, 0, fileMetaBuf, off + 0x20, f.nameBytes.length);
                }

                final long DATA_OFFSET = 0x200L;
                long dirHashOff = DATA_OFFSET + romfsDataEndAligned;
                long dirMetaOff = dirHashOff + dirHashTable.length;
                long fileHashOff = dirMetaOff + dirMetaBuf.length;
                long fileMetaOff = fileHashOff + fileHashTable.length;
                long rawRomfsSize = fileMetaOff + fileMetaBuf.length;
                // Align RomFS size to 0x4000 so Level 5 ends cleanly on an IVFC block boundary
                totalRomfsSize = alignUp(rawRomfsSize, IVFC_BLOCK);
                lvl5PaddedSize = totalRomfsSize;
                int tailZeroAlign = (int) (totalRomfsSize - rawRomfsSize);

                romfsHeaderBuf = new byte[0x200];
                writeU64LE(romfsHeaderBuf, 0x00, 0x50L);
                writeU64LE(romfsHeaderBuf, 0x08, dirHashOff);
                writeU64LE(romfsHeaderBuf, 0x10, dirHashTable.length);
                writeU64LE(romfsHeaderBuf, 0x18, dirMetaOff);
                writeU64LE(romfsHeaderBuf, 0x20, dirMetaBuf.length);
                writeU64LE(romfsHeaderBuf, 0x28, fileHashOff);
                writeU64LE(romfsHeaderBuf, 0x30, fileHashTable.length);
                writeU64LE(romfsHeaderBuf, 0x38, fileMetaOff);
                writeU64LE(romfsHeaderBuf, 0x40, fileMetaBuf.length);
                writeU64LE(romfsHeaderBuf, 0x48, DATA_OFFSET);

                romfsTailMetaBuf = new byte[dirHashTable.length + dirMetaBuf.length + fileHashTable.length + fileMetaBuf.length + tailZeroAlign];
                int tPos = 0;
                System.arraycopy(dirHashTable, 0, romfsTailMetaBuf, tPos, dirHashTable.length); tPos += dirHashTable.length;
                System.arraycopy(dirMetaBuf, 0, romfsTailMetaBuf, tPos, dirMetaBuf.length); tPos += dirMetaBuf.length;
                System.arraycopy(fileHashTable, 0, romfsTailMetaBuf, tPos, fileHashTable.length); tPos += fileHashTable.length;
                System.arraycopy(fileMetaBuf, 0, romfsTailMetaBuf, tPos, fileMetaBuf.length);

                // Compute exact deterministic IVFC hash level sizes from totalRomfsSize upward
                long lvlSize = totalRomfsSize;
                for (int l = 4; l >= 0; l--) {
                    long blocks = (lvlSize + IVFC_BLOCK - 1) / IVFC_BLOCK;
                    long rawHashLen = Math.max(32L, blocks * 32L);
                    long padded = alignUp(rawHashLen, IVFC_BLOCK);
                    ivfcLevelSizes[l] = padded;
                    lvlSize = padded;
                }
                for (int l = 0; l < 5; l++) ivfcMetaTotalSize += ivfcLevelSizes[l];

                long totalSec1Len = alignUp(ivfcMetaTotalSize + lvl5PaddedSize, 0x200);
                sec1TrailingZero = totalSec1Len - (ivfcMetaTotalSize + lvl5PaddedSize);
                long sec1End = sec1Start + totalSec1Len;

                int secTbl = 0x240 + romfsSecIdx * 16;
                writeU32LE(plainHeader, secTbl, sec1Start / 0x200);
                writeU32LE(plainHeader, secTbl + 4, sec1End / 0x200);
                writeU32LE(plainHeader, secTbl + 8, 1);

                int fsOff = 0x400 + romfsSecIdx * 0x200;
                writeU16LE(plainHeader, fsOff, 2);
                plainHeader[fsOff + 2] = 0; // RomFS
                plainHeader[fsOff + 3] = 3; // HierarchicalIntegrity
                plainHeader[fsOff + 4] = 1; // None
                plainHeader[fsOff + 8] = 'I'; plainHeader[fsOff + 9] = 'V';
                plainHeader[fsOff + 10] = 'F'; plainHeader[fsOff + 11] = 'C';
                writeU32LE(plainHeader, fsOff + 12, 0x20000);
                writeU32LE(plainHeader, fsOff + 16, 0x20);
                writeU32LE(plainHeader, fsOff + 20, 7);

                long logOff = 0;
                for (int l = 0; l < 5; l++) {
                    int lvlOff = fsOff + 0x18 + l * 0x18;
                    writeU64LE(plainHeader, lvlOff, logOff);
                    writeU64LE(plainHeader, lvlOff + 8, ivfcLevelSizes[l]);
                    writeU32LE(plainHeader, lvlOff + 16, 14);
                    logOff += ivfcLevelSizes[l];
                }
                int lvl5HdrOff = fsOff + 0x18 + 5 * 0x18;
                writeU64LE(plainHeader, lvl5HdrOff, logOff);
                writeU64LE(plainHeader, lvl5HdrOff + 8, totalRomfsSize);
                writeU32LE(plainHeader, lvl5HdrOff + 16, 14);

                ncaCursor = sec1End;
            }

            long progNcaSize = ncaCursor;
            writeU64LE(plainHeader, 0x208, progNcaSize);

            // Fixed-length "<32hex>.nca" (36 chars) x2 + "<32hex>.cnmt.nca" (41 chars) -> exact NSP header length!
            String dummyProgName = "00000000000000000000000000000000.nca";
            String dummyCtrlName = "00000000000000000000000000000001.nca";
            String dummyCnmtName = "00000000000000000000000000000000.cnmt.nca";
            long progStartInNsp = buildAlignedPfs0Header(
                Arrays.asList(dummyProgName, dummyCtrlName, dummyCnmtName),
                Arrays.asList(0L, 0L, 0L)
            ).length;

            try (FinalRomNativeOutput out = FinalRomNativeOutput.open(ctx, outFilename, "application/octet-stream", treeUri)) {
                FileChannel outCh = out.getChannel();
                // Reserve NSP header + Program NCA header
                outCh.position(progStartInNsp + 0xc00);

                // Write Section 0 (ExeFS)
                if (!exefsFiles.isEmpty()) {
                    writeChannel(outCh, exefsHashBlock, 0, exefsHashBlock.length);
                    writeChannel(outCh, exefsPfs0Hdr, 0, exefsPfs0Hdr.length);
                    for (InputNode e : exefsFiles) {
                        copyInputNodeToChannel(resolver, e, outCh, ioBuf, cancelled);
                    }
                    if (sec0TrailingZero > 0) {
                        writeChannel(outCh, new byte[(int) sec0TrailingZero], 0, (int) sec0TrailingZero);
                    }
                }

                // Write Section 1 (RomFS): stream Level 5 directly while batching parallel SHA-256 hashing
                if (!romfsFiles.isEmpty()) {
                    long sec1AbsStart = progStartInNsp + sec1Start;
                    long lvl5AbsStart = sec1AbsStart + ivfcMetaTotalSize;
                    outCh.position(lvl5AbsStart);

                    // Stream Level 5 through an 8 MiB batching buffer (512 * 16 KiB IVFC blocks)
                    int batchBytes = 512 * IVFC_BLOCK;
                    byte[] batchBuf = new byte[batchBytes];
                    int batchFill = 0;
                    int lvl4TotalBlocks = (int) ((totalRomfsSize + IVFC_BLOCK - 1) / IVFC_BLOCK);
                    byte[] lvl4Raw = new byte[lvl4TotalBlocks * 32];
                    int lvl4WrittenBlocks = 0;
                    long streamedRomfsBytes = 0;
                    long denomRomfs = Math.max(1L, totalRomfsSize);

                    final class BatchEmitter {
                        int flushFull(byte[] buf, int fill, int writtenBlocks, boolean finalFlush) throws Exception {
                            int procLen = finalFlush ? fill : (fill / IVFC_BLOCK) * IVFC_BLOCK;
                            if (procLen <= 0) return 0;
                            byte[] hashes = hashSha256BlocksParallel(buf, procLen, IVFC_BLOCK, pool, cancelled);
                            System.arraycopy(hashes, 0, lvl4Raw, writtenBlocks * 32, hashes.length);
                            writeChannel(outCh, buf, 0, procLen);
                            return procLen;
                        }
                    }
                    BatchEmitter emitter = new BatchEmitter();

                    // Feed RomFS Header (0x200 bytes)
                    System.arraycopy(romfsHeaderBuf, 0, batchBuf, 0, romfsHeaderBuf.length);
                    batchFill = romfsHeaderBuf.length;
                    streamedRomfsBytes += romfsHeaderBuf.length;

                    // Feed RomFS Data Files (16-byte aligned between files)
                    long fileDataCursor = 0;
                    for (int i = 0; i < romfsFiles.size(); i++) {
                        if (cancelled.get()) throw new RuntimeException("Cancelled");
                        InputNode rf = romfsFiles.get(i);
                        long padNeeded = romfsFileDataOffsets[i] - fileDataCursor;
                        if (padNeeded > 0) {
                            if (batchFill + padNeeded > batchBytes) {
                                int flushed = emitter.flushFull(batchBuf, batchFill, lvl4WrittenBlocks, false);
                                lvl4WrittenBlocks += flushed / IVFC_BLOCK;
                                int rem = batchFill - flushed;
                                if (rem > 0) System.arraycopy(batchBuf, flushed, batchBuf, 0, rem);
                                batchFill = rem;
                            }
                            Arrays.fill(batchBuf, batchFill, batchFill + (int) padNeeded, (byte) 0);
                            batchFill += (int) padNeeded;
                            fileDataCursor += padNeeded;
                            streamedRomfsBytes += padNeeded;
                        }
                        if (batchFill >= batchBytes) {
                            int flushed = emitter.flushFull(batchBuf, batchFill, lvl4WrittenBlocks, false);
                            lvl4WrittenBlocks += flushed / IVFC_BLOCK;
                            int rem = batchFill - flushed;
                            if (rem > 0) System.arraycopy(batchBuf, flushed, batchBuf, 0, rem);
                            batchFill = rem;
                        }

                        long fPos = 0;
                        while (fPos < rf.size) {
                            if (cancelled.get()) throw new RuntimeException("Cancelled");
                            int space = batchBytes - batchFill;
                            int take = (int) Math.min(space, rf.size - fPos);
                            byte[] slice = rf.readSlice(resolver, fPos, take);
                            System.arraycopy(slice, 0, batchBuf, batchFill, slice.length);
                            batchFill += slice.length;
                            fPos += slice.length;
                            fileDataCursor += slice.length;
                            streamedRomfsBytes += slice.length;

                            if (batchFill >= batchBytes) {
                                int flushed = emitter.flushFull(batchBuf, batchFill, lvl4WrittenBlocks, false);
                                lvl4WrittenBlocks += flushed / IVFC_BLOCK;
                                int rem = batchFill - flushed;
                                if (rem > 0) System.arraycopy(batchBuf, flushed, batchBuf, 0, rem);
                                batchFill = rem;
                                cb.onProgress(0.15 + 0.72 * ((double) streamedRomfsBytes / denomRomfs),
                                    "Calculando hashes IVFC (" + Math.round(100.0 * streamedRomfsBytes / denomRomfs) + "%)");
                            }
                        }
                    }

                    // 4-byte alignment before tail metadata
                    long tailPad = romfsDataEndAligned - fileDataCursor;
                    if (tailPad > 0) {
                        if (batchFill + tailPad > batchBytes) {
                            int flushed = emitter.flushFull(batchBuf, batchFill, lvl4WrittenBlocks, false);
                            lvl4WrittenBlocks += flushed / IVFC_BLOCK;
                            int rem = batchFill - flushed;
                            if (rem > 0) System.arraycopy(batchBuf, flushed, batchBuf, 0, rem);
                            batchFill = rem;
                        }
                        Arrays.fill(batchBuf, batchFill, batchFill + (int) tailPad, (byte) 0);
                        batchFill += (int) tailPad;
                        streamedRomfsBytes += tailPad;
                    }

                    // Feed RomFS tail metadata
                    int tailOff = 0;
                    while (tailOff < romfsTailMetaBuf.length) {
                        int take = Math.min(batchBytes - batchFill, romfsTailMetaBuf.length - tailOff);
                        System.arraycopy(romfsTailMetaBuf, tailOff, batchBuf, batchFill, take);
                        batchFill += take;
                        tailOff += take;
                        streamedRomfsBytes += take;
                        if (batchFill >= batchBytes) {
                            int flushed = emitter.flushFull(batchBuf, batchFill, lvl4WrittenBlocks, false);
                            lvl4WrittenBlocks += flushed / IVFC_BLOCK;
                            int rem = batchFill - flushed;
                            if (rem > 0) System.arraycopy(batchBuf, flushed, batchBuf, 0, rem);
                            batchFill = rem;
                        }
                    }

                    // Final flush + Level 5 IVFC padding
                    if (batchFill > 0) {
                        emitter.flushFull(batchBuf, batchFill, lvl4WrittenBlocks, true);
                    }
                    long padRem = lvl5PaddedSize - totalRomfsSize + sec1TrailingZero;
                    if (padRem > 0) {
                        byte[] padBuf = new byte[(int) Math.min(65536L, padRem)];
                        long pWritten = 0;
                        while (pWritten < padRem) {
                            int w = (int) Math.min(padBuf.length, padRem - pWritten);
                            writeChannel(outCh, padBuf, 0, w);
                            pWritten += w;
                        }
                    }

                    // Build IVFC levels 4 -> 3 -> 2 -> 1 -> 0 + masterHash
                    byte[][] levels = new byte[5][];
                    levels[4] = Arrays.copyOf(lvl4Raw, (int) ivfcLevelSizes[4]);
                    for (int l = 3; l >= 0; l--) {
                        byte[] hashed = hashSha256BlocksParallel(levels[l + 1], levels[l + 1].length, IVFC_BLOCK, pool, cancelled);
                        levels[l] = Arrays.copyOf(hashed, (int) ivfcLevelSizes[l]);
                    }
                    byte[] romfsMasterHash = sha256Single(levels[0]);
                    int fsOff = 0x400 + romfsSecIdx * 0x200;
                    System.arraycopy(romfsMasterHash, 0, plainHeader, fsOff + 0xc0, 32);

                    // Write IVFC levels 0..4 right before Level 5
                    outCh.position(sec1AbsStart);
                    for (int l = 0; l < 5; l++) {
                        writeChannel(outCh, levels[l], 0, levels[l].length);
                    }
                }

                cb.onProgress(0.90, "Calculando hashes SHA-256 dos NCAs e gerando Control/CNMT…");

                populateNca3SectionHashes(plainHeader);
                Map<String, byte[]> prodKeys = prodKeysText != null ? parseProdKeys(prodKeysText) : Collections.emptyMap();
                byte[] headerKey = prodKeys.get("header_key");
                byte[] finalProgHeader = (headerKey != null && headerKey.length >= 32)
                    ? encryptNca3Header(plainHeader, headerKey)
                    : plainHeader;

                outCh.position(progStartInNsp);
                writeChannel(outCh, finalProgHeader, 0, 0xc00);

                // Compute full SHA-256 hash of entire Program NCA (required by CNMT & NSP ContentId)
                byte[] progFullHash = out.sha256Range(progStartInNsp, progNcaSize);
                byte[] progIdBytes = Arrays.copyOf(progFullHash, 16);
                String progNcaName = bytesToHex(progIdBytes, 0, 16) + ".nca";

                // Build Control NCA (ContentType = 2) with control.nacp (and optional icons)
                List<String> ctrlNames = new ArrayList<>();
                List<byte[]> ctrlPayloads = new ArrayList<>();
                boolean hasNacp = false;
                Collections.sort(controlFiles, Comparator.comparing(c -> c.relPath));
                for (InputNode cf : controlFiles) {
                    if (cf.size <= 0 || cf.size > 4 * 1024 * 1024) continue;
                    String cname = cf.baseName;
                    byte[] bytes = cf.readSlice(resolver, 0, (int) cf.size);
                    if ("control.nacp".equalsIgnoreCase(cname)) {
                        hasNacp = true;
                        if (bytes.length != 0x4000) bytes = Arrays.copyOf(bytes, 0x4000);
                        cname = "control.nacp";
                    }
                    ctrlNames.add(cname);
                    ctrlPayloads.add(bytes);
                }
                if (!hasNacp) {
                    ctrlNames.add(0, "control.nacp");
                    ctrlPayloads.add(0, buildSynthesizedNacp(cleanSwitchTitleForNacp(rawStem), titleId));
                }
                byte[] ctrlNcaBytes = buildSmallRomfsNcaBytes(2, titleId, ctrlNames, ctrlPayloads, headerKey);
                long ctrlNcaSize = ctrlNcaBytes.length;
                byte[] ctrlFullHash = sha256Single(ctrlNcaBytes);
                byte[] ctrlIdBytes = Arrays.copyOf(ctrlFullHash, 16);
                String ctrlNcaName = bytesToHex(ctrlIdBytes, 0, 16) + ".nca";

                // Build ContentMeta (.cnmt) NCA (ContentType = 1) with full hashes, ContentIds & digest footer
                byte[] cnmtBuf = new byte[0x20 + 0x10 + (2 * 0x38) + 0x20];
                writeU64LE(cnmtBuf, 0x00, titleId);
                writeU32LE(cnmtBuf, 0x08, 0); // Version 0
                cnmtBuf[0x0c] = (byte) 0x80; // Application
                cnmtBuf[0x0d] = 0;
                writeU16LE(cnmtBuf, 0x0e, 0x10); // ExtendedHeaderSize
                writeU16LE(cnmtBuf, 0x10, 2); // ContentCount (Program + Control)
                writeU16LE(cnmtBuf, 0x12, 0); // ContentMetaCount

                long baseTitleId = titleId & 0xfffffffffffff000L;
                writeU64LE(cnmtBuf, 0x20, baseTitleId + 0x800L); // ApplicationMetaExtendedHeader.PatchId

                // ContentInfo #0: Program
                int rec0 = 0x30;
                System.arraycopy(progFullHash, 0, cnmtBuf, rec0 + 0x00, 32);
                System.arraycopy(progIdBytes, 0, cnmtBuf, rec0 + 0x20, 16);
                writeU32LE(cnmtBuf, rec0 + 0x30, progNcaSize & 0xffffffffL);
                writeU16LE(cnmtBuf, rec0 + 0x34, (int) ((progNcaSize >>> 32) & 0xffff));
                cnmtBuf[rec0 + 0x36] = 1; // Program
                cnmtBuf[rec0 + 0x37] = 0;

                // ContentInfo #1: Control
                int rec1 = 0x30 + 0x38;
                System.arraycopy(ctrlFullHash, 0, cnmtBuf, rec1 + 0x00, 32);
                System.arraycopy(ctrlIdBytes, 0, cnmtBuf, rec1 + 0x20, 16);
                writeU32LE(cnmtBuf, rec1 + 0x30, ctrlNcaSize & 0xffffffffL);
                writeU16LE(cnmtBuf, rec1 + 0x34, (int) ((ctrlNcaSize >>> 32) & 0xffff));
                cnmtBuf[rec1 + 0x36] = 3; // Control
                cnmtBuf[rec1 + 0x37] = 0;

                // Trailing 0x20 CNMT digest
                int digestOff = 0x30 + (2 * 0x38);
                MessageDigest cnmtDigestMd = MessageDigest.getInstance("SHA-256");
                cnmtDigestMd.update(cnmtBuf, 0, digestOff);
                System.arraycopy(cnmtDigestMd.digest(), 0, cnmtBuf, digestOff, 32);

                String cnmtName = String.format(Locale.ROOT, "Application_%016x.cnmt", titleId);
                byte[] cnmtNcaBytes = buildSmallPfs0NcaBytes(
                    1,
                    titleId,
                    Collections.singletonList(cnmtName),
                    Collections.singletonList(cnmtBuf),
                    headerKey
                );
                long cnmtNcaSize = cnmtNcaBytes.length;
                byte[] cnmtFullHash = sha256Single(cnmtNcaBytes);
                String cnmtNcaName = bytesToHex(cnmtFullHash, 0, 16) + ".cnmt.nca";

                outCh.position(progStartInNsp + progNcaSize);
                writeChannel(outCh, ctrlNcaBytes, 0, ctrlNcaBytes.length);
                writeChannel(outCh, cnmtNcaBytes, 0, cnmtNcaBytes.length);

                // Write final NSP PFS0 header at offset 0
                byte[] nspHdr = buildAlignedPfs0Header(
                    Arrays.asList(progNcaName, ctrlNcaName, cnmtNcaName),
                    Arrays.asList(progNcaSize, ctrlNcaSize, cnmtNcaSize)
                );
                outCh.position(0);
                writeChannel(outCh, nspHdr, 0, nspHdr.length);

                cb.onProgress(1.0, "Concluído!");
                return new JSONObject()
                    .put("savedPath", out.commit())
                    .put("outputName", out.getFilename())
                    .put("entryCount", exefsFiles.size() + romfsFiles.size())
                    .toString();
            }
        } finally {
            pool.shutdownNow();
        }
    }
}
