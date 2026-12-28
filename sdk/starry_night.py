"""Small synchronous Python client. No dependencies or native imports required."""
from collections import deque
import json
import time
from pathlib import Path
from subprocess import PIPE, Popen, TimeoutExpired
from threading import Thread
from queue import Queue, Empty


class StarryError(RuntimeError):
    def __init__(self, code, message):
        self.code = code
        super().__init__(message)


class StarryNight:
    """Use one calling thread per instance. Receive events with next_event()."""

    def __init__(self, exe=None, hidden=False):
        path = Path(exe) if exe else Path(__file__).with_name("StarryNight.exe")
        args = [str(path.resolve()), "--stdio"]
        if hidden:
            args.append("--hidden")
        self._process = Popen(args, stdin=PIPE, stdout=PIPE)
        self._packets = Queue()
        self._events = deque()
        self._serial = 0
        self._closed = False
        self._reader = Thread(target=self._read, daemon=True)
        self._reader.start()

    def _read(self):
        try:
            for line in self._process.stdout:
                self._packets.put(json.loads(line.decode("utf-8")))
        finally:
            self._packets.put(None)

    def _next(self, timeout):
        try:
            packet = self._packets.get(timeout=timeout)
        except Empty:
            raise TimeoutError("No reply from Starry Night") from None
        if packet is None:
            raise EOFError("Starry Night closed")
        return packet

    def call(self, op, params=None, timeout=25):
        if self._closed:
            raise EOFError("Starry Night closed")
        self._serial += 1
        payload = {"id": self._serial, "op": op, "params": {} if params is None else params}
        data = json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")
        if len(data) > 65536:
            raise ValueError("Request exceeds 65536 bytes")
        self._process.stdin.write(data + b"\n")
        self._process.stdin.flush()
        deadline = time.monotonic() + timeout
        while True:
            packet = self._next(max(0, deadline - time.monotonic()))
            if "event" in packet:
                self._events.append(packet)
                continue
            if packet["id"] != self._serial:
                continue  # late response to an earlier timeout
            if not packet["ok"]:
                raise StarryError(**packet["error"])
            return packet["result"]

    def next_event(self, timeout=None):
        if self._events:
            return self._events.popleft()
        while True:
            packet = self._next(timeout)
            if "event" in packet:
                return packet

    def close(self):
        if self._closed:
            return
        self._closed = True
        try:
            self._process.stdin.close()
        except BrokenPipeError:
            pass
        try:
            self._process.wait(timeout=10)
        except TimeoutExpired:
            self._process.kill()
            self._process.wait()
        self._reader.join(timeout=2)
        self._process.stdout.close()

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.close()
