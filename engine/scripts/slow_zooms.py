#!/usr/bin/env python3
"""Slow zoom: a slow camera move on every wide part of a full-screen reel.

    python3 scripts/slow_zooms.py <name>            turn it on (or rebuild it for the cut as it is now)
    python3 scripts/slow_zooms.py <name> --off      turn it off: the camera the video had before comes back (after a
                                                    change of look since, that look's own camera instead)
    python3 scripts/slow_zooms.py <name> --if-on    rebuild it only when this reel has it on (make_reel.sh runs this)

Each picture part (between two picture joins, public/host/<stem>-cut.json "videoJoins") gets one move over its whole
length: the first pushes in to 1.07, the next eases back out to 1.0, and so on, so each join between two moving parts
meets the scale the last move ended on. A part shorter than 1.2 s rides along with the part before it. A part it holds
still (below), for any reason, sits at 1.0, so after a push in it steps from 1.07 to 1.0 on the picture join itself:
that step lands on the cut, where the picture changes anyway (like the every-other-shot framing it replaces), never
mid-shot, and the next move starts from 1.0. A part whose move only waits for words behind the person or an effect to
end keeps the scale it reached until its move starts.

Close shots hold still. The head top is measured on three frames of each part with the cutout model (the same one
matte_reel.py uses), and the middle of the three readings counts. A part whose head top would rise above 300 px at the end of a push in (the top 16% of the frame,
where the captions and the head start to meet) is a close shot. Checked by eye on two of Chris's reels (one seated
wide and close, one at a desk with a tighter take): every part it held was a visibly tighter shot, every part it moved
a wide or seated one. Head tops there, in source px of a 1920-tall cut: wide 330 to 570, close 220 to 280.

It replaces the reel's whole "zooms" list, so a look's punch-ins on key words (Big Energy) are off while it is on.
It never fights another camera move: a part holds still while words behind the person (back text), a Lights Down or
a Snap Zoom is on, and its move starts after them when there is room. Turning it on sets "framing" to null (no
second framing on every other take) and the open punch to 1.0, so the slow move is the only camera.

The state lives in qa/<name>/slow-zoom.json, with the head tops it measured (reused while the cut is the same).
Prints SLOW ZOOM ON (then the parts it held and why), SLOW ZOOM NONE (every part held, so nothing changed: a close-up
video keeps its own framing and open punch), SLOW ZOOM OFF or SLOW ZOOM SKIPPED.
"""
import hashlib
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import reel_config  # noqa: E402
import styles_lib  # noqa: E402

FPS = 30
PUSH = 1.07          # the scale a push in ends on
MIN_PART = 36        # frames: a shorter part rides along with the one before it
CLOSE_TOP = 300      # canvas px: a head top above this at the end of a push in is a close shot
MATTE = os.environ.get('AVS_MATTE_PYTHON', '')   # runtime/env.sh sets it (read lazily, so --help works without it)
TAG = 'slow zoom (scripts/slow_zooms.py): a slow move on each wide part'


def state_path(name):
    return os.path.join(ROOT, 'qa', name, 'slow-zoom.json')


def read_state(name):
    p = state_path(name)
    return json.load(open(p)) if os.path.exists(p) else {}


def write_state(name, st):
    os.makedirs(os.path.dirname(state_path(name)), exist_ok=True)
    json.dump(st, open(state_path(name), 'w'), indent=1)


def joins(cfg):
    side = os.path.join(ROOT, 'public', os.path.splitext(cfg['src'])[0] + '.json')
    return [int(round(t * FPS)) for t in json.load(open(side)).get('videoJoins', [])] if os.path.exists(side) else []


def parts(cfg):
    """[(a, b)] picture parts, short ones folded into the part before."""
    edges = [0] + [j for j in joins(cfg) if 0 < j < cfg['frames']] + [cfg['frames']]
    out = []
    for a, b in zip(edges, edges[1:]):
        if out and (b - a < MIN_PART or out[-1][1] - out[-1][0] < MIN_PART):
            out[-1] = (out[-1][0], b)
        else:
            out.append((a, b))
    return out


