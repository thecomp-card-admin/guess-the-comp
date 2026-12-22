# Guess the Comp

What did this card sell for? Five cards, one slider, a score out of 500. Static, offline-first, built from Comp Kit.

- **Play**: the day's five (same cards for everyone that day), then as many practice rounds as you like
- **Scores**: best, average, day streak
- **Shorts**: deals three or five cards with a spread of prices, a clean full-screen view to film, and the script data as a file
- `/echo/`: the same game with big controls

Every price is a sold median with a count, a date and a source. A card without all four cannot be dealt. `?demo=1` uses made-up cards, never syncs, never exports.

Test: `npm install && npm test`. Sync test: `npm run test:sync` (needs a local Postgres, see `tests/supa-standin.js`).
