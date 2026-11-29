package com.yasome.finalrom.chd

import android.content.Context
import android.net.Uri
import android.provider.DocumentsContract
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

/**
 * SAF (content://) URIs are not filesystem paths, but fastchd uses fopen().
 * Copy picked content into app-private storage and hand native code the path.
 */
object UriTools {

    suspend fun copyUriToFiles(
        ctx: Context,
        uri: Uri,
        subdir: String,
        displayName: String
    ): File = withContext(Dispatchers.IO) {
        val dir = File(ctx.filesDir, subdir).apply { mkdirs() }
        // Keep spaces, accents and dots so a .cue and its .bin keep the exact
        // FILE names the cue sheet references; only illegal filename chars are replaced.
        val safeName = displayName.replace(Regex("""[/\\:*?"<>|\u0000-\u001F]"""), "_")
        val out = File(dir, safeName)
        ctx.contentResolver.openInputStream(uri)?.use { input ->
            out.outputStream().use { output -> input.copyTo(output, 1 shl 16) }
        } ?: error("Não foi possível abrir $displayName")
        out
    }

    suspend fun ensureWorkDir(ctx: Context, subdir: String): File =
        withContext(Dispatchers.IO) { File(ctx.filesDir, subdir).apply { mkdirs() } }

    /** Copies a picked document tree (folder for PACK) into a local mirror dir. */
    suspend fun copyTreeToFiles(
        ctx: Context,
        treeUri: Uri,
        subdir: String
    ): File = withContext(Dispatchers.IO) {
        val root = ensureWorkDir(ctx, subdir)
        root.deleteRecursively(); root.mkdirs()
        val children = DocumentsContract.getTreeDocumentId(treeUri).let { docId ->
            DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, docId)
        }
        copyChildren(ctx, treeUri, children, root)
        root
    }

    private suspend fun copyChildren(
        ctx: Context,
        treeUri: Uri,
        childrenUri: Uri,
        targetDir: File
    ) {
        val cursor = ctx.contentResolver.query(childrenUri, null, null, null, null) ?: return
        cursor.use { c ->
            val idxId = c.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
            val idxName = c.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
            val idxMime = c.getColumnIndex(DocumentsContract.Document.COLUMN_MIME_TYPE)
            while (c.moveToNext()) {
                val id = c.getString(idxId)
                val name = c.getString(idxName) ?: "file"
                val mime = c.getString(idxMime)
                val childUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, id)
                if (mime == DocumentsContract.Document.MIME_TYPE_DIR) {
                    val sub = File(targetDir, name).apply { mkdirs() }
                    val grand = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, id)
                    copyChildren(ctx, treeUri, grand, sub)
                } else {
                    val target = File(targetDir, name)
                    ctx.contentResolver.openInputStream(childUri)?.use { input ->
                        target.outputStream().use { out -> input.copyTo(out, 1 shl 16) }
                    }
                }
            }
        }
    }

    fun shareFile(ctx: Context, file: File) {
        val uri = androidx.core.content.FileProvider.getUriForFile(
            ctx, "${ctx.packageName}.fileProvider", file
        )
        val intent = android.content.Intent(android.content.Intent.ACTION_SEND).apply {
            type = "*/*"
            putExtra(android.content.Intent.EXTRA_STREAM, uri)
            addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        ctx.startActivity(android.content.Intent.createChooser(intent, "Final ROM").apply {
            addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
        })
    }

    /** All regular files under [root], optionally skipping the hidden manifest dir. */
    fun walkFiles(root: File, skipMetaDir: Boolean = true): List<File> {
        val out = ArrayList<File>()
        root.walkTopDown().filter { it.isFile }.forEach { f ->
            if (skipMetaDir && f.parentFile?.name == ".fastchd") return@forEach
            out.add(f)
        }
        return out.sortedBy { it.absolutePath }
    }

    /** Copies [src] into [dir] (keeping its name) and returns the new file. */
    fun copyToDir(src: File, dir: File): File {
        dir.mkdirs()
        val dst = File(dir, src.name)
        src.inputStream().use { input ->
            dst.outputStream().use { output -> input.copyTo(output, 1 shl 16) }
        }
        return dst
    }
}
