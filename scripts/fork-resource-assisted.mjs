import { forkAssistedCheckpoint } from './helpers/resource-assisted-continuation.mjs';
const args = process.argv.slice(2), option = name => args[args.indexOf(name) + 1];
if (!args.includes('--source') || !args.includes('--output')) throw Error('Usage: node scripts/fork-resource-assisted.mjs --source EARNED_DIR --output NEW_DIR [--exclude-uncheckpointed-tail]');
console.log(JSON.stringify(forkAssistedCheckpoint({ source: option('--source'), output: option('--output'), allowExcludedTail: args.includes('--exclude-uncheckpointed-tail') }), null, 2));
