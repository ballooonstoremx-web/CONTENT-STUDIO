"""La página publicada se reconstruye desde las fuentes por módulos (web/src): ninguna pantalla puede perderse en un rebuild."""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class BuildTests(unittest.TestCase):
    def test_rebuild_is_identical(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "content-hq.html"
            r = subprocess.run([sys.executable, str(ROOT / "web/src/build.py"), str(out)], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(out.read_bytes(), (ROOT / "web/content-hq.html").read_bytes(),
                             "web/content-hq.html no coincide con web/src: edita las fuentes y reconstruye")

    def test_all_screens_present(self):
        html = (ROOT / "web/content-hq.html").read_text(encoding="utf-8")
        for v in ["guias", "inspiracion", "semanal", "calendario", "video", "reel", "estilos", "comparar", "publicar", "aprendizaje", "ficha", "disenar", "banco", "flujo"]:
            self.assertIn(f"VIEWS.{v}=", html, v)


if __name__ == "__main__":
    unittest.main()
