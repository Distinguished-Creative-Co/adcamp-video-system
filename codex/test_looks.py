"""Check the optional looks, local preview media and retired pick migration."""
from pathlib import Path
import sys
from unittest.mock import patch

root = Path(__file__).resolve().parents[1] / 'engine'
sys.path.insert(0, str(root / 'scripts'))
import picker
import styles_lib as styles
import start_page

catalog = picker.catalog()
keys = {i['key'] for i in catalog['effects']}
assert len(keys) == 18 and not keys.intersection({'counter','keycaps'})
assert {'giant-number','lights-down','list-tracker','intertitle'} <= keys
assert sum(bool(s.get('starter')) for s in styles.all_styles()) == 4
for entry in catalog['effects'] + catalog['styles']:
    for kind in ('preview','poster'):
        assert (root / 'picker' / entry[kind]).stat().st_size > 0
with patch.object(start_page, 'last_picks', return_value={'looks':{}}):
    for name, cap, slow in [('walkthrough','lines',False),('type-in-motion','bigword',True),('clean-talk','word',False)]:
        assert picker.clean(dict(mode='style',style=name))['style'] == name
        opts = start_page.prefill(name)
        assert opts['captionStyle'] == cap and opts['slowZoom'] == slow
        assert set(opts['effects']) <= keys and len(opts['effects']) == 3
    old = dict(effects=['counter','keycaps','intertitle'], captionStyle='word')
    assert start_page.clean(old)['effects'] == ['intertitle']
    old['effects'].pop()
    assert start_page.clean(old)['effects']
    assert styles.without_retired(old)[1] == ['Big Number','Keycaps']
print('PASS Picker media, starter count, new looks, old picks and captions')
