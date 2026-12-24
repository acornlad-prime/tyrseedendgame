// What the creature feels and what it can do about it, one moment at a time.
// Pure: reads the opening's view and returns words plus at most three choices.
// Every choice is an ordinary command with the engine's own cost and reason.
const kg = value => Number.isFinite(value) ? value : 0;
export const AIR_THIN = .62;     // oxygen factor below which an air-breathing body notices
export const WATER_FOUL = .6;    // waste factor below which the body is choking on itself
export const WATER_CLEAR = .68;   // rest ends well above the point where it was advised, so advice does not flicker

/** Share of clean-water feeding the current patch still allows. */
export function waterQuality(v) {
  const f = v?.rates?.ecologyFactors;
  if (!f) return 1;
  const oxygenFree = ['ferment', 'mixed'].includes(v.cellular?.metabolism);
  return Math.max(0, Math.min(1, (oxygenFree ? 1 : (f.oxygen ?? 1)) * (f.waste ?? 1)));
}
const choice = (label, text, action, payload, option = {}) => ({ label, text, action, payload, costKg: kg(option.costKg ?? option.cost), duration: option.duration || 0, reason: option.reason || '', after: option.fullPreview || null });
const byId = (list, id) => (list || []).find(o => o.id === id);

function waterAnswers(v) {
  const c = v.cellular, answers = [];
  const move = byId(c.patches, 'surface'), ferment = byId(c.metabolisms, 'ferment');
  if (c.metabolism !== 'ferment' && c.metabolism !== 'mixed' && ferment) answers.push(choice('Stop needing air', 'Learn to digest without it. You waste a quarter of every meal, but stale water no longer chokes you.', 'life-microbe-metabolism', { id: 'ferment' }, ferment));
  if (c.patch !== 'surface' && move) answers.push(choice('Follow the light', 'Crawl up to the running meltwater. Rich and clean, and out in the open, where other things feed too.', 'life-microbe-move', { id: 'surface' }, move));
  return answers;
}
// Rest only helps where still water can recover far enough, and only bodies that know how to rest can do it.
const canRest = v => (v.allocations || []).some(a => a.id === 'rest') && (v.cellular?.patch !== 'brine' || ['ferment', 'mixed'].includes(v.cellular?.metabolism));
const allocate = (label, text, id) => choice(label, text, 'life-microbe-allocation', { id });

