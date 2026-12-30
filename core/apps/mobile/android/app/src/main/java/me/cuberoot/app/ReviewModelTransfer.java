package me.cuberoot.app;

import java.io.EOFException;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.concurrent.CancellationException;
import java.util.function.BooleanSupplier;
import java.util.function.IntConsumer;

/** Fixed-size requests let a slow mobile connection resume without re-fetching previously received bytes. */
final class ReviewModelTransfer {
    private static final long RANGE_SIZE = 8L * 1024 * 1024;

    // Android can report a dropped stream as ProtocolException. Reject only known bad responses immediately.
    private static final class InvalidResponse extends IOException {
        InvalidResponse(String message) { super(message); }
    }

    static boolean matches(File file, String expected, BooleanSupplier cancelled) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[65536];
        try (InputStream in = Files.newInputStream(file.toPath())) {
            for (int n; (n = in.read(buffer)) != -1;) {
                if (cancelled.getAsBoolean()) throw new CancellationException();
                digest.update(buffer, 0, n);
            }
        }
        return String.format(java.util.Locale.ROOT, "%064x", new java.math.BigInteger(1, digest.digest())).equals(expected);
    }

    static void fetch(URL url, File partial, File target, long size, String expected,
                      BooleanSupplier cancelled, IntConsumer progress) throws Exception {
        try {
            transfer(url, partial, size, cancelled, progress);
            // Never promote a partial or untrusted response, even after a valid Content-Range.
            if (partial.length() != size || !matches(partial, expected, cancelled))
                throw new IOException("Invalid review model");
            if (cancelled.getAsBoolean()) throw new CancellationException();
            Files.move(partial.toPath(), target.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(partial.toPath());
        }
    }

    private static void transfer(URL url, File partial, long size,
                                 BooleanSupplier cancelled, IntConsumer progress) throws IOException, InterruptedException {
        byte[] buffer = new byte[65536];
        long offset = 0;
        int retries = 0;
        try (FileOutputStream output = new FileOutputStream(partial)) {
            while (offset < size) {
                if (cancelled.getAsBoolean()) throw new CancellationException();
                long last = Math.min(size, offset + RANGE_SIZE) - 1;
                HttpURLConnection connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(15000);
                connection.setReadTimeout(30000);
                connection.setInstanceFollowRedirects(false);
                connection.setUseCaches(false);
                connection.setRequestProperty("Accept-Encoding", "identity");
                connection.setRequestProperty("Range", "bytes=" + offset + "-" + last);
                try {
                    int code = connection.getResponseCode();
                    if (code == 200 && offset == 0) {
                        last = size - 1; // Some distribution nodes serve the entire file.
                    } else if (code == 206) {
                        String range = "bytes " + offset + "-" + last + "/" + size;
                        if (!range.equals(connection.getHeaderField("Content-Range")))
                            throw new InvalidResponse("Unexpected review model range");
                    } else if (code == 408 || code >= 500) {
                        throw new IOException("Temporary review model HTTP " + code);
                    } else {
                        throw new InvalidResponse("Unexpected review model HTTP " + code);
                    }
                    try (InputStream in = connection.getInputStream()) {
                        for (int n; (n = in.read(buffer)) != -1;) {
                            if (cancelled.getAsBoolean()) throw new CancellationException();
                            if (offset + n > last + 1) throw new InvalidResponse("Oversized review model range");
                            output.write(buffer, 0, n);
                            offset += n;
                            progress.accept(n);
                        }
                        if (offset != last + 1) throw new EOFException("Truncated review model range");
                    }
                } catch (IOException error) {
                    if (error instanceof InvalidResponse || error instanceof javax.net.ssl.SSLHandshakeException
                            || error instanceof javax.net.ssl.SSLPeerUnverifiedException || retries++ >= 2) throw error;
                } finally {
                    connection.disconnect();
                }
                if (offset < last + 1) Thread.sleep(400L * retries);
            }
        }
    }
}
