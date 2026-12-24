"""Дописывает ?v=<хеш файла> к локальным css/js во всех страницах сайта
(index.html, racing.html, life.html, 404.html и страницы стилей styles/<имя>/index.html),
чтобы браузер не держал старые версии из кеша.

GitHub Pages отдаёт файлы с max-age=600, поэтому без версии в адресе сайт после деплоя обновляется до 10 минут.
Запускается в GitHub Actions после каждого пуша; локально: python -I tools/bump-version.py <папка сайта>
"""
import glob, hashlib, os, re, sys

site = sys.argv[1] if len(sys.argv) > 1 else "."
# any relative .css/.js link: assets/js/main.js, ../../assets/js/kit.js, main.js; not http(s)://, //, / or #
pattern = re.compile(r'(href|src)="(?![a-z]+:|/|#)([^"?#]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"')


def stamper(base):
    def stamp(m):
        f = os.path.normpath(os.path.join(base, m.group(2)))
        if not os.path.isfile(f):
            return m.group(0)
        h = hashlib.md5(open(f, "rb").read().replace(b"\r\n", b"\n")).hexdigest()[:8]
        return f'{m.group(1)}="{m.group(2)}?v={h}"'
    return stamp


pages = sorted(glob.glob(os.path.join(site, "*.html"))) + sorted(glob.glob(os.path.join(site, "styles", "*", "*.html")))
for path in pages:
    html = open(path, encoding="utf8", newline="").read()
    new = pattern.sub(stamper(os.path.dirname(path)), html)
    if new != html:
        open(path, "w", encoding="utf8", newline="").write(new)
    print(os.path.relpath(path, site), len(pattern.findall(new)), "assets", "(changed)" if new != html else "(up to date)")
