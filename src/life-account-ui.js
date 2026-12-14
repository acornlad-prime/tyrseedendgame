const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const amount = m => m.value === null || m.value === undefined ? 'Unknown' : `${Number(m.value).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${m.unit}`;
const descriptions = {
  losses: ['Recorded resident deaths', 'Includes consumption and other recorded destruction.'],
  consumed: ['People consumed · recorded', 'Lives taken for food.'],
  unified: ['People unified into one mind · recorded', 'Irreversible loss of individual autonomy, distinct from death or living beside you.'],
  converted: ['People incorporated over this life · recorded', 'Counts incorporation events, including people who later died.'],
  'converted-current': ['Incorporated residents alive', 'Includes residents whose support is interrupted.'],
  'converted-losses': ['Incorporated residents lost', 'Already included in recorded deaths.'],
  'converted-moves': ['Incorporated residents relocated', 'Counts moves; these survivors remain alive.'],
  evacuations: ['Civilian evacuations completed', 'Counts journeys, not unique people.'],
  'recovered-food': ['Food recovered from people', 'Material actually received from completed feeding.'],
  'local-processed': ['Local ground digested', 'Material processed by your local feeding tissue.'],
  'front-processed': ['Ground digested on distant fronts', 'Material processed beyond your named holdings.'],
  'conversion-input': ['Material used to transform ground', 'Part of the processed material, not an extra reserve.'],
  'swarm-yield': ['Local harvest received', 'Material delivered to your local reserves.'],
  cargo: ['Cargo brought home from fronts', 'Includes harvests and goods contributed by communities.'],
  strip: ['Material taken by strip-harvesting', 'Only ground actually processed.'],
  'dominion-withdrawal': ['Stock taken during Dominion destruction', 'Includes reserved material lost before processing.'],
  'alien-area': ['Alien ground · surveyed', 'Known land and sea surface transformed into alien cover.'],
  'native-loss': ['Native habitat lost · surveyed', 'Known habitat loss; unexplored areas remain unknown.'],
  'front-bodies': ['Expedition bodies lost', 'Body mass destroyed, measured in kg, not a count of lives.'],
  'front-supplies': ['Expedition body supplies lost', 'Carried food and supplies lost with expedition bodies.'],
  operations: ['Military body and supply losses', 'Combined material losses in your recorded force operations.'],
  arrears: ['Tribute still owed', 'Unpaid obligations, not food in your reserves.'],
};
const wording = m => descriptions[m.id] || [m.label, ''];
const metrics = v => v.groups.flatMap(g => g.metrics);
const primary = ['consumed', 'unified', 'converted-current', 'recovered-food', 'front-bodies', 'alien-area', 'native-loss'];
/** Concise standalone summary suitable for the Chronicle; no source identifiers. */
export function lifeAccountChronicleSummary(view) {
  const v = view?.lifeAccount || view; if (!v?.available || !v.groups) return '';
  const all = metrics(v);
  return `<ul class="life-account-summary">${primary.map(id => all.find(m => m.id === id)).filter(Boolean).map(m => {
    const [label, explanation] = wording(m);
    return `<li><strong>${escape(label)}:</strong> ${escape(amount(m))}<p class="governance-note">${escape(explanation)}</p></li>`;
  }).join('')}</ul>`;
}
/** Render once in the Chronicle. Rendering and summary selection are read-only. */
export function lifeAccountPanel(s, view) {
  const v = view?.lifeAccount || view; if (!v?.available || !v.groups) return '';
  const row = m => { const [label, explanation] = wording(m); return `<li><strong>${escape(label)}:</strong> ${escape(amount(m))}${explanation ? `<p class="governance-note">${escape(explanation)}</p>` : ''}</li>`; };
  const evidence = metrics(v).map(m => `<li><strong>${escape(wording(m)[0])}</strong>${m.note ? `<p>${escape(m.note)}</p>` : ''}<span class="governance-note">Source: ${escape(m.source)}</span></li>`).join('');
  return `<section class="panel" data-key="life-account"><div class="section-label">The account of this life</div><h3>What your life has changed</h3>${lifeAccountChronicleSummary(v)}<details data-key="life-account-details"><summary>More about people, feeding and the world</summary>${v.groups.map(g => `<details data-key="life-account-${escape(g.id)}"><summary>${escape(g.title)}</summary><ul>${g.metrics.map(row).join('')}</ul></details>`).join('')}</details><details data-key="life-account-evidence"><summary>How these figures are counted</summary><p>${escape(v.coverage)}</p><p>${v.recordingStartedAt === null ? 'This life has no separate record of individual population outcomes yet. Unknown figures are not treated as zero.' : `The detailed population record starts ${escape(v.recordingStartedAt)} seconds into this life and contains ${escape(v.receiptCount)} events. Earlier events may be missing.`}</p><ul>${evidence}</ul></details></section>`;
}
