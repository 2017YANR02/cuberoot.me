package me.cuberoot.app;

import static org.junit.Assert.*;
import java.io.*;
import java.net.*;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.CancellationException;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class ReviewModelTransferTest {
    @Rule public TemporaryFolder folder = new TemporaryFolder();
    private final byte[] model = new byte[]{1, 2, 3, 4};
    private final List<String> ranges = new ArrayList<>();
    private File partial() { return new File(folder.getRoot(), "model.part"); }
    private File target() { return new File(folder.getRoot(), "model.bin"); }
    private String digest() throws Exception {
        return String.format(Locale.ROOT, "%064x", new java.math.BigInteger(1, MessageDigest.getInstance("SHA-256").digest(model)));
    }

    private URL source(int status, boolean interrupt, String override) throws Exception {
        return new URL(null, "https://models.invalid/test", new URLStreamHandler() {
            protected URLConnection openConnection(URL url) {
                return new HttpURLConnection(url) {
                    int start;
                    public int getResponseCode() {
                        assertFalse(getInstanceFollowRedirects());
                        assertEquals("identity", getRequestProperty("Accept-Encoding"));
                        String range = getRequestProperty("Range");
                        ranges.add(range);
                        start = Integer.parseInt(range.substring(6, range.indexOf('-')));
                        return status;
                    }
                    public String getHeaderField(String key) {
                        return override == null ? "bytes " + start + "-3/4" : override;
                    }
                    public InputStream getInputStream() {
                        return new InputStream() {
                            int i = start;
                            @Override public int read() throws IOException {
                                if (interrupt && start == 0 && i == 2) throw new ProtocolException("unexpected end of stream");
                                return i < model.length ? model[i++] : -1;
                            }
                        };
                    }
                    public boolean usingProxy() { return false; }
                    public void disconnect() {}
                    public void connect() {}
                };
            }
        });
    }

    @Test public void interruptedAndroidStreamResumesOnceWithExactProgress() throws Exception {
        AtomicInteger progress = new AtomicInteger();
        ReviewModelTransfer.fetch(source(206, true, null), partial(), target(), 4, digest(), () -> false, progress::addAndGet);
        assertArrayEquals(model, Files.readAllBytes(target().toPath()));
        assertEquals(Arrays.asList("bytes=0-3", "bytes=2-3"), ranges);
        assertEquals(4, progress.get());
        assertFalse(partial().exists());
    }

    @Test public void invalidRangeOrHashAndRedirectDoNotReplaceExistingModel() throws Exception {
        Files.write(target().toPath(), new byte[]{5});
        for (int code : new int[]{206, 302, 200}) {
            URL url = source(code, false, "bytes 1-3/4");
            String expected = code == 200 ? "invalid" : digest();
            assertThrows(IOException.class, () -> ReviewModelTransfer.fetch(url, partial(), target(), 4, expected, () -> false, n -> {}));
            assertArrayEquals(new byte[]{5}, Files.readAllBytes(target().toPath()));
            assertFalse(partial().exists());
        }
        assertEquals(3, ranges.size());
    }

    @Test public void acceptsFullResponsesAndCleansUpWhenCancelled() throws Exception {
        AtomicInteger bytes = new AtomicInteger();
        assertThrows(CancellationException.class, () -> ReviewModelTransfer.fetch(
            source(200, false, null), partial(), target(), 4, digest(), () -> bytes.get() > 0, bytes::addAndGet));
        assertFalse(target().exists());
        assertFalse(partial().exists());
        ReviewModelTransfer.fetch(source(200, false, null), partial(), target(), 4, digest(), () -> false, n -> {});
        assertArrayEquals(model, Files.readAllBytes(target().toPath()));
    }
}
