import {spawnSync} from 'node:child_process';
const result=spawnSync(process.execPath,['--test','tests/inheritance-campaign.test.js'],{stdio:'inherit',env:{...process.env,LONG_HUNGER_CAMPAIGNS:process.env.LONG_HUNGER_CAMPAIGNS||'release'}});
if(result.error)throw result.error;process.exit(result.status??1);
