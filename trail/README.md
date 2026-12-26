---
published: false
---
# Canh cut-off

Race-day page for the 50K Elephant (9 Jan 2027): position on the route, next cut-off, time to spare, pace needed.
Everything runs and stays on the phone. No server, no account.

- `core.js`: maths, no DOM. All assumptions are in the `A` object at the top.
- `race.js`: official time chart. `route.js`: route drawn from the public map on the race page, not the organisers' GPX. A GPX loaded in the page replaces it, on that phone only.
- After changing any file, raise `NAME` in `sw.js`, or phones keep the old copy.
- Tests: `node --test _test/core.test.js`, `node _test/sim.js`, `node _test/page.js <path to jsdom>`.
