#!/usr/bin/env python3
"""بناء ملف البرنامج الواحد من الوحدات في src/ — WP-9.

الاستخدام:
    python tools/build.py

بيقرأ src/template.html (الهيكل والـHTML) ويحقن:
  - /*__CSS1__*/    ← src/css/01_main.css
  - /*__CSS2__*/    ← src/css/02_mobile.css
  - /*__JS_MAIN__*/ ← كل ملفات src/js/[0-9]*.js بالترتيب (عدا 99_update_tool.js) في سكربت واحد
  - /*__JS_UPDATE__*/ ← src/js/99_update_tool.js في سكربت التحديث المنفصل
وبيطلّع ChocolateFactoryPro.html في جذر المشروع (نفس الملف اللي بيتنشر على GitHub Pages).

قاعدة الشغل: عدّل في src/ بس، وبعدين شغّل البناء. الملف الجاهز في الجذر مش للتحرير اليدوي.
"""
import pathlib
import hashlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
OUT = ROOT / 'ChocolateFactoryPro.html'


def read_text(path: pathlib.Path) -> str:
    return path.read_text(encoding='utf-8')


def concat_css(name: str) -> str:
    path = SRC / 'css' / name
    return read_text(path).rstrip('\n') + '\n'


def concat_js(pattern_exclude_update: bool) -> str:
    files = sorted((SRC / 'js').glob('*.js'))
    if pattern_exclude_update:
        files = [f for f in files if f.name != '99_update_tool.js']
    parts = []
    for f in files:
        parts.append(read_text(f).rstrip('\n'))
    if not parts:
        raise SystemExit('لا توجد ملفات JS في src/js/')
    return '\n'.join(parts) + '\n'


def main() -> int:
    template_path = SRC / 'template.html'
    if not template_path.is_file():
        raise SystemExit('مش لاقي src/template.html — شغّل الاستخراج الأول أو تأكد من مكانك')
    html = read_text(template_path)
    replacements = {
        '/*__CSS1__*/': concat_css('01_main.css'),
        '/*__CSS2__*/': concat_css('02_mobile.css'),
        '/*__JS_MAIN__*/': concat_js(pattern_exclude_update=True),
        '/*__JS_UPDATE__*/': read_text(SRC / 'js' / '99_update_tool.js').rstrip('\n') + '\n',
    }
    for token, content in replacements.items():
        if token not in html:
            raise SystemExit(f'التوكن {token} مش موجود في template.html')
        html = html.replace(token, content, 1)
    for token in replacements:
        if token in html:
            raise SystemExit(f'التوكن {token} لسه موجود بعد الحقن — في مشكلة في البناء')
    OUT.write_text(html, encoding='utf-8', newline='')
    digest = hashlib.sha256(html.encode('utf-8')).hexdigest()
    print(f'built {OUT} ({len(html.encode("utf-8"))} bytes, sha256={digest[:16]}...)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
