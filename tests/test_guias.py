"""Guías visuales: C2 como estilo inicial, crear guía desde inspiraciones, aprobar, aplicar a formatos, versiones y campañas (navegador)."""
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

APP = (ROOT / "web" / "content-hq.html").read_text(encoding="utf-8")


class GuiasStructureTests(unittest.TestCase):
    def test_guides_reuse_existing_collections(self):
        self.assertIn('kind:"visualGuide"', APP)
        self.assertNotIn('"guides"', APP.split("const COLS=")[1].split(";")[0])
        self.assertIn('indexedDB.open("bs-content-hq",5)', APP)

    def test_c2_is_initial_not_mandatory(self):
        self.assertIn("C2 · 3 ideas (estilo inicial)", APP)
        self.assertIn("No es obligatorio para otras campañas", APP)


class GuiasBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available(), "node, playwright or ffmpeg not available")
    def test_guias_flow(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=600x600:rate=1", "-frames:v", "1", str(Path(tmp) / "photo.png")], check=True)
                r = subprocess.run(["node", str(ROOT / "tests/e2e/guias_e2e.mjs"), f"http://127.0.0.1:{server.server_port}/", tmp],
                                   capture_output=True, text=True, timeout=300, cwd=ROOT)
                print(r.stdout)
                self.assertEqual(r.returncode, 0, r.stdout[-4000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
