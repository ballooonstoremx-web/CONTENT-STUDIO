"""«+ Nueva publicación» › «Subir mis fotografías»: fotos propias o de terceros sin enlace, Biblioteca, recorte con decisión y aprobación."""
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


class NuevaBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available() and shutil.which("ffmpeg"), "node, playwright or ffmpeg not available")
    def test_subir_mis_fotografias(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                for name, src, size in [("vertical.jpg", "testsrc2", "1080x1350"), ("cuadrada.jpg", "smptebars", "1080x1080"), ("tercero.jpg", "rgbtestsrc", "1080x1350")]:
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"{src}=size={size}", "-frames:v", "1", "-q:v", "3", str(Path(tmp) / name)], check=True)
                r = subprocess.run(["node", str(ROOT / "tests/e2e/nueva_e2e.mjs"), f"http://127.0.0.1:{server.server_port}/", tmp],
                                   capture_output=True, text=True, timeout=900, cwd=ROOT)
                print(r.stdout)
                self.assertEqual(r.returncode, 0, r.stdout[-5000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
