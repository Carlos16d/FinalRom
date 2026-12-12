package com.yasome.final_rom;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.provider.MediaStore;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public final class FinalRomNativeOutput implements AutoCloseable {
    private final Context ctx;
    private final String filename;
    private final String displayPath;
    private final Uri mediaUri;
    private final File directFile;
    private final ParcelFileDescriptor pfd;
    private final RandomAccessFile raf;
    private final FileChannel channel;
    private boolean committed = false;

    private FinalRomNativeOutput(
        Context ctx,
        String filename,
        String displayPath,
        Uri mediaUri,
        File directFile,
        ParcelFileDescriptor pfd,
        RandomAccessFile raf,
        FileChannel channel
    ) {
        this.ctx = ctx;
        this.filename = filename;
        this.displayPath = displayPath;
        this.mediaUri = mediaUri;
        this.directFile = directFile;
        this.pfd = pfd;
        this.raf = raf;
        this.channel = channel;
    }

    public static String sanitizeFilename(String rawFilename) {
        if (rawFilename == null || rawFilename.trim().isEmpty()) {
            return "output.bin";
        }
        return rawFilename.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
    }

    public static boolean isTreeUriCompat(Uri uri) {
        if (uri == null) return false;
        List<String> segs = uri.getPathSegments();
        return segs != null && segs.size() >= 2 && "tree".equals(segs.get(0));
    }

    private static String extractDocIdCompat(Uri uri, boolean isTree) {
        try {
            if (isTree) {
                return DocumentsContract.getTreeDocumentId(uri);
            }
            return DocumentsContract.getDocumentId(uri);
        } catch (Exception e) {
            List<String> segs = uri.getPathSegments();
            if (segs != null && !segs.isEmpty()) {
                return segs.get(segs.size() - 1);
            }
            return null;
        }
    }

    public static File resolveSourceFileOrDir(Context ctx, Uri uri) {
        if (uri == null) return null;
        String scheme = uri.getScheme();
        if ("file".equalsIgnoreCase(scheme)) {
            String path = uri.getPath();
            return path != null ? new File(path) : null;
        }
        if (!"content".equalsIgnoreCase(scheme)) return null;

        boolean isTree = isTreeUriCompat(uri);
        boolean isDoc = isTree || DocumentsContract.isDocumentUri(ctx, uri);
        String authority = uri.getAuthority();

        if (isDoc && authority != null) {
            String docId = extractDocIdCompat(uri, isTree);
            if (docId != null) {
                if ("com.android.externalstorage.documents".equals(authority)) {
                    int colon = docId.indexOf(':');
                    String vol = colon == -1 ? docId : docId.substring(0, colon);
                    String rel = colon == -1 ? "" : docId.substring(colon + 1);
                    if ("primary".equalsIgnoreCase(vol)) {
                        File extRoot = Environment.getExternalStorageDirectory();
                        return rel.isEmpty() ? extRoot : new File(extRoot, rel);
                    } else if (!vol.isEmpty()) {
                        File storageVol = new File("/storage/" + vol);
                        if (storageVol.exists()) {
                            return rel.isEmpty() ? storageVol : new File(storageVol, rel);
                        }
                    }
                } else if ("com.android.providers.downloads.documents".equals(authority)) {
                    if (docId.startsWith("raw:")) {
                        return new File(docId.substring(4));
                    }
                    String numStr = docId.startsWith("msf:") ? docId.substring(4) : docId;
                    try {
                        long id = Long.parseLong(numStr);
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            Uri dlUri = ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, id);
                            File fromStore = queryMediaStorePath(ctx, dlUri);
                            if (fromStore != null) return fromStore;
                        }
                        File legacy = queryMediaStorePath(
                            ctx,
                            ContentUris.withAppendedId(Uri.parse("content://downloads/public_downloads"), id)
                        );
                        if (legacy != null) return legacy;
                    } catch (NumberFormatException ignored) {
                    }
                } else if ("com.android.providers.media.documents".equals(authority)) {
                    int colon = docId.indexOf(':');
                    if (colon > 0) {
                        String type = docId.substring(0, colon);
                        String idStr = docId.substring(colon + 1);
                        try {
                            long id = Long.parseLong(idStr);
                            Uri base = null;
                            if ("image".equals(type)) base = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                            else if ("video".equals(type)) base = MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
                            else if ("audio".equals(type)) base = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
                            else base = MediaStore.Files.getContentUri("external");
                            if (base != null) {
                                File f = queryMediaStorePath(ctx, ContentUris.withAppendedId(base, id));
                                if (f != null) return f;
                            }
                        } catch (NumberFormatException ignored) {
                        }
                    }
                }
            }
        }

        return queryMediaStorePath(ctx, uri);
    }

    private static File queryMediaStorePath(Context ctx, Uri uri) {
        if (uri == null) return null;
        ContentResolver resolver = ctx.getContentResolver();
        try (Cursor c = resolver.query(uri, new String[]{MediaStore.MediaColumns.DATA}, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(MediaStore.MediaColumns.DATA);
                if (idx >= 0) {
                    String data = c.getString(idx);
                    if (data != null && !data.isEmpty()) {
                        return new File(data);
                    }
                }
            }
        } catch (Exception ignored) {
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try (Cursor c = resolver.query(
                uri,
                new String[]{MediaStore.MediaColumns.RELATIVE_PATH, MediaStore.MediaColumns.DISPLAY_NAME},
                null,
                null,
                null
            )) {
                if (c != null && c.moveToFirst()) {
                    int relIdx = c.getColumnIndex(MediaStore.MediaColumns.RELATIVE_PATH);
                    int nameIdx = c.getColumnIndex(MediaStore.MediaColumns.DISPLAY_NAME);
                    String rel = relIdx >= 0 ? c.getString(relIdx) : null;
                    String name = nameIdx >= 0 ? c.getString(nameIdx) : null;
                    if (rel != null && !rel.isEmpty() && name != null && !name.isEmpty()) {
                        File root = Environment.getExternalStorageDirectory();
                        return new File(new File(root, rel), name);
                    }
                }
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    public static File resolveOutputDirectory(Context ctx, Uri sourceUri) {
        if (sourceUri == null) return null;
        File resolved = resolveSourceFileOrDir(ctx, sourceUri);
        if (resolved == null) return null;

        boolean isTree = isTreeUriCompat(sourceUri);
        if (isTree || resolved.isDirectory()) {
            // When packing a user-selected folder (e.g. /Games/Halo -> Halo.iso), write into its parent folder
            File parent = resolved.getParentFile();
            if (parent != null && parent.isDirectory() && parent.canWrite()) {
                return parent;
            }
            if (resolved.isDirectory() && resolved.canWrite()) {
                return resolved;
            }
            return null;
        }
        File parent = resolved.getParentFile();
        if (parent != null && parent.isDirectory() && parent.canWrite()) {
            return parent;
        }
        return null;
    }

    public static String formatReadablePath(File file) {
        if (file == null) return "";
        String abs = file.getAbsolutePath();
        String extRoot = Environment.getExternalStorageDirectory().getAbsolutePath();
        if (abs.startsWith(extRoot + "/")) {
            return abs.substring(extRoot.length() + 1);
        }
        return abs;
    }

    private static String extractDownloadsSubdir(File dir) {
        if (dir == null) return Environment.DIRECTORY_DOWNLOADS;
        String rel = formatReadablePath(dir);
        if (rel.equals(Environment.DIRECTORY_DOWNLOADS) || rel.startsWith(Environment.DIRECTORY_DOWNLOADS + "/")) {
            return rel;
        }
        return Environment.DIRECTORY_DOWNLOADS;
    }

    public static FinalRomNativeOutput open(Context ctx, String rawFilename, String mimeType) throws IOException {
        return open(ctx, rawFilename, mimeType, null);
    }

    public static FinalRomNativeOutput open(
        Context ctx,
        String rawFilename,
        String mimeType,
        Uri sourceUri
    ) throws IOException {
        String safe = sanitizeFilename(rawFilename);
        String mime = (mimeType == null || mimeType.isEmpty()) ? "application/octet-stream" : mimeType;

        File sourceFile = resolveSourceFileOrDir(ctx, sourceUri);
        File sourceDir = resolveOutputDirectory(ctx, sourceUri);

        if (sourceDir != null && sourceDir.isDirectory() && sourceDir.canWrite()) {
            File target = new File(sourceDir, safe);
            if (sourceFile != null && !sourceFile.isDirectory()) {
                try {
                    if (target.getCanonicalPath().equals(sourceFile.getCanonicalPath())) {
                        int dot = safe.lastIndexOf('.');
                        String renamed = dot > 0
                            ? safe.substring(0, dot) + "_out" + safe.substring(dot)
                            : safe + "_out";
                        target = new File(sourceDir, renamed);
                    }
                } catch (IOException ignored) {
                }
            }
            if (target.exists()) {
                //noinspection ResultOfMethodCallIgnored
                target.delete();
            }
            RandomAccessFile raf = new RandomAccessFile(target, "rw");
            return new FinalRomNativeOutput(
                ctx,
                target.getName(),
                formatReadablePath(target),
                null,
                target,
                null,
                raf,
                raf.getChannel()
            );
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            File fallbackFileDir = sourceFile != null ? sourceFile.getParentFile() : null;
            String relDir = extractDownloadsSubdir(fallbackFileDir);

            ContentResolver resolver = ctx.getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, safe);
            values.put(MediaStore.Downloads.MIME_TYPE, mime);
            values.put(MediaStore.Downloads.RELATIVE_PATH, relDir);
            values.put(MediaStore.Downloads.IS_PENDING, 1);

            Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) {
                throw new IOException("Failed to create MediaStore output for " + safe);
            }
            try {
                ParcelFileDescriptor pfd = resolver.openFileDescriptor(uri, "rw");
                if (pfd == null) throw new IOException("Null ParcelFileDescriptor");
                FileOutputStream fos = new FileOutputStream(pfd.getFileDescriptor());
                String disp = relDir.endsWith("/") ? relDir + safe : relDir + "/" + safe;
                return new FinalRomNativeOutput(ctx, safe, disp, uri, null, pfd, null, fos.getChannel());
            } catch (Exception e) {
                resolver.delete(uri, null, null);
                throw new IOException("Failed to open writable MediaStore descriptor: " + e.getMessage(), e);
            }
        } else {
            File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            if (!dir.exists() && !dir.mkdirs()) {
                throw new IOException("Could not create Downloads directory");
            }
            File target = new File(dir, safe);
            if (target.exists()) {
                //noinspection ResultOfMethodCallIgnored
                target.delete();
            }
            RandomAccessFile raf = new RandomAccessFile(target, "rw");
            return new FinalRomNativeOutput(
                ctx,
                target.getName(),
                formatReadablePath(target),
                null,
                target,
                null,
                raf,
                raf.getChannel()
            );
        }
    }

    public static File openWritableDirectory(Context ctx, Uri sourceUri, String folderName) {
        File parentDir = resolveOutputDirectory(ctx, sourceUri);
        if (parentDir == null) {
            File dl = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            if (dl != null && dl.isDirectory() && dl.canWrite()) {
                parentDir = dl;
            }
        }
        if (parentDir == null || !parentDir.isDirectory() || !parentDir.canWrite()) {
            return null;
        }
        String safeDir = sanitizeFilename(folderName);
        File target = new File(parentDir, safeDir);
        if (!target.exists() && !target.mkdirs()) {
            return null;
        }
        if (!target.isDirectory() || !target.canWrite()) {
            return null;
        }
        return target;
    }

    public static File createSafeChildFile(File rootDir, String relativePath) throws IOException {
        String clean = (relativePath == null ? "" : relativePath).replace('\0', '_').replace('\\', '/');
        String[] rawParts = clean.split("/");
        StringBuilder relBuilder = new StringBuilder();
        for (String part : rawParts) {
            if (part == null || part.isEmpty() || ".".equals(part) || "..".equals(part)) continue;
            String safePart = part.replaceAll("[\\\\:*?\"<>|\\x00-\\x1f]", "_").trim();
            if (safePart.isEmpty() || ".".equals(safePart) || "..".equals(safePart)) continue;
            if (relBuilder.length() > 0) relBuilder.append(File.separatorChar);
            relBuilder.append(safePart);
        }
        if (relBuilder.length() == 0) {
            throw new IOException("Empty target path: " + relativePath);
        }
        File outFile = new File(rootDir, relBuilder.toString());
        String rootCanon = rootDir.getCanonicalPath();
        String fileCanon = outFile.getCanonicalPath();
        if (!fileCanon.equals(rootCanon) && !fileCanon.startsWith(rootCanon + File.separator)) {
            throw new IOException("Unsafe path traversal: " + relativePath);
        }
        File parent = outFile.getParentFile();
        if (parent != null && !parent.isDirectory()) {
            synchronized (FinalRomNativeOutput.class) {
                if (!parent.isDirectory() && !parent.mkdirs() && !parent.isDirectory()) {
                    throw new IOException("Failed to create folder: " + parent.getAbsolutePath());
                }
            }
        }
        return outFile;
    }

    private static List<String> sanitizeRelSegments(String relativePath) {
        List<String> segs = new ArrayList<>(6);
        if (relativePath == null || relativePath.isEmpty()) return segs;
        int n = relativePath.length();
        StringBuilder cur = new StringBuilder();
        for (int i = 0; i <= n; i++) {
            char c = (i < n) ? relativePath.charAt(i) : '/';
            if (c == '/' || c == '\\') {
                if (cur.length() > 0) {
                    String s = cur.toString().trim();
                    cur.setLength(0);
                    if (!s.isEmpty() && !".".equals(s) && !"..".equals(s)) {
                        segs.add(s);
                    }
                }
            } else {
                if (c < 0x20 || c == ':' || c == '*' || c == '?' || c == '"' || c == '<' || c == '>' || c == '|') {
                    cur.append('_');
                } else {
                    cur.append(c);
                }
            }
        }
        return segs;
    }

    private static String sanitizeSingleSegment(String rawSeg) {
        if (rawSeg == null || rawSeg.isEmpty()) return "";
        int n = rawSeg.length();
        StringBuilder sb = null;
        for (int i = 0; i < n; i++) {
            char c = rawSeg.charAt(i);
            boolean bad = c < 0x20 || c == ':' || c == '*' || c == '?' || c == '"' || c == '<' || c == '>' || c == '|' || c == '/' || c == '\\';
            if (bad) {
                if (sb == null) {
                    sb = new StringBuilder(n);
                    sb.append(rawSeg, 0, i);
                }
                sb.append('_');
            } else if (sb != null) {
                sb.append(c);
            }
        }
        String res = (sb != null ? sb.toString() : rawSeg).trim();
        if (res.isEmpty() || ".".equals(res) || "..".equals(res)) return "";
        return res;
    }

    public static List<File> resolveSafeChildFilesFast(File rootDir, List<String> relPaths) throws IOException {
        if (!rootDir.isDirectory() && !rootDir.mkdirs() && !rootDir.isDirectory()) {
            throw new IOException("Failed to create folder: " + rootDir.getAbsolutePath());
        }
        Map<String, File> dirCache = new HashMap<>(256);
        Map<String, File> rawPrefixCache = new HashMap<>(256);
        dirCache.put("", rootDir);
        rawPrefixCache.put("", rootDir);

        List<File> out = new ArrayList<>(relPaths.size());
        for (int i = 0; i < relPaths.size(); i++) {
            String raw = relPaths.get(i);
            if (raw == null || raw.isEmpty()) {
                throw new IOException("Empty target path");
            }
            int lastSlash = Math.max(raw.lastIndexOf('/'), raw.lastIndexOf('\\'));
            if (lastSlash > 0) {
                String rawDir = raw.substring(0, lastSlash);
                File cachedParent = rawPrefixCache.get(rawDir);
                String leaf = sanitizeSingleSegment(raw.substring(lastSlash + 1));
                if (cachedParent != null && !leaf.isEmpty()) {
                    out.add(new File(cachedParent, leaf));
                    continue;
                }
            }

            List<String> segs = sanitizeRelSegments(raw);
            if (segs.isEmpty()) {
                throw new IOException("Empty target path: " + raw);
            }
            int lastIdx = segs.size() - 1;
            File parentDir = rootDir;
            if (lastIdx > 0) {
                StringBuilder keySb = new StringBuilder();
                for (int j = 0; j < lastIdx; j++) {
                    if (j > 0) keySb.append('/');
                    keySb.append(segs.get(j));
                    String key = keySb.toString();
                    File cached = dirCache.get(key);
                    if (cached == null) {
                        File nextDir = new File(parentDir, segs.get(j));
                        if (!nextDir.isDirectory() && !nextDir.mkdirs() && !nextDir.isDirectory()) {
                            throw new IOException("Failed to create folder: " + nextDir.getAbsolutePath());
                        }
                        dirCache.put(key, nextDir);
                        cached = nextDir;
                    }
                    parentDir = cached;
                }
                if (lastSlash > 0) {
                    rawPrefixCache.put(raw.substring(0, lastSlash), parentDir);
                }
            }
            out.add(new File(parentDir, segs.get(lastIdx)));
        }
        return out;
    }

    public static void scanFileOrDirectory(Context ctx, File target) {
        if (target == null) return;
        MediaScannerConnection.scanFile(ctx, new String[]{target.getAbsolutePath()}, null, null);
    }

    public FileChannel getChannel() {
        return channel;
    }

    public String getFilename() {
        return filename;
    }

    public String getDisplayPath() {
        return displayPath;
    }

    public byte[] sha256Range(long startOffset, long length) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] buf = new byte[4 * 1024 * 1024];
        if (raf != null) {
            long pos = startOffset;
            long rem = length;
            while (rem > 0) {
                int take = (int) Math.min(buf.length, rem);
                ByteBuffer bb = ByteBuffer.wrap(buf, 0, take);
                int got = 0;
                while (bb.hasRemaining()) {
                    int n = channel.read(bb, pos + got);
                    if (n <= 0) break;
                    got += n;
                }
                if (got <= 0) {
                    throw new IOException("Unexpected EOF hashing output NCA at offset " + pos);
                }
                md.update(buf, 0, got);
                pos += got;
                rem -= got;
            }
            return md.digest();
        }
        channel.force(false);
        if (mediaUri != null) {
            try (ParcelFileDescriptor rPfd = ctx.getContentResolver().openFileDescriptor(mediaUri, "r");
                 java.io.FileInputStream fis = new java.io.FileInputStream(rPfd.getFileDescriptor());
                 FileChannel inCh = fis.getChannel()) {
                long pos = startOffset;
                long rem = length;
                while (rem > 0) {
                    int take = (int) Math.min(buf.length, rem);
                    ByteBuffer bb = ByteBuffer.wrap(buf, 0, take);
                    int got = 0;
                    while (bb.hasRemaining()) {
                        int n = inCh.read(bb, pos + got);
                        if (n <= 0) break;
                        got += n;
                    }
                    if (got <= 0) {
                        throw new IOException("Unexpected EOF hashing MediaStore NCA at offset " + pos);
                    }
                    md.update(buf, 0, got);
                    pos += got;
                    rem -= got;
                }
                return md.digest();
            }
        }
        throw new IOException("No readable backing handle available to compute NCA SHA-256.");
    }

    public String commit() throws IOException {
        channel.force(true);
        if (pfd != null) pfd.close();
        if (raf != null) raf.close();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && mediaUri != null) {
            ContentValues done = new ContentValues();
            done.put(MediaStore.Downloads.IS_PENDING, 0);
            ctx.getContentResolver().update(mediaUri, done, null, null);
        } else if (directFile != null) {
            MediaScannerConnection.scanFile(ctx, new String[]{directFile.getAbsolutePath()}, null, null);
        }
        committed = true;
        return displayPath;
    }

    @Override
    public void close() {
        if (committed) return;
        try {
            if (channel != null && channel.isOpen()) channel.close();
        } catch (IOException ignored) {}
        try {
            if (pfd != null) pfd.close();
        } catch (IOException ignored) {}
        try {
            if (raf != null) raf.close();
        } catch (IOException ignored) {}

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && mediaUri != null) {
            try {
                ctx.getContentResolver().delete(mediaUri, null, null);
            } catch (Exception ignored) {}
        } else if (directFile != null && directFile.exists()) {
            //noinspection ResultOfMethodCallIgnored
            directFile.delete();
        }
    }
}
