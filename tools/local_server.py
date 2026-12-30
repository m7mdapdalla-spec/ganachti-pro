#!/usr/bin/env python3
"""Ganachti Plus local server: static files + /__api/read|write|pdf.

Replaces the plain `python -m http.server` (which caused broken canvas PDFs):
- GET  /__api/read?name=X.json   -> file contents, or 200 "null" if missing (app probe contract)
- POST /__api/write?name=X.json  -> writes JSON file in the app root (basename only)
- POST /__api/pdf?name=X.pdf     -> HTML body rendered to PDF via headless Chrome/Edge
Everything else is served statically from the app root (parent of tools/).
Binds 127.0.0.1 only. Usage: python local_server.py [port]
"""
import os
import sys
import json
import tempfile
import subprocess
import urllib.parse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_BODY = 25 * 1024 * 1024


def find_browser():
    candidates = [
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
        r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
    import shutil
    return shutil.which('chrome') or shutil.which('msedge')


def safe_name(raw):
    name = os.path.basename(urllib.parse.unquote(raw or ''))
    if not name or name in ('.', '..') or '/' in name or '\\' in name:
        return None
    return name


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, fmt, *args):
        sys.stderr.write('[local_server] %s\n' % (fmt % args))

    def _send_json(self, code, obj):
        body = json.dumps(obj).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_body(self):
        length = int(self.headers.get('Content-Length') or 0)
        if length <= 0 or length > MAX_BODY:
            return None
        return self.rfile.read(length)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/__api/read':
            params = urllib.parse.parse_qs(parsed.query)
            name = safe_name((params.get('name') or [''])[0])
            # probe / missing -> contract: 200 "null"
            if not name or not name.endswith('.json'):
                self._send_body(200, b'null', 'application/json')
                return
            path = os.path.join(ROOT, name)
            if not os.path.isfile(path):
                self._send_body(200, b'null', 'application/json')
                return
            try:
                with open(path, 'rb') as f:
                    data = f.read()
                self._send_body(200, data, 'application/json; charset=utf-8')
            except OSError:
                self._send_body(200, b'null', 'application/json')
            return
        if parsed.path.startswith('/__api/'):
            self._send_json(404, {'error': 'not found'})
            return
        super().do_GET()

    def _send_body(self, code, body, ctype):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)
        name = safe_name((params.get('name') or [''])[0])
        if parsed.path == '/__api/write':
            if not name or not name.endswith('.json'):
                self._send_json(400, {'error': 'bad name'})
                return
            body = self._read_body()
            if body is None:
                self._send_json(400, {'error': 'bad body'})
                return
            try:
                json.loads(body.decode('utf-8'))
            except Exception:
                self._send_json(400, {'error': 'invalid json'})
                return
            dest = os.path.join(ROOT, name)
            tmp = dest + '.tmp'
            try:
                with open(tmp, 'wb') as f:
                    f.write(body)
                os.replace(tmp, dest)
                self._send_json(200, {'ok': True})
            except OSError as e:
                self._send_json(500, {'error': str(e)})
            return
        if parsed.path == '/__api/pdf':
            body = self._read_body()
            if not body:
                self._send_json(400, {'error': 'empty html'})
                return
            browser = find_browser()
            if not browser:
                self._send_json(500, {'error': 'no chrome/edge found'})
                return
            try:
                with tempfile.TemporaryDirectory(prefix='ganachti_pdf_') as td:
                    html_path = os.path.join(td, 'doc.html')
                    pdf_path = os.path.join(td, 'doc.pdf')
                    with open(html_path, 'wb') as f:
                        f.write(body)
                    url = 'file:///' + urllib.parse.quote(html_path.replace('\\', '/'))
                    cmd = [
                        browser, '--headless=new', '--disable-gpu', '--no-first-run',
                        '--no-default-browser-check', '--no-pdf-header-footer',
                        '--virtual-time-budget=8000',
                        f'--print-to-pdf={pdf_path}', url,
                    ]
                    r = subprocess.run(cmd, capture_output=True, timeout=120)
                    if not os.path.isfile(pdf_path) or os.path.getsize(pdf_path) < 400:
                        self._send_json(500, {'error': 'pdf generation failed', 'detail': (r.stderr or b'')[:400].decode('utf-8', 'ignore')})
                        return
                    with open(pdf_path, 'rb') as f:
                        pdf = f.read()
                    fname = name if name and name.endswith('.pdf') else 'document.pdf'
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/pdf')
                    self.send_header('Content-Length', str(len(pdf)))
                    # NOTE: no Content-Disposition here - IDM's browser integration
                    # intercepts attachment responses and returns an empty 204 to fetch().
                    self.end_headers()
                    self.wfile.write(pdf)
            except subprocess.TimeoutExpired:
                self._send_json(504, {'error': 'pdf timeout'})
            except OSError as e:
                self._send_json(500, {'error': str(e)})
            return
        self._send_json(404, {'error': 'not found'})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    print(f'Ganachti local server on http://127.0.0.1:{port}/  root={ROOT}', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
