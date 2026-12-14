/** Rival lives are purposes for existing autonomous minds, never new inventories. */
export const RIVAL_LIFE_INTERVAL = 30;
export const RIVAL_LIFE_AGENDAS = Object.freeze([
 {id:'refuge',name:'Leave a living refuge',motive:"Leave living ground around the heart, enough to sustain the lives that wake there afterward.",success:"Feeding anatomy now stands in the refuge, supported by independent ecological knowledge. Other work can begin from that supplied foundation.",failure:"After the commitment is lost, attention turns to keeping a smaller home renewable.",sibling:{research:'cultivated_ecology',organ:'reef'},daughter:{research:'ecology',organ:'feeder'}},
 {id:'passage',name:'Find a second horizon',motive:"Prepare a second place where the body can physically wake, with authority over that place of its own.",success:"The separately held heart is ready. Departure can now lead to a place that belongs to the departing life.",failure:"The promised ground never became a home. Work turns instead to preserving the body that survived.",sibling:{research:'sovereignty',organ:null},daughter:{research:'propagation',organ:null}},
 {id:'memory',name:'Make room for another mind',motive:"Keep enough capacity to think, so a surviving life can remember its disagreements and honor its promises.",success:"Paid thinking tissue now operates within the continuing body, with independent coordination to use it.",failure:"The interruption has changed who will rely on whom. A smaller promise, backed by material, is the next work to attempt.",sibling:{research:'deep_cognition',organ:'deepcortex'},daughter:{research:'coordination',organ:'cortex'}},
].map(x=>Object.freeze({...x,sibling:Object.freeze(x.sibling),daughter:Object.freeze(x.daughter)})));
export const rivalAgenda = id => RIVAL_LIFE_AGENDAS.find(x=>x.id===id);
export const rivalNextAgenda = id => ({refuge:'memory',memory:'passage',passage:'refuge'})[id];

// Presentation-only names for the four regional patterns. Keeping this lookup
// here avoids an initialization cycle through campaign -> governance -> rivals.
export const RIVAL_REGIONAL_KNOWLEDGE = Object.freeze({delegation:'A thought that answers back',cartography:'The extent of a world',canopy:'A roof that breathes',continental:'Thought across a continent'});
