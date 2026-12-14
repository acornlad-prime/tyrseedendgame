/** One release selector shared by the preserved Pages entrypoint and v0.45.
 * Presence selects the new contract; malformed/missing evidence NEVER falls
 * back to an older release. This module cannot launch a browser or a build.
 */
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {resolve} from 'node:path';

export const PLANETARY_MIND_SELECTION = 'tests/fixtures/planetary-mind-v045/desktop-inputs-v1.json';
export const PLANETARY_LEGACY_SENTINEL = 'tests/fixtures/planetary-invasion-v044/desktop-earned-v1.json.gz.b64';
export const PLANETARY_RELEASE_ENTRYPOINT = 'scripts/verify-planetary-invasion-browser.mjs';
export const PLANETARY_RELEASE_ROUTING = 'scripts/planetary-browser-routing.mjs';
export const PLANETARY_RELEASE_WORKFLOW = '.github/workflows/pages.yml';

// inspect is an isolated metadata-test seam. Release callers use the real stat.
export async function selectPlanetaryBrowserRelease({root = process.cwd(), inspect = stat} = {}) {
  let selected;
  try {selected = await inspect(resolve(root, PLANETARY_MIND_SELECTION));}
  catch (error) {if (error.code === 'ENOENT') return {kind: 'planetary-invasion-v044'}; throw error;}
  assert(selected.isFile(), 'The v0.45 selection path must be an actual file, not a directory or fallback marker');
  // pages.yml deliberately stays byte-identical: its existing immutable v0.44
  // sentinel routes main to this verifier and excludes all browser-run steps.
  const sentinel = await inspect(resolve(root, PLANETARY_LEGACY_SENTINEL));
  assert(sentinel.isFile(), 'Preserve the immutable v0.44 fixture used by the unchanged Pages no-rerun conditions');
  return {kind: 'planetary-mind-v045', selectionPath: PLANETARY_MIND_SELECTION};
}

export async function verifySelectedPlanetaryBrowser({root = process.cwd(), inspect = stat, verifyLegacy, verifyMind} = {}) {
  const selection = await selectPlanetaryBrowserRelease({root, inspect});
  if (selection.kind === 'planetary-invasion-v044') {
    assert.equal(typeof verifyLegacy, 'function', 'Pass the unchanged legacy verifier, avoiding a circular import of its CLI');
    return {...await verifyLegacy({root}), selectedRelease: selection.kind};
  }
  const verify = verifyMind || (await import('./verify-planetary-mind-browser.mjs')).verifyPlanetaryMindBrowser;
  return {...await verify({root}), selectedRelease: selection.kind};
}
