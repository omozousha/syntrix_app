package io.syntrixone.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;

@CapacitorPlugin(name = "ImageSaver")
public class ImageSaverPlugin extends Plugin {
    @PluginMethod
    public void saveImage(PluginCall call) {
        String base64Data = call.getString("base64Data");
        String fileName = sanitizeFileName(call.getString("fileName", "syntrix-one-evidence.jpg"));
        String mimeType = call.getString("mimeType", "image/jpeg");

        if (base64Data == null || base64Data.trim().isEmpty()) {
            call.reject("Image data is required");
            return;
        }

        try {
            int commaIndex = base64Data.indexOf(',');
            String cleanBase64 = commaIndex >= 0 ? base64Data.substring(commaIndex + 1) : base64Data;
            byte[] imageBytes = Base64.decode(cleanBase64, Base64.DEFAULT);

            ContentResolver resolver = getContext().getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, fileName);
            values.put(MediaStore.Images.Media.MIME_TYPE, mimeType);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                values.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Syntrix-One");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);
            }

            Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (uri == null) {
                call.reject("Unable to create image file");
                return;
            }

            try (OutputStream outputStream = resolver.openOutputStream(uri)) {
                if (outputStream == null) {
                    call.reject("Unable to open image output stream");
                    return;
                }
                outputStream.write(imageBytes);
                outputStream.flush();
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues completedValues = new ContentValues();
                completedValues.put(MediaStore.Images.Media.IS_PENDING, 0);
                resolver.update(uri, completedValues, null, null);
            }

            JSObject result = new JSObject();
            result.put("uri", uri.toString());
            result.put("fileName", fileName);
            call.resolve(result);
        } catch (Exception error) {
            call.reject(error.getMessage() != null ? error.getMessage() : "Failed to save image", error);
        }
    }

    private String sanitizeFileName(String value) {
        String clean = value == null ? "syntrix-one-evidence.jpg" : value.trim();
        clean = clean.replaceAll("[\\\\/:*?\"<>|]+", "-").replaceAll("\\s+", "-");
        if (!clean.toLowerCase().endsWith(".jpg") && !clean.toLowerCase().endsWith(".jpeg") && !clean.toLowerCase().endsWith(".png")) {
            clean = clean + ".jpg";
        }
        return clean;
    }
}
