package com.schoolhub.app;

import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "OrbitFileSaver")
public class OrbitFileSaverPlugin extends Plugin {
    @PluginMethod
    public void saveBackup(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Penyimpanan langsung ke folder Download memerlukan Android 10 atau lebih baru.");
            return;
        }

        String filename = call.getString("filename");
        String content = call.getString("content");
        if (filename == null || !filename.matches("[A-Za-z0-9._-]+\\.json") ||
                content == null || content.isEmpty()) {
            call.reject("Nama file atau isi cadangan tidak valid.");
            return;
        }

        Uri savedUri = null;
        try {
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
            values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/Orbit");
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);

            Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            savedUri = getContext().getContentResolver().insert(collection, values);
            if (savedUri == null) throw new Exception("Android tidak memberikan lokasi file.");

            try (OutputStream output = getContext().getContentResolver().openOutputStream(savedUri, "w")) {
                if (output == null) throw new Exception("Tidak dapat membuka file untuk ditulis.");
                output.write(content.getBytes(StandardCharsets.UTF_8));
                output.flush();
            }

            ContentValues complete = new ContentValues();
            complete.put(MediaStore.MediaColumns.IS_PENDING, 0);
            int updated = getContext().getContentResolver().update(savedUri, complete, null, null);
            if (updated != 1) throw new Exception("Android gagal menyelesaikan file di MediaStore.");

            // Jangan resolve sukses hanya karena insert/write tidak melempar exception.
            // Baca ulang metadata MediaStore dan cocokkan ukuran file yang benar-benar tersimpan.
            String[] projection = {
                    MediaStore.MediaColumns.DISPLAY_NAME,
                    MediaStore.MediaColumns.SIZE,
                    MediaStore.MediaColumns.IS_PENDING
            };
            try (Cursor cursor = getContext().getContentResolver().query(
                    savedUri, projection, null, null, null)) {
                if (cursor == null || !cursor.moveToFirst()) {
                    throw new Exception("File tidak ditemukan saat verifikasi MediaStore.");
                }
                int nameColumn = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME);
                int sizeColumn = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.SIZE);
                int pendingColumn = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.IS_PENDING);
                long expectedSize = content.getBytes(StandardCharsets.UTF_8).length;
                if (!filename.equals(cursor.getString(nameColumn)) ||
                        cursor.getLong(sizeColumn) != expectedSize ||
                        cursor.getInt(pendingColumn) != 0) {
                    throw new Exception("Ukuran atau status file tidak cocok setelah penyimpanan.");
                }
            }

            JSObject result = new JSObject();
            result.put("filename", filename);
            result.put("uri", savedUri.toString());
            result.put("directory", "Download/Orbit");
            call.resolve(result);
        } catch (Exception error) {
            if (savedUri != null) {
                try { getContext().getContentResolver().delete(savedUri, null, null); }
                catch (Exception ignored) { }
            }
            call.reject("Gagal menyimpan cadangan: " + error.getMessage(), error);
        }
    }
}
