"""Windows video protocol shared by the Thunderbolt and direct Ethernet viewers."""
import os
import select
import struct
import sys
import time


def stream_windows(extend, connect, stop):
    until = time.monotonic() + 8
    while time.monotonic() < until and os.getppid() != 1:
        link = connect()
        try:
            if not select.select([link.stdout], [], [], 7)[0]:
                continue
            if link.stdout.readline(64) != b'hello\n':
                continue
            # Only the initial request selects the capture device. Both modes
            # renew the same stream with a type 5 heartbeat.
            pulse = struct.pack('!I', 5)
            link.stdin.write(struct.pack('!I', 13) if extend else pulse)
            link.stdin.flush()
            beat = 0
            while True:
                reply = link.stdout.readline(64)
                if reply == b'video\n':
                    break
                if reply != b'p\n':
                    return 3
            last = time.monotonic()
            while os.getppid() != 1:
                now = time.monotonic()
                if now - last > 6 and not extend:
                    return 4
                if now - beat > 0.7:
                    link.stdin.write(pulse)
                    link.stdin.flush()
                    beat = now
                if select.select([link.stdout], [], [], .25)[0]:
                    data = link.stdout.read1(65536)
                    if not data:
                        return 0
                    sys.stdout.buffer.write(data)
                    sys.stdout.buffer.flush()
                    last = time.monotonic()
        finally:
            stop(link)
        return 0
    return 5
