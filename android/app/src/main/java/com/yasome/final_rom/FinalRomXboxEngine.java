package com.yasome.final_rom;

import android.content.ContentResolver;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.channels.Channels;
import java.nio.channels.FileChannel;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Queue;
import java.util.Set;
import java.util.Stack;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.zip.CRC32;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

public final class FinalRomXboxEngine {

    private static final int SECTOR_SIZE = 2048;
    private static final int IO_BUF_BYTES = 4 * 1024 * 1024;
    private static final String XBOX_MAGIC = "MICROSOFT*XBOX*MEDIA";
    private static final long[] CANDIDATE_OFFSETS = {
        0x0L,
        0x18300000L,
        0x0fd90000L,
        0x02080000L,
    };
    private static final Charset WIN1252 = Charset.forName("windows-1252");

    public interface ProgressCallback {
        void onProgress(double fraction, String message);
    }

    public static final class XdvdfsEntry {
        public final String path;
        public final String name;
        public final boolean isDirectory;
        public final long size;
        public final long startSector;

        XdvdfsEntry(String path, String name, boolean isDirectory, long size, long startSector) {
            this.path = path;
            this.name = name;
            this.isDirectory = isDirectory;
            this.size = size;
            this.startSector = startSector;
        }
    }

    public static final class XdvdfsListing {
        public long volumeOffset;
        public boolean hasVideoPartition;
        public long imageBytes;
        public int fileCount;
        public int dirCount;
        public long filesBytes;
        public long trimmedBytes;
        public long reclaimableBytes;
        public final List<XdvdfsEntry> entries = new ArrayList<>();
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

    private static void writeU16LE(byte[] b, int off, int val) {
        b[off] = (byte) (val & 0xff);
        b[off + 1] = (byte) ((val >>> 8) & 0xff);
    }

