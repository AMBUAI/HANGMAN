# HANGMAN

A complete, playable, atmospheric browser word-guessing game.

## Files

- `index.html` — screens and UI markup
- `css/styles.css` — responsive dark arcade styling
- `js/words.js` — seven categories, three difficulty tiers, word picker
- `js/audio.js` — synthesized sound effects with mute and volume
- `js/art.js` — original 2D canvas artwork, staged body assembly, defeat/win animation
- `js/game.js` — game state, rules, input, overlays and local persistence
- `icons/` — PNG/ICO favicon and artwork icons

## How to play

Guess letters with the on-screen keyboard or physical keys. Correct letters fill every matching slot; wrong letters assemble the illustrated figure. Finish the word before the last piece appears. `Esc` pauses the round.

Difficulty changes the word pool, allowed mistakes (Easy 7, Normal 6, Hard 5), the number of stages the figure is assembled in, and hint count (3 / 1 / 0). Preferences, win/loss totals, streaks and fastest times are saved in `localStorage`.

Developed by PRAKALP STUDIOS.
