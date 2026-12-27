/* Run with: node --test aws-saa/_test/core.test.js
   Folders starting with an underscore are not published by GitHub Pages. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '..');
global.window = {};
require('../questions.js');
require('../cards.js');
require('../cards-more.js');
const core = require('../core.js');
const Q = window.SAA_QUESTIONS;
const C = window.SAA_CARDS;
const NOW = new Date(2026, 11, 25, 12, 0, 0).getTime();
const TODAY = core.dayOf(NOW);
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const topics = new Set(core.TOPICS.map((t) => t[0]));

test('every question is complete', () => {
  assert.strictEqual(new Set(Q.map((q) => q.id)).size, Q.length);
  for (const q of Q) {
    const right = core.rightCount(q);
    assert.ok(topics.has(q.t), q.id + ' topic');
    assert.ok(core.DOMAINS[q.d], q.id + ' domain');
    assert.ok((right === 1 && q.o.length === 4) || (right === 2 && q.o.length === 5), q.id + ' options');
    assert.strictEqual(right === 2, /Which TWO/.test(q.q), q.id + ' wording');
    assert.strictEqual(new Set(q.o.map((o) => o[1])).size, q.o.length, q.id + ' duplicate option');
    for (const o of q.o) assert.ok(o[2] && o[2].length > 15, q.id + ' explanation');
    assert.ok(q.v.length >= 3 && q.v.length <= 4 && q.v.every((x) => x.length <= 26), q.id + ' path');
    assert.match(q.src, /^https:\/\/docs\.aws\.amazon\.com\/[^?#]+\.html$/, q.id);
  }
});

test('explanations never point at an option by letter or position', () => {
  for (const q of Q) for (const o of q.o) {
    assert.doesNotMatch(o[2], /(đáp án|lựa chọn|phương án|câu) ([A-E]\b|\d|trên|dưới|đầu|cuối)/i, q.id);
  }
});

test('the deck is whole and holds only the markup the page expects', () => {
  assert.strictEqual(C.filter((c) => /^\d+$/.test(c.id)).length, 424); // the Anki deck, whose ids carry the study history
  assert.strictEqual(new Set(C.map((c) => c.id)).size, C.length);
  for (const c of C) {
    assert.ok(topics.has(c.t), c.id);
    assert.doesNotMatch(c.f + c.b, /<(?!\/?(b|code)>|br>)/, c.id + ' has other markup');
    if (c.c) {
      assert.match(core.clozeHtml(c.f, c.c, false), /class="blank">&nbsp;\?/, c.id);
      assert.doesNotMatch(core.clozeHtml(c.f, c.c, true), /\{\{|\}\}/, c.id);
    } else assert.doesNotMatch(c.f, /\{\{c\d/, c.id);
  }
});

test('cards written for this page name their source and draw a headline answer', () => {
  const own = C.filter((c) => !/^\d+$/.test(c.id));
  assert.ok(own.length > 0);
  for (const c of own) {
    assert.match(c.id, /^m-[a-z0-9-]{3,38}$/);
    assert.match(c.src, /^https:\/\/docs\.aws\.amazon\.com\/[^?#]+\.html$/, c.id);
    const back = core.parseBack(c.b);
    assert.ok(back.head && !back.compare && back.points.length >= 2, c.id + ' back');
  }
});

test('no review history is published with the page', () => {
  for (const f of ['cards.js', 'cards-more.js', 'questions.js', 'app.js', 'core.js', 'visuals.js', 'sync.js', 'index.html']) {
    assert.doesNotMatch(fs.readFileSync(path.join(dir, f), 'utf8'), /"(lapses|ivl_days|due_in_days|reps|items|asOf)"\s*:/, f);
  }
});

test('grading needs exactly the right set', () => {
  const two = Q.find((q) => core.rightCount(q) === 2);
  const right = two.o.map((o, i) => (o[0] ? i : -1)).filter((i) => i >= 0);
  assert.ok(core.isRight(two, right));
  assert.ok(!core.isRight(two, [right[0]]));
  assert.ok(!core.isRight(two, []));
  assert.ok(!core.isRight(two, right.concat(two.o.findIndex((o) => !o[0]))));
});

test('new questions come first, then wrong ones, then right ones', () => {
  const s = core.emptyState();
  const list = Q.slice(0, 6);
  core.recordAnswer(s, list[0].id, true, NOW);
  core.recordAnswer(s, list[1].id, false, NOW);
  const ids = core.pickQuestions(list, s, 0, 0).map((q) => q.id);
  assert.strictEqual(ids[4], list[1].id);
  assert.strictEqual(ids[5], list[0].id);
  assert.strictEqual(core.pickQuestions(Q, s, 11, 5).length, 5);
  assert.ok(core.pickQuestions(Q, s, 11, 0).every((q) => q.t === 11));
});

const card = (over) => Object.assign({ type: core.REVIEW, due: TODAY, ivl: 10, ease: 2500, lapses: 0, reps: 5, step: 0 }, over);
const fresh = { type: core.NEW, due: 0, ivl: 0, ease: 2500, lapses: 0, reps: 0, step: 0 };

test('a new card goes through 1 and 10 minutes, then 1 day', () => {
  assert.deepStrictEqual(core.previews(fresh, NOW), ['1 phút', '6 phút', '10 phút', '4 ngày']);
  const step = core.answer(fresh, 3, NOW);
  assert.strictEqual(step.type, core.LEARN);
  assert.deepStrictEqual(core.previews(step, NOW), ['1 phút', '10 phút', '1 ngày', '4 ngày']);
  const done = core.answer(step, 3, NOW);
  assert.deepStrictEqual([done.type, done.ivl, done.due, done.ease], [core.REVIEW, 1, TODAY + 1, 2500]);
});

test('a review grows like Anki: Hard 1.2, Good ease, Easy ease times 1.3', () => {
  assert.deepStrictEqual([2, 3, 4].map((r) => core.answer(card(), r, NOW).ivl), [12, 25, 33]);
  assert.deepStrictEqual([1, 2, 3, 4].map((r) => core.answer(card(), r, NOW).ease), [2300, 2350, 2500, 2650]);
  // six days late: Good counts half of the delay, Easy all of it
  assert.deepStrictEqual([2, 3, 4].map((r) => core.answer(card({ due: TODAY - 6 }), r, NOW).ivl), [12, 33, 52]);
  assert.strictEqual(core.answer(card({ ease: 1300 }), 1, NOW).ease, 1300);
});

test('buttons never run backwards, and early reviews gain little', () => {
  for (const ivl of [1, 2, 3, 28, 200]) for (const ease of [1300, 2500]) for (const late of [-3, 0, 40]) {
    const c = card({ ivl, ease, due: TODAY - late });
    const [h, g, e] = [2, 3, 4].map((r) => core.answer(c, r, NOW).ivl);
    assert.ok(h <= g && g <= e && h >= 1, [ivl, ease, late, h, g, e].join());
  }
  assert.strictEqual(core.answer(card({ due: TODAY + 10 }), 3, NOW).ivl, 10);
});

test('forgetting a review costs a lapse, 10 minutes, then 1 day', () => {
  const again = core.answer(card({ ivl: 28 }), 1, NOW);
  assert.deepStrictEqual([again.type, again.lapses, again.due - NOW], [core.RELEARN, 1, 600000]);
  assert.strictEqual(core.answer(again, 3, NOW).ivl, 1);
});

const anki = { asOf: '2026-12-25', items: { a: [2, 28, 1950, 0, 3, 13, 28], b: [2, 9, 2300, 2, 0, 4, 7], c: [0, 0, 2500, 0, 0, 0, 0], d: [3, 1, 2100, 0, 1, 9, 0] } };
const withAnki = () => Object.assign(core.emptyState(), { anki });

test('the page continues from the Anki schedule', () => {
  const s = withAnki();
  assert.ok(core.isDue(core.getCard(s, 'a'), NOW));
  assert.ok(!core.isDue(core.getCard(s, 'b'), NOW));
  assert.ok(core.isDue(core.getCard(s, 'b'), NOW + 2 * 86400000));
  assert.strictEqual(core.getCard(s, 'c').type, core.NEW);
  assert.ok(core.isDue(core.getCard(s, 'd'), NOW));
  assert.strictEqual(core.recordCard(s, 'a', 3, NOW).ivl, 55); // 28 days at ease 1.95
  assert.strictEqual(core.getCard(s, 'a').due, TODAY + 55);
});

test('a newer Anki snapshot replaces only what it knows better', () => {
  const day = 86400000, events = [
    ['anki-first', NOW, 'anki', '', 0, anki],
    ['card-first', NOW + day, 'card', 'a', 3, null],
    ['anki-later', NOW, 'anki', '', 0, { asOf: '2026-12-28', items: { a: [2, 60, 1950, 59, 3, 14, 1] } }]
  ];
  assert.strictEqual(core.build(events.slice(0, 2)).c.a[2], 56); // a day late: (28 + 0.5) * 1.95
  const s = core.build(events); // Anki saw the card on the 27th, after the answer here on the 26th
  assert.strictEqual(core.getCard(s, 'a').ivl, 60);
  assert.strictEqual(core.peekLog(s, TODAY + 1)[0], 1);
  events[2][5] = { asOf: '2026-12-28', items: { a: [2, 28, 1950, -3, 3, 13, 31] } }; // not seen in Anki since
  assert.strictEqual(core.getCard(core.build(events), 'a').due, TODAY + 1 + core.build(events).c.a[2]);
  assert.ok(core.getCard(core.build(events), 'a').ivl > 50);
});

test('a round mixes due and new cards and respects the daily limit', () => {
  const s = core.emptyState();
  s.s.fresh = 3;
  assert.strictEqual(core.makeRound(C, s, 0, 'today', 20, NOW).length, 3);
  C.slice(0, 40).forEach((c) => { s.c[c.id] = [2, TODAY, 5, 2500, 0, 3, 0, NOW - 5 * 86400000]; });
  const round = core.makeRound(C, s, 0, 'today', 20, NOW);
  assert.strictEqual(round.length, 20);
  assert.strictEqual(new Set(round.map((c) => c.id)).size, 20);
  assert.strictEqual(round.filter((c) => core.getCard(s, c.id).type === core.NEW).length, 3);
  core.recordCard(s, round.find((c) => core.getCard(s, c.id).type === core.NEW).id, 3, NOW);
  assert.strictEqual(core.freshLeft(s, NOW), 2);
});

/* 40 due cards, 20 known but not due, the rest new */
function studied(fresh) {
  const s = core.emptyState();
  s.s.fresh = fresh;
  C.slice(0, 60).forEach((c, i) => { s.c[c.id] = [2, TODAY + (i < 40 ? 0 : 9), 10, 2500, i % 5 ? 0 : 4, 6, 0, NOW - 9 * 86400000]; });
  return s;
}
const isNew = (s) => (x) => core.getCard(s, x.id || x).type === core.NEW;
const openRound = (list, filter) => ({ kind: 'cards', topic: 0, filter, queue: list.map((c) => c.id), learning: [], size: list.length, finished: 0 });

