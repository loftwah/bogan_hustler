# Play the production build by computer

The supported game runs at [boganhustler.deanlofts.xyz](https://boganhustler.deanlofts.xyz/). Source lives on main. The Pages branch serves the output of `bun run build:custom` with a root path and the custom domain. Each deploy commit carries the full source revision. Match that revision, Pages build and the JavaScript and CSS bytes before reporting a live result.

## Repeat the journey

Use Bun for the game, Node for Playwright and a local Chrome installation. The replay used Playwright 1.65.0 with Chrome 159 and WebKit 27.2. If Playwright is already available, point PLAYWRIGHT_MODULE at its index.mjs. Otherwise install it outside the checkout. The script starts headless browsers, mutes media before playback and closes them on exit. It never opens a personal profile.

```sh
bun install --frozen-lockfile
bunx --no-install vitest run
bun run build:custom
bun run preview --host 127.0.0.1 --port 5296 --strictPort
```

Run the following from another terminal. Stop the preview with Ctrl+C when finished.

```sh
tools=$(mktemp -d)
bun add --cwd "$tools" playwright@1.65.0
export PLAYWRIGHT_MODULE="$tools/node_modules/playwright/index.mjs"
"$tools/node_modules/.bin/playwright" install webkit
node scripts/play.mjs http://127.0.0.1:5296/ > local.jsonl
node scripts/play.mjs https://boganhustler.deanlofts.xyz/ > live.jsonl
```

The trace is newline-delimited JSON. Each line gives viewport width, input or checkpoint, and the observed value. The game is in charge of valid actions. The replay reads the save to cross-check visible balances, cargo, location and day. It never sets a save, dispatches actions, injects inventory or opens debug mode. Draws of 0.97 and 0.0001 select quiet travel and early encounters respectively, subject to the game’s eligibility rules. The clock stays real. Prices can differ after dark.

## Shipped player controls

| Surface | Input and expected result |
| --- | --- |
| Opening and return | Fresh games open Market. A valid saved game opens Map with the saved inventory and stop. Dismiss the travel tip with Got it. A failed storage read presents Replace save with a new run. |
| Market | Open Choose quantity. Eleven units exceed the initial bag. Buy stays disabled with an explanation. Buy two, sell two, buy one, buy max and sell one. Filter to the bag, travel and sell all using the destination quote. Expand and collapse the local guide. |
| Bag and keyboard | Compare Show inventory with I. Close with the cross or I. Compare M with Market. Escape dismisses Run info. |
| Travel | The current stop is disabled. Across the two engines, visit every listed destination via its own button. Check location and day at each arrival. Restart after a closing trip where needed. |
| Run info | Switch to adult labels and back. Verify the family label disappears and returns. Exercise playback, pause, seek, previous and next track, shuffle, repeat, mute and volume while output stays silent. |
| Loan | Borrow and repay typed amounts, use all four quick loans and all four repayment fractions including Max. Verify cash and debt return to their starting values. |
| Gear | Buy storage, transport and a contact. Check the cost and new capacity. Later tiers use the same gated buttons. |
| Encounters | Select from the actions the game offers. Check the blocked choice in Kings Cross and take the exit. In Redfern complete the four move types, continue and check the following decision survives 4.25 seconds. The component test also covers closing the result with the cross. |
| Wollongong | Try both club actions, both appeal openings and both responses across engines. Reload and check the recorded outcomes. |
| Closing | Complete day 30, read the statement and choose Play Again. Verify a fresh bag, day and till. |

The trade fixture started with $1,000 and 0/10. Two Energy Drinks at $350 left $300 and 2/10. After selling them back and using the quick controls, one unit travelled to Redfern with $650. The night quote of $456 survived reload. Selling it left $1,106 and 0/10. No fee or event applied to that leg.

Before the fix, pressing Continue and travelling immediately could silently dismiss the next decision. The old result timer still fired after the component vanished. The regression opens the next encounter and waits out that timer before choosing.

This covers player actions on the web release. It does not exercise every random outcome, every product and gear tier combination, third-party footer destinations, debug controls, an existing service worker cache or physical devices. Keep [the replay](../scripts/play.mjs) and this table together when adding controls. [The control audit](https://github.com/loftwah/bogan_hustler/issues/23) holds the release evidence. [The RPG direction](https://github.com/loftwah/bogan_hustler/issues/24) has its own acceptance work.
