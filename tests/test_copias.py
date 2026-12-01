"""Fotos JPG, PNG y HEIC: originales intactos y copias compatibles solo con vista previa y aprobación de la dueña."""
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "tests"))
import studio  # noqa: E402
from test_web import playwright_available  # noqa: E402


class CopiasBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available() and shutil.which("ffmpeg"), "node, playwright or ffmpeg not available")
    def test_copias_compatibles(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                for name, src, size in [("foto.png", "testsrc2", "1080x1350"), ("vertical.jpg", "smptebars", "1080x1350"), ("panorama.jpg", "testsrc2", "2400x800")]:
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"{src}=size={size}", "-frames:v", "1", "-q:v", "3", str(Path(tmp) / name)], check=True)
                (Path(tmp) / "falsa.heic").write_bytes(os.urandom(4096))  # HEIC que el navegador de pruebas no puede leer
                r = subprocess.run(["node", str(ROOT / "tests/e2e/copias_e2e.mjs"), f"http://127.0.0.1:{server.server_port}/", tmp],
                                   capture_output=True, text=True, timeout=900, cwd=ROOT)
                print(r.stdout)
                self.assertEqual(r.returncode, 0, r.stdout[-5000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