test('with 0 new cards a day, only the choice made of new cards gives any', () => {
  const s = studied(0);
  for (const filter of ['today', 'often', 'all']) assert.strictEqual(core.makeRound(C, s, 0, filter, 500, NOW).filter(isNew(s)).length, 0, filter);
  assert.ok(core.makeRound(C, s, 0, 'new', 20, NOW).every(isNew(s)));
});

test('the number on a button is the number of cards its round can hold', () => {
  for (const fresh of [0, 7, 30]) {
    const s = studied(fresh);
    for (const filter of ['today', 'new', 'often', 'all']) {
      for (const topic of [0, C[0].t, 12]) {
        assert.strictEqual(core.makeRound(C, s, topic, filter, 500, NOW).length, core.roundCount(C, s, topic, filter, NOW), filter + ' ' + fresh);
      }
    }
  }
});

test('an open round follows a lower limit and keeps what was rated', () => {
  const s = studied(5), run = openRound(core.makeRound(C, s, 0, 'today', 20, NOW), 'today');
  assert.strictEqual(run.queue.filter(isNew(s)).length, 5);
  const rated = run.queue.find(isNew(s));
  run.queue.splice(run.queue.indexOf(rated), 1);
  core.recordCard(s, rated, 3, NOW);
  run.learning.push(rated);
  const same = JSON.stringify(run);
  core.fitRound(run, s, NOW);
  assert.strictEqual(JSON.stringify(run), same); // nothing changed, so nothing moves
  s.s.fresh = 0;
  core.fitRound(run, s, NOW);
  assert.strictEqual(run.queue.filter(isNew(s)).length, 0);
  assert.deepStrictEqual([run.queue.length, run.learning, run.size], [15, [rated], 16]);
  s.s.fresh = 3; // one of the three is used already
  const wide = openRound(core.makeRound(C, studied(9), 0, 'all', 40, NOW), 'all');
  core.fitRound(wide, s, NOW);
  assert.strictEqual(wide.queue.filter(isNew(s)).length, 2);
  const onlyNew = openRound(core.makeRound(C, s, 0, 'new', 20, NOW), 'new');
  core.fitRound(onlyNew, s, NOW);
  assert.strictEqual(onlyNew.queue.length, 20); // chosen on purpose, past the limit
});

