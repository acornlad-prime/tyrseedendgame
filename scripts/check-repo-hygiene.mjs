// Fails when the repository starts accumulating generated evidence again.
// Run locally with `npm run check:repo`; CI runs it on every push and pull request.
import { execFileSync } from 'node:child_process';
import { statSync, readFileSync, existsSync } from 'node:fs';

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_TRACKED_BYTES = 120 * 1024 * 1024;
const FORBIDDEN = [/^artifacts\//, /^docs\/qa\//, /^docs\/evidence\//, /^docs\/verification\//, /\.cpuprofile$/, /\.exit-code$/, /\.tap$/, /^dist\//];

// Evidence files that current tests still read, kept at their historical paths.
// This list should only shrink (move them into tests/fixtures or retire the test).
const ALLOWED = new Set(existsSync('.repo-hygiene-allow')
  ? readFileSync('.repo-hygiene-allow', 'utf8').split(/\r?\n/).map(l => l.replace(/#.*/, '').trim()).filter(Boolean)
  : []);
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(Boolean);
const problems = [];
let total = 0;
for (const file of files) {
  let size = 0;
  try { size = statSync(file).size; } catch { continue; }
  total += size;
  if (size > MAX_FILE_BYTES) problems.push(`${file} is ${(size / 1048576).toFixed(1)} MB (limit ${MAX_FILE_BYTES / 1048576} MB)`);
  if (!ALLOWED.has(file) && FORBIDDEN.some(re => re.test(file))) problems.push(`${file} is generated evidence or build output; keep it as a CI artifact instead`);
}
if (total > MAX_TRACKED_BYTES) problems.push(`tracked files total ${(total / 1048576).toFixed(0)} MB (limit ${MAX_TRACKED_BYTES / 1048576} MB)`);

if (problems.length) {
  console.error('Repository hygiene check failed:\n' + problems.map(p => '  - ' + p).join('\n'));
  process.exit(1);
}
console.log(`Repository hygiene OK: ${files.length} files, ${(total / 1048576).toFixed(1)} MB tracked.`);
