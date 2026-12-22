import os, json, sys, pathlib, http.server, threading, urllib.request, re
# simple static smoke check for CI/local
ROOT = pathlib.Path(__file__).resolve().parent.parent
html = (ROOT/'ChocolateFactoryPro.html').read_text(encoding='utf-8', errors='ignore')
sw = (ROOT/'sw.js').read_text(encoding='utf-8', errors='ignore')
# required markers
for needle in ['id="btnVersion"', 'exportAllOrdersExcel', 'exportAllRecipesExcel', 'buildCleanOrderPDFHTML', 'konshActual', 'تعذر تحميل البيانات']:
    assert needle in html, needle
m = re.search(r"const APP_BUILD = '([^']+)'", html)
assert m, 'APP_BUILD missing'
m2 = re.search(r"const CACHE_NAME = '([^']+)'", sw)
assert m2, 'CACHE_NAME missing'
# json files tracked in root
for p in ROOT.glob('*.json'):
    json.load(open(p, encoding='utf-8'))
# ensure index redirect exists
idx = (ROOT/'index.html').read_text(encoding='utf-8', errors='ignore')
assert 'ChocolateFactoryPro.html' in idx
print('SMOKE_OK', m.group(1), m2.group(1))

# Data integrity check (local files if present)
import subprocess
subprocess.check_call([sys.executable, os.path.join(os.path.dirname(__file__), 'validate_data.py')])
