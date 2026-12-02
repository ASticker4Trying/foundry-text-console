# Foundry Text Console

A screen-reader-first text console for [Foundry VTT](https://foundryvtt.com/).
It runs a full Dungeons & Dragons 5e game — character sheets, combat, spells,
loot, travel, the works — from plain, accessible web pages, alongside the
visual Foundry table. Sighted players keep the full map, lighting, and
effects; anyone who prefers (or needs) text gets everything in words.

This console was built by a blind Dungeon Master for his own table, and it is
the real thing: it has run a Curse of Strahd campaign, remote players and all.
The out-of-the-box flavor is Barovian — a dread meter, a Tarokka reading,
Strahd himself — but the machinery is a general dnd5e table console.

## What you get

- **Player sheets that do everything**: attacks, spells, rests, inventory,
  coins, death saves, a character maker with a guided wizard, multiple
  characters per player, sheet export (PDF, Word, braille .brf).
- **A DM cockpit**: every combatant's HP, conditions, concentration, and
  inspiration on one page; mass damage/heal/conditions; one-tap creature
  turns (the runner moves, attacks, and applies riders like paralysis and
  Strength drain); scene presets, breaks, a pause (X-card) any player can
  call.
- **The table around the game**: whispers (DM and player-to-player), letters,
  handouts, polls, a campfire board, downtime, quests, a session journal that
  writes itself, and a doorbell that tells the DM what happened while they
  were away.
- **Flavor that earns its keep**: fortunes, titles the DM grants, last words
  recorded when a character falls, a luck ledger that names the table's
  hottest and most cursed dice, and a tavern dice game played for real gold.
- **The story, kept**: a beat-by-beat campaign road that bends around the
  Tarokka reading, a searchable Tome of everything the table has journaled,
  and story scheme clocks ticking behind the screen.
- **A JSON API for companion apps**: valley state, the doorbell, beats,
  inbox, whispers, letters, the tarokka stage, encounter spawning, roll
  requests and secret rolls — everything a native DM app needs, behind the
  DM's own key.

## How it works

Three pieces:

1. **Foundry VTT** — the game itself, exactly as usual.
2. **The bridge** (`bridge-client.js`) — a headless Chrome that signs in to
   Foundry as a dedicated assistant-GM user and does the console's hands:
   rolling dice, moving tokens, applying damage. It listens only on
   localhost, behind a private API key.
3. **The console** (`console-server.js`) — the web pages. Every person gets a
   personal link; a player link opens only that player's characters, the DM
   link opens everything.

Twelve optional Foundry modules (in `modules/`) mirror console state inside
Foundry — turn banners and chimes, atmosphere, the loot panel, the Tarokka
reading on every screen, procedural ambience that follows the console's
weather and clock, crit and kill cinematics, sealed-letter reveals, a party
banner, bestiary reveal cards, token celebrations when the console applauds
a player, and mist trails behind moving tokens. The console works without
them; they're the polish. The console pages play the same ambience too, and
the console keeps a doorbell log of table activity — letters, votes, new
characters, and player arrivals — on the DM's Doorbell page.

## Requirements

- A Foundry VTT license and a world using the **dnd5e** system (built and
  tested against Foundry v14 and dnd5e 6.1).
- Node.js 18 or newer.
- Google Chrome or Chromium (the bridge drives it via puppeteer-core).
- Your own copy of any adventure you run. **This package contains no game
  data** — no adventure text, no stat blocks, no maps.

## Install

1. Unzip (or clone) this folder somewhere permanent.
2. `npm install`
3. `node setup.js` — answer four questions; it creates your secret files and
   prints your DM and guest links.
4. In Foundry: create the bridge user (the name you gave setup) with the
   **Gamemaster** role, set its password, and put that password in
   `foundry-gm-password.txt` as the file's only content.
5. Copy the twelve folders in `modules/` into your Foundry `Data/modules`
   folder and enable all ten in your world (Settings → Manage Modules).
6. Start your Foundry world, then:
   - `node bridge-client.js`
   - `node console-server.js`
7. Open your DM console link. Use **Player links** in the DM console to mint
   each player's personal link, and hand the guest link to anyone new — it
   opens the character maker and mints their own link when they finish.

Keep the bridge and console running while you play (any process manager, a
scheduled task, or just two terminal windows).

## Security — read this part

- **The bridge holds full GM power.** That is how the console works: it can
  do anything a Gamemaster can do in your world. It listens only on
  localhost (port 30001 by default) and requires the API key in
  `foundry-api-key.txt`. **Never expose the bridge port to the internet**,
  never port-forward it, and keep the key file private.
- **Console links are bearer credentials.** Anyone who has a player link is
  that player; the DM link is the whole table. Treat links like passwords,
  and if one leaks, regenerate it from the Player links page — the old one
  dies instantly.
- **Remote players need HTTPS.** The console itself speaks plain HTTP. If
  players connect from outside your network, put it behind something that
  provides HTTPS and access control you trust (a reverse proxy, Tailscale
  Funnel, a Cloudflare Tunnel, and so on), the same as you would for Foundry
  itself.
- **Your secrets stay yours.** `console-config.json`, `console-tokens.json`,
  `foundry-api-key.txt`, and `foundry-gm-password.txt` are generated locally
  by setup and are listed in `.gitignore`. Never commit or share them.
- The console stores game state in JSON files beside the scripts (journals,
  whispers, and the like). Back up the folder if the campaign matters.

## Configuration

Settings live in `console-config.js`, overridable per install by a
`console-config.json` (setup writes one; `console-config.example.json` shows
the shape). The keys that matter:

- `foundryUrl` — where Foundry runs.
- `consoleUrl` — the console's public address (used in links and buttons).
- `consolePort` / `bridgePort` — 30002 / 30001 by default.
- `gmUserName` — the Foundry user the bridge signs in as.
- `chromePath` — your Chrome/Chromium executable.
- `timezone` — for journal dates; blank means the computer's own timezone.

## Notes and honest limits

- **Tarokka fortune meanings are not included.** The card-by-card fortunes
  and locations in `tarokka-data.json` come from the published adventure, so
  they are not ours to redistribute. The reading itself — dealing, flipping,
  revealing — works out of the box. If you own Curse of Strahd and want the
  meanings in the console, create `tarokka-data.json` beside the scripts with
  the keys `meanings` (card → text), and `treasure`, `ally`, `strahd` (card →
  `{ "fortune": ..., "detail": ... }`).
- **Crit voice clips are not included** (they were made with a third-party
  text-to-speech service). The console plays `sounds/crit-hit.mp3` /
  `sounds/crit-fail.mp3` if you drop your own in the `sounds/` folder, and
  works fine without them. The synthesized sound cues and the turn chime in
  `sounds/` are original and included.
- The console assumes one world open at a time and a bridge signed into it;
  if you switch worlds, restart the bridge and console (the console rebinds
  to the open world on its own within a minute, but a restart is instant).
- Everything is plain Node with a single dependency (puppeteer-core). There
  is no build step and no database.

## Accessibility

The console is built screen-reader-first: semantic headings, labeled forms,
live regions for things that change, no drag-and-drop, no canvas, no
timed interactions. If you hit an accessibility problem, it is a bug — please
open an issue.

## Fan content notice

This is an unofficial fan work, provided free of charge. It is not affiliated
with or endorsed by Wizards of the Coast. Dungeons & Dragons, Curse of
Strahd, Strahd, Barovia, and Tarokka are trademarks of Wizards of the Coast.
You need your own Foundry VTT license and your own copy of any adventure you
run; this package contains no Wizards of the Coast content.

## License

MIT — see `LICENSE`. The modules and code are yours to use, modify, and
share under that license.