    private static void writeU32LE(byte[] b, int off, long val) {
        b[off] = (byte) (val & 0xffL);
        b[off + 1] = (byte) ((val >>> 8) & 0xffL);
        b[off + 2] = (byte) ((val >>> 16) & 0xffL);
        b[off + 3] = (byte) ((val >>> 24) & 0xffL);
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

    private static boolean matchesMagic(byte[] buf, int off) {
        if (off + XBOX_MAGIC.length() > buf.length) return false;
        for (int i = 0; i < XBOX_MAGIC.length(); i++) {
            if ((buf[off + i] & 0xff) != XBOX_MAGIC.charAt(i)) return false;
        }
        return true;
    }

    private static XdvdfsListing parseXdvdfs(FileChannel ch) throws IOException {
        long imgSize = ch.size();
        long volumeOffset = -1;
        for (long base : CANDIDATE_OFFSETS) {
            long hdrOff = base + 32L * SECTOR_SIZE;
            if (hdrOff + SECTOR_SIZE > imgSize) continue;
            byte[] sec = readChannelSlice(ch, hdrOff, SECTOR_SIZE);
            if (matchesMagic(sec, 0) && matchesMagic(sec, 0x7ec)) {
                volumeOffset = base;
                break;
            }
        }
        if (volumeOffset < 0) {
            throw new IllegalArgumentException("This is not an Original Xbox disc image.");
        }

        byte[] volSec = readChannelSlice(ch, volumeOffset + 32L * SECTOR_SIZE, SECTOR_SIZE);
        long rootSector = readU32LE(volSec, 0x14);
        long rootSize = readU32LE(volSec, 0x18);

        XdvdfsListing out = new XdvdfsListing();
        out.volumeOffset = volumeOffset;
        out.hasVideoPartition = volumeOffset > 0;
        out.imageBytes = imgSize;

        walkXdvdfsDir(ch, out, rootSector, rootSize, "");
        Collections.sort(out.entries, Comparator.comparing(e -> e.path));

        long alignedFilesBytes = 0;
        for (XdvdfsEntry e : out.entries) {
            if (!e.isDirectory) {
                alignedFilesBytes += ((e.size + SECTOR_SIZE - 1) / SECTOR_SIZE) * SECTOR_SIZE;
            }
        }
        long estDirBytes = Math.max(SECTOR_SIZE, (long) (out.dirCount + 1) * SECTOR_SIZE);
        out.trimmedBytes = 33L * SECTOR_SIZE + estDirBytes + alignedFilesBytes;
        out.reclaimableBytes = Math.max(0L, imgSize - out.trimmedBytes);
        return out;
    }

    private static void walkXdvdfsDir(
        FileChannel ch,
        XdvdfsListing out,
        long dirSector,
        long dirSize,
        String prefix
    ) throws IOException {
        if (dirSector == 0 || dirSize == 0) return;
        long byteStart = out.volumeOffset + dirSector * SECTOR_SIZE;
        if (byteStart + dirSize > out.imageBytes || dirSize > 64L * 1024L * 1024L) return;
        byte[] table = readChannelSlice(ch, byteStart, (int) dirSize);

        Set<Integer> visited = new HashSet<>();
        Stack<Integer> stack = new Stack<>();
        stack.push(0);

        while (!stack.isEmpty()) {
            int byteOff = stack.pop();
            if (visited.contains(byteOff) || byteOff + 14 > table.length) continue;
            visited.add(byteOff);

            int left = readU16LE(table, byteOff);
            int right = readU16LE(table, byteOff + 2);
            long startSector = readU32LE(table, byteOff + 4);
            long size = readU32LE(table, byteOff + 8);
            int attr = table[byteOff + 12] & 0xff;
            int nameLen = table[byteOff + 13] & 0xff;
            if (byteOff + 14 + nameLen > table.length) continue;

            String name = new String(table, byteOff + 14, nameLen, WIN1252);
            String fullPath = prefix.isEmpty() ? name : (prefix + "/" + name);
            boolean isDir = (attr & 0x10) != 0;

            out.entries.add(new XdvdfsEntry(fullPath, name, isDir, size, startSector));
            if (isDir) {
                out.dirCount++;
                walkXdvdfsDir(ch, out, startSector, size, fullPath);
            } else {
                out.fileCount++;
                out.filesBytes += size;
            }

            if (left != 0xffff && left != 0) stack.push(left * 4);
            if (right != 0xffff && right != 0) stack.push(right * 4);
        }
    }

    public static String inspectXboxImage(Context ctx, Uri uri) {
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(uri, "r");
             FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
             FileChannel ch = fis.getChannel()) {

            XdvdfsListing list = parseXdvdfs(ch);
            JSONObject info = new JSONObject();
            info.put("volumeOffset", list.volumeOffset);
            info.put("hasVideoPartition", list.hasVideoPartition);
            info.put("imageBytes", list.imageBytes);
            info.put("fileCount", list.fileCount);
            info.put("dirCount", list.dirCount);
            info.put("filesBytes", list.filesBytes);
            info.put("trimmedBytes", list.trimmedBytes);
            info.put("reclaimableBytes", list.reclaimableBytes);

            JSONArray arr = new JSONArray();
            for (XdvdfsEntry e : list.entries) {
                arr.put(new JSONObject()
                    .put("path", e.path)
                    .put("name", e.name)
                    .put("isDirectory", e.isDirectory)
                    .put("size", e.size)
                    .put("startSector", e.startSector));
            }
            return new JSONObject().put("info", info).put("entries", arr).toString();
        } catch (Exception e) {
            try {
                return new JSONObject().put("error", e.getMessage() != null ? e.getMessage() : "Not an Xbox image").toString();
            } catch (Exception ignored) {
                return "{\"error\":\"Not an Xbox image\"}";
            }
        }
    }

