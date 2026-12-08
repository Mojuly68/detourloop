"""Checks every store text in LISTING.md against its limit. Run: python store/check_lengths.py"""
import re, os
t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'LISTING.md'), encoding='utf-8').read()
def line(label):
    return re.search(r'- ' + re.escape(label) + r'[^`]*`([^`]+)`', t).group(1)
desc = re.search(r'### Description[^\n]*\n\n```\n(.*?)\n```', t, re.S).group(1)
checks = [('App Store name', line('App Store name'), 30), ('Play title', line('Play title'), 30), ('Subtitle', line('Subtitle'), 30),
          ('Promo text', line('Promotional text'), 170), ('Keywords', line('Keywords'), 100), ('Play short', line('Short description'), 80),
          ('Description', desc, 4000)]
bad = False
for name, s, lim in checks:
    ok = len(s) <= lim; bad |= not ok
    print(f"{'OK ' if ok else 'BAD'} {name}: {len(s)}/{lim}")
raise SystemExit(1 if bad else 0)
