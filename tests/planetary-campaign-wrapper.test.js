import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanetaryCampaignAdapter as productionAdapter,planetaryCampaignCompleted,retainPlanetarySource} from '../scripts/helpers/planetary-campaign-wrapper.mjs';
const qualified=()=>({ready:true,final:{met:true}});
const createPlanetaryCampaignAdapter=(base,planner)=>productionAdapter(base,planner,{endingAssessment:d=>({sample:{sourceStateSha256:'a'.repeat(64)},assessment:d.currentAssessment||d.record.progress.planetaryAcceptance.assessment})});
function driver(){return {row:{id:'cultivation-partnership'},state:{elapsed:0,campaign:{act:4}},record:{progress:{},provenance:{kind:'independent-fresh-createGame'}},commands:[],events:[],command(action,payload){this.commands.push({action,payload});return{ok:true};},attempt(action,payload){return this.command(action,payload).ok;},log(kind,detail){this.events.push({kind,detail});}};}
test('new wrapper defers terminal finale while continuing native preparation',async()=>{
 const d=driver();let planned=0;
 const adapter=createPlanetaryCampaignAdapter(x=>{assert.equal(x.attempt('finale',{id:'bargain'}),false);assert(x.attempt('reserve',{value:100}));},x=>{planned++;assert.equal(x,d);return{working:true};});
 await adapter(d);assert.equal(planned,1);assert.deepEqual(d.commands,[{action:'reserve',payload:{value:100}}]);
 assert.equal(d.events.filter(e=>e.kind==='planetary-ending-held').length,1);await adapter(d);assert.equal(d.events.filter(e=>e.kind==='planetary-ending-held').length,1);
});
test('a historically demonstrated planetary outcome permits the original ending adapter',async()=>{
 const d=driver();d.record.progress.planetaryAcceptance={sampleAt:0,samples:[],sourceFiles:[],programmeReady:true,assessment:qualified(),demonstrated:{assessment:{ready:true}}};
 await createPlanetaryCampaignAdapter(x=>x.attempt('finale',{id:'bargain'}),()=>{throw Error('No new program after evidence gate');})(d);
 assert.equal(d.commands[0].action,'finale');
});
test('planner cannot silently suppress an unrelated native blocker',async()=>{
 const d=driver(),blocked={blocked:'Actual civic access expired.'};
 assert.equal(await createPlanetaryCampaignAdapter(()=>blocked,()=>({working:true}))(d),blocked);
});
test('pending native stories stay with the original story adapter',async()=>{
 const d=driver();d.state.event={id:'actual-choice'};let calls=0;
 await createPlanetaryCampaignAdapter(()=>({working:true}),()=>{calls++;})(d);assert.equal(calls,0);
});

test('independent floor does not end a larger unfinished planetary programme',async()=>{
 const d=driver();d.record.progress.planetaryAcceptance={sampleAt:0,samples:[],sourceFiles:[],assessment:qualified(),demonstrated:{assessment:{ready:true}}};
 let calls=0;const a=createPlanetaryCampaignAdapter(x=>x.attempt('finale',{id:'bargain'}),()=>{calls++;return{programmeReady:true,phase:'mature programme'};});
 await a(d);assert.equal(d.commands.length,0);assert.equal(calls,1);await a(d);assert.equal(d.commands[0].action,'finale');
});

test('unfinished planetary work can remedy its explicit Earth-duty ending blocker without bypassing it',async()=>{
 const d=driver(),blocked={blocked:'Earth still depends on you: restore actual services and sustainable supply.',evidence:{phase:'final-eligibility'}};
 assert.equal((await createPlanetaryCampaignAdapter(()=>blocked,()=>({working:true,phase:'grow sustainable source'}))(d)).working,true);
 assert.equal(d.commands.length,0);
 const elsewhere={...blocked,evidence:{phase:'real transport failure'}};
 assert.equal(await createPlanetaryCampaignAdapter(()=>elsewhere,()=>({working:true}))(driver()),elsewhere);
 const ready=driver();ready.record.progress.planetaryAcceptance={sampleAt:0,samples:[],sourceFiles:[],programmeReady:true,assessment:qualified(),demonstrated:{assessment:{ready:true}}};
 assert.equal(await createPlanetaryCampaignAdapter(()=>blocked,()=>{throw Error('Completed programme must not hide remaining duties');})(ready),blocked);
});

