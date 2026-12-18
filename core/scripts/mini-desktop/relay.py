"""Relay an authenticated Thunderbolt session to one visible Mini helper."""
import os
import pathlib
import selectors
import socket
import subprocess
import sys
import tempfile
import threading


# Both the interactive relay and the Mini's local agent use the same paired
# Ethernet connection. Do not fall back to network discovery or wireless.
WINDOWS_SSH = [
    "/usr/bin/ssh", "-T", "-oBatchMode=yes", "-oStrictHostKeyChecking=yes",
    "-oBindAddress=192.168.247.2", "-oHostName=192.168.247.1", "-oConnectTimeout=4",
    "-oProxyCommand=none", "-oClearAllForwardings=yes", "-oControlPath=none",
    "-oServerAliveInterval=2", "-oServerAliveCountMax=2", "win",
]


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

    threading.Thread(target=upstream, daemon=True).start()
    if server is None:
        while True:
            buf = channel.recv(256 * 1024)
            if not buf:
                return 0
            sys.stdout.buffer.write(buf)
            sys.stdout.buffer.flush()

    # Windows sessions carry only status on the first socket. The helper
    # uses a second socket for either exclusive playback or a gated standby pipe.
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
        if bridge is not None and bridge.poll() is None:
            bridge.terminate()
            try:
                bridge.wait(1)
            except subprocess.TimeoutExpired:
                bridge.kill()
                bridge.wait()


if __name__ == "__main__":
    sys.exit(relay())
