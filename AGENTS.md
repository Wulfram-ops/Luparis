# Instructions for AI agents working on Luparis

Read this whole file before changing anything. It lists what the site must keep doing, how to change it safely, and the owner's rules. Several agents (Claude, Codex, others) have worked on this repository; features have already been lost when one agent rebuilt a screen without knowing what the previous one had added. This file exists to stop that.

## Owner and permissions

- The project belongs to Fred (Frédéric Scraigne), the game master. **Nobody but Fred and the agent he is working with changes the site.** Do not add collaborators, open the repository to contributions, or relax GitHub settings.
- Fred's decisions win over your taste. When a change would remove or replace something listed under "Fundamentals", ask Fred first, in plain words, and say what would disappear.
- Commit to `main` only when Fred asked for the change. Pull (rebase) before committing: other agents push in parallel.
- The site and its UI are bilingual. Fred writes in French; reply to him in French.

## Secrets

- AI keys (Gemini, Groq, Cerebras, OpenRouter, Mistral, Claude, OpenAI) live **only in the GM's browser** (`localStorage` keys `luparis-ai-keys` and the legacy `luparis-ai-key`). Never put a key in the code, the repository, a test, the multiplayer messages or the backup file (`bkCollect` excludes `luparis-ai-key*`; keep it that way).
- The Discord webhook URL of the chat mirror (GM only) lives **only in the GM's browser** (`luparis-discord`). Same hygiene as the AI keys: never in the code, the repository, a test or a backup (`bkCollect` excludes `luparis-discord`; keep it that way). Whispers are never mirrored.
- The backup import (`bkCheck` in `55-tools.js`) validates every entry before writing anything: a `luparis-*` name, a string under 5 MB, valid JSON unless the key is plain text (`bkIsRaw`), the bestiary filtered by `bestiaryClean`. `bkSensitive(k)` is the one list of keys kept out of both export and import (`luparis-ai-key*`, `luparis-discord*`, `sb-luparis-auth`). Replacing the data needs two clicks and says which entries are ignored and why. `applyState` refuses a malformed map whole (N an integer from 1 to 128, H with N rows of N cells) before touching the board.

## Online campaigns (`38-cloud-campaigns.js`, WEB-003 lot E)
- The owner manages campaigns in the Options tab (`#camp_card`): create, rename, archive; members with their role (GM / player, two clicks to remove); the characters of each campaign; invitation links. Everyone signed in sees « My campaigns » with their role and can leave one.
- An invitation is a single-use link `?invite=<64 hex>` valid 14 days, never for an archived campaign (`supabase/migrations/20261206030000_invitations.sql`: table `invites`, owner only; `accept_invite(t)` is the only way in, and it never lowers a GM to player). The site keeps the token in `sb-luparis-invite` (outside the `luparis-` prefix: never in a backup) until the visitor signs in, then accepts it.
- A signed-in player puts each online character in one campaign at a time, or none, on the full sheet (`#c_ocamp`, column `characters.campaign_id`, kept as `c.cloud.camp`); the database refuses a campaign they are not a member of.

## Players' journal (`39-journal.js`, WEB-022, Fred 6 December: « like a wiki »)
- Compendium tab › Journal (`#journal`): the shared notes of an online campaign, reachable outside the sessions. Every member (players and GMs) adds, edits and deletes every note; the database keeps each previous version (`journal_history`, written only by a trigger, 50 per note) and a deleted note goes to the bin (`deleted_at`) where anyone restores it; only an owner removes one for good (`supabase/migrations/20261206040000_journal_joueurs.sql`).
- A save is made on the revision that was read (`rev`): if someone changed the note meanwhile, the writer's text stays in the editor and nothing is overwritten silently. Notes are shown as text, never as HTML. This is not the GM's private campaign journal, which stays local.

## Characters online (`36-cloud-chars.js`, WEB-003 lot D)
- Signed in, each character is linked to a `characters` row by `c.cloud = { id, rev, sum, owner, xp }`. Only sheets whose hash changed are sent (never a loop); updates use `eq('rev', …)` as an optimistic lock; on a conflict the online version wins and the local one is kept as a "(copie locale)" sheet. Nothing is ever deleted silently.
- XP is the campaign GM's: a player sends back the XP received from the database (or none). Demo sheets, sheets linked to another account and the GM's list seen by a player (`MP.role === 'player'`) are never sent. Deleting a sheet deletes its row (queued in `luparis-cloud-deleted` when offline).
- Characters received from players during a game land in the GM's list and are sent under the GM's account; lot E (owner gives characters to players) is where they get their real owner.

