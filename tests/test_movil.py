"""Content HQ en el teléfono: barra inferior, Inicio, Reels con video y audio, Comparar, agenda y Más en tamaños de iPhone."""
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

APP = (ROOT / "web" / "content-hq.html").read_text(encoding="utf-8")


class MovilStructureTests(unittest.TestCase):
    def test_mobile_layer_reuses_official_approval(self):
        src = (ROOT / "web" / "src" / "intel13.js").read_text(encoding="utf-8")
        for k in ["approveContent(", "authorizePublication(", "publishRequestValid(", "cancelPublication("]:
            self.assertIn(k, src, k)
        for forbidden in ["recordApproval(", "publishRequest={", "autoPublish", "createScheduledPost", "confirm("]:
            self.assertNotIn(forbidden, src, forbidden)

    def test_desktop_menu_kept(self):
        self.assertIn('<nav class="rail"', APP)
        self.assertIn("function mInit()", APP)
        self.assertIn('(isMobile()?"#inicio":"#hoy")', APP)


class MovilBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available() and shutil.which("ffmpeg"), "node, playwright or ffmpeg not available")
    def test_iphone(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                # WebM (VP9 + Opus): el Chromium de pruebas no trae H.264; en el iPhone los Reels son MP4.
                for name, src in [("a", "testsrc2"), ("b", "smptebars")]:
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"{src}=size=360x640:rate=30", "-f", "lavfi", "-i", "sine=frequency=440",
                                    "-t", "4", "-c:v", "libvpx-vp9", "-b:v", "300k", "-c:a", "libopus", "-shortest", str(Path(tmp) / f"{name}.webm")], check=True)
                r = subprocess.run(["node", str(ROOT / "tests/e2e/movil_e2e.mjs"), f"http://127.0.0.1:{server.server_port}/", tmp],
                                   capture_output=True, text=True, timeout=900, cwd=ROOT)
                print(r.stdout)
                self.assertEqual(r.returncode, 0, r.stdout[-5000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
