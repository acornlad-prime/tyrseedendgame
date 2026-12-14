#!/usr/bin/env python3
"""Preserve an exported save, push fast-forward, and independently verify remote bytes."""
import argparse
import hashlib
import json
import os
import shutil
from pathlib import Path
import subprocess
import sys
import tempfile
from datetime import datetime, timezone

REMOTE = 'https://github.com/acornlad-prime/tyrseedendgame.git'
BRANCH = 'development/connected-pacing-v043'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def durable_json(path, value):
    """Publish a complete, flushed receipt before removing reproducible caches."""
    temporary = path.with_suffix('.pending')
    with temporary.open('w') as stream:
        stream.write(json.dumps(value, indent=2) + '\n')
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)
    directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(directory)
    finally:
        os.close(directory)


def cleanup_verified_caches(spool):
    """Only this completed run's reproducible Git caches; never prune other runs."""
    receipt = json.loads((spool / 'receipt.json').read_text())
    if receipt.get('status') != 'verified' or not receipt.get('remoteCommit'):
        raise ValueError('Unverified or uncertain spool: retain all evidence')
    exported = (spool / 'export.json').read_bytes()
    manifest = json.loads((spool / 'manifest.json').read_text())
    if (digest(exported) != receipt.get('sha256') or len(exported) != receipt.get('bytes')
            or manifest.get('sha256') != receipt['sha256'] or manifest.get('bytes') != len(exported)):
        raise ValueError('Local recovery evidence does not match receipt: retain caches')
    caches = [spool / name for name in ('writer.git', 'remote-verifier.git')]
    # Validate both before touching either. Do not follow substituted symlinks.
    for cache in caches:
        if cache.is_symlink() or (cache.exists() and not cache.is_dir()):
            raise ValueError('Unexpected cache path: retain caches')
    for cache in caches:
        if cache.exists():
            shutil.rmtree(cache)


