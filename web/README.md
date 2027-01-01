# dottio.co.uk

Everything the address serves, run by one free Cloudflare Worker (`worker.js`). On its timer the Worker copies the files listed in `files.json` from this folder, at one fixed commit, into its own store, so nothing depends on GitHub after that. Add a file here and it must go in `files.json` too. The address itself is registered at IONOS and pointed at Cloudflare. Separate from the test app; nothing here touches it.

- `/7K2MQ9WD` is the code on the first 6x4 test print. It opens `public/scan/`: point the phone at the print and the pink dottio lifts off it. If the print isn't found within 4 seconds, the card arrives anyway.
- A 12-character code is a real print. `worker.js` asks the app's server (the `dottio-app` Worker, bound as `APP`) for its page at `/p/<code>`, so the card, its words and what happens next all come from one place.
- The first test print carries a shorter code, 7K2MQ9WD. `SAME` in `worker.js` sends it on to a real print's code, so it always opens the app's newest card. Small letters work as well as capitals.
- `public/scan/` is the test print's first page, with its own copy of the card. Nothing links to it now.
- `/` is a holding page until the website is ready. Search engines are told not to list anything yet.
- `public/scan/card/` is the walkthrough's own card page with a few changes (see-through behind, any phone height, Safari's cut-out, fonts from here and not Google).
- Only stand-in people are in here. This repository is public, so never add a family photo.

Try it, in this folder: `python3 -m http.server 8798`, then `npx wrangler dev --test-scheduled`, open http://localhost:8787/__scheduled once to copy the files, then http://localhost:8787/7K2MQ9WD
