"""Apply optional talking-head motion, bottom fade and screenshot proof to a prepared reel."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

ENGINE = Path(__file__).resolve().parents[1] / "engine"
sys.path.insert(0, str(ENGINE / "scripts"))
import reel_config
import styles_lib


def proof_scene(item):
    """A local capture, its source and a pixel rectangle in the unscaled image."""
    path = Path(item["src"])
    if not re.fullmatch(r"proof/[A-Za-z0-9_.-]+\.(?:png|jpg|jpeg|webp)", path.as_posix()):
        raise ValueError("Use a local screenshot in public/proof")
    image = (ENGINE/"public"/path).resolve(strict=True)
    if not image.is_relative_to((ENGINE/"public/proof").resolve()):
        raise ValueError("Capture must stay in public/proof")
    size = subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_entries",
                                    "stream=width,height","-of","csv=p=0",str(image)],text=True)
    w, h = map(int, size.strip().split(","))
    x, y, width, height = item["box"]
    if not all(type(v) is int for v in [x,y,width,height,item["in"],item["out"]]):
        raise ValueError("Use integer pixels and frames")
    if min(x,y)<0 or min(width,height)<=0 or x+width>w or y+height>h:
        raise ValueError("Focus rectangle is outside the capture")
    kind = item["kind"]
    if kind not in ("page-scroll","live-markup","highlighter") or not item["source"].strip():
        raise ValueError("Supply a proof effect and its real source")
    effect = {key:item[key] for key in ("kind","in","out","src","source")}
    effect.update(w=w,h=h,push=True)
    box = dict(x=x,y=y,w=width,h=height)
    if kind=="page-scroll":
        effect["focus"]=box
    else:
        if kind=="live-markup":
            shape=item.get("shape","circle")
            if shape not in ("circle","underline","arrow"):
                raise ValueError("Unknown mark shape")
            box["shape"]=shape
        effect["mark"]=box
    return effect


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("name")
    parser.add_argument("--slow-push",action=argparse.BooleanOptionalAction)
    parser.add_argument("--gradient",action=argparse.BooleanOptionalAction)
    parser.add_argument("--proof",type=Path,help="JSON list of screenshot scenes")
    args=parser.parse_args()
    if not re.fullmatch("[a-zA-Z0-9_-]+",args.name):
        parser.error("Invalid reel name")
    path=Path(reel_config.config_path(args.name))
    original=path.read_text()
    cfg=reel_config.load(args.name)
    text=original
    if args.slow_push is not None:
        text=styles_lib.set_key(text,"slowPush",args.slow_push,"face-anchored push")
    if args.gradient is not None:
        grade=dict(cfg.get("grade") or {},bottomGradient=args.gradient)
        text=styles_lib.set_key(text,"grade",grade,"host grade")
    if args.proof:
        items=[proof_scene(i) for i in json.loads(args.proof.read_text())]
        text=styles_lib.add_effects(text,[e for e in items if e not in (cfg.get("effects") or [])],"screenshot proof")
    if text==original:
        return
    if path.read_text()!=original:
        raise SystemExit("The reel changed during preparation")
    try:
        path.write_text(text)
        subprocess.run([sys.executable,"scripts/reel_config.py","--validate",args.name],cwd=ENGINE,check=True)
        subprocess.run(["node","scripts/test_layout.mjs",args.name],cwd=ENGINE,check=True)
    except BaseException:
        if path.read_text()==text:
            path.write_text(original)
        raise


if __name__ == "__main__":
    main()
