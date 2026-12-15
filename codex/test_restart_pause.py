"""Tight retakes must have both a repeated opening and a measured pause."""
import sys
import struct
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'engine/scripts'))
import last_take as cutter
import hostcut

words = [dict(word=s, start=a, end=b) for s,a,b in [
    ('Try', .2, .35), ('this', .36, .52), ('again', .53, .808),
    ('Try', 1.029, 1.16), ('this', 1.17, 1.3), ('today', 1.32, 1.7)]]

def check(data, items=words, previous=-1):
    with patch.object(cutter.subprocess, 'check_output', return_value=data):
        return cutter.restart_pause('source.mp4', items, 3, 5, previous)

quiet = bytes(5120)
pause = check(quiet)
assert pause == (.839, .999)
hostcut.assert_cuts_in_silence([(.919, 2)], [pause], 2, min_join_silence=cutter.MIN_JOIN)
assert check(quiet, previous=1) is None
assert check(quiet[:-2]) is None
assert check(quiet, [dict(words[0], word='Never')] + words[1:]) is None
for end in (.85, 1.05, .65):
    assert check(quiet, words[:2]+[dict(words[2], end=end)]+words[3:]) is None
for offset in (0, 1280, 2400):
    burst = bytearray(quiet)
    struct.pack_into('<160h', burst, 2*offset, *([1200,-1200]*80))
    assert check(burst) is None
assert check(struct.pack('<2560h', *([390,-390]*1280))) is None
print('Tight restart and speech rejection checks passed')