/** `recommended: false` marks a standing preference, not something waiting on the player. */
export function originMoment(v) {
  if (!v || v.legacy || v.stage === 'emerged') return null;
  const next = v.options?.[0], grow = (label, text) => choice(label, text, 'life-microbe-start', { id: next.id }, next);
  if (v.job) return { id: 'growing', title: { thaw: 'It is getting warmer.', habitat: 'You spill over the edge.', tissue: 'You fold inward.', emerge: 'This place is too small for you.' }[v.job.id] || (v.job.id.startsWith('colony') ? 'You pull apart, and both halves are you.' : v.job.name), text: { thaw: 'Water gathers against you. Something inside remembers how to move.', tissue: 'Layer folds over layer. There will be an inside, and an outside.', emerge: 'Nothing here can hold the shape you are becoming.' }[v.job.id] || 'New tissue takes hold. You keep feeding while it grows.', progress: v.job.progress / v.job.duration, remaining: v.job.remaining, choices: v.allocation === 'rest' ? [allocate('Stir', 'You are too still to grow quickly. Eat again.', 'reserve')] : [] };
  if (v.stage === 'frozen') return { id: 'frozen', title: 'You are one cell, and it is cold.', text: 'It has been cold for longer than there have been people. Now there is a little warmth.', choices: [grow('Wake', 'Follow the warmth.')] };
  if (v.allocation === 'sense' && !v.surveyed) return { id: 'sensing', title: 'You hold still and taste the water.', text: 'There is more, past the edge of this droplet.', progress: Math.min(1, (v.economy?.sensedSeconds || 0) / 8), choices: [] };
  if (!v.surveyed) return { id: 'taste', title: 'Something touches you, and it is food.', text: 'You did not know you were hungry until now. There may be more nearby.', choices: [choice('Taste the water', 'Eat a little less for a moment to find where the food comes from.', 'life-microbe-sense', {})] };
  if (v.stage === 'cell') return { id: 'divide', title: 'One of you is not enough.', text: 'Divide. Choose where the rest of you will live.', choices: v.options.map(o => ({ ...choice({ thaw: 'Hide in the ice', marine: 'Follow the salt', station: 'Cling to the sample' }[o.routeId] || o.name, { thaw: 'Slow, sheltered, easy to feed.', marine: 'Richer water. A hungrier body.', station: 'Grow sooner, on glass that somebody touched.' }[o.routeId] || o.description, 'life-microbe-start', { id: o.id }, o) })) };
  const quality = waterQuality(v), net = kg(v.rates?.biomassRate), resting = v.allocation === 'rest', ready = next && !next.reason ? [growChoice(v, next)] : [];
  if (resting) return quality >= WATER_CLEAR
    ? { id: 'clear', title: 'The water runs clear again.', text: 'You have been still long enough. The hunger did not go anywhere.', choices: [...ready, allocate('Feed', 'Eat at full strength.', 'reserve'), allocate('Grow', 'Turn most of what you eat into more of you.', 'growth')] }
    : { id: 'resting', title: 'You lie still.', text: 'The water moves past and carries your waste away with it.', progress: quality / WATER_CLEAR, choices: [...ready, allocate('Feed anyway', 'The water is still foul.', 'reserve'), ...waterAnswers(v)].slice(0, 3) };
  // Older lives can keep an unusable crumb in a patch they have finished.
  const crumb = kg(next?.cost ?? next?.costKg) * 1e-9;
  if (kg(v.foodSource?.accessibleKg) <= crumb) return { id: 'empty', title: 'There is nothing left here.', text: 'You have eaten this place.', choices: [...ready, ...(v.cellular?.patches || []).filter(p => p.id !== v.cellular.patch && p.accessibleKg > crumb).map(p => choice(`Go to the ${{ shelter: 'shelter', brine: 'salt channel', surface: 'running water' }[p.id] || p.name}`, 'Food you have not touched.', 'life-microbe-move', { id: p.id }, p))].filter(Boolean).slice(0, 3) };
  const f = v.rates?.ecologyFactors || {}, breathes = !['ferment', 'mixed'].includes(v.cellular?.metabolism);
  const foul = (f.waste ?? 1) < WATER_FOUL, stale = foul || breathes && (f.oxygen ?? 1) < AIR_THIN, starving = net < 0 && kg(v.storedFoodKg) + net * 20 < 0;
  if (['habitat', 'tissue'].includes(v.stage) && stale) {
    const answers = waterAnswers(v).slice(0, 2), rest = allocate('Lie still', 'Free. Stop growing and let the water clear, then feed again.', 'rest'), still = canRest(v) ? [rest] : [];
    if (next && !next.reason) return { id: 'ready-stale', title: 'The water is foul, but you are ready.', text: 'You have enough. Become something larger before this place chokes you.', choices: [growChoice(v, next), ...still, ...answers.slice(0, 1)] };
    return foul
      ? { id: 'foul', title: 'You are lying in what you have eaten.', text: 'Your waste has nowhere to go. It is between you and the food.', choices: [...answers.filter(a => a.action === 'life-microbe-move'), ...still] }
      : { id: 'stale', title: 'You have eaten the air out of the water.', text: 'Food is still all around you. The more of you there is, the less each mouthful gives.', choices: [...answers, ...still] };
  }
  if (starving && (!next || next.reason)) return { id: 'costly', title: 'You cost more than you can eat.', text: 'There is too much of you for this much food.', choices: [...(v.allocation === 'growth' ? [allocate('Stop growing', 'Keep what you eat.', 'reserve')] : []), ...((v.allocations || []).some(a => a.id === 'rest') ? [allocate('Lie still', 'Free. Need almost nothing until you have stored enough.', 'rest')] : [])] };
  if (next && !next.reason) return { id: 'ready', title: 'You are ready to be more.', text: { colony: 'The film beyond this droplet is thick with food.', habitat: 'You are wide, and thin as breath. Thicken.', tissue: 'You are large enough to need a shape of your own.' }[v.stage] || '', choices: [growChoice(v, next)] };
  const lacksBody = next?.support && next.support.have < next.support.need;
  return { id: 'feeding', recommended: lacksBody && v.allocation !== 'growth' || !lacksBody && v.allocation === 'growth', title: { colony: 'You are many, and all of you are hungry.', habitat: 'You cover everything you can reach.', tissue: 'You could be seen now, if anyone looked.' }[v.stage] || 'You feed.', text: lacksBody ? 'You need more body before you can thicken.' : 'Store enough food to become something larger.', choices: [['Store food', 'Keep most of what you eat for what comes next.', 'reserve'], ['Grow', 'Turn most of what you eat into more of you.', 'growth']].map(([label, words, id]) => ({ ...allocate(label, words, id), current: v.allocation === id, advised: v.allocation !== id && (id === 'growth') === !!lacksBody })) };
}
function growChoice(v, next) {
  return choice({ habitat: 'Spread into the film', tissue: 'Thicken', emerge: 'Take shape' }[next.id] || next.name, { habitat: 'Leave the droplet behind.', tissue: 'Stop being a film. Become a body.', emerge: 'Stop being many. Become one creature.' }[next.id] || '', 'life-microbe-start', { id: next.id }, next);
}

