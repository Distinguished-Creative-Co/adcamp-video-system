"""Verify an installed sample and inject faults without changing its config or approval."""
import copy
import functools
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from unittest.mock import patch

engine = Path(__file__).resolve().parents[1] / "engine"
sys.path.insert(0, str(engine / "scripts"))
import verify_reel as verifier

os.chdir(engine)
video = "out/sample.mp4"
base = verifier.reel_config.load("sample")
cached = functools.lru_cache(maxsize=500)(verifier.grab)


def check(key, src=video):
    cfg = copy.deepcopy(base)
    if key in ("safe zone", "card, scene"):
        cfg.update(scenes=[{"mode":"window","from":0}], swaps=[])
    if key == "lights-down":
        cfg["effects"].append({"kind":"lights-down","in":27,"out":78})

    def read(file, t, crop=None, size=(150,190), scale_first=None):
        # Inject faults at the decoded frame boundary. Leave the sample on disk alone.
        if file == src:
            if key == "frozen" and 8 <= t < 10:
                t = 8
            if (key == "cover:" and t == 0) or (key == "card, scene" and crop == verifier.CARD):
                return bytes(size[0]*size[1])
            if key == "safe zone" and crop and crop[1] == 1604:
                return bytes([255]*500 + [0]*(size[0]*size[1]-500))
            if key in ("audio drift","loudness"):
                file = video  # both muxes stream-copy the same picture
        return cached(file, t, crop, size, scale_first)

    def report(name, path, notes, fails):
        if key in ("clean", "lights-down"):
            assert not fails, fails
            assert not any("numpy not available" in note for note in notes)
            if key == "lights-down":
                assert any("exempt" in note for note in notes)
        else:
            assert any(reason.startswith(key) for reason in fails), (key, fails)
        print("PASS", key, flush=True)

    with patch.object(verifier, "grab", read), patch.object(verifier, "report", report), \
         patch.object(verifier.reel_config, "load", return_value=cfg), \
         patch.object(sys, "argv", ["verify","sample",src]):
        verifier.main()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        for fault in ("clean","frozen","cover:","safe zone","card, scene","lights-down"):
            check(fault)
        for fault, options in [("no audio track","-c:v copy -an"), ("size","-vf scale=720:1280 -t 1"),
                               ("audio drift","-c:v copy -af adelay=40:all=1"), ("loudness","-c:v copy -af volume=-6dB")]:
            target = str(Path(tmp)/(fault+".mp4"))
            subprocess.run(["ffmpeg","-loglevel","error","-i",video,*options.split(),target],check=True)
            check(fault, target)
