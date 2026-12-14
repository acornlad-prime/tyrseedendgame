"""Bounded offline wrapper/native tests. No browser, campaign ticks, or GitHub calls."""
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'scripts/validate-and-backup-browser-checkpoint.py'
spec = importlib.util.spec_from_file_location('combined_checkpoint', SCRIPT)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class CombinedCheckpointTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # An authored fresh constructor snapshot, not a campaign or earned fixture.
        cls.original = subprocess.run(['node', '--input-type=module', '-e',
            "import {createGame} from './src/engine.js'; process.stdout.write(JSON.stringify(createGame()));"],
            cwd=ROOT, capture_output=True, check=True, timeout=15).stdout + b'\r\n'

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='combined-checkpoint-test-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.export = self.root / 'download.json'
        self.export.write_bytes(self.original)
        self.remote = self.root / 'remote.git'
        self.seed = self.root / 'seed'
        self.git('init', '--bare', str(self.remote))
        self.git('init', str(self.seed))
        self.git('-C', str(self.seed), 'checkout', '-b', m.backup_gate.BRANCH)
        (self.seed / 'prior.txt').write_text('retain prior evidence\n')
        self.git('-C', str(self.seed), 'add', '.')
        self.git('-C', str(self.seed), '-c', 'user.name=Test', '-c', 'user.email=t@example.com',
                 'commit', '-m', 'offline seed')
        self.git('-C', str(self.seed), 'push', str(self.remote), m.backup_gate.BRANCH)
        self.args = SimpleNamespace(export=str(self.export), source='offline authored test',
            spool=str(self.root), expected_sha256=None, gh_config_dir=None,
            remote=str(self.remote), local_test_remote=True, native_timeout=15, forensic_backup=False)

    def git(self, *args):
        return subprocess.run(['git', *args], capture_output=True, check=True, timeout=15).stdout

    def run_wrapper(self):
        with patch.object(m.backup_gate, 'backup', wraps=m.backup_gate.backup) as gate:
            result = m.validate_and_backup(self.args)
        self.assertEqual(self.export.read_bytes(), self.original)
        self.assertEqual((Path(result['spool']) / 'export.json').read_bytes(), self.original)
        self.assertEqual(json.loads((Path(result['spool']) / 'receipt.json').read_text()), result)
        self.assertLessEqual(gate.call_count, 1)
        return result, gate

    def replace_input(self, data):
        self.original = data
        self.export.write_bytes(data)

    def test_exact_native_roundtrip_and_remote_bytes_share_one_snapshot(self):
        result, gate = self.run_wrapper()
        self.assertTrue(m.successful(result), result)
        self.assertEqual(gate.call_count, 1)
        self.assertEqual(gate.call_args.args[0].export, str(Path(result['spool']) / 'export.json'))
        self.assertEqual(gate.call_args.args[0].expected_sha256, m.digest(self.original))
        self.assertFalse(result['earnedValidated'])
        self.assertFalse(result['simulationAdvanced'])
        self.assertFalse(result['backup']['restoreValidated'])
        self.assertEqual(result['native']['elapsed'], 0)
        self.assertEqual(len(result['native']['runtime']['sha256']), 64)
        self.assertGreater(result['native']['runtime']['files'], 1)
        self.assertEqual(result['native']['sourceCommit'], self.git('-C', str(ROOT), 'rev-parse', 'HEAD').decode().strip())
        for owner in ('native', 'backup'):
            self.assertEqual(result[owner]['sha256'], result['sha256'])
            self.assertEqual(result[owner]['bytes'], len(self.original))
        backup = result['backup']
        self.assertEqual(self.git('--git-dir', str(self.remote), 'show',
            f"{backup['remoteCommit']}:{backup['path']}"), self.original)
        self.assertFalse((Path(backup['spool']) / 'writer.git').exists())
        self.assertFalse((Path(backup['spool']) / 'remote-verifier.git').exists())

    def test_restore_repair_is_rejected_without_backup(self):
        state = json.loads(self.original)
        state['unrecognizedExtraField'] = 'native restore would discard this'
        self.replace_input(json.dumps(state).encode())
        result, gate = self.run_wrapper()
        self.assertEqual(result['native']['failedStage'], 'exact-native-identity')
        self.assertEqual(result['status'], 'native-validation-failed')
        self.assertEqual(gate.call_count, 0)
        self.assertEqual(result['backup']['status'], 'not_attempted')

    def test_json_roundtrip_change_is_rejected(self):
        # Native numeric restoration preserves -0; JSON.stringify does not.
        state = json.loads(self.original)
        state['elapsed'] = -0.0
        self.replace_input(json.dumps(state).encode())
        result, gate = self.run_wrapper()
        self.assertTrue(result['native']['exactRestore'], result)
        self.assertEqual(result['native']['failedStage'], 'json-roundtrip-identity')
        self.assertFalse(result['native']['jsonRoundtrip'])
        self.assertEqual(gate.call_count, 0)

    def test_old_schema_is_not_migrated(self):
        state = json.loads(self.original)
        state['version'] -= 1
        self.replace_input(json.dumps(state).encode())
        result, gate = self.run_wrapper()
        self.assertEqual(result['native']['failedStage'], 'current-save-version')
        self.assertEqual(gate.call_count, 0)

    def test_forensic_backup_requires_explicit_flag_and_never_grants_restore(self):
        self.replace_input(b'{"version":35,"elapsed":12,"invalidNativeSave":true}\r\n')
        self.args.forensic_backup = True
        result, gate = self.run_wrapper()
        self.assertEqual(gate.call_count, 1)
        self.assertEqual(result['status'], 'forensic-backup-verified')
        self.assertEqual(result['backup']['status'], 'verified')
        self.assertTrue(result['forensicFallbackUsed'])
        self.assertFalse(result['restoreValidated'])
        self.assertFalse(m.successful(result))

    def test_malformed_forensic_input_is_preserved_but_original_gate_rejects(self):
        self.replace_input(b'{truncated\xff')
        self.args.forensic_backup = True
        result, gate = self.run_wrapper()
        self.assertEqual(gate.call_count, 1)
        self.assertEqual(result['status'], 'backup-unverified')
        self.assertEqual(result['native']['failedStage'], 'parse-json')
        self.assertEqual(result['backup']['status'], 'unverified')

    def test_wrong_expected_hash_stops_even_forensic_backup(self):
        self.args.expected_sha256 = '0' * 64
        self.args.forensic_backup = True
        result, gate = self.run_wrapper()
        self.assertEqual(result['failedStage'], 'expected-snapshot')
        self.assertEqual(gate.call_count, 0)

    def test_native_timeout_stops_without_backup(self):
        with patch.object(m.subprocess, 'run', side_effect=subprocess.TimeoutExpired('node', 15)):
            result, gate = self.run_wrapper()
        self.assertEqual(result['native']['status'], 'error')
        self.assertEqual(gate.call_count, 0)

    def test_missing_native_runtime_stops_without_backup(self):
        with patch.object(m.subprocess, 'run', side_effect=FileNotFoundError('node')):
            result, gate = self.run_wrapper()
        self.assertEqual(result['native']['status'], 'error')
        self.assertEqual(gate.call_count, 0)

    def test_malformed_native_receipt_stops_without_backup(self):
        for returncode, output in [(0, b'not json'), (0, b'{"status":"failed"}'),
                                   (0, b'{"status":"passed"}'), (1, b'{"status":"passed"}')]:
            with self.subTest(output=output, returncode=returncode):
                with patch.object(m.subprocess, 'run', return_value=subprocess.CompletedProcess('node', returncode, output, b'')):
                    result, gate = self.run_wrapper()
                self.assertEqual(result['native']['status'], 'error')
                self.assertEqual(gate.call_count, 0)

    def test_wrong_native_snapshot_stops_without_backup(self):
        with patch.object(m, 'validate_native', return_value={'status': 'passed', 'sha256': '0' * 64, 'bytes': 1}):
            result, gate = self.run_wrapper()
        self.assertFalse(result['restoreValidated'])
        self.assertEqual(gate.call_count, 0)

    def test_original_download_change_cannot_change_the_backed_up_snapshot(self):
        validate = m.validate_native
        def replace_download(path, seconds):
            self.export.write_bytes(b'different later download')
            return validate(path, seconds)
        with patch.object(m, 'validate_native', side_effect=replace_download):
            result = m.validate_and_backup(self.args)
        self.assertTrue(m.successful(result), result)
        backup = result['backup']
        self.assertEqual(self.git('--git-dir', str(self.remote), 'show',
            f"{backup['remoteCommit']}:{backup['path']}"), self.original)
        self.assertEqual((Path(result['spool']) / 'export.json').read_bytes(), self.original)

    def test_preserved_snapshot_change_stops_before_backup(self):
        validate = m.validate_native
        def change_preserved(path, seconds):
            result = validate(path, seconds)
            path.write_bytes(b'substituted snapshot')
            return result
        with patch.object(m, 'validate_native', side_effect=change_preserved):
            with patch.object(m.backup_gate, 'backup') as gate:
                result = m.validate_and_backup(self.args)
        gate.assert_not_called()
        self.assertEqual(result['failedStage'], 'preserved-input-check')
        self.assertEqual(self.export.read_bytes(), self.original)

    def test_wrong_remote_receipt_identity_never_reports_combined_success(self):
        backup = m.backup_gate.backup
        def wrong_identity(args):
            result = backup(args)
            result['sha256'] = '0' * 64
            return result
        with patch.object(m.backup_gate, 'backup', side_effect=wrong_identity) as gate:
            result = m.validate_and_backup(self.args)
        self.assertEqual(gate.call_count, 1)
        self.assertFalse(m.successful(result))
        self.assertEqual(result['failedStage'], 'backup-gate')

    def test_utf8_bom_is_not_silently_stripped_for_native_identity(self):
        self.replace_input(b'\xef\xbb\xbf' + self.original)
        result, gate = self.run_wrapper()
        self.assertEqual(result['native']['failedStage'], 'parse-json')
        self.assertEqual(gate.call_count, 0)

    def test_verified_backup_cleanup_failure_is_independent(self):
        with patch.object(m.backup_gate, 'cleanup_verified_caches', side_effect=OSError('busy cache')):
            result, gate = self.run_wrapper()
        self.assertEqual(gate.call_count, 1)
        self.assertEqual(result['status'], 'cache-cleanup-incomplete')
        self.assertTrue(result['restoreValidated'])
        self.assertEqual(result['backup']['status'], 'verified')
        self.assertEqual(result['cacheCleanup'], 'incomplete')
        self.assertFalse(m.successful(result))
        self.assertTrue((Path(result['backup']['spool']) / 'writer.git').exists())

    def test_push_rejection_retains_evidence_and_no_retry(self):
        hook = self.remote / 'hooks/pre-receive'
        hook.write_text('#!/bin/sh\nexit 1\n')
        hook.chmod(0o755)
        result, gate = self.run_wrapper()
        self.assertEqual(gate.call_count, 1)
        self.assertTrue(result['restoreValidated'])
        self.assertEqual(result['status'], 'backup-unverified')
        self.assertIn('push failed', result['backup']['error'])
        self.assertTrue((Path(result['backup']['spool']) / 'writer.git').exists())

    def test_uncertain_push_or_readback_is_never_retried(self):
        original = subprocess.run
        for boundary in ('push', 'fetch'):
            with self.subTest(boundary=boundary):
                calls = []
                def unavailable(cmd, **kwargs):
                    if 'push' in cmd:
                        calls.append(cmd)
                        if boundary == 'push':
                            raise subprocess.TimeoutExpired(cmd, 180)
                    if boundary == 'fetch' and 'fetch' in cmd and any('remote-verifier.git' in str(x) for x in cmd):
                        return subprocess.CompletedProcess(cmd, 1, b'', b'unavailable')
                    return original(cmd, **kwargs)
                with patch.object(m.backup_gate.subprocess, 'run', side_effect=unavailable):
                    result, gate = self.run_wrapper()
                self.assertEqual(gate.call_count, 1)
                self.assertEqual(len(calls), 1)
                self.assertTrue(result['restoreValidated'])
                self.assertEqual(result['status'], 'backup-unverified')
                self.assertTrue((Path(result['backup']['spool']) / 'writer.git').exists())

    def test_interruption_keeps_durable_uncertain_receipt_without_retry(self):
        with patch.object(m.backup_gate, 'backup', side_effect=KeyboardInterrupt):
            with self.assertRaises(KeyboardInterrupt):
                m.validate_and_backup(self.args)
        spool = next(self.root.glob('validated-checkpoint-*'))
        receipt = json.loads((spool / 'receipt.json').read_text())
        self.assertTrue(receipt['restoreValidated'])
        self.assertEqual(receipt['backup']['status'], 'in_progress')
        self.assertEqual(receipt['backup']['outcome'], 'uncertain-if-interrupted')
        self.assertEqual((spool / 'export.json').read_bytes(), self.original)

    def test_receipt_disk_failure_prevents_backup_and_retains_bytes(self):
        with patch.object(m.backup_gate, 'durable_json', side_effect=OSError('disk full')):
            with patch.object(m.backup_gate, 'backup') as gate:
                with self.assertRaises(m.ReceiptPersistenceError) as caught:
                    m.validate_and_backup(self.args)
        gate.assert_not_called()
        result = caught.exception.result
        self.assertEqual(result['receiptPersistence'], 'failed')
        self.assertEqual((Path(result['spool']) / 'export.json').read_bytes(), self.original)

    def test_backup_receipt_write_failure_preserves_unknown_outcome(self):
        original = m.backup_gate.durable_json
        def unavailable(path, value):
            if path.parent.name.startswith('checkpoint-'):
                raise OSError('backup receipt unavailable')
            return original(path, value)
        with patch.object(m.backup_gate, 'durable_json', side_effect=unavailable):
            result, gate = self.run_wrapper()
        self.assertEqual(gate.call_count, 1)
        self.assertEqual(result['status'], 'incomplete')
        self.assertEqual(result['backup']['status'], 'in_progress')
        backup_spool = next(Path(result['spool']).glob('checkpoint-*'))
        self.assertTrue((backup_spool / 'writer.git').exists())
        self.assertTrue((backup_spool / 'remote-verifier.git').exists())

    def test_unauthorized_remote_rejection_stays_in_existing_gate(self):
        self.args.local_test_remote = False
        result, gate = self.run_wrapper()
        self.assertEqual(gate.call_count, 1)
        self.assertEqual(result['backup']['status'], 'unverified')
        self.assertIn('Only the authorized GitHub repository', result['backup']['error'])

    def test_cli_success_and_forensic_failure_exit_codes(self):
        command = [sys.executable, str(SCRIPT), str(self.export), '--source', 'offline CLI',
                   '--spool', str(self.root), '--local-test-remote', '--remote', str(self.remote)]
        normal = subprocess.run(command, capture_output=True, timeout=30)
        self.assertEqual(normal.returncode, 0, normal.stdout)
        self.assertTrue(m.successful(json.loads(normal.stdout)))
        self.replace_input(b'{"version":35,"elapsed":1}')
        forensic = subprocess.run(command + ['--forensic-backup'], capture_output=True, timeout=30)
        self.assertEqual(forensic.returncode, 1, forensic.stdout)
        self.assertEqual(json.loads(forensic.stdout)['status'], 'forensic-backup-verified')


if __name__ == '__main__':
    unittest.main(verbosity=2)
