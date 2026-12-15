"""Manage only the Mac preview owned by the current user."""
import datetime
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RT = ROOT/'runtime'
ENGINE = ROOT/'engine'
REPO = 'Distinguished-Creative-Co/adcamp-video-system'
RAW = os.getenv('AVS_REPO_RAW', f'https://raw.githubusercontent.com/{REPO}/codex-preview')
URL = os.getenv('AVS_REPO', f'https://github.com/{REPO}')+'/archive/refs/heads/codex-preview.tar.gz'
CACHE = RT/'update-check.json'
STARTERS = {'big-energy','clean-talk','soft-story','show-and-tell','studio','minimal','hype','walkthrough','type-in-motion'}

def version(v):
    if not re.fullmatch(r'\d+\.\d+\.\d+', v):
        raise ValueError('Invalid version')
    return tuple(map(int, v.split('.')))

def check(plugin=None):
    old = (ROOT/'VERSION').read_text().strip()
    if plugin and (plugin/'VERSION').is_file() and (plugin/'codex/SKILL.md').is_file():
        if version((plugin/'VERSION').read_text().strip()) > version(old):
            return print('UPDATE SYNC',plugin)
    today = datetime.date.today().isoformat()
    try:
        data = json.loads(CACHE.read_text())
        if data['checked'] != today:
            raise ValueError
        new, note = data['newest'], data['note']
        version(new)
    except (ValueError, KeyError, OSError, TypeError):
        def fetch(name):
            return subprocess.check_output(['curl','-q','-fsSL','--max-time','8',RAW+'/'+name],
                                           stderr=subprocess.DEVNULL,text=True).strip()
        try:
            new = fetch('VERSION')
            version(new)
        except (ValueError, subprocess.CalledProcessError):
            return print('UPDATE SKIPPED (could not reach GitHub)')
        note = 'fixes and improvements'
        if version(new)>version(old):
            try:
                line = json.loads(fetch('whats-new.json')).get(new)
                if isinstance(line,str) and line.strip():
                    note = ' '.join(line.split()).replace('"',"'")
            except (ValueError, AttributeError, subprocess.CalledProcessError):
                pass
        CACHE.write_text(json.dumps(dict(checked=today,newest=new,note=note)))
    print(f'UPDATE AVAILABLE {old} -> {new}: {note}' if version(new)>version(old)
          else f'UPDATE NONE ({old} is the newest)')

def owned_skill():
    skill = Path((RT/'.codex-skill').read_text().strip())
    if (not skill.is_absolute() or skill.name!='avs-preview' or skill.is_symlink()
        or (skill/'.avs-preview-root').read_text().strip()!=str(ROOT)):
        raise SystemExit('The preview skill belongs to another installation.')
    return skill

def source(arg,tmp):
    path = Path(arg).resolve()
    if arg=='--latest':
        path=tmp/'package.tar.gz'
        subprocess.run(['curl','-q','-fsSL',os.getenv('AVS_REPO_TARBALL',URL),'-o',path],check=True)
    if path.is_dir():
        return path
    stage=tmp/'stage'
    stage.mkdir()
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            if any('..' in Path(n).parts or Path(n).is_absolute() for n in z.namelist()):
                raise ValueError('Invalid archive path')
            z.extractall(stage)
    else:
        with tarfile.open(path) as z:
            if any(not (m.isfile() or m.isdir()) for m in z):
                raise ValueError('Unsupported file type')
            z.extractall(stage,filter='data')
    [package]=[p for p in stage.iterdir() if p.is_dir() and (p/'VERSION').is_file()]
    return package

def managed(rel):
    parts = rel.parts
    if len(parts)==1:
        return rel.suffix=='.md' or rel.name in ('install.sh','VERSION','whats-new.json')
    if parts[0] in ('tools','codex','coach'):
        return '__pycache__' not in parts
    if parts[0]!='engine' or rel.as_posix()=='engine/src/brand.json':
        return False
    if parts[1]=='styles':
        return len(parts)==4 and parts[2] in STARTERS and parts[3] in ('style.md','style.json')
    if parts[1]=='sounds':
        return len(parts)==4 and parts[2]=='sfx'
    if len(parts)==2:
        return parts[1] in ('CLAUDE.md','README.md','package.json','package-lock.json','remotion.config.ts','styles.json','tsconfig.json')
    return parts[1] in ('src','scripts','samples','luts','picker') and 'reels' not in parts and '__pycache__' not in parts