def cut_id(path):
    return hashlib.sha1(open(path, 'rb').read(1 << 20) + str(os.path.getsize(path)).encode()).hexdigest()[:12]


def head_tops(cfg, frames, cache):
    """{frame: head top in source px, or None}, from the cutout model run in the matte environment."""
    todo = [f for f in frames if str(f) not in cache]
    if todo:
        if not os.path.exists(MATTE):
            sys.exit('slow_zooms: the cutout environment is missing, so close shots cannot be measured. Run the doctor check.')
        cut = os.path.join(ROOT, 'public', cfg['src'])
        r = subprocess.run([MATTE, os.path.abspath(__file__), '--measure', cut] + [str(f) for f in todo], capture_output=True, text=True)
        if r.returncode:
            sys.exit('slow_zooms: measuring the head top failed:\n' + (r.stderr or r.stdout)[-800:])
        for line in r.stdout.splitlines():
            if line.startswith('TOP '):
                f, v = line.split()[1:3]
                cache[f] = None if v == 'none' else int(v)
    return {f: cache.get(str(f)) for f in frames}


def peak_top(cfg, top):
    """Where a source head top lands on the canvas at the end of a push in (layout.ts place(), full view)."""
    sw, sh = cfg['source']['w'], cfg['source']['h']
    s = max(1080 / sw, 1920 / sh) * PUSH
    ty = min(0, max(1920 - sh * s, (cfg['faceY'] / sh) * 1920 - cfg['faceY'] * s))
    return ty + top * s


def busy(cfg):
    """[(in, out, why)]: what the camera holds still for."""
    out = [(b['in'], b['out'], 'words behind the person') for b in cfg.get('backText') or []]
    for e in cfg.get('effects') or []:
        if e.get('kind') in ('lights-down', 'snap-zoom'):
            out.append((e['in'], e['out'], 'Lights Down' if e['kind'] == 'lights-down' else 'Snap Zoom'))
    return out


def full_at(cfg, f):
    mode = 'full'
    for sc in cfg['scenes']:
        if sc['from'] <= f:
            mode = sc['mode']
    return mode == 'full'


