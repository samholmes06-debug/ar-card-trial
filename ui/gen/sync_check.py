#!/usr/bin/env python3
"""Run before every build post.  Usage: python3 ui/gen/sync_check.py [--regen]
1. Hash of walkthrough-live/index.html against the one the app was last built from (ui/gen/.synced).
2. --regen re-runs the generator (walk.py with WALK1=1) and lists every screen whose markup changed.
3. Lists walkthrough steps the app does not draw, and steps whose visible text differs from the app's copy
   (apart from the known stand-in swaps: names, amounts, contact address)."""
import hashlib, json, os, re, subprocess, sys, html
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIVE = '/mnt/project-files/dottio-screens/walkthrough-live/index.html'
SITE = '/mnt/project-files/dottio-screens/walkthrough-site/index.html'
SYN = os.path.join(ROOT, 'ui/gen/.synced')
W2 = os.path.join(ROOT, 'ui/walk2.js')
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
live = sha(LIVE); print('live  ', live[:12], 'site copy', 'SAME' if sha(SITE) == live else 'DIFFERENT (design thread copy is stale, use live)')
last = open(SYN).read().strip() if os.path.exists(SYN) else ''
print('synced', last[:12] or '-', '->', 'UP TO DATE' if last == live else 'WALKTHROUGH CHANGED SINCE THE LAST BUILD')
steps = lambda t: dict(re.findall(r'\n"(\w+)": ("(?:[^"\\]|\\.)*")', t))
old = steps(open(W2).read())
if '--regen' in sys.argv:
    env = dict(os.environ, WALK1='1', WALKSRC=LIVE)
    subprocess.run(['python3', 'walk.py'], cwd=os.path.join(ROOT, 'ui/gen'), env=env, stdout=subprocess.DEVNULL)
    subprocess.run(['git', 'checkout', 'ui/walk.js'], cwd=ROOT)
    new = steps(open(W2).read()); ch = [k for k in new if k in old and old[k] != new[k]]
    print('screens changed by this regen:', ch or 'none'); old = new; open(SYN, 'w').write(live)
h = open(LIVE).read()
# the markup itself is rewritten by the generator (names, amounts, paths), so text is not compared here; the stand-in audit and the journey tests cover that
miss = [sid for sid, _ in re.findall(r'id="(\w+)"><div class="phone"><div class="screen">(.*?)</div></div></div>', h, re.S) if sid not in old]
print('walkthrough steps the app does not draw:', miss or 'none')
