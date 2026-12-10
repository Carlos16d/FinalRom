package com.yasome.final_rom;

import android.content.ContentResolver;
import android.content.Context;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.FileInputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.LinkedList;
import java.util.Queue;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.zip.CRC32;
import java.util.zip.Deflater;
import java.util.zip.Inflater;

public final class FinalRomChdEngine {

    private static final int CHD_V4_HEADER_SIZE = 108;
    private static final int CHDCOMPRESSION_ZLIB = 1;
    private static final int MAP_ENTRY_TYPE_COMPRESSED = 1;
    private static final int MAP_ENTRY_TYPE_UNCOMPRESSED = 2;
    private static final int MAP_ENTRY_TYPE_MINI = 3;
    private static final int MAP_ENTRY_TYPE_SELF_HUNK = 4;

    public interface ProgressCallback {
        void onProgress(double fraction, String message);
    }

    private static void writeUint32BE(byte[] b, int off, long v) {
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

    private static int readUint32BE(byte[] b, int off) {
        return ((b[off] & 0xff) << 24) | ((b[off + 1] & 0xff) << 16) | ((b[off + 2] & 0xff) << 8) | (b[off + 3] & 0xff);
    }

    private static long readUint64BE(byte[] b, int off) {
        long v = 0;
        for (int i = 0; i < 8; i++) v = (v << 8) | (b[off + i] & 0xffL);
        return v;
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
        while (bb.hasRemaining()) ch.write(bb);
    }

    private static void writeChannelZeros(FileChannel ch, long count) throws IOException {
        byte[] z = new byte[(int) Math.min(65536, count)];
        long rem = count;
        while (rem > 0) {
            int take = (int) Math.min(z.length, rem);
            ByteBuffer bb = ByteBuffer.wrap(z, 0, take);
            while (bb.hasRemaining()) ch.write(bb);
            rem -= take;
        }
    }

    private static byte[] deflateRaw(byte[] input) {
        Deflater deflater = new Deflater(6, true);
        try {
            deflater.setInput(input);
            deflater.finish();
            byte[] out = new byte[input.length + 64];
            int total = 0;
            while (!deflater.finished()) {
                int n = deflater.deflate(out, total, out.length - total);
                if (n == 0) break;
                total += n;
            }
            return Arrays.copyOf(out, total);
        } finally {
            deflater.end();
        }
    }

    private static byte[] inflateRaw(byte[] compressed, int expectedLen) throws Exception {
        Inflater inflater = new Inflater(true);
        try {
            inflater.setInput(compressed);
            byte[] out = new byte[expectedLen];
            int off = 0;
            while (!inflater.finished() && off < expectedLen) {
                int n = inflater.inflate(out, off, expectedLen - off);
                if (n == 0) {
                    if (inflater.needsInput() || inflater.needsDictionary()) break;
                }
                off += n;
            }
            return out;
        } finally {
            inflater.end();
        }
    }

    private static final class HunkResult {
        byte[] payload;
        long crc32;
        boolean compressed;
    }

    public static void createChd(
        Context ctx,
        Uri inputUri,
        boolean isDvd,
        FinalRomNativeOutput out,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor inPfd = resolver.openFileDescriptor(inputUri, "r");
             FileInputStream fis = new FileInputStream(inPfd.getFileDescriptor());
             FileChannel inCh = fis.getChannel()) {

            long inputSize = inCh.size();
            if (inputSize <= 0) throw new IllegalArgumentException("Empty input file.");

            // Profile 2: CD uses 19,584-byte hunks (8 * 2,448 bytes); DVD uses 16,384-byte hunks (8 * 2,048 bytes)
            boolean pad2352To2448 = !isDvd && (inputSize % 2352 == 0) && (inputSize % 2448 != 0);
            int hunkBytes = isDvd ? 16384 : 19584;
            long logicalBytes = pad2352To2448 ? (inputSize / 2352L) * 2448L : inputSize;
            long totalHunksLong = (logicalBytes + hunkBytes - 1) / hunkBytes;
            if (totalHunksLong > Integer.MAX_VALUE) {
                throw new IllegalArgumentException("Image too large for CHD hunk index.");
            }
            int totalHunks = (int) totalHunksLong;

            byte[] metaPayload = null;
            if (!isDvd) {
                long frames = logicalBytes / 2448L;
                String trackStr = "TRACK:1 TYPE:" + (pad2352To2448 ? "MODE1_RAW" : "MODE1")
                    + " SUBTYPE:NONE FRAMES:" + frames + " PREGAP:0 PGTYPE:MODE1 PGSUB:NONE POSTGAP:0\0";
                metaPayload = trackStr.getBytes(StandardCharsets.US_ASCII);
            }

            long mapStart = CHD_V4_HEADER_SIZE;
            long mapSize = (long) totalHunks * 16L;
            long dataStart = mapStart + mapSize;

            FileChannel outCh = out.getChannel();
            writeChannelZeros(outCh, dataStart);

            byte[] mapBytes = new byte[(int) mapSize];
            MessageDigest rawSha1 = MessageDigest.getInstance("SHA-1");
            MessageDigest combinedSha1 = MessageDigest.getInstance("SHA-1");

            int threads = Math.min(8, Math.max(2, Runtime.getRuntime().availableProcessors()));
            ExecutorService pool = Executors.newFixedThreadPool(threads);
            final int batchHunks = 64; // 64 hunks (~1 MiB) per worker task for minimal dispatch overhead

            long curOutOffset = dataStart;
            long readPos = 0;
            long shaRemaining = logicalBytes;

            try {
                int maxInFlight = threads * 2;
                Queue<Future<HunkResult[]>> inflight = new LinkedList<>();
                int nextSubmitHunk = 0;
                int nextWriteHunk = 0;

                while (nextWriteHunk < totalHunks) {
                    if (cancelled.get()) throw new RuntimeException("Cancelled");

                    while (nextSubmitHunk < totalHunks && inflight.size() < maxInFlight) {
                        final int startHunk = nextSubmitHunk;
                        final int count = Math.min(batchHunks, totalHunks - startHunk);
                        final byte[][] rawHunks = new byte[count][];

                        for (int i = 0; i < count; i++) {
                            byte[] hunk = new byte[hunkBytes];
                            if (pad2352To2448) {
                                int dst = 0;
                                for (int s = 0; s < 8 && readPos < inputSize; s++) {
                                    int take = (int) Math.min(2352, inputSize - readPos);
                                    byte[] sec = readChannel(inCh, readPos, take);
                                    System.arraycopy(sec, 0, hunk, dst, sec.length);
                                    readPos += sec.length;
                                    dst += 2448;
                                }
                            } else {
                                int take = (int) Math.min(hunkBytes, inputSize - readPos);
                                if (take > 0) {
                                    byte[] chunk = readChannel(inCh, readPos, take);
                                    System.arraycopy(chunk, 0, hunk, 0, chunk.length);
                                    readPos += chunk.length;
                                }
                            }
                            int hashLen = (int) Math.min(hunkBytes, shaRemaining);
                            if (hashLen > 0) {
                                rawSha1.update(hunk, 0, hashLen);
                                combinedSha1.update(hunk, 0, hashLen);
                                shaRemaining -= hashLen;
                            }
                            rawHunks[i] = hunk;
                        }

                        nextSubmitHunk += count;
                        inflight.add(pool.submit((Callable<HunkResult[]>) () -> {
                            HunkResult[] res = new HunkResult[count];
                            CRC32 crc = new CRC32();
                            for (int i = 0; i < count; i++) {
                                byte[] h = rawHunks[i];
                                crc.reset();
                                crc.update(h);
                                HunkResult r = new HunkResult();
                                r.crc32 = crc.getValue();
                                byte[] comp = deflateRaw(h);
                                if (comp.length < h.length) {
                                    r.payload = comp;
                                    r.compressed = true;
                                } else {
                                    r.payload = h;
                                    r.compressed = false;
                                }
                                res[i] = r;
                            }
                            return res;
                        }));
                    }

                    HunkResult[] batch = inflight.poll().get();
                    for (HunkResult hr : batch) {
                        int mOff = nextWriteHunk * 16;
                        writeUint64BE(mapBytes, mOff, curOutOffset);
                        writeUint32BE(mapBytes, mOff + 8, hr.crc32);
                        int len = hr.payload.length;
                        mapBytes[mOff + 12] = (byte) ((len >>> 8) & 0xff);
                        mapBytes[mOff + 13] = (byte) (len & 0xff);
                        mapBytes[mOff + 14] = (byte) ((len >>> 16) & 0xff);
                        mapBytes[mOff + 15] = (byte) (hr.compressed ? MAP_ENTRY_TYPE_COMPRESSED : MAP_ENTRY_TYPE_UNCOMPRESSED);

                        writeChannel(outCh, hr.payload);
                        curOutOffset += len;
                        nextWriteHunk++;
                    }
                    double frac = Math.min(0.99, (double) nextWriteHunk / totalHunks);
                    cb.onProgress(frac, "CHD: " + nextWriteHunk + " / " + totalHunks + " blocos");
                }
            } finally {
                pool.shutdownNow();
            }

            byte[] rawDigest = rawSha1.digest();
            long metaOffset = 0;

            if (metaPayload != null) {
                metaOffset = curOutOffset;
                byte[] metaHdr = new byte[16];
                byte[] tag = "CHT2".getBytes(StandardCharsets.US_ASCII);
                System.arraycopy(tag, 0, metaHdr, 0, 4);
                metaHdr[4] = 0x01; // CHDMETAF_CHECKSUM
                metaHdr[5] = (byte) ((metaPayload.length >>> 16) & 0xff);
                metaHdr[6] = (byte) ((metaPayload.length >>> 8) & 0xff);
                metaHdr[7] = (byte) (metaPayload.length & 0xff);
                writeUint64BE(metaHdr, 8, 0L);

                writeChannel(outCh, metaHdr);
                writeChannel(outCh, metaPayload);

                // Include CHT2 metadata tag/length + payload in combined SHA-1 (CHDMETAF_CHECKSUM)
                combinedSha1.update(tag);
                byte[] metaLenBytes = new byte[4];
                writeUint32BE(metaLenBytes, 0, metaPayload.length);
                combinedSha1.update(metaLenBytes);
                combinedSha1.update(metaPayload);
            }
            byte[] combinedDigest = combinedSha1.digest();

            byte[] hdr = new byte[CHD_V4_HEADER_SIZE];
            System.arraycopy("MComprHD".getBytes(StandardCharsets.US_ASCII), 0, hdr, 0, 8);
            writeUint32BE(hdr, 0x08, CHD_V4_HEADER_SIZE);
            writeUint32BE(hdr, 0x0c, 4);
            writeUint32BE(hdr, 0x10, 0);
            writeUint32BE(hdr, 0x14, CHDCOMPRESSION_ZLIB);
            writeUint32BE(hdr, 0x18, totalHunks);
            writeUint64BE(hdr, 0x1c, logicalBytes);
            writeUint64BE(hdr, 0x24, metaOffset);
            writeUint32BE(hdr, 0x2c, hunkBytes);
            System.arraycopy(combinedDigest, 0, hdr, 0x30, 20);
            System.arraycopy(rawDigest, 0, hdr, 0x58, 20);

            outCh.position(0);
            writeChannel(outCh, hdr);
            writeChannel(outCh, mapBytes);
            cb.onProgress(1.0, "Concluído!");
        }
    }

