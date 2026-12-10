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
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedList;
import java.util.List;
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

    private static int readChannelInto(FileChannel ch, long offset, byte[] dst, int dstOff, int length) throws IOException {
        if (length <= 0) return 0;
        long size = ch.size();
        if (offset >= size) return 0;
        int actual = (int) Math.min(length, size - offset);
        ByteBuffer bb = ByteBuffer.wrap(dst, dstOff, actual);
        long pos = offset;
        while (bb.hasRemaining()) {
            int n = ch.read(bb, pos);
            if (n <= 0) break;
            pos += n;
        }
        return (int) (pos - offset);
    }

    private static byte[] readChannel(FileChannel ch, long offset, int length) throws IOException {
        if (length <= 0) return new byte[0];
        long size = ch.size();
        if (offset >= size) return new byte[0];
        int actual = (int) Math.min(length, size - offset);
        byte[] buf = new byte[actual];
        int got = readChannelInto(ch, offset, buf, 0, actual);
        return got == actual ? buf : Arrays.copyOf(buf, got);
    }

    private static void writeChannel(FileChannel ch, byte[] data, int off, int len) throws IOException {
        if (len <= 0) return;
        ByteBuffer bb = ByteBuffer.wrap(data, off, len);
        while (bb.hasRemaining()) ch.write(bb);
    }

    private static void writeChannel(FileChannel ch, byte[] data) throws IOException {
        writeChannel(ch, data, 0, data.length);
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

    private static final class HunkResult {
        int type;
        long miniValue;
        byte[] payload;
        int payloadLen;
        long crc32;
    }

    private static boolean isUniformByte(byte[] data, int off, int len) {
        if (len <= 0) return false;
        byte b0 = data[off];
        for (int i = 1; i < len; i++) {
            if (data[off + i] != b0) return false;
        }
        return true;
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
            final boolean pad2352To2448 = !isDvd && (inputSize % 2352 == 0) && (inputSize % 2448 != 0);
            final int hunkBytes = isDvd ? 16384 : 19584;
            final int readPerHunk = pad2352To2448 ? (8 * 2352) : hunkBytes;
            final long logicalBytes = pad2352To2448 ? (inputSize / 2352L) * 2448L : inputSize;
            long totalHunksLong = (logicalBytes + hunkBytes - 1) / hunkBytes;
            if (totalHunksLong > Integer.MAX_VALUE) {
                throw new IllegalArgumentException("Image too large for CHD hunk index.");
            }
            final int totalHunks = (int) totalHunksLong;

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
            final List<Deflater> deflatersToClose = Collections.synchronizedList(new ArrayList<>());
            final ThreadLocal<Deflater> tlDeflater = new ThreadLocal<Deflater>() {
                @Override
                protected Deflater initialValue() {
                    Deflater d = new Deflater(6, true); // Fixed Profile 2 compression
                    deflatersToClose.add(d);
                    return d;
                }
            };
            final ThreadLocal<byte[]> tlScratch = new ThreadLocal<byte[]>() {
                @Override
                protected byte[] initialValue() {
                    return new byte[hunkBytes + 256];
                }
            };
            final ThreadLocal<CRC32> tlCrc = new ThreadLocal<CRC32>() {
                @Override
                protected CRC32 initialValue() {
                    return new CRC32();
                }
            };

            final int batchHunks = 128; // ~2.0–2.5 MiB coalesced slab per I/O read/write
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

                        // One coalesced read syscall for the entire batch (~2 MiB)
                        final int wantRead = count * readPerHunk;
                        final byte[] slab = new byte[wantRead];
                        final int got = readChannelInto(inCh, readPos, slab, 0, wantRead);
                        readPos += got;

                        // If no sector padding needed, slab IS already in hunkBytes stride; hash in one fast call
                        if (!pad2352To2448) {
                            int hashLen = (int) Math.min((long) count * hunkBytes, shaRemaining);
                            if (hashLen > 0) {
                                rawSha1.update(slab, 0, hashLen);
                                combinedSha1.update(slab, 0, hashLen);
                                shaRemaining -= hashLen;
                            }
                        } else {
                            // Scatter 2352-byte sectors -> 2448-byte frames for SHA-1 and worker compression
                            byte[] expanded = new byte[count * hunkBytes];
                            int srcOff = 0;
                            int dstOff = 0;
                            int totalSectors = (got + 2351) / 2352;
                            for (int s = 0; s < totalSectors && dstOff + 2448 <= expanded.length; s++) {
                                int copyLen = Math.min(2352, got - srcOff);
                                if (copyLen > 0) {
                                    System.arraycopy(slab, srcOff, expanded, dstOff, copyLen);
                                }
                                srcOff += copyLen;
                                dstOff += 2448;
                            }
                            int hashLen = (int) Math.min((long) count * hunkBytes, shaRemaining);
                            if (hashLen > 0) {
                                rawSha1.update(expanded, 0, hashLen);
                                combinedSha1.update(expanded, 0, hashLen);
                                shaRemaining -= hashLen;
                            }
                            System.arraycopy(expanded, 0, slab, 0, 0); // help GC on next line
                            nextSubmitHunk += count;
                            final byte[] workSlab = expanded;
                            inflight.add(pool.submit((Callable<HunkResult[]>) () ->
                                compressHunkBatch(workSlab, count, hunkBytes, tlDeflater.get(), tlScratch.get(), tlCrc.get())
                            ));
                            continue;
                        }

                        nextSubmitHunk += count;
                        inflight.add(pool.submit((Callable<HunkResult[]>) () ->
                            compressHunkBatch(slab, count, hunkBytes, tlDeflater.get(), tlScratch.get(), tlCrc.get())
                        ));
                    }

                    HunkResult[] batch = inflight.poll().get();
                    int totalBatchPayload = 0;
                    for (HunkResult hr : batch) {
                        totalBatchPayload += hr.payloadLen;
                    }
                    byte[] coalescedOut = totalBatchPayload > 0 ? new byte[totalBatchPayload] : null;
                    int outPos = 0;

                    for (HunkResult hr : batch) {
                        int mOff = nextWriteHunk * 16;
                        if (hr.type == MAP_ENTRY_TYPE_MINI) {
                            writeUint64BE(mapBytes, mOff, hr.miniValue);
                            writeUint32BE(mapBytes, mOff + 8, hr.crc32);
                            mapBytes[mOff + 12] = 0;
                            mapBytes[mOff + 13] = 0;
                            mapBytes[mOff + 14] = 0;
                            mapBytes[mOff + 15] = MAP_ENTRY_TYPE_MINI;
                        } else {
                            writeUint64BE(mapBytes, mOff, curOutOffset);
                            writeUint32BE(mapBytes, mOff + 8, hr.crc32);
                            int len = hr.payloadLen;
                            mapBytes[mOff + 12] = (byte) ((len >>> 8) & 0xff);
                            mapBytes[mOff + 13] = (byte) (len & 0xff);
                            mapBytes[mOff + 14] = (byte) ((len >>> 16) & 0xff);
                            mapBytes[mOff + 15] = (byte) hr.type;
                            if (len > 0 && coalescedOut != null) {
                                System.arraycopy(hr.payload, 0, coalescedOut, outPos, len);
                                outPos += len;
                                curOutOffset += len;
                            }
                        }
                        nextWriteHunk++;
                    }
                    if (coalescedOut != null && outPos > 0) {
                        writeChannel(outCh, coalescedOut, 0, outPos);
                    }
                    double frac = Math.min(0.99, (double) nextWriteHunk / totalHunks);
                    cb.onProgress(frac, "CHD: " + nextWriteHunk + " / " + totalHunks + " blocos");
                }
            } finally {
                pool.shutdownNow();
                for (Deflater d : deflatersToClose) {
                    try {
                        d.end();
                    } catch (Exception ignored) {
                    }
                }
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

    private static HunkResult[] compressHunkBatch(
        byte[] slab,
        int count,
        int hunkBytes,
        Deflater deflater,
        byte[] scratch,
        CRC32 crc
    ) {
        HunkResult[] res = new HunkResult[count];
        for (int i = 0; i < count; i++) {
            int hOff = i * hunkBytes;
            crc.reset();
            crc.update(slab, hOff, hunkBytes);

            HunkResult r = new HunkResult();
            r.crc32 = crc.getValue();

            // Constant-byte fast path -> CHD MAP_ENTRY_TYPE_MINI (0 payload bytes, skips Deflater)
            if (isUniformByte(slab, hOff, hunkBytes)) {
                long b = slab[hOff] & 0xffL;
                r.type = MAP_ENTRY_TYPE_MINI;
                r.miniValue = 0x0101010101010101L * b;
                r.payload = null;
                r.payloadLen = 0;
                res[i] = r;
                continue;
            }

            deflater.reset();
            deflater.setInput(slab, hOff, hunkBytes);
            deflater.finish();
            int total = 0;
            while (!deflater.finished() && total < hunkBytes) {
                int n = deflater.deflate(scratch, total, hunkBytes - total);
                if (n == 0) break;
                total += n;
            }
            if (deflater.finished() && total < hunkBytes) {
                r.type = MAP_ENTRY_TYPE_COMPRESSED;
                r.payload = Arrays.copyOf(scratch, total);
                r.payloadLen = total;
            } else {
                r.type = MAP_ENTRY_TYPE_UNCOMPRESSED;
                r.payload = Arrays.copyOfRange(slab, hOff, hOff + hunkBytes);
                r.payloadLen = hunkBytes;
            }
            res[i] = r;
        }
        return res;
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
                throw new IllegalArgumentException("CHD v" + version + " extraction requires desktop/chdman; CHD v3/v4 ZLIB extraction is supported.");
            }

            int compression = readUint32BE(hdr, 0x14);
            if (compression != 0 && compression != CHDCOMPRESSION_ZLIB) {
                throw new IllegalArgumentException("Unsupported CHD v" + version + " compression codec #" + compression + ".");
            }

            final int totalHunks = readUint32BE(hdr, 0x18);
            final long logicalBytes = readUint64BE(hdr, 0x1c);
            final int hunkBytes = readUint32BE(hdr, 0x2c);

            final byte[] map = readChannel(inCh, hdrLen, totalHunks * 16);
            FileChannel outCh = out.getChannel();
            long remainingOut = logicalBytes;

            int threads = Math.min(8, Math.max(2, Runtime.getRuntime().availableProcessors()));
            ExecutorService pool = Executors.newFixedThreadPool(threads);
            final List<Inflater> inflatersToClose = Collections.synchronizedList(new ArrayList<>());
            final ThreadLocal<Inflater> tlInflater = new ThreadLocal<Inflater>() {
                @Override
                protected Inflater initialValue() {
                    Inflater inf = new Inflater(true);
                    inflatersToClose.add(inf);
                    return inf;
                }
            };

            try {
                final int batchSize = 64;
                int h = 0;
                while (h < totalHunks) {
                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                    int firstFlag = map[h * 16 + 15] & 0x0f;
                    if (firstFlag == MAP_ENTRY_TYPE_SELF_HUNK) {
                        long offset = readUint64BE(map, h * 16);
                        byte[] rawHunk = readChannel(outCh, offset * hunkBytes, hunkBytes);
                        int toWrite = (int) Math.min(rawHunk.length, remainingOut);
                        if (toWrite > 0) {
                            writeChannel(outCh, rawHunk, 0, toWrite);
                            remainingOut -= toWrite;
                        }
                        h++;
                        continue;
                    }

                    // Collect up to batchSize non-SELF_HUNK entries for parallel batch inflation
                    int end = h;
                    while (end < totalHunks && (end - h) < batchSize) {
                        int fl = map[end * 16 + 15] & 0x0f;
                        if (fl == MAP_ENTRY_TYPE_SELF_HUNK) break;
                        end++;
                    }
                    final int batchStart = h;
                    final int count = end - h;
                    final byte[][] compPayloads = new byte[count][];
                    for (int i = 0; i < count; i++) {
                        int mOff = (batchStart + i) * 16;
                        int flags = map[mOff + 15] & 0x0f;
                        long offset = readUint64BE(map, mOff);
                        if (flags == MAP_ENTRY_TYPE_COMPRESSED) {
                            int compLen = ((map[mOff + 12] & 0xff) << 8) | (map[mOff + 13] & 0xff) | ((map[mOff + 14] & 0xff) << 16);
                            compPayloads[i] = readChannel(inCh, offset, compLen);
                        } else if (flags == MAP_ENTRY_TYPE_UNCOMPRESSED) {
                            compPayloads[i] = readChannel(inCh, offset, hunkBytes);
                        }
                    }

                    // Parallel inflate across threads
                    final int chunkPerWorker = Math.max(1, (count + threads - 1) / threads);
                    List<Future<byte[]>> futures = new ArrayList<>();
                    for (int s = 0; s < count; s += chunkPerWorker) {
                        final int wStart = s;
                        final int wEnd = Math.min(count, s + chunkPerWorker);
                        futures.add(pool.submit(() -> {
                            byte[] outBuf = new byte[(wEnd - wStart) * hunkBytes];
                            Inflater inf = tlInflater.get();
                            for (int k = wStart; k < wEnd; k++) {
                                int mOff = (batchStart + k) * 16;
                                int flags = map[mOff + 15] & 0x0f;
                                long offset = readUint64BE(map, mOff);
                                int dstOff = (k - wStart) * hunkBytes;
                                if (flags == MAP_ENTRY_TYPE_COMPRESSED) {
                                    inf.reset();
                                    inf.setInput(compPayloads[k]);
                                    int pos = 0;
                                    while (!inf.finished() && pos < hunkBytes) {
                                        int n = inf.inflate(outBuf, dstOff + pos, hunkBytes - pos);
                                        if (n == 0) {
                                            if (inf.needsInput() || inf.needsDictionary()) break;
                                        }
                                        pos += n;
                                    }
                                } else if (flags == MAP_ENTRY_TYPE_UNCOMPRESSED) {
                                    byte[] src = compPayloads[k];
                                    System.arraycopy(src, 0, outBuf, dstOff, Math.min(src.length, hunkBytes));
                                } else if (flags == MAP_ENTRY_TYPE_MINI) {
                                    byte[] val = new byte[8];
                                    writeUint64BE(val, 0, offset);
                                    for (int p = 0; p < hunkBytes; p += 8) {
                                        System.arraycopy(val, 0, outBuf, dstOff + p, Math.min(8, hunkBytes - p));
                                    }
                                } else {
                                    throw new IllegalStateException("Unsupported CHD hunk map entry type: " + flags);
                                }
                            }
                            return outBuf;
                        }));
                    }

                    for (Future<byte[]> f : futures) {
                        byte[] piece = f.get();
                        int toWrite = (int) Math.min(piece.length, remainingOut);
                        if (toWrite > 0) {
                            writeChannel(outCh, piece, 0, toWrite);
                            remainingOut -= toWrite;
                        }
                    }

                    h = end;
                    cb.onProgress((double) h / totalHunks, "Extraindo: " + h + " / " + totalHunks + " blocos");
                }
            } finally {
                pool.shutdownNow();
                for (Inflater inf : inflatersToClose) {
                    try {
                        inf.end();
                    } catch (Exception ignored) {
                    }
                }
            }
            cb.onProgress(1.0, "Concluído!");
        }
    }
}
