"""Versión recuperada del 30 nov: «Publicar video» y «Aprendizaje» (versión publicada 1796083204-eb2a)."""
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


class Recuperado1DicStructureTests(unittest.TestCase):
    def test_new_views_and_schema(self):
        for v in ["publicar", "aprendizaje", "comparar", "estilos", "guias", "inspiracion", "semanal", "calendario", "video"]:
            self.assertIn(f"VIEWS.{v}=", APP, v)
        self.assertIn('kind==="comparativa"', APP)
        self.assertIn('kind:"autoedit"', APP)
        self.assertIn('r.kind!=="autoedit"', APP)
        self.assertIn('indexedDB.open("bs-content-hq",5)', APP)

    def test_no_publishing_from_new_views(self):
        block = APP.split("/* ================= Publicar video (flujo predeterminado)")[1].split("/* ================= Fábrica")[0]
        self.assertIn('autoPublish:false', block)
        for forbidden in ["createScheduledPost", "updateScheduledPost", "supabase", "x-content-hq-key", "service_role"]:
            self.assertNotIn(forbidden, block)


class Recuperado1DicBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available(), "node, playwright or ffmpeg not available")
    def test_publicar_y_aprendizaje(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=320x568:rate=30", "-f", "lavfi", "-i", "sine=frequency=440",
                                "-t", "5", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(Path(tmp) / "clip.mp4")], check=True)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=600x600:rate=1", "-frames:v", "1", str(Path(tmp) / "photo.png")], check=True)
                r = subprocess.run(["node", str(ROOT / "tests/e2e/recuperado_1dic_e2e.mjs"), f"http://127.0.0.1:{server.server_port}/", tmp],
                                   capture_output=True, text=True, timeout=300, cwd=ROOT)
                print(r.stdout)
                self.assertEqual(r.returncode, 0, r.stdout[-4000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
