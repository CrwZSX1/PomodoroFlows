"""Simple static file server for development (no build tools needed)."""
import http.server
import socketserver
import os

PORT = 5500
os.chdir(os.path.dirname(__file__))

class CORSHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # silence

with socketserver.TCPServer(("", PORT), CORSHandler) as httpd:
    print(f"Frontend running at http://localhost:{PORT}")
    httpd.serve_forever()
