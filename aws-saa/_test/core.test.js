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
    assert.match(q.src, /^https:\/\/docs\.aws\.amazon\.com\/[^?#]+\.html$/, q.id);
  }
});

test('explanations never point at an option by letter or position', () => {
  for (const q of Q) for (const o of q.o) {
    assert.doesNotMatch(o[2], /(đáp án|lựa chọn|phương án|câu) ([A-E]\b|\d|trên|dưới|đầu|cuối)/i, q.id);
  }
});

test('the deck is whole and holds only the markup the page expects', () => {
  assert.strictEqual(C.length, 424);
  assert.strictEqual(new Set(C.map((c) => c.id)).size, 424);
  for (const c of C) {
    assert.ok(topics.has(c.t), c.id);
    assert.doesNotMatch(c.f + c.b, /<(?!\/?(b|code)>|br>)/, c.id + ' has other markup');
    if (c.c) {
      assert.match(core.clozeHtml(c.f, c.c, false), /class="blank">\[/, c.id);
      assert.doesNotMatch(core.clozeHtml(c.f, c.c, true), /\{\{|\}\}/, c.id);
    } else assert.doesNotMatch(c.f, /\{\{c\d/, c.id);
  }
});

test('no review history is published with the page', () => {
  for (const f of ['cards.js', 'questions.js', 'app.js', 'core.js', 'index.html']) {
    assert.doesNotMatch(fs.readFileSync(path.join(dir, f), 'utf8'), /"?(lapses|ivl_days|due_in_days|reps)"?\s*:/, f);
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

test('Anki progress decides due, new and often wrong', () => {
  const s = core.emptyState();
  s.anki = { asOf: '2026-12-25', items: { a: [1, 0, 3], b: [1, 2, 0], c: [0, 0, 0] } };
  assert.deepStrictEqual(core.cardInfo(s, 'a', TODAY), { seen: true, due: true, often: true, wrong: 3 });
  assert.strictEqual(core.cardInfo(s, 'b', TODAY).due, false);
  assert.strictEqual(core.cardInfo(s, 'b', TODAY + 2).due, true);
  assert.deepStrictEqual(core.cardInfo(s, 'c', TODAY), { seen: false, due: false, often: false, wrong: 0 });
  assert.strictEqual(core.cardInfo(s, 'missing', TODAY).seen, false);
});

test('rating a card moves it on, forgetting brings it back today', () => {
  const s = core.emptyState();
  s.anki = { asOf: '2026-12-25', items: { a: [1, 0, 2] } };
  core.recordCard(s, 'a', true, NOW);
  assert.strictEqual(core.cardInfo(s, 'a', TODAY).due, false);
  assert.strictEqual(core.cardInfo(s, 'a', TODAY + 1).due, true);
  core.recordCard(s, 'a', false, NOW);
  assert.strictEqual(core.cardInfo(s, 'a', TODAY).due, true);
  assert.strictEqual(core.cardInfo(s, 'a', TODAY).often, true);
});

test('export and import round trip, newer record wins', () => {
  const q = byId(Q), c = byId(C), a = core.emptyState(), b = core.emptyState();
  core.recordAnswer(a, 'mon-01', false, NOW);
  core.recordAnswer(b, 'mon-01', true, NOW + 1000);
  core.recordCard(a, C[0].id, true, NOW);
  core.merge(b, core.readFile(core.writeFile(a), q, c));
  assert.strictEqual(b.q['mon-01'][2], 1);
  assert.ok(b.c[C[0].id]);
  core.merge(a, core.readFile(core.writeFile(b), q, c));
  assert.deepStrictEqual(a.q, b.q);
});

test('bad files are refused with a clear message', () => {
  const read = (t) => () => core.readFile(t, byId(Q), byId(C));
  assert.throws(read('not json'), /không đọc được/);
  assert.throws(read('{"a":1}'), /không phải file tiến độ/);
  assert.throws(read('{"format":"aws-saa-progress","version":2}'), /bản mới hơn/);
  assert.throws(read('{"format":"aws-saa-progress","version":1,"q":{"__proto__":[1,1,1,1],"mon-01":["<b>",0,0,1]}}'), /không có tiến độ/);
});
