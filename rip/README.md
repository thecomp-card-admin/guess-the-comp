# Rip Along

Play along with a Comp episode: the video stops just before each price and you call it first. Page two is Rip a box: open fake packs at real odds. Then a daily five and scores.
Everything in this folder is self-contained. To put it on a site, copy the folder (without `tests/` and `tools/`) and drop the `noindex` line in `index.html`.

- `app/rules.js` score, slider, daily five (pure) · `app/player.js` YouTube's player · `app/ui.js` the pages · `app/parts.js` shared pieces
- `data/episodes.json`, `data/daily.json`: made by `tools/build_data.py`, never typed by hand
- Rip a box: `app/box.js` the odds (pure), `app/boxui.js` the page, `app/boxart.js` our drawings, `app/stage.js` the 3D pack and card (plain WebGL, no library), `data/box.json` made by `tools/build_box.py`
- Nothing is sent anywhere. Guesses live in the browser (`rip-along:v2`, with a readable copy in `rip-along:data` for older versions)

## Add an episode (after it is public)
1. `python3 tools/find_stops.py <finished video> <pulls.json> <card-feed.json> <episode> stops.json` finds where each price first shows. It reads the price off the video, then follows that graphic back to its first frame. For an episode that prices every card at the end: `COMP_AT=<seconds>`
2. Save it as `tools/stops/ep-<n>.json`, add the episode to `tools/public.json` (same facts as the site's video list)
3. `python3 tools/build_data.py <card-feed.json> <box-score.json>`; read the "left out" lines
4. Bump `VERSION` in `sw.js`, run `npm run test:rip` from the repo root, look at one frame at each stop

## Rip a box
- Odds: every row of the hobby column of Topps' own sheet, dated 4 Nov 2026 (https://topps.com/pages/odds). The rows are in `tools/odds/`, checked against the PDF's own text by hash. `build_box.py` stops if one changes
- 20 packs of 12 and one auto or relic in every box: https://ripped.topps.com/2026-27-topps-flagship-basketball-which-box-is-best/
- Inserts and foils roll pack by pack. Autos and relics: the sheet's rows add up to 1.098 a box, so every box gets one and 9.8% get a second. Rolled pack by pack, 1 box in 3 would have none
- All 12 cards are shown: base cards first, the rarest last. Step 1, pull them up out of the pack and see only the edges (`edge()` in `boxart.js`). White is base, a color is that version, peach is any plain insert, auto or relic, thick is a relic. A few rare variations have a white edge too. Step 2, slide them off one by one. Anything 1 in 100 or rarer has a cover you slide up, so you see the bottom of the card first
- Where we pulled that kind of card ourselves (`our` in box.json), the card is our own photo. Every other card is our drawing
- "Luck" is your rarest card against 1,000 boxes rolled the same way. "The auto" is a New Applicants auto in any version (1 in 220 packs, even odds at 8 boxes)
- Not in it: the extra 5-card Silver pack (its cards are in another column) and odds for one player (not published)
- Less motion, no WebGL, or WebGL lost half way: flat drawings, same game
- Never show a total for the player's cards. We have dated prices for single cards only
- `tools/renamed.json`: cards that had the wrong name when a box score was made. Their old price is taken out of the newest total
- Another box: add its rows to `tools/odds/`, then make `build_box.py` take a box name. Run it after `build_data.py`

## Rules that keep it honest
- `tools/hold.json`: cards with a wrong name or price. They stay out of every page until looked up again. Take one off the list, rebuild, and it is back
- Public episodes only. This repo is public
- A card needs a dated price with 2 or more sales (3 for the daily five), and the price printed in the video must match it within 2%. Otherwise it is left out
- The stop must be before the price, the bar chart, and any sold listings on screen
- `tier` and `since` in `daily.json` are set once. Changing them changes past days
- YouTube: no autoplay (those plays do not count as views), nothing on top of the player, their controls stay on, and playing on without a guess always works. Rewards are for guesses, never for watching
