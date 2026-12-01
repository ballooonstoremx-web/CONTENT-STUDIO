"""Recorrido completo en el iPhone con datos de ejemplo y Metricool SIMULADO; en la página real el envío no existe."""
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


class DemoEnvioBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available() and shutil.which("ffmpeg"), "node, playwright or ffmpeg not available")
    def test_recorrido_iphone(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                for name, src in [("foto1.jpg", "testsrc2"), ("foto2.jpg", "smptebars")]:
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"{src}=size=1080x1350", "-frames:v", "1", "-q:v", "3", str(Path(tmp) / name)], check=True)
                preview = Path(tmp) / "vista-previa.html"
                subprocess.run([sys.executable, str(ROOT / "web/preview/build_preview.py"), str(preview)], check=True, capture_output=True)
                r = subprocess.run(["node", str(ROOT / "tests/e2e/demo_envio_e2e.mjs"), str(preview), f"http://127.0.0.1:{server.server_port}/", tmp],
                                   capture_output=True, text=True, timeout=900, cwd=ROOT)
                print(r.stdout)
                self.assertEqual(r.returncode, 0, r.stdout[-5000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
