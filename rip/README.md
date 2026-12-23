# Rip Along

Play along with a Comp episode: the video stops just before each price and you call it first. Page two is a daily five, page three is scores.
Everything in this folder is self-contained. To put it on a site, copy the folder (without `tests/` and `tools/`) and drop the `noindex` line in `index.html`.

- `app/rules.js` score, slider, daily five (pure) · `app/player.js` YouTube's player · `app/ui.js` the three pages · `app/parts.js` shared pieces
- `data/episodes.json`, `data/daily.json`: made by `tools/build_data.py`, never typed by hand
- Nothing is sent anywhere. Guesses live in the browser (`rip-along:data`)

## Add an episode (after it is public)
1. `python3 tools/find_stops.py <finished video> <pulls.json> <card-feed.json> <episode> stops.json` finds where each price first shows. It reads the price off the video, then follows that graphic back to its first frame. For an episode that prices every card at the end: `COMP_AT=<seconds>`
2. Save it as `tools/stops/ep-<n>.json`, add the episode to `tools/public.json` (same facts as the site's video list)
3. `python3 tools/build_data.py <card-feed.json> <box-score.json>`; read the "left out" lines
4. Bump `VERSION` in `sw.js`, run `npm run test:rip` from the repo root, look at one frame at each stop

## Rules that keep it honest
- Public episodes only. This repo is public
- A card needs a dated price with 2 or more sales (3 for the daily five), and the price printed in the video must match it within 2%. Otherwise it is left out
- The stop must be before the price, the bar chart, and any sold listings on screen
- `tier` and `since` in `daily.json` are set once. Changing them changes past days
- YouTube: no autoplay (those plays do not count as views), nothing on top of the player, their controls stay on, and playing on without a guess always works. Rewards are for guesses, never for watching
