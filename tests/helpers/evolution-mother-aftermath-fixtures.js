/** Explicitly prepared UI fixtures. Mother assets are paid/timed by motherTick;
 * prepared age/anatomy and observations do not claim a naturally earned life. */
import { createGame, act, getView, restoreGame } from '../../src/engine.js';
import { motherTick } from '../../src/mother.js';
import { createEvolutionMother, evolutionMotherAction, evolutionMotherTick } from '../../src/evolution-mother.js';
import { createEvolutionAftermath } from '../../src/evolution-aftermath.js';
import { anatomy } from './mobility-fixture.js';
export const evolutionAt=(s,id)=>s.sites.find(t=>t.id===id);
export const evolutionApi={command:act,note(){},forecast:s=>getView(s,{includePlanning:false})};
export function prepareMotherPresence(){
 const s=createGame();s.evolutionMother=createEvolutionMother(s);s.evolutionAftermath=createEvolutionAftermath(s);
 s.campaign.act=5;s.campaign.path='partnership';s.campaign.city.status='aided';s.flags.encounter=true;s.flags.echo=true;s.actors.directorate.defeated=true;s.late.mother.stage='demands';
 for(let n=0;n<540;n++){s.elapsed++;motherTick(s,{siteRates:{}},1,{note(){}});}
 s.late.mother.elapsed=s.elapsed;
 Object.assign(evolutionAt(s,'pelagos'),{owned:true,discovered:true,biomass:2400,health:1});anatomy(s,'pelagos',{heart:1,collector:2,feeder:1});evolutionAt(s,'rendezvous').discovered=true;
 for(let n=0;n<4;n++){evolutionMotherTick(s,{},1,evolutionApi);const e=s.evolutionMother.episodes.at(-1);if(n<3)evolutionMotherAction(s,'life-mother-presence-answer',{id:e.id,choice:'question'},evolutionApi);}
 s.paused=true;s.event=null;s.story.pending=null;s.lifeStory.pending=null;s.selectedSite='pelagos';return s;
}
/** Pass the published JSON unchanged. No ending, resource or history is forged. */
export function preparePublishedAftermath(raw){const s=restoreGame(raw);s.evolutionMother||=createEvolutionMother(s);s.evolutionAftermath||=createEvolutionAftermath(s);if(!s.ending)throw new Error('A real completed-life fixture is required.');return s;}
