package me.cuberoot.app;

import android.content.Context;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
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
                try (InputStream input = Files.newInputStream(file.toPath())) {
                    if (matches(input, spec, null, () -> false, n -> {})) continue;
                }
            }
            missing.add(name);
            remaining += spec.getLong("size");
        }
    }

    String path() { return directory.getAbsolutePath(); }
    private File file(String name) { return new File(directory, name + ".bin"); }

    private boolean matches(InputStream input, JSONObject spec, java.io.OutputStream output,
                            BooleanSupplier cancelled, IntConsumer progress) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        long size = spec.getLong("size"), total = 0;
        for (int n; (n = input.read(buffer)) != -1;) {
            if (cancelled.getAsBoolean()) throw new java.util.concurrent.CancellationException();
            total += n;
            if (total > size) return false;
            digest.update(buffer, 0, n);
            if (output != null) output.write(buffer, 0, n);
            progress.accept(n);
        }
        String hash = String.format(java.util.Locale.ROOT, "%064x", new java.math.BigInteger(1, digest.digest()));
        return total == size && hash.equals(spec.getString("sha256"));
    }

    void download(BooleanSupplier cancelled, IntConsumer progress) throws Exception {
        for (String name : missing) {
            if (cancelled.getAsBoolean()) return;
            JSONObject spec = manifest.getJSONObject(name);
            File partial = new File(directory, name + ".part");
            URL url = new URL(BASE + spec.getString("sha256") + ".bin");
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            connection.setInstanceFollowRedirects(false);
            connection.setUseCaches(false);
            try {
                if (connection.getResponseCode() != 200) throw new IOException("Model download failed");
                try (InputStream input = connection.getInputStream();
                     java.io.OutputStream output = Files.newOutputStream(partial.toPath())) {
                    if (!matches(input, spec, output, cancelled, progress)) throw new IOException("Invalid model");
                }
                Files.move(partial.toPath(), file(name).toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } finally {
                connection.disconnect();
                Files.deleteIfExists(partial.toPath());
            }
        }
    }
}
