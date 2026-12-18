"""Preview the site on this PC: http://127.0.0.1:8000

    python -I tools/serve.py            (or double-click preview.cmd, which also opens the browser)
    python -I tools/serve.py 8080 --open   (other port; open the browser once it runs)

Like `python -m http.server`, but it also answers byte-range requests, which browsers
need to jump around inside the sound clips (clicking on a waveform). Real hosting
(GitHub Pages and the like) does this anyway. Stop it with Ctrl+C.
"""
import os
import re
import socket
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
PORT = next((int(a) for a in sys.argv[1:] if a.isdigit()), 8000)
OPEN = '--open' in sys.argv


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.m4a': 'audio/mp4', '.webp': 'image/webp', '.svg': 'image/svg+xml',
                      '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2'}

    def end_headers(self):
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def send_head(self):
        rng = self.headers.get('Range')
        path = self.translate_path(self.path)
        m = rng and re.fullmatch(r'bytes=(\d*)-(\d*)', rng.strip())
        if not m or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        a, b = m.groups()
        if a == '':                                   # "bytes=-500": the last 500 bytes
            start, end = max(0, size - int(b or 0)), size - 1
        else:
            start, end = int(a), min(int(b) if b else size - 1, size - 1)
        if start >= size or start > end:
            self.send_response(416)
            self.send_header('Content-Range', f'bytes */{size}')
            self.end_headers()
            return None
        f = open(path, 'rb')
        f.seek(start)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(end - start + 1))
        self.end_headers()
        self._left = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        left = getattr(self, '_left', None)
        if left is None:
            return super().copyfile(source, outputfile)
        while left > 0:
            chunk = source.read(min(64 * 1024, left))
            if not chunk:
                break
            outputfile.write(chunk)
            left -= len(chunk)
        self._left = None

    def log_message(self, fmt, *args):
        pass                                          # keep the window quiet


class Server(ThreadingHTTPServer):
    allow_reuse_address = False                        # Windows would otherwise let two copies share the port

    def server_bind(self):
        if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


if __name__ == '__main__':
    import webbrowser
    try:
        server = Server(('127.0.0.1', PORT), partial(Handler, directory=os.path.normpath(SITE)))
    except OSError:                                    # something already serves on this port (probably this script)
        print(f'Port {PORT} is already in use: the site is probably already running at http://127.0.0.1:{PORT}')
        if OPEN:
            webbrowser.open(f'http://127.0.0.1:{PORT}/')
        sys.exit(0)
    print(f'Site running at http://127.0.0.1:{PORT}   (close this window or press Ctrl+C to stop)')
    if OPEN:
        webbrowser.open(f'http://127.0.0.1:{PORT}/')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