test('an open round drops cards the other device has done, but never the one on screen', () => {
  const s = studied(0), run = openRound(core.makeRound(C, s, 0, 'today', 20, NOW), 'today');
  const [a, b, c] = run.queue;
  core.recordCard(s, a, 3, NOW);
  core.recordCard(s, b, 3, NOW);
  core.recordCard(s, c, 1, NOW);
  core.fitRound(run, s, NOW, b);
  assert.deepStrictEqual([run.queue.length, run.queue.includes(a), run.queue.includes(b), run.queue.includes(c)], [19, false, true, true]);
  const ahead = openRound(core.makeRound(C, s, 0, 'all', 30, NOW), 'all'), n = ahead.queue.length;
  core.fitRound(ahead, s, NOW);
  assert.strictEqual(ahead.queue.length, n); // studying ahead stays allowed
});

test('a forgotten card comes back when its wait ends, or at the end of the round', () => {
  const s = withAnki(), run = { queue: ['b'], learning: ['a'] };
  core.recordCard(s, 'a', 1, NOW);
  assert.strictEqual(core.nextInRound(run, s, NOW + 60000), 'b');
  assert.strictEqual(core.nextInRound(run, s, NOW + 600000), 'a');
  assert.strictEqual(core.nextInRound({ queue: [], learning: ['a'] }, s, NOW), 'a');
  assert.strictEqual(core.nextInRound({ queue: [], learning: [] }, s, NOW), null);
});

