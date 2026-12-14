import {HUNGER_PAIRINGS,HUNGER_STRATEGIES,HUNGER_GOVERNMENTS} from './hunger-sovereignty.js';
import {formatMass} from './physical-scale.js';
/** Current identity plus executed consequences; labels alone earn no benefits. */
export function hungerIdentitySummary(s){
 const q=s.hungerSovereignty;if(!q?.strategy&&!q?.government)return '';
 const pair=q.strategy&&q.government?HUNGER_PAIRINGS[`${q.strategy}-${q.government}`]:null;
 const lines=[pair?`${pair.name}: ${pair.description}`:`Your current arrangement is ${HUNGER_STRATEGIES[q.strategy]?.name||'an undecided feeding strategy'} with ${HUNGER_GOVERNMENTS[q.government]?.name||'an undecided government'}.`];
 const tribute=Object.values(q.tributes||{}),paid=tribute.reduce((n,r)=>n+r.paid,0),debt=tribute.reduce((n,r)=>n+r.arrears,0);
 if(paid||debt)lines.push(`Surviving subjects have delivered ${formatMass(paid)} in feeding quotas; ${formatMass(debt)} remains unpaid.`);
 const consumed=(s.hungerSwarm?.territories||[]).reduce((n,t)=>n+t.consumedStock,0),lost=(s.hungerSwarm?.losses||[]).reduce((n,l)=>n+l.population,0);
 if(consumed)lines.push(`Your local digestive fronts processed ${formatMass(consumed)} of finite material${lost?`; ${lost.toLocaleString('en-US')} recorded residents were destroyed`:''}.`);
 const services=(s.hungerServices?.jobs||[]).filter(j=>j.status==='active'&&j.processed>0);if(services.length)lines.push(`${services.length} paid environmental service${services.length===1?' remains':'s remain'} in operation.`);
 return lines.join(' ');
}
