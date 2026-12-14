Yes. Having played it through and looked at what we just shipped, my biggest thought is that the next pass should be **less about adding more panels and more about making the organism’s decisions and their consequences easier to see**. We’ve added a lot of useful information; now we need to make it easier to read at a glance and make the late game feel less administrative.

**1. Put the decision first, the accounting second**

The game often has the right information, but it asks you to assemble the answer from several paragraphs. I’d make the top of each region answer three questions:

- What is stopping me?
- What have I already paid for that is progressing?
- What can I do next?

For example:

**North Pacific · Feeding stopped**\
“Your held food source is exhausted. More remains beyond your controlled ground.”\
“Combat brood is already developing.”\
**Review expansion** · Inspect brood

Then the detailed balances and calculations sit underneath. This would reorganize the existing Operations view rather than adding yet another dashboard.

**2. Make the order button tell you what it does**

There’s a concrete issue still in the current interface: a generic “Commit this order” can appear before some of the action-specific consequences. I’d put the outcome and critical costs above the button, then name the button for the action:

**Capture 12,000 residents**\
“They remain alive in custody. Processing requires a separate decision.”\
Cost and assigned forces → **Assign capture duty**

A processing order should say plainly that it kills the captives. An assault should say what territory is targeted and what will remain afterward. Same review, fewer surprises, no extra confirmation click.

**3. Reduce the wall of technical language**

Some of the new explanations are accurate but read like engineering notes: “native owner,” “conditional component,” and long paragraphs explaining what a number is not. Keep the interesting biological terms, but move calculation details behind “How this works.”

For example:

- “Paid future capacity is not current attention” → **Developing: unavailable until mature and supplied.**
- “Additional secured area needed…” → **Secure another 400 km² to finish feeding here.**
- “Native owner has not returned a fuel breakdown” → **Fuel cost unavailable until this prerequisite is met.**

The exact figures should still be available. The default view just shouldn’t make the player parse the implementation.

**4. Separate ‘paid for,’ ‘built,’ and ‘working’ visually**

This caused real confusion in the playthrough. I’d give organs and arteries a compact two-part progress display:

- **Construction:** work completed / remaining; what shares the queue.
- **Biological development:** mature or time remaining.
- Then a clear status: **Working**, **Waiting for fuel**, **Disconnected**, or **Insufficient attention**.

A cortex can be mature but only 40% functional. That should look like a distinct condition, not like a mysterious failed purchase. Also show “already paid” prominently so the player doesn’t buy a replacement for something merely waiting on work.

**5. Turn the existing work list into a priority list**

Operations already shows much of what remains. I’d add filters or group its existing entries into:

- **Needs your decision**
- **Already progressing**
- **Blocked**
- **Needs reconnaissance**

Each entry should take you to the exact next action, with the region and site still visible. Keep named sites, broad regional populations and protected identities labeled separately: those accounts can overlap, so a single impressive-looking “Earth 98% consumed” bar could be actively misleading.

**6. Show the consequences of commitments before the bottleneck hits**

The new previews show immediate costs, but I’d add a forecast for **already-paid projects coming online**. A player could see, for example: “When the Atlantic cortex and two arteries mature, projected attention demand rises above current capacity.” Then compare the real options: reconnect an existing cortex, build more, or hold some work.

That’s a more interesting decision than discovering afterward that a bunch of regions have stalled. It needs to be labeled as a projection, with assumptions visible, because future supply and damage can change it.

**7. Make expansion feel less like repeating the same recipe**

The continent loop has a good physical logic: arrive, establish a working body, feed it, build support and cognition, mature, then spread. But doing every step manually for every continent starts to feel like setting up the same factory over and over.

I’d let the player define an **intent** using the existing staged work: “Establish a feeding foothold here,” with an upfront view of known costs and a stop when it needs a new decision, encounters resistance or runs short. The organism still has to physically travel, pay, grow and survive. The difference is that the player is choosing the objective and responding to problems, not repeatedly telling it the obvious next step.

I’d also look at allowing the existing regional cleanup coordinator to operate in a secured region while organized resistance survives elsewhere. Right now it has a global resistance gate. That would be a deliberate rules change, tested to ensure it can’t skip local fighting, protected decisions or real costs.

**8. Give the final act a changing strategic problem**

The 140-game-minute cleanup tail was longer than the final hunt and integration combined. Some of that should shrink through the cleanup changes we shipped, but I’d go further: make the last act about **competing priorities**, not simply finding the last pockets.

For example, as the organism prepares its departure, it might have to choose how much attention and biomass to devote to:

- Completing the departing organism.
- Holding vulnerable arteries and organs together.
- Suppressing organized human holdouts or intercepting an evacuation.
- Consuming valuable remaining populations or industrial sites.

Those choices should change the condition and capabilities of what leaves Earth, as well as what happens to people left behind. The key is a few substantial pressures with visible consequences, not four more checklists.

**9. Make the horror come from the systems the player is already using**

The game already models physical transformation, human outcomes, different hunt tactics and absorbed minds. I’d bring those to the surface more often rather than bolt on an unrelated horror meter.

Examples: a shipping route falls silent after the coastline is incorporated; an absorbed engineer’s knowledge makes a route easier but their memories intrude; a city remains physically recognizable as its roads become vascular channels. Let the player see the connection between an order, what happened to a place, and what the organism gained. Human news and unrelated events should continue too, so the world feels like it existed before and beyond the player.

**10. Measure pacing in decisions, not just minutes**

I wouldn’t simply halve construction and travel times. Some waits reflect meaningful logistics; others are time spent discovering that a queue is blocked or issuing repetitive cleanup orders.

For each phase I’d measure: how long until the next meaningful choice, how many clicks are repeated setup, how often the player is waiting on a hidden constraint, and whether a setback creates a new decision or just more waiting. Then test the same saved segments before and after changes. That tells us whether the game is actually more engaging, not merely faster.

**My priority order:** first the decision-first screen, action-specific reviews and plain language; then commitment forecasts and staged expansion; then redesign the endgame around competing pressures. The first group makes the current game easier to understand. The last group is the larger design change that could make it substantially more memorable.

'

- “Paid future capacity is not current attention” → **Developing: unavailable until mature and supplied.' overall, make the language less dory/chatgpt and more humanlike. a voice, not the gpt voice. do not do overly technical, with reservations every other sentance. look at an author who might fit this kinda thing for a style to ape if you want. yes on everything else, go for it**