test('the study day ends at 4 am and the streak survives until the next evening', () => {
  const at = (d, h) => new Date(2026, 11, d, h, 30).getTime(), s = core.emptyState();
  assert.strictEqual(core.dayOf(at(26, 0)), core.dayOf(at(25, 23)));
  assert.strictEqual(core.dayOf(at(26, 5)), core.dayOf(at(25, 23)) + 1);
  core.recordCard(s, C[0].id, 3, at(24, 23));
  core.recordCard(s, C[1].id, 3, at(26, 0));
  assert.strictEqual(core.streak(s, core.dayOf(at(26, 12))), 2);
  assert.strictEqual(core.streak(s, core.dayOf(at(27, 12))), 0);
});

test('forecast and solidity', () => {
  const s = withAnki(), list = ['a', 'b', 'c', 'd'].map((id) => ({ id, t: 1 }));
  assert.deepStrictEqual(core.forecast(list, s, NOW, 4), [2, 0, 1, 0]);
  assert.strictEqual(core.solidity(list.slice(2, 3), s, 1), 0);
  assert.strictEqual(core.solidity(list.slice(0, 1), s, 1), 1);
});

test('card backs split into an answer, a comparison or points', () => {
  assert.deepStrictEqual(core.parseBack('<b>AWS X</b><br>• one<br>• two'), { head: 'AWS X', points: [{ text: 'one' }, { text: 'two' }], compare: false });
  const vs = core.parseBack('• <b>A</b>: x<br>• <b>B</b> (y): z');
  assert.ok(vs.compare && vs.points[1].term === 'B (y)');
  for (const c of C) { // no card may lose words
    const b = core.parseBack(c.b), plain = (h) => h.replace(/<[^>]+>/g, '').replace(/[•\s:,\-]/g, '');
    assert.strictEqual(plain(b.head + b.points.map((p) => (p.term || '') + p.text).join('')), plain(c.b.replace(/<br>/g, '')), c.id);
  }
});

test('replaying gives the same state in any order, and undo takes an answer back', () => {
  let n = 0;
  const ev = (kind, item, value, data, at) => core.event(kind, item, value, data, NOW + at * 60000, () => (n++ % 97) / 97);
  const list = [
    ev('card', C[0].id, 3, null, 0), ev('card', C[0].id, 3, null, 11), ev('card', C[1].id, 1, null, 1),
    ev('question', 'mon-01', 0, null, 2), ev('question', 'mon-01', 1, null, 3),
    ev('quiz', '', 4, { all: 5, timed: false, topic: 0 }, 4), ev('set', 'exam', 0, '2027-02-01', 5), ev('set', 'fresh', 30, null, 6)
  ];
  const s = core.build(list);
  assert.deepStrictEqual(core.build(list.slice().reverse()), s);
  assert.strictEqual(s.c[C[0].id][0], core.REVIEW);
  assert.deepStrictEqual([s.s.exam, s.s.fresh, s.quizzes.length, s.quizzes[0].right], ['2027-02-01', 30, 1, 4]);
  assert.deepStrictEqual(Array.from(s.q['mon-01']).slice(0, 3), [1, 1, 1]);
  const live = core.emptyState();
  list.forEach((e) => core.apply(live, e));
  assert.deepStrictEqual(live.c, s.c);
  const undone = core.build(list.concat([ev('undo', list[2][0], 0, null, 7)]));
  assert.strictEqual(undone.c[C[1].id], undefined);
  assert.strictEqual(core.peekLog(undone, TODAY)[0], 2);
  assert.deepStrictEqual(core.readFile(core.writeFile(list)), list);
});

