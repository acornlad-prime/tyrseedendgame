import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { FreshPathDriver } from './helpers/fresh-path-driver.mjs';
import { acquireFreshPathLock } from './helpers/fresh-path-lock.mjs';
import { FRESH_PATH_MATRIX } from './helpers/fresh-path-matrix.mjs';
const arg = name => { const index = process.argv.indexOf(name); return index < 0 ? undefined : process.argv[index + 1]; };
if (process.argv.includes('--list')) { console.log(JSON.stringify(FRESH_PATH_MATRIX, null, 2)); }
else {
  const rowId = arg('--row'), output = arg('--output'), adapterFile = arg('--adapter');
  if (!rowId || !output || !adapterFile) throw new Error('Usage: node scripts/run-fresh-path.mjs --row PAIR --output EMPTY_ROW_DIR --adapter MODULE [--resume] [--wall-seconds 60] [--step-seconds 1]');
  const module = await import(pathToFileURL(resolve(adapterFile)).href); const adapter = module.default || module.advanceFreshPath;
  if (typeof adapter !== 'function') throw new Error('Adapter must export default or advanceFreshPath(driver).');
  const release=acquireFreshPathLock(output);
  const onExit=()=>release();process.once('exit',onExit);
  try {
    const driver = new FreshPathDriver({ rowId, output, resume: process.argv.includes('--resume') });
    driver.log('driver-context', { adapter: resolve(adapterFile), adapterSha256: createHash('sha256').update(readFileSync(resolve(adapterFile))).digest('hex'), sourceStatus: execFileSync('git',['status','--porcelain','--','src','scripts'],{encoding:'utf8'}).trim(), stepSeconds: Number(arg('--step-seconds') || 1) });
    driver.save();
    console.log(JSON.stringify(await driver.runSlice(adapter, { wallSeconds: Number(arg('--wall-seconds') || 60), stepSeconds: Number(arg('--step-seconds') || 1) }), null, 2));
  } finally {release();process.removeListener('exit',onExit);}
}
