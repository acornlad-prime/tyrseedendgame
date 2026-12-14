/** Authored module checkpoint v1; not earned campaign or pacing evidence.
 * Reserves, knowledge and one pre-existing tissue are authored inputs. All
 * subsequent architecture/packing/construction work uses native paid owners. */
import { createGame, act, step } from '../../src/engine.js';
import { createOrganismPaths } from '../../src/organism-paths.js';
export const ORGANISM_PATH_CHECKPOINT_VERSION=1;
export function organismPathCheckpoint(){
 const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.elapsed=10;s.campaign.act=3;s.lifeStory.pending=null;s.selectedSite='hollow';
 s.discoveries.push('rooting','symbiosis','language','mobility','experienced_coordination','experienced_compatibility');
 for(const id of ['hollow','marsh']){const t=s.sites.find(t=>t.id===id);Object.assign(t,{owned:true,discovered:true,owner:null,population:0,health:1,biomass:100000,reserve:0});for(const [key,n] of Object.entries({cortex:4,heart:1,conduit:1,collector:4,feeder:1})){t.organs[key]=n;t.organCosts[key]=Array(n).fill(100);}}
 s.hungerUnification.tissues.push({id:'authored-tissue',siteId:'hollow',count:10,paidUpkeep:1,sustained:1,status:'supported',regional:false});
 s.organismPaths=createOrganismPaths();return s;
}
export const organismPathApi={command:act,route:(_s,a,b)=>[a,b],nativeTargetVisible:()=>true};
export function advanceOrganismPathCheckpoint(s,seconds){for(let i=0;i<seconds*4;i++){if(s.event||s.lifeStory.pending)throw new Error('Native decision interrupted the bounded segment.');step(s,.25);}}
