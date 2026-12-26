# Notes for Claude

Owner: Mehmet (Germany). Talk to him in **Turkish**. He loves European War 4 and Medieval: Total War; this game takes them as reference
but must stay simple on a phone (no nested menus) and must never be pay-to-win (every unlock is earned and explained in-game).

## Architecture
- `src/engine.js`: all rules + AI. Plain JSON state `G` (saved to localStorage as-is, so keep it serialisable: no functions, no cycles).
  Globals are shared with the UI in the browser; `module.exports` for Node tests. AI is a generator `aiTurn(G, fi, R)` yielding after
  each action so the UI can animate `G.log` events.
- `src/ui.js`: canvas map + DOM panels. `tapCell` is the single input entry point. Events in `G.log` are played by `playLog`.
- `src/meydan.js` (rules, DOM-free, appended to the engine script) and `src/meydanui.js` (screen, inlined into ui.js at `/*MEYDAN*/`): real-time field battle, medieval + plain hexes + kilic/okcu/atli only.
  Opt-in via `save.meydan` (0 off, 1 ask, 2 always); never stored in `G`. Map bridge in engine.js: `fieldOk`, `fieldSides`, `applyField`; bot attacks on the player pause through `FIELD_ASK` and `aiTurn` yields `{ field }`.
  Sieges (attack on a city or castle): `src/kusatma.js` (rules: wall, gate, ladders, catapult breach, banner) and `src/kusatmaui.js` (drawing). Attackers need infantry or a catapult; the winner enters the city (`applyField`).
  "Turu atla" always resolves automatically. Balance check: `node tests/meydan.js`. Next: ships, other eras.
- `src/terrain.js`: height-map terrain (relief, biomes by latitude, sea depth, forests, farms, sea names); inlined into ui.js at `/*TERRAIN*/`.
  Same renderer for battle, menu mini maps and the conquest film. City look (`ART.bImg`) follows the culture of the first owner.
- `src/units.js`: unit, ship and tower figures (shaded, squads of three; light from top left), inlined into art.js at `/*UNITS*/`.
- `src/art.js`: SVG art drawn by code (flags, city/castle icons).
- `src/portraits.json`: 41 painted general portraits (webp data URIs, inlined as `POR`), rendered with `tools/portraits` (Blender `bpy` + MakeHuman CC0 base mesh cloned to /tmp/ext, then `post.py`, `pack.py`). A new general needs an entry in `chars.py` and a render.
- `src/efekt.js`: map attack effects per era (`atkKind`), and `drawLife` (sea shimmer, cloud shadows) on its own canvas `#cvLife` at ~12 fps so the map itself is not redrawn.
- `tools/build.py` inlines everything into `web/index.html` (+ PWA files from `public/`). `web/` and `dist/` are build output (gitignored).
- Countries are real historical states per map and era (owner's decision): name + flag in `NAT` (art.js), keyed by map name; colours stay the gameplay identity (territory tint, uniforms). Generals keep invented names.
  Exception (owner's decision): `LEGENDS` in engine.js are famous historical commanders (Selahaddin, Cengiz, Napolyon, Fatih,
  Barbaros, Hannibal, İskender, Timur, Mete, Gazi Osman Paşa, Yavuz), unlocked by earned achievements and usable in every era. Atatürk is deliberately excluded.
- Each of the 12 normal generals has its own skill (`SKILLS`, checked in tests/rules.js); enemy generals have none.
- One special unit per era under the key `ozel` (mancınık / makineli tüfek / İHA; flags `siege`, `pins`, `fly`), max 3 per country, needs a smith; counts as ranged for training and general specialty.
- Cheat codes (owner's request): `CHEATS` in ui.js, opened by 5 taps on the version text in Ayarlar or on the "Sefer menüsü" title; not mentioned in the in-game guide.
- Max 5 generals per battle (player chooses in setup); legends rest 5 turns when wounded, normal generals 3.

## Workflow
- Country balance: `HANDI` in engine.js (start handicap per map and country, also drives the Kolay/Orta/Zor label). After map, unit or AI changes check
  `node tests/balance.js 6 5001`; retune a map with `node tools/tune.js <map index> /tmp/h.json` and confirm on fresh seeds.
- `tools/tune.js` overfits on few games: compare versions on the same 12+ seeds before keeping a new HANDI. `leaderOf` makes everyone unite against a country holding 33% of the cities.
- The four trade buttons in the city panel and the three tower types stay as they are (owner's decision).
- After rule changes run `node tests/sim.js 4` and look at win rates per faction; `npm test` must pass.
- After UI changes run `python3 tests/smoke.py <shots-dir>` and look at the screenshots at 390×844.
- Commit to `main` only when tests pass; CI deploys to GitHub Pages.
