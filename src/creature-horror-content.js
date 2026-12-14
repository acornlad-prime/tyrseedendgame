/** Original body passages. Each group has one native-owner eligibility contract.
 * Variants attend to different aspects of that condition, never invent events. */
const groups = {
 cortex: [
 ['No childhood', 'The new folds have no childhood. They meet along wet seams, with nothing behind them but the work that made them.'],
 ['A place for thought', 'A landscape has acquired the architecture of thought. The folds are large enough to bury a human horizon, but size has given them no memories to bury.'],
 ['Unwritten tissue', 'The cortical mantle is not a crowd. Its grown tissue has no former names. There is something worse than finding strangers inside yourself: finding room.']],
 senses: [
 ['Receiving ground', 'The sensory mantle makes a receiving surface of the ground. An eye has an edge. This anatomy has a region.'],
 ['Wrong scale', 'The mature sensory folds do not resemble a face. Their scale makes the idea of a face seem like an accidental restriction.'],
 ['Without eyelids', 'The receiving anatomy lies across the continent without the shelter of a skull. There is no single pair of eyelids to close over it.']],
 predation: [
 ['A folded reach', 'The predatory mantle lies folded over its source ground. At this scale, the difference between a resting limb and a landscape is a future movement.'],
 ['The outside of a mouth', 'The mature capture tissue has an inside and an outside. Much of what was once called ground is now on the outside of a mouth.'],
 ['Waiting muscle', 'The grown hunting organ has the mass of a place and the arrangement of a muscle. It need not move for the old meaning of that place to be gone.']],
 circulation: [
 ['A basin with vessels', 'The mature circulation anatomy gives the ocean basin another shape beneath its familiar outline. The water is no longer the only thing here with channels.'],
 ['Buried plumbing', 'The circulation body is too large to hide, yet its own scale conceals it. A small section looks like terrain. Only the whole has the shape of an organ.'],
 ['No clean boundary', 'The supplied world required circulation tissue. Now that tissue occupies the world. There is no clean line where the habitat ends and the plumbing begins.']],
 developing: [
 ['Before the organ', 'Living material occupies the intended organ site, but the structure is unfinished. It is flesh before function, a demand that cannot yet answer for itself.'],
 ['Unclosed seams', 'The developing anatomy has not finished becoming its intended shape. The material is committed; usefulness remains on the other side of more work.'],
 ['The cost of becoming', 'The unfinished tissue has already made a claim on the body. Feeding it does not make it complete. It must survive the interval between being made and being useful.']],
 repair: [
 ['Younger than the wound', 'New repair tissue sits among older anatomy. The replacement is younger than the injury it must fill. The rest of the organ cannot lend it that missing age.'],
 ['Unequal flesh', 'The repair cohort and the surviving organ occupy the same place without being equally ready. A wound can be full of living matter and still be a wound.'],
 ['A second beginning', 'The paid repair has begun a small second beginning inside an older body. It brings no refund for the first tissue, and no shortcut through development.']],
 damaged: [
 ['The missing portion', 'The resident organ no longer fills its intended mass. Its design still describes a larger body, like a mold left around something that has shrunk away.'],
 ['Anatomical subtraction', 'Less living anatomy remains here than the organ was built to hold. The absence has a quantity, but a quantity does not grow edges back together.'],
 ['A smaller organ', 'The surviving tissue is still an organ. That is the cruelty of partial loss: the name remains large enough to conceal what is missing.']],
 scaffold: [
 ['The broken support', 'The mineral scaffold is damaged beneath the living anatomy. Flesh can cover a fracture without making the ground beneath it whole.'],
 ['An injury in stone', 'Part of this injury is stone, not flesh. The organ has made the support beneath it part of its own vulnerability.'],
 ['Beneath the wound', 'The scaffold account records damage below the tissue. Repairing the soft outline alone would leave the wound underneath.']],
 local: [
 ['Only keeping alive', 'This organ is set to local preservation. Its tissue remains, but its assigned work has narrowed to the minimum fact of not yet being lost.'],
 ['A place left running', 'The organ has been left in local care. The larger body has stopped asking it for integrated work. Keeping a place alive is not the same as reaching it.'],
 ['Life without the task', 'The anatomy remains committed to survival while its larger task is suspended. An organ can outlast the work for which it was grown.']],
 reclaim: [
 ['Eating the instrument', 'The organ is assigned to reclamation. What was built to do work has become material awaiting work upon itself.'],
 ['Reverse construction', 'Reclamation points the body inward. It will not run growth backward: some of what held a shape will never return as usable material.'],
 ['A cancelled shape', 'The organ still has living mass, but its assigned future is reserve. A useful shape has become something the body intends to take apart.']],
 disconnected: [
 ['The blank lobe', 'The body map still includes this cortical lobe. Your connected thought does not reach it. The blank has the shape of somewhere you were meant to be.'],
 ['Beyond the sentence', 'There is cortical tissue outside the connected command body. You cannot finish a thought by pretending that the missing route is a pause.'],
 ['No answer', 'The separated cortex still has a place on the map. You cannot put yourself there by looking at it. The silence has no readable contents.']],
 starving: [
 ['An empty organ pool', 'Living organ tissue remains beside an empty fuel pool. Its own mass does not count as a meal already paid for.'],
 ['The bill of flesh', 'The organ fuel is exhausted. The anatomy still occupies its place, turning survival into a demand with no local payment behind it.'],
 ['Hunger inside hunger', 'The organ built for the larger body has exhausted its dedicated fuel. Hunger has found an interior compartment of its own.']],
 anchor: [
 ['Rock with a purpose', 'The completed deep anchor has given local rock a bodily purpose. Ground once bore whatever stood upon it. This ground was remade to bear a particular pull.'],
 ['A buried attachment', 'The fixed scaffold reaches into the substrate. A mineral attachment holds the possibility of a muscle above it, without yet being that muscle.'],
 ['The ground is committed', 'The completed anchor cannot follow a moving body. Its prepared mass is fixed here: a piece of the landscape committed to anatomy.']],
 departure: [
 ['The carried portion', 'The lunar vessel has actually left Earth. Part of the material account is now between worlds, where an intention to arrive cannot sustain it.'],
 ['Beyond the shore', 'The departed lunar expedition carries finite flesh and fuel. Space offers no shoreline along which a starving vessel can graze.'],
 ['A costly separation', 'The lunar launch has been paid. Earth no longer holds that departing manifest, and the Moon has not received it merely because you chose a destination.']],
 arrival: [
 ['A second ground', 'Earth-made anatomy has crossed the interval and landed on the Moon. Flesh that began under one sky has reached ground without weather.'],
 ['The landing is flesh', 'The lunar landing has completed. The hull that carried the expedition became part of the landing body. What crossed the dark as a vessel became a place.'],
 ['No longer only distance', 'The Moon is no longer only a destination. The expedition arrived there. The dark between the worlds did not disappear; flesh crossed it.']],
 returned: [
 ['The returning limb', 'The outward hunting sortie returned to Earth. Its surviving tissue came back to its sources. Any tissue lost on the journey did not return as a promise.'],
 ['A smaller return', 'The outward hunt has finished its return journey. Surviving flesh has come back, but coming home is not a way of growing anything lost back into place.'],
 ['Back inside the account', 'The outward hunt has brought surviving anatomy back to Earth. Coming back ends the journey, not the cost of having gone.']],
 consumed: [
 ['Beyond a count', 'The people consumed here have not left an empty room within you. Behind the feeding surface there is no audience, only what the body has done.'],
 ['No passenger', 'The people consumed here did not become passengers. The names that preceded them end at the feeding surface; nothing beyond it turns when called.'],
 ['An irreversible verb', 'The people consumed here are not merely out of sight. There is no distance you could cross to find them on the other side of what happened.']],
 incorporated: [
 ['The end of separateness', 'Their independent lives ended in living neural tissue. The horror is that the tissue can continue without the separateness that once made each life a person.'],
 ['Not a room of voices', 'The incorporated people have become neural tissue. It is tempting to imagine a room full of voices inside it. There is no such room.'],
 ['The retained remainder', 'Neural material remained when those independent identities ended. Something living crossed that boundary, but a person did not cross it intact.']],
 artery: [
 ['Where the route narrowed', 'This artery lost structural tissue. At the time, a line on the body map could remain straight while the living route beneath it became less than it was.'],
 ['A road made vulnerable', 'This artery lost actual tissue. A connection grown from flesh acquired the kind of history no ordinary road needs to have.'],
 ['The missing wall', 'Structural mass was lost from this artery. At the moment of loss, its name and endpoints remained unchanged. The living wall did not.']],
 fieldHunger: [
 ['Empty at the edge', 'The field body has living tissue but no local fuel, and its operating support has fallen short. A distant reserve cannot feed this patch by being large.'],
 ['The unfed margin', 'The field fuel is exhausted. This part of the body has become a place where the need to eat exceeds the supplied ability to remain alive.'],
 ['A local famine', 'There is no fuel in this field holder. However large the whole body has become, this shortage is here, in the particular anatomy that must endure it.']],
};
export const CREATURE_HORROR_PASSAGES=Object.freeze(Object.entries(groups).flatMap(([trigger,items])=>items.map(([title,body],variant)=>Object.freeze({id:`creature-${trigger}-${variant+1}`,trigger,variant,title,body}))));
