/* Run with: node --test aws-saa/_test/sync.test.js
   Two devices against a pretend saa_history table. The real table's access
   rules are checked in the database itself, not here. */
const test = require('node:test');
const assert = require('node:assert');
const core = require('../core.js');
const create = require('../sync.js');

const T0 = new Date(2026, 11, 25, 12).getTime(), MIN = 60000;
const settle = () => new Promise((r) => setTimeout(r, 0));

/* Behaves like PostgREST on an append-only table with one page capped at 300 rows. */
function server() {
  const s = { rows: [], seq: 0, down: false, posts: 0, tokens: 0, expired: false };
  const reply = (status, body) => Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)) });
  s.fetch = (url, init) => {
    const u = new URL(url), h = init.headers;
    if (s.down) return Promise.reject(new TypeError('Load failed'));
    assert.ok(h.apikey.startsWith('sb_publishable_'));
    if (u.pathname === '/auth/v1/token') {
      const b = JSON.parse(init.body);
      if (b.password && b.password !== 'right') return reply(400, { error_code: 'invalid_credentials' });
      if (b.refresh_token && s.revoked) return reply(400, { error_code: 'refresh_token_not_found' });
      s.expired = false;
      const user = b.email ? b.email[0] : 'a';
      return reply(200, { access_token: user + ++s.tokens, refresh_token: 'r', expires_in: 3600, user: { id: user, email: user + '@x' } });
    }
    if (u.pathname.startsWith('/auth/v1/logout')) return reply(204);
    if (s.expired) return reply(401, { message: 'JWT expired' });
    const user = /^Bearer (\w)/.exec(h.Authorization)[1];
    if (init.method === 'POST') {
      s.posts++;
      JSON.parse(init.body).forEach((r) => {
        if (!s.rows.some((x) => x.user === user && x.id === r.id)) s.rows.push({ user, seq: ++s.seq, ...r });
      });
      if (s.loseAnswer) { s.loseAnswer = false; return Promise.reject(new TypeError('Load failed')); }
      return reply(201);
    }
    const from = +u.searchParams.get('seq').slice(3);
    return reply(200, s.rows.filter((r) => r.user === user && r.seq > from).slice(0, 300).map(({ user: _, ...r }) => r));
  };
  return s;
}
function device(srv, box = {}) {
  const d = { box, changes: 0, isFull: false };
  d.start = () => {
    d.sync = create({
      core, fetch: srv.fetch, status() {}, changed() { d.changes++; }, full(x) { d.isFull = x; },
      storage: {
        getItem: (k) => (k in box ? box[k] : null), removeItem: (k) => { delete box[k]; },
        setItem: (k, v) => { if (d.quota) throw new Error('quota'); box[k] = String(v); }
      }
    });
  };
  d.start();
  d.do = (kind, item, value, data, at) => { const e = core.event(kind, item, value, data, T0 + at * MIN); d.sync.add([e]); return e; };
  d.state = () => core.build(d.sync.events());
  d.in = (who = 'a@x') => d.sync.signIn(who, 'right', () => d.agree);
  return d;
}

test('both devices used offline: every answer is kept and both end up the same', async () => {
  const srv = server(), phone = device(srv), mac = device(srv);
  await phone.in(); await mac.in();
  srv.down = true;
  // the same card on both, a different card on each, a quiz on each
  phone.do('card', 'shared', 3, null, 0); mac.do('card', 'shared', 1, null, 5);
  phone.do('card', 'p', 4, null, 1); mac.do('card', 'm', 3, null, 2);
  phone.do('quiz', '', 7, { all: 10, timed: true, topic: 0 }, 9); mac.do('quiz', '', 3, { all: 5, timed: false, topic: 0 }, 8);
  await phone.sync.sync(); await mac.sync.sync();
  assert.strictEqual(phone.sync.status().state, 'offline');
  assert.strictEqual(phone.sync.waiting(), 3);
  srv.down = false;
  await phone.sync.sync(); await mac.sync.sync(); await phone.sync.sync();
  const a = phone.state(), b = mac.state();
  assert.deepStrictEqual(a, b);
  assert.strictEqual(core.peekLog(a, core.dayOf(T0))[0], 4);
  assert.strictEqual(a.c.shared[5], 2, 'both answers to the shared card count');
  assert.deepStrictEqual(a.quizzes.map((q) => q.right), [3, 7]);
  assert.strictEqual(phone.sync.waiting() + mac.sync.waiting(), 0);
});

test('work done before signing in is sent, and Anki progress reaches the other device', async () => {
  const srv = server(), mac = device(srv), phone = device(srv);
  mac.sync.add([['anki-20261225', T0, 'anki', '', 0, { asOf: '2026-12-25', items: { 1: [2, 28, 1950, 0, 3, 13, 28] } }]]);
  phone.do('card', '1', 3, null, 1);
  await mac.in(); await phone.in(); await mac.sync.sync();
  assert.deepStrictEqual(phone.state(), mac.state());
  assert.strictEqual(phone.state().c['1'][2], 55);
  assert.ok(phone.changes > 0);
});

