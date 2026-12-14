/** Stable display labels only. Canonical vessel IDs remain untouched in records and commands. */
const roles={ark:'Inhabited ark',carrier:'Harvest carrier',brood:'Brood vessel'};
const pattern=id=>new RegExp(`\\b${String(id).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`,'g');
export function vesselDisplayName(v){
 const serial=/^vessel-(\d+)$/.exec(v?.id||'')?.[1];
 if(serial&&roles[v.role])return `${roles[v.role]} ${serial}`;
 if(v?.name&&!String(v.name).includes(v.id))return v.name;
 return 'Recorded vessel';
}
export function vesselDisplayText(text,vessels=[]){
 let result=String(text??'');
 for(const v of vessels){const label=vesselDisplayName(v);if(label==='Recorded vessel'||!v.id)continue;
  const oldName=roles[v.role]?`${roles[v.role]} ${v.id}`:null;
  if(oldName)result=result.replace(pattern(oldName),()=>label);
  result=result.replace(pattern(v.id),()=>label);
 }
 return result;
}
