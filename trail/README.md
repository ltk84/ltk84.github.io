---
published: false
---
# Cairn

Race-day page for the 50K Elephant (9 Jan 2027): position on the route, next cut-off, time to spare, pace needed.
Everything runs and stays on the phone. No server, no account.

- `core.js`: maths, no DOM. All assumptions are in the `A` object at the top.
- `race.js`: official time chart. `route.js`: the organisers' GPX of 10 Dec 2026, fitted to that chart by `_test/route-from-gpx.js`. A GPX loaded in the page replaces it, on that phone only.
- `info.js`: gear, schedule, stations and food rules, with page numbers of the Runner Guide. `art.js`: the pictures and icons. `font/`: Barlow Condensed (OFL).
- `trail-thu/` is the earlier trial, same code: own storage key and own offline copy. `trail/` takes over what was saved there once (`took` in `load`).
- After changing any file, raise `V` in `sw.js` and every `?v=` in `index.html` to the same number, or phones keep the old copy or mix two versions.
- Tests: `node --test _test/core.test.js`, `node _test/sim.js`, `node _test/page.js <path to jsdom>`.
