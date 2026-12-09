# HANGMAN

A complete, playable, atmospheric browser word-guessing game. Open `index.html` directly in any modern browser — no build step, server, dependencies or external assets are required.

## Files

- `index.html` — screens, UI markup and PWA metadata
- `css/styles.css` — responsive dark arcade styling
- `js/words.js` — seven categories, three difficulty tiers, word picker
- `js/audio.js` — synthesized sound effects with mute and volume
- `js/art.js` — original 2D canvas artwork, staged body assembly, defeat/win animation
- `js/game.js` — game state, rules, input, overlays and local persistence
- `js/pwa.js` — install prompt and service worker registration
- `manifest.webmanifest` — installable app metadata and icons
- `sw.js` — offline app-shell cache
- `icons/` — generated PNG/ICO icons plus the supplied source artwork

## How to play

Guess letters with the on-screen keyboard or physical keys. Correct letters fill every matching slot; wrong letters assemble the illustrated figure. Finish the word before the last piece appears. `Esc` pauses the round.

Difficulty changes the word pool, allowed mistakes (Easy 7, Normal 6, Hard 5), the number of stages the figure is assembled in, and hint count (3 / 1 / 0). Preferences, win/loss totals, streaks and fastest times are saved in `localStorage`.

## Installing as a PWA

The app is already PWA-ready. Service workers require a secure origin, so serve the folder over `http://localhost` or HTTPS (opening `file://` directly still plays the game, but the browser will not install it).

```bash
# From this folder, pick either command:
npx serve .
python -m http.server 8080
```

Then visit `http://localhost:3000` (or `http://localhost:8080`). In Chrome/Edge, use the address-bar install icon or the **Install Game** button that appears on the menu; on Android, use "Add to Home Screen". An offline-capable app shell is cached by `sw.js`.

When you change any app file, bump `CACHE_VERSION` in `sw.js` so returning visitors receive the update. On Vercel, `vercel.json` keeps `sw.js` freshly revalidated.

If an already-installed PWA says the site is unreachable after a redeploy, open the website in the browser once so the service worker can update, fully close the installed app, then reopen it. Uninstall/reinstall only as a last resort. The manifest starts the app at `/` (not `/index.html`), which avoids Vercel's redirect-breaking navigation inside the service worker.
