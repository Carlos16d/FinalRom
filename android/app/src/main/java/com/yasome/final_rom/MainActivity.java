package com.yasome.final_rom;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {

    private static final int REQ_OPEN_FILES = 41001;
    private static final int REQ_MANAGE_STORAGE = 41002;
    private static final int REQ_OPEN_FOLDER = 41003;

    private String pendingPickCallbackId;
    private String pendingFolderCallbackId;
    private String serverToken;
    private volatile int serverPort = -1;
    private final CountDownLatch serverBoundLatch = new CountDownLatch(1);
    private ServerSocket loopbackSocket;
    private Thread serverThread;
    private volatile boolean serverRunning = false;

    private volatile float safeTopDp = 0f;
    private volatile float safeBottomDp = 0f;
    private volatile float safeLeftDp = 0f;
    private volatile float safeRightDp = 0f;

    private final ExecutorService jobExecutor = Executors.newCachedThreadPool();
    private final Map<String, AtomicBoolean> activeJobs = new ConcurrentHashMap<>();
    private final Map<String, FinalRomNativeOutput> legacyStreamSessions = new ConcurrentHashMap<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setupEdgeToEdge();
        startLoopbackSaveServer();
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView wv = this.bridge.getWebView();
            WebSettings ws = wv.getSettings();
            ws.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
            ws.setAllowFileAccess(true);
            wv.addJavascriptInterface(new FinalRomNativeBridge(), "FinalRomAndroid");
        }
    }

    private void setupEdgeToEdge() {
        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(lp);
        }

        View decor = window.getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(decor, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            float density = Math.max(1f, getResources().getDisplayMetrics().density);
            safeTopDp = Math.round((bars.top / density) * 10f) / 10f;
            safeBottomDp = Math.round((bars.bottom / density) * 10f) / 10f;
            safeLeftDp = Math.round((bars.left / density) * 10f) / 10f;
            safeRightDp = Math.round((bars.right / density) * 10f) / 10f;
            pushSafeAreaVarsToWeb();
            return windowInsets;
        });
        ViewCompat.requestApplyInsets(decor);
    }

    private void pushSafeAreaVarsToWeb() {
        String js = String.format(
            Locale.US,
            "(function(){var r=document.documentElement.style;"
                + "r.setProperty('--safe-top','%.1fpx');"
                + "r.setProperty('--safe-bottom','%.1fpx');"
                + "r.setProperty('--safe-left','%.1fpx');"
                + "r.setProperty('--safe-right','%.1fpx');})();",
            safeTopDp, safeBottomDp, safeLeftDp, safeRightDp
        );
        emitToWeb(js);
    }

    @Override
    public void onDestroy() {
        serverRunning = false;
        try {
            if (loopbackSocket != null) loopbackSocket.close();
        } catch (IOException ignored) {}
        jobExecutor.shutdownNow();
        super.onDestroy();
    }

    private void emitToWeb(String jsCall) {
        runOnUiThread(() -> {
            if (bridge != null && bridge.getWebView() != null) {
                bridge.getWebView().evaluateJavascript(jsCall, null);
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_OPEN_FILES) {
            String cbId = pendingPickCallbackId;
            pendingPickCallbackId = null;
            JSONArray results = new JSONArray();
            if (resultCode == Activity.RESULT_OK && data != null) {
                ContentResolver resolver = getContentResolver();
                ClipData clip = data.getClipData();
                if (clip != null) {
                    for (int i = 0; i < clip.getItemCount(); i++) {
                        Uri u = clip.getItemAt(i).getUri();
                        if (u != null) addUriMeta(resolver, u, results);
                    }
                } else if (data.getData() != null) {
                    addUriMeta(resolver, data.getData(), results);
                }
            }
            if (cbId != null) {
                String json = JSONObject.quote(results.toString());
                emitToWeb("window.__finalRomFilesPicked && window.__finalRomFilesPicked(" + JSONObject.quote(cbId) + ", JSON.parse(" + json + "))");
            }
            return;
        }
        if (requestCode == REQ_OPEN_FOLDER) {
            String cbId = pendingFolderCallbackId;
            pendingFolderCallbackId = null;
            if (resultCode != Activity.RESULT_OK || data == null || data.getData() == null) {
                if (cbId != null) {
                    emitToWeb("window.__finalRomFolderPicked && window.__finalRomFolderPicked(" + JSONObject.quote(cbId) + ", null)");
                }
                return;
            }
            final Uri treeUri = data.getData();
            try {
                getContentResolver().takePersistableUriPermission(treeUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (Exception ignored) {
            }
            jobExecutor.execute(() -> {
                JSONObject info = summarizePickedFolder(treeUri);
                if (cbId != null) {
                    String quoted = info != null ? ("JSON.parse(" + JSONObject.quote(info.toString()) + ")") : "null";
                    emitToWeb("window.__finalRomFolderPicked && window.__finalRomFolderPicked(" + JSONObject.quote(cbId) + ", " + quoted + ")");
                }
            });
            return;
        }
        if (requestCode == REQ_MANAGE_STORAGE) {
            boolean granted = Build.VERSION.SDK_INT < Build.VERSION_CODES.R || Environment.isExternalStorageManager();
            emitToWeb("window.__finalRomStoragePermissionChanged && window.__finalRomStoragePermissionChanged(" + granted + ")");
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    private JSONObject summarizePickedFolder(Uri treeUri) {
        try {
            String folderName = "folder";
            long[] counts = new long[2]; // [fileCount, totalBytes]
            File directDir = FinalRomNativeOutput.resolveSourceFileOrDir(getApplicationContext(), treeUri);
            if (directDir != null && directDir.isDirectory() && directDir.canRead()) {
                folderName = directDir.getName();
                walkDiskSummary(directDir, counts);
            } else {
                String docId = DocumentsContract.getTreeDocumentId(treeUri);
                if (docId != null) {
                    int slash = Math.max(docId.lastIndexOf('/'), docId.lastIndexOf(':'));
                    if (slash >= 0 && slash + 1 < docId.length()) {
                        folderName = docId.substring(slash + 1);
                    } else if (!docId.isEmpty()) {
                        folderName = docId;
                    }
                }
                walkSafSummary(getContentResolver(), treeUri, docId, counts);
            }
            return new JSONObject()
                .put("uri", treeUri.toString())
                .put("name", folderName)
                .put("fileCount", counts[0])
                .put("totalBytes", counts[1]);
        } catch (Exception e) {
            return null;
        }
    }

    private static void walkDiskSummary(File dir, long[] counts) {
        File[] list = dir.listFiles();
        if (list == null) return;
        for (File f : list) {
            String n = f.getName();
            if (n.startsWith("._") || ".DS_Store".equalsIgnoreCase(n) || "Thumbs.db".equalsIgnoreCase(n)) continue;
            if (f.isDirectory()) {
                walkDiskSummary(f, counts);
            } else if (f.isFile()) {
                counts[0]++;
                counts[1] += f.length();
            }
        }
    }

    private static void walkSafSummary(ContentResolver resolver, Uri treeUri, String docId, long[] counts) {
        Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, docId);
        try (Cursor c = resolver.query(
            childrenUri,
            new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE,
                DocumentsContract.Document.COLUMN_SIZE
            },
            null, null, null
        )) {
            if (c == null) return;
            while (c.moveToNext()) {
                String cId = c.getString(0);
                String n = c.getString(1);
                String mime = c.getString(2);
                long sz = c.getLong(3);
                if (n == null || n.startsWith("._") || ".DS_Store".equalsIgnoreCase(n)) continue;
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    walkSafSummary(resolver, treeUri, cId, counts);
                } else {
                    counts[0]++;
                    counts[1] += Math.max(0L, sz);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private void addUriMeta(ContentResolver resolver, Uri uri, JSONArray arr) {
        try {
            resolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception ignored) {
        }
        String name = "file.bin";
        long size = 0;
        try (Cursor cursor = resolver.query(uri, new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                int sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE);
                if (nameIdx >= 0 && cursor.getString(nameIdx) != null) name = cursor.getString(nameIdx);
                if (sizeIdx >= 0) size = cursor.getLong(sizeIdx);
            }
        } catch (Exception ignored) {
        }
        if (size <= 0) {
            try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(uri, "r")) {
                if (pfd != null) size = pfd.getStatSize();
            } catch (Exception ignored) {
            }
        }
        try {
            JSONObject obj = new JSONObject();
            obj.put("uri", uri.toString());
            obj.put("name", name);
            obj.put("size", size);
            arr.put(obj);
        } catch (Exception ignored) {
        }
    }

    private void startLoopbackSaveServer() {
        serverToken = UUID.randomUUID().toString();
        serverRunning = true;
        serverThread = new Thread(() -> {
            try (ServerSocket ss = new ServerSocket(0, 16, InetAddress.getByName("127.0.0.1"))) {
                loopbackSocket = ss;
                serverPort = ss.getLocalPort();
                serverBoundLatch.countDown();
                while (serverRunning) {
                    Socket sock = ss.accept();
                    jobExecutor.execute(() -> handleLoopbackUpload(sock));
                }
            } catch (IOException ignored) {
                serverBoundLatch.countDown();
            }
        }, "FinalRomSaveLoopback");
        serverThread.setDaemon(true);
        serverThread.start();
    }

    private void handleLoopbackUpload(Socket sock) {
        try (Socket s = sock;
             InputStream rawIn = new BufferedInputStream(s.getInputStream(), 256 * 1024);
             OutputStream rawOut = s.getOutputStream()) {

            StringBuilder hdrBuf = new StringBuilder();
            int prev = -1, cur;
            int lineBreakRun = 0;
            while ((cur = rawIn.read()) != -1) {
                hdrBuf.append((char) cur);
                if (prev == '\r' && cur == '\n') {
                    lineBreakRun++;
                    if (lineBreakRun == 2) break;
                } else if (cur != '\r') {
                    lineBreakRun = 0;
                }
                prev = cur;
                if (hdrBuf.length() > 32768) return;
            }

            String headerStr = hdrBuf.toString();
            String[] lines = headerStr.split("\r\n");
            if (lines.length == 0) return;
            String[] reqParts = lines[0].split(" ");
            String method = reqParts.length > 0 ? reqParts[0] : "";
            String target = reqParts.length > 1 ? reqParts[1] : "/";

            if ("OPTIONS".equalsIgnoreCase(method)) {
                String resp = "HTTP/1.1 204 No Content\r\n"
                    + "Access-Control-Allow-Origin: *\r\n"
                    + "Access-Control-Allow-Methods: POST, OPTIONS\r\n"
                    + "Access-Control-Allow-Headers: Content-Type\r\n"
                    + "Connection: close\r\n\r\n";
                rawOut.write(resp.getBytes(StandardCharsets.US_ASCII));
                rawOut.flush();
                return;
            }

            long contentLength = -1;
            for (int i = 1; i < lines.length; i++) {
                int colon = lines[i].indexOf(':');
                if (colon > 0) {
                    String k = lines[i].substring(0, colon).trim().toLowerCase(Locale.ROOT);
                    String v = lines[i].substring(colon + 1).trim();
                    if ("content-length".equals(k)) {
                        contentLength = Long.parseLong(v);
                    }
                }
            }

            Uri uri = Uri.parse("http://localhost" + target);
            String token = uri.getQueryParameter("token");
            String name = uri.getQueryParameter("name");
            String mime = uri.getQueryParameter("mime");
            String sourceUriStr = uri.getQueryParameter("sourceUri");
            Uri sourceUri = (sourceUriStr != null && !sourceUriStr.isEmpty()) ? Uri.parse(sourceUriStr) : null;

            if (!"POST".equalsIgnoreCase(method) || token == null || !token.equals(serverToken) || contentLength < 0) {
                String resp = "HTTP/1.1 403 Forbidden\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n";
                rawOut.write(resp.getBytes(StandardCharsets.US_ASCII));
                return;
            }

            String savedLabel;
            try (FinalRomNativeOutput out = FinalRomNativeOutput.open(getApplicationContext(), name, mime, sourceUri)) {
                FileChannel ch = out.getChannel();
                byte[] buf = new byte[1024 * 1024];
                long remaining = contentLength;
                while (remaining > 0) {
                    int n = rawIn.read(buf, 0, (int) Math.min(buf.length, remaining));
                    if (n <= 0) throw new IOException("Truncated upload stream");
                    ByteBuffer bb = ByteBuffer.wrap(buf, 0, n);
                    while (bb.hasRemaining()) ch.write(bb);
                    remaining -= n;
                }
                savedLabel = out.commit();
            }

            final String toastMsg = "Salvo em " + savedLabel;
            runOnUiThread(() -> Toast.makeText(getApplicationContext(), toastMsg, Toast.LENGTH_LONG).show());

            String body = new JSONObject().put("path", savedLabel).toString();
            byte[] bodyBytes = body.getBytes(StandardCharsets.UTF_8);
            String resp = "HTTP/1.1 200 OK\r\n"
                + "Access-Control-Allow-Origin: *\r\n"
                + "Content-Type: application/json\r\n"
                + "Content-Length: " + bodyBytes.length + "\r\n"
                + "Connection: close\r\n\r\n";
            rawOut.write(resp.getBytes(StandardCharsets.US_ASCII));
            rawOut.write(bodyBytes);
            rawOut.flush();
        } catch (Exception e) {
            try {
                byte[] err = ("{\"error\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}").getBytes(StandardCharsets.UTF_8);
                String resp = "HTTP/1.1 500 Internal Server Error\r\nAccess-Control-Allow-Origin: *\r\nContent-Length: " + err.length + "\r\nConnection: close\r\n\r\n";
                sock.getOutputStream().write(resp.getBytes(StandardCharsets.US_ASCII));
                sock.getOutputStream().write(err);
            } catch (Exception ignored) {
            }
        }
    }

    public class FinalRomNativeBridge {

        @JavascriptInterface
        public boolean isNativeAndroid() {
            return true;
        }

        @JavascriptInterface
        public String getSafeAreaInsets() {
            try {
                return new JSONObject()
                    .put("top", safeTopDp)
                    .put("bottom", safeBottomDp)
                    .put("left", safeLeftDp)
                    .put("right", safeRightDp)
                    .toString();
            } catch (Exception e) {
                return "{\"top\":0,\"bottom\":0,\"left\":0,\"right\":0}";
            }
        }

        @JavascriptInterface
        public void setSystemBarsTheme(boolean isLight) {
            runOnUiThread(() -> {
                WindowInsetsControllerCompat ctrl = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                if (ctrl != null) {
                    ctrl.setAppearanceLightStatusBars(isLight);
                    ctrl.setAppearanceLightNavigationBars(isLight);
                }
            });
        }

        @JavascriptInterface
        public String getSaveServerInfo() {
            try {
                if (serverPort <= 0) {
                    serverBoundLatch.await(800, TimeUnit.MILLISECONDS);
                }
                if (serverPort <= 0) return "";
                return new JSONObject()
                    .put("url", "http://127.0.0.1:" + serverPort + "/save")
                    .put("token", serverToken)
                    .toString();
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean hasAllFilesAccess() {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return true;
            return Environment.isExternalStorageManager();
        }

        @JavascriptInterface
        public void requestAllFilesAccess() {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
                emitToWeb("window.__finalRomStoragePermissionChanged && window.__finalRomStoragePermissionChanged(true)");
                return;
            }
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION);
                    i.setData(Uri.parse("package:" + getPackageName()));
                    startActivityForResult(i, REQ_MANAGE_STORAGE);
                } catch (Exception e) {
                    Intent i = new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION);
                    startActivityForResult(i, REQ_MANAGE_STORAGE);
                }
            });
        }

        @JavascriptInterface
        public void pickNativeFiles(String callbackId, boolean multiple) {
            pendingPickCallbackId = callbackId;
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                startActivityForResult(intent, REQ_OPEN_FILES);
            });
        }

        @JavascriptInterface
        public void pickNativeFolder(String callbackId) {
            pendingFolderCallbackId = callbackId;
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                intent.addFlags(
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
                );
                startActivityForResult(intent, REQ_OPEN_FOLDER);
            });
        }

        @JavascriptInterface
        public String readNativeTextFile(String uriStr) {
            try (InputStream is = getContentResolver().openInputStream(Uri.parse(uriStr))) {
                if (is == null) return "";
                ByteArrayOutputStream baos = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n;
                int total = 0;
                while ((n = is.read(buf)) > 0) {
                    baos.write(buf, 0, n);
                    total += n;
                    if (total > 2 * 1024 * 1024) break;
                }
                return new String(baos.toByteArray(), StandardCharsets.UTF_8);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public String inspectNativeFile(String uriStr) {
            try {
                Uri uri = Uri.parse(uriStr);
                ContentResolver resolver = getContentResolver();
                try (ParcelFileDescriptor pfd = resolver.openFileDescriptor(uri, "r");
                     FileInputStream fis = new FileInputStream(pfd.getFileDescriptor());
                     FileChannel ch = fis.getChannel()) {

                    long size = ch.size();
                    byte[] hdr = new byte[(int) Math.min(256, size)];
                    ByteBuffer bb = ByteBuffer.wrap(hdr);
                    ch.read(bb, 0);

                    JSONObject res = new JSONObject();
                    res.put("bytes", size);
                    boolean isDvd = size > 800L * 1024L * 1024L;
                    boolean isXbox = false;

                    if (hdr.length >= 124 && "MComprHD".equals(new String(hdr, 0, 8, StandardCharsets.US_ASCII))) {
                        ByteBuffer dv = ByteBuffer.wrap(hdr);
                        int ver = dv.getInt(12);
                        res.put("chdVersion", ver);
                        if (ver == 5) {
                            long logical = dv.getLong(32);
                            int hunkBytes = dv.getInt(56);
                            int unitBytes = dv.getInt(60);
                            isDvd = unitBytes == 2048 || logical > 800L * 1024L * 1024L;
                            res.put("logicalBytes", logical);
                            res.put("hunkBytes", hunkBytes);
                            JSONArray codecs = new JSONArray();
                            for (int i = 0; i < 4; i++) {
                                String tag = new String(hdr, 16 + i * 4, 4, StandardCharsets.US_ASCII).replace("\0", "");
                                if (!tag.isEmpty()) codecs.put(tag);
                            }
                            res.put("codecs", codecs);
                        } else if (ver == 3 || ver == 4) {
                            long logical = dv.getLong(28);
                            int hunkBytes = dv.getInt(44);
                            isDvd = (hunkBytes % 2048 == 0 && hunkBytes % 2448 != 0) || logical > 800L * 1024L * 1024L;
                            res.put("logicalBytes", logical);
                            res.put("hunkBytes", hunkBytes);
                            JSONArray codecs = new JSONArray();
                            codecs.put("zlib");
                            res.put("codecs", codecs);
                        }
                    } else if (size >= 0x10000 + 20) {
                        byte[] xdv = new byte[20];
                        ch.read(ByteBuffer.wrap(xdv), 0x10000);
                        if ("MICROSOFT*XBOX*MEDIA".equals(new String(xdv, StandardCharsets.US_ASCII))) {
                            isXbox = true;
                            isDvd = true;
                        }
                    }
                    res.put("isDvd", isDvd);
                    res.put("isXbox", isXbox);
                    return res.toString();
                }
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public String verifyNativePatch(String patchUriStr, String patchName, String romUriStr) {
            return FinalRomPatcherEngine.verifyPatchCompatibility(
                getApplicationContext(),
                Uri.parse(patchUriStr),
                patchName,
                Uri.parse(romUriStr)
            );
        }

        @JavascriptInterface
        public String inspectNativeXbox(String uriStr) {
            return FinalRomXboxEngine.inspectXboxImage(getApplicationContext(), Uri.parse(uriStr));
        }

        @JavascriptInterface
        public String inspectNativeSwitch(String uriStr, String name) {
            return FinalRomSwitchEngine.inspectContainer(getApplicationContext(), Uri.parse(uriStr), name);
        }

        @JavascriptInterface
        public String inspectNativeSwitchPackages(String uriStr, String name, String keysText) {
            return FinalRomSwitchEngine.inspectSplitPackages(getApplicationContext(), Uri.parse(uriStr), name, keysText);
        }

        @JavascriptInterface
        public void startNative3dsJob(String jobId, String action, String uriStr, String outputName, String keysText, boolean trim) {
            AtomicBoolean cancelled = new AtomicBoolean(false);
            activeJobs.put(jobId, cancelled);
            jobExecutor.execute(() -> {
                FinalRomCrypto3ds.ProgressCallback cb = (frac, msg) -> emitProgress(jobId, frac, msg);
                try {
                    Uri uri = Uri.parse(uriStr);
                    FinalRomCrypto3ds.ThreeDsKeys keys = FinalRomCrypto3ds.parseKeys(keysText);

                    if ("decrypt".equals(action) || "encrypt".equals(action)) {
                        try (FinalRomNativeOutput out = FinalRomNativeOutput.open(getApplicationContext(), outputName, "application/octet-stream", uri)) {
                            boolean processed = FinalRomCrypto3ds.process3dsRom(
                                getApplicationContext(), uri, "encrypt".equals(action), trim, keys, out, cancelled, cb
                            );
                            if (!processed) {
                                out.close();
                                emitDone(jobId, true, "", outputName, "{\"alreadyDecrypted\":true}");
                                return;
                            }
                            String saved = out.commit();
                            showToast("Salvo em " + saved);
                            emitDone(jobId, true, saved, out.getFilename(), "{}");
                        }
                    } else if ("toCia".equals(action)) {
                        try (FinalRomNativeOutput out = FinalRomNativeOutput.open(getApplicationContext(), outputName, "application/octet-stream", uri)) {
                            FinalRomCrypto3ds.convert3dsToCia(getApplicationContext(), uri, keys, out, cancelled, cb);
                            String saved = out.commit();
                            showToast("Salvo em " + saved);
                            emitDone(jobId, true, saved, out.getFilename(), "{}");
                        }
                    } else if ("to3ds".equals(action)) {
                        try (FinalRomNativeOutput out = FinalRomNativeOutput.open(getApplicationContext(), outputName, "application/octet-stream", uri)) {
                            FinalRomCrypto3ds.convertCiaTo3ds(getApplicationContext(), uri, keys, out, cancelled, cb);
                            String saved = out.commit();
                            showToast("Salvo em " + saved);
                            emitDone(jobId, true, saved, out.getFilename(), "{}");
                        }
                    } else {
                        emitDone(jobId, false, "", "", "{\"error\":\"Unknown 3DS action\"}");
                    }
                } catch (Exception e) {
                    emitError(jobId, e, cancelled.get());
                } finally {
                    activeJobs.remove(jobId);
                }
            });
        }

        @JavascriptInterface
        public void startNativeChdJob(String jobId, String action, String uriStr, String outputName, boolean isDvd) {
            AtomicBoolean cancelled = new AtomicBoolean(false);
            activeJobs.put(jobId, cancelled);
            jobExecutor.execute(() -> {
                FinalRomChdEngine.ProgressCallback cb = (frac, msg) -> emitProgress(jobId, frac, msg);
                try {
                    Uri uri = Uri.parse(uriStr);
                    try (FinalRomNativeOutput out = FinalRomNativeOutput.open(getApplicationContext(), outputName, "application/octet-stream", uri)) {
                        if ("create".equals(action)) {
                            FinalRomChdEngine.createChd(getApplicationContext(), uri, isDvd, out, cancelled, cb);
                        } else {
                            FinalRomChdEngine.extractChd(getApplicationContext(), uri, out, cancelled, cb);
                        }
                        String saved = out.commit();
                        showToast("Salvo em " + saved);
                        emitDone(jobId, true, saved, out.getFilename(), "{}");
                    }
                } catch (Exception e) {
                    emitError(jobId, e, cancelled.get());
                } finally {
                    activeJobs.remove(jobId);
                }
            });
        }

        @JavascriptInterface
        public void startNativePatchJob(
            String jobId,
            String romUriStr,
            String patchUriStr,
            String patchName,
            String outputName,
            boolean ignoreChecksum
        ) {
            AtomicBoolean cancelled = new AtomicBoolean(false);
            activeJobs.put(jobId, cancelled);
            jobExecutor.execute(() -> {
                FinalRomPatcherEngine.ProgressCallback cb = (frac, msg) -> emitProgress(jobId, frac, msg);
                try {
                    Uri romUri = Uri.parse(romUriStr);
                    Uri patchUri = Uri.parse(patchUriStr);
                    try (FinalRomNativeOutput out = FinalRomNativeOutput.open(
                        getApplicationContext(), outputName, "application/octet-stream", romUri
                    )) {
                        String resJson = FinalRomPatcherEngine.applyPatch(
                            getApplicationContext(),
                            romUri,
                            patchUri,
                            patchName,
                            ignoreChecksum,
                            out,
                            cancelled,
                            cb
                        );
                        String saved = out.commit();
                        JSONObject obj = new JSONObject(resJson);
                        obj.put("savedPath", saved);
                        obj.put("outputName", out.getFilename());
                        showToast("Salvo em " + saved);
                        emitDone(jobId, true, saved, out.getFilename(), obj.toString());
                    }
                } catch (Exception e) {
                    emitError(jobId, e, cancelled.get());
                } finally {
                    activeJobs.remove(jobId);
                }
            });
        }

        @JavascriptInterface
        public void startNativeXboxJob(String jobId, String action, String uriStr, String name) {
            AtomicBoolean cancelled = new AtomicBoolean(false);
            activeJobs.put(jobId, cancelled);
            jobExecutor.execute(() -> {
                FinalRomXboxEngine.ProgressCallback cb = (frac, msg) -> emitProgress(jobId, frac, msg);
                try {
                    Uri uri = Uri.parse(uriStr);
                    if ("unpack".equals(action)) {
                        String stem = stripExt(name, "xbox-game");
                        String saved = FinalRomXboxEngine.unpackXbox(getApplicationContext(), uri, stem, cancelled, cb);
                        showToast("Salvo em " + saved);
                        emitDone(jobId, true, saved, stem, "{}");
                    } else if ("pack".equals(action)) {
                        String saved = FinalRomXboxEngine.packFolderToXiso(getApplicationContext(), uri, name, cancelled, cb);
                        showToast("Salvo em " + saved);
                        emitDone(jobId, true, saved, name + ".iso", "{}");
                    } else {
                        emitDone(jobId, false, "", "", "{\"error\":\"Unknown Xbox action\"}");
                    }
                } catch (Exception e) {
                    emitError(jobId, e, cancelled.get());
                } finally {
                    activeJobs.remove(jobId);
                }
            });
        }

        @JavascriptInterface
        public void startNativeSwitchJob(
            String jobId,
            String action,
            String urisJson,
            String namesJson,
            String outputName,
            String keysText,
            String extractTarget
        ) {
            AtomicBoolean cancelled = new AtomicBoolean(false);
            activeJobs.put(jobId, cancelled);
            jobExecutor.execute(() -> {
                FinalRomSwitchEngine.ProgressCallback cb = (frac, msg) -> emitProgress(jobId, frac, msg);
                try {
                    JSONArray uriArr = new JSONArray(urisJson);
                    JSONArray nameArr = new JSONArray(namesJson);
                    List<Uri> uris = new ArrayList<>(uriArr.length());
                    List<String> names = new ArrayList<>(nameArr.length());
                    for (int i = 0; i < uriArr.length(); i++) {
                        uris.add(Uri.parse(uriArr.getString(i)));
                        names.add(i < nameArr.length() ? nameArr.getString(i) : ("file" + i));
                    }

                    String resJson;
                    if ("merge".equals(action)) {
                        resJson = FinalRomSwitchEngine.mergePackages(
                            getApplicationContext(), uris, names, outputName, cancelled, cb
                        );
                    } else if ("toFolder".equals(action)) {
                        String stem = stripExt(names.get(0), "switch-game") + "_folder";
                        String target = (extractTarget != null && !extractTarget.isEmpty()) ? extractTarget : "both";
                        resJson = FinalRomSwitchEngine.extractToFolder(
                            getApplicationContext(), uris, names, keysText, stem, target, cancelled, cb
                        );
                    } else if ("fromFolder".equals(action)) {
                        resJson = FinalRomSwitchEngine.packFolderToNsp(
                            getApplicationContext(), uris.get(0), names.get(0), keysText, cancelled, cb
                        );
                    } else if ("split".equals(action) || "unmerge".equals(action)) {
                        String stem = stripExt(names.get(0), "switch-game");
                        String target = (extractTarget != null && !extractTarget.isEmpty()) ? extractTarget : "all";
                        resJson = FinalRomSwitchEngine.splitPackage(
                            getApplicationContext(), uris.get(0), stem, keysText, target, cancelled, cb
                        );
                    } else {
                        emitDone(jobId, false, "", "", "{\"error\":\"Unknown Switch action\"}");
                        return;
                    }

                    JSONObject obj = new JSONObject(resJson);
                    String saved = obj.optString("savedPath", "");
                    String outName = obj.optString("outputName", outputName);
                    showToast("Salvo em " + saved);
                    emitDone(jobId, true, saved, outName, resJson);
                } catch (Exception e) {
                    emitError(jobId, e, cancelled.get());
                } finally {
                    activeJobs.remove(jobId);
                }
            });
        }

        @JavascriptInterface
        public void cancelNativeJob(String jobId) {
            AtomicBoolean flag = activeJobs.get(jobId);
            if (flag != null) flag.set(true);
        }

        @JavascriptInterface
        public String beginDownload(String rawFilename, String mimeType) {
            try {
                FinalRomNativeOutput out = FinalRomNativeOutput.open(getApplicationContext(), rawFilename, mimeType);
                String id = UUID.randomUUID().toString();
                legacyStreamSessions.put(id, out);
                return id;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean writeChunk(String id, String base64Chunk) {
            FinalRomNativeOutput out = legacyStreamSessions.get(id);
            if (out == null || base64Chunk == null) return false;
            try {
                byte[] bytes = Base64.decode(base64Chunk, Base64.DEFAULT);
                ByteBuffer bb = ByteBuffer.wrap(bytes);
                FileChannel ch = out.getChannel();
                while (bb.hasRemaining()) ch.write(bb);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String finishDownload(String id) {
            FinalRomNativeOutput out = legacyStreamSessions.remove(id);
            if (out == null) return "";
            try {
                String saved = out.commit();
                showToast("Salvo em " + saved);
                return saved;
            } catch (IOException e) {
                out.close();
                return "";
            }
        }

        @JavascriptInterface
        public void abortDownload(String id) {
            FinalRomNativeOutput out = legacyStreamSessions.remove(id);
            if (out != null) out.close();
        }

        private String stripExt(String name, String fallback) {
            if (name == null || name.trim().isEmpty()) return fallback;
            int dot = name.lastIndexOf('.');
            return dot > 0 ? name.substring(0, dot) : name;
        }

        private void emitProgress(String jobId, double frac, String msg) {
            emitToWeb("window.__finalRomJobProgress && window.__finalRomJobProgress("
                + JSONObject.quote(jobId) + "," + frac + "," + JSONObject.quote(msg) + ")");
        }

        private void emitError(String jobId, Exception e, boolean isCancelled) {
            String errMsg = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            emitDone(jobId, false, "", "", "{\"error\":" + JSONObject.quote(errMsg) + ",\"cancelled\":" + isCancelled + "}");
        }

        private void showToast(String msg) {
            runOnUiThread(() -> Toast.makeText(getApplicationContext(), msg, Toast.LENGTH_LONG).show());
        }

        private void emitDone(String jobId, boolean ok, String path, String name, String extraJson) {
            emitToWeb("window.__finalRomJobDone && window.__finalRomJobDone("
                + JSONObject.quote(jobId) + "," + ok + "," + JSONObject.quote(path) + ","
                + JSONObject.quote(name) + "," + extraJson + ")");
        }
    }
}
