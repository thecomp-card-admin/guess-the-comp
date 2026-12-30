# Guess the Comp handover

v0.3.0 (12-22): real card pictures.
- `cards/<card id>.webp` is our own photo, squared up from our own footage. `data/pics.json` says which card has one. Only cards with a picture are dealt; demo cards keep the drawing
- Add a card: put its comp in `data/comps.json`, its photo in `cards/`, one line in `data/pics.json`. Use a new file name when a photo is replaced. Under 120 KB, 600x840 (840x600 for a sideways card)
- Pictures come from our own camera only. Never a listing photo, a stock photo or an AI-made card
- `hold` in pics.json: cards taken out because their name or price is wrong. Never dealt. To put one back, fix it in `data/comps.json` and move its line back under `pics`
- `goal` in pics.json is the deck target (500). The Data tab counts toward it
- When the feed carries a newer median (`raw2`) the game asks about that one. The question names the month, so an older comp stays true
- `sw.js` keeps pictures in their own cache; a new version does not download the deck again

v0.1.0 (12-21): first version. The look came in 0.2.0.

- `app/game.js` rules (score, slider scale, deal, export) · `app/play.js` the round, shared by phone and Echo · `app/ui.js` · `app/echo.js` · `app.js` storage and sync
- `data/comps.json`: cards from episodes already public, 3 or more sales each. Rebuild with card-desk's `tools/build_feed.py --episodes ... --min-n 3`. Never add cards from an unaired episode here: this repo is public. Load those in the app through Data, Load feed file
- Sync records (app `guess-the-comp`): `set`, `round`, `comp`. A round's edit stamp starts with how many cards are answered, so a finished round always beats a half-played copy
- Score: 100 within 2%, then falls with the ratio, 0 at five times off
- Every deploy: bump `VERSION` in `sw.js`, keep `ASSETS` complete, run `npm test`

## 29 Dec 2026: working rules and the offline copy
- `AGENTS.md` (and `CLAUDE.md`, which points to it): goal, finish line, outside judge, what never to do.
- `sw.js`: an update deletes only this app's own old copy, a new version stores fresh files, and a server error is never saved over a good page. Before, a new version could store files up to 10 minutes old, and an error page could be saved.
- `tests/sw-cache.js` checks all three on every `npm test`. It fails on the old `sw.js`.
- Reviewed by ChatGPT and Gemini from a written description, not from the code. Not checked on a real iPhone or the Echo.

## 30 Dec 2026: Comp Kit 1.0 core (v0.4.0)
- New `kit/merge.js`, `store.js`, `sync.js`, `account.js`, `account-ui.js`, `backup.js`, `pwa.js`. Only something you delete is ever deleted in the account. Two tabs, Reset, an old backup, full storage or a damaged copy no longer can. What changed and why: comp-kit HANDOVER.md, v1.0.
- Saved data moved to `guess-the-comp:v2` by itself on first open. `guess-the-comp:data` stays as a copy for older versions.
- A failed save shows a red "NOT SAVED" bar, and the "filed" or "saved" message says so too.
- Undo: branch `backup/before-sync-core`.
- Rip Along (`rip/`, v0.4.0) has its own copy of merge, store and pwa. The copy on the public site is separate and is still 0.3.3.
