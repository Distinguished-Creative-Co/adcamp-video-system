"""Render visual regressions in a disposable Mac test install after the Clean Talk sample."""
import json
import os
from pathlib import Path
import subprocess
import sys

engine = Path(__file__).resolve().parents[1] / "engine"
sys.path.insert(0, str(engine / "scripts"))
import gen_reel_config
import reel_config
import test_effect_kinds

os.chdir(engine)
if os.environ.get("AVS_DISPOSABLE_TEST") != "1":
    sys.exit("Use a disposable test install with AVS_DISPOSABLE_TEST=1.")
root = Path("src/methodology/Root.tsx")
original = root.read_bytes()
created = []


def render(name, frames):
    subprocess.run(["node", "scripts/test_layout.mjs", name], check=True)
    subprocess.run([os.environ["AVS_MATTE_PYTHON"], "scripts/matte_reel.py", name], check=True)
    subprocess.run(["node", "scripts/review_frames.cjs", name, *map(str, frames)], check=True)


def register(name, content):
    target = Path(reel_config.config_path(name))
    with target.open("x") as f:
        created.append(target)
        f.write(content)
    gen_reel_config.register(name, False)


try:
    render("sample", [0, 18, 45, 80, 115, 220, 720, 1140, 1450, 1800])
    styles = "lines punch dynamic word bigword pill editorial steps".split()
    transitions = "whip zoom spin iris bars flash".split()
    for i, style in enumerate(styles):
        cfg = reel_config.load("sample")
        cfg.pop("look", None)
        cfg.update(id="matrix-"+style, captionStyle=style,
                   effects=[dict(kind="transition", at=223, style=transitions[i % 6])])
        if style == "steps":
            cfg.update(placement="paid", post=dict(keyword="", gets="", link="https://example.com"))
        register(cfg["id"], "import type { ReelConfig } from '../ReelConfig';\nconst cfg = " +
                 json.dumps(cfg) + " satisfies ReelConfig;\nexport default cfg;\n")
        render(cfg["id"], [40, 122, 222, 224])
    text, effects = test_effect_kinds.fixture("sample")
    proof = Path("public") / test_effect_kinds.PROOF["src"]
    proof.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-n", "-f", "lavfi", "-i",
                    "testsrc2=s=1080x1600", "-frames:v", "1", str(proof)], check=True)
    created.append(proof)
    register(test_effect_kinds.NAME, text)
    render(test_effect_kinds.NAME, [(e["in"]+e["out"])//2 for e in effects])
finally:
    root.write_bytes(original)
    for path in created:
        path.unlink(missing_ok=True)