    public static String unpackXbox(
        Context ctx,
        Uri inputUri,
        String folderStem,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        ContentResolver resolver = ctx.getContentResolver();
        try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(inputUri, "r");
             FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
             FileChannel inCh = fis.getChannel()) {

            XdvdfsListing list = parseXdvdfs(inCh);
            long volOff = list.volumeOffset;
            long totalFilesBytes = Math.max(1L, list.filesBytes);
            long copiedBytes = 0;

            File outDir = FinalRomNativeOutput.openWritableDirectory(ctx, inputUri, folderStem);
            byte[] buf = new byte[IO_BUF_BYTES];

            if (outDir != null) {
                for (XdvdfsEntry e : list.entries) {
                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                    if (e.isDirectory) {
                        File d = new File(outDir, e.path);
                        if (!d.exists()) //noinspection ResultOfMethodCallIgnored
                            d.mkdirs();
                    }
                }
                int fileIdx = 0;
                for (XdvdfsEntry e : list.entries) {
                    if (e.isDirectory) continue;
                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                    File target = FinalRomNativeOutput.createSafeChildFile(outDir, e.path);
                    try (FileOutputStream fos = new FileOutputStream(target);
                         FileChannel fOut = fos.getChannel()) {
                        long srcPos = volOff + e.startSector * SECTOR_SIZE;
                        long rem = e.size;
                        while (rem > 0) {
                            int take = (int) Math.min(buf.length, rem);
                            ByteBuffer bb = ByteBuffer.wrap(buf, 0, take);
                            int got = 0;
                            while (bb.hasRemaining()) {
                                int n = inCh.read(bb, srcPos + got);
                                if (n <= 0) break;
                                got += n;
                            }
                            if (got <= 0) break;
                            ByteBuffer wbb = ByteBuffer.wrap(buf, 0, got);
                            while (wbb.hasRemaining()) fOut.write(wbb);
                            srcPos += got;
                            rem -= got;
                            copiedBytes += got;
                        }
                    }
                    fileIdx++;
                    if ((fileIdx & 7) == 0 || fileIdx == list.fileCount) {
                        cb.onProgress((double) copiedBytes / totalFilesBytes,
                            "Extraindo (" + fileIdx + "/" + list.fileCount + "): " + e.name);
                    }
                }
                FinalRomNativeOutput.scanFileOrDirectory(ctx, outDir);
                cb.onProgress(1.0, "Concluído!");
                return FinalRomNativeOutput.formatReadablePath(outDir) + "/";
            }

            // Fallback to uncompressed STORE ZIP if direct directory isn't writable
            try (FinalRomNativeOutput zipOut = FinalRomNativeOutput.open(ctx, folderStem + ".zip", "application/zip", inputUri)) {
                BufferedOutputStream bos = new BufferedOutputStream(Channels.newOutputStream(zipOut.getChannel()), 1024 * 1024);
                ZipOutputStream zos = new ZipOutputStream(bos);
                zos.setMethod(ZipOutputStream.STORED);
                CRC32 crc = new CRC32();

                int fileIdx = 0;
                for (XdvdfsEntry e : list.entries) {
                    if (e.isDirectory) continue;
                    if (cancelled.get()) throw new RuntimeException("Cancelled");
                    long srcBase = volOff + e.startSector * SECTOR_SIZE;
                    crc.reset();
                    long remCrc = e.size;
                    long posCrc = srcBase;
                    while (remCrc > 0) {
                        int take = (int) Math.min(buf.length, remCrc);
                        ByteBuffer bb = ByteBuffer.wrap(buf, 0, take);
                        int got = 0;
                        while (bb.hasRemaining()) {
                            int n = inCh.read(bb, posCrc + got);
                            if (n <= 0) break;
                            got += n;
                        }
                        if (got <= 0) break;
                        crc.update(buf, 0, got);
                        posCrc += got;
                        remCrc -= got;
                    }

                    ZipEntry ze = new ZipEntry(e.path);
                    ze.setMethod(ZipEntry.STORED);
                    ze.setSize(e.size);
                    ze.setCompressedSize(e.size);
                    ze.setCrc(crc.getValue());
                    zos.putNextEntry(ze);

                    long rem = e.size;
                    long pos = srcBase;
                    while (rem > 0) {
                        int take = (int) Math.min(buf.length, rem);
                        ByteBuffer bb = ByteBuffer.wrap(buf, 0, take);
                        int got = 0;
                        while (bb.hasRemaining()) {
                            int n = inCh.read(bb, pos + got);
                            if (n <= 0) break;
                            got += n;
                        }
                        if (got <= 0) break;
                        zos.write(buf, 0, got);
                        pos += got;
                        rem -= got;
                        copiedBytes += got;
                    }
                    zos.closeEntry();
                    fileIdx++;
                    if ((fileIdx & 7) == 0 || fileIdx == list.fileCount) {
                        cb.onProgress((double) copiedBytes / totalFilesBytes,
                            "Empacotando ZIP (" + fileIdx + "/" + list.fileCount + ")");
                    }
                }
                zos.flush();
                bos.flush();
                cb.onProgress(1.0, "Concluído!");
                return zipOut.commit();
            }
        }
    }

