"""Republicar con permiso (fase 1): fotos originales sin modificar, permiso obligatorio, vista previa y aprobación oficial.
Metricool queda preparado y desactivado: la página no puede enviar nada."""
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

SRC = (ROOT / "web" / "src" / "intel14.js").read_text(encoding="utf-8")


class RepublicarStructureTests(unittest.TestCase):
    def test_metricool_disabled_and_no_calls(self):
        self.assertIn("const METRICOOL_SEND_ENABLED=false;", SRC)
        for forbidden in ["callTool(", "mcCall(", "claude.use(\"mcp\")", "confirm(", "autoPublish:true"]:
            self.assertNotIn(forbidden, SRC, forbidden)
        # El envío solo existe a través de un conector inyectado; en la página real no hay ninguno (solo el simulado de la vista previa)
        self.assertIn("function metricoolDeps(){const d=window.__chqMetricoolDemo;return d&&d.simulado===true?d:null}", SRC)
        self.assertIn('if(!publishRequestValid(it))throw new Error("No hay una autorización válida para esta versión.");', SRC)
        self.assertIn('if(p.info.draft||!p.info.autoPublish)throw new Error(', SRC)
        app = (ROOT / "web" / "content-hq.html").read_text(encoding="utf-8")
        self.assertNotIn("__chqMetricoolDemo={", app)
        self.assertNotIn("__chqMetricoolDemo =", app)

    def test_reuses_official_approval(self):
        for k in ["approveContent(it,{source:\"republicar\"})", "APPROVAL_FIELDS.push(", "approvalIssues=function", "finalMediaOf=function"]:
            self.assertIn(k, SRC, k)

    def test_originals_never_redrawn(self):
        self.assertNotIn("renderDesign(", SRC)
        self.assertNotIn("toDataURL(", SRC)
        # La única imagen generada es la copia compatible (makeCopy), que se guarda aparte como «copia-publicacion»
        self.assertEqual(SRC.count("toBlob("), 1)
        start = SRC.index("async function makeCopy(")
        self.assertLess(start, SRC.index("toBlob("))
        self.assertLess(SRC.index("toBlob("), SRC.index("function copyDlg("))
        self.assertIn('tags:["copia-publicacion"]', SRC)
        for forbidden in ["originalMedia[i]=", "originalMedia.splice(i,1,", "it.originalMedia=[cm", "m.ref=ref"]:
            self.assertNotIn(forbidden, SRC, forbidden)


class RepublicarBrowserTests(unittest.TestCase):
    @unittest.skipUnless(playwright_available() and shutil.which("ffmpeg"), "node, playwright or ffmpeg not available")
    def test_flujo_completo(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), studio.web_handler())
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                for name, src in [("foto1.jpg", "testsrc2"), ("foto2.jpg", "smptebars")]:
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"{src}=size=1080x1350", "-frames:v", "1", "-q:v", "3", str(Path(tmp) / name)], check=True)
                r = subprocess.run(["node", str(ROOT / "tests/e2e/republicar_e2e.mjs"), f"http://127.0.0.1:{server.server_port}/", tmp],
                                   capture_output=True, text=True, timeout=900, cwd=ROOT)
                print(r.stdout)
                self.assertEqual(r.returncode, 0, r.stdout[-5000:] + r.stderr[-2000:])
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
