#!/usr/bin/env python3
"""Read-only deployed-byte verification after v0.77 acceptance and Pages deployment.

This never builds, launches a browser, modifies accepted evidence or overwrites a
receipt. Importing the module is safe and does not contact the live service.
"""
import argparse
import concurrent.futures
import hashlib
import json
import pathlib
import re
import subprocess
import time
import urllib.request

BASE = 'https://acornlad-prime.github.io/tyrseedendgame/'
RUNTIME_MODULES = (
    'world-news-ui.js', 'world-news-arcs.js', 'world-news.js', 'creature-horror.js',
    'creature-horror-v077-content.js', 'horror-news-arcs-v077-content.js',
    'world-news-horror-v077-catalog.js', 'world-news-horror-v077-index.js',
    'world-background-v077-content.js', 'world-geopolitics-v077-content.js',
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def relative_path(value):
    p = pathlib.PurePosixPath(value)
    if not value or p.is_absolute() or '\\' in value or '..' in p.parts or str(p) != value or value == '.':
        raise ValueError('Require a normalized relative path: ' + value)
    return value


def live_paths(manifest):
    if manifest['release'] != '0.77.0':
        raise ValueError('Require the v0.77.0 build')
    asset = relative_path(manifest['assetPath'])
    if asset != 'assets/' + manifest['assetSha256'][:16]:
        raise ValueError('Asset path must match accepted hash')
    outputs = [relative_path(f['path']) for f in manifest['outputs']]
    if len(outputs) != len(set(outputs)):
        raise ValueError('Duplicate manifest outputs')
    names = set(manifest['entrypoints']) | {p for p in outputs if pathlib.PurePosixPath(p).name.startswith('chunk-')} | set(RUNTIME_MODULES)
    for name in names:
        relative_path(name)
        if name not in outputs:
            raise ValueError('Required live file missing from manifest: ' + name)
    return ['index.html', 'build-manifest.json'] + [asset + '/' + name for name in sorted(names)]


def check(dist, path, commit):
    expected = (dist / path).read_bytes()
    request = urllib.request.Request(BASE + path + '?verify=' + commit, headers={
        'Accept-Encoding': 'identity', 'Cache-Control': 'no-cache',
        'User-Agent': 'Long-Hunger-authorized-release-verification',
    })
    with urllib.request.urlopen(request, timeout=45) as response:
        if response.status != 200:
            raise ValueError('HTTP status ' + str(response.status))
        actual = response.read()
    if actual != expected:
        raise ValueError('Live bytes differ: expected sha256=' + sha(expected) +
                         ' bytes=' + str(len(expected)) + '; actual sha256=' +
                         sha(actual) + ' bytes=' + str(len(actual)))
    if path == 'index.html' and b'name="game-release" content="0.77.0"' not in actual:
        raise ValueError('Missing live v0.77.0 release marker')
    return {'path': path, 'sha256': sha(actual), 'bytes': len(actual)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--main', required=True, help='Verified published main commit, full 40-character SHA')
    parser.add_argument('--deployment', required=True, help='Verified successful Pages run ID')
    parser.add_argument('--output', required=True, help='New repository-relative immutable receipt path')
    args = parser.parse_args()
    if not re.fullmatch(r'[a-f0-9]{40}', args.main):
        parser.error('--main requires the verified full commit SHA')
    if not re.fullmatch(r'[1-9][0-9]*', args.deployment):
        parser.error('--deployment requires a real positive run ID')
    root = pathlib.Path(__file__).resolve().parents[1]
    out = root / relative_path(args.output)
    if out.exists():
        raise FileExistsError('Never overwrite prior live evidence: ' + str(out))
    if not out.resolve().is_relative_to(root.resolve()):
        raise ValueError('Receipt path escapes repository')
    report = {'kind': 'live-horror-build-files-v077', 'release': '0.77.0', 'url': BASE,
              'mainCommit': args.main, 'deploymentRun': args.deployment,
              'passed': False, 'checks': [], 'failures': [], 'plannedPaths': []}
    try:
        # Full read-only gate validates current source/content/build/input/recipe
        # identity and every accepted artifact before any request to live Pages.
        gate = subprocess.run(['node', 'scripts/verify-horror-release-v077.mjs'], cwd=root,
                              capture_output=True, text=True, timeout=90)
        report['acceptanceVerification'] = {'exitCode': gate.returncode, 'stdout': gate.stdout, 'stderr': gate.stderr}
        if gate.returncode != 0:
            raise ValueError('Accepted v0.77 identity verification failed; no live requests made')
        accepted_raw = (root / 'docs/qa/horror-release-v077/browser/result.json').read_bytes()
        accepted = json.loads(accepted_raw)
        manifest_raw = (root / 'dist/build-manifest.json').read_bytes()
        manifest = json.loads(manifest_raw)
        identity = accepted['identity']
        if accepted['kind'] != 'horror-render-acceptance-v077' or accepted['passed'] is not True or identity['release'] != '0.77.0':
            raise ValueError('Require accepted v0.77 browser identity')
        for key in ('sourceSha256', 'assetSha256'):
            if identity[key] != manifest[key]:
                raise ValueError('Accepted build mismatch: ' + key)
        if identity['manifestSha256'] != sha(manifest_raw):
            raise ValueError('Accepted manifest bytes differ')
        paths = live_paths(manifest)
        report.update(sourceSha256=identity['sourceSha256'], assetSha256=identity['assetSha256'],
                      manifestSha256=sha(manifest_raw), acceptedReportSha256=sha(accepted_raw),
                      plannedPaths=paths)
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
            futures = {pool.submit(check, root / 'dist', path, args.main): path for path in paths}
            for future in concurrent.futures.as_completed(futures):
                try:
                    report['checks'].append(future.result())
                except Exception as error:
                    report['failures'].append({'path': futures[future], 'type': type(error).__name__, 'reason': str(error)})
        report['passed'] = len(report['checks']) == len(paths) and not report['failures']
    except Exception as error:
        report['failures'].append({'stage': 'acceptance-or-plan', 'type': type(error).__name__, 'reason': str(error)})
    report['checks'].sort(key=lambda row: row['path'])
    report['failures'].sort(key=lambda row: row.get('path', row.get('stage', '')))
    report['verifiedAtUnix'] = time.time()
    out.parent.mkdir(parents=True, exist_ok=True)
    # Exclusive creation keeps failed and successful attempts immutable.
    with out.open('x') as receipt:
        receipt.write(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))
    return 0 if report['passed'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