test('bad files and bad events are refused', () => {
  assert.throws(() => core.readFile('not json'), /không đọc được/);
  assert.throws(() => core.readFile('{"a":1}'), /không phải file tiến độ/);
  assert.throws(() => core.readFile('{"format":"aws-saa-progress","version":2}'), /phiên bản khác/);
  assert.throws(() => core.readFile('{"format":"aws-saa-progress","version":3,"events":[["abcde",1,"card","x",3,null]]}'), /không có tiến độ/);
  const ok = ['abcde', NOW, 'card', 'x', 3, null];
  assert.deepStrictEqual(core.readEvent(ok), ok);
  for (const [i, bad] of [[0, 'a b c d'], [1, '1'], [2, 'other'], [3, '__proto__'], [3, '<b>'], [4, 5], [4, '3']]) {
    const e = ok.slice();
    e[i] = bad;
    assert.strictEqual(core.readEvent(e), null, String(bad));
  }
});

/* ---- cards missed in a mock exam ---- */
const missedEvent = (cards, at) => ['missed-' + at, at, 'set', 'wrong', 0, { cards }];

test('missed cards come first and may go past the daily limit in their own round', () => {
  const list = C.slice(0, 40);
  const ids = [list[30], list[31], list[32]].map((c) => c.id);
  const s = core.build([missedEvent(ids, NOW), core.event('set', 'fresh', 1, null, NOW)]);
  assert.strictEqual(core.roundCount(list, s, 0, 'wrong', NOW), 3);
  assert.deepStrictEqual(core.makeRound(list, s, 0, 'wrong', 20, NOW).map((c) => c.id).sort(), ids.slice().sort());
  const today = core.makeRound(list, s, 0, 'today', 20, NOW);
  assert.strictEqual(today.length, 1);
  assert.ok(ids.includes(today[0].id));
  s.s.fresh = 0;
  assert.strictEqual(core.makeRound(list, s, 0, 'today', 20, NOW).length, 0);
  s.s.fresh = 20;
  assert.deepStrictEqual(core.makeRound(list, s, 0, 'today', 20, NOW).slice(0, 3).map((c) => c.id).sort(), ids.slice().sort());
});

test('in a round of missed cards the least settled come first', () => {
  const list = C.slice(0, 4), ids = list.map((c) => c.id);
  const s = core.build([missedEvent(ids, NOW)]);
  s.c[ids[0]] = [core.REVIEW, TODAY + 9, 9, 2500, 0, 3, 0, NOW];
  s.c[ids[1]] = [core.REVIEW, TODAY + 2, 2, 2500, 0, 3, 0, NOW];
  s.c[ids[2]] = [core.REVIEW, TODAY, 30, 2500, 0, 3, 0, NOW];
  assert.deepStrictEqual(core.makeRound(list, s, 0, 'wrong', 20, NOW).map((c) => c.id), [ids[3], ids[2], ids[1], ids[0]]);
});

test('marking cards as missed leaves their review schedule alone', () => {
  const id = C[0].id;
  const review = [core.event('card', id, 4, null, NOW - 5000)];
  assert.deepStrictEqual(core.build(review.concat([missedEvent([id], NOW)])).c, core.build(review).c);
});

test('a list of missed cards is checked like any other event', () => {
  const good = missedEvent([C[0].id, 'm-artifact'], NOW);
  assert.deepStrictEqual(core.readEvent(good), good);
  for (const cards of [[], ['<b>'], [1], 'x', null]) assert.strictEqual(core.readEvent(missedEvent(cards, NOW)), null);
  assert.strictEqual(core.readEvent(['missed-1', NOW, 'set', 'wrong', 0, null]), null);
});

test('a card id that no longer exists does not break the page', () => {
  const s = core.build([missedEvent(['m-gone'], NOW)]);
  assert.strictEqual(core.roundCount(C, s, 0, 'wrong', NOW), 0);
});
