"""Relay an authenticated Thunderbolt session to one visible Mini helper."""
from contextlib import closing
import os
import pathlib
import selectors
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time


# Both the interactive relay and the Mini's local agent use the same paired
# Ethernet connection. Do not fall back to network discovery or wireless.
WINDOWS_SSH = [
    "/usr/bin/ssh", "-T", "-oBatchMode=yes", "-oStrictHostKeyChecking=yes",
    "-oBindAddress=192.168.247.2", "-oHostName=192.168.247.1", "-oConnectTimeout=4",
    "-oProxyCommand=none", "-oClearAllForwardings=yes", "-oControlPath=none",
    "-oServerAliveInterval=2", "-oServerAliveCountMax=2", "win",
]


BOOK_SSH = [
    "/usr/bin/ssh", "-T", "-oBatchMode=yes", "-oStrictHostKeyChecking=yes",
    "-oConnectTimeout=4", "-oServerAliveInterval=2", "-oServerAliveCountMax=2",
    "-oControlPath=none", "-oClearAllForwardings=yes", "-oProxyCommand=none", "cuberoot-macbook-cable",
]


def receive(channel):
    def read(n):
        data = bytearray()
        while len(data) < n:
            block = channel.recv(n - len(data))
            if not block:
                raise EOFError()
            data.extend(block)
        return data
    size, = struct.unpack('!I', read(4))
    if not 0 < size <= 128:
        raise ValueError()
    return read(size).decode('ascii')


def stop_bridge(bridge):
    if bridge.poll() is None:
        bridge.terminate()
        try:
            bridge.wait(1)
        except subprocess.TimeoutExpired:
            bridge.kill()
            bridge.wait()


class ClipboardImages:
    """Pair a Mac viewer for text and screenshots, or a Windows pointer for images only."""
    def __init__(self, mac_viewer=False):
        self.mac_viewer = mac_viewer
        self.processes = []
        self.enabled = False
        self.retry = 0

    def close(self):
        while self.processes:
            stop_bridge(self.processes.pop())

    def follow_viewer(self, done):
        # Reconnect even on a static desktop. SSH startup and teardown
        # must never block the screen or keyboard streams.
        with closing(self):
            while not done.is_set():
                self.poll(time.monotonic())
                done.wait(1)

    def poll(self, now):
        if not self.enabled:
            self.close()
            self.retry = 0
            return
        if now < self.retry or (self.processes and all(p.poll() is None for p in self.processes)):
            return
        self.retry = now + 4
        self.close()
        try:
            helper = [pathlib.Path(__file__).resolve().parents[2] / 'Contents/Helpers/ImageClipboard']
            if self.mac_viewer:
                command = BOOK_SSH + ['exec "$HOME/Library/Application Support/CubeRoot Devices/ImageClipboard" --mac-clipboard']
                helper.append('--mac-clipboard')
            else:
                command = WINDOWS_SSH + [r'%LOCALAPPDATA%\CubeRootCross\CubeRootCross.exe images']
            link = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
            self.processes.append(link)
            with link.stdin, link.stdout:
                self.processes.append(subprocess.Popen(helper, stdin=link.stdout, stdout=link.stdin))
        except OSError:
            self.close()


def windows_bridge(media, warm=False):
    # Give SSH the local full-duplex socket directly. Neither Python nor
    # the Pro needs to parse or re-encode any of the video.
    return subprocess.Popen(WINDOWS_SSH + [
        r"%LOCALAPPDATA%\CubeRootCross\CubeRootCross.exe " + ("warm" if warm else "bridge"),
    ], stdin=media, stdout=media, stderr=subprocess.DEVNULL)


def relay():
    peer = os.getenv("SSH_CONNECTION", "").split()
    if (len(peer) != 4 or peer[0] != "192.168.248.1" or peer[2] != "192.168.248.2"
            or os.stat("/dev/console").st_uid != os.getuid()):
        return 2
    if sys.argv[1:] == ["studio-status"]:
        sys.dont_write_bytecode = True
        from autocast import paired_display
        print("direct" if paired_display() else "absent")
        return 0
    if len(sys.argv) != 2 or sys.argv[1] not in ("check", "native-auto", "4k-auto", "1080-auto", "native", "4k", "1080", "native-extend", "4k-extend", "1080-extend", "windows-extend", "warm-extend", "windows", "warm", "windows-mirror", "warm-mirror"):
        return 2
    app = pathlib.Path(__file__).resolve().parents[2]
    with tempfile.TemporaryDirectory(prefix="cr-mini-", dir="/private/tmp") as folder:
        path = os.path.join(folder, "session")
        with socket.socket(socket.AF_UNIX) as server:
            server.bind(path)
            server.listen(1)
            server.settimeout(10)
            subprocess.run(["/usr/bin/open", "-gn", str(app), "--args", path, sys.argv[1]],
                           check=True, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
            channel, _ = server.accept()
            with channel:
                if sys.argv[1] not in ("windows-extend", "warm-extend", "windows", "warm", "windows-mirror", "warm-mirror"):
                    os.unlink(path)
                    server.close()
                    return forward(channel)
                return forward(channel, server, path)


def forward(channel, server=None, path=None):
    def upstream():
        try:
            while True:
                buf = os.read(0, 16384)
                if not buf:
                    break
                channel.sendall(buf)
        except OSError:
            pass
        try:
            channel.shutdown(socket.SHUT_WR)
        except OSError:
            pass

    if server is None:
        # Only the first framed status is inspected. A permission check,
        # refused connection or view-only window must never share a clipboard.
        # Read it before forwarding EOF from callers with no stdin (check).
        try:
            first = receive(channel).encode('ascii')
        except EOFError:
            return 0
        sys.stdout.buffer.write(struct.pack('!I', len(first)) + first)
        sys.stdout.buffer.flush()
        threading.Thread(target=upstream, daemon=True).start()
        fields = first.split()
        done = threading.Event()
        worker = None
        if len(fields) >= 5 and fields[0] == b'ready' and fields[3] == b'1':
            images = ClipboardImages(mac_viewer=True)
            images.enabled = True
            worker = threading.Thread(target=images.follow_viewer, args=(done,))
            worker.start()
        try:
            while True:
                buf = channel.recv(256 * 1024)
                if not buf:
                    return 0
                sys.stdout.buffer.write(buf)
                sys.stdout.buffer.flush()
        finally:
            done.set()
            if worker:
                worker.join()

    # Windows sessions carry only status on the first socket. The helper
    # uses a second socket for either exclusive playback or a gated standby pipe.
    threading.Thread(target=upstream, daemon=True).start()
    bridge = None
    try:
        with selectors.DefaultSelector() as ready:
            ready.register(channel, selectors.EVENT_READ)
            ready.register(server, selectors.EVENT_READ)
            while True:
                for key, _ in ready.select():
                    if key.fileobj is server:
                        media, _ = server.accept()
                        with media:
                            ready.unregister(server)
                            os.unlink(path)
                            server.close()
                            bridge = windows_bridge(media, sys.argv[1] in ("warm", "warm-mirror", "warm-extend"))
                    else:
                        buf = channel.recv(1024)
                        if not buf:
                            return 0
                        sys.stdout.buffer.write(buf)
                        sys.stdout.buffer.flush()
    finally:
        if bridge is not None:
            stop_bridge(bridge)


if __name__ == "__main__":
    sys.exit(relay())
