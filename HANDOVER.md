# Guess the Comp handover

v0.3.0 (12-22): real card pictures.
- `cards/<card id>.webp` is our own photo, squared up from our own footage. `data/pics.json` says which card has one. Only cards with a picture are dealt; demo cards keep the drawing
- Add a card: put its comp in `data/comps.json`, its photo in `cards/`, one line in `data/pics.json`. Use a new file name when a photo is replaced. Under 120 KB, 600x840 (840x600 for a sideways card)
- Pictures come from our own camera only. Never a listing photo, a stock photo or an AI-made card
- `hold` in pics.json: cards taken out because their name or price is wrong. Never dealt. To put one back, fix it in `data/comps.json` and move its line back under `pics`
- `goal` in pics.json is the deck target (500). The Data tab counts toward it
- When the feed carries a newer median (`raw2`) the game asks about that one. The question names the month, so an older comp stays true
- `sw.js` keeps pictures in their own cache; a new version does not download the deck again

v0.1.0 (12-21). Look not applied yet: `theme.css` is empty until the mockup is approved.

- `app/game.js` rules (score, slider scale, deal, export) · `app/play.js` the round, shared by phone and Echo · `app/ui.js` · `app/echo.js` · `app.js` storage and sync
- `data/comps.json`: cards from episodes already public, 3 or more sales each. Rebuild with card-desk's `tools/build_feed.py --episodes ... --min-n 3`. Never add cards from an unaired episode here: this repo is public. Load those in the app through Data, Load feed file
- Sync records (app `guess-the-comp`): `set`, `round`, `comp`. A round's edit stamp starts with how many cards are answered, so a finished round always beats a half-played copy
- Score: 100 within 2%, then falls with the ratio, 0 at five times off
- Every deploy: bump `VERSION` in `sw.js`, keep `ASSETS` complete, run `npm test`
