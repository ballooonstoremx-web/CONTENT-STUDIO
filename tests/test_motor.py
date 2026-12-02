"""Motor de edición de Reels (engine/reels): copias idénticas al origen, sin publicación en el motor y prueba de humo del pipeline."""
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENG = ROOT / "engine" / "reels"
CACHE = Path(os.environ.get("CONTENT_HQ_CACHE", Path.home() / ".cache" / "content-hq"))


class MotorTests(unittest.TestCase):
    def test_provenance_hashes(self):
        prov = json.loads((ENG / "PROVENANCE.json").read_text(encoding="utf-8"))
        self.assertEqual(prov["origen"]["repositorio"], "ballooonstoremx-web/balloon-store-designer")
        for f in prov["archivos"]:
            data = (ROOT / f["ruta"]).read_bytes()
            self.assertEqual(hashlib.sha256(data).hexdigest(), f["sha256"], f["ruta"])

    def test_motor_does_not_publish(self):
        for f in (ENG / "motor").glob("*.py"):
            text = f.read_text(encoding="utf-8")
            for forbidden in ["createScheduledPost", "subir_media", "supabase", "x-content-hq-key"]:
                self.assertNotIn(forbidden, text, f"{f.name} no debe publicar ni subir")

    def test_active_skill_requires_owner_approval(self):
        skill = (ROOT / "skills/content-hq-reel/SKILL.md").read_text(encoding="utf-8")
        self.assertIn("publishRequestValid(item)", skill)
        self.assertIn("Nunca autorizan una publicación", skill)
        self.assertTrue((ROOT / ".claude/skills/content-hq-reel").is_symlink())

    @unittest.skipUnless(shutil.which("ffmpeg") and (CACHE / "fonts").is_dir() and (CACHE / "brand" / "logo.png").is_file(),
                         "Sin ffmpeg o sin fuentes: corre engine/reels/motor/setup.sh")
    def test_pipeline_smoke(self):
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            parts = []
            for i, (c, f) in enumerate([("red", 440), ("blue", 550), ("green", 660), ("yellow", 770)]):
                if i:
                    m = t / f"m{i}.mp4"
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=720x1280:r=30:d=0.9", "-f", "lavfi", "-i", "sine=frequency=300:d=0.9",
                                    "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", str(m)], check=True)
                    parts.append(m)
                s = t / f"s{i}.mp4"
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"color=c={c}:s=720x1280:r=30:d=2.5", "-f", "lavfi", "-i", f"sine=frequency={f}:d=2.5",
                                "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", str(s)], check=True)
                parts.append(s)
            (t / "lista.txt").write_text("".join(f"file '{p}'\n" for p in parts))
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(t / "lista.txt"), "-c", "copy", str(t / "v.mp4")], check=True)
            env = {**os.environ, "CONTENT_HQ_CACHE": str(CACHE)}
            r = subprocess.run([sys.executable, str(ENG / "motor" / "pipeline.py"), str(t / "v.mp4"), "--objetivo", "viral", "--tema", "Prueba", "--salida", str(t / "out")],
                               capture_output=True, text=True, timeout=900, env=env)
            self.assertEqual(r.returncode, 0, r.stdout[-2000:] + r.stderr[-2000:])
            res = json.loads((t / "out" / "resultado.json").read_text(encoding="utf-8"))
            for k in ["video", "video_sin_musica", "portada", "timeline"]:
                self.assertTrue(Path(res[k]).is_file(), k)
            probe = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height", "-of", "json", res["video"]],
                                              capture_output=True, text=True, check=True).stdout)
            v = next(s for s in probe["streams"] if s["codec_type"] == "video")
            self.assertEqual((v["width"], v["height"]), (1080, 1920))


if __name__ == "__main__":
    unittest.main()
