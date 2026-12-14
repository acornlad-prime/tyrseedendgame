// Browser-free, explicit fixture maintenance. Never rebuild silently on cache miss.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {constructReleaseUiFixtures} from './helpers/release-ui-fixture-construction.mjs';
import {loadReleaseUiFixtures,revalidateReleaseUiFixtures,writeReleaseUiFixtures,compareReleaseUiConstruction,migrateReleaseUiFixtures,sourceFingerprint,ROOT} from './helpers/release-ui-fixture-store.mjs';
const command=process.argv[2],start=performance.now();
if(!['generate','check','revalidate','migrate','verify-construction'].includes(command))throw Error('Use generate, check, revalidate, migrate, or verify-construction');
const construction={directory:join(ROOT,'.qa/ui-fixture-construction',sourceFingerprint()),resume:process.argv.includes('--resume')};
const release=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
if(command==='generate')writeReleaseUiFixtures(await constructReleaseUiFixtures(release,construction));
if(command==='verify-construction')compareReleaseUiConstruction(await constructReleaseUiFixtures(release,construction));
if(command==='revalidate')revalidateReleaseUiFixtures();
if(command==='migrate')migrateReleaseUiFixtures();
if(command==='check')loadReleaseUiFixtures();
console.log(`UI fixtures ${command} passed in ${((performance.now()-start)/1000).toFixed(2)}s. Browser/campaign checks were not run.`);

