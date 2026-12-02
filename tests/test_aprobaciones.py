"""Aprobación oficial única, invalidación por cambios, publicar sin aprobación deshabilitado y estado «publicada» verificado."""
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


class AprobacionesStructureTests(unittest.TestCase):
    def test_single_approval_system(self):
        for k in ["function approveContent", "function authorizePublication", "function approvalGuard", "function publishRequestValid", "function pubUrlOf",
                  "function touch(it,immediate){approvalGuard(it);"]:
            self.assertIn(k, APP, k)
        self.assertIn("autoPublish:false,locked:true", APP)
        self.assertNotIn("confirm(", APP)
        self.assertNotIn('id="pp_auto"', APP)

    def test_reel_export_not_shadowed(self):
        self.assertEqual(APP.count("function reelFiles("), 1)
        self.assertIn("function pubReelFiles(", APP)


class AprobacionesBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available(), "node, playwright or ffmpeg not available")
    def test_aprobacion_unica(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=320x568:rate=30", "-f", "lavfi", "-i", "sine=frequency=440",
                                "-t", "5", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(Path(tmp) / "clip.mp4")], check=True)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=600x600:rate=1", "-frames:v", "1", str(Path(tmp) / "photo.png")], check=True)
                r = subprocess.run(["node", str(ROOT / "tests/e2e/aprobaciones_e2e.mjs"), f"http://127.0.0.1:{server.server_port}/", tmp],
                                   capture_output=True, text=True, timeout=300, cwd=ROOT)
                print(r.stdout)
                self.assertEqual(r.returncode, 0, r.stdout[-4000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