    // -----------------------------------------------------------------------
    // Folder -> XISO Packer
    // -----------------------------------------------------------------------

    private static final class PackNode {
        final String name;
        final boolean isDirectory;
        final long size;
        final File diskFile;
        final Uri docUri;
        final List<PackNode> children = new ArrayList<>();
        long startSector = 0;
        long dirTableSize = 0;

        PackNode(String name, boolean isDirectory, long size, File diskFile, Uri docUri) {
            this.name = name;
            this.isDirectory = isDirectory;
            this.size = size;
            this.diskFile = diskFile;
            this.docUri = docUri;
        }
    }

    private static final class BstNode {
        final PackNode node;
        final byte[] nameBytes;
        int byteOffset;
        int leftIdx = -1;
        int rightIdx = -1;

        BstNode(PackNode node, byte[] nameBytes) {
            this.node = node;
            this.nameBytes = nameBytes;
        }
    }

    private static int buildBst(List<PackNode> sorted, int lo, int hi, List<BstNode> out) {
        if (lo > hi) return -1;
        int mid = (lo + hi) >>> 1;
        int idx = out.size();
        PackNode node = sorted.get(mid);
        byte[] nb = node.name.getBytes(WIN1252);
        BstNode bn = new BstNode(node, nb);
        out.add(bn);
        bn.leftIdx = buildBst(sorted, lo, mid - 1, out);
        bn.rightIdx = buildBst(sorted, mid + 1, hi, out);
        return idx;
    }

    private static byte[] buildDirectoryTable(List<PackNode> children, long[] totalSizeOut) {
        if (children.isEmpty()) {
            totalSizeOut[0] = 0;
            return new byte[0];
        }
        List<PackNode> sorted = new ArrayList<>(children);
        Collections.sort(sorted, (a, b) -> a.name.toUpperCase(Locale.ROOT).compareTo(b.name.toUpperCase(Locale.ROOT)));

        List<BstNode> bstNodes = new ArrayList<>(sorted.size());
        buildBst(sorted, 0, sorted.size() - 1, bstNodes);

        int cursor = 0;
        for (BstNode b : bstNodes) {
            int rawLen = 14 + b.nameBytes.length;
            int alignedLen = (rawLen + 3) & ~3;
            int sectorRem = SECTOR_SIZE - (cursor % SECTOR_SIZE);
            if (alignedLen > sectorRem && cursor % SECTOR_SIZE != 0) {
                cursor += sectorRem;
            }
            b.byteOffset = cursor;
            cursor += alignedLen;
        }

        int tableSize = ((cursor + SECTOR_SIZE - 1) / SECTOR_SIZE) * SECTOR_SIZE;
        byte[] table = new byte[tableSize];
        Arrays.fill(table, (byte) 0xff);

        for (BstNode b : bstNodes) {
            int off = b.byteOffset;
            int leftVal = b.leftIdx == -1 ? 0xffff : bstNodes.get(b.leftIdx).byteOffset / 4;
            int rightVal = b.rightIdx == -1 ? 0xffff : bstNodes.get(b.rightIdx).byteOffset / 4;
            writeU16LE(table, off, leftVal);
            writeU16LE(table, off + 2, rightVal);
            writeU32LE(table, off + 4, b.node.startSector);
            writeU32LE(table, off + 8, b.node.isDirectory ? b.node.dirTableSize : b.node.size);
            table[off + 12] = (byte) (b.node.isDirectory ? 0x10 : 0x20);
            table[off + 13] = (byte) b.nameBytes.length;
            System.arraycopy(b.nameBytes, 0, table, off + 14, b.nameBytes.length);
        }

        totalSizeOut[0] = cursor;
        return table;
    }

