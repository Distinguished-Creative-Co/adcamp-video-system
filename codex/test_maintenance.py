"""Disposable home, real preview tools. No network or changes to the caller's installation."""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
repo=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
    home=Path(tmp).resolve()
    root=home/'AVS-Codex'
    skill=home/'.agents/skills/avs-preview'
    src=home/'source'
    env=dict(os.environ,HOME=str(home),PATH=str(home)+':'+os.environ['PATH'])
    def put(p,s='member'):
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(s)
    def run(*args,ok=True,answer=''):
        p=subprocess.run([str(root/'tools'/args[0]),*args[1:]],env=env,text=True,input=answer,capture_output=True)
        assert (p.returncode==0)==ok,(p.stdout,p.stderr)
        return p.stdout.strip()
    put(home/'AVS/untouched')
    put(home/'.claude/skills/avs/SKILL.md')
    put(skill/'.avs-preview-root',str(root))
    put(root/'runtime/.codex-skill',str(skill))
    put(root/'VERSION','2.2.3')
    (root/'runtime/bin').mkdir()
    (root/'runtime/bin/python3').symlink_to(sys.executable)
    for d in ['tools','codex']:
        shutil.copytree(repo/d,root/d)
        shutil.copytree(repo/d,src/d)
    for f in ['AGENTS.md','VERSION','engine/src/methodology/Root.tsx','engine/src/brand.json','engine/sounds.json']:
        put(src/f,(repo/f).read_text())
    shutil.copytree(repo/'engine/scripts',src/'engine/scripts')
    put(src/'install.sh','#!/bin/bash\necho "$2" >> "$HOME/steps"\n')
    put(home/'curl','#!/bin/bash\necho "${!#}" >> "$HOME/log"\ncase "${!#}" in */VERSION) echo 2.2.4;; *) echo \'{"2.2.4":"Test"}\';; esac\n')
    (home/'curl').chmod(0o755)
    for _ in range(2):
        assert run('update.sh','--check')=='UPDATE AVAILABLE 2.2.3 -> 2.2.4: Test'
    calls=(home/'log').read_text().splitlines()
    assert len(calls)==2 and all(x.endswith(('codex-preview/VERSION','codex-preview/whats-new.json')) for x in calls)
    assert run('update.sh','--check','--plugin',str(src))=='UPDATE SYNC '+str(src)
    files=['inbox/raw.mp4','engine/sounds.json','engine/src/brand.json','engine/styles/mine/style.json',
           'engine/styles/default.json','engine/sounds/music/mine.mp3','engine/src/methodology/reels/one.config.ts',
           'engine/out/one.mp4','engine/script/one-post.md','engine/carousels/one/slides/01.png']
    for f in files: put(root/f)
    put(root/'engine/carousels/one/carousel.json','{"caption":"hello"}')
    put(root/'engine/out/drafts/no.mp4')
    archive=shutil.make_archive(str(home/'preview'),'zip',home,'source')
    run('update.sh',archive)
    assert (home/'steps').read_text().split()==['npm','cutout','ytdlp','skill']
    assert all((root/f).read_text()=='member' for f in files)
    assert 'id="one"' in (root/'engine/src/methodology/Root.tsx').read_text()
    assert run('update.sh','--check')=='UPDATE NONE (2.2.4 is the newest)'
    assert len((home/'log').read_text().splitlines())==3
    run('uninstall.sh',answer='NO\n',ok=False)
    assert root.exists() and not (home/'Desktop').exists()
    run('uninstall.sh',answer='REMOVE\n')
    dest=home/'Desktop/AVS-videos'
    assert not root.exists() and not skill.exists()
    assert (dest/'one.mp4').read_text()=='member' and not (dest/'drafts').exists()
    assert (dest/'captions/one-post.md').exists() and (dest/'carousels/one/01.png').exists()
    assert (dest/'carousels/one/caption.txt').read_text()=='hello'
    assert (home/'AVS/untouched').exists() and (home/'.claude/skills/avs/SKILL.md').exists()
    print('Version, daily cache, update, preservation, confirmation, backup and isolation passed')
