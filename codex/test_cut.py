"""Offline regression for restarts, take overrides, retiming and mid-word cuts."""
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine/scripts"))
import test_cutter as fixture
import verify_seams
import retime_reel
import reel_config

def take_test(folder, reset):
    f = fixture
    words = f.WORDS[:4]
    if reset:
        words += [f.W("reset,", 2, 2.3), f.W("reset", 2.4, 2.7)]
    words += [f.W(w["word"], w["start"]+4, w["end"]+4) for w in f.WORDS[:4]]
    f.SIL = [(0, .45), (1.55, 1.95), (2.75, 4.45), (5.55, 13)]
    (folder/"wx.json").write_text(json.dumps(words))
    (folder/"script.txt").write_text("First line is here.")
    (folder/"src.mp4").touch()
    def run(*args):
        rec, err = f.cut(str(folder), *args)
        assert not err, err
        assert len(rec["labels"]) == len(words)
        assert all(w["why"] and w["label"] in ("KEPT","DROPPED") for w in rec["labels"])
        assert not verify_seams.boundary_errors(rec)
        return rec
    rec = run()
    assert not f.kept(rec,(.5,1.5)) and f.kept(rec,(4.5,5.5))
    rec["keep"][0][0] = 4.8
    assert verify_seams.boundary_errors(rec)
    if reset:
        assert all(w["label"] == "DROPPED" for w in rec["labels"][:6])
        assert rec["forbidden"]
    else:
        first = str(min(c["n"] for c in rec["candidates"]))
        for item in [run("--keep-take", first), run()]:
            assert f.kept(item,(.5,1.5)) and not f.kept(item,(4.5,5.5))
        assert f.kept(run("--drop-take", first),(4.5,5.5))

def retime_test(folder):
    path = folder/"before.ts"
    cfg = dict(id="demo",src="demo.mp4",source="demo",faceX=510,faceY=760,fps=30,
               frames=90,open={},scenes=[{"from":0},{"from":45}],cover=None,framing=None,
               captionStyle="lines",placement="organic",post={},swaps=[],
               words=[dict(t="Ready.",s=0,e=1,key=True),dict(t="Go.",s=2,e=2.5)],
               meta=dict(generated="test",script="demo",cutWx="before"))
    path.write_text("const cfg = "+json.dumps(cfg)+" satisfies ReelConfig;")
    new = dict(frames=60, words=[dict(t="Ready.",s=0,e=.5),dict(t="Go.",s=1,e=1.5)],meta=dict(cutWx="after"))
    with patch.object(reel_config,"load",return_value=new), patch.object(reel_config,"config_path",return_value=str(path)), patch.object(sys,"argv",["retime_reel.py","demo","--from",str(path)]):
        retime_reel.main()
    actual = retime_reel.load_path(str(path))
    assert actual["frames"] == 60 and actual["words"][0]["key"]
    assert 15 <= actual["scenes"][1]["from"] <= 30

if __name__ == "__main__":
    for restart in (True, False):
        with TemporaryDirectory() as d:
            take_test(Path(d), restart)
    with TemporaryDirectory() as d:
        retime_test(Path(d))
    print("Restart, take overrides, retiming and boundary checks passed.")
