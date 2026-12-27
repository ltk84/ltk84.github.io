/* Made-up progress for the trial copy. Nothing here is real. */
(function () {
  var KEY = 'aws-saa-thu.history', DAY = 86400000, now = Date.now(), C = window.SAA_CARDS, events = [], items = {}, k;
  if (localStorage.getItem(KEY)) return;
  function two(n) { return ('0' + n).slice(-2); }
  function iso(ms) { var d = new Date(ms); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function put(ms, kind, item, value, data) { events.push(['sample-' + (events.length + 1), Math.round(ms), kind, item, value, data || null]); }
  C.forEach(function (c, i) {
    if (/^\d+$/.test(c.id)) items[c.id] = [2, 4 + i % 20, 2300, i % 4 ? i * 7 % 15 : -(i % 3), i % 9 === 1 ? 3 : i % 2, 6, 9];
  });
  put(now - 3 * DAY, 'anki', '', 0, { asOf: iso(now), items: items });
  put(now - 3 * DAY, 'set', 'exam', 0, iso(now + 7 * DAY));
  for (k = 0; k < 12; k++) put(now - DAY + k * 20000, 'card', C[k * 5].id, k % 6 ? 3 : 1);
  put(now - 3600000, 'set', 'wrong', 0, { cards: C.filter(function (c, i) { return i % 60 === 7 || (c.src && i % 2 === 0); }).map(function (c) { return c.id; }) });
  localStorage.setItem(KEY, JSON.stringify({ v: 3, user: null, seq: 0, events: events, unsent: [] }));
})();
