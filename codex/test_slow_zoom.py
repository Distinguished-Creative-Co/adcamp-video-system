"""Run immediately after test_switch.mjs, only in a disposable sample."""
from pathlib import Path
import json, os, sys, subprocess
sys.path.insert(0,str(Path.cwd()/'scripts'))
import start_page, reel_config

if os.environ.get('AVS_DISPOSABLE_TEST')!='1':
    sys.exit('Use a disposable sample install')
def run(*args):
    subprocess.run([sys.executable, 'scripts/'+args[0]+'.py', *args[1:]],check=True)

original=Path(reel_config.config_path('sample')).read_bytes()
assert start_page.prefill('clean-talk')['slowZoom']
run('my_styles','save','Test camera','--from-picks')
run('my_styles','default','test-camera')
assert start_page.prefill()['slowZoom']
run('make_style','sample','test-camera','--force')
name='sample-test-camera'
on=reel_config.load(name)
assert on['slowPush'] and reel_config.ts_validate(name)[0]
run('start_page','remember','--reel',name,'--slow-zoom','off')
off=reel_config.load(name)
assert not off.get('slowPush') and start_page.prefill()['slowZoom']
assert dict(off,slowPush=True)==on
run('my_styles','slowzoom','test-camera','off')
assert not start_page.prefill()['slowZoom']
run('my_styles','slowzoom','test-camera','on','--reel',name)
assert start_page.prefill()['slowZoom'] and reel_config.load(name)['slowPush']
assert Path(reel_config.config_path('sample')).read_bytes()==original
print('Slow Zoom on a mix, individual override, style preferences and original config all passed')
