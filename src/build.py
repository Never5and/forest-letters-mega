"""Build the WebGL game with Python 3.9+ and no external packages."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re


SOURCE = Path(__file__).resolve().parent
ASSET_DIR = SOURCE / 'assets'
FILES = tuple(sorted(p.name for p in ASSET_DIR.iterdir()
                     if p.is_file() and p.suffix in {'.mp3', '.webp', '.gz'}))


def read(name):
    return (SOURCE / name).read_text(encoding='utf-8')


def bundle(web=False):
    html = re.sub(r'/\*([a-zA-Z0-9]+\.(js|css))\*/', lambda m: read(m[1]), read('index.html'))
    if html.count('/*assets*/') != 1:
        raise ValueError('Expected one resource dictionary in index.html')
    images = {}
    for name in FILES:
        if not re.fullmatch(r'[A-Za-z0-9_-]+\.[a-z0-9]+', name):
            raise ValueError('Unsupported resource name ' + name)
        data = (ASSET_DIR / name).read_bytes()
        # Short one-shots travel with the page, even on the streaming build.
        if web and name not in {'palfind.mp3', 'palhop.mp3'}:
            stamp = hashlib.sha256(data).hexdigest()[:12]
            images[name] = './src/assets/' + name + '?rev=' + stamp
        else:
            images[name] = base64.b64encode(data).decode('ascii')
    return html.replace('/*assets*/', json.dumps(images, separators=(',', ':'))).encode('utf-8')



def with_selector(game, selector):
    import json
    # Only this program's own release HTML is embedded, never URL data.
    if not selector.is_file():
        return game
    shell = selector.read_text('utf-8')
    if 'data-entry="' not in shell:
        return game
    encoded = json.dumps(game, ensure_ascii=False).replace('<', '\\u003c')
    payload = '<script type="application/json" id="n5-payload">' + encoded + '</script>'
    return shell.replace('data-entry=', 'data-packed data-entry=', 1).replace('</body>', payload + '\n</body>', 1)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--web', action='store_true', help='Generate the streaming run.html at repository root')
    parser.add_argument('--check', action='store_true', help='Verify an existing build without overwriting it')
    args = parser.parse_args()
    if args.web and SOURCE.name != 'src':
        parser.error('--web expects the repository layout with a src/ directory')
    target = SOURCE.parent / 'run.html' if args.web else SOURCE / '你的理想来信，请查收.html'
    data = bundle(args.web)
    if not args.web:
        data = with_selector(data.decode('utf-8'), SOURCE.parent / 'index.html').encode('utf-8')
    if args.check:
        if not target.is_file() or target.read_bytes() != data:
            raise SystemExit('Out of date: ' + str(target))
    else:
        target.write_bytes(data)
    print(target.name, len(FILES), 'assets,', len(data), 'bytes')


if __name__ == '__main__':
    main()
