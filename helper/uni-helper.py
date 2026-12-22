#!/usr/bin/env python3
"""Serve the Steno practice app on this computer and pass it the raw strokes of a Javelin keyboard.

    python3 uni-helper.py        then open http://localhost:8321

For browsers without WebHID (Firefox, Zen). Standard library only, Linux only.

What it does and does not do:
- Listens on this computer only (127.0.0.1 and ::1).
- Sends strokes only to the page it serves itself, and to addresses you name with --allow-origin.
  Requests from other sites are refused (Origin and Host checks).
- Opens the keyboard only while the app is open in a browser. Writes nothing to disk and logs no strokes.
- The page can ask three things of the keyboard's dictionaries and nothing else: the outlines of a word,
  the meaning of an outline, and to save a new outline for a word. Existing outlines are never replaced.
"""
import argparse, asyncio, base64, codecs, collections, errno, glob, hashlib, json, os, re, signal, sys, time

CONSOLE = (b"\x06\x4a\x4c\x09\x01", b"\x06\x31\xff\x09\x74")  # HID usage of the Javelin console, new and old firmware
EVENTS = "paper_tape", "button_state"
VERSION = 2  # what the page may ask; the page tells the user when this is too old
OUTLINE = re.compile(r"[#^+STKPWHRAO*EUFBLGDZ/-]{1,80}")
WORD = re.compile(r"[^\W\d_](?:[^\W_]|['’ -]){0,39}")


def find_device():
    for d in sorted(glob.glob("/sys/class/hidraw/hidraw*")):
        try:
            with open(d + "/device/report_descriptor", "rb") as f:
                if f.read(5) in CONSOLE:
                    return "/dev/" + os.path.basename(d)
        except OSError:
            pass
    return None


class Uni:
    """The Javelin text console on a hidraw device: 64-byte reports, zero padded, blocks ended by an empty line."""

    def __init__(self, send, path=None):
        self.send, self.path, self.fd = send, path, None
        self.waiting = collections.deque()  # one entry per command sent on the channel, answers come in the same order
        self.status = {"k": "uni", "on": False, "why": "missing", "v": VERSION}

    def set_status(self, on, why=""):
        s = {"k": "uni", "on": on, "why": why, "v": VERSION}
        if s != self.status:
            self.status = s
            self.send(s)

    def command(self, text, answer=None):
        if self.channel:
            self.waiting.append((time.monotonic(), answer))
        data = (self.channel + text + "\n").encode()
        while data:
            os.write(self.fd, b"\0" + data[:63].ljust(63, b"\0"))
            data = data[63:]
            if data and self.channel:
                data = self.channel.encode() + data

    def ask(self, q, a, b, answer):
        """q: "word" (outlines of word a), "outline" (meaning of outline a) or "add" (save outline a for word b)."""
        if not self.status["on"]:
            return answer("ERR The Uni is not connected")
        if self.waiting and time.monotonic() - self.waiting[0][0] > 3:
            self.waiting.clear()  # an answer got lost
        if q == "word" and WORD.fullmatch(a):
            self.command("lookup " + a, answer)
        elif q == "outline" and OUTLINE.fullmatch(a):
            self.command("lookup_stroke " + a, answer)
        elif q == "add" and OUTLINE.fullmatch(a) and WORD.fullmatch(b):
            def add(found):
                if re.match(r"ERR|\[?\{", found):
                    answer("ERR The outline is taken" if found[:3] != "ERR" else found)
                else:
                    self.command(f"add_user_entry {a} {b}", answer)
            self.command("lookup_stroke " + a, add)
        else:
            answer("ERR Not allowed")

    def open(self):
        path = self.path or find_device()
        if not path:
            return self.set_status(False, "missing")
        try:
            self.fd = os.open(path, os.O_RDWR | os.O_NONBLOCK)
        except OSError as e:
            return self.set_status(False, "denied" if e.errno in (errno.EACCES, errno.EPERM) else "missing")
        self.waiting.clear()
        self.buf, self.channel, self.dec = "", "", codecs.getincrementaldecoder("utf-8")("replace")
        asyncio.get_running_loop().add_reader(self.fd, self.readable)
        try:
            self.command("hello")
        except OSError:
            self.drop()

    def drop(self, why="missing"):
        if self.fd is not None:
            asyncio.get_running_loop().remove_reader(self.fd)
            os.close(self.fd)
            self.fd = None
        self.set_status(False, why)

    def close(self):
        # Left enabled with nobody reading, the events fill the keyboard's buffer and make it pause now and then.
        if self.fd is not None:
            try:
                self.command("disable_events " + " ".join(EVENTS))
            except OSError:
                pass
        self.drop()

    def readable(self):
        try:
            data = os.read(self.fd, 4096)
        except BlockingIOError:
            return
        except OSError:
            data = b""
        if not data:
            return self.drop()
        self.buf += self.dec.decode(data.replace(b"\0", b""))
        *blocks, self.buf = self.buf.split("\n\n")
        self.buf = self.buf[-65536:]
        try:
            for b in blocks:
                self.block(b.strip("\n"))
        except OSError:
            self.drop()

    def block(self, b):
        if b.startswith("EV "):
            if b.startswith("EV e: r"):
                self.waiting.clear()
                self.enable()
            else:
                self.send({"k": "ev", "b": b})
        elif " ID Hello" in b and b.startswith("c") and not self.channel:
            self.channel = b[:4]
            self.enable()
        elif self.channel and b.startswith(self.channel):
            answer = self.waiting.popleft()[1] if self.waiting else None
            text = b[4:]
            if text.startswith("ERR") and "disabled" in text:
                self.set_status(False, "locked")
            if answer:
                answer(text)
            elif text.startswith("OK"):
                self.set_status(True)

    def enable(self):
        for e in EVENTS:
            self.command("enable_events " + e)


