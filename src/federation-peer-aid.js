import { activeDaughters, daughterAt } from './governance.js';

const at=(s,id)=>s.sites.find(x=>x.id===id),mind=(s,id)=>s.campaign.daughters.find(x=>x.id===id);
const records=s=>s.federation?.peerAid||[];
const pending=r=>['moving','returning'].includes(r.status);
const floor=site=>Math.max(80,site?.reserve||0);
const own=(s,actor,id)=>at(s,id)?.owned&&daughterAt(s,id)?.id===actor;
const independent=d=>d?.status==='independent';
// Withdrawal preserves the agreed return right, but never creates a route
// through a third party. Integration only changes the same body's successor.
const originalOrSuccessor=(s,actor,id)=>own(s,actor,id)||(mind(s,actor)?.status==='integrated'&&mind(s,actor).holdings.includes(id)&&at(s,id)?.owned&&!daughterAt(s,id));
function consentReason(s,r) {
  const donor=mind(s,r.donorId),recipient=mind(s,r.recipientId),source=at(s,r.sourceId),target=at(s,r.targetId);
  if(!independent(donor)||!independent(recipient)||!own(s,r.donorId,r.sourceId)||!own(s,r.recipientId,r.targetId))return 'One of the participating minds no longer holds this body independently.';
  if(donor.grievance>65||recipient.grievance>65)return 'A participating mind withdrew from the mutual undertaking after sustained grievance.';
  if(source.health<.65||source.brownout>30)return 'The donor withdraws to protect her own body.';
  if(source.owner||target.owner||source.act===5||target.act===5||!source.neighbors.includes(target.id)||!target.neighbors.includes(source.id))return 'The agreed direct living route or its local rights changed.';
  return '';
}
export function peerAidFreight(s,budgets,capacity,siteRates,dt=.25) {
  const moves=[];
  for(const r of records(s).filter(pending)) {
    if(r.status==='moving'&&consentReason(s,r))continue;
    const source=at(s,r.sourceId),target=at(s,r.targetId);
    if(!originalOrSuccessor(s,r.donorId,r.sourceId)||!originalOrSuccessor(s,r.recipientId,r.targetId)||source.owner||target.owner||source.health<=0||target.health<=0||!source.neighbors.includes(target.id)||!target.neighbors.includes(source.id)||(siteRates[source.id]?.maintenanceFactor||0)<.75||(siteRates[target.id]?.maintenanceFactor||0)<.75)continue;
    const from=r.status==='returning'?1:0,to=1-from,edge=[source.id,target.id].sort().join(':');if(!budgets.has(edge))budgets.set(edge,capacity(source,target));
    const amount=Math.min(r.stock[from],Math.max(0,budgets.get(edge))*dt,2*dt);
    if(amount>1e-8){budgets.set(edge,Math.max(0,budgets.get(edge)-amount/dt));moves.push({peerId:r.id,from,to,amount});}
  }
  return moves;
}
export function peerAidTick(s,f,api={}) {
  for(const m of f.federationFreight||[])if(m.peerId){const r=records(s).find(r=>r.id===m.peerId);if(!r||!pending(r))continue;const n=Math.min(r.stock[m.from],m.amount);r.stock[m.from]-=n;r.stock[m.to]+=n;}
  for(const r of records(s).filter(pending)) {
    if(r.status==='moving'){const reason=consentReason(s,r);if(reason){r.status='returning';r.reason=reason;}}
    if(r.status==='returning') {
      const donor=mind(s,r.donorId),successor=donor?.status==='integrated'&&originalOrSuccessor(s,r.donorId,r.sourceId);
      if(r.stock[0]>0&&(own(s,r.donorId,r.sourceId)||successor)){const n=r.stock[0];at(s,r.sourceId).biomass+=n;r.stock[0]=0;r.refunded+=n;donor.spent=Math.max(0,donor.spent-n);if(successor)s.stats.recovered+=n;}
      if(r.stock.every(n=>n<1e-7)){r.status=r.lost?'lost':'cancelled';r.endedAt=s.elapsed;}continue;
    }
    if(r.stock[1]+1e-7>=80){const donor=mind(s,r.donorId),recipient=mind(s,r.recipientId);at(s,r.targetId).biomass+=80;recipient.earned+=80;donor.contributed+=80;r.stock=[0,0];r.delivered=80;r.status='completed';r.endedAt=s.elapsed;api.note?.(s,`${donor.name}’s own shipment reaches ${recipient.name} at ${at(s,r.targetId).name}. Eighty actual biomass changes hands; both bodies remain independent.`,'normal');}
  }
}
export function proposePeerAid(s,f,api={}) {
  if(records(s).length>=5000)return;
  const daughters=activeDaughters(s).filter(independent);
  for(const recipient of daughters) {
    if(api.daughterPlansMindBusy?.(s,recipient.id))continue;
    if(records(s).some(r=>pending(r)&&[r.donorId,r.recipientId].includes(recipient.id)))continue;
    const target=recipient.holdings.map(id=>at(s,id)).filter(x=>x?.owned&&!x.owner&&x.act!==5&&x.biomass<floor(x)+40&&x.health>.65).sort((a,b)=>a.biomass-b.biomass)[0];if(!target)continue;
    const candidate=daughters.filter(d=>d.id!==recipient.id&&!d.project&&!api.daughterPlansMindBusy?.(s,d.id)&&d.grievance<=65&&d.holdings.every(id=>at(s,id)?.biomass>=floor(at(s,id)))&&!records(s).some(r=>pending(r)&&[r.donorId,r.recipientId].includes(d.id))&&!(s.federation.voyages||[]).some(r=>r.daughterId===d.id&&['sailing','landing','returning'].includes(r.status)))
      .flatMap(d=>d.holdings.map(id=>({d,site:at(s,id)}))).filter(({d,site})=>site?.owned&&!site.owner&&site.act!==5&&site.neighbors.includes(target.id)&&target.neighbors.includes(site.id)&&site.biomass>=floor(site)+200&&site.health>=.9&&(f.siteRates?.[site.id]?.maintenanceFactor||0)>=.999&&!records(s).some(r=>r.donorId===d.id&&r.recipientId===recipient.id&&s.elapsed-r.startedAt<180)).sort((a,b)=>b.site.biomass-a.site.biomass)[0];
    if(!candidate)continue;
    const {d:donor,site:source}=candidate,r={id:`peer-aid-${++s.federation.serial}`,donorId:donor.id,recipientId:recipient.id,sourceId:source.id,targetId:target.id,amount:80,stock:[80,0],delivered:0,refunded:0,lost:0,status:'moving',startedAt:s.elapsed,endedAt:null,reason:'The two neighbors consented to this bounded aid. No parent stock, command, or intervening territory is used.'};
    if(consentReason(s,r))continue;
    source.biomass-=80;donor.spent+=80;records(s).push(r);
    for(const [d,text]of [[donor,`I send 80 of my own spare biomass to ${recipient.name} along our shared boundary, preserving my own reserve.`],[recipient,`I accept ${donor.name}’s bounded neighboring aid without yielding my body or decisions.`]]){d.history.push({time:s.elapsed,text});if(d.history.length>40)d.history.shift();}
    api.note?.(s,`${donor.name} and ${recipient.name} agree their own neighboring aid shipment. Both consent; ${source.name} pays 80 actual biomass above its protected reserve.`,'normal');
  }
}
export function peerAidLostSite(s,siteId) {
  for(const r of records(s).filter(pending)) {
    const index=[r.sourceId,r.targetId].indexOf(siteId);if(index<0)continue;
    const n=r.stock[index];r.stock[index]=0;r.lost+=n;mind(s,r.donorId).lost+=n;s.stats.lost+=n;r.status='returning';r.reason='Only material physically at the lost body was destroyed. Surviving material still needs a route home.';
  }
}
export function peerAidView(s) {return records(s).map(r=>({...structuredClone(r),donorName:mind(s,r.donorId)?.name,recipientName:mind(s,r.recipientId)?.name,sourceName:at(s,r.sourceId)?.name,targetName:at(s,r.targetId)?.name}));}
export function restorePeerAid(raw,s,serial) {
  const fail=()=>{throw new Error('Invalid independently negotiated neighboring aid.');};
  if(!Array.isArray(raw)||raw.length>5000)fail();const ids=new Set();
  for(const r of raw) {
    const keys='id donorId recipientId sourceId targetId amount stock delivered refunded lost status startedAt endedAt reason'.split(' ');
    if(!r||typeof r!=='object'||Object.keys(r).length!==keys.length||keys.some(k=>!Object.hasOwn(r,k))||!/^peer-aid-[1-9]\d*$/.test(r.id)||Number(r.id.slice(9))>serial||ids.has(r.id)||!mind(s,r.donorId)||!mind(s,r.recipientId)||r.donorId===r.recipientId||!at(s,r.sourceId)?.neighbors.includes(r.targetId)||!at(s,r.targetId)?.neighbors.includes(r.sourceId)||at(s,r.sourceId).act===5||at(s,r.targetId).act===5||r.amount!==80||!Array.isArray(r.stock)||r.stock.length!==2||!['moving','returning','completed','cancelled','lost'].includes(r.status)||typeof r.reason!=='string'||r.reason.length>2000)fail();ids.add(r.id);
    for(const n of [...r.stock,r.delivered,r.refunded,r.lost])if(!Number.isFinite(n)||n<0||n>80)fail();
    if(Math.abs(r.stock[0]+r.stock[1]+r.delivered+r.refunded+r.lost-80)>1e-7||!Number.isFinite(r.startedAt)||r.startedAt<0||r.startedAt>s.elapsed||r.endedAt!==null&&(!Number.isFinite(r.endedAt)||r.endedAt<r.startedAt||r.endedAt>s.elapsed)||pending(r)!==(r.endedAt===null))fail();
    if(r.status==='moving'&&(r.delivered||r.refunded||r.lost)||r.status==='completed'&&(r.delivered!==80||r.lost||r.refunded)||['completed','cancelled','lost'].includes(r.status)&&r.stock.some(n=>n>1e-7))fail();
  }
  return structuredClone(raw);
}
