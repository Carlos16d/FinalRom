package com.yasome.final_rom;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;

import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.channels.FileChannel;

public final class FinalRomNativeOutput implements AutoCloseable {
    private final Context ctx;
    private final String filename;
    private final Uri mediaUri;
    private final File legacyFile;
    private final ParcelFileDescriptor pfd;
    private final RandomAccessFile raf;
    private final FileChannel channel;
    private boolean committed = false;

    private FinalRomNativeOutput(
        Context ctx,
        String filename,
        Uri mediaUri,
        File legacyFile,
        ParcelFileDescriptor pfd,
        RandomAccessFile raf,
        FileChannel channel
    ) {
        this.ctx = ctx;
        this.filename = filename;
        this.mediaUri = mediaUri;
        this.legacyFile = legacyFile;
        this.pfd = pfd;
        this.raf = raf;
        this.channel = channel;
    }

    public static FinalRomNativeOutput open(Context ctx, String rawFilename, String mimeType) throws IOException {
        String safe = (rawFilename == null || rawFilename.trim().isEmpty())
            ? "output.bin"
            : rawFilename.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        String mime = (mimeType == null || mimeType.isEmpty()) ? "application/octet-stream" : mimeType;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentResolver resolver = ctx.getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, safe);
            values.put(MediaStore.Downloads.MIME_TYPE, mime);
            values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/FinalROM");
            values.put(MediaStore.Downloads.IS_PENDING, 1);

            Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) {
                throw new IOException("Failed to create MediaStore output for " + safe);
            }
            try {
                ParcelFileDescriptor pfd = resolver.openFileDescriptor(uri, "rw");
                if (pfd == null) throw new IOException("Null ParcelFileDescriptor");
                java.io.FileOutputStream fos = new java.io.FileOutputStream(pfd.getFileDescriptor());
                return new FinalRomNativeOutput(ctx, safe, uri, null, pfd, null, fos.getChannel());
            } catch (Exception e) {
                resolver.delete(uri, null, null);
                throw new IOException("Failed to open writable MediaStore descriptor: " + e.getMessage(), e);
            }
        } else {
            File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "FinalROM");
            if (!dir.exists() && !dir.mkdirs()) {
                throw new IOException("Could not create Downloads/FinalROM directory");
            }
            File target = new File(dir, safe);
            if (target.exists()) //noinspection ResultOfMethodCallIgnored
                target.delete();
            RandomAccessFile raf = new RandomAccessFile(target, "rw");
            return new FinalRomNativeOutput(ctx, safe, null, target, null, raf, raf.getChannel());
        }
    }

    public FileChannel getChannel() {
        return channel;
    }

    public String getFilename() {
        return filename;
    }

    public String commit() throws IOException {
        channel.force(true);
        if (pfd != null) pfd.close();
        if (raf != null) raf.close();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && mediaUri != null) {
            ContentValues done = new ContentValues();
            done.put(MediaStore.Downloads.IS_PENDING, 0);
            ctx.getContentResolver().update(mediaUri, done, null, null);
        } else if (legacyFile != null) {
            MediaScannerConnection.scanFile(ctx, new String[]{legacyFile.getAbsolutePath()}, null, null);
        }
        committed = true;
        return "Downloads/FinalROM/" + filename;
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
        } else if (legacyFile != null && legacyFile.exists()) {
            //noinspection ResultOfMethodCallIgnored
            legacyFile.delete();
        }
    }
}
