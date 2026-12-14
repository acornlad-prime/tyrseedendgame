"""Build the runtime metadata from reviewed artwork; no image generation."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
d=json.loads((root/'content/art/manifest-v056.json').read_text());rows=[]
for a in d['assets']:
 b={k:a[k] for k in ['id','category','subject','title','alt','placement','requires','excludes','status','nativeBinding','width','height']}
 rows.append(json.dumps(b)[:-1]+', "src": '+(f"new URL('./art/v056/{a['id']}.webp', import.meta.url).href" if a['status']=='ready' else 'null')+'}')
(root/'src/game-art-manifest.js').write_text('// Generated from content/art/manifest-v056.json; only reviewed assets render.\nexport const GAME_ART_MANIFEST = [\n'+',\n'.join(rows)+'\n];\n')
