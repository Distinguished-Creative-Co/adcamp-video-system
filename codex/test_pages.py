"""Exercise real loopback endpoints in a disposable sample install."""
from contextlib import contextmanager
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.request import Request,urlopen
from urllib.error import HTTPError

engine=Path(__file__).resolve().parents[1]/"engine"
sys.path.insert(0,str(engine/"scripts"))
import start_page
import storyboard
import reel_config

@contextmanager
def server(*args):
    proc=subprocess.Popen([sys.executable,*args],stdout=subprocess.PIPE,text=True)
    try:
        for line in proc.stdout:
            m=re.search(r"http://127\.0\.0\.1:\d+",line)
            if m:
                yield m.group()
                return
        raise RuntimeError("Server did not start")
    finally:
        if proc.poll() is None:
            proc.terminate()
        proc.wait(timeout=5)


def send(root,route,doc):
    data=json.dumps(doc).encode()
    req=Request(root+route,data,{"Content-Type":"application/json","Origin":root})
    with urlopen(req,timeout=10) as res:
        return res.status


if __name__=="__main__":
    if os.getenv("AVS_DISPOSABLE_TEST")!="1":
        sys.exit("Requires an expendable sample install")
    os.chdir(engine)
    with server("scripts/start_page.py","serve","--video","samples/sample.mp4","--no-open") as root:
        page=json.loads(Path("qa/start/page.json").read_text())
        body=urlopen(root).read().decode()
        assert page["built"] in body and "Codex" in body
        doc=dict(page,captionStyle="pill",effects=["intertitle","list-tracker"],placement="organic",
                 music="none",script='We said "yes".')
        try:
            send(root,"/api/start",dict(doc,built="2000-01-01"))
        except HTTPError as err:
            assert err.code==400 and b"START STALE" in err.read()
        else:
            raise AssertionError("Accepted stale picks")
        assert send(root,"/api/start",doc)==200
    start_page.use("qa-picks")
    assert Path("script/qa-picks.txt").read_text().strip()==doc["script"]
    assert start_page.prefill()["captionStyle"]=="pill"
    print("PASS start, stale guard, prefill")
    with server("scripts/review_server.py","sample","--until-done") as root:
        body=urlopen(root).read().decode()
        ids=re.findall(r'<textarea data-beat="([^"]+)"',body)
        assert len(ids)==len(storyboard.beats(reel_config.load("sample"))) and len(ids)>1
        assert all("cover-"+key+".jpg" in body for key in "abc")
        assert send(root,"/notes",[dict(beat=ids[1],text="Hold this shot.")])==204
        notes=json.loads(urlopen(root+"/notes.json").read())
        assert any(n["beat"]==ids[1] and n["text"]=="Hold this shot." for n in notes)
        subprocess.run([sys.executable,"scripts/storyboard.py","sample"],check=True)
        assert ids[1] in urlopen(root).read().decode()
        assert list(Path("qa/sample/storyboard").glob("notes-applied-*.json"))
    print("PASS covers, notes and refresh",len(ids))