## Lore and project memory (private, never in this repository)
- Fred's lore and project memory live in Google Drive, `99_LUPARIS/01_MEMOIRE` (Markdown, one file per subject; start with `00_README_AI.md` and `00_INDEX.md`). The site roadmap as Fred sees it is `14_WEBSITE_ROADMAP.md` there (WEB-xxx ids). Nothing from that folder is published here or in `ai/`.

## Picking work
- Work is numbered **WEB-xxx** (Fred's functional roadmap). The ordered table, short specs and acceptance criteria are at the top of `ROADMAP.md`: start there.
- Only code what is VALIDÉ or DEMANDÉ; ask Fred first for PROPOSITION / À ARBITRER items.
- Start every commit message with its id (`WEB-006 : …`) and update that row of the table in the same commit.

## How the site is built

- Static site on GitHub Pages: `index.html`, `css/luparis.css`, `app.js`, JSON data, `rules/*.html`. No framework, no bundler.
- **Edit `src/js/*.js`, never `app.js`.** `python3 tools/build_site.py` concatenates them (name order) into `app.js` and stamps cache-busting versions into `index.html`. All files after `00-prelude.js` share **one block scope**: a function declared in one file is visible in all the others, and later files may wrap earlier functions (`renderHand = wrapper(renderHand)`).  `app.js` runs in **strict mode** (step 1 of the ES-module plan, `docs/plan-modules-es.md`): declare every variable, and from outside the page (tests) reach a function through `DBG`, not as a `window` global.
- Talents come from `tools/talents.py` (`python3 tools/talents.py` regenerates `src/js/30-talents-data.js`; run it again after formatting).
- Format the JS files you touch with `npx --yes prettier@3 --write <files>`.
- Every visible string goes through `L2('English', 'Français')`, `t('key')` (tables in `05-state.js` / `40-table.js`) or `data-i18n` / `data-play-i18n`. Content rendered from JS must be re-rendered when the language changes (see `setLang` in `50-ui.js`).
- `?debug=1` exposes `DBG('expression')` for tests and debugging.

## Checks before every commit

```
python3 tools/build_site.py
node --check app.js
python3 -m http.server 8765 &      # the smoke test expects this server
python3 tests/smoke.py             # must end with "All checks passed."
python3 tools/validate_data.py
python3 tools/build_ai.py --check          # llms.txt and ai/ up to date (run without --check to rewrite them)
ruff check tools tests --select F,E9   # same lint as the CI
(cd tests/supabase && npm ci && npm test)   # when supabase/migrations/ changes: the database rules
```

The same checks run on GitHub (`.github/workflows/checks.yml`). Look at the screen too: take Playwright screenshots of what you changed, at desktop (1440×900) and phone (390×844) sizes, in French.

When you change a behaviour, **update the smoke test** so the new behaviour is checked; when you remove a test, say why in the commit message. Never delete a check just to make the suite pass.

## Fundamentals that must not disappear

Each point below was asked for by Fred. Most are covered by `tests/smoke.py`; keep them covered.

### Navigation and interface
- Left rail (`header.rail`): the four tabs (World, Character, Compendium, Options; their icons are Elder Futhark runes drawn in SVG, Fred 9 December: World ᚱ Raidō the journey, Character ᛗ Mannaz the person, Compendium ᚨ Ansuz the word and knowledge, Options ᚷ Gebo the exchange between players) with number-key shortcuts 1–4, and universal search (Ctrl+K). Account and backup are in Options. **Compendium** (`#regles` / `#bestiaire`, alias `#compendium`, Fred 5 December) holds the rules, the bestiary and the players' journal behind a `.cswitch`; later the places (towns) will join it. **Options** (`#multijoueur`, alias `#options`) holds the preferences (language EN/FR, distances ft/m, theme like the device / light / dark in `luparis-theme`) above the multiplayer game; every choice left to the players goes there. It folds to icons (remembered) and becomes a compact top bar on phones. **There is no Play tab** (Fred, 5 December): the battle map is the World tab's « Scene » view, the character in play is the Character tab's « In play » view.
- Sober, minimal interface; useful information reachable without scrolling. Help text is folded (`details.help`), quick placement opens from its button.
- The floating **Chat** and **Rolls** panels at the bottom right, available from every tab; the newest roll at the bottom; your own rolls highlighted.

### Compendium Studio (WEB-016)
- The owner toggle under Search changes mode without changing the route. Inline rule headings (by locale and fixed heading ID) and town previews are stored as private local drafts; Play restores the published content. The existing actual local map tools and atlas rights are not replaced. Nothing is published or sent by the new inline draft controls.
- The owner opens Studio below Search. The left column groups .md pages by their folder; the editor is plain Markdown. A selected directory and its first-level categories are read on demand; saving replaces only the selected file after checking for an external edit. Export downloads an explicit copy. Built-in public Markdown examples are not writable in place.
- Studio is guarded by the existing owners table and clears its UI when the account changes. It never uploads Markdown, opens private content on its own, changes the live compendium, or writes game rules. Avoid putting private content in the public examples. The native picker requires a compatible browser; opening a single file and downloading a copy is the fallback.

### World tab: world map and scene (`#monde` / `#carte`, files `45-world.js`, `57e-world-scene.js`, Fred 5 December)
- Two views switched by `.wswitch`: « World map » (`#monde`) and « Scene » (`#carte`, section `#v-carte`). On the world map, the panels (find, place, saved maps, places) line up under the map, side by side. The World tab stays lit on both. Everything that opened the old Play tab (`usGo('carte')`, `#carte` links, « Place my token ») opens the scene.
- The scene is the battle map (`#scene_wrap`) with the turn order as one horizontal strip above it and the table panels lined up under it in columns of the same width (Fred, 9 December: never one long column beside the map): monsters on the map, token, markers/zones, illustrations, GM notes. **The turn order is the GM's** (Fred, 9 December): a player or a spectator sees the order (`iniMine()` false) without values or buttons, and Roll / Next / End / edit / remove do nothing for them; a player may still roll their own initiative from their sheet (`INIP`). `sceneApply` shows them by role: monsters and GM notes are the GM's; a player sees the token panel once a token is selected; a spectator sees the turn order and the pictures. Titles do not fold these panels.
- GM module `pa` « The party » (`57f-party.js`, #pa_card, never for players or spectators; brainstorm of 5 December): one line per hero at the table (characters claimed by connected players, plus characters with a token on the map) with boxes left, Evasion, thresholds, Stamina, Mana and conditions, read from the GM's copy of the sheets; the hero whose turn it is stands out; a click selects their token. It only shows, it never changes a sheet.
- **Merchants** (`57j-shops.js`, pane `mc`, WEB-020, Fred 9 December 2026): the GM's catalogue (potions, armours, shields and everyday gear seeded with `SHOP_PRICES`: 1 Luparis gp = 1 SRD gp, armours in rising order of protection, filled once into older catalogues (`pv`); plus the GM's own items; price 0 = not sold) and shops (stock, −1 unlimited; buy-back rate, 50 % by default), kept in `luparis-shops`. « Open to the players » sends only `shopView()` (names, descriptions, prices, stock) with the state; a player sees the pane only while a shop is open. Every deal (`shopDeal`) is decided by the host on its copy of the sheet: enough money, stock never below zero, one answer per request id (`shopHost`), noted in the Rolls; « Cancel the last deal » puts everything back. Each deal raises `inv.tx`; a player's sheet sent with an older `tx` keeps the host's purse and items.
- **Loot** (`57k-loot.js`, pane `bt`, WEB-020): the GM lays catalogue items and coins by hand or draws them from weighted loot tables (draws, coin bounds, rows item/weight/quantity), shows the loot (`lootView()`, never the tables) and hides it. A player takes one item at a time through the host (`lootHost`, same request-id rule); « Share » gives the coins in equal parts to `tableHeroes()`, the remainder stays. Takes and shares go in the shops' log and are cancelled by `shopUndo`.
- GM module `mo` "Monsters on the map" (#mo_card, never for players or spectators): one line per monster in initiative order with HP bar, state and 👁; a click selects it and opens its token panel. A player's token panel shows their own token by default.
- **Active scene** (host only, `#scene_gm`): « Backstage » (`mpBackstage`) freezes what the players see (a copy of the map kept on the GM's computer, `MP.frozen`, sent to anyone who joins or asks for the state) while the GM opens and prepares another map; players' map actions are refused meanwhile. « Show the players » (`mpShowScene`) sends the open map and calls every player to it (`goscene` message): a banner « Go to the scene » (`#scene_call`) and a highlighted « Scene » switch.
- **The scene is the GM's, the world map is everyone's** (Fred, 5 December): a connected player never opens a map (`sceneMine()` stops `openTown`, `openMem`, `leaveTown`); they see the scene the GM shows, with « The GM chooses this scene » (`#scene_pl`) and no map context bar. On the world map a player keeps zoom, pins, measure and layers for themselves, without the GM's tools (saved maps, edit, « Open the playable map », « Show the players »), so the GM never changes map for them to look something up. Later: the world map reveals only what the players have seen.

- **City atlas linked maps** (WEB-018): the campaign GM can link a saved tactical map to a place from the atlas. The browser keeps only the map ID per account/campaign/place; atlas requests and player views never include the link. Preparing a map in a session uses the existing Backstage mode without replacing a freeze already in place; only the existing scene controls share it.

### Character tab, « In play » view (`#v-fiche.f-play`, file `57-layout.js`)
- **Decision of Fred, 5 December 2026: keep the modular grid and its presets** (he reversed the 4 December plan to replace it), then the same evening: remove the Play tab and keep the grid of the character in the Character tab. Each preset keeps its own autosaved layout per role. Never remove the grid or the presets; do not implement the old "5 columns" request.
- Player modules (`42-play-cards.js`, brainstorm of 5 December): **Favourites** (`c:k-fav`, one-click replays of the sheet's own buttons, kept per character in `luparis-favs`), **Conditions** (`c:k-cond`, the rules' conditions and exhaustion 0–6 on `c.cond` / `c.exh`, sent by players through `cleanCharPatch`, shown in the token panel; a long rest removes one level), **Dice** (`c:k-dice`, NdX + modifier to the Rolls panel). The hero header is the Resources module. **Combat** preset: the character and its actions on the left, matrix then favourites on the right (the turn order is beside the map in the scene).
- Two views switched by `.fswitch`: « In play » (the grid below) and « Full sheet » (list of characters, editor, XP purchases). The choice is remembered (`luparis-fiche-view`); with no choice, a player in a game sees « In play », everyone else the list. The hero's « Full sheet » button opens the full sheet of that character.
- A **12-column modular grid** (stored rows of 8 px; moving and resizing use square guides). **One grid of squares for all modules** (Fred, 9 December): a square is one column wide and `gSq()` rows tall; every module starts on a square and is a whole number of squares tall (`gRows`, `gUp`, `gTop`); a layout saved before that is laid on the squares once (`gSnapAll`, flag `sq`) of the character: header (`hero`), check matrix (`pf`), **each character card** (`c:k-…`: attacks, spells, maneuvers, favourites, conditions, dice, defence, gear…).
- A module moves by its **title** and resizes by its corner; the modules in the way **move down as a live preview**; release keeps, Esc cancels; double-click the corner fits the content. Hiding a module in « Customize » makes the modules under it rise (`gLift`); showing it again puts it back (`gPush`).
- **No module ever needs an inner scrollbar**: heights fit the content and grow with it (`gGrow`). A preset is built only while the grid is on screen (`gPend`).
- Presets **Table, Combat, Exploration** (the map preset Preparation went with the Play tab; the map editor is the scene's Edit mode). There is no "Character/Fiche" preset (Fred removed it). "Customize" shows/hides modules; layouts are saved per role (table / player / spectator) and per preset (`luparis-play-grid-v1`); "Reset layout" rebuilds the preset. A layout saved with the old map module is rebuilt from its preset.
- Cards share one structure: family line (Combat, Magic, Checks, Gear, Character, Table), title, content, buttons; one top colour per family; no duplicated numbers between the header and the cards; effects above the character's tier are summarised in one line, not shown greyed out.
- Titles do not fold modules of the grid.
- **Money** (`34-money.js`, WEB-020, Fred 9 December 2026): copper, silver, gold, luparium, 100 of each for one of the next (as in WoW). Coins, abbreviations and rate come from `foundry/luparis-playtest/rules.json` (`currency`, built into `CUR`; one line renames the luparium, whose name is still to be confirmed). A character keeps one whole number of copper in `c.inv.cu`; the purse (Inventory card and full sheet) takes a typed amount (`moneyParse`, a bare number counts in gold) with + / −, never below zero. The old handfuls/bags/chests (`inv.gold`) were set back to zero on Fred's choice. Merchants and loot come next.

### Battle map (`10-render.js`, `15-tokens-input.js`, `55-tools.js`, `56-menu.js`)
- **Ink wash and watercolour is the native look of every generated map** (Fred's spec of 6 December, WEB-024, `docs/battlemaps-vision.md`): not a preset, not a menu option, never a style selector. Imported battle maps keep their own picture.
- **"Lavis & Aquarelle" style, seen from above** (`11-watercolor.js`, Fred, 27 November): white paper, washes per terrain with organic outlines (`organic`: cell edges relaxed and pushed by a seeded noise, never squares; floors of walled rooms and roofs keep straight edges), soft blooms of ochre and green over the land (kept off the water) with bits of bare paper, ink stippling at the foot of walls and rocks, dry-stone walls, hand-drawn grid painted last over everything, stone-block walls with ink hatching on their shaded side, roofs, tree canopies, ink stamps for objects. The whole map is painted once into an offscreen canvas (`wcGet`, rebuilt when terrain, objects, biome, size or rotation change; while a button is held on the map, changed cells get a flat preview). Tokens, zones, templates and tools are drawn on top. No image file: everything is drawn in code. `tools/battlemap_refs.py OUT` paints the reference scenes of the spec (fixed seed) to compare before and after a change to the generator or the painting. The isometric view was removed at Fred's request: do not bring it back (`ISO()` stays false; its branches are dead code to clear).
- **Undo and Redo** (WEB-024): Undo keeps the state it leaves in `REDO` with the length of the undo history; Redo (button `#redo`, Ctrl+Y or Ctrl+Shift+Z) brings it back only while that length is unchanged (any new action ends the redo chain). The object palette (`#objk`) is grouped by family of the asset catalogue; the right-click menu of an asset with variants offers « Another look » (`o.v`, part of `wcSig`).
- **Advanced generator panel** (WEB-024 B): `#mg_adv` (fields `#mg_a_*`, read by `mgAdvRead`) completes the sentence through `mgAdvApply(recipe, fields)`; empty fields change nothing, filled ones win. It never offers a style. The recipe carries `terrain.cover` (0 none, 0.5 usual, 1 twice) and `no` (excluded kinds, `'water'` included), removed after everything is placed. A pinned place of the world map (`mgFromPin`, button « Générer sa carte de bataille ») starts the generator with its name and description; applying saves a new map under its name and sets the pin's `mid` (`mgPinCommit`); the open map is untouched. Deleting that map keeps the place and only drops `mid`.
- **Corrections and zones** (WEB-024 C): `mgFix(text, seed)` turns a correction sentence into a candidate that only touches what each clause names (remove / fewer / add, in the third of the map `mgZoneRect(dir)` names; bridges are laid last over the narrowest water, on a path if there is one); unknown clauses come back in `issues`. `mgZoneAgain(zone, seed)` draws the map's recipe again and keeps only that zone. The recipe of a generated map is kept in `luparis-mg-recipes` by context (`mgKeepRecipe`, copied by `memFocus`), never sent to players. Locked objects (`o.lk`, right-click › Lock), tokens and notes are never touched. Both go through the usual preview, Apply and Undo.
- **Best of several seeds** (WEB-024): the preview builds `MG_TRIES` candidates from the preview seed and keeps the best `mgScore` (placed items, water as asked, largest walkable piece, objects in the zone asked). `mgParse` also recognises any palette object by its own name (`mgObjNames`, longest first, plurals, `MG_SYN`); without an AI the words left unused are shown (`mgUnknown`). The AI keys open from the generator (`#mg_keys`).
- Rotation by quarter turns (`rot`), kept per player.
- Play / Edit modes; the asset mover (`shift`); doors and levers that players can open; right-drag pans; wheel and keys zoom; no zoom, fit or quality buttons (Fred removed them).
- Wounded monsters show a red ring and a drop of blood.
- **Shared pencil** (`57h-ink.js`, WEB-008): the ✏ Pencil tool of Play mode (GM and players, never spectators) draws freehand strokes everyone sees. Points are kept in squares (`inkPt`/`inkScr`, any rotation); the host keeps `INK` per open map, checks players' strokes (`inkPts`, at most `INK_PTS` points, `INK_PER` strokes each, `INK_MAX` per map) and sends the whole list. Strokes are for the game only: never saved, never in undo or backups. Erase removes your own strokes; the GM's removes them all.
- **Others' cursors** (`57i-cursors.js`, WEB-005): during a game each player and the GM see the others' pointers on the scene (arrow + name, pencil colour), sent at most every `CUR_EVERY` ms and relayed by the host (`curHost`). The GM's cursor is never sent over the fog (`fogAt`) nor backstage; spectators have none.
- **Light lock on a dragged token** (`57g-hold.js`, WEB-005): whoever starts dragging a token holds it until release (at most `HOLD_TTL`, or until their tab leaves). The host decides (`holdHost`, `holdBlocks` refuses other players' moves); nobody else, the GM included, can grab it; everyone else sees « ✋ name » over it. Only ids and names travel, never a hidden token.
- Area templates (circle, sphere, cone, line, cube) count their targets and ring every token they catch, placed or still being aimed (`tplRings`, WEB-008).
- Map size up to 128×128 must stay in sync in multiplayer. Messages are cut into pieces (`mpPieces`) of under `MP_MTU` (16 000) bytes once encoded: PeerJS 1.5 with serialization `json` silently drops any message of 16 300 bytes or more, which is why players once saw the grid of an imported battle map without its picture. Never raise it without testing real PeerJS.
- **Imported battle map pictures** (`57b-battlemap-import.js`) go to each connection once, before the state that names them; a change of picture always sends a full state (`mpPushNow` compares `img`). A player missing the picture of the scene asks again (`bmapq`, after `MIMG_ASK` ms); the GM answers only with the picture of the scene the players see.
- **Fog of war** (`57d-fog.js`, WEB-008, Fred): the GM's 🌫 Fog tool reveals or hides with a rectangle or a 1/3/5-square brush, plus "Cover all", "Reveal all" and "Players' view". `FOG` is null or N×N of 0/1, saved as `fog` (N strings) with the map and in undo. `fogView`, called first by `mpView`, never sends players what lies under the fog: terrain flattened, monsters, objects, markers, hazards and zones left out (and out of initiative); players' own tokens stay. Players see opaque ink, the GM a light veil.

### Accounts and campaigns (ROADMAP §1.4, planned with Supabase, decided by Fred on 28 November)
- Only the owner (Fred) creates campaigns and gives roles; a role (GM or player) is per campaign.
- A GM reads GM notes of their own campaigns only, enforced by the database (RLS), not just hidden.
- A character belongs to its player and sits in one campaign at a time (or none); the player moves it freely between campaigns they belong to. The owner may create a character, edit it and give it to a player.
- Database changes are new files in `supabase/migrations/` (never edit a pushed one): Supabase deploys them on every push to main.
- Only the public `anon` key may be in the code. AI keys and the Discord webhook never go to Supabase.
- The site keeps working without an account, locally.
- The campaign journal is a private GM window opened from a local campaign folder or the session notes. It stores notes, transcripts and session prep per folder in the browser, including across renames. Keep its records out of multiplayer messages and Supabase. Ollama and LM Studio requests go only to a GM-selected loopback endpoint, with redirects disabled and no cloud fallback. LM Studio tokens stay in memory. Generated drafts change the saved prep only when the GM accepts them.
- `src/js/06-cloud.js`: the Supabase library (pinned version, SRI hash) is loaded only when someone signs in or already has a session; the session lives in `sb-luparis-auth`, outside the `luparis-` prefix, so it never goes into a backup. Sign-in uses the PKCE flow (`?code=`), which leaves the `#tab` routing alone.
- The site is served at https://luparis.fr/ (file `CNAME`, DNS at OVH); the old github.io address redirects there.

### Local AI and GM Studio (ROADMAP §1.3 bis)
- One connector, `src/js/61-local-ai.js` (`laiChat`, `laiEmbed`, `laiDiscover`, `laiEnsure`): loopback addresses only (`laiEndpoint`), token in memory only, never a cloud fallback without the GM asking. The map generator tries it first when it is configured.
- GM Studio (`src/js/64-gm-studio.js`) lives in the campaign journal, GM only. Four states for campaign facts: canon, secret, planned, hypothesis; **nothing becomes canon without the GM's confirmation**. Proposals change nothing until accepted; every applied change goes to the history and can be undone.
- Transcripts and sources are sent to the model as data with the anti-injection rule; model output is shown with `textContent` and validated before use. The memory index (vectors) stays in IndexedDB `luparis-memory`, out of backups and Supabase.
- Tests: `tests/fake_lmstudio.py` stands in for LM Studio (`check_gm_studio` in `tests/smoke.py`).

### Files for AI assistants (llms.txt)
- `tools/build_ai.py` writes `llms.txt`, `llms-full.txt`, `ai/` (rules FR/EN in Markdown, talents, world, bestiary in JSON), `robots.txt` and `sitemap.xml` from the site's public data. Run it after changing `rules/*.html`, the talents, `world-burgs.json` or the bestiary; the CI fails when they are out of date (`--check`).
- Public material only: never GM notes, transcripts, journals, characters, accounts or anything from a browser or Supabase.

### Imported battle maps (`57b-battlemap-import.js`, WEB-018)
- The map state carries only `img: { id, c, r, g }`; the picture stays in IndexedDB (`luparis-images`, record `k: 'bmap'`), never in localStorage, and reaches each player once in a `bmap` message before the state that names it. Undo, Clear and Generate remove or restore it like the rest of the map.
- An imported board is exactly max(columns, rows) squares (the slider sizes stay for other maps). Painted walls and pits show as a tint over the picture; doors and objects still draw.
- "Place the party" (GM only): connected players' characters, or the campaign of the open sheet.
- The import can keep the map in "Saved maps" (`luparis-maps`, the state only names the picture). Full backups carry every IndexedDB picture (`images` in the backup file, `bkImages()`): never drop them.
- Saved maps (`luparis-maps`, WEB-018 H): saving switches to the saved map (`CTX = 'mem:<id>'`); with a saved map open, the save form offers Update (same id) or Save a copy. “My maps” (`#mem_open`, GM only) lists them in the scene toolbar, opens one and can place it on the world map (one pin per map, kept in the GM's browser, never sent to players). Deleting a saved map deletes its picture only when nothing else names it (`memDropPic`). The battle map import keeps the map without switching to it (Undo must not overwrite it).
- A saved map can be downloaded as one `.luparis-carte.json` file (`memExport` in `57c-map-files.js`: state, thumbnail, picture as a data URL) and imported back (`memImport`), to keep maps in Fred's Drive (Fred, 5 December: browser + one file per map, nothing online). The import checks everything before writing (`memFileCheck`, `stateOk`, `imgOk`, 12 MB cap), always creates a new map and a new picture id, and never changes the open map.
- Maps on maps (Fred, 5 December: a shop in a town, ruins in a region; `57d-map-links.js`): “Place on this map” in My maps lays a marker carrying `mid` (the saved map's id), hidden from players by default. Double-click, the right-click menu or ↗ in the marker list opens it; the context bar then offers ← back to the map it came from (`MEMUP`). `mpView` strips `mid` from the markers players get.
- No separate map-only window (Fred, 30 November): players open a second tab of the site.

### Two screens (WEB-007)
- No popup and no window opened by the site: a player opens a second tab, one on the scene and one on the Character tab.
- A second tab of the same browser joins the game the other tab plays (`luparis-mp-last`, refreshed every 20 s, fresh for 60 s) with the same character: the host shares the character between two connections of the same browser (`luparis-mp-device`) and name (`mpTwin`) instead of taking it from the first tab; the GM's list marks it « second screen »; whispers reach both tabs. A reload keeps its tab id and takes its character back as before. Both keys stay out of backups (`bkSensitive`).

### World map (`45-world.js`)
- **Several party groups** (brainstorm, 5 December: a split party places several representatives): `WST.party` is a list of up to 8 `{ id, n, x, y }` (an old single `{ x, y }` becomes one group, `wGroups`). With « Place the party » the GM's bar `#w_groups` picks the group a click moves (`wPlaceGroup`), adds, renames or removes one; each group has its own flag colour; « Go to the party » goes from one group to the next. The groups are the GM's and reach every player; players never get the bar.
- Towns and pins open a place sheet: description, link, and an illustration kept in the image gallery (IndexedDB, `luparis-images`) that the GM can show to the players.

### Map generation (`58-mapgen.js`, `59-map-presets.js`)
- **Asset catalogue** (`12-assets.js`, WEB-024): every `OBJT` kind has an `ASSETS` line (family, tags, biomes, footprint, blocks movement / sight, cover, usable, light radius, variants) and back; `assetFind` picks by family, tag, biome or role, `assetBrief(bio)` gives the AI only the assets of the biome. Drawings live in `11-watercolor.js` (`asset()`, seeded per object so adding one never redraws the others); on an imported battle map the new kinds use `wcStampAt`. The tactical fields are hints for the generator and the later vision and light layers: they never stop a move.
- A sentence becomes a recipe (keywords, or an AI with the GM's keys, tried in order: Gemini, Groq, Cerebras, OpenRouter, Mistral, Claude, OpenAI). The recipe is cleaned (`mgClean`) before drawing; a preview is shown before replacing the map; Undo restores.
- Coherence rules: underground places are dug into rock; no scene that contradicts the setting; doors only in real doorways; every place reachable (`mgAccess`); groups instead of lonely rocks, trees or puddles (`mgTidy`); enough cover and a high point (`mgCover`); "night" is not a darkness zone.
- Composition (WEB-024): each clause of the sentence gives its direction (`mgDir`: « au centre », « longe le sud-est »; the French « est » counts only after à / au / vers / côté…) to the objects and the water it names (`terrain.side`); ruin words with no building give `ruin_site` (broken stone enclosure, already ruined); pillars stand in symmetric pairs around the middle of the place; a river placed on a side is the only water; a road over water gets `bridge` objects; a camp's palisade is a ring of stakes (`barricade`, `v: 0`), not stone walls.
- Never generate a map in Fred's browser without telling him: it replaces his current map.
- The AI keys are set in the campaign journal's AI tab (GM Studio), not in the map dialog (Fred, 4 December).

### Multiplayer (`60-session-multiplayer.js`)
- PeerJS; the host filters what it sends (`mpView`): no hidden element, no monster numbers, no secret GM roll; players only act for their own character.
- Players place their own token, open doors and levers, lay zones and effects, keep their own view angle, and pick a character no one else has claimed. Spectators are read-only.
- The players' bestiary shows only the creatures the GM reveals.
- In-game chat (`62-chat.js`): public messages and whispers. A player or spectator may whisper **only the GM**; the GM may whisper one player. The host is authoritative (author name, order, caps: 1000 chars, 200 messages, 8 messages per 10 seconds per connection); players see the public history synced in the state, their own whispers locally. The chat log feeds the session journal (`snMd`); the GM can mirror the **public** chat (and optionally public rolls) to a Discord webhook.

### Characters and rules (`35-character.js`, `40-table.js`, `rules/`)
- No classes: one shared menu of effects, each school only has a small extra. All schools roll d8; Surge ignores 2 armour.
- The seven schools (lore decision L-20261130-08, 30 November): Afflux/Surge, Alchimie/Alchemy, Égide/Aegis, Eidolon, Horizon, Harmonie/Harmony, Mirage. **Alchemy was called Creuset/Crucible**: its id stays `creuset` in saves, data and the bestiary (never rename the id); "Creuset" now names only the physical plane. No school requires another; combined spells are lore only until Fred writes their rules.
- Attack: d20 + the Matrix cell chosen for the situation, **no Tier to hit** (Fred, 26 November). Damage: Tier dice of the weapon or magic school + **the same Matrix cell** (WEB-R-001, Fred, 30 November; it was + Tier before). Save DC: 8 + cell + Tier.
- **Distances on the battle map are Manhattan** (Fred, 6 December 2026, like Dofus): tiles are counted in straight lines, a diagonal step costs 2 tiles (10 ft); 7 tiles across and 2 down = 9 tiles = 45 ft; +5 ft per height level. One function, `gridDist` (`10-render.js`), used by the measure and the token drag preview; the rules FR/EN say the same.
- Shields give Evasion by size (buckler +1, round +1, heater +2, great +3 with Finesse cap +2, pavise +3 with cap +1); no Parry roll; Interception targets the interceptor's Evasion.
- Mage reflex shield: reaction paid in Mana, +2 Evasion per point (Aegis +3 and on an ally).
- Campaign folders with campaign XP (GM only), rename and delete; XP purchases by players go through the host.
- Monsters follow the same logic (Fred, 26 November): to hit = modifier only, damage = Tier dice + that same modifier (spells: + Mental Power), DC = 8 + modifier + Tier (`tools/srd.py`, `tools/srd_luparis.py`, the AI monster prompt in `40-table.js`).
- `c.xpLog` (WEB-009, `37-xp-log.js`): the sheet's XP purchase history — up to 50 entries, each `{ t (ISO date), d (±XP spent), what (short FR/EN description of the change), prev (snapshot of the tracked fields before the change) }`; "Annuler le dernier achat" restores `prev` and drops the entry.
- `c.xpLog` only tracks the fields `spent()` reads (`st`, `sch`, `fam`, `apex`, `tal`, `sf`, `prof`; hit dice `dv` are gone since 9 December) — never HP, Mana, equipment or earned XP; demo sheets (`c.demo`) never get a log.

## When you finish

- Update `ROADMAP.md` (what was done, what is next, technical debt you noticed).
- If you add a fundamental feature, add it to this file and to the smoke test.
