# Local preview that never lets the browser keep a copy: every reload gets the files as they are now.
# (python's plain http.server let the browser mix old and new modules: the fringe vanished, new leaves did not show.)
import http.server, sys

class NoStore(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
http.server.ThreadingHTTPServer(('127.0.0.1', port), NoStore).serve_forever()
