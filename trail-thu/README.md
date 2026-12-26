---
published: false
---
# Canh cut-off

Race-day page for the 50K Elephant (9 Jan 2027): position on the route, next cut-off, time to spare, pace needed.
Everything runs and stays on the phone. No server, no account.

- `core.js`: maths, no DOM. All assumptions are in the `A` object at the top.
- `race.js`: official time chart. `route.js`: route drawn from the public map on the race page, not the organisers' GPX. A GPX loaded in the page replaces it, on that phone only.
- `info.js`: gear, schedule, stations and food rules, with page numbers of the Runner Guide. `art.js`: the pictures and icons. `font/`: Barlow Condensed (OFL).
- Served from `trail-thu/` it is the trial: own storage key and own offline copy, starting from the settings of `trail/`. To release, copy the folder over `trail/`.
- After changing any file, raise the number in `NAME` in `sw.js`, or phones keep the old copy.
- Tests: `node --test _test/core.test.js`, `node _test/sim.js`, `node _test/page.js <path to jsdom>`.
