package com.yasome.final_rom;

import android.content.ContentResolver;
import android.content.Context;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.FileInputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.Adler32;
import java.util.zip.CRC32;

public final class FinalRomPatcherEngine {

    private static final int STREAM_BUF_BYTES = 2 * 1024 * 1024; // 2 MiB streaming buffer

    public interface ProgressCallback {
        void onProgress(double fraction, String message);
    }

    private static final class CheckItem {
        final String label;
        final String outcome;
        CheckItem(String label, String outcome) {
            this.label = label;
            this.outcome = outcome;
        }
    }

    private static final int[][] DEFAULT_VCD_TABLE = buildDefaultVcdTable();

    private static int[][] buildDefaultVcdTable() {
        List<int[]> t = new ArrayList<>(256);
        t.add(new int[]{2, 0, 0, 0, 0, 0}); // 0: RUN size=0
        for (int s = 0; s <= 17; s++) t.add(new int[]{1, s, 0, 0, 0, 0}); // 1..18: ADD
        for (int mode = 0; mode <= 8; mode++) {
            t.add(new int[]{3, 0, mode, 0, 0, 0});
            for (int s = 4; s <= 18; s++) t.add(new int[]{3, s, mode, 0, 0, 0});
        }
        for (int mode = 0; mode <= 5; mode++) {
            for (int s1 = 1; s1 <= 4; s1++) {
                for (int s2 = 4; s2 <= 6; s2++) {
                    t.add(new int[]{1, s1, 0, 3, s2, mode});
                }
            }
        }
        for (int mode = 6; mode <= 8; mode++) {
            for (int s2 = 4; s2 <= 6; s2++) t.add(new int[]{1, 1, 0, 3, s2, mode});
        }
        for (int mode = 0; mode <= 8; mode++) {
            t.add(new int[]{3, 4, mode, 1, 1, 0});
        }
        return t.toArray(new int[0][]);
    }

