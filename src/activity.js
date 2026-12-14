/** Conservative grouping: unknown warnings always remain important. These
 * exact routine messages retain their full text in the expanded activity feed. */
export function activityImportance(entry){
 const text=String(entry?.text||'');
 if(/commits [\d,.]+ biomass and \d+ groups to defend /.test(text)||/The assigned defense interval is complete\./.test(text))return 'routine';
 if(entry?.tone==='warning'||entry?.tone==='story')return 'important';
 if(/commits [\d,.]+ biomass to a formation|Its carried reserve is|begins\. .* biomass committed|finishes (?:research|studying)|learns .*pattern|their own reserves/.test(text))return 'routine';
 return 'important';
}
export function activityGroups(log){return {important:log.filter(x=>activityImportance(x)==='important'),routine:log.filter(x=>activityImportance(x)==='routine')};}
