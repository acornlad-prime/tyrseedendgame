# The Long Hunger

A browser strategy game. You start as one frozen cell under Antarctica in 2040, feed, grow a body, and spread.

> **Status: early and unfinished.** This is a work in progress, not a finished game. You can open it and
> play from the first cell, but pacing, guidance and balance still need a lot of work, and later stages are
> rough. It is public so development can happen in the open.

[Open the current build](https://acornlad-prime.github.io/tyrseedendgame/) · [Design](docs/DESIGN.md) · [Release history](docs/RELEASE-HISTORY.md)

## What is supported

The supported campaign is the devouring swarm: thaw, become a colony, grow organs, take territory, and meet the human response.

Older cooperative, political and lineage routes are still in the game under **Lesser paths**, switched off by default. They are kept so old saves still work and are not being developed. Older documents in `docs/` often describe them as main features.

## Play

Press **Begin this life** and wake up. The creature on screen is you; the choices under it are what you can do right now, with what each one costs. Food pays for growth, and your body is not spendable food. New screens appear as your body earns them, and **Look closer** opens the full detail behind any moment.

The first ten minutes or so take you from one cell to a body in the ground, and then somebody comes to look. What you leave behind afterwards can be followed.

- **Organism**: grow and manage bodies
- **Territory**: places, local conditions and movement
- **Earth**: the regional map
- **Operations**: direct forces and campaigns
- **Patterns**: discoveries
- **Human front**: what people know and how they respond
- **Transport**: vessels, cargo and routes
- **Chronicle**: what has happened, and world news

### Controls

- Space: pause or resume
- F: feed
- 1 / 2 / 3: select 1× / 3× / 10× speed
- Arrow beside the speed controls: advance to the next decision, completion, arrival or five simulated minutes
- Selected-project waiting: advance across routine activity until the selected work completes, stops or an important event interrupts; including fleet, regional and federation work
- Settings: save, export/import, sound and accessibility

Decisions and Settings pause the world. Sound cues and the living soundscape are separately optional and off by default. Closing the game stops time; there is no offline production or wall-clock catch-up.

## Saves

Saves live in your browser, under the key `the-long-hunger:v1`, and belong to the site address. Export a memory from Settings before clearing browser data or changing browser. The game is changing quickly, so keep an export of any life you care about.

If a save cannot be loaded, the game keeps the original contents, pauses, and offers to export it, import another, or start a new life.

## Develop

Needs Node.js 22 or later. The game has no runtime dependencies.

```sh
npm ci
npm run dev        # local server, prints its address
npm run build      # production files in dist/
npm run test:ci    # unit and behavior tests
npm run check:repo # file size and evidence-dump guard
```

`npm run test:ci` skips the files listed in `tests/QUARANTINE.txt`. Those tests already failed on v0.77.0, and each needs repairing, rewriting or deleting. A green run does not cover them.

Browser and accessibility checks open every screen at desktop and phone widths, play the opening, use paid actions, load old saves and run axe:

```sh
npm install --no-save --package-lock=false playwright@1.56.1 axe-core@4.10.3
npx playwright install chromium
npm run build
npm run test:browser
```

They show that screens work and are accessible to automated checks. They do not show that the campaign is balanced, enjoyable or finishable.

Every pull request runs all of these. A push to `main` deploys only if they pass.