    private static String getExt(String name) {
        if (name == null) return "";
        int dot = name.lastIndexOf('.');
        return dot == -1 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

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

    private static boolean startsWithAscii(byte[] b, String ascii) {
        if (b.length < ascii.length()) return false;
        for (int i = 0; i < ascii.length(); i++) {
            if ((b[i] & 0xff) != ascii.charAt(i)) return false;
        }
        return true;
    }

    private static byte[] readAllBytes(FileChannel ch) throws IOException {
        long sz = ch.size();
        if (sz > 256L * 1024L * 1024L) {
            throw new IOException("Patch file exceeds 256 MiB memory limit.");
        }
        int len = (int) sz;
        byte[] buf = new byte[len];
        ByteBuffer bb = ByteBuffer.wrap(buf);
        long pos = 0;
        while (bb.hasRemaining()) {
            int n = ch.read(bb, pos);
            if (n <= 0) break;
            pos += n;
        }
        return buf;
    }

    private static byte[] readChannelSlice(FileChannel ch, long offset, int length) throws IOException {
        if (length <= 0) return new byte[0];
        long sz = ch.size();
        if (offset < 0 || offset >= sz) return new byte[0];
        int actual = (int) Math.min(length, sz - offset);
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

    private static void writeAt(FileChannel ch, long offset, byte[] data, int off, int len) throws IOException {
        if (len <= 0) return;
        ByteBuffer bb = ByteBuffer.wrap(data, off, len);
        long pos = offset;
        while (bb.hasRemaining()) {
            int n = ch.write(bb, pos);
            if (n <= 0) break;
            pos += n;
        }
    }

    private static void fillAt(FileChannel ch, long offset, long length, byte value) throws IOException {
        if (length <= 0) return;
        int chunkLen = (int) Math.min(65536, length);
        byte[] buf = new byte[chunkLen];
        Arrays.fill(buf, value);
        long pos = offset;
        long rem = length;
        while (rem > 0) {
            int take = (int) Math.min(chunkLen, rem);
            writeAt(ch, pos, buf, 0, take);
            pos += take;
            rem -= take;
        }
    }

    private static void copyChannel(FileChannel src, FileChannel dst, AtomicBoolean cancelled, ProgressCallback cb, double baseFrac, double spanFrac, String label) throws IOException {
        long total = src.size();
        byte[] buf = new byte[STREAM_BUF_BYTES];
        long pos = 0;
        while (pos < total) {
            if (cancelled != null && cancelled.get()) throw new RuntimeException("Cancelled");
            int take = (int) Math.min(buf.length, total - pos);
            ByteBuffer rbb = ByteBuffer.wrap(buf, 0, take);
            long rPos = pos;
            while (rbb.hasRemaining()) {
                int n = src.read(rbb, rPos);
                if (n <= 0) break;
                rPos += n;
            }
            int read = (int) (rPos - pos);
            if (read <= 0) break;
            writeAt(dst, pos, buf, 0, read);
            pos += read;
            if (cb != null && total > 0) {
                cb.onProgress(baseFrac + ((double) pos / total) * spanFrac, label);
            }
        }
    }

    private static void copyChannelRange(FileChannel src, long srcOff, FileChannel dst, long dstOff, long length) throws IOException {
        byte[] buf = new byte[(int) Math.min(STREAM_BUF_BYTES, Math.max(4096, length))];
        long rem = length;
        long sPos = srcOff;
        long dPos = dstOff;
        while (rem > 0) {
            int take = (int) Math.min(buf.length, rem);
            byte[] slice = readChannelSlice(src, sPos, take);
            if (slice.length == 0) break;
            writeAt(dst, dPos, slice, 0, slice.length);
            sPos += slice.length;
            dPos += slice.length;
            rem -= slice.length;
        }
    }

    private static long crc32Bytes(byte[] data, int off, int len) {
        CRC32 crc = new CRC32();
        crc.update(data, off, len);
        return crc.getValue();
    }

    private static long crc32Channel(FileChannel ch, long length) throws IOException {
        CRC32 crc = new CRC32();
        byte[] buf = new byte[STREAM_BUF_BYTES];
        long pos = 0;
        long total = Math.min(length, ch.size());
        while (pos < total) {
            int take = (int) Math.min(buf.length, total - pos);
            ByteBuffer bb = ByteBuffer.wrap(buf, 0, take);
            int got = 0;
            while (bb.hasRemaining()) {
                int n = ch.read(bb, pos + got);
                if (n <= 0) break;
                got += n;
            }
            if (got <= 0) break;
            crc.update(buf, 0, got);
            pos += got;
        }
        return crc.getValue();
    }

    private static int crc16Calculate(byte[] bytes, int len) {
        int crc = 0;
        for (int i = 0; i < len; i++) {
            crc ^= (bytes[i] & 0xff) << 8;
            for (int b = 0; b < 8; b++) {
                if ((crc & 0x8000) != 0) crc = ((crc << 1) ^ 0x1021) & 0xffff;
                else crc = (crc << 1) & 0xffff;
            }
        }
        return crc & 0xffff;
    }

    private static Long extractJmpExpectedCrc(String text) {
        String[] lines = text.split("\\r?\\n");
        Pattern pat = Pattern.compile("\\{([0-9a-fA-F]{8})\\}");
        for (String raw : lines) {
            String t = raw.trim();
            if (t.isEmpty() || t.startsWith("#")) continue;
            if (t.toLowerCase(Locale.ROOT).matches("^version\\s*=.*")) {
                Matcher m = pat.matcher(t);
                if (m.find()) {
                    return Long.parseLong(m.group(1), 16) & 0xffffffffL;
                }
            }
        }
        return null;
    }

    public static String verifyPatchCompatibility(Context ctx, Uri patchUri, String patchName, Uri romUri) {
        String ext = getExt(patchName);
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor pPfd = resolver.openFileDescriptor(patchUri, "r");
             FileInputStream pFis = new FileInputStream(pPfd.getFileDescriptor());
             FileChannel pCh = pFis.getChannel();
             ParcelFileDescriptor rPfd = resolver.openFileDescriptor(romUri, "r");
             FileInputStream rFis = new FileInputStream(rPfd.getFileDescriptor());
             FileChannel rCh = rFis.getChannel()) {

            long patchSize = pCh.size();
            long romSize = rCh.size();

            if ("bps".equals(ext) || "ups".equals(ext)) {
                if (patchSize < 12) return "unverifiable";
                byte[] tail = readChannelSlice(pCh, patchSize - 12, 4);
                long expectedCrc = readU32LE(tail, 0);
                long actualCrc = crc32Channel(rCh, romSize);
                return actualCrc == expectedCrc ? "compatible" : "incompatible";
            }
            if ("ppf".equals(ext)) {
                if (patchSize < 61) return "unverifiable";
                byte[] magic = readChannelSlice(pCh, 0, 5);
                if (magic.length < 5 || magic[0] != 'P' || magic[1] != 'P' || magic[2] != 'F') return "unverifiable";
                int ver = (magic[3] & 0xff) - '0';
                if (ver == 2) {
                    byte[] hdr = readChannelSlice(pCh, 56, 1028);
                    if (hdr.length < 1028) return "unverifiable";
                    long expSize = readU32LE(hdr, 0);
                    if (expSize != romSize) return "incompatible";
                    byte[] patchBlock = Arrays.copyOfRange(hdr, 4, 1028);
                    byte[] romBlock = readChannelSlice(rCh, 0x9320, 1024);
                    return (romBlock.length == 1024 && Arrays.equals(patchBlock, romBlock)) ? "compatible" : "incompatible";
                } else if (ver == 3) {
                    byte[] flags = readChannelSlice(pCh, 56, 2);
                    if (flags.length < 2) return "unverifiable";
                    if (flags[1] == 0x01) {
                        byte[] patchBlock = readChannelSlice(pCh, 60, 1024);
                        long off = flags[0] == 0x01 ? 0x80a0L : 0x9320L;
                        byte[] romBlock = readChannelSlice(rCh, off, 1024);
                        if (patchBlock.length == 1024 && romBlock.length == 1024) {
                            return Arrays.equals(patchBlock, romBlock) ? "compatible" : "incompatible";
                        }
                    }
                }
            }
            if ("jmp".equals(ext)) {
                byte[] head = readChannelSlice(pCh, 0, (int) Math.min(patchSize, 8192));
                String text = new String(head, StandardCharsets.UTF_8);
                Long expectedCrc = extractJmpExpectedCrc(text);
                if (expectedCrc != null) {
                    long actualCrc = crc32Channel(rCh, romSize);
                    return actualCrc == expectedCrc ? "compatible" : "incompatible";
                }
            }
        } catch (Exception ignored) {
        }
        return "unverifiable";
    }

    public static String applyPatch(
        Context ctx,
        Uri romUri,
        Uri patchUri,
        String patchName,
        boolean ignoreChecksum,
        FinalRomNativeOutput out,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        String ext = getExt(patchName);
        ContentResolver resolver = ctx.getContentResolver();

        try (ParcelFileDescriptor rPfd = resolver.openFileDescriptor(romUri, "r");
             FileInputStream rFis = new FileInputStream(rPfd.getFileDescriptor());
             FileChannel romCh = rFis.getChannel();
             ParcelFileDescriptor pPfd = resolver.openFileDescriptor(patchUri, "r");
             FileInputStream pFis = new FileInputStream(pPfd.getFileDescriptor());
             FileChannel patchCh = pFis.getChannel()) {

            byte[] patch = readAllBytes(patchCh);
            FileChannel outCh = out.getChannel();
            String format;
            List<CheckItem> checks = new ArrayList<>();

            switch (ext) {
                case "ips":
                case "ips32":
                    format = applyIps(patch, romCh, outCh, null, cancelled, cb);
                    break;
                case "ebp":
                    format = applyIps(patch, romCh, outCh, "EBP", cancelled, cb);
                    break;
                case "bps":
                    format = "BPS";
                    applyBps(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
                    break;
                case "ups":
                    format = "UPS";
                    applyUps(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
                    break;
                case "ppf":
                    format = "PPF";
                    applyPpf(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
                    break;
                case "aps":
                    format = "APS";
                    applyAps(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
                    break;
                case "dps":
                    format = "DPS";
                    applyDps(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
                    break;
                case "jmp":
                    format = "JMP";
                    applyJmp(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
                    break;
                case "xdelta":
                case "xdelta3":
                case "xd":
                case "vcdiff":
                    format = "xdelta";
                    applyXdelta(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
                    break;
                default:
                    throw new IllegalArgumentException("Unsupported patch format: ." + ext);
            }

            JSONObject report = new JSONObject();
            report.put("format", format);
            JSONArray arr = new JSONArray();
            for (CheckItem c : checks) {
                arr.put(new JSONObject().put("label", c.label).put("outcome", c.outcome));
            }
            report.put("checks", arr);
            cb.onProgress(1.0, "Concluído!");
            return report.toString();
        }
    }

    // -----------------------------------------------------------------------
    // IPS / IPS32 / EBP
    // -----------------------------------------------------------------------

    private static String applyIps(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        String formatOverride,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (patch.length < 14) throw new IllegalArgumentException("Patch file is too small or corrupted.");
        boolean isIps32 = startsWithAscii(patch, "IPS32");
        boolean isIps = startsWithAscii(patch, "PATCH");
        if (!isIps32 && !isIps) {
            throw new IllegalArgumentException("EBP".equals(formatOverride) ? "Not a valid EBP patch." : "Not a valid IPS patch.");
        }
        String format = formatOverride != null ? formatOverride : (isIps32 ? "IPS32" : "IPS");
        copyChannel(romCh, outCh, cancelled, cb, 0.0, 0.75, "Copiando ROM base…");
        long outLen = romCh.size();

        int pos = 5;
        long eofMarker = isIps32 ? 0x45454f46L : 0x454f46L;
        int offsetBytes = isIps32 ? 4 : 3;

        while (pos + offsetBytes <= patch.length) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            long offset = 0;
            for (int i = 0; i < offsetBytes; i++) {
                offset = (offset * 256L) + (patch[pos++] & 0xffL);
            }
            if (offset == eofMarker) {
                if (pos + offsetBytes <= patch.length) {
                    long truncSize = 0;
                    for (int i = 0; i < offsetBytes; i++) {
                        truncSize = (truncSize * 256L) + (patch[pos++] & 0xffL);
                    }
                    if (truncSize > outLen) {
                        fillAt(outCh, outLen, truncSize - outLen, (byte) 0);
                    }
                    outCh.truncate(truncSize);
                }
                break;
            }
            if (pos + 2 > patch.length) break;
            int size = ((patch[pos] & 0xff) << 8) | (patch[pos + 1] & 0xff);
            pos += 2;
            if (size == 0) {
                if (pos + 3 > patch.length) break;
                int rleSize = ((patch[pos] & 0xff) << 8) | (patch[pos + 1] & 0xff);
                byte val = patch[pos + 2];
                pos += 3;
                fillAt(outCh, offset, rleSize, val);
                if (offset + rleSize > outLen) outLen = offset + rleSize;
            } else {
                if (pos + size > patch.length) size = patch.length - pos;
                writeAt(outCh, offset, patch, pos, size);
                if (offset + size > outLen) outLen = offset + size;
                pos += size;
            }
            cb.onProgress(0.75 + 0.24 * ((double) pos / patch.length), "Aplicando registros…");
        }
        return format;
    }

    // -----------------------------------------------------------------------
    // BPS (streaming buffered I/O for arbitrarily large ROMs)
    // -----------------------------------------------------------------------

    private static final class BpsCursor {
        final byte[] data;
        int pos;
        BpsCursor(byte[] d, int p) { data = d; pos = p; }
        long decode() {
            long offset = 0;
            long shift = 1;
            while (true) {
                if (pos >= data.length) throw new IllegalArgumentException("Unexpected end of BPS/UPS stream.");
                int x = data[pos++] & 0xff;
                offset += (x & 0x7fL) * shift;
                if ((x & 0x80) != 0) break;
                shift *= 128L;
                offset += shift;
            }
            return offset;
        }
    }

    private static final class BufferedTargetStream {
        final FileChannel outCh;
        final byte[] writeBuf = new byte[STREAM_BUF_BYTES];
        long flushedLen = 0;
        int bufPos = 0;
        final CRC32 crc = new CRC32();

        BufferedTargetStream(FileChannel outCh) {
            this.outCh = outCh;
        }

        long totalWritten() {
            return flushedLen + bufPos;
        }

        void flush() throws IOException {
            if (bufPos > 0) {
                writeAt(outCh, flushedLen, writeBuf, 0, bufPos);
                flushedLen += bufPos;
                bufPos = 0;
            }
        }

        void writeByte(byte b) throws IOException {
            writeBuf[bufPos++] = b;
            crc.update(b & 0xff);
            if (bufPos == writeBuf.length) flush();
        }

        void writeBytes(byte[] src, int off, int len) throws IOException {
            int rem = len;
            int sOff = off;
            while (rem > 0) {
                int space = writeBuf.length - bufPos;
                int take = Math.min(space, rem);
                System.arraycopy(src, sOff, writeBuf, bufPos, take);
                crc.update(src, sOff, take);
                bufPos += take;
                sOff += take;
                rem -= take;
                if (bufPos == writeBuf.length) flush();
            }
        }

        byte readAt(long offset) throws IOException {
            if (offset >= flushedLen) {
                return writeBuf[(int) (offset - flushedLen)];
            }
            byte[] single = readChannelSlice(outCh, offset, 1);
            return single.length > 0 ? single[0] : 0;
        }

        void readSlice(long offset, byte[] dst, int len) throws IOException {
            if (offset >= flushedLen) {
                System.arraycopy(writeBuf, (int) (offset - flushedLen), dst, 0, len);
                return;
            }
            if (offset + len <= flushedLen) {
                byte[] s = readChannelSlice(outCh, offset, len);
                System.arraycopy(s, 0, dst, 0, Math.min(s.length, len));
                return;
            }
            int fromDisk = (int) (flushedLen - offset);
            byte[] s = readChannelSlice(outCh, offset, fromDisk);
            System.arraycopy(s, 0, dst, 0, Math.min(s.length, fromDisk));
            int fromBuf = len - fromDisk;
            System.arraycopy(writeBuf, 0, dst, fromDisk, fromBuf);
        }
    }

    private static void applyBps(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (patch.length < 19) throw new IllegalArgumentException("Patch file is too small or corrupted.");
        if (!startsWithAscii(patch, "BPS1")) throw new IllegalArgumentException("Not a valid BPS patch.");

        long sourceCrc = readU32LE(patch, patch.length - 12);
        long targetCrc = readU32LE(patch, patch.length - 8);
        long patchCrc = readU32LE(patch, patch.length - 4);

        if (!ignoreChecksum) {
            cb.onProgress(0.05, "Verificando checksum BPS…");
            if (crc32Bytes(patch, 0, patch.length - 4) != patchCrc) {
                throw new IllegalArgumentException("Patch file is corrupted (CRC mismatch).");
            }
            if (crc32Channel(romCh, romCh.size()) != sourceCrc) {
                throw new IllegalArgumentException("ROM is not compatible with this patch.");
            }
        }

        BpsCursor cur = new BpsCursor(patch, 4);
        cur.decode(); // source size
        long targetSize = cur.decode();
        int metaSize = (int) cur.decode();
        cur.pos += metaSize;

        BufferedTargetStream target = new BufferedTargetStream(outCh);
        long outputPos = 0;
        long romRelOffset = 0;
        long outRelOffset = 0;
        byte[] copyTmp = new byte[65536];

        while (cur.pos < patch.length - 12) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            long raw = cur.decode();
            int mode = (int) (raw & 3L);
            long length = (raw / 4L) + 1L;

            if (mode == 0) {
                long rem = length;
                long rPos = outputPos;
                while (rem > 0) {
                    int take = (int) Math.min(copyTmp.length, rem);
                    byte[] slice = readChannelSlice(romCh, rPos, take);
                    if (slice.length > 0) target.writeBytes(slice, 0, slice.length);
                    if (slice.length < take) {
                        for (int z = slice.length; z < take; z++) target.writeByte((byte) 0);
                    }
                    rPos += take;
                    rem -= take;
                }
                outputPos += length;
            } else if (mode == 1) {
                int len = (int) length;
                target.writeBytes(patch, cur.pos, len);
                cur.pos += len;
                outputPos += len;
            } else if (mode == 2) {
                long offRaw = cur.decode();
                long delta = ((offRaw & 1L) != 0 ? -1L : 1L) * (offRaw / 2L);
                romRelOffset += delta;
                long rem = length;
                while (rem > 0) {
                    int take = (int) Math.min(copyTmp.length, rem);
                    byte[] slice = readChannelSlice(romCh, romRelOffset, take);
                    if (slice.length > 0) target.writeBytes(slice, 0, slice.length);
                    if (slice.length < take) {
                        for (int z = slice.length; z < take; z++) target.writeByte((byte) 0);
                    }
                    romRelOffset += take;
                    rem -= take;
                }
                outputPos += length;
            } else {
                long offRaw = cur.decode();
                long delta = ((offRaw & 1L) != 0 ? -1L : 1L) * (offRaw / 2L);
                outRelOffset += delta;
                if (outRelOffset + length <= outputPos && length <= copyTmp.length) {
                    target.readSlice(outRelOffset, copyTmp, (int) length);
                    target.writeBytes(copyTmp, 0, (int) length);
                    outRelOffset += length;
                    outputPos += length;
                } else {
                    for (long k = 0; k < length; k++) {
                        byte b = target.readAt(outRelOffset++);
                        target.writeByte(b);
                        outputPos++;
                    }
                }
            }
            if (targetSize > 0) {
                cb.onProgress(0.10 + 0.89 * ((double) outputPos / targetSize), "Aplicando BPS…");
            }
        }

        target.flush();
        if (!ignoreChecksum && target.crc.getValue() != targetCrc) {
            throw new IllegalArgumentException("Wrong checksum after patching.");
        }

        String outcome = ignoreChecksum ? "skipped" : "passed";
        checks.add(new CheckItem("Patch (CRC32)", outcome));
        checks.add(new CheckItem("Source ROM (CRC32)", outcome));
        checks.add(new CheckItem("Output (CRC32)", outcome));
    }

    // -----------------------------------------------------------------------
    // UPS
    // -----------------------------------------------------------------------

    private static void applyUps(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (patch.length < 18) throw new IllegalArgumentException("Patch file is too small or corrupted.");
        if (!startsWithAscii(patch, "UPS1")) throw new IllegalArgumentException("Not a valid UPS patch.");

        int len = patch.length;
        long inputCrc = readU32LE(patch, len - 12);
        long outputCrc = readU32LE(patch, len - 8);
        long patchCrc = readU32LE(patch, len - 4);

        if (!ignoreChecksum) {
            cb.onProgress(0.05, "Verificando checksum UPS…");
            if (crc32Bytes(patch, 0, len - 4) != patchCrc) {
                throw new IllegalArgumentException("Patch file is corrupted (CRC mismatch).");
            }
        }

        BpsCursor cur = new BpsCursor(patch, 4);
        long xSize = cur.decode();
        long ySize = cur.decode();
        long romLen = romCh.size();
        long realRomCrc = ignoreChecksum ? inputCrc : crc32Channel(romCh, romLen);

        if (romLen == xSize && realRomCrc == inputCrc) {
            // forward
        } else if (romLen == ySize && realRomCrc == outputCrc) {
            long tmpSize = xSize; xSize = ySize; ySize = tmpSize;
            long tmpCrc = inputCrc; inputCrc = outputCrc; outputCrc = tmpCrc;
        } else if (!ignoreChecksum) {
            throw new IllegalArgumentException("ROM is not compatible with this patch.");
        }

        BufferedTargetStream target = new BufferedTargetStream(outCh);
        long outPos = 0;
        long romCursor = 0;
        long offset = 0;

        while (cur.pos < len - 12) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            offset += cur.decode();
            if (offset > ySize) continue;
            long copyLen = offset - outPos;
            if (copyLen > 0) {
                long avail = Math.max(0L, romLen - romCursor);
                long copyDisk = Math.min(copyLen, avail);
                byte[] buf = new byte[65536];
                long rem = copyDisk;
                while (rem > 0) {
                    int take = (int) Math.min(buf.length, rem);
                    byte[] s = readChannelSlice(romCh, romCursor, take);
                    if (s.length > 0) {
                        target.writeBytes(s, 0, s.length);
                        romCursor += s.length;
                        rem -= s.length;
                    } else break;
                }
                long zeros = copyLen - copyDisk;
                while (zeros > 0) {
                    target.writeByte((byte) 0);
                    zeros--;
                }
                outPos = offset;
            }
            for (long i = offset; i < ySize; i++) {
                int x = patch[cur.pos++] & 0xff;
                offset++;
                if (x == 0x00) break;
                int y = 0;
                if (i < xSize && romCursor < romLen) {
                    byte[] rb = readChannelSlice(romCh, romCursor, 1);
                    y = rb.length > 0 ? (rb[0] & 0xff) : 0;
                    romCursor++;
                } else if (i < xSize) {
                    romCursor++;
                }
                target.writeByte((byte) ((x ^ y) & 0xff));
                outPos++;
            }
            if (ySize > 0) {
                cb.onProgress(0.10 + 0.88 * ((double) outPos / ySize), "Aplicando UPS…");
            }
        }

        long tail = ySize - outPos;
        if (tail > 0) {
            long avail = Math.max(0L, romLen - romCursor);
            long n = Math.min(tail, avail);
            long rem = n;
            while (rem > 0) {
                int take = (int) Math.min(65536, rem);
                byte[] s = readChannelSlice(romCh, romCursor, take);
                if (s.length > 0) {
                    target.writeBytes(s, 0, s.length);
                    romCursor += s.length;
                    rem -= s.length;
                } else break;
            }
            long zeros = tail - n;
            while (zeros > 0) {
                target.writeByte((byte) 0);
                zeros--;
            }
        }

        target.flush();
        if (!ignoreChecksum && target.crc.getValue() != outputCrc) {
            throw new IllegalArgumentException("Wrong checksum after patching.");
        }

        String outcome = ignoreChecksum ? "skipped" : "passed";
        checks.add(new CheckItem("Patch (CRC32)", outcome));
        checks.add(new CheckItem("Source ROM (CRC32)", outcome));
        checks.add(new CheckItem("Output (CRC32)", outcome));
    }

    // -----------------------------------------------------------------------
    // PPF (v1, v2, v3)
    // -----------------------------------------------------------------------

    private static int getPpfSizeFileId(byte[] patch, int ver) {
        int off = ver == 2 ? patch.length - 8 : patch.length - 6;
        if (off < 0 || off + 4 > patch.length) return 0;
        if (patch[off] != 0x2e || patch[off + 1] != 0x44 || patch[off + 2] != 0x49 || patch[off + 3] != 0x5a) return 0;
        long size = ver == 2 ? readU32LE(patch, patch.length - 4) : readU16LE(patch, patch.length - 2);
        return (int) Math.min(size, 3072L);
    }

    private static void applyPpf(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (patch.length < 61) throw new IllegalArgumentException("Patch file is too small or corrupted.");
        if (!startsWithAscii(patch, "PPF")) throw new IllegalArgumentException("Not a valid PPF patch.");
        int ver = (patch[3] & 0xff) - '0';
        if (ver < 1 || ver > 3) throw new IllegalArgumentException("Not a valid PPF patch.");

        long romSize = romCh.size();
        if (ver == 2) {
            long expSize = readU32LE(patch, 56);
            if (!ignoreChecksum && expSize != romSize) {
                throw new IllegalArgumentException("ROM is not compatible with this patch.");
            }
            byte[] patchBlock = Arrays.copyOfRange(patch, 60, 1084);
            byte[] romBlock = readChannelSlice(romCh, 0x9320, 1024);
            if (!ignoreChecksum && !Arrays.equals(patchBlock, romBlock)) {
                throw new IllegalArgumentException("ROM is not compatible with this patch.");
            }
            String outcome = ignoreChecksum ? "skipped" : "passed";
            checks.add(new CheckItem("ROM size", outcome));
            checks.add(new CheckItem("ROM data block", outcome));
        } else if (ver == 3) {
            int imageType = patch[56] & 0xff;
            int blockCheck = patch[57] & 0xff;
            if (blockCheck == 0x01) {
                byte[] patchBlock = Arrays.copyOfRange(patch, 60, 1084);
                long off = imageType == 0x01 ? 0x80a0L : 0x9320L;
                byte[] romBlock = readChannelSlice(romCh, off, 1024);
                if (!ignoreChecksum && !Arrays.equals(patchBlock, romBlock)) {
                    throw new IllegalArgumentException("ROM is not compatible with this patch.");
                }
                checks.add(new CheckItem("ROM data block", ignoreChecksum ? "skipped" : "passed"));
            }
        }

        copyChannel(romCh, outCh, cancelled, cb, 0.0, 0.75, "Copiando imagem base…");

        if (ver == 1) {
            int pos = 56;
            while (pos + 5 <= patch.length) {
                long offset = readU32LE(patch, pos);
                int chunkSize = patch[pos + 4] & 0xff;
                pos += 5;
                if (chunkSize <= 0 || pos + chunkSize > patch.length) break;
                writeAt(outCh, offset, patch, pos, chunkSize);
                pos += chunkSize;
            }
        } else if (ver == 2) {
            int dataEnd = patch.length;
            int fid = getPpfSizeFileId(patch, 2);
            if (fid > 0) dataEnd -= 18 + fid + 16 + 4;
            int pos = 1084;
            while (pos + 5 <= dataEnd) {
                long offset = readU32LE(patch, pos);
                int chunkSize = patch[pos + 4] & 0xff;
                pos += 5;
                if (chunkSize <= 0 || pos + chunkSize > dataEnd) break;
                writeAt(outCh, offset, patch, pos, chunkSize);
                pos += chunkSize;
            }
        } else {
            int blockCheck = patch[57] & 0xff;
            int undo = patch[58] & 0xff;
            int dataEnd = patch.length;
            int fid = getPpfSizeFileId(patch, 3);
            if (fid > 0) dataEnd -= 18 + fid + 16 + 2;
            int pos = blockCheck == 0x01 ? 1084 : 60;
            while (pos + 9 <= dataEnd) {
                long offset = readU64LE(patch, pos);
                int chunkSize = patch[pos + 8] & 0xff;
                pos += 9;
                if (chunkSize <= 0 || pos + chunkSize > dataEnd) break;
                writeAt(outCh, offset, patch, pos, chunkSize);
                pos += chunkSize;
                if (undo == 0x01) pos += chunkSize;
            }
        }
    }

    // -----------------------------------------------------------------------
    // APS (N64 & GBA)
    // -----------------------------------------------------------------------

    private static void applyAps(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (startsWithAscii(patch, "APS10")) {
            applyApsN64(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
            return;
        }
        if (startsWithAscii(patch, "APS1")) {
            applyApsGba(patch, romCh, outCh, ignoreChecksum, checks, cancelled, cb);
            return;
        }
        throw new IllegalArgumentException("Not a valid APS patch.");
    }

    private static void applyApsGba(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        copyChannel(romCh, outCh, cancelled, cb, 0.0, 0.5, "Copiando ROM…");
        int pos = 4;
        long fileSize1 = readU32LE(patch, pos);
        long fileSize2 = readU32LE(patch, pos + 4);
        pos += 8;

        boolean isOrig = false;
        boolean isMod = false;
        int chunkSize = 65536;
        byte[] buf = new byte[chunkSize];

        while (pos < patch.length) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            if (pos + 8 + chunkSize > patch.length) throw new IllegalArgumentException("Not a valid APS patch.");
            long offset = readU32LE(patch, pos);
            int crc1 = readU16LE(patch, pos + 4);
            int crc2 = readU16LE(patch, pos + 6);
            pos += 8;

            Arrays.fill(buf, (byte) 0);
            byte[] slice = readChannelSlice(outCh, offset, chunkSize);
            System.arraycopy(slice, 0, buf, 0, slice.length);
            int crc = crc16Calculate(buf, chunkSize);
            for (int i = 0; i < chunkSize; i++) {
                buf[i] ^= patch[pos + i];
            }
            pos += chunkSize;

            if (crc == crc1) isOrig = true;
            else if (crc == crc2) isMod = true;
            else if (!ignoreChecksum) throw new IllegalArgumentException("ROM is not compatible with this patch.");
            if (isOrig && isMod) throw new IllegalArgumentException("Not a valid APS patch.");

            writeAt(outCh, offset, buf, 0, chunkSize);
        }

        if (isOrig) outCh.truncate(fileSize2);
        else if (isMod) outCh.truncate(fileSize1);
        checks.add(new CheckItem("ROM (CRC16)", ignoreChecksum ? "skipped" : "passed"));
    }

    private static void applyApsN64(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        int pos = 5;
        int patchType = patch[pos++] & 0xff;
        int encoding = patch[pos++] & 0xff;
        if ((patchType != 0 && patchType != 1) || encoding != 0) throw new IllegalArgumentException("Not a valid APS patch.");
        pos += 50;

        boolean validatesHeader = false;
        if (patchType == 1) {
            validatesHeader = true;
            int endianness = patch[pos] & 0xff;
            int cartId = ((patch[pos + 1] & 0xff) << 8) | (patch[pos + 2] & 0xff);
            int country = patch[pos + 3] & 0xff;
            byte[] crc = Arrays.copyOfRange(patch, pos + 4, pos + 12);
            pos += 17;

            if (!ignoreChecksum) {
                byte[] romHdr = readChannelSlice(romCh, 0, 0x40);
                if (romHdr.length < 0x40) throw new IllegalArgumentException("ROM is not compatible with this patch.");
                if ((endianness == 1 && (romHdr[0] & 0xff) != 0x80) || (endianness == 0 && (romHdr[0] & 0xff) != 0x37)) {
                    throw new IllegalArgumentException("ROM is not compatible with this patch.");
                }
                int romCartId = endianness == 1
                    ? ((romHdr[0x3c] & 0xff) << 8) | (romHdr[0x3d] & 0xff)
                    : (romHdr[0x3c] & 0xff) | ((romHdr[0x3d] & 0xff) << 8);
                if (cartId != romCartId) throw new IllegalArgumentException("ROM is not compatible with this patch.");
                int romCountry = (endianness == 0 ? romHdr[0x3f] : romHdr[0x3e]) & 0xff;
                if (country != romCountry) throw new IllegalArgumentException("ROM is not compatible with this patch.");
                byte[] romCrc = Arrays.copyOfRange(romHdr, 0x10, 0x18);
                if (endianness == 0) {
                    for (int i = 0; i < romCrc.length; i += 2) {
                        byte tmp = romCrc[i]; romCrc[i] = romCrc[i + 1]; romCrc[i + 1] = tmp;
                    }
                }
                if (!Arrays.equals(crc, romCrc)) throw new IllegalArgumentException("ROM is not compatible with this patch.");
            }
        }

        long outSize = readU32LE(patch, pos);
        pos += 4;
        copyChannel(romCh, outCh, cancelled, cb, 0.0, 0.7, "Copiando ROM…");

        while (pos + 5 <= patch.length) {
            long offset = readU32LE(patch, pos);
            pos += 4;
            int size = patch[pos++] & 0xff;
            if (size != 0) {
                writeAt(outCh, offset, patch, pos, size);
                pos += size;
            } else {
                byte val = patch[pos++];
                int rleLen = patch[pos++] & 0xff;
                fillAt(outCh, offset, rleLen, val);
            }
        }
        if (outCh.size() < outSize) fillAt(outCh, outCh.size(), outSize - outCh.size(), (byte) 0);
        outCh.truncate(outSize);
        if (validatesHeader) checks.add(new CheckItem("ROM header", ignoreChecksum ? "skipped" : "passed"));
    }

    // -----------------------------------------------------------------------
    // DPS
    // -----------------------------------------------------------------------

    private static void applyDps(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (patch.length < 198) throw new IllegalArgumentException("Patch file is too small or corrupted.");
        if ((patch[193] & 0xff) != 1) throw new IllegalArgumentException("Not a valid DPS patch.");
        if (!ignoreChecksum && readU32LE(patch, 194) != romCh.size()) {
            throw new IllegalArgumentException("ROM is not compatible with this patch.");
        }
        int pos = 198;
        while (pos + 5 <= patch.length) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            int mode = patch[pos] & 0xff;
            long offset = readU32LE(patch, pos + 1);
            pos += 5;
            if (mode == 0) {
                long srcOffset = readU32LE(patch, pos);
                long length = readU32LE(patch, pos + 4);
                pos += 8;
                copyChannelRange(romCh, srcOffset, outCh, offset, length);
            } else if (mode == 1) {
                int length = (int) readU32LE(patch, pos);
                pos += 4;
                writeAt(outCh, offset, patch, pos, length);
                pos += length;
            }
            cb.onProgress(0.1 + 0.89 * ((double) pos / patch.length), "Aplicando DPS…");
        }
        checks.add(new CheckItem("ROM size", ignoreChecksum ? "skipped" : "passed"));
    }

    // -----------------------------------------------------------------------
    // JMP (Jay's Magic Patch) with streaming pattern scan
    // -----------------------------------------------------------------------

    private static final class HexPat {
        final boolean[] wildcard;
        final byte[] value;
        HexPat(int len) { wildcard = new boolean[len]; value = new byte[len]; }
    }

    private static HexPat parseHexPattern(String hexStr, int lineNo) {
        String compact = hexStr.replaceAll("\\s+", "");
        if (compact.isEmpty() || compact.length() % 2 != 0) {
            throw new IllegalArgumentException("Invalid hex data in JMP patch (line " + lineNo + ").");
        }
        int n = compact.length() / 2;
        HexPat p = new HexPat(n);
        for (int i = 0; i < compact.length(); i += 2) {
            String pair = compact.substring(i, i + 2);
            if ("??".equals(pair) || "**".equals(pair)) {
                p.wildcard[i >> 1] = true;
            } else {
                try {
                    p.value[i >> 1] = (byte) Integer.parseInt(pair, 16);
                } catch (NumberFormatException e) {
                    throw new IllegalArgumentException("Invalid hex byte \"" + pair + "\" in JMP patch (line " + lineNo + ").");
                }
            }
        }
        return p;
    }

    private static byte[] parseConcreteHex(String hexStr, int lineNo) {
        String compact = hexStr.replaceAll("\\s+", "");
        if (compact.isEmpty() || compact.length() % 2 != 0 || !compact.matches("[0-9a-fA-F]+")) {
            throw new IllegalArgumentException("Invalid hex bytes in JMP patch (line " + lineNo + ").");
        }
        byte[] out = new byte[compact.length() / 2];
        for (int i = 0; i < compact.length(); i += 2) {
            out[i >> 1] = (byte) Integer.parseInt(compact.substring(i, i + 2), 16);
        }
        return out;
    }

    private static long findPatternOffset(FileChannel ch, HexPat pat) throws IOException {
        int pLen = pat.value.length;
        long total = ch.size();
        if (pLen == 0 || pLen > total) return -1;

        int anchorIdx = -1;
        for (int i = 0; i < pLen; i++) {
            if (!pat.wildcard[i]) { anchorIdx = i; break; }
        }
        if (anchorIdx == -1) return 0;
        byte anchorVal = pat.value[anchorIdx];

        int winSize = Math.max(STREAM_BUF_BYTES, pLen * 2);
        byte[] buf = new byte[winSize];
        long pos = 0;
        while (pos <= total - pLen) {
            int toRead = (int) Math.min(winSize, total - pos);
            byte[] slice = readChannelSlice(ch, pos, toRead);
            if (slice.length < pLen) break;
            System.arraycopy(slice, 0, buf, 0, slice.length);
            int limit = slice.length - pLen;
            for (int off = 0; off <= limit; off++) {
                if (buf[off + anchorIdx] != anchorVal) continue;
                boolean matched = true;
                for (int j = 0; j < pLen; j++) {
                    if (!pat.wildcard[j] && buf[off + j] != pat.value[j]) {
                        matched = false;
                        break;
                    }
                }
                if (matched) return pos + off;
            }
            pos += Math.max(1, slice.length - pLen + 1);
        }
        return -1;
    }

    private static void applyJmp(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (patch.length == 0) throw new IllegalArgumentException("Patch file is too small or corrupted.");
        String text = new String(patch, StandardCharsets.UTF_8);
        if (!text.isEmpty() && text.charAt(0) == '\ufeff') text = text.substring(1);

        Long expectedCrc = extractJmpExpectedCrc(text);
        if (expectedCrc != null) {
            if (!ignoreChecksum && crc32Channel(romCh, romCh.size()) != expectedCrc) {
                throw new IllegalArgumentException("ROM is not compatible with this patch.");
            }
            checks.add(new CheckItem("Source ROM (CRC32)", ignoreChecksum ? "skipped" : "passed"));
        }

        copyChannel(romCh, outCh, cancelled, cb, 0.0, 0.65, "Copiando ROM…");

        String[] lines = text.split("\\r?\\n");
        HexPat pendingSearch = null;
        int pendingLine = -1;
        int recordsApplied = 0;

        for (int idx = 0; idx < lines.length; idx++) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            int lineNo = idx + 1;
            String line = lines[idx];
            int commentPos = line.indexOf('#');
            if (commentPos != -1) line = line.substring(0, commentPos);
            line = line.trim();
            if (line.isEmpty()) continue;

            if (line.matches("^[a-zA-Z][a-zA-Z0-9_-]*\\s*=.*")) {
                if (pendingSearch != null) {
                    throw new IllegalArgumentException("Incomplete search/replace block in JMP patch (line " + pendingLine + ").");
                }
                continue;
            }

            int colon = line.indexOf(':');
            if (colon != -1) {
                if (pendingSearch != null) {
                    throw new IllegalArgumentException("Incomplete search/replace block in JMP patch (line " + pendingLine + ").");
                }
                String token = line.substring(0, colon).trim();
                String hexPayload = line.substring(colon + 1).trim();
                if ("append".equalsIgnoreCase(token)) {
                    byte[] bytes = parseConcreteHex(hexPayload, lineNo);
                    writeAt(outCh, outCh.size(), bytes, 0, bytes.length);
                    recordsApplied++;
                    continue;
                }
                String offHex = token.replaceFirst("^0[xX]", "");
                if (!offHex.matches("[0-9a-fA-F]+")) {
                    throw new IllegalArgumentException("Invalid offset \"" + token + "\" in JMP patch (line " + lineNo + ").");
                }
                long offset = Long.parseLong(offHex, 16);
                HexPat rep = parseHexPattern(hexPayload, lineNo);
                byte[] existing = readChannelSlice(outCh, offset, rep.value.length);
                byte[] patched = new byte[rep.value.length];
                for (int i = 0; i < rep.value.length; i++) {
                    patched[i] = rep.wildcard[i] ? (i < existing.length ? existing[i] : 0) : rep.value[i];
                }
                writeAt(outCh, offset, patched, 0, patched.length);
                recordsApplied++;
                continue;
            }

            HexPat pat = parseHexPattern(line, lineNo);
            if (pendingSearch == null) {
                pendingSearch = pat;
                pendingLine = lineNo;
            } else {
                if (pat.value.length != pendingSearch.value.length) {
                    throw new IllegalArgumentException("Search/replace byte lengths do not match in JMP patch (lines " + pendingLine + "–" + lineNo + ").");
                }
                long matchOff = findPatternOffset(outCh, pendingSearch);
                if (matchOff == -1) {
                    throw new IllegalArgumentException("Search pattern not found in ROM (JMP patch line " + pendingLine + ").");
                }
                byte[] current = readChannelSlice(outCh, matchOff, pat.value.length);
                byte[] patched = new byte[pat.value.length];
                for (int i = 0; i < pat.value.length; i++) {
                    patched[i] = pat.wildcard[i] ? current[i] : pat.value[i];
                }
                writeAt(outCh, matchOff, patched, 0, patched.length);
                pendingSearch = null;
                pendingLine = -1;
                recordsApplied++;
            }
            cb.onProgress(0.65 + 0.34 * ((double) (idx + 1) / lines.length), "Aplicando JMP…");
        }

        if (pendingSearch != null) {
            throw new IllegalArgumentException("Incomplete search/replace block in JMP patch (line " + pendingLine + ").");
        }
        if (recordsApplied == 0) {
            throw new IllegalArgumentException("Not a valid JMP patch (no patch records found).");
        }
    }

    // -----------------------------------------------------------------------
    // xdelta / VCDIFF (RFC 3284)
    // -----------------------------------------------------------------------

    private static long readVcdVarInt(byte[] data, int[] posRef) {
        long val = 0;
        while (true) {
            if (posRef[0] >= data.length) throw new IllegalArgumentException("Unexpected end of VCDIFF stream.");
            int b = data[posRef[0]++] & 0xff;
            val = val * 128L + (b & 0x7fL);
            if ((b & 0x80) == 0) return val;
        }
    }

    private static void applyXdelta(
        byte[] patch,
        FileChannel romCh,
        FileChannel outCh,
        boolean ignoreChecksum,
        List<CheckItem> checks,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        if (patch.length < 5 || (patch[0] & 0xff) != 0xd6 || (patch[1] & 0xff) != 0xc3 || (patch[2] & 0xff) != 0xc4) {
            throw new IllegalArgumentException("Not a valid xdelta / VCDIFF patch.");
        }
        int[] p = new int[]{4};
        int hdrInd = patch[p[0]++] & 0xff;

        if ((hdrInd & 1) != 0) {
            int compId = patch[p[0]++] & 0xff;
            if (compId != 0) {
                throw new IllegalArgumentException("Secondary VCDIFF compression (LZMA/DJW/FGK) is not supported; re-create with -S none.");
            }
        }
        if ((hdrInd & 2) != 0) throw new IllegalArgumentException("Custom VCDIFF code tables are not supported.");
        if ((hdrInd & 4) != 0) {
            int appLen = (int) readVcdVarInt(patch, p);
            p[0] += appLen;
        }

        boolean checkedAdler = false;
        long outCursor = 0;

        while (p[0] < patch.length) {
            if (cancelled.get()) throw new RuntimeException("Cancelled");
            int winInd = patch[p[0]++] & 0xff;
            long srcSegLen = 0;
            long srcSegPos = 0;
            if ((winInd & 3) != 0) {
                srcSegLen = readVcdVarInt(patch, p);
                srcSegPos = readVcdVarInt(patch, p);
            }

            int deltaLen = (int) readVcdVarInt(patch, p);
            int deltaEnd = p[0] + deltaLen;
            int targetWinLen = (int) readVcdVarInt(patch, p);
            int deltaInd = patch[p[0]++] & 0xff;
            if (deltaInd != 0) throw new IllegalArgumentException("Compressed VCDIFF window sections are not supported.");

            int dataLen = (int) readVcdVarInt(patch, p);
            int instLen = (int) readVcdVarInt(patch, p);
            readVcdVarInt(patch, p); // addrLen

            Long expectedAdler = null;
            if ((winInd & 4) != 0) {
                expectedAdler = ((patch[p[0]] & 0xffL) << 24)
                    | ((patch[p[0] + 1] & 0xffL) << 16)
                    | ((patch[p[0] + 2] & 0xffL) << 8)
                    | (patch[p[0] + 3] & 0xffL);
                p[0] += 4;
            }

            int[] dataPos = new int[]{p[0]};
            int[] instPos = new int[]{p[0] + dataLen};
            int[] addrPos = new int[]{p[0] + dataLen + instLen};
            int instEnd = p[0] + dataLen + instLen;
            p[0] = deltaEnd;

            byte[] srcSeg = null;
            if (srcSegLen > 0) {
                FileChannel srcCh = (winInd & 1) != 0 ? romCh : outCh;
                srcSeg = readChannelSlice(srcCh, srcSegPos, (int) srcSegLen);
            }

            byte[] targetWin = new byte[targetWinLen];
            int targetPos = 0;
            long[] near = new long[4];
            long[] same = new long[3 * 256];
            int nextNearSlot = 0;

            while (instPos[0] < instEnd) {
                int code = patch[instPos[0]++] & 0xff;
                if (code >= DEFAULT_VCD_TABLE.length) throw new IllegalArgumentException("Invalid VCDIFF instruction.");
                int[] entry = DEFAULT_VCD_TABLE[code];
                for (int step = 0; step < 2; step++) {
                    int type = entry[step * 3];
                    int sizeArg = entry[step * 3 + 1];
                    int mode = entry[step * 3 + 2];
                    if (type == 0) continue;
                    int size = sizeArg == 0 ? (int) readVcdVarInt(patch, instPos) : sizeArg;
                    if (type == 1) {
                        System.arraycopy(patch, dataPos[0], targetWin, targetPos, size);
                        dataPos[0] += size;
                        targetPos += size;
                    } else if (type == 2) {
                        byte val = patch[dataPos[0]++];
                        Arrays.fill(targetWin, targetPos, targetPos + size, val);
                        targetPos += size;
                    } else if (type == 3) {
                        long here = targetPos + srcSegLen;
                        long addr;
                        if (mode == 0) addr = readVcdVarInt(patch, addrPos);
                        else if (mode == 1) addr = here - readVcdVarInt(patch, addrPos);
                        else if (mode >= 2 && mode <= 5) addr = near[mode - 2] + readVcdVarInt(patch, addrPos);
                        else {
                            int m = mode - 6;
                            addr = same[m * 256 + (patch[addrPos[0]++] & 0xff)];
                        }
                        near[nextNearSlot] = addr;
                        nextNearSlot = (nextNearSlot + 1) & 3;
                        same[(int) (addr % (3L * 256L))] = addr;

                        if (addr < srcSegLen && srcSeg != null) {
                            System.arraycopy(srcSeg, (int) addr, targetWin, targetPos, size);
                            targetPos += size;
                        } else {
                            int tIdx = (int) (addr - srcSegLen);
                            for (int k = 0; k < size; k++) {
                                targetWin[targetPos++] = targetWin[tIdx++];
                            }
                        }
                    }
                }
            }

            if (expectedAdler != null) {
                checkedAdler = true;
                Adler32 adler = new Adler32();
                adler.update(targetWin);
                if (!ignoreChecksum && adler.getValue() != expectedAdler) {
                    throw new IllegalArgumentException("xdelta output checksum (Adler-32) mismatch.");
                }
            }

            writeAt(outCh, outCursor, targetWin, 0, targetWin.length);
            outCursor += targetWin.length;
            cb.onProgress(0.1 + 0.89 * ((double) p[0] / patch.length), "Aplicando xdelta…");
        }

        if (checkedAdler) {
            checks.add(new CheckItem("Output (Adler-32)", ignoreChecksum ? "skipped" : "passed"));
        }
    }
}
