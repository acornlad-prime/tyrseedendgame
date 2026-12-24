// Lives played from the first cell by following the opening's own choices, stopped at a moment worth checking.
import { act, createGame, getView, step } from '../../src/engine.js';
import { bodyMoment, originMoment } from '../../src/origin-moments.js';
import { microbialOriginView } from '../../src/microbial-origin.js';
const copy = s => JSON.parse(JSON.stringify(s));
export const firstHumanLife = () => live(s => s.event?.id === 'community-hunt');
/** The first feeding pocket has run out, and nobody has been harmed. */
export const eatenGroundLife = () => live((s, moment) => !s.event && moment?.id === 'spent');
function live(done, limitSeconds = 1800) {
  const s = createGame('hollow'); if (s.paused) act(s, 'pause');
  for (let i = 0; s.elapsed < limitSeconds; i++) {
    if (done(s)) return copy(s);
    if (s.event) act(s, 'choice', { id: s.event.id === 'community-hunt' ? 'withdraw' : s.event.choices[0].id });
    if (i % 24 === 0) {
      const grown = s.microbialOrigin.stage === 'emerged', moment = grown ? bodyMoment(s, getView(s, { includePlanning: false })) : originMoment(microbialOriginView(s));
      if (done(s, moment)) return copy(s);
      const next = moment?.choices.find(c => !c.reason && !c.current && c.advised !== false);
      if (next) act(s, next.action, next.payload);
    }
    step(s, .25);
  }
  throw Error('That moment never came');
}
