#!/usr/bin/env python3
"""python3 ui/gen/bump.py 168  -> sets every ?v=, VER, the page's BUILD and version.json (do this AFTER all edits are written)."""
import re, sys, os
n = sys.argv[1]; R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
for f in ['index.html', 'ui/ui.js', 'ui/stage.js', 'ui/stage23.js']:
    p = os.path.join(R, f); s = open(p).read()
    s = re.sub(r'\?v=1\d\d\b', '?v=' + n, s); s = re.sub(r"const VER = 'v\d+'", f"const VER = 'v{n}'", s); s = re.sub(r"var BUILD='v\d+'", f"var BUILD='v{n}'", s)
    open(p, 'w').write(s)
open(os.path.join(R, 'version.json'), 'w').write('{"v":"v%s"}\n' % n)
