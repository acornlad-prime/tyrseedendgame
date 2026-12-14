import test from 'node:test';
import assert from 'node:assert/strict';
import {localBodyTreatment,tissueForm,interiorShellArt,territoryTissueArt} from '../src/biological-art.js';
import {livingInteriorSvg,INTERIOR_SCENES} from '../src/living-regional-scenes.js';
test('forms require actual local treatment, not a global strategy or nearby census',()=>{
 const s={hungerSovereignty:{strategy:'cultivation'},hungerMinds:{people:[{siteId:'elsewhere',status:'active',mode:'voluntary'}]}};
 assert.equal(tissueForm(localBodyTreatment(s,'here')),'unclassified');
 s.hungerMinds.people.push({siteId:'here',status:'active',mode:'compelled'});
 assert.equal(tissueForm(localBodyTreatment(s,'here')),'invasive');
 s.hungerMinds.people.push({siteId:'here',status:'active',mode:'voluntary'});
 assert.equal(tissueForm(localBodyTreatment(s,'here')),'mixed');
 s.hungerMinds.people[1].mode='released';assert.equal(tissueForm(localBodyTreatment(s,'here')),'sheltered');
 s.hungerMinds.people.forEach(p=>p.status='lost');assert.equal(tissueForm(localBodyTreatment(s,'here')),'unclassified');
});
test('same-scale shelter and invasive architecture differ in geometry, with hybrids',()=>{
 const base={siteId:'x',name:'X',minds:4,activeMinds:4,cohortPeople:0,activeCohortPeople:0,suspendedPeople:0,scenes:[{id:'continuing-lives',...INTERIOR_SCENES['continuing-lives']}]};
 const benign=livingInteriorSvg({...base,voluntary:true},'continuing-lives','same');
 const coercive=livingInteriorSvg({...base,compelled:true},'continuing-lives','same');
 assert.match(benign,/sheltered-vault/);assert.match(benign,/interior-open-shelter/);assert.doesNotMatch(benign,/invasive-tendons|interior-custody/);
 assert.match(coercive,/invasive-tendons/);assert.match(coercive,/interior-custody/);assert.doesNotMatch(coercive,/interior-open-shelter/);
 assert.notDeepEqual([...benign.matchAll(/ d="([^"]+)"/g)].map(x=>x[1]),[...coercive.matchAll(/ d="([^"]+)"/g)].map(x=>x[1]));
 const mixed=interiorShellArt({compelled:true,voluntary:true},'same');assert.match(mixed,/sheltered-vault/);assert.match(mixed,/invasive-tendons/);
 for(const svg of [benign,coercive])assert.ok((svg.match(/<[a-z][^>]*>/g)||[]).length<160);
});
test('regional shell art cannot spread tissue beyond measured alien masks',()=>{
 assert.equal(territoryTissueArt({fractions:{alien:0},cooperative:[{}]},'r'),'');
 assert.match(territoryTissueArt({fractions:{alien:.2},cooperative:[{}]},'r'),/clip-path="url\(#r-clip-alien\)"/);
 assert.equal(tissueForm({cooperative:[{}],occupation:{}}),'mixed');
});

test('rich artwork stays local and unknown treatment cannot invent a benign interior',async()=>{
 const {biologicalInteriorArtwork}=await import('../src/biological-art-ui.js');
 assert.equal(biologicalInteriorArtwork({activeMinds:2}), '');
 const html=biologicalInteriorArtwork({voluntary:true,activeMinds:2,activeCohortPeople:4,suspendedPeople:1});
 assert.match(html,/sheltered-body\.webp/);assert.match(html,/6 with active support · 1 suspended/);assert.match(html,/Interior impression/);
 assert.match(biologicalInteriorArtwork({compelled:true,voluntary:true}),/biological-artwork-mixed/);
});


test('hostile panorama requires local hostility, not ruins or a global policy',async()=>{
 const {biologicalInteriorArtwork}=await import('../src/biological-art-ui.js');
 for(const m of [{ruined:true},{strategy:'conversion'},{activeCohortPeople:40}])assert.equal(biologicalInteriorArtwork(m),'');
 const voluntary=biologicalInteriorArtwork({voluntary:true,ruined:true});
 assert.match(voluntary,/sheltered-body/);assert.doesNotMatch(voluntary,/invasive-station/);
 const hostile=biologicalInteriorArtwork({compelled:true,activeCohortPeople:2});
 assert.match(hostile,/invasive-station-v2/);assert.match(hostile,/2 with active support/);
 assert.doesNotMatch(hostile,/sheltered-body/);
 const mixed=biologicalInteriorArtwork({compelled:true,voluntary:true});
 assert.match(mixed,/invasive-station-v2/);assert.match(mixed,/sheltered-body/);
});
