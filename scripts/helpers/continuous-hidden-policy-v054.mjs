/** Exercise the actual paid lifecycle; no host, witness, inspection or route is invented. */
export function continuousHiddenDecision(s,v){
 const hidden=v.hiddenBodies;if(!hidden)return {stop:'Hidden-body view is not integrated; preserve this exact life.'};
 if(s.ending)return {stop:'The native life ended during hidden-body acceptance.'};
 if(s.event?.id==='community-hunt'&&s.event.choices.some(c=>c.id==='withdraw'))return {action:'choice',payload:{id:'withdraw'},why:'Maintain the one actual host mission; do not capture an unrelated new cohort.'};
 if(s.event)return {stop:`Desktop must resolve the actual ${s.event.id} event without substituting a state.`};
 if(s.lifeStory?.pending)return {action:'life-story-defer',payload:{},why:'Leave optional correspondence undecided.'};
 if(s.paused)return {action:'pause',payload:{},why:'Continue this exact life after its accepted desktop decision.'};
 const supplyDecision=continuousLocalSupplyDecision(s,v);if(supplyDecision)return supplyDecision;
 const b=hidden.bodies[0],pick=(a,why,desktop=false)=>({...a,why,desktop});
 if(!b){const q=hidden.establishOptions.find(x=>x.payload.mode==='impersonator'&&x.quote.ok)||hidden.establishOptions.find(x=>x.quote.ok);return q?pick(q,'Pay for parasite tissue and carried food from the actual capture body; reserve these exact living hosts.',true):{stop:'No affordable actual held-host establishment quote. Resolve its real prerequisite instead of granting a host.'};}
 const raw=s.hiddenBodies.bodies.find(x=>x.id===b.id),action=(id,kind)=>b.actions.find(a=>a.action===id&&(!kind||a.payload.kind===kind)&&a.quote.ok);
 if(b.status==='emerged')return {stop:'The actual composite body exists. Next acceptance must sustain and use this native group, not merely count emergence.',milestone:'same-life-composite-emerged',groupId:b.groupId};
 if(['purged','abandoned'].includes(b.status))return {stop:`The paid lifecycle really failed: ${b.reason}. Keep this outcome and choose another actual cohort if available.`};
 if(b.status==='isolated'){const a=action('hidden-emerge');return a?pick(a,'Actual local inspection has isolated the cohort. Choose destructive emergence before funded removal.',true):{stop:b.reason};}
 if(['implanting','growing','travelling','working','emerging'].includes(b.status))return {wait:true,why:b.reason};
 const supply=action('hidden-supply');if(b.foodKg<50&&supply)return pick(supply,'Stage up to 50 kg of actual local reserves for multi-edge movement, jobs and composite survival; each 10 kg load is separately paid.');
 const location=s.sites.find(t=>t.id===raw.locationSiteId);
 if(!location||!location.population||location.owned){
  const distance=id=>{const queue=[[id,0]],seen=new Set();while(queue.length){const [next,n]=queue.shift();if(seen.has(next))continue;seen.add(next);const t=s.sites.find(x=>x.id===next&&x.discovered);if(!t)continue;if(t.population>0&&!t.owned)return n;for(const to of t.neighbors||[])queue.push([to,n+1]);}return Infinity;};
  const move=b.actions.filter(a=>a.action==='hidden-move'&&a.quote.ok).map(a=>({a,d:distance(a.payload.targetId)})).filter(x=>Number.isFinite(x.d)).sort((a,b)=>a.d-b.d)[0]?.a;
  return move?pick(move,'Carry this same hidden body along one actual known edge toward a discovered populated place.'):{stop:'No legal known route to a populated place exists yet. Discover or prepare one through native regional actions.'};
 }
 for(const kind of ['recon','prepare','sabotage','access'])if(!b.receipts.some(r=>r.kind===kind)){const a=action('hidden-job',kind);if(a)return pick(a,kind==='recon'?'Earn a dated local report from this physical body.':kind==='prepare'?'Reserve actual carried food for the emerging composite body.':`Pay for actual local ${kind}; its physical evidence may provoke funded inspection.`);}
 // Let observable evidence and the real human budget decide whether inspection occurs.
 return {wait:true,why:'Maintain the actual exterior while local evidence may provoke inspection; no automatic suspicion or forced human response.'};
}
/** Extract the real emerged body to its surviving source; do not claim territory by appearing. */
export function continuousCompositeDecision(s,v,{gatewayOnly=false}={}){
 if(s.ending)return {stop:'The actual life ended; preserve the outcome.'};
 if(s.event?.id==='community-hunt'&&s.event.choices.some(c=>c.id==='withdraw'))return {action:'choice',payload:{id:'withdraw'},why:'Do not acquire another cohort while returning the actual composite body.'};
 if(s.event?.id==='echo'&&s.event.choices.some(c=>c.id==='listen'))return {action:'choice',payload:{id:'listen'},why:'Receive the actual inherited signal without claiming an invented memory or treaty.'};
 if(s.event)return {stop:`Actual ${s.event.id} encounter needs a grounded choice.`};
 if(s.lifeStory?.pending)return {action:'life-story-defer',payload:{},why:'Leave optional correspondence undecided.'};
 if(s.paused)return {action:'pause',payload:{},why:'Continue this exact paid emergence and return.'};
 const supplyDecision=continuousLocalSupplyDecision(s,v);if(supplyDecision)return supplyDecision;
 const b=s.hiddenBodies?.bodies.find(b=>b.groupId),g=v.forces?.groups.find(g=>g.id===b?.groupId);
 if(!b||!g)return {stop:'No actual emerged native group survives; no replacement can be granted.'};
 if(g.location.kind==='travel')return {wait:true,why:'Actual carried food funds the remaining physical passage.'};
 if(g.location.kind!=='site')return {stop:'Inspect this actual composite holder before further movement.'};
 if(g.location.siteId===b.sourceSiteId){if(g.biomass<25&&!g.supplyReason&&g.supplyQuote.amount>0)return {action:'group-supply',payload:{groupId:g.id,amount:g.supplyQuote.amount},why:'Pay actual source reserves into the same surviving composite body.'};return {stop:'Composite physically returned with its surviving paid anatomy and carried food; verify native local work/upkeep next.',milestone:'composite-returned',groupId:g.id};}
 const distance=id=>{const queue=[[id,0]],seen=new Set();while(queue.length){const [id,n]=queue.shift();if(seen.has(id))continue;seen.add(id);if(id===b.sourceSiteId)return n;const t=s.sites.find(t=>t.id===id&&t.discovered);if(t)for(const next of t.neighbors||[])queue.push([next,n+1]);}return Infinity;};
 const d=g.destinations.filter(d=>!d.disabledReason).map(d=>({d,n:distance(d.id)})).filter(x=>Number.isFinite(x.n)).sort((a,b)=>a.n-b.n)[0]?.d;
 if(!d){const neutral=g.destinations.map(d=>({d,t:s.sites.find(t=>t.id===d.id),n:distance(d.id)})).filter(x=>x.t&&!x.t.owned&&!x.t.owner&&Number.isFinite(x.n)).sort((a,b)=>a.n-b.n)[0];if(neutral){if(!s.discoveries.includes('rooting')){const r=v.discoveries.find(d=>d.id==='rooting')?.routes.find(r=>r.available&&!r.disabledReason);if(r&&!s.projects.some(p=>p.kind==='research'&&p.target==='rooting'))return {action:'research',payload:{id:'rooting',routeId:r.id},why:'Learn the actual distributed-root pattern to pay for a physical extraction gateway; the emerged body gains no free territorial access.'};}else{const q=v.siteActions?.[neutral.d.id]?.colonize;if(q&&!q.disabledReason)return {action:'colonize',payload:{siteId:neutral.d.id},why:'Pay for one actual neutral root on the extraction route; no human authority is transferred.'};}return {wait:true,why:'Wait for the actual paid root prerequisite or finite source reserve; carried food still maintains the exposed composite.'};}}
 if(d&&gatewayOnly)return {stop:'The actual paid extraction gateway is now legal; leave the composite at its current remote site until the reviewed receipt continuity fix is adopted.',milestone:'paid-gateway-before-return'};
 return d?{action:'group-move',payload:{groupId:g.id,siteId:d.id},why:'Move the same exposed composite along one legal known edge toward its real supply body; no teleport, new host or free occupation.'}:{stop:'No currently legal extraction edge: inspect the exact native group movement reasons.'};
}

