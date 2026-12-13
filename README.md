# Brine & Bloom — The Sunken Conservatory

[![Make the best roguelike deckbuilder game](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/arayautis/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/arayautis/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete, original roguelike deckbuilder in the browser. A glass conservatory
drowned a century ago still grows — and its Curator still catalogues. Pick one of
three divers, climb a branching 15-floor map, and build your deck card by card.

![Combat: hand, energy orb, enemy intents](screenshots/1-combat.jpg)
![The branching map of rooms](screenshots/2-map.jpg)

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and visit
http://localhost:8080). No network requests, no build step, no image or sound
files — every creature, card and backdrop is drawn with canvas paths at runtime
and every sound is synthesized with WebAudio.

- **Three divers** — Wren the Tide-Botanist, Captain Sable the Wreck-Salvager,
  Mother Mycel the Spore Oracle — each with a starter deck and signature relic.
- **Branching map** of 15 floors: battles, elites, mystery events, ghost shops,
  rest sites, treasure, and the Drowned Curator at the top. The run ends in
  victory or in the catalogue.
- **Combat**: 5-card hands, 3 Energy, draw/discard/exhaust piles, Block, and
  big readable **enemy intent bubbles** (attack, multi-hit, block, buff,
  debuff, Bloom, heal, summon) so every turn is a real decision.
- **50+ cards** across starter/common/uncommon/rare plus curses, all
  upgradeable, with statuses Bloom (poison), Sap (weak), Exposed
  (vulnerable), Might, Dexterity, Thorns and Regen.
- **18 relics, 6 potions, 8 story events**, card rewards (or skip), shops with
  card removal, rest sites that heal or forge, elite fights that pay relics,
  a 4-level Tide difficulty selector, seeded runs (`?seed=`), best-score
  records, and full keyboard play (1–9 cards, Enter end turn, D deck, H help).

## Layout

- `game/` — the static game (`index.html` + ES modules in `game/src/`:
  `data.js` content tables, `art.js` procedural vector art, `main.js` rules,
  screens and input).
- `main.ts` — Node 22 entry that copies `game/` + `screenshots/` to `/output`
  and writes the dossier via the vendored `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (`?shot=combat|map|title|reward`
  stages honest mid-run states through the game's own systems).
- `serve.ts` — tiny static server for local play.

## License

MIT — see `LICENSE`.
