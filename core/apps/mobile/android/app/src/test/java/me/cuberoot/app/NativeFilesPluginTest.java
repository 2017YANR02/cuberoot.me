package me.cuberoot.app;

import static org.junit.Assert.*;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class NativeFilesPluginTest {
    @Rule public TemporaryFolder cache = new TemporaryFolder();

    @Test public void pickerStateExcludesLargeTextAndCachePreservesUtf8() throws IOException {
        String backup = "{\"name\":\"计时器\",\"data\":\"" + "x".repeat(1024 * 1024) + "\"}";
        File file = cache.newFile();
        Map<String, Object> options = new HashMap<>();
        options.put("filename", "backup.json");
        options.put("cachedFile", file.getName());
        options.put("text", backup);

        NativeFilesPlugin.writePayload(file, options::remove);

        assertEquals(Map.of("filename", "backup.json", "cachedFile", file.getName()), options);
        assertArrayEquals(backup.getBytes(StandardCharsets.UTF_8), Files.readAllBytes(file.toPath()));
    }
}