test('explicit planetary phase owns development without skipping native prompts or the eventual original ending path',async()=>{
 const d=driver();d.record.progress.planetaryProgramme={ownsDevelopment:true};let baseline=0,planned=0;
 const adapter=createPlanetaryCampaignAdapter(()=>{baseline++;return{working:true};},()=>{planned++;return{working:true};});
 await adapter(d);assert.equal(baseline,0);assert.equal(planned,1);
 d.state.event={id:'real-choice'};await adapter(d);assert.equal(baseline,1);assert.equal(planned,1);
 delete d.state.event;d.record.progress.planetaryAcceptance.demonstrated={assessment:{ready:true}};d.record.progress.planetaryAcceptance.programmeReady=true;d.record.progress.planetaryAcceptance.assessment=qualified();
 await adapter(d);assert.equal(baseline,2);assert.equal(planned,1);
});
test('bootstrap reserve coordination issues real commands only for the active named source',async()=>{
 const d=driver();d.state.selectedSite='coast';d.record.progress.planetaryProgramme={bootstrapFunding:{sourceId:'coast',reserveFloor:3000,active:true}};
 const adapter=createPlanetaryCampaignAdapter(x=>{x.command('reserve',{siteId:'coast',value:120});x.command('reserve',{value:1000});x.command('reserve',{siteId:'granary',value:120});x.command('reserve',{siteId:'coast',value:6000});},()=>({working:true}));
 await adapter(d);assert.deepEqual(d.commands.map(x=>x.payload.value),[3000,3000,120,6000]);assert.equal(d.state.sites,undefined,'No synthetic site or balance is created.');
 d.record.progress.planetaryProgramme.bootstrapFunding.active=false;d.commands=[];await adapter(d);assert.deepEqual(d.commands.map(x=>x.payload.value),[120,1000,120,6000]);
});

test('lost current rights after historical latch cannot admit an ending even between scheduled samples',async()=>{
 const d=driver();d.record.progress.planetaryAcceptance={sampleAt:0,samples:[],sourceFiles:[],programmeReady:true,assessment:qualified(),demonstrated:{assessment:{ready:true}}};
 d.currentAssessment={ready:false,final:{met:false}};
 await createPlanetaryCampaignAdapter(x=>x.attempt('finale',{id:'bargain'}),()=>({working:true}))(d);
 assert.equal(d.commands.length,0);assert.equal(d.record.progress.planetaryAcceptance.assessment.ready,false);assert.equal(planetaryCampaignCompleted(d.record.progress.planetaryAcceptance,true),false);
});
test('native fulfilled transition retains its admitted pre-ending proof rather than requiring relinquished tissue',async()=>{
 const d=driver();const p=d.record.progress.planetaryAcceptance={sampleAt:0,samples:[],sourceFiles:[],programmeReady:true,assessment:qualified(),demonstrated:{assessment:{ready:true}}};
 await createPlanetaryCampaignAdapter(x=>x.attempt('finale',{id:'bargain'}),()=>({working:true}))(d);
 assert.equal(p.endingAdmission.accepted,true);p.assessment={ready:false,final:{met:false}};d.state.late={outcome:{resolution:'bargain'}};let followed=0;
 await createPlanetaryCampaignAdapter(()=>{followed++;},()=>{throw Error('Native completed transition must not demand reacquisition');})(d);
 assert.equal(followed,1);assert.equal(planetaryCampaignCompleted(p,true),true);assert.equal(planetaryCampaignCompleted(p,false),false);
});