def update(arg,tmp):
    skill=owned_skill()
    src=source(arg,tmp)
    if src==ROOT or not all((src/f).is_file() for f in ['codex/SKILL.md','codex/maintenance.py','engine/src/methodology/Root.tsx','install.sh','AGENTS.md']):
        raise SystemExit('Expected a Codex preview package.')
    new=(src/'VERSION').read_text().strip()
    if version(new)<version((ROOT/'VERSION').read_text().strip()):
        raise SystemExit('Refusing an older preview.')
    files=[]
    for f in src.rglob('*'):
        rel=f.relative_to(src)
        if not f.is_file() or not managed(rel):
            continue
        dst=ROOT/rel
        if f.resolve()!=f or dst.resolve()!=dst:
            raise SystemExit('Linked file in update')
        files.append((f,dst))
    for f,dst in files:
        dst.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(f,dst)
        if dst.suffix=='.sh':
            dst.chmod(0o755)
    env=dict(os.environ,HOME=str(RT/'home'),PYTHONDONTWRITEBYTECODE='1')
    subprocess.run([str(RT/'bin/python3'),'-c',"""
import sys,re,pathlib
sys.path.insert(0,'scripts')
import gen_reel_config as g
for f in sorted(pathlib.Path('src/methodology/reels').glob('*.config.ts')):
    name=f.name[:-10]
    if not re.fullmatch('[A-Za-z0-9_-]+',name):
        sys.exit('Invalid reel name')
    g.register(name,False)
"""],cwd=ENGINE,check=True,env=env)
    for step in ('npm','cutout','ytdlp','skill'):
        subprocess.run([str(ROOT/'install.sh'),'--step',step,'--skill-dir',str(skill.parent)],check=True)
    CACHE.unlink(missing_ok=True)
    print('Updated AVS to',new)

def uninstall(args):
    if set(args)-{'--yes','--delete-videos'} or ROOT!=Path.home()/'AVS-Codex':
        raise SystemExit('Expected the current user’s AVS-Codex installation.')
    skill=owned_skill()
    keep='--delete-videos' not in args
    print('This removes the Codex preview, inbox, scripts, music and saved styles.')
    if '--yes' not in args and input('Type REMOVE to continue: ')!='REMOVE':
        raise SystemExit('Cancelled.')
    if keep:
        desk=Path.home()/'Desktop'
        dest=desk/'AVS-videos'
        if dest.exists() or dest.is_symlink():
            dest=Path(tempfile.mkdtemp(prefix='AVS-videos-',dir=desk))
        def save(f,rel):
            if f.is_symlink() or not f.resolve().is_relative_to(ENGINE):
                raise SystemExit('Unexpected link in finished work')
            target=dest/rel
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(f,target)
        out=ENGINE/'out'
        for f in out.rglob('*'):
            rel=f.relative_to(out)
            if rel.parts[0] in ('drafts','font-sheet.png','sample.mp4','sample-phone.mp4','sample-caption.txt','sample-companions') or any(n.startswith('.') for n in rel.parts):
                continue
            if f.is_file():
                save(f,rel)
        for f in (ENGINE/'script').glob('*.md'):
            if re.search(r'-(ad|post)(-mine)?\.md$',f.name) and not re.match(r'sample(-big-energy|-soft-story|-install-check|-paid-check)?-(post|ad)',f.name):
                save(f,Path('captions')/f.name)
        for f in (ENGINE/'carousels').glob('*/slides/*.png'):
            folder=Path('carousels')/f.parents[1].name
            if (dest/folder/'caption.txt').exists():
                continue
            save(f,folder/f.name)
        for doc in (ENGINE/'carousels').glob('*/carousel.json'):
            caption=dest/'carousels'/doc.parent.name/'caption.txt'
            if caption.parent.exists() and not caption.exists():
                caption.write_text(json.loads(doc.read_text()).get('caption') or '')
        if dest.exists():
            print('Finished work copied to',dest)
    for name in ['SKILL.md','.avs-preview-root']:
        (skill/name).unlink(missing_ok=True)
    if not any(skill.iterdir()):
        skill.rmdir()
    shutil.rmtree(ROOT)
    print('AVS removed.')

if __name__=='__main__':
    op,*args=sys.argv[1:]
    if RT.is_symlink() or ENGINE.is_symlink() or not (ROOT/'codex/SKILL.md').exists():
        raise SystemExit('Not a preview installation')
    if op=='uninstall':
        uninstall(args)
    elif args and args[0]=='--check':
        check(Path(args[2]) if len(args)==3 and args[1]=='--plugin' else None)
    elif len(args)==1:
        with tempfile.TemporaryDirectory(dir=RT) as tmp:
            update(args[0],Path(tmp))
    else:
        raise SystemExit('Expected --check, --latest, a zip or a folder.')
