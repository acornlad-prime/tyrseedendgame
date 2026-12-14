"""Focused, offline Git integration checks. No live browser or GitHub access."""
import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('backup', Path(__file__).parents[1] / 'scripts/backup-browser-checkpoint.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class BackupTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.remote = self.root / 'remote.git'
        self.seed = self.root / 'seed'
        self.run_git('init', '--bare', str(self.remote))
        self.run_git('init', str(self.seed))
        self.run_git('-C', str(self.seed), 'checkout', '-b', m.BRANCH)
        (self.seed / 'prior-checkpoint.json').write_text('preserve me\n')
        self.run_git('-C', str(self.seed), 'add', '.')
        self.run_git('-C', str(self.seed), '-c', 'user.name=Test', '-c', 'user.email=t@example.com', 'commit', '-m', 'seed')
        self.run_git('-C', str(self.seed), 'push', str(self.remote), m.BRANCH)
        self.export = self.root / 'save.json'
        self.export.write_bytes(b'{"version":35,"elapsed":12.25,"extra":"unaltered"}\r\n')
        self.args = SimpleNamespace(export=str(self.export), remote=str(self.remote), local_test_remote=True,
                                    gh_config_dir=None, spool=str(self.root), expected_sha256=None, source='offline test')

    def run_git(self, *args):
        return subprocess.run(['git', *args], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout

    def test_success_preserves_bytes_and_prior_files(self):
        result = m.backup(self.args)
        self.assertEqual(result['status'], 'verified', result)
        actual = self.run_git('--git-dir', str(self.remote), 'show', f"{result['remoteCommit']}:{result['path']}")
        self.assertEqual(actual, self.export.read_bytes())
        self.assertEqual(self.run_git('--git-dir', str(self.remote), 'show', f"{result['remoteCommit']}:prior-checkpoint.json"), b'preserve me\n')
        self.assertFalse(result['restoreValidated'])

    def test_idempotent_retry_creates_no_duplicate_commit(self):
        first = m.backup(self.args)
        second = m.backup(self.args)
        self.assertEqual(second['status'], 'verified', second)
        self.assertEqual(first['remoteCommit'], second['remoteCommit'])

    def test_two_checkpoints_both_survive(self):
        first = m.backup(self.args)
        self.export.write_text('{"version":35,"elapsed":15}')
        second = m.backup(self.args)
        self.assertEqual(second['status'], 'verified', second)
        self.assertTrue(self.run_git('--git-dir', str(self.remote), 'show', f"{second['remoteCommit']}:{first['path']}"))

    def test_bad_json_fails_without_push(self):
        self.export.write_text('{truncated')
        self.assertEqual(m.backup(self.args)['status'], 'unverified')

    def test_wrong_snapshot_hash_fails(self):
        self.args.expected_sha256 = '0' * 64
        self.assertEqual(m.backup(self.args)['status'], 'unverified')

    def test_wrong_save_shape_fails(self):
        self.export.write_text('{}')
        self.assertEqual(m.backup(self.args)['status'], 'unverified')

    def test_push_rejection_retains_original_and_spool(self):
        hook = self.remote / 'hooks/pre-receive'
        hook.write_text('#!/bin/sh\nexit 1\n')
        hook.chmod(0o755)
        result = m.backup(self.args)
        self.assertEqual(result['status'], 'unverified', result)
        self.assertIn('push failed', result['error'])
        self.assertEqual((Path(result['spool']) / 'export.json').read_bytes(), self.export.read_bytes())
        self.assertTrue((Path(result['spool']) / 'receipt.json').exists())

    def test_readback_failure_after_push_never_reports_success(self):
        original = subprocess.run
        def fail_verifier(cmd, **kwargs):
            if any('remote-verifier.git' in str(x) for x in cmd) and 'fetch' in cmd:
                return subprocess.CompletedProcess(cmd, 1, b'', b'simulated outage')
            return original(cmd, **kwargs)
        with patch.object(m.subprocess, 'run', side_effect=fail_verifier):
            result = m.backup(self.args)
        self.assertEqual(result['status'], 'unverified', result)
        # An uncertain/rejected verification must reconcile safely on a later explicit retry.
        self.assertEqual(m.backup(self.args)['status'], 'verified')

    def test_mismatched_remote_bytes_never_report_success(self):
        original = subprocess.run
        def corrupt_readback(cmd, **kwargs):
            if any('remote-verifier.git' in str(x) for x in cmd) and 'show' in cmd and cmd[-1].endswith('/save.json'):
                return subprocess.CompletedProcess(cmd, 0, b'wrong remote bytes', b'')
            return original(cmd, **kwargs)
        with patch.object(m.subprocess, 'run', side_effect=corrupt_readback):
            result = m.backup(self.args)
        self.assertEqual(result['status'], 'unverified', result)
        self.assertIn('readback differs', result['error'])

    def test_verified_run_removes_only_caches_and_keeps_evidence(self):
        result = m.backup(self.args)
        spool = Path(result['spool'])
        self.assertEqual(result['cacheCleanup'], 'complete')
        self.assertEqual((spool / 'export.json').read_bytes(), self.export.read_bytes())
        self.assertEqual(json.loads((spool / 'receipt.json').read_text()), result)
        self.assertEqual(json.loads((spool / 'manifest.json').read_text())['sha256'], result['sha256'])
        self.assertFalse((spool / 'writer.git').exists())
        self.assertFalse((spool / 'remote-verifier.git').exists())
        m.cleanup_verified_caches(spool)  # Cleanup itself is idempotent.

    def test_failed_verification_keeps_both_caches(self):
        original = subprocess.run
        def fail_verifier(cmd, **kwargs):
            if any('remote-verifier.git' in str(x) for x in cmd) and 'fetch' in cmd:
                return subprocess.CompletedProcess(cmd, 1, b'', b'outage')
            return original(cmd, **kwargs)
        with patch.object(m.subprocess, 'run', side_effect=fail_verifier):
            result = m.backup(self.args)
        spool = Path(result['spool'])
        self.assertTrue((spool / 'writer.git').is_dir())
        self.assertTrue((spool / 'remote-verifier.git').is_dir())
        with self.assertRaises(ValueError):
            m.cleanup_verified_caches(spool)
        self.assertTrue((spool / 'writer.git').is_dir())

    def test_receipt_persistence_failure_never_deletes_caches(self):
        with patch.object(m, 'durable_json', side_effect=OSError('disk full')):
            with self.assertRaises(OSError):
                m.backup(self.args)
        spool = next(self.root.glob('checkpoint-*'))
        self.assertTrue((spool / 'writer.git').is_dir())
        self.assertTrue((spool / 'remote-verifier.git').is_dir())
        self.assertEqual((spool / 'export.json').read_bytes(), self.export.read_bytes())

    def test_cleanup_failure_is_visible_and_preserves_receipt(self):
        with patch.object(m.shutil, 'rmtree', side_effect=OSError('busy cache')):
            result = m.backup(self.args)
        self.assertEqual(result['status'], 'verified')
        self.assertEqual(result['cacheCleanup'], 'incomplete')
        spool = Path(result['spool'])
        self.assertTrue((spool / 'writer.git').is_dir())
        self.assertEqual(json.loads((spool / 'receipt.json').read_text()), result)

    def test_symlink_cache_and_wrong_export_are_not_cleaned(self):
        result = m.backup(self.args)
        spool = Path(result['spool'])
        sentinel = self.root / 'unrelated'
        sentinel.mkdir()
        (sentinel / 'important').write_text('keep')
        (spool / 'writer.git').symlink_to(sentinel, target_is_directory=True)
        with self.assertRaises(ValueError):
            m.cleanup_verified_caches(spool)
        self.assertEqual((sentinel / 'important').read_text(), 'keep')
        (spool / 'export.json').write_text('wrong bytes')
        with self.assertRaises(ValueError):
            m.cleanup_verified_caches(spool)
        self.assertEqual((sentinel / 'important').read_text(), 'keep')

    def test_wrong_remote_rejected(self):
        self.args.local_test_remote = False
        self.assertEqual(m.backup(self.args)['status'], 'unverified')


if __name__ == '__main__':
    unittest.main(verbosity=2)
