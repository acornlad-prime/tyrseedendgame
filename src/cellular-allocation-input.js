/** UI percentages are a view of real tissue fractions, never an extra balance. */
export const CELLULAR_ALLOCATION_FIELDS = ['digestion','transport','protection','sensing'];
export function parseCellularAllocation(entries) {
 const values=CELLULAR_ALLOCATION_FIELDS.map(key=>Number(entries.get ? entries.get(key) : entries[key]));
 if(values.some(x=>!Number.isFinite(x)||x<5||x>70))return {ok:false,message:'Give each tissue role between 5% and 70%.'};
 if(Math.abs(values.reduce((sum,x)=>sum+x,0)-100)>1e-7)return {ok:false,message:'The four tissue shares must add up to 100%.'};
 return {ok:true,shares:values.map(x=>x/100)};
}
