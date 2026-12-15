"""«Carpeta local»: videos grandes desde una carpeta del disco hasta un MP4, sin subir nada.

Los videos reales no van en Git. Para correrlo, apunta CARPETA_DIR a una carpeta de prueba con
IMG_2077.mp4, IMG_4K_montaje.mp4 (4K, >300 MB), IMG_HEVC_iphone.mov y Navidad/PXL_bodega_navidad.mp4.
"""
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))
from test_web import playwright_available  # noqa: E402

DIR = os.environ.get("CARPETA_DIR", "")


class CarpetaLocalTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available() and DIR and Path(DIR).is_dir(), "set CARPETA_DIR to a local test folder")
    def test_carpeta_a_mp4(self):
        subprocess.run([sys.executable, str(ROOT / "web/src/build.py")], check=True, capture_output=True, cwd=ROOT)
        with tempfile.TemporaryDirectory() as out:
            r = subprocess.run(["node", str(ROOT / "tests/e2e/carpeta_e2e.mjs"), str(ROOT / "web/content-hq.html"), DIR, out],
                               capture_output=True, text=True, timeout=600, cwd=ROOT)
            print(r.stdout)
            self.assertEqual(r.returncode, 0, r.stdout[-4000:] + r.stderr[-2000:])


if __name__ == "__main__":
    unittest.main()
