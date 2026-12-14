import assert from 'node:assert/strict';
import {command,run,fundInstitution} from './mobility-fixture.js';

// Material and negotiating time use ordinary actions. The fixture brings an
// existing paid ark to an actual neighboring lineage port, then returns it.
export function ratifyMother(s,kind='autonomy'){
  const origin=s.late.ark.location,selected=s.selectedSite,required=kind==='join'?2200:1700;
  assert.equal(origin,'cinderbelt','the negotiation helper begins at the prepared stellar home');
  while(s.late.ark.biomass<required)command(s,'ark-load',{id:'biomass'});
  command(s,'voyage',{id:'pelagos'});run(s,240);
  const contributions=kind==='join'?2:1;
  for(let i=0;i<contributions;i++)command(s,'mother-pay',{sourceKind:'ark'});
  command(s,kind==='join'?'mother-compact':'mother-parley',kind==='join'?{id:'join',kind:'provision',sourceKind:'ark'}:{kind:'provision',sourceKind:'ark'});
  assert.equal(s.lineage.negotiation.cost,150);run(s,120);assert.equal(s.lineage.compact.kind,kind);
  command(s,'mother-clause-pay',{sourceKind:'ark'});
  command(s,'voyage',{id:origin});run(s,240);s.selectedSite=selected;
  assert.equal(s.late.ark.location,origin);return s.lineage.compact;
}
export function fundCollectivePartner(s,id='directorate'){
  fundInstitution(s,id,200);
}