function continuousLocalSupplyDecision(s,v){
 const l=v.localHabitat;if(!l||s.localHabitat.job||l.flow.extractionKgPerSecond>0)return null;
 const all=[...(l.actions||[]),...l.nodes.flatMap(n=>n.actions)],pick=q=>q?{action:q.action||'local-habitat',payload:{kind:q.kind,id:q.id},why:'Restore actual finite-source feeding at the command body while its separate remote cohort continues to pay upkeep.'}:null;
 const fed=l.nodes.filter(n=>n.connected&&n.remainingKg>.5&&n.health>.5).sort((a,b)=>b.wasteMultiplier-a.wasteMultiplier)[0];
 if(fed&&fed.id!==l.selectedId)return pick(all.find(a=>a.kind==='select'&&a.id===fed.id&&!a.reason));
 const connect=all.find(a=>a.kind==='connect'&&!a.reason&&l.nodes.find(n=>n.id===a.id)?.remainingKg>0);if(connect)return pick(connect);
 const survey=all.find(a=>a.kind==='survey'&&!a.reason);if(survey)return pick(survey);
 if(l.nodes.some(n=>n.known&&!n.connected&&n.remainingKg>0&&n.actions.some(a=>a.kind==='connect'&&/protective lining/.test(a.reason))))return pick(all.find(a=>a.kind==='organ'&&a.id==='insulation'&&!a.reason));
 return null;
}