test('Migration Earth readiness unlocks offworld work without releasing the finale or invoking the Earth planner',async()=>{
 const d=driver();d.row.id='migratory-unified';d.record.progress.planetaryAcceptance={sampleAt:0,samples:[],sourceFiles:[],programmeReady:true,assessment:{ready:false}};
 let voyages=0,stories=0;
 const advance=productionAdapter(()=>{stories++;return{working:true};},()=>{throw Error('Earth planner must not deadlock offworld phase');},{offworldAdapter:x=>{voyages++;assert.equal(x.command('finale',{id:'separate'}).ok,false);return null;}});
 assert.equal((await advance(d)).phase,'offworld-sustained-outcome');assert.equal(voyages,1);assert.equal(stories,0);assert.equal(d.commands.length,0);
 d.state.event={id:'native-prompt'};await advance(d);assert.equal(stories,1);assert.equal(voyages,1);
});
test('offworld controller is Migration-only and returns its actual blockers',async()=>{
 const d=driver();d.row.id='migratory-unified';d.record.progress.planetaryAcceptance={sampleAt:0,samples:[],sourceFiles:[],programmeReady:true};
 const blocked={blocked:'Actual manifest cannot be reconciled.'};assert.equal(await productionAdapter(()=>null,()=>null,{offworldAdapter:()=>blocked})(d),blocked);
 const other=driver();other.record.progress.planetaryAcceptance={sampleAt:0,samples:[],sourceFiles:[],programmeReady:true};
 await productionAdapter(()=>null,()=>null,{offworldAdapter:()=>{throw Error('Not a Migration campaign');}})(other);
});
test('Migration completion requires current landed residents, not only accepted pre-ending history',()=>{
 const p={programmeReady:true,demonstrated:{assessment:{rowId:'migratory-unified',ready:true}},endingAdmission:{accepted:true,assessment:{ready:true}}};
 assert.equal(planetaryCampaignCompleted(p,true),false);
 assert.equal(planetaryCampaignCompleted(p,true,{final:{offworld:{met:false}}}),false);
 assert.equal(planetaryCampaignCompleted(p,true,{final:{offworld:{met:true}}}),false);
 assert.equal(planetaryCampaignCompleted(p,true,{final:{offworld:{met:true}},migrationSupport:{ready:true}}),true);
});
test('an off-schedule failed Migration admission remains in observation history',async()=>{
 const d=driver();d.row.id='migratory-unified';d.state.elapsed=125;
 const p=d.record.progress.planetaryAcceptance={sampleAt:120,samples:[{elapsed:120}],sourceFiles:[],programmeReady:true,assessment:qualified(),demonstrated:{assessment:{rowId:'migratory-unified',ready:true}}};
 const failed={elapsed:125,sourceStateSha256:'b'.repeat(64)};
 await productionAdapter(x=>x.command('finale',{id:'separate'}),()=>null,{endingAssessment:()=>({sample:failed,assessment:{ready:false,final:{met:false}}})})(d);
 assert.deepEqual(p.samples,[{elapsed:120},failed]);assert.equal(d.commands.length,0);
});

test('assisted Migration overlaps real home preparation without declaring Earth or offworld success',async()=>{
 const d=driver();d.row.id='migratory-unified';d.record.validationMode='resource-assisted-functional-not-earned';d.record.progress.planetaryProgramme={ownsDevelopment:true};let planned=0,prepared=0;
 const adapter=productionAdapter(()=>{throw Error('Do not release ending adapter');},()=>{planned++;return {working:true};},{offworldPreparation:()=>{prepared++;return {working:true};},offworldAdapter:()=>{throw Error('Do not move people before Earth readiness');}});
 await adapter(d);assert.equal(planned,1);assert.equal(prepared,1);assert.equal(d.record.progress.planetaryAcceptance.programmeReady,undefined);assert.deepEqual(d.commands,[]);
});

test('assisted Migration streams actual first-wave receipts before all regional arrivals, without granting readiness',async()=>{
 const d=driver();d.row.id='migratory-unified';d.record.validationMode='resource-assisted-functional-not-earned';d.record.progress.planetaryProgramme={ownsDevelopment:true};d.state.regionalTransport={orders:[{kind:'evacuate',toId:'site:orbital',delivered:500000}]};let travel=0;
 const adapter=productionAdapter(()=>{throw Error('Do not release ending adapter');},()=>({working:true}),{offworldPreparation:()=>{throw Error('Do not duplicate preparation');},offworldAdapter:()=>{travel++;return {working:true};}});
 await adapter(d);assert.equal(travel,1);assert.equal(d.record.progress.planetaryAcceptance.programmeReady,undefined);assert.deepEqual(d.commands,[]);
});

test('current Migration support keeps full source frames after its first successful window and ending transition',()=>{
 const p={sourceFiles:[{file:'earlier.json.gz'}],assessment:{final:{met:true,offworld:{met:true}},sustainedOutcomeSeconds:300}};
 assert.equal(retainPlanetarySource('migratory-unified',p,{}),true);
 p.assessment.final.met=false; // A lawful ending may relinquish Earth tissue, not offworld residents.
 assert.equal(retainPlanetarySource('migratory-unified',p,{}),true);
 p.assessment.final.offworld.met=false;
 assert.equal(retainPlanetarySource('migratory-unified',p,{}),false);
 assert.equal(retainPlanetarySource('cultivation-partnership',p,{}),false);
 assert.equal(retainPlanetarySource('migratory-unified',p,{},true),true);
});
