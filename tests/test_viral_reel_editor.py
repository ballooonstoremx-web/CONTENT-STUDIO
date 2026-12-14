"""Pruebas de la skill viral-reel-editor: estructura, reglas, planes y scripts (rápidas).

La prueba de punta a punta con render de Remotion es skills/viral-reel-editor/kit/scripts/verificar.sh.
"""
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SK = ROOT / "skills/viral-reel-editor"
KIT = SK / "kit"


class ViralReelEditorTest(unittest.TestCase):
    def test_skill_is_portable_and_linked(self):
        text = (SK / "SKILL.md").read_text(encoding="utf-8")
        self.assertTrue(text.startswith("---\nname: viral-reel-editor\n"))
        self.assertRegex(text, r"\ndescription: .{80,}")
        for base in (".claude/skills", ".agents/skills"):
            link = ROOT / base / "viral-reel-editor"
            self.assertTrue(link.is_symlink(), link)
            self.assertEqual((link / "SKILL.md").resolve(), (SK / "SKILL.md").resolve())
        for ref in re.findall(r"references/([a-z0-9-]+\.md)", text):
            self.assertTrue((SK / "references" / ref).is_file(), ref)

    def test_rules_are_stated(self):
        text = (SK / "SKILL.md").read_text(encoding="utf-8")
        for rule in ["No publicar ni programar", "docs/PUBLICACION-SEGURA.md", "Los globos no se tocan", "No inventes",
                     "licencia comercial", "Higgsfield", "Nada de medios en Git", "No sobrescribas versiones", "brand/profile.json"]:
            self.assertIn(rule, text)

    def test_kit_never_publishes_or_uses_paid_services(self):
        for f in [*(KIT / "scripts").glob("*.py"), *(KIT / "scripts").glob("*.sh"), *(KIT / "remotion/src").rglob("*.ts*")]:
            body = f.read_text(encoding="utf-8").lower()
            for bad in ["createscheduledpost", "updatescheduledpost", "subir_media", "supabase", "@remotion/lambda", "higgsfield", "api_key"]:
                self.assertFalse(bad in body, f"{f.name} contiene {bad}")

    def test_no_media_or_dependencies_in_git(self):
        tracked = subprocess.run(["git", "ls-files", str(SK)], cwd=ROOT, capture_output=True, text=True).stdout.split()
        for f in tracked:
            self.assertNotRegex(f, r"\.(mp4|mov|wav|jpg|jpeg|png|heic)$|node_modules/", f)
        self.assertIn("node_modules/", (KIT / ".gitignore").read_text())

    def test_remotion_versions_are_pinned(self):
        deps = json.loads((KIT / "remotion/package.json").read_text())["dependencies"]
        for name, ver in deps.items():
            self.assertRegex(ver, r"^\d+\.\d+\.\d+$", name)
        lock = json.loads((KIT / "remotion/package-lock.json").read_text())
        self.assertEqual(lock["packages"]["node_modules/remotion"]["version"], deps["remotion"])

    def test_kit_has_no_brand_copy(self):
        # Los colores de marca llegan por props desde brand/profile.json (una sola fuente).
        colors = json.loads((ROOT / "brand/profile.json").read_text())["colors"].values()
        for f in (KIT / "remotion/src/kit").glob("*"):
            body = f.read_text(encoding="utf-8").upper()
            for c in colors:
                self.assertNotIn(c.upper(), body, f"{f.name} copia el color {c}")

    def test_reference_plans_match_composition(self):
        cortes = json.loads((KIT / "planes/arbol-v3.cortes.json").read_text())
        ids = {c["id"] for c in cortes["clips"]}
        comp = (KIT / "remotion/src/reels/ArbolNavidadV3.tsx").read_text(encoding="utf-8")
        used = set(re.findall(r"name[=:] ?['\"]([a-z0-9]+)['\"]", comp))
        self.assertTrue(used and used <= ids, used - ids)
        for c in cortes["clips"]:
            self.assertIn(c["fuente"], cortes["fuentes"])
        audio = json.loads((KIT / "planes/arbol-v3.audio.json").read_text())
        self.assertEqual(audio["beats"] % 4, 0, "la música debe durar compases completos (loop)")
        sys.path.insert(0, str(KIT / "scripts"))
        import mezclar
        for s in audio["sfx"]:
            self.assertIsNotNone(mezclar.sfx(s["tipo"], s.get("dur")))

    def test_brand_props_come_from_profile(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "p.json"
            subprocess.run([sys.executable, str(KIT / "scripts/marca_props.py"), "balloon-store", str(out)], check=True, capture_output=True)
            props = json.loads(out.read_text())
            self.assertEqual(props["marca"]["colores"], json.loads((ROOT / "brand/profile.json").read_text())["colors"])
            r = subprocess.run([sys.executable, str(KIT / "scripts/marca_props.py"), "joy-lab", str(out)], capture_output=True, text=True)
            if not (ROOT / "brand/joy-lab/profile.json").exists():
                self.assertNotEqual(r.returncode, 0)
                self.assertIn("no los inventes", r.stderr)

    def test_mix_is_beat_exact(self):
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            for estilo in ("navidad", "pop", "suave"):
                (t / "a.json").write_text(json.dumps({"bpm": 120, "beats": 4, "estilo": estilo, "silencios": [[3.5, 4]],
                                                      "cinta": [[1, 1.5]], "sfx": [{"tipo": "impact", "beat": 0}, {"tipo": "riser", "beat": 3, "seg": -0.5}]}))
                subprocess.run([sys.executable, str(KIT / "scripts/mezclar.py"), str(t / "a.json"), str(t / "a.wav")], check=True, capture_output=True)
                import wave
                with wave.open(str(t / "a.wav")) as w:
                    self.assertAlmostEqual(w.getnframes() / w.getframerate(), 2.0, places=2)

    @unittest.skipUnless(shutil.which("ffmpeg"), "sin ffmpeg")
    def test_cut_rotates_and_fills_vertical(self):
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "testsrc2=s=640x360:r=30:d=2", "-c:v", "libx264", str(t / "h.mp4")], check=True)
            subprocess.run(["ffmpeg", "-v", "error", "-display_rotation", "90", "-i", str(t / "h.mp4"), "-c", "copy", str(t / "r.mov")], check=True)
            (t / "c.json").write_text(json.dumps({"bpm": 120, "origen": str(t), "fuentes": {"r": "*.mov"},
                                                  "clips": [{"id": "x", "fuente": "r", "t": 0.2, "velocidad": 2, "beats": 1}]}))
            subprocess.run([sys.executable, str(KIT / "scripts/cortar.py"), str(t / "c.json"), str(t / "out")], check=True, capture_output=True)
            p = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries",
                                           "stream=width,height,nb_read_frames", "-of", "json", str(t / "out/x.mp4")],
                                          capture_output=True, text=True).stdout)["streams"][0]
            self.assertEqual((p["width"], p["height"]), (1080, 1920))
            self.assertEqual(int(p["nb_read_frames"]), 17)  # 1 beat a 120 BPM = 15 cuadros + 2 de margen
            r = subprocess.run([sys.executable, str(KIT / "scripts/analizar.py"), "--clips", str(t / "r.mov"), "--salida", str(t / "an")],
                               check=True, capture_output=True, text=True)
            self.assertEqual(json.loads((t / "an/analisis.json").read_text())["clips"]["r"]["rotacion"], 90)


if __name__ == "__main__":
    unittest.main()