def plan(name, cfg, st):
    cut = os.path.join(ROOT, 'public', cfg['src'])
    cid = cut_id(cut)
    cache = st.get('tops') if st.get('cut') == cid else {}
    cache = dict(cache or {})
    ps = parts(cfg)
    probes = {(a, b): [a + (b - a) * k // 4 for k in (1, 2, 3)] for a, b in ps}
    tops = head_tops(cfg, sorted({f for fs in probes.values() for f in fs}), cache)
    zooms, held, cur = [], [], 1.0
    hold = busy(cfg)
    for a, b in ps:
        start = a
        for i, o, why in hold:
            if i < b and a < o:
                start = max(start, o)
        vals = [tops[f] for f in probes[(a, b)] if tops[f] is not None]
        close = bool(vals) and peak_top(cfg, sorted(vals)[(len(vals) - 1) // 2]) < CLOSE_TOP   # the middle reading: one stray
        # bit of the room read as a person (a lamp above the head) never makes a wide part look close
        over = next((w for i, o, w in hold if i < b and a < o), None)
        reason = ('a close shot' if close else 'not full screen' if not full_at(cfg, (a + b) // 2)
                  else ('kept still for ' + over if over else 'too short for a slow move') if b - start < MIN_PART
                  else None)
        if reason:
            zooms.append({'at': a, 'scale': 1.0, 'from': 1.0})
            held.append((a, b, reason))
            cur = 1.0
            continue
        if start > a:
            zooms.append({'at': a, 'scale': cur, 'from': cur})
        to = 1.0 if cur > 1.0 else PUSH
        zooms.append({'at': start, 'scale': to, 'from': cur, 'dur': b - start})
        cur = to
    # an entry that only repeats the scale already held adds nothing: keep the list short
    tidy = []
    for z in zooms:
        if tidy and 'dur' not in z and 'dur' not in tidy[-1] and tidy[-1]['scale'] == z['scale']:
            continue
        tidy.append(z)
    if tidy and tidy[0] == {'at': 0, 'scale': 1.0, 'from': 1.0}:
        tidy = tidy[1:]
    return tidy, held, cid, cache


def set_open_scale(s, cfg, scale):
    """The config text with the open punch-in's scale set, in place, whatever shape the "open" entry was written in.
    Stops with a plain reason when the config has no "open" (every generated config has one), never silently."""
    sp = styles_lib._span(s, 'open')
    if sp is None or not isinstance(cfg.get('open'), dict):
        sys.exit('slow_zooms: this config has no "open" entry, so the opening punch-in cannot be set. Nothing changed.')
    new = dict(cfg['open'], scale=scale)
    note = re.search(r'//[^\n]*', s[sp[0]:s.index('\n', sp[0])])
    line = '  "open": %s,%s\n' % (json.dumps(new, separators=(', ', ': ')), '  ' + note.group(0) if note else '')
    return s[:sp[0]] + line + s[sp[1]:]


def tc(f):
    return '%d:%02d' % (f // FPS // 60, f // FPS % 60)


def turn_on(name):
    cfg = reel_config.load(name)
    st = read_state(name)
    zooms, held, cid, cache = plan(name, cfg, st)
    moves = sum(1 for z in zooms if 'dur' in z)
    if not moves:   # every part held (a close-up video): a still camera would only take away its framing and open punch
        if st.get('on') and not st.get('idle'):
            turn_off(name, quiet=True)
        write_state(name, {'on': True, 'idle': True, 'cut': cid, 'tops': cache})
        print('SLOW ZOOM NONE %s: no wide part to move on (%s), so the camera stays as it was. Slow Zoom stays on and '
              'tries again on the next cut.' % (name, ', '.join(sorted({w for a, b, w in held})) or 'nothing to move'))
        return
    path = reel_config.config_path(name)
    s = open(path).read()
    s = styles_lib.set_key(s, 'zooms', zooms, TAG)
    s = styles_lib.set_key(s, 'framing', None, 'slow zoom on: one framing, the slow move is the camera')
    s = set_open_scale(s, cfg, 1.0)
    open(path, 'w').write(s)
    before = st.get('before') if st.get('on') and not st.get('idle') else {'look': (cfg.get('meta') or {}).get('look'), 'framing': cfg.get('framing', 'absent'),
                                                     'open': (cfg.get('open') or {}).get('scale'), 'zooms': cfg.get('zooms')}
    write_state(name, {'on': True, 'cut': cid, 'tops': cache, 'zooms': zooms, 'before': before})
    print('SLOW ZOOM ON %s: %d slow moves, %d part%s held still' % (name, moves, len(held), '' if len(held) == 1 else 's'))
    for a, b, why in held:
        print('  held %s-%s: %s' % (tc(a), tc(b), why))


def turn_off(name, quiet=False):
    import gen_reel_config
    st = read_state(name)
    if not st.get('on'):
        if not quiet:
            print('SLOW ZOOM OFF %s: it was already off, nothing changed' % name)
        return
    if st.get('idle'):   # it never changed the config
        st['on'] = False
        st.pop('idle')
        write_state(name, st)
        if not quiet:
            print('SLOW ZOOM OFF %s: nothing had changed (no wide part to move on)' % name)
        return
    cfg = reel_config.load(name)
    look = styles_lib.by_slug((cfg.get('meta') or {}).get('look') or '') or {}
    path = reel_config.config_path(name)
    b = st.get('before')
    if st.get('on') and b and b.get('look') == (cfg.get('meta') or {}).get('look'):   # no restyle since: put back what it had
        s = open(path).read()
        s = styles_lib.set_key(s, 'zooms', b['zooms'], 'as before slow zoom') if b.get('zooms') else styles_lib.remove_key(s, 'zooms')
        if b.get('framing') == 'absent':
            s = styles_lib.remove_key(s, 'framing')
        else:
            s = styles_lib.set_key(s, 'framing', b['framing'], 'as before slow zoom')
        if b.get('open') is not None:
            s = set_open_scale(s, cfg, b['open'])
        open(path, 'w').write(s)
        st['on'] = False
        write_state(name, st)
        if not quiet:
            print('SLOW ZOOM OFF %s: the camera is back to how it was' % name)
        return
    s = open(path).read()
    s = styles_lib.remove_key(s, 'zooms')
    fr = look['framing'] if 'framing' in look else {'tight': 1.2}
    s = styles_lib.set_key(s, 'framing', fr, 'the look\'s own framing (slow zoom off)') if fr else styles_lib.remove_key(s, 'framing')
    want = dict(gen_reel_config.OPEN, **(look.get('open') or {}))
    s = set_open_scale(s, cfg, want['scale'])
    open(path, 'w').write(s)
    if look.get('zooms') == 'keys':   # the look's key-word punches come back
        s = open(path).read().replace('  "placement":', '  "zooms": [  // generated by scripts/dynamic_keys.py\n  ],\n  "placement":', 1)
        open(path, 'w').write(s)
        subprocess.run([sys.executable, os.path.join(HERE, 'dynamic_keys.py'), name], check=True)
    st['on'] = False
    write_state(name, st)
    if not quiet:
        print('SLOW ZOOM OFF %s: the camera is back to %s' % (name, look.get('name') or 'the build\'s own'))


def measure(cut, frames):
    import numpy as np
    import mediapipe as mp
    from mediapipe.tasks.python import BaseOptions
    from mediapipe.tasks.python.vision import ImageSegmenter, ImageSegmenterOptions
    import matte_reel
    seg = ImageSegmenter.create_from_options(ImageSegmenterOptions(base_options=BaseOptions(model_asset_path=matte_reel.model_path()),
                                                                   output_confidence_masks=True, output_category_mask=False))
    w, h = 270, 480
    probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=height', '-of', 'csv=p=0', cut],
                           capture_output=True, text=True).stdout.strip()
    src_h = int(probe or 1920)
    for f in frames:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.3f' % (f / FPS + 0.001), '-i', cut, '-frames:v', '1',
                              '-vf', 'scale=%d:%d' % (w, h), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        if len(raw) < w * h * 3:
            print('TOP %d none' % f)
            continue
        rgb = np.frombuffer(raw[:w * h * 3], np.uint8).reshape(h, w, 3)
        m = [np.asarray(x.numpy_view()).reshape(h, w) for x in seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))).confidence_masks]
        person = 1.0 - m[0] if len(m) > 1 else m[0]
        rows = np.where((person > 0.5).sum(1) >= 4)[0]
        print('TOP %d %s' % (f, int(rows[0] * src_h / h) if len(rows) else 'none'))
    seg.close()


def main():
    a = sys.argv[1:]
    if not a or a[0] in ('-h', '--help'):
        print(__doc__.strip())
        sys.exit(0)
    if a[0] == '--measure':
        measure(a[1], [int(x) for x in a[2:]])
        return
    name = a[0]
    if not os.path.exists(reel_config.config_path(name)):
        sys.exit('slow_zooms: no reel called %s' % name)
    if '--off' in a:
        turn_off(name)
    elif '--if-on' in a:
        if read_state(name).get('on'):
            turn_on(name)
        else:
            print('SLOW ZOOM SKIPPED %s: it is off for this video' % name)
    else:
        turn_on(name)


if __name__ == '__main__':
    main()
