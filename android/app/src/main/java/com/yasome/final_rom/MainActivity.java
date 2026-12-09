package com.yasome.final_rom;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import com.getcapacitor.BridgeActivity;

import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new FinalRomNativeBridge(), "FinalRomAndroid");
        }
    }

    private static class DownloadSession {
        final String filename;
        final OutputStream stream;
        final Uri mediaUri;
        final File legacyFile;

        DownloadSession(String filename, OutputStream stream, Uri mediaUri, File legacyFile) {
            this.filename = filename;
            this.stream = stream;
            this.mediaUri = mediaUri;
            this.legacyFile = legacyFile;
        }
    }

    public class FinalRomNativeBridge {
        private final Map<String, DownloadSession> sessions = new ConcurrentHashMap<>();

        private String sanitizeFilename(String raw) {
            if (raw == null || raw.trim().isEmpty()) {
                return "output.bin";
            }
            return raw.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        }

        @JavascriptInterface
        public String beginDownload(String rawFilename, String mimeType) {
            String filename = sanitizeFilename(rawFilename);
            String mime = (mimeType == null || mimeType.isEmpty()) ? "application/octet-stream" : mimeType;
            String id = UUID.randomUUID().toString();

            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = getApplicationContext().getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
                    values.put(MediaStore.Downloads.MIME_TYPE, mime);
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/FinalROM");
                    values.put(MediaStore.Downloads.IS_PENDING, 1);

                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        return "";
                    }
                    OutputStream rawOut = resolver.openOutputStream(uri, "w");
                    if (rawOut == null) {
                        resolver.delete(uri, null, null);
                        return "";
                    }
                    OutputStream buffered = new BufferedOutputStream(rawOut, 1024 * 1024);
                    sessions.put(id, new DownloadSession(filename, buffered, uri, null));
                    return id;
                } else {
                    File dir = new File(
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                        "FinalROM"
                    );
                    if (!dir.exists() && !dir.mkdirs()) {
                        return "";
                    }
                    File target = new File(dir, filename);
                    OutputStream buffered = new BufferedOutputStream(new FileOutputStream(target), 1024 * 1024);
                    sessions.put(id, new DownloadSession(filename, buffered, null, target));
                    return id;
                }
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean writeChunk(String id, String base64Chunk) {
            DownloadSession session = sessions.get(id);
            if (session == null || base64Chunk == null) {
                return false;
            }
            try {
                byte[] bytes = Base64.decode(base64Chunk, Base64.DEFAULT);
                session.stream.write(bytes);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String finishDownload(String id) {
            DownloadSession session = sessions.remove(id);
            if (session == null) {
                return "";
            }
            try {
                session.stream.flush();
                session.stream.close();

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && session.mediaUri != null) {
                    ContentValues done = new ContentValues();
                    done.put(MediaStore.Downloads.IS_PENDING, 0);
                    getApplicationContext().getContentResolver().update(session.mediaUri, done, null, null);
                } else if (session.legacyFile != null) {
                    MediaScannerConnection.scanFile(
                        getApplicationContext(),
                        new String[]{session.legacyFile.getAbsolutePath()},
                        null,
                        null
                    );
                }

                final String label = "Downloads/FinalROM/" + session.filename;
                runOnUiThread(() ->
                    Toast.makeText(getApplicationContext(), "Salvo em " + label, Toast.LENGTH_LONG).show()
                );
                return label;
            } catch (IOException e) {
                return "";
            }
        }

        @JavascriptInterface
        public void abortDownload(String id) {
            DownloadSession session = sessions.remove(id);
            if (session == null) {
                return;
            }
            try {
                session.stream.close();
            } catch (IOException ignored) {
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && session.mediaUri != null) {
                try {
                    getApplicationContext().getContentResolver().delete(session.mediaUri, null, null);
                } catch (Exception ignored) {
                }
            } else if (session.legacyFile != null && session.legacyFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                session.legacyFile.delete();
            }
        }
    }
}
