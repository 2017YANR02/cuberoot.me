package me.cuberoot.app;

import com.getcapacitor.CapConfig;
import com.getcapacitor.JSObject;
import android.content.Context;
import android.content.SharedPreferences;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

public class LiveReloadActivity extends WebAppActivity {
    @Override
    protected void load() {
        CapConfig bundled = CapConfig.loadFromAssets(this, null);
        config = new CapConfig.Builder(this).setServerUrl("http://127.0.0.1:1420")
            .setPluginsConfiguration(new JSObject().put("SystemBars",
                bundled.getPluginConfiguration("SystemBars").getConfigJSON()))
            .create();
        super.load();
        if (!ReviewModels.external(this)) {
            Context app = getApplicationContext();
            new Thread(() -> cacheWeights(app), "PreviewWeights").start();
        }
    }

    // Full previews still read the bundled models. Publish complete copies
    // atomically for the next install, where adb and the app both verify them.
    private static void cacheWeights(Context app) {
        Path directory = new File(app.getNoBackupFilesDir(), "review-models").toPath();
        try {
            SharedPreferences preferences = app.getSharedPreferences("preview-weights", MODE_PRIVATE);
            File apk = new File(app.getPackageCodePath());
            String installation = apk.getPath() + ":" + apk.lastModified();
            if (installation.equals(preferences.getString("source", null))
                    && Files.isRegularFile(directory.resolve("bbox.bin"))
                    && Files.isRegularFile(directory.resolve("pose.bin"))) return;
            Files.createDirectories(directory);
            for (String name : new String[]{"bbox.bin", "pose.bin"}) {
                try (InputStream input = app.getAssets().open("review/" + name)) {
                    Path temp = Files.createTempFile(directory, name, ".tmp");
                    try {
                        Files.copy(input, temp, StandardCopyOption.REPLACE_EXISTING);
                        Files.move(temp, directory.resolve(name), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
                    } finally {
                        Files.deleteIfExists(temp);
                    }
                }
            }
            preferences.edit().putString("source", installation).apply();
        } catch (IOException error) {
            android.util.Log.w("CubeReview", "Keeping bundled preview models", error);
        }
    }
}
