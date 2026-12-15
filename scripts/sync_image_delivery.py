"""Update the early image selector on static pages and the two Hugo templates."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
START = '<script id="image-delivery">'
END = '</script>'


def inline():
    code = (ROOT / 'scripts/image-delivery.js').read_text()
    # Keep the source readable and the inline copy dependency-free.
    lines = (line.strip() for line in code.splitlines())
    return START + '\n' + '\n'.join(line for line in lines if line and not line.startswith('//')) + '\n' + END


def pages():
    yield ROOT / 'themes/hyde/layouts/index.html'
    yield ROOT / 'layouts/_default/photo.html'
    yield ROOT / '404.html'
    for name in re.findall(r'<loc>https://ai-xiaomin.onrender.com(/[^<]*)</loc>', (ROOT / 'sitemap.xml').read_text()):
        yield ROOT / name.strip('/') / 'index.html'


def update(html, js):
    html = re.sub(START + '.*?' + END + r'\n?', '', html, flags=re.S)
    if 'srcset=' not in html:
        return html
    # Preloading is activated synchronously for the selected site. The lazy
    # attribute avoids a second speculative download from the current origin.
    html = html.replace('rel="preload" as="image"', 'rel="preload" media="(scripting: none)" as="image"')
    html = re.sub(r'<img\b[^<>]+>', lambda m: m[0].replace('fetchpriority="high"', 'fetchpriority="high" loading="lazy"')
                  if 'loading=' not in m[0] else m[0], html)
    marker = '<style>' if 'imagesrcset=' in html else '<link rel="icon"'
    assert marker in html
    return html.replace(marker, js + '\n' + marker, 1)


if __name__ == '__main__':
    program = inline()
    for path in pages():
        before = path.read_text()
        after = update(before, program)
        if before != after:
            path.write_text(after)
