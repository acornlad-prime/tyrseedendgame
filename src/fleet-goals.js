/** Goal policy never transfers resources: physical fleet commands own every receipt. */
export function fleetGoalReason(p){if(p.goal===undefined||p.goal==='repeat')return '';if(!['deliver','maintain'].includes(p.goal))return 'Choose repeat delivery, a finite delivery goal, or a destination stock target.';return !Number.isFinite(p.goalAmount)||p.goalAmount<=0||p.goalAmount>1e12?'Choose a positive finite delivery or stock target.':'';}
export function fleetGoalFields(p,elapsed){return p.goal&&p.goal!=='repeat'?{goal:p.goal,goalAmount:p.goalAmount,startedAt:elapsed,completedAt:null}:{};}
export function fleetGoalRemaining(order,destinationStock=0){if(order.goal==='deliver')return Math.max(0,order.goalAmount-order.delivered);if(order.goal==='maintain')return Math.max(0,order.goalAmount-destinationStock);return Infinity;}
export function fleetSourceReceipt(receipt,sourceId){return (receipt.sourceLots||[]).filter(l=>l.siteId===sourceId).reduce((n,l)=>n+l.amount,0);}
