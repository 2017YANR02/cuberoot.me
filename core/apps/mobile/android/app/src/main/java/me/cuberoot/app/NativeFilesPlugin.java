package me.cuberoot.app;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.function.Function;

@CapacitorPlugin(name = "NativeFiles")
public class NativeFilesPlugin extends Plugin {
    private volatile boolean busy = false;

    // Capacitor serializes the call options twice when the picker opens. Keep
    // only the cache filename in that state, even for plain-text backups.
    static void writePayload(File file, Function<String, Object> removeOption) throws IOException {
        Object encoded = removeOption.apply("fileBase64");
        Object text = removeOption.apply("text");
        if (encoded instanceof String) {
            Files.write(file.toPath(), android.util.Base64.decode((String) encoded, android.util.Base64.DEFAULT));
        } else if (text instanceof String) {
            try (Writer writer = Files.newBufferedWriter(file.toPath(), StandardCharsets.UTF_8)) {
                writer.write((String) text);
            }
        }
    }

    @PluginMethod
    public void exportFile(PluginCall call) {
        call.getData().remove("cachedFile");
        try {
            File file = File.createTempFile("export-", ".bin", getContext().getCacheDir());
            call.getData().put("cachedFile", file.getName());
            writePayload(file, call.getData()::remove);
        } catch (IOException | RuntimeException error) {
            discardFile(call);
            call.reject("Could not prepare file", error);
            return;
        }
        getActivity().runOnUiThread(() -> {
            if (busy) { discardFile(call); call.reject("File export already open"); return; }
            String name = call.getString("filename", "");
            if (name.isEmpty() || name.contains("/") || name.contains("\\") || name.equals(".") || name.equals("..")) {
                discardFile(call); call.reject("Invalid filename"); return;
            }
            busy = true;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(call.getString("mime", "application/octet-stream").split(";", 2)[0]);
            intent.putExtra(Intent.EXTRA_TITLE, name);
            try { startActivityForResult(call, intent, "fileSelected"); }
            catch (RuntimeException error) { busy = false; discardFile(call); call.reject("Could not open file picker", error); }
        });
    }
    private File cachedFile(PluginCall call) {
        String name = call.getString("cachedFile");
        return name == null ? null : new File(getContext().getCacheDir(), name);
    }

    private void discardFile(PluginCall call) {
        File file = cachedFile(call);
        if (file != null) file.delete();
    }

    @ActivityCallback
    private void fileSelected(PluginCall call, ActivityResult result) {
        if (call == null) { busy = false; return; }
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            busy = false; discardFile(call); call.resolve(new JSObject().put("completed", false)); return;
        }
        getBridge().execute(() -> {
            try {
                File cached = cachedFile(call);
                if (cached == null) throw new IOException("No cached file");
                try (FileInputStream in = new FileInputStream(cached);
                     OutputStream output = getContext().getContentResolver().openOutputStream(result.getData().getData(), "wt")) {
                    if (output == null) throw new IOException("No output stream");
                    byte[] buffer = new byte[16384];
                    int size;
                    while ((size = in.read(buffer)) != -1) output.write(buffer, 0, size);
                    output.flush();
                }
                call.resolve(new JSObject().put("completed", true));
            } catch (Exception error) { call.reject("File export failed", error); }
            finally { discardFile(call); busy = false; }
        });
    }
}
