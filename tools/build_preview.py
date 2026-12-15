"""Build only the committed Codex branch. Never collect files from an installed engine."""
import hashlib, json, re, subprocess, sys, zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def git(*args):
    return subprocess.check_output(['git',*args],cwd=root)
def require(test,message):
    if not test:
        raise SystemExit(message)
require(git('branch','--show-current').strip()==b'codex-preview','Expected codex-preview')
require(not git('status','--porcelain','--untracked-files=no'),'Commit changes before packaging')
version=(root/'VERSION').read_text().strip()
require(version in json.loads((root/'whats-new.json').read_text()),'Missing release note')
require(version==json.loads((root/'engine/package.json').read_text())['version'],'Version mismatch')
count=len(json.loads((root/'engine/picker/catalog.json').read_text())['effects'])
out=Path(sys.argv[1]).resolve()
out.mkdir(parents=True,exist_ok=True)
archive=out/f'AVS-Codex-{version}.zip'
paths=[]
for key in git('ls-files','-z').decode().split('\0'):
    if not key or key.startswith(('.github/','.claude-plugin/','skills/','marketplace.json','.gitignore')):
        continue
    p=root/key
    require(not re.search(r' [0-9]+\.\w+$',key) and not p.is_symlink(),key)
    if key.startswith(('runtime/','inbox/','engine/out/','engine/public/','engine/inputs/','engine/script/','engine/qa/','engine/src/methodology/reels/','engine/carousels/','engine/sounds/music/')):
        require(p.name in ('.keep','README.md','LICENSES.md'),key)
    if p.suffix.lower() in ('.mp4','.mov','.webm','.png','.jpg','.wav'):
        require(key=='engine/samples/sample.mp4' or key.startswith(('engine/picker/','engine/sounds/sfx/')),key)
    if p.suffix.lower() in ('.py','.sh','.tsx','.ts','.mjs','.md','.json','.txt','.ps1','.html') and key!='CREDITS.md':
        s=p.read_text()
        require(s.strip() and not re.search(r'/[U]sers/(?!first[.]last)|[.]venv/|[\w.-]+@[\w.-]+[.](com|net|org)\b',s,re.I),key)
        if key in ('README.md','START-HERE.md','inbox/README.md','whats-new.json') or key.startswith(('engine/picker/','coach/')):
            require(not re.search(r'\b(Studio|Minimal|Hype)\b',s),key)
            for n in re.findall(r'\b(\d+) (?:effects|of them|on your start page)\b',s):
                require(int(n)==count,key)
    paths.append(key)
subprocess.run(['git','archive','--format=zip','--prefix=AVS-Codex/','-o',str(archive),'HEAD','--',*paths],cwd=root,check=True)
with zipfile.ZipFile(archive) as z:
    require(not z.testzip(),'Corrupt zip')
    require({n for n in z.namelist() if not n.endswith('/')}=={'AVS-Codex/'+n for n in paths},'Unexpected contents')
print(hashlib.sha256(archive.read_bytes()).hexdigest(),archive)
