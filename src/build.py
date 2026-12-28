"""Rebuild the standalone single-file game from the bundled code and assets. Python standard library only."""
import base64,json
from pathlib import Path
root=Path(__file__).resolve().parent
source=(root/'index.html').read_text(encoding='utf8')
for filename in ('style.css', 'math.js', 'shaders.js', 'nature.js', 'scene.js', 'renderer.js', 'drive.js', 'audio.js', 'ui.js', 'main.js'):
    mark='/*'+filename+'*/'
    assert source.count(mark)==1,mark
    source=source.replace(mark,(root/filename).read_text(encoding='utf8'))
assets={p.name:base64.b64encode(p.read_bytes()).decode('ascii') for p in sorted((root/'assets').iterdir()) if p.suffix in ('.gz','.webp','.mp3')}
if not all(n in assets for n in ('home.gz','bank.gz','full.gz','tune.mp3','ambience.mp3','roll.mp3','brook.mp3')):
    raise FileNotFoundError('Missing game assets')
source=source.replace('/*assets*/',json.dumps(assets,separators=(',',':')))
output=root/'林间来信.html'
output.write_bytes(source.replace('\n','\r\n').encode('utf8'))
print(output.name,output.stat().st_size,'bytes')
