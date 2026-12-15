"""Test revision controls against the install reel without editing the approved sample."""
from pathlib import Path
import sys, uuid
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'engine/scripts'))
import reel_config as rc
from styles_lib import set_key
name='check-'+uuid.uuid4().hex[:10]
path=Path(rc.config_path(name))
original=Path(rc.config_path('sample')).read_text()
cfg=rc.load('sample')
look=cfg['look']
caps=look['captions']
title=cfg['backText'][0]
changes=dict(look=dict(look,captions=dict(caps,size=caps['size']+4,y=caps['y']-20)),
             backText=[dict(title,text='SAME FOUR THINGS',y=350)],
             effects=cfg['effects'][1:],slowPush=False,zooms=[],
             musicUnderLu=18,sfx=False,grade=dict(cfg['grade'],warmth=.10))
text=original
for key,val in changes.items():
    text=set_key(text,key,val,'revision test')
try:
    path.write_text(text)
    edited=rc.load(name)
    for k,v in changes.items():
        assert edited[k]==v,k
    assert edited['words']==cfg['words']
    ok,why=rc.ts_validate(name)
    assert ok,why
    assert not rc.timeline_errors(edited),rc.timeline_errors(edited)
    print('Caption, back text, effect removal, movement, grade and sound edits passed')
finally:
    path.unlink(missing_ok=True)
