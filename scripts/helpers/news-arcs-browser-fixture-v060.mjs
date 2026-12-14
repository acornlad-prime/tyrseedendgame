import assert from'node:assert/strict';
import{createGame,act,advanceRealtime,restoreGame}from'../../src/engine.js';
/** Authored compact-body start; all reporting is earned by ordinary native time.
 * No publication, predecessor, witness, material or elapsed field is injected. */
export function newsArcsBrowserFixture(){const s=createGame('hollow',{scenarioId:'sheltered-branches'}),commands=[],start=structuredClone(s);let prior=null,steps=0;const command=(action,payload={})=>{const r=act(s,action,payload);assert(r.ok,r.reason||r.message);commands.push({at:s.elapsed,action,payload});};if(s.paused)command('pause');while(!s.worldNews.publications.some(p=>p.arc?.id==='water-debt'&&p.arc.stage===3)){
 assert(++steps<=16000,'News fixture exceeded4000 game seconds');
 if(s.event){assert(['community-hunt','encounter'].includes(s.event.id),'Unexpected decision stops authored news fixture: '+s.event.id);assert(s.event.choices.some(c=>c.id==='withdraw'));command('choice',{id:'withdraw'});if(s.paused)command('pause');}
 assert(!s.ending&&!s.lifeStory?.pending,'Unexpected ending/story stops authored news fixture');prior=structuredClone(s);const at=s.elapsed;advanceRealtime(s,.25);assert.equal(s.elapsed,at+.25);
 }
 const final=structuredClone(s);if(!s.paused)command('pause');const before=prior;if(!before.paused){const r=act(before,'pause',{});assert(r.ok);}assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(before))),before);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);return {before,after:s,provenance:{kind:'v060-news-arcs-native-authored-start',authoredStart:'sheltered-branches',start,commands,quarterSteps:steps,elapsed:s.elapsed,branch:s.worldNews.arcStates['water-debt'],publications:s.worldNews.publications.map(p=>({id:p.id,articleId:p.articleId,publishedAt:p.publishedAt,arc:p.arc})),assistance:[],scope:'Authored initial80kg start, ordinary full-engine quartersteps and explicitly recorded safe visitor withdrawals. No news or world-result injection.'}};
}
