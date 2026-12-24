// Build, serve dist/, and rebuild when a source file changes. Reload the page to see it.
// (The sources import CSS, which only the bundler understands, so src/ cannot be served raw.)
import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { buildGame } from './build.mjs';
let building = false, again = false, timer = null;
async function rebuild() {
  if (building) { again = true; return; }
  building = true;
  try { await buildGame(); } catch (error) { console.error(`Build failed, still serving the last good one: ${error.message}`); }
  building = false;
  if (again) { again = false; await rebuild(); }
}
await buildGame();
for (const target of ['src', 'index.html']) watch(target, { recursive: target === 'src' }, () => { clearTimeout(timer); timer = setTimeout(rebuild, 200); });
const server = spawn(process.execPath, ['scripts/serve.mjs', '--dist'], { stdio: 'inherit' });
server.on('exit', code => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { server.kill(); process.exit(0); });
