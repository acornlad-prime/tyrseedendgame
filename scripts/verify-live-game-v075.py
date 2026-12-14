#!/usr/bin/env python3
"""Verify deployed v0.75 entrypoints, shared chunks and every new/changed runtime owner after Pages deployment."""
import argparse, concurrent.futures, hashlib, json, pathlib, time, urllib.request
p = argparse.ArgumentParser()
p.add_argument('--main', required=True)
p.add_argument('--deployment', required=True)
p.add_argument('--output', required=True)
a = p.parse_args()
root = pathlib.Path(__file__).resolve().parents[1]
dist = root / 'dist'
manifest = json.loads((dist / 'build-manifest.json').read_text())
assert manifest['release'] == '0.75.0'
base = 'https://acornlad-prime.github.io/tyrseedendgame/'
accepted = json.loads((root / 'docs/qa/horror-release-v075/browser/result.json').read_text())
assert accepted['passed'] and accepted['identity']['sourceSha256'] == manifest['sourceSha256']
assert accepted['identity']['assetSha256'] == manifest['assetSha256']
changed = [{'path': 'src/' + name} for name in (
    'causal-body-narrative.js', 'world-news-arcs.js', 'world-news.js',
    'creature-horror.js', 'creature-horror-content.js', 'horror-news-arcs-content.js',
    'world-news-horror-catalog.js', 'world-news-horror-index.js',
    'earth-observers.js', 'earth-observers-ui.js', 'world-news-ui.js')]

asset_names = set(manifest['entrypoints']) | {f['path'] for f in manifest['outputs'] if f['path'].startswith('chunk-')} | {f['path'].removeprefix('src/') for f in changed}
paths = ['index.html', 'build-manifest.json'] + [manifest['assetPath'] + '/' + name for name in sorted(asset_names)]
assert len(paths) == len(set(paths))
out = root / a.output
assert not out.exists(), 'Never overwrite prior live evidence'
def check(path):
    expected = (dist / path).read_bytes()
    request = urllib.request.Request(base + path + '?verify=' + a.main, headers={'Accept-Encoding': 'identity', 'Cache-Control': 'no-cache', 'User-Agent': 'Long-Hunger-authorized-release-verification'})
    with urllib.request.urlopen(request, timeout=45) as response:
        assert response.status == 200
        actual = response.read()
    digest = hashlib.sha256(actual).hexdigest()
    assert digest == hashlib.sha256(expected).hexdigest(), path + ' differs from accepted local bytes'
    if path == 'index.html':
        assert b'name="game-release" content="0.75.0"' in actual
    return {'path': path, 'sha256': digest, 'bytes': len(actual)}
report = {'kind': 'live-horror-build-files-v075', 'release': manifest['release'], 'url': base, 'mainCommit': a.main, 'deploymentRun': a.deployment, 'sourceSha256': manifest['sourceSha256'], 'assetSha256': manifest['assetSha256'], 'passed': False, 'checks': [], 'failures': []}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    futures = {pool.submit(check, path): path for path in paths}
    for future in concurrent.futures.as_completed(futures):
        try:
            report['checks'].append(future.result())
        except Exception as error:
            report['failures'].append({'path': futures[future], 'reason': str(error)})
report['checks'].sort(key=lambda row: row['path'])
report['verifiedAtUnix'] = time.time()
report['passed'] = len(report['checks']) == len(paths) and not report['failures']
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
raise SystemExit(0 if report['passed'] else 1)
