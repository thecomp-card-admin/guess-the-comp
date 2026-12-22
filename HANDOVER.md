# Guess the Comp handover

v0.1.0 (12-21). Look not applied yet: `theme.css` is empty until the mockup is approved.

- `app/game.js` rules (score, slider scale, deal, export) · `app/play.js` the round, shared by phone and Echo · `app/ui.js` · `app/echo.js` · `app.js` storage and sync
- `data/comps.json`: cards from episodes already public, 3 or more sales each. Rebuild with card-desk's `tools/build_feed.py --episodes ... --min-n 3`. Never add cards from an unaired episode here: this repo is public. Load those in the app through Data, Load feed file
- Sync records (app `guess-the-comp`): `set`, `round`, `comp`. A round's edit stamp starts with how many cards are answered, so a finished round always beats a half-played copy
- Score: 100 within 2%, then falls with the ratio, 0 at five times off
- Every deploy: bump `VERSION` in `sw.js`, keep `ASSETS` complete, run `npm test`
