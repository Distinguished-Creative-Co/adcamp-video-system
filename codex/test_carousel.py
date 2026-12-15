"""Run in engine with the bundled sample configured."""
import json, struct, subprocess, sys, tempfile
from pathlib import Path

def run(*args, ok=True):
    p = subprocess.run([sys.executable,'scripts/carousel.py',*args])
    assert (p.returncode == 0) == ok

import uuid
for size,height in [('4:5',1350),('1:1',1080)]:
    slug = 'qa-' + uuid.uuid4().hex[:8]
    run('new',slug,'--from-reel','sample','--size',size)
    path = Path('carousels',slug,'carousel.json')
    doc = json.loads(path.read_text())
    doc.update(slides=[dict(layout='hook',headline='The test'),dict(layout='statement',headline='First pass'),dict(layout='cta',headline='All set',keyword='OK')],caption='Test caption')
    path.write_text(json.dumps(doc))
    args = ('render',slug,'--no-open')
    run(*args,ok=False)
    doc['approved'] = True
    path.write_text(json.dumps(doc))
    run(*args)
    out = Path('out/carousels',slug)
    def read():
        return [p.read_bytes() for p in sorted(out.glob('*.png'))]
    before = read()
    assert len(before)==3 and all(struct.unpack('>II',p[16:24])==(1080,height) for p in before)
    doc['slides'][1]['headline']='Revised pass'
    path.write_text(json.dumps(doc))
    run(*args,'--slide','2')
    assert [a!=b for a,b in zip(before,read())]==[False,True,False]
    assert (out/'caption.txt').read_text()==doc['caption']
    print(size,'PASS')
