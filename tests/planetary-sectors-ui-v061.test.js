import test from 'node:test';
import assert from 'node:assert/strict';
import {planetarySectorTargetPicker} from '../src/planetary-sectors-ui.js';
import {planetaryInvasionFormPayload} from '../src/planetary-invasion-ui.js';
test('chosen sector is registered with the ordinary public invasion serializer',()=>{
 const html=planetarySectorTargetPicker({sectors:[{id:'interior',name:'Interior junction',assault:{ok:true,unheldAreaKm2:.01}}]});
 const select=html.match(/<select\b([^>]*)>/);assert(select);const key=select[1].match(/data-invasion-field="([^"]+)"/)?.[1];assert.equal(key,'targetSectorId');
 const form={dataset:{invasionBase:JSON.stringify({sourceTheaterId:'oc_australia'}),invasionForm:'planetary-assault',invasionFormId:'assault-oc_australia'},querySelectorAll:selector=>selector==='[data-invasion-field]'?[{dataset:{invasionField:key},type:'select-one',value:'interior'}]:[]};
 const result=planetaryInvasionFormPayload({closest:()=>form});assert.equal(result.payload.targetSectorId,'interior');assert.equal(result.action,'planetary-assault');assert.equal(result.payload.sourceTheaterId,'oc_australia');
});