    private static void collectDiskTree(File dir, PackNode parent) {
        File[] children = dir.listFiles();
        if (children == null) return;
        Arrays.sort(children, Comparator.comparing(File::getName));
        for (File f : children) {
            String name = f.getName();
            if (name.startsWith("._") || ".DS_Store".equalsIgnoreCase(name) || "Thumbs.db".equalsIgnoreCase(name)) {
                continue;
            }
            if (f.isDirectory()) {
                PackNode sub = new PackNode(name, true, 0, f, null);
                collectDiskTree(f, sub);
                parent.children.add(sub);
            } else if (f.isFile()) {
                parent.children.add(new PackNode(name, false, f.length(), f, null));
            }
        }
    }

    private static void collectSafTree(ContentResolver resolver, Uri treeUri, String docId, PackNode parent) {
        Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, docId);
        try (Cursor c = resolver.query(
            childrenUri,
            new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE,
                DocumentsContract.Document.COLUMN_SIZE
            },
            null,
            null,
            null
        )) {
            if (c == null) return;
            while (c.moveToNext()) {
                String cId = c.getString(0);
                String name = c.getString(1);
                String mime = c.getString(2);
                long size = c.getLong(3);
                if (name == null || name.startsWith("._") || ".DS_Store".equalsIgnoreCase(name)) continue;
                boolean isDir = DocumentsContract.Document.MIME_TYPE_DIR.equals(mime);
                if (isDir) {
                    PackNode sub = new PackNode(name, true, 0, null, null);
                    collectSafTree(resolver, treeUri, cId, sub);
                    parent.children.add(sub);
                } else {
                    Uri docUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, cId);
                    parent.children.add(new PackNode(name, false, size, null, docUri));
                }
            }
        } catch (Exception ignored) {
        }
    }

    public static String packFolderToXiso(
        Context ctx,
        Uri treeUri,
        String folderName,
        AtomicBoolean cancelled,
        ProgressCallback cb
    ) throws Exception {
        PackNode rootNode = new PackNode("", true, 0, null, null);
        File directDir = FinalRomNativeOutput.resolveSourceFileOrDir(ctx, treeUri);
        if (directDir != null && directDir.isDirectory() && directDir.canRead()) {
            collectDiskTree(directDir, rootNode);
        } else {
            String docId = DocumentsContract.getTreeDocumentId(treeUri);
            collectSafTree(ctx.getContentResolver(), treeUri, docId, rootNode);
        }

        if (rootNode.children.isEmpty()) {
            throw new IllegalArgumentException("Selected folder is empty.");
        }

        // BFS collect all directories
        List<PackNode> allDirs = new ArrayList<>();
        Queue<PackNode> queue = new ArrayDeque<>();
        queue.add(rootNode);
        while (!queue.isEmpty()) {
            PackNode cur = queue.poll();
            allDirs.add(cur);
            for (PackNode ch : cur.children) {
                if (ch.isDirectory) queue.add(ch);
            }
        }

        // Pass 1: directory table layout starting at sector 33
        long nextSector = 33;
        long[] sizeOut = new long[1];
        for (PackNode dir : allDirs) {
            byte[] t = buildDirectoryTable(dir.children, sizeOut);
            long sectors = (t.length + SECTOR_SIZE - 1) / SECTOR_SIZE;
            dir.startSector = sectors > 0 ? nextSector : 0;
            dir.dirTableSize = sizeOut[0];
            nextSector += sectors;
        }

        // Pass 2: assign file start sectors and compute total bytes
        List<PackNode> allFiles = new ArrayList<>();
        long totalFileBytes = 0;
        for (PackNode dir : allDirs) {
            for (PackNode ch : dir.children) {
                if (!ch.isDirectory) {
                    ch.startSector = ch.size > 0 ? nextSector : 0;
                    nextSector += (ch.size + SECTOR_SIZE - 1) / SECTOR_SIZE;
                    allFiles.add(ch);
                    totalFileBytes += ch.size;
                }
            }
        }

        String safeFolder = FinalRomNativeOutput.sanitizeFilename(folderName);
        if (safeFolder.isEmpty()) safeFolder = "xbox-game";

        try (FinalRomNativeOutput out = FinalRomNativeOutput.open(ctx, safeFolder + ".iso", "application/octet-stream", treeUri)) {
            FileChannel outCh = out.getChannel();

            // Write 33 header sectors
            byte[] hdrBuf = new byte[33 * SECTOR_SIZE];
            int volOff = 32 * SECTOR_SIZE;
            byte[] magicBytes = XBOX_MAGIC.getBytes(StandardCharsets.US_ASCII);
            System.arraycopy(magicBytes, 0, hdrBuf, volOff, magicBytes.length);
            System.arraycopy(magicBytes, 0, hdrBuf, volOff + 0x7ec, magicBytes.length);
            writeU32LE(hdrBuf, volOff + 0x14, rootNode.startSector);
            writeU32LE(hdrBuf, volOff + 0x18, rootNode.dirTableSize);
            ByteBuffer hbb = ByteBuffer.wrap(hdrBuf);
            while (hbb.hasRemaining()) outCh.write(hbb);

            // Emit directory tables (with startSectors now populated)
            for (PackNode dir : allDirs) {
                byte[] table = buildDirectoryTable(dir.children, sizeOut);
                if (table.length > 0) {
                    ByteBuffer tbb = ByteBuffer.wrap(table);
                    while (tbb.hasRemaining()) outCh.write(tbb);
                }
            }

            // Stream file payloads with 4 MiB buffer + sector padding
            byte[] ioBuf = new byte[IO_BUF_BYTES];
            byte[] padZero = new byte[SECTOR_SIZE];
            ContentResolver resolver = ctx.getContentResolver();
            long writtenBytes = 0;
            long denom = Math.max(1L, totalFileBytes);

            for (int i = 0; i < allFiles.size(); i++) {
                if (cancelled.get()) throw new RuntimeException("Cancelled");
                PackNode f = allFiles.get(i);
                if (f.size > 0) {
                    if (f.diskFile != null) {
                        try (FileInputStream fis = new FileInputStream(f.diskFile);
                             FileChannel fIn = fis.getChannel()) {
                            long rem = f.size;
                            while (rem > 0) {
                                int take = (int) Math.min(ioBuf.length, rem);
                                ByteBuffer rbb = ByteBuffer.wrap(ioBuf, 0, take);
                                int n = fIn.read(rbb);
                                if (n <= 0) break;
                                ByteBuffer wbb = ByteBuffer.wrap(ioBuf, 0, n);
                                while (wbb.hasRemaining()) outCh.write(wbb);
                                rem -= n;
                                writtenBytes += n;
                            }
                        }
                    } else if (f.docUri != null) {
                        try (InputStream is = resolver.openInputStream(f.docUri)) {
                            if (is != null) {
                                int n;
                                while ((n = is.read(ioBuf)) > 0) {
                                    ByteBuffer wbb = ByteBuffer.wrap(ioBuf, 0, n);
                                    while (wbb.hasRemaining()) outCh.write(wbb);
                                    writtenBytes += n;
                                }
                            }
                        }
                    }
                    int remPad = (int) (f.size % SECTOR_SIZE);
                    if (remPad != 0) {
                        ByteBuffer pbb = ByteBuffer.wrap(padZero, 0, SECTOR_SIZE - remPad);
                        while (pbb.hasRemaining()) outCh.write(pbb);
                    }
                }
                if ((i & 7) == 0 || i == allFiles.size() - 1) {
                    cb.onProgress((double) writtenBytes / denom, "XISO: " + (i + 1) + "/" + allFiles.size());
                }
            }

            cb.onProgress(1.0, "Concluído!");
            return out.commit();
        }
    }
}
