"""Run after the sample configs exist, without changing either one."""
from pathlib import Path
import re
import sys

engine = Path(__file__).resolve().parents[1]/"engine"
sys.path.insert(0, str(engine/"scripts"))
import reel_config

skips = []
for name in ("panels", "full"):
    result = (engine / "qa/sample" / f"self-test-{name}.log").read_text()
    assert "PASS:" in result, name
    missed = re.search(r"\(skipped\): (.*)", result)
    skips.append(set(missed[1].split("; ")) if missed else set())
assert not skips[0].intersection(skips[1]), skips
cfg = reel_config.load("sample")
assert not reel_config.timeline_errors(cfg)
for word, text in zip(cfg["words"], ["don't", "skip", "this"]):
    word["t"] = text
cfg["backText"][0]["text"] = "SKIP THIS"
errors = reel_config.timeline_errors(cfg)
assert any("leaves out" in reason and "opposite" in reason for reason in errors), errors
cfg["backText"][0]["text"] = "DON'T SKIP"
assert not reel_config.timeline_errors(cfg)
assert "**Status: READY" in (engine/"script/sample-scene-map.md").read_text()
print("Both layout suites, scene map and spoken negation passed")