class Server:
    def __init__(self, port, page, device, origins=()):
        self.hosts = {f"localhost:{port}", f"127.0.0.1:{port}"}
        self.origins = {"http://" + x for x in self.hosts} | {o.rstrip("/") for o in origins}
        self.page, self.clients, self.uni = page, set(), Uni(self.send, device)

    def send(self, msg, to=None):
        data = json.dumps(msg).encode()
        n = len(data)
        head = b"\x81" + (bytes([n]) if n < 126 else b"\x7e" + n.to_bytes(2, "big") if n < 65536 else b"\x7f" + n.to_bytes(8, "big"))
        for w in [to] if to else list(self.clients):
            w.write(head + data)

    async def watch(self):  # plugging in and out; the device is open only while a page is connected
        while True:
            if self.clients and self.uni.fd is None:
                self.uni.open()
            elif not self.clients and self.uni.fd is not None:
                self.uni.close()
            await asyncio.sleep(1)

    async def handle(self, r, w):
        try:
            req = (await asyncio.wait_for(r.readuntil(b"\r\n\r\n"), 10)).decode("latin-1").split("\r\n")
            method, target, _ = req[0].split(" ", 2)
            h = {k.strip().lower(): v.strip() for k, _, v in (x.partition(":") for x in req[1:] if x)}
            path = target.split("?")[0]
            if h.get("host") not in self.hosts:  # a foreign name pointed at this computer
                self.reply(w, "403 Forbidden", b"Wrong host")
            elif path == "/ws":
                if h.get("origin") not in self.origins or h.get("upgrade", "").lower() != "websocket" or "sec-websocket-key" not in h:
                    self.reply(w, "403 Forbidden", b"Only the practice app may connect")
                else:
                    await self.socket(r, w, h["sec-websocket-key"])
            elif method != "GET":
                self.reply(w, "405 Method Not Allowed", b"")
            elif path == "/":
                with open(self.page, "rb") as f:
                    self.reply(w, "200 OK", f.read(), "text/html; charset=utf-8")
            else:
                self.reply(w, "404 Not Found", b"Not found")
            await w.drain()
        except (OSError, ValueError, asyncio.IncompleteReadError, asyncio.LimitOverrunError, asyncio.TimeoutError):
            pass
        finally:
            w.close()

    @staticmethod
    def reply(w, status, body, kind="text/plain; charset=utf-8"):
        w.write((f"HTTP/1.1 {status}\r\nContent-Type: {kind}\r\nContent-Length: {len(body)}\r\nConnection: close\r\nCache-Control: no-cache\r\n"
                 "X-Frame-Options: DENY\r\nCross-Origin-Resource-Policy: same-origin\r\nX-Content-Type-Options: nosniff\r\n\r\n").encode() + body)

    def request(self, data, w):
        try:
            m = json.loads(data)
            i, q, a, b = int(m["id"]), m["q"], str(m["a"]), str(m.get("b", ""))
        except (ValueError, KeyError, TypeError):
            return
        try:
            self.uni.ask(q, a, b, lambda text: self.send({"k": "re", "id": i, "b": text}, w) if w in self.clients else None)
        except OSError:
            self.uni.drop()

    async def socket(self, r, w, key):
        accept = base64.b64encode(hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
        w.write(f"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {accept}\r\n\r\n".encode())
        first = not self.clients
        self.clients.add(w)
        try:
            if first and self.uni.fd is None:
                self.uni.open()
            self.send(self.uni.status, w)
            while True:
                a, b = await r.readexactly(2)
                n = b & 127
                if n == 126:
                    n = int.from_bytes(await r.readexactly(2), "big")
                if not a & 128 or not b & 128 or n > 1000:
                    break
                mask = await r.readexactly(4)
                data = bytes(c ^ mask[i % 4] for i, c in enumerate(await r.readexactly(n)))
                if a & 15 == 8:
                    w.write(b"\x88\x00")
                    break
                if a & 15 == 1:
                    self.request(data, w)
                if a & 15 == 9 and n < 126:
                    w.write(bytes([0x8A, n]) + data)
        finally:
            self.clients.discard(w)
            if not self.clients:
                self.uni.close()


async def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description="Raw strokes from a Javelin keyboard for the Steno practice app")
    ap.add_argument("--port", type=int, default=8321)
    ap.add_argument("--page", default=os.path.join(here, "..", "dist", "index.html"))
    ap.add_argument("--device", help="hidraw device, found automatically if left out")
    ap.add_argument("--allow-origin", action="append", default=[], metavar="URL", help="also accept the app hosted at this address, for example https://name.github.io")
    a = ap.parse_args()
    if not os.path.isfile(a.page):
        sys.exit(f"Cannot find {a.page}. Run build.py first.")
    s = Server(a.port, a.page, a.device, a.allow_origin)
    servers = [await asyncio.start_server(s.handle, "127.0.0.1", a.port)]
    try:
        servers.append(await asyncio.start_server(s.handle, "::1", a.port))
    except OSError:
        pass  # no IPv6
    stop = asyncio.Event()
    for sig in (signal.SIGINT, signal.SIGTERM):
        asyncio.get_running_loop().add_signal_handler(sig, stop.set)
    watch = asyncio.create_task(s.watch())
    print(f"Open http://localhost:{a.port} in your browser", flush=True)
    await stop.wait()
    watch.cancel()
    s.uni.close()


if __name__ == "__main__":
    asyncio.run(main())