    public static void extractChd(
        Context ctx,
        Uri inputUri,
        FinalRomNativeOutput out,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor inPfd = resolver.openFileDescriptor(inputUri, "r");
             FileInputStream fis = new FileInputStream(inPfd.getFileDescriptor());
             FileChannel inCh = fis.getChannel()) {

            byte[] hdr = readChannel(inCh, 0, 124);
            if (hdr.length < 76 || !new String(hdr, 0, 8, StandardCharsets.US_ASCII).equals("MComprHD")) {
                throw new IllegalArgumentException("Not a valid CHD file.");
            }
            int hdrLen = readUint32BE(hdr, 0x08);
            int version = readUint32BE(hdr, 0x0c);
            if (version != 3 && version != 4) {
                throw new IllegalArgumentException("CHD v" + version + " extraction requires chdman; CHD v3/v4 ZLIB extraction is supported.");
            }

            int compression = readUint32BE(hdr, 0x14);
            if (compression != 0 && compression != CHDCOMPRESSION_ZLIB) {
                throw new IllegalArgumentException("Unsupported CHD v" + version + " compression codec #" + compression + ".");
            }

            int totalHunks = readUint32BE(hdr, 0x18);
            long logicalBytes = readUint64BE(hdr, 0x1c);
            int hunkBytes = readUint32BE(hdr, 0x2c);

            byte[] map = readChannel(inCh, hdrLen, totalHunks * 16);
            FileChannel outCh = out.getChannel();
            long remainingOut = logicalBytes;

            for (int h = 0; h < totalHunks; h++) {
                if (cancelled.get()) throw new RuntimeException("Cancelled");
                int mOff = h * 16;
                long offset = readUint64BE(map, mOff);
                int compLen = ((map[mOff + 12] & 0xff) << 8) | (map[mOff + 13] & 0xff) | ((map[mOff + 14] & 0xff) << 16);
                int flags = map[mOff + 15] & 0x0f;

                byte[] rawHunk;
                if (flags == MAP_ENTRY_TYPE_COMPRESSED) {
                    byte[] comp = readChannel(inCh, offset, compLen);
                    rawHunk = inflateRaw(comp, hunkBytes);
                } else if (flags == MAP_ENTRY_TYPE_UNCOMPRESSED) {
                    rawHunk = readChannel(inCh, offset, hunkBytes);
                } else if (flags == MAP_ENTRY_TYPE_MINI) {
                    rawHunk = new byte[hunkBytes];
                    byte[] val = new byte[8];
                    writeUint64BE(val, 0, offset);
                    for (int p = 0; p < hunkBytes; p += 8) {
                        System.arraycopy(val, 0, rawHunk, p, Math.min(8, hunkBytes - p));
                    }
                } else if (flags == MAP_ENTRY_TYPE_SELF_HUNK) {
                    long selfOff = offset * hunkBytes;
                    rawHunk = readChannel(outCh, selfOff, hunkBytes);
                } else {
                    throw new IllegalStateException("Unsupported CHD hunk map entry type: " + flags);
                }

                int toWrite = (int) Math.min(rawHunk.length, remainingOut);
                if (toWrite > 0) {
                    ByteBuffer bb = ByteBuffer.wrap(rawHunk, 0, toWrite);
                    while (bb.hasRemaining()) outCh.write(bb);
                    remainingOut -= toWrite;
                }
                if ((h & 63) == 0 || h == totalHunks - 1) {
                    cb.onProgress((double) (h + 1) / totalHunks, "Extraindo: " + (h + 1) + " / " + totalHunks + " blocos");
                }
            }
            cb.onProgress(1.0, "Concluído!");
        }
    }
}
