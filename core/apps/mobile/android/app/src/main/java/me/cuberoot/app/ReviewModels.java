package me.cuberoot.app;

import android.content.Context;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.nio.file.Files;
import java.util.function.BooleanSupplier;
import java.util.function.IntConsumer;
import org.json.JSONObject;

/** Accessed on the serial review executor. Only the signed APK defines model hashes. */
final class ReviewModels {
    static boolean external(Context context) {
        if (!BuildConfig.DEBUG) return true;
        try (InputStream ignored = context.getAssets().open("review/models.json")) {
            return true;
        } catch (java.io.FileNotFoundException bundled) {
            return false;
        } catch (IOException unreadable) {
            return true; // Require normal manifest verification on read errors.
        }
    }
    private static final String BASE = "https://static.cuberoot.me/downloads/android/review-";
    private final File directory;
    private final JSONObject manifest;
    private final byte[] buffer = new byte[65536];
    private final java.util.List<String> missing = new java.util.ArrayList<>();
    long remaining;

    ReviewModels(Context context) throws Exception {
        directory = new File(context.getNoBackupFilesDir(), "review-models");
        Files.createDirectories(directory.toPath());
        try (InputStream input = context.getAssets().open("review/models.json")) {
            java.io.ByteArrayOutputStream bytes = new java.io.ByteArrayOutputStream();
            for (int n; (n = input.read(buffer)) != -1;) bytes.write(buffer, 0, n);
            manifest = new JSONObject(bytes.toString("UTF-8"));
        }
        for (String name : new String[]{"bbox", "pose"}) {
            JSONObject spec = manifest.getJSONObject(name);
            File file = file(name);
            if (file.length() == spec.getLong("size")) {
                if (ReviewModelTransfer.matches(file, spec.getString("sha256"), () -> false)) continue;
            }
            missing.add(name);
            remaining += spec.getLong("size");
        }
    }

    String path() { return directory.getAbsolutePath(); }
    private File file(String name) { return new File(directory, name + ".bin"); }

    void download(BooleanSupplier cancelled, IntConsumer progress) throws Exception {
        for (String name : missing) {
            if (cancelled.getAsBoolean()) return;
            JSONObject spec = manifest.getJSONObject(name);
            File partial = new File(directory, name + ".part");
            URL url = new URL(BASE + spec.getString("sha256") + ".bin");
            ReviewModelTransfer.fetch(url, partial, file(name), spec.getLong("size"),
                spec.getString("sha256"), cancelled, progress);
        }
    }
}
