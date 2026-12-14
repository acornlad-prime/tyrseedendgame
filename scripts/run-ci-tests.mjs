// Runs every tests/*.test.js file except those listed in tests/QUARANTINE.txt.
// Quarantined tests already failed on the imported v0.77.0 source; each needs a
// decision (repair, rewrite or delete). The list should only ever shrink.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const quarantine = new Set(
  existsSync('tests/QUARANTINE.txt')
    ? readFileSync('tests/QUARANTINE.txt', 'utf8').split(/\r?\n/).map(l => l.replace(/#.*/, '').trim()).filter(Boolean)
    : [],
);
const all = readdirSync('tests').filter(f => f.endsWith('.test.js')).sort();
const stale = [...quarantine].filter(f => !all.includes(f));
if (stale.length) {
  console.error(`QUARANTINE.txt lists files that no longer exist; remove them:\n  ${stale.join('\n  ')}`);
  process.exit(1);
}
const run = all.filter(f => !quarantine.has(f)).map(f => `tests/${f}`);
console.log(`Running ${run.length} test files (${quarantine.size} quarantined).`);
const result = spawnSync(process.execPath, ['--test', '--test-concurrency=4', ...run], { stdio: 'inherit' });
process.exit(result.status ?? 1);
