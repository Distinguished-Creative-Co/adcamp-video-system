#!/usr/bin/env python3
"""Slow Zoom has one rule for what the next start page opens on, and this checks every path to it in order.

    python3 scripts/test_slow_zoom_picks.py

The rule: the start page remembers its own pick per look (like color). Changing a look's own setting ("slow zoom in
every video" and its undo, my_styles.py slowzoom, or a Picker mix saved with it) sets that look's pick to match, with
or without a video in progress. A per-video change ("add slow zooms", remember --reel) never changes the next start
page. Runs on a scratch copy of styles/, so the real looks, default and start-page picks are never touched.
"""
import contextlib
import io
import json
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
if '--help' in sys.argv[1:] or sys.argv[1:2] == ['-h']:
    print(__doc__.strip())
    sys.exit(0)
import styles_lib as L  # noqa: E402
import start_page  # noqa: E402
import my_styles  # noqa: E402

os.makedirs(os.path.join(L.ROOT, 'qa'), exist_ok=True)
tmp = tempfile.mkdtemp(prefix='sz-picks-', dir=os.path.join(L.ROOT, 'qa'))   # same drive as the engine (Windows relpath)
fails = []
try:
    styles = os.path.join(tmp, 'styles')
    shutil.copytree(L.STYLES, styles, ignore=shutil.ignore_patterns('start-last.json', 'default.json', 'picks.json'))
    keep_mine = {d for d in os.listdir(styles) if os.path.isfile(os.path.join(styles, d, 'style.json'))
                 and not json.load(open(os.path.join(styles, d, 'style.json'))).get('builtin')}
    for d in keep_mine:   # only the shipped looks: the member's own looks stay out of the test
        shutil.rmtree(os.path.join(styles, d))
    L.STYLES = styles
    start_page.LAST = os.path.join(styles, 'start-last.json')
    start_page.OUT = os.path.join(tmp, 'start')
    start_page.PICKED = os.path.join(start_page.OUT, 'picked.json')
    NO_VIDEO = 'zz-no-such-reel'   # a video in progress the test never builds: remember --reel puts nothing on it

    def run(*argv):
        old = sys.argv
        sys.argv = ['my_styles.py'] + list(argv)
        out = io.StringIO()
        try:
            with contextlib.redirect_stdout(out):
                my_styles.main()
        except SystemExit as e:
            return 'EXIT ' + str(e)
        finally:
            sys.argv = old
        return out.getvalue()

    def start_pick(look, on):   # the start page's Start: keep() is what read() saves for next time
        with contextlib.redirect_stdout(io.StringIO()):
            start_page.keep({'captionStyle': 'lines', 'effects': [], 'look': look, 'slowZoom': on, 'placement': 'organic',
                             'music': 'none', 'color': 'natural', 'script': '', 'dropped': [],
                             'retired': []})

    def opens(look=None):
        return start_page.prefill(look)['slowZoom']

    def check(ok, msg):
        if not ok:
            fails.append(msg)

    def remember(on, reel=None):
        with contextlib.redirect_stdout(io.StringIO()):
            start_page.remember('slowZoom', on, reel)

    # 0. a fresh member: off by default in every starter look
    for slug in ('clean-talk', 'big-energy', 'soft-story', 'show-and-tell'):
        check(opens(slug) is False, '%s opens on Slow Zoom for a fresh member' % slug)
    # 1. their own look, and a stale Still camera pick on its start page
    run('new', 'Test Look', '--like', 'clean-talk')
    run('default', 'Test Look')
    slug = L.find('Test Look')['slug']
    check(start_page.look_in_force().get('slug') == slug, 'the default look and the look start_page resolves differ')
    start_pick(slug, False)
    check(opens() is False, 'Still camera on the start page is not remembered')
    # 2. "slow zoom in every video" with a video in progress beats the stale pick
    out = run('slowzoom', 'Test Look', 'on', '--reel', NO_VIDEO)
    check('SLOWZOOM ON' in out, 'slowzoom on did not run: %s' % out.strip())
    check(L.find('Test Look').get('zooms') == 'slow', 'the look did not get zooms "slow"')
    check(opens() is True, 'every-video on with --reel: the next start page still opens on Still camera')
    # 3. a per-video change never moves the next start page
    remember(False, NO_VIDEO)
    check(opens() is True, '"take the slow zoom off" (this video only) changed the next start page')
    # 4. the start page's own pick is remembered, like color
    start_pick(slug, False)
    check(opens() is False, 'the start page pick (Still camera) is not what the next start page opens on')
    start_pick(slug, True)
    check(opens() is True, 'the start page pick (Slow Zoom) is not what the next start page opens on')
    # 5. the reverse: "stop using slow zoom in every video" with a video in progress beats a stale Slow Zoom pick
    out = run('slowzoom', 'Test Look', 'off', '--reel', NO_VIDEO)
    check('SLOWZOOM OFF' in out, 'slowzoom off did not run: %s' % out.strip())
    check(L.find('Test Look').get('zooms') == 'none', 'the look kept zooms "slow" after off')
    check(opens() is False, 'every-video off with --reel: the next start page still opens on Slow Zoom')
    remember(True, NO_VIDEO)
    check(opens() is False, '"add slow zooms" (this video only) changed the next start page')
    # 6. without a video in progress, both ways
    run('slowzoom', 'Test Look', 'on')
    check(opens() is True, 'every-video on without --reel: the next start page opens on Still camera')
    run('slowzoom', 'Test Look', 'off')
    check(opens() is False, 'every-video off without --reel: the next start page opens on Slow Zoom')
    # 7. a copy of Big Energy goes back to its key-word zooms, not to none
    run('new', 'Loud Look', '--like', 'big-energy')
    run('slowzoom', 'Loud Look', 'on')
    run('slowzoom', 'Loud Look', 'off')
    check(L.find('Loud Look').get('zooms') == 'keys', 'a Big Energy copy lost its key-word zooms after off')
    # 8. a starter look: on refuses (copy first), off says there was nothing saved and opens on Still camera
    check(run('slowzoom', 'clean-talk', 'on').startswith('EXIT'), 'slowzoom on changed a starter look')
    start_pick('clean-talk', True)
    out = run('slowzoom', 'clean-talk', 'off', '--reel', NO_VIDEO)
    check('NOTHING SAVED' in out, 'off on a starter look did not say there was nothing to undo')
    check(opens('clean-talk') is False, 'off on a starter look: its next start page still opens on Slow Zoom')
    check('switched its next start page' in out and 'nothing to undo' not in out,
          'off on a starter look did not say it switched the start-page pick: %s' % out.strip())
    out = run('slowzoom', 'clean-talk', 'off')
    check('Nothing changed' in out, 'a second off on a starter look did not say nothing changed: %s' % out.strip())
    # 9. the Picker: a mix saved with Slow Zoom beats a stale Still camera pick under the same name
    start_pick('picker-mix', False)
    json.dump({'mode': 'mix', 'captionStyle': 'pill', 'effects': [], 'parts': None, 'transitions': [], 'slowZoom': True,
               'fonts': None}, open(os.path.join(styles, 'picks.json'), 'w'))
    out = run('save', 'Picker Mix', '--from-picks')
    mix = L.find('Picker Mix')
    check(mix and mix['slug'] == 'picker-mix', 'the Picker mix did not save as picker-mix: %s' % out.strip())
    check(mix and mix.get('zooms') == 'slow', 'the Picker mix did not save zooms "slow"')
    check(opens('picker-mix') is True, 'Picker mix with Slow Zoom: its next start page opens on Still camera')
    json.dump({'mode': 'mix', 'captionStyle': 'pill', 'effects': [], 'parts': None, 'transitions': [], 'slowZoom': False,
               'fonts': None}, open(os.path.join(styles, 'picks.json'), 'w'))
    start_pick('picker-mix', True)
    run('save', 'Picker Mix', '--from-picks', '--replace')
    check(opens('picker-mix') is False, 'Picker mix saved without Slow Zoom: its next start page opens on Slow Zoom')
finally:
    shutil.rmtree(tmp, ignore_errors=True)

if fails:
    print('test_slow_zoom_picks: FAIL (%d)' % len(fails))
    for f in fails:
        print('  - ' + f)
    sys.exit(1)
print('test_slow_zoom_picks: PASS (starters off, start page pick kept, every-video on/off with and without a video, '
      'per-video changes leave next time alone, Big Energy copy back to key words, starter undo, Picker save both ways)')
