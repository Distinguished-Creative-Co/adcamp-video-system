"""Local editorial review. Compare the script, selected takes and the aligned cut."""
import argparse
from difflib import SequenceMatcher
import json
import sys
from pathlib import Path

engine = Path(__file__).resolve().parents[1] / "engine"
sys.path.insert(0, str(engine / "scripts"))
from verify_clean_read import find_repeats, norm


def compare(script_text, tokens, labels):
    """Review prompts only. A paraphrase or recognition error is not a reason to cut."""
    expected = [s for s in script_text.split() if norm(s)]
    matcher = SequenceMatcher(None, [norm(s) for s in expected],
                              [t[0] for t in tokens], autojunk=False)
    differences = []
    for tag, i, j, a, b in matcher.get_opcodes():
        if tag != 'equal':
            differences.append(dict(at=tokens[min(a, len(tokens)-1)][1],
                                    script=' '.join(expected[i:j]),
                                    heard=' '.join(t[2] for t in tokens[a:b])))
    last = max((i for i,w in enumerate(labels) if w['label']=='KEPT'), default=-1)
    return dict(script_differences=differences,
                dropped_after_last_take=' '.join(w['word'].strip() for w in labels[last+1:]))


def review(name):
    if not name or Path(name).name != name or name in (".", ".."):
        raise ValueError("Expected one reel name")
    script = engine / "script"
    timing = script / "word-timings"
    record = json.loads((timing / f"{name}-takes.json").read_text())
    aligned = json.loads((timing / f"{name}-cut-wx.json").read_text())
    words = [w for w in aligned if norm(w["word"])]
    tokens = [(norm(w["word"]), w["start"], w["word"]) for w in words]
    if not tokens or not record['labels']:
        raise ValueError("Review the recording. No aligned speech was found.")
    script_text = (script/f"{name}.txt").read_text()
    last = record["labels"][-1]["end"]
    closing = []
    for w in record["labels"]:
        if w["end"] < last - 30:
            continue
        if not closing or closing[-1]["why"] != w["why"] or closing[-1]["label"] != w["label"]:
            closing.append(dict(label=w["label"], start=w["start"], why=w["why"], text=""))
        closing[-1]["text"] = (closing[-1]["text"] + " " + w["word"].strip()).strip()
    final_words = [w["word"].strip() for w in words if w["end"] >= words[-1]["end"] - 20]
    joins = []
    seconds = 0
    for start, end in record["keep"][:-1]:
        seconds += end - start
        joins.append(dict(at=round(seconds, 3), context=" ".join(
            w["word"].strip() for w in words if abs(w["start"] - seconds) < 1.5)))
    return dict(**compare(script_text, tokens, record["labels"]),
                script_ending=script_text.strip()[-400:],
                raw_ending=closing, cut_ending=" ".join(final_words), joins=joins,
                repeats=find_repeats(tokens),
                possible_stumbles=[dict(at=t, word=raw) for (a, _, _), (b, t, raw)
                                   in zip(tokens, tokens[1:]) if a == b])


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("name")
    print(json.dumps(review(cli.parse_args().name), ensure_ascii=False, indent=2))