const MEAT_KG = 45;
const PLACE = { fissure: 'crack in the ice', carcass: 'dead thing in the ice', meltwater: 'running water', brine: 'still salt water', borehole: 'warm hole', waste: 'pipe', shore: 'sea' };
const SCENT = { fissure: 'Follow the cold', carcass: 'Follow the old smell', meltwater: 'Follow the trickling', brine: 'Follow the salt', borehole: 'Follow the warmth', waste: 'Follow the strange taste', shore: 'Follow the tide' };
const PLACE_TEXT = { fissure: 'Narrow, cold, and nobody goes there.', carcass: 'It was large once. It has kept.', meltwater: 'Fast and clean, and it runs past the station.', brine: 'Thick with old food. No air.', borehole: 'They made it. They come back to it.', waste: 'Everything they throw away.', shore: 'Small living things, and a long way out.' };
/** The same voice after emergence, until the wider campaign takes over. */
export function bodyMoment(state, view) {
  const site = state.sites?.find(s => s.id === state.selectedSite), m = state.microbialOrigin;
  if (!site?.owned || !m || m.legacy || m.stage !== 'emerged' || m.siteId !== site.id || (state.campaign?.act || 1) > 1) return null;
  const organs = site.organs || {}, food = kg(site.biomass), hunts = view?.communityHunting, local = view?.localHabitat;
  const project = (state.projects || []).find(p => p.siteId === site.id && p.kind === 'build');
  const organ = (id, label, text) => { const o = (view?.organs || []).find(x => x.id === id); return o && { ...choice(label, text, 'build', { id, siteId: site.id }, { costKg: o.cost, duration: o.duration, reason: o.disabledReason }) }; };
  const hunt = (row, label, text, caseId) => choice(label, text, 'community-hunt', { id: row.id, caseId }, row);
  const out = (id, title, text, choices, extra = {}) => ({ id, title, text, choices: choices.filter(Boolean).slice(0, 3), ...(hiding ? { alert: hiding } : {}), ...extra });
  let hiding = '';
  const held = hunts?.cases?.find(c => c.bodySiteId === site.id && !c.external && c.outcome === 'captured' && (c.custodyStatus ?? 'held') === 'held');
  const flow = local?.siteId === site.id ? local.flow : null, fill = flow?.gutCapacityKg > 0 ? flow.heldKg / flow.gutCapacityKg : 0;
  // A community that found this body sends real people on foot, and they can take it.
  const squad = (state.forces?.operations || []).find(o => o.communityRoute && o.targetId === site.id && ['moving', 'fighting'].includes(o.status));
  if (squad) {
    const jobs = (state.projects || []).filter(p => p.siteId === site.id), bracing = jobs.some(p => p.kind === 'defend'), braced = state.defenseBoost > 0 && state.defenseSiteId === site.id;
    const arms = organs.feeder || 0, fighting = squad.status === 'fighting', cut = Math.round(100 * squad.progress / squad.duration);
    const hold = braced ? 'You are clenched around the ice. They cannot shift you.' : bracing ? 'You are drawing yourself tight.' : arms ? `You have ${arms === 1 ? 'one tendril' : arms + ' tendrils'} to hold on with.` : 'You have nothing to hold on with.';
    return out('found', fighting ? 'They are cutting you out.' : 'These footsteps are not lost.', `${fighting ? braced ? `They got ${cut}% of the way through.` : `They are ${cut}% of the way through, and they carry off what they cut.` : 'They know where you are, and they brought tools.'} ${hold}`, [
      !braced && !bracing && choice('Brace', 'Clench everything you have around the ice for three minutes.', 'defend', { siteId: site.id }, { costKg: 40, duration: 25, reason: view.braceReason || '' }),
      arms < 4 && !bracing && !jobs.some(p => p.kind === 'build' && p.target === 'feeder') && organ('feeder', 'Grow another tendril', 'One more arm to hold on with.')], fighting ? {} : { remaining: hunts?.armedResponses?.find(r => r.operationId === squad.id)?.remaining });
  }
  const beaten = (hunts?.armedResponses || []).find(r => r.bodySiteId === site.id && state.elapsed - r.at < 300 && (state.forces?.operations || []).some(o => o.id === r.operationId && o.status === 'lost'));
  if (beaten) hiding = `The ones who came to cut you out have stopped moving. ${(state.forces.operations.find(o => o.id === beaten.operationId)?.progress || 0) > 5 ? 'They took some of you first.' : 'You are still here.'}`;
  const hunted = hunts?.cases?.find(c => c.bodySiteId === site.id && !c.locationKnown && ['search', 'report'].includes(c.status) && c.missing > 0), trail = hunted ? kg(hunted.evidence?.feeding) + kg(hunted.evidence?.residue) : 0;
  const due = kg(state.communityHunting?.cases?.find(c => c.id === hunted?.id)?.reportRemaining);
  // The first meal gets its moment: the search has not started yet.
  const savouring = hunted?.status === 'report' && fill > 1.2;
  if (savouring) hiding = `Somebody will be missed in ${Math.ceil(due)} s.`;
  if (hunted && trail > 3.5 && !held && !savouring) {
    const act = id => hunted.actions?.find(a => a.id === id), bury = act('purge'), decoy = act('decoy');
    return out('hunted', hunted.status === 'report' ? 'Somebody has noticed.' : 'They are looking for the one who did not come back.', `The marks you left lead straight here. ${trail > 12 ? 'A child could follow them.' : trail > 7 ? 'They are still easy to follow.' : 'They are nearly gone.'}`, [
      bury && hunt(bury, 'Bury the marks', 'Pull the ground over what is left. It may take more than once.', hunted.id),
      decoy && hunted.status === 'search' && !hunted.decoy && hunt(decoy, 'Leave a false trail', 'Sixty more seconds before they are done looking.', hunted.id),
      state.stance !== 'conceal' && choice('Feed quietly', 'Eat less, and leave less behind.', 'stance', { id: 'conceal' })], { remaining: hunted.status === 'search' ? hunted.searchRemaining : due });
  }
  if (held) {
    const home = held.rescueOptions?.[0], eat = held.actions?.find(a => a.id === 'process');
    return out('held', 'It is alive, and warm, and inside you.', 'It has stopped shouting. You can feel its heart. It is much faster than yours.', [
      choice('Digest it', `About ${MEAT_KG * (held.count || 1)} kg. It will not feel like anything for long.`, 'community-hunt', { id: 'process', caseId: held.id }, { reason: eat?.reason }),
      home && choice('Let it go', 'It will walk home, and it will talk.', home.action || 'community-hunt', home.payload || { id: 'release', caseId: held.id }, { reason: home.reason })]);
  }
  if (project) return out('growing', { feeder: 'You reach into the ground.', senses: 'Part of you is learning to listen.', cortex: 'Something folds, and folds again.', shell: 'Your skin begins to harden.', collector: 'Something opens toward the light.' }[project.target] || project.name, organs.feeder ? 'You go on feeding while it takes hold.' : 'Something pushes outward, feeling for the ground.', [], { progress: project.progress / project.duration, remaining: project.duration - project.progress });
  if (!organs.feeder) return out('empty-body', 'You have a body now. It is small, and it is empty.', 'Under you there is wet ground, and the ground is full of old life.', [organ('feeder', 'Grow tendrils', 'Reach into the ground and drink.')]);
  const lining = local?.actions?.find(a => a.kind === 'organ' && a.id === 'digestion');
  const gut = lining && choice('Grow more gut', 'Digest faster, and hold more.', 'local-habitat', { kind: 'organ', id: 'digestion', siteId: site.id }, lining);
  if (local?.job) return out('growing', local.job.kind === 'survey' ? 'You feel your way along the ice.' : local.job.kind === 'connect' ? 'You reach toward it.' : local.job.id === 'digestion' ? 'Your gut grows deeper.' : local.job.name || 'New lining takes hold.', ['survey', 'connect'].includes(local.job.kind) ? 'It is dark, and a long way for something your size.' : 'Your insides rearrange themselves.', [], { progress: local.job.duration ? 1 - (local.job.remaining ?? 0) / local.job.duration : null, remaining: local.job.remaining });
  // What would help a body that wants to eat more depends on what is stopping it.
  const flush = flow?.wasteMultiplier < .6 && local.nodes?.find(n => n.active)?.actions?.find(a => a.kind === 'flush' && !a.reason);
  const cleanse = flush && choice('Flush yourself clean', 'Your own waste is slowing you. Digest faster at once, and send the smell downstream.', 'local-habitat', { kind: 'flush', id: flush.id, siteId: site.id }, flush);
  const more = () => fill > .85 && (local?.body?.digestion || 0) < 3 && gut ? gut : organ('feeder', 'Grow more tendrils', fill > .85 ? 'More arms to hold on with. Your gut is already full.' : 'Eat faster, and leave more of a trail.');
  // The pocket under a new body is small. Finding the next one is how it learns there is a world.
  const places = local?.nodes || [], here = places.filter(n => n.active), left = here.reduce((sum, n) => sum + kg(n.remainingKg), 0);
  const reach = places.flatMap(n => (n.actions || []).filter(a => !n.active && (a.kind === 'select' && n.connected && n.remainingKg > 1 || a.kind === 'connect' && !n.connected && n.remainingKg > 1 || a.kind === 'survey') && (!a.reason || a.reason.startsWith('Needs')))).sort((a, b) => ['select', 'connect', 'survey'].indexOf(a.kind) - ['select', 'connect', 'survey'].indexOf(b.kind) || a.costKg - b.costKg)
    .map(a => choice({ select: `Feed from the ${PLACE[a.id] || 'new place'}`, connect: `Reach the ${PLACE[a.id] || 'new place'}`, survey: SCENT[a.id] || 'Follow a taste in the ice' }[a.kind], { select: 'You are already there. Drink.', connect: PLACE_TEXT[a.id] || 'Food you have not touched.', survey: 'It is coming from somewhere. Find out where.' }[a.kind], 'local-habitat', { kind: a.kind, id: a.id, siteId: site.id }, a));
  if (here.length && left < 1 && reach.length && fill <= 1.2) return out('spent', 'You have eaten the ground.', 'There is nothing left in this pocket. There are others.', reach);
  if (fill > 1.2) return out('feast', 'You are full. For the first time, you are full.', 'It lasts a little while. Then, slowly, you begin to want it again.', [gut, organs.senses ? organ('cortex', 'Begin to remember', 'Keep this. Keep how it felt.') : organ('senses', 'Learn to listen', 'Know when the next one is coming.')]);
  if (fill > .85 && !(local.body?.digestion > 0) && !organs.senses) return out('full', 'You swallow faster than you can digest.', 'The ground keeps giving. There is nowhere to put it.', [gut, organ('senses', 'Learn to listen', hunts?.cases?.some(c => c.outcome) ? 'Hear the next one coming.' : 'Something is moving above you. Find out what.')]);
  if (hunted && hunted.status === 'search') hiding = `They are still searching. Nothing leads here. ${Math.ceil(hunted.searchRemaining)} s.`;
  const met = hunts?.cases?.some(c => c.outcome);
  if (!organs.senses) return out('deaf', met ? 'More of them will come.' : 'Something moves above you, and stops, and moves again.', met ? 'You will not hear them until they are here.' : 'You feel it through the ground. You do not know what it is.', [organ('senses', 'Learn to listen', met ? 'Hear them coming. Find out where they walk.' : 'Tell footsteps from settling ice. Know who is coming.'), cleanse, more()]);
  const open = hunts?.opportunity;
  if (open && open.bodySiteId === site.id && open.status === 'opportunity') {
    const row = id => open.actions?.find(a => a.id === id), who = open.count === 1 ? 'One of them' : `${open.count} of them`, near = hiding || `About ${Math.max(1, Math.ceil(open.remaining))} s before ${open.count === 1 ? 'it gets' : 'they get'} here.`;
    const late = (r, words) => r.duration > open.remaining ? 'There may not be time to finish this.' : words;
    if (open.preparation) return out('preparing', open.preparation.kind === 'observe' ? 'You listen to how it walks.' : 'You hollow out the ground under the path.', 'It does not know you are here.', [], { progress: null, remaining: open.preparation.remaining, alert: near });
    if (open.method) return out('waiting', 'The ground is ready. You wait.', `${who} will come this way soon.`, [cleanse, more()], { alert: near });
    return open.observed
      ? out('route-known', `${who} ${open.count === 1 ? 'walks' : 'walk'} the same way every time.`, 'You know where the feet will fall.', [row('ambush') && hunt(row('ambush'), 'Open the ground beneath', late(row('ambush'), 'A quiet place to hold them. Few marks left behind.'), open.caseId), row('direct') && hunt(row('direct'), 'Brace to strike', late(row('direct'), 'Fast and strong, and easy to find afterwards.'), open.caseId), more()], { alert: near })
      : out('footsteps', `Footsteps. ${who} ${open.count === 1 ? 'is' : 'are'} following your trail.`, 'It is warm. You can feel how warm it is from here.', [row('observe') && hunt(row('observe'), 'Listen to its route', 'Learn where it steps. Nobody is harmed.', open.caseId), cleanse, more()], { alert: near });
  }
  if (!organs.cortex) return out('dim', 'You feel everything, and keep none of it.', 'Every sensation is the first one.', [organ('cortex', 'Begin to remember', 'Fold the signals back on themselves. Think.'), cleanse, more()]);
  return out('awake', 'You remember yesterday.', 'You can want things that are not here. Patterns shows what you could learn. Territory shows where you could go.', [cleanse, more(), organ('collector', 'Open to the sky', 'Drink light. Be seen from far away.')]);
}
