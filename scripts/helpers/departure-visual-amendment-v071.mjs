/** Only review rendering: two earned native boundaries and one labeled authored quote. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {restoreGame,quotePlanetaryInvasion} from '../../src/engine.js';
import {planetaryInvasionPanel} from '../../src/planetary-invasion-ui.js';
import {sha256} from '../prepare-departure-browser-v071.mjs';
export const VISUAL_CASES_V071=['nursery-review-copy','guard-release-review-copy','original-body-review-copy'];
export const VISUAL_INPUTS_V071=[
 {id:VISUAL_CASES_V071[0],path:'docs/qa/departure-v071/inputs/preparation.json',action:'planetary-awakening-prepare',payload:{theaterId:'sa_amazon',kind:'navigation',tier:'continental',confirm:true}},
 {id:VISUAL_CASES_V071[1],path:'docs/qa/departure-earned-v071/preparation-1/committed-bb9cfc9072b1582a04f988f50c89f024ff572fdde78c4d3bae333272dfe70430.json.gz',action:'planetary-awakening-prepare-stop',payload:{id:'awakening-refit:sa_amazon'}}
];
export async function loadVisualInputsV071(){const out=[];for(const f of VISUAL_INPUTS_V071){const raw=await readFile(f.path),parsed=JSON.parse(f.path.endsWith('.gz')?gunzipSync(raw):raw),state=restoreGame(parsed.state||parsed),before=sha256(state);assert(state.paused&&!state.ending);const quote=quotePlanetaryInvasion(state,f.action,f.payload);assert(quote.ok,quote.reason);assert.equal(sha256(state),before);out.push({...f,rawSha256:sha256(raw),state,quote,stateSha256:before,provenance:{kind:'earned-derived',sourcePath:f.path,rawSha256:sha256(raw),normalization:'Current native restore only. No commands, ticks or grants.',assistance:[]}});}return out;}
export function originalBodyReviewV071(){const view={active:true,visible:true,theaters:[{id:'a',name:'Authored local body',availableReserveKg:400,fuelKg:500,roles:{},namedSites:[]}],awakening:{},cognition:{attention:{components:[]}},shipments:[],profiles:[],roles:[],fronts:[],links:[],operations:[],news:[],sources:[],capabilities:[],totals:{},objective:{}},preview={action:'planetary-awakening-original',payload:{theaterId:'a',confirm:true},quote:{ok:true,name:'Review original local growth',cost:500,duration:60,benefitIsPending:true,description:'Authored quote for reviewing the local cost label. No game state or command is created.'}},before=sha256({view,preview}),html=planetaryInvasionPanel(view,{preview,selectedId:'a'});assert.equal(sha256({view,preview}),before);return {kind:'authored-source-render',view,preview,html,htmlSha256:sha256(html),scope:'Read-only renderer boundary for legacy local biomass units. Not earned gameplay, payment or affordability evidence.'};}
