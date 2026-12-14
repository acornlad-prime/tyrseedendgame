/** Forty authored, distinct silhouettes for existing adaptations and actions.
 * Decoration only: a glyph never authorizes an action or claims installed tissue.
 * No remote SVG, filters, animation, colour variants, or fallback aliases. */
const adaptation = (id, label, shape) => ({id, label, kind:'adaptation', shape});
const action = (id, label, shape) => ({id:`action:${id}`, label, kind:'action', shape});
const records = [
 adaptation('web','Adhesive feeding threads','<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 5l6 3.5v7L12 19l-6-3.5v-7Z M12 9l2.6 1.5v3L12 15l-2.6-1.5v-3Z"/>'),
 adaptation('sieve','Ciliated prey traps','<path d="M4 4q8 5 16 0l-5 11v5l-6 2v-7ZM6 8l-3 1M8 12l-3 2M18 8l3 1M16 12l3 2"/><circle cx="10" cy="4" r=".7"/><circle cx="15" cy="2.5" r=".7"/>'),
 adaptation('lure','Chemical mimicry','<path d="M7 21q7-3 5-9T16 4M5 20l3-4M7 21l5-1M5 7q0-5 5-5M4 12q-3-6 1-10"/><path d="M16 4q5-1 5 3t-5 3q-4-2 0-6Z"/><circle cx="18" cy="7" r=".7"/>'),
 adaptation('jaws','Contractile mouths','<path d="M3 6q9-8 18 0l-4 4-2-3-3 3-3-3-2 3ZM3 18q9 8 18 0l-4-4-2 3-3-3-3 3-2-3Z"/><path d="M2 10v4M22 10v4"/>'),
 adaptation('crawler','Dispersed feeding bodies','<path d="M4 13q0-6 8-6t8 6q-1 3-8 3t-8-3ZM6 10L3 6M10 8L8 4M16 9l3-5M6 15l-3 4M11 16l-1 5M17 15l4 4M8 8v7M13 7v9"/><circle cx="18" cy="11" r=".6"/>'),
 adaptation('porter','Peristaltic freight bodies','<path d="M3 9q2-4 6-2l4 2q5-3 8 0v7q-3 3-8 0l-4 2q-4 2-6-2ZM8 7v11M15 9v7M4 22l3-3M19 18l2 3"/><path d="M10 12h7m-2-2 2 2-2 2"/>'),
 adaptation('interceptor','Plated boundary bodies','<path d="M4 6l8-3 6 4 4 5-4 5-6 4-8-3 3-6Z M7 7l5 5-5 5M12 3v5M12 16v5M16 7l-2 5 2 5"/><path d="M1 9h3M1 15h3"/>'),
 adaptation('armor','Layered carapaces','<path d="M3 8l9-5 9 5-9 5ZM3 12l9 5 9-5M3 16l9 5 9-5M12 3v10"/>'),
 adaptation('fleet','Rapid limbs','<path d="M9 4l6 2 2 5-5 2-4 7H3M12 13l5 4 4-2M9 4L6 9l5 1M2 5h3M1 12h4"/><circle cx="17" cy="3" r="1.5"/>'),
 adaptation('efficient','Thrifty metabolic tissue','<path d="M8 3q-6 3-5 10t9 8q6-1 8-7M17 3l4 4-5 1M20 7q-4-6-10-4"/><path d="M12 6q-7 6-1 11q6-1 4-6-3 2-3-5Z"/>'),
 adaptation('forest_gatherer','Decomposer-fed field bodies','<path d="M12 12v10M12 18l-5-3-4 2M12 18l5-3 4 2M12 21l-4-1-3 2M12 21l4-1 3 2M12 12Q3 13 3 4q9-1 9 8ZM12 12q0-9 9-9 0 9-9 9Z"/>'),
 adaptation('arid_carrier','Dryland freight bladders','<path d="M8 8q-5 8 0 12 5 4 9-1 4-5-1-11ZM9 8V5h6v3M8 16q4 3 9 0M6 20l-2 2M17 20l3 2M3 7V5M2 6h2M20 4V2M19 3h2"/>'),
 adaptation('abyssal_frames','Pressure-braced boundary bodies','<path d="M8 3q-5 9 0 18h8q5-9 0-18ZM7 7h10M6 12h12M7 17h10M12 3v18M2 7l2 2-2 2M22 7l-2 2 2 2M2 15l2 2-2 2M22 15l-2 2 2 2"/>'),
 adaptation('forest-digestion','Landscape digestion webs','<path d="M2 4l5 3 5-4 5 4 5-3M2 20l5-3 5 4 5-4 5 3M7 7v10M17 7v10M12 3v4M12 17v4M2 12h5M17 12h5"/><path d="M12 8q-6 4 0 8 6-4 0-8ZM10 12h4"/>'),
 adaptation('arid-dormancy','Dormant continental reservoirs','<path d="M4 12q0-8 8-8t8 8q0 8-8 8t-8-8ZM6 8l12 8M5 12l12 7M8 5l11 7M3 3l2 2M19 19l2 2"/><path d="M14 7q-3 0-2 3"/>'),
 adaptation('marine-circulation','Oceanic circulation bodies','<path d="M2 5q3-3 6 0t6 0 6 0M2 20q3-3 6 0t6 0 6 0M8 8q-5 2-3 6 1 3 5 1l4-5q4-3 6 0t-3 5M8 8l-2 4M17 15l2-4"/>'),
 adaptation('armored-assault','Siege carapace arrays','<path d="M3 17v-6Q4 4 13 4q5 0 7 6l2 5-4 3ZM7 5l1 12M12 4l1 14M17 6l1 12M4 17l-2 4M9 18l-1 3M16 18l2 3M20 10l2-3"/>'),
 adaptation('distributed-synapse','Distributed synaptic organs','<path d="M12 6v4M12 14v4M6 8l4 3M14 13l4 3M6 16l4-3M14 11l4-3"/><circle cx="12" cy="3.5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="20.5" r="2"/><circle cx="4" cy="6.5" r="2"/><circle cx="20" cy="6.5" r="2"/><circle cx="4" cy="17.5" r="2"/><circle cx="20" cy="17.5" r="2"/>'),
 adaptation('radiation-repair','Stress-repair tissue','<path d="M4 7q8-9 16 0M4 17q8 9 16 0M4 7l5 4-3 3 4 4M20 7l-5 4 3 3-4 4M2 3l3 2M22 3l-3 2"/><path d="M10 8h4v3h3v3h-3v3h-4v-3H7v-3h3Z"/>'),
 adaptation('buried-nodes','Buried reserve nodes','<path d="M2 7l4-2 5 2 5-2 6 2M12 7v5M4 11l3 1M18 11l2-1M3 19l3-1M19 19l2 1"/><path d="M12 12q-7 0-7 4t7 5q7-1 7-5t-7-4ZM8 15q4-2 8 0M12 12v9"/>'),
 adaptation('sacrificial-layers','Sacrificial surface layers','<path d="M4 7l6-4 9 4-5 4ZM3 13l8 4 9-5M3 17l8 4 9-5M16 2l2 2M21 6l2 1M18 9l3 2M4 7l-2 3"/>'),
 action('sense','Sense local conditions','<path d="M2 12q10-13 20 0-10 13-20 0Z"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M3 4l2 2M21 4l-2 2M12 20v2"/>'),
 action('feed','Take available food','<path d="M4 8q-3 9 8 13 11-4 8-13M4 8l4 4 4-4 4 4 4-4M12 2v4M9 3l3 3 3-3"/><circle cx="7" cy="4" r=".7"/><circle cx="18" cy="3" r=".7"/>'),
 action('grow','Grow paid tissue','<path d="M3 15q0-7 7-7 2 0 3 1 0-6 5-6 4 0 4 5 0 4-5 5 1 9-7 9-7 0-7-7ZM7 14q3-3 6 0M17 6v3M4 2v5M1.5 4.5h5"/>'),
 action('reclaim','Resorb existing tissue','<path d="M4 4q6-3 9 2t7 0v7q-4 6-9 3M4 4v7q1 4 5 4M13 7v6M2 19h12m-4-4 4 4-4 4"/>'),
 action('connect','Establish a living route','<path d="M7 6H5q-3 0-3 6t3 6h2M17 6h2q3 0 3 6t-3 6h-2M6 9h12v6H6ZM9 9v6M15 9v6"/>'),
 action('scout','Explore a known approach','<path d="M3 20l5-16 13 5-16 13ZM8 4l5 9 8-4M3 20l10-7"/><circle cx="13" cy="13" r="1.5"/>'),
 action('migrate','Move the same living body','<path d="M3 7q-2 5 1 8 4 3 7-1t-1-7Q6 3 3 7ZM13 6h8m-3-3 3 3-3 3M14 16h7m-3-3 3 3-3 3M3 21h2M8 20h2M13 21h2"/>'),
 action('study','Study a real sample','<path d="M5 3h5l4 8-4 2-4-7ZM13 12q5 0 5 5M4 17h10M8 13v4M18 17v4H4M10 21v-4"/><circle cx="18" cy="6" r="2"/>'),
 action('express','Express a learned pattern','<path d="M3 3q12 5 0 10t0 8M9 3Q-3 8 9 13T9 21M3 5h6M3 11h6M3 17h6M12 12h9m-3-3 3 3-3 3"/>'),
 action('capture','Hold living captives','<path d="M3 3v5M3 3h5M21 3v5M21 3h-5M3 21v-5M3 21h5M21 21v-5M21 21h-5"/><circle cx="12" cy="8" r="2"/><path d="M8 17v-3q4-4 8 0v3M12 11v8"/>'),
 action('process','Process an existing material source','<path d="M3 3h18l-5 7v8l-4 3-4-3v-8ZM8 10h8M8 14h8M5 3l7 7 7-7"/><path d="M11 17h2"/>'),
 action('release','Release a living captive','<path d="M4 3h9v5M4 3v18h9v-5M13 12h9m-3-3 3 3-3 3"/><circle cx="8" cy="8" r="1.5"/><path d="M8 10v7M6 13l2-2 2 2"/>'),
 action('inspect','Inspect observed conditions','<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 7 7M7 10l2 2 4-5"/>'),
 action('emerge','Emerge from the living exterior','<path d="M8 3Q1 5 3 13q0 7 6 8l-2-5 3-4-3-4ZM16 3q7 2 5 10 0 7-6 8l2-5-3-4 3-4ZM12 3v6m-2-3 2-3 2 3M12 21v-6"/>'),
 action('supply','Send finite material','<path d="M3 7l7-4 7 4-7 4ZM3 7v9l7 4 7-4V7M10 11v9M17 12h5m-2-2 2 2-2 2"/>'),
 action('fortify','Commit defensive tissue','<path d="M3 5h4v4h3V5h4v4h3V5h4v15H3ZM7 20v-6h3v6M14 20v-6h3v6M3 12h18"/>'),
 action('retreat','Withdraw surviving forces','<path d="M21 4v15h-8M3 12h13m-9-4-4 4 4 4M17 5l-3 2v3M21 4l-4 1"/>'),
 action('interdict','Interdict an observed route','<path d="M2 7h7l6 10h7M2 17h7l6-10h7M12 2v5M12 17v5M9 2h6M9 22h6"/><path d="M8 10l8 4M8 14l8-4"/>'),
 action('evacuate','Move people to a receiving place','<path d="M2 13h13v7H2ZM5 13V9h7v4M16 5h6m-3-3 3 3-3 3"/><circle cx="5" cy="21" r="1"/><circle cx="12" cy="21" r="1"/><circle cx="8.5" cy="4" r="2"/><path d="M8.5 6v3"/>'),
];
export const GAME_ART_ICONS = Object.freeze(records.map(record => Object.freeze(record)));
const byId = new Map(GAME_ART_ICONS.map(record => [record.id, record]));
/** Known glyphs only. Unknown IDs render nothing, never a misleading seed. */
export function gameArtIcon(id, size = 24) {
 const record=byId.get(id);if(!record)return '';
 const dimension=Math.max(8,Math.min(128,Number(size)||24));
 return `<svg class="lh-icon game-art-icon" data-game-icon="${record.id}" width="${dimension}" height="${dimension}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${record.shape}</svg>`;
}
/** These bindings identify existing command semantics; they do not introduce commands. */
export const GAME_ACTION_ICON_BINDINGS=Object.freeze([
 ['life-microbe-sense','', 'action:sense'],['life-microbe-feed','', 'action:feed'],['feed','', 'action:feed'],
 ['build','', 'action:grow'],['explore','', 'action:scout'],['life-microbe-move','', 'action:migrate'],
 ['hive-mutation','learn','action:study'],['research','', 'action:study'],
 ['community-hunt','capture','action:capture'],['community-hunt','process','action:process'],['community-hunt','release','action:release'],
 ['group-move','', 'action:migrate'],['group-supply','', 'action:supply'],['operation-withdraw','', 'action:retreat'],
 ['hidden-emerge','', 'action:emerge'],['hidden-move','', 'action:migrate'],['hidden-supply','', 'action:supply'],
 ['local-habitat','survey','action:inspect'],['local-habitat','connect','action:connect'],
 ['predatory-growth','form','action:express'],['predatory-growth','reclaim','action:reclaim'],
 ['planetary-metabolism-process','', 'action:process'],['planetary-metabolism-reclaim','', 'action:reclaim'],
 ['planetary-metabolism-supply-site','', 'action:supply'],['planetary-metabolism-ship','', 'action:supply'],
 ['planetary-metabolism-link','', 'action:connect'],['planetary-metabolism-sample','', 'action:study'],
 ['planetary-metabolism-adapt','', 'action:express'],['planetary-metabolism-grow','', 'action:grow'],
 ['planetary-frontier-build','', 'action:grow'],['planetary-withdraw','', 'action:retreat'],['planetary-metabolism-retreat','', 'action:retreat'],
].map(([action,kind,icon])=>Object.freeze({action,kind,icon})));
/** Human formation labels are observed roles, not newly exposed player commands. */
export const GAME_ROLE_ICON_BINDINGS=Object.freeze({
 'defend-refuge':'action:fortify','defend-industry':'action:fortify',interdict:'action:interdict',
 evacuate:'action:evacuate',retreat:'action:retreat',reinforce:'action:supply',
 hive_crawler:'crawler',hive_porter:'porter',hive_interceptor:'interceptor',
});
export function gameActionIcon(action, payload = {}, size = 20) {
 const kind=payload.kind||payload.id||'';
 const binding=GAME_ACTION_ICON_BINDINGS.find(row=>row.action===action&&(!row.kind||row.kind===kind));
 return binding?gameArtIcon(binding.icon,size):'';
}

/** Reference key only: deliberately no action buttons or invented commands. */
export function gameArtActionLegend(){
 const roleLabels={'action:fortify':'Defensive position · observed role','action:interdict':'Route interdiction · observed role','action:evacuate':'Civilian evacuation · observed role'};
 return '<details class="game-action-symbols" data-key="game-action-symbols"><summary>Action & report symbols</summary><p>A symbol is a label, not an available order. Use the controls and their stated requirements.</p><ul>'+GAME_ART_ICONS.filter(a=>a.kind==='action').map(a=>'<li>'+gameArtIcon(a.id,22)+'<span>'+(roleLabels[a.id]||a.label)+'</span></li>').join('')+'</ul></details>';
}
