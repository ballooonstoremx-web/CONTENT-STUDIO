"""Panel de crecimiento (+1,000 seguidores) con datos simulados de Metricool."""
import subprocess
import sys
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "tests"))
import studio  # noqa: E402
from test_web import playwright_available  # noqa: E402


class CrecimientoBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available(), "node or playwright not available")
    def test_panel(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            r = subprocess.run(["node", str(ROOT / "tests/e2e/crecimiento_e2e.mjs"), f"http://127.0.0.1:{server.server_port}/"],
                               capture_output=True, text=True, timeout=300, cwd=ROOT)
            print(r.stdout)
            self.assertEqual(r.returncode, 0, r.stdout[-4000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