def backup(args):
    # Keep the spool on the workspace disk, not the small /tmp tmpfs.
    spool = Path(tempfile.mkdtemp(prefix='checkpoint-', dir=args.spool)).resolve()
    result = {'status': 'unverified', 'spool': str(spool), 'restoreValidated': False}
    env = os.environ.copy()
    # Do not let a caller's alternate index/worktree/object store corrupt isolation.
    for key in list(env):
        if key.startswith('GIT_'):
            del env[key]
    env['GIT_TERMINAL_PROMPT'] = '0'
    config = ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false']
    if args.gh_config_dir:
        env['GH_CONFIG_DIR'] = str(Path(args.gh_config_dir).resolve())
        config += ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential']

    def git(repo, *cmd, data=None, ok=(0,)):
        p = subprocess.run(['git', *config, '--git-dir', str(repo), *cmd], input=data,
                           stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env, timeout=180)
        if p.returncode not in ok:
            # Never print auth-bearing remote diagnostics or environment contents.
            raise RuntimeError(f'git {cmd[0]} failed (exit {p.returncode}); no verified receipt')
        return p.stdout

    try:
        if not args.local_test_remote and args.remote != REMOTE:
            raise ValueError('Only the authorized GitHub repository is allowed')
        if args.local_test_remote and not Path(args.remote).is_dir():
            raise ValueError('Test remote must be an existing local directory')
        data = Path(args.export).read_bytes()
        sha = digest(data)
        if args.expected_sha256 and args.expected_sha256.lower() != sha:
            raise ValueError('Export hash does not match expected snapshot')
        state = json.loads(data.decode('utf-8'), parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))
        if not isinstance(state, dict) or not isinstance(state.get('version'), int) or 'elapsed' not in state:
            raise ValueError('Not a recognizable Long Hunger save object')
        # Preserve original bytes before any network operation. Never overwrite a prior save.
        (spool / 'export.json').write_bytes(data)
        base = f'artifacts/browser-checkpoints/sha256/{sha}'
        path = f'{base}/save.json'
        manifest_path = f'{base}/manifest.json'
        result.update(sha256=sha, bytes=len(data), path=path, branch=BRANCH)
        writer = spool / 'writer.git'
        git(writer, 'init', '--bare')
        git(writer, 'remote', 'add', 'origin', args.remote)
        ref = f'refs/heads/{BRANCH}'
        git(writer, 'fetch', '--depth=1', '--filter=blob:none', 'origin', ref)
        head = git(writer, 'rev-parse', 'FETCH_HEAD').decode().strip()
        result['previousRemoteCommit'] = head
        git(writer, 'read-tree', head)
        existing = git(writer, 'ls-tree', head, '--', path)
        if existing:
            if git(writer, 'show', f'{head}:{path}') != data:
                raise ValueError('Immutable checkpoint path already contains different bytes')
            manifest = git(writer, 'show', f'{head}:{manifest_path}')
            meta = json.loads(manifest)
            if meta['sha256'] != sha or meta['bytes'] != len(data):
                raise ValueError('Existing checkpoint manifest is inconsistent')
            commit = head
        else:
            if git(writer, 'ls-tree', head, '--', manifest_path):
                raise ValueError('Checkpoint manifest exists without its save; refusing overwrite')
            meta = {'schema': 1, 'sha256': sha, 'bytes': len(data), 'saveVersion': state['version'],
                    'elapsed': state['elapsed'], 'source': args.source,
                    'capturedAt': datetime.now(timezone.utc).isoformat(),
                    'classification': 'browser-export; provenance supplied by operator',
                    'restoreValidated': False}
            manifest = (json.dumps(meta, indent=2) + '\n').encode()
            for dest, payload in [(path, data), (manifest_path, manifest)]:
                oid = git(writer, 'hash-object', '-w', '--stdin', data=payload).decode().strip()
                git(writer, 'update-index', '--add', '--cacheinfo', f'100644,{oid},{dest}')
            tree = git(writer, 'write-tree').decode().strip()
            commit = git(writer, '-c', 'user.name=Long Hunger checkpoint backup', '-c',
                         'user.email=checkpoint@users.noreply.github.com', 'commit-tree', tree, '-p', head,
                         data=f'Back up browser checkpoint {sha[:12]}\n'.encode()).decode().strip()
            result['attemptedCommit'] = commit
            # Plain fast-forward only. A concurrent push fails safely; no force or retry.
            git(writer, 'push', 'origin', f'{commit}:{ref}')
        # Independent object database: fetch from remote, not the writer or local export.
        verifier = spool / 'remote-verifier.git'
        git(verifier, 'init', '--bare')
        git(verifier, 'remote', 'add', 'origin', args.remote)
        git(verifier, 'fetch', '--depth=1', '--filter=blob:none', 'origin', ref)
        remote_head = git(verifier, 'rev-parse', 'FETCH_HEAD').decode().strip()
        remote_data = git(verifier, 'show', f'{remote_head}:{path}')
        remote_manifest = git(verifier, 'show', f'{remote_head}:{manifest_path}')
        if remote_data != data or digest(remote_data) != sha or remote_manifest != manifest:
            raise ValueError('Remote readback differs from the exported checkpoint')
        # Preserve the exact remote manifest as local recovery evidence too.
        with (spool / 'manifest.json').open('wb') as stream:
            stream.write(remote_manifest)
            stream.flush()
            os.fsync(stream.fileno())
        with (spool / 'export.json').open('rb') as stream:
            os.fsync(stream.fileno())
        result.update(status='verified', remoteCommit=remote_head,
                      url=f'https://github.com/acornlad-prime/tyrseedendgame/blob/{remote_head}/{path}'
                      if not args.local_test_remote else None)
    except Exception as exc:
        result['error'] = str(exc)
    durable_json(spool / 'receipt.json', result)
    if result['status'] == 'verified':
        try:
            cleanup_verified_caches(spool)
            result['cacheCleanup'] = 'complete'
        except Exception as exc:
            # Backup verification remains true, but incomplete cleanup is visible
            # and the CLI exits nonzero. Never clean a failed/uncertain backup.
            result['cacheCleanup'] = 'incomplete'
            result['cleanupError'] = str(exc)
        durable_json(spool / 'receipt.json', result)
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('export', help='Exact completed browser download, never a screenshot or pasted fragment')
    p.add_argument('--source', required=True, help='Browser page and export context; do not include secrets')
    p.add_argument('--spool', required=True, help='Existing persistent workspace directory for recovery evidence')
    p.add_argument('--expected-sha256', help='Optional independent expected export SHA-256')
    p.add_argument('--gh-config-dir', help='Existing authorized gh configuration directory; never copied')
    p.add_argument('--remote', default=REMOTE)
    p.add_argument('--local-test-remote', action='store_true', help='Integration tests only; local directory required')
    args = p.parse_args()
    try:
        result = backup(args)
    except Exception as exc:
        result = {'status': 'unverified', 'error': str(exc)}
    print(json.dumps(result, indent=2))
    return 0 if result['status'] == 'verified' and result.get('cacheCleanup') == 'complete' else 1


if __name__ == '__main__':
    sys.exit(main())