test('a lost reply is sent again without doubling anything', async () => {
  const srv = server(), phone = device(srv);
  await phone.in();
  srv.loseAnswer = true;
  phone.do('card', 'x', 3, null, 0);
  await phone.sync.sync();
  assert.strictEqual(phone.sync.waiting(), 1);
  await phone.sync.sync();
  assert.deepStrictEqual([phone.sync.waiting(), srv.rows.length, phone.sync.events().length], [0, 1, 1]);
});

test('undo on one device takes the answer back on the other', async () => {
  const srv = server(), phone = device(srv), mac = device(srv);
  await phone.in(); await mac.in();
  const e = phone.do('card', 'x', 1, null, 0);
  await phone.sync.sync(); await mac.sync.sync();
  assert.ok(mac.state().c.x);
  phone.do('undo', e[0], 0, null, 1);
  await phone.sync.sync(); await mac.sync.sync();
  assert.strictEqual(mac.state().c.x, undefined);
});

test('long histories go in batches and pages', async () => {
  const srv = server(), phone = device(srv), mac = device(srv);
  for (let i = 0; i < 1050; i++) phone.sync.add([core.event('card', 'c' + i, 3, null, T0 + i)]);
  await phone.in(); await mac.in();
  assert.strictEqual(srv.posts, 6);
  assert.strictEqual(mac.sync.events().length, 1050);
});

test('rows that land late, behind ones already fetched, are still found', async () => {
  const srv = server(), mac = device(srv);
  await mac.in();
  for (let i = 1; i <= 20; i++) srv.rows.push({ user: 'a', seq: i + 100, id: 'fast-' + i, at_ms: T0, kind: 'card', item: 'x', value: 3, data: null });
  await mac.sync.sync();
  srv.rows.unshift({ user: 'a', seq: 50, id: 'slow-1', at_ms: T0, kind: 'card', item: 'y', value: 3, data: null });
  await mac.sync.sync();
  assert.strictEqual(mac.sync.events().length, 21);
});

test('sign-in: wrong password, expired token, ended session', async () => {
  const srv = server(), phone = device(srv);
  await assert.rejects(phone.sync.signIn('a@x', 'wrong', () => false), /Sai email hoặc mật khẩu/);
  assert.strictEqual(phone.sync.email(), null);
  await phone.in();
  srv.expired = true;
  phone.do('card', 'x', 3, null, 0);
  await phone.sync.sync();
  assert.deepStrictEqual([phone.sync.status().state, srv.rows.length], ['done', 1]);
  srv.expired = srv.revoked = true;
  phone.do('card', 'y', 3, null, 1);
  await phone.sync.sync();
  assert.strictEqual(phone.sync.email(), null);
  assert.strictEqual(phone.sync.waiting(), 1, 'nothing is dropped when the session ends');
  srv.revoked = false;
  await phone.in();
  assert.strictEqual(srv.rows.length, 2);
});

test('signing out keeps the progress; another account never mixes in silently', async () => {
  const srv = server(), phone = device(srv);
  await phone.in(); phone.do('card', 'x', 3, null, 0); await phone.sync.sync();
  await phone.sync.signOut();
  phone.start(); // reload
  assert.ok(phone.state().c.x);
  phone.agree = false;
  await assert.rejects(phone.in('b@x'), /giữ nguyên/);
  assert.strictEqual(phone.sync.email(), null);
  phone.agree = true;
  await phone.in('b@x');
  assert.strictEqual(phone.sync.events().length, 0);
  assert.ok(!srv.rows.some((r) => r.user === 'b'));
});

test('two tabs of one browser do not overwrite each other', async () => {
  const srv = server(), box = {}, one = device(srv, box), two = device(srv, box);
  await one.in(); two.start();
  one.do('card', 'x', 3, null, 0); two.sync.storageChanged('aws-saa.history');
  two.do('card', 'y', 3, null, 1); one.sync.storageChanged('aws-saa.history');
  assert.strictEqual(one.sync.events().length, 2);
  await one.sync.sync();
  assert.strictEqual(srv.rows.length, 2);
});

test('full storage is reported and the session still syncs', async () => {
  const srv = server(), phone = device(srv);
  await phone.in();
  phone.quota = true;
  phone.do('card', 'x', 3, null, 0);
  assert.ok(phone.isFull);
  await phone.sync.sync(); await settle();
  assert.strictEqual(srv.rows.length, 1);
});

test('a kind of event that an older page skipped is fetched after the page is updated', async () => {
  const srv = server(), phone = device(srv);
  await phone.in();
  srv.rows.push({ user: 'a', seq: ++srv.seq, id: 'missed-1', at_ms: T0, kind: 'set', item: 'wrong', value: 0, data: { cards: ['m-artifact'] } });
  const old = JSON.parse(phone.box['aws-saa.history']); // what the older page left behind: past the row, without it
  delete old.reads; old.seq = 5000;
  phone.box['aws-saa.history'] = JSON.stringify(old);
  phone.start();
  await phone.sync.sync();
  assert.ok(phone.state().w['m-artifact']);
  assert.strictEqual(JSON.parse(phone.box['aws-saa.history']).seq, 1);
});
