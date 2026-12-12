package me.cuberoot.app;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "NativeFiles")
public class NativeFilesPlugin extends Plugin {
    private volatile boolean busy = false;
    @PluginMethod
    public void exportFile(PluginCall call) {
        // Capacitor serializes plugin options twice in the activity state. A PDF
        // would exceed Binder's transaction limit as soon as the picker opens.
        call.getData().remove("cachedPdf");
        String encoded = call.getString("pdfBase64");
        if (encoded != null) {
            call.getData().remove("pdfBase64");
            try {
                File file = File.createTempFile("assistant-", ".pdf", getContext().getCacheDir());
                call.getData().put("cachedPdf", file.getName());
                try (OutputStream out = new FileOutputStream(file)) {
                    out.write(android.util.Base64.decode(encoded, android.util.Base64.DEFAULT));
                }
            } catch (IOException | RuntimeException error) {
                discardPdf(call);
                call.reject("Could not prepare PDF", error);
                return;
            }
        }
        getActivity().runOnUiThread(() -> {
            if (busy) { discardPdf(call); call.reject("File export already open"); return; }
            String name = call.getString("filename", "");
            if (name.isEmpty() || name.contains("/") || name.contains("\\") || name.equals(".") || name.equals("..")) {
                discardPdf(call); call.reject("Invalid filename"); return;
            }
            busy = true;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(call.getString("mime", "application/octet-stream").split(";", 2)[0]);
            intent.putExtra(Intent.EXTRA_TITLE, name);
            try { startActivityForResult(call, intent, "fileSelected"); }
            catch (RuntimeException error) { busy = false; discardPdf(call); call.reject("Could not open file picker", error); }
        });
    }
    private File cachedPdf(PluginCall call) {
        String name = call.getString("cachedPdf");
        return name == null ? null : new File(getContext().getCacheDir(), name);
    }

    private void discardPdf(PluginCall call) {
        File file = cachedPdf(call);
        if (file != null) file.delete();
    }

    @ActivityCallback
    private void fileSelected(PluginCall call, ActivityResult result) {
        if (call == null) { busy = false; return; }
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            busy = false; discardPdf(call); call.resolve(new JSObject().put("completed", false)); return;
        }
        getBridge().execute(() -> {
            try (OutputStream output = getContext().getContentResolver().openOutputStream(result.getData().getData(), "wt")) {
                if (output == null) throw new java.io.IOException("No output stream");
                File pdf = cachedPdf(call);
                if (pdf != null) {
                    try (FileInputStream in = new FileInputStream(pdf)) {
                        byte[] buffer = new byte[16384];
                        int size;
                        while ((size = in.read(buffer)) != -1) output.write(buffer, 0, size);
                    }
                } else output.write(call.getString("text", "").getBytes(StandardCharsets.UTF_8));
                output.flush();
                call.resolve(new JSObject().put("completed", true));
            } catch (Exception error) { call.reject("File export failed", error); }
            finally { discardPdf(call); busy = false; }
        });
    }
}
