/* Run with: node --test aws-saa/_test/sound.test.js */
const test = require('node:test');
const assert = require('node:assert');
const create = require('../sound.js');

/* A pretend phone. `state` is what a new audio context starts in. */
function phone({ state = 'running', stored = {}, resume = () => Promise.resolve(), broken = false } = {}) {
  const made = [], notes = [], param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  function Context() {
    if (broken) throw new Error('no audio');
    Object.assign(this, { state, currentTime: 0, destination: {}, closed: false });
    this.createGain = () => ({ gain: param, connect() {} });
    this.createOscillator = () => ({ frequency: {}, connect() {}, start(at) { notes.push(at); }, stop() {} });
    this.resume = () => resume(this);
    this.close = () => { this.closed = true; return Promise.reject(new Error('already closed')); };
    made.push(this);
  }
  const listeners = {}, doc = { hidden: false, addEventListener: (k, f) => { listeners[k] = f; } };
  const storage = { getItem: (k) => stored[k] || null, setItem: (k, v) => { stored[k] = v; } };
  const hide = (yes) => { doc.hidden = yes; listeners.visibilitychange(); };
  return { made, notes, stored, hide, options: { Context, document: doc, storage } };
}
const later = (ms) => new Promise((r) => setTimeout(r, ms || 0));

test('every effect plays, and stays short and quiet', () => {
  for (const name of ['good', 'again', 'streak', 'done']) {
    const p = phone(), score = create.SCORE[name];
    create(p.options).play(name);
    assert.ok(p.notes.length >= score.length, name);
    assert.ok(Math.max(...score.map((n) => n[1] + n[2])) <= 1.3, name + ' length');
    assert.ok(Math.max(...score.map((n) => n[3])) <= 0.3, name + ' level');
  }
  assert.ok(create.SCORE.good.every((n) => n[1] + n[2] <= 0.4)); // heard on almost every card
});

test('muted: nothing is made or played, and the choice is remembered', () => {
  const p = phone(), sound = create(p.options);
  assert.strictEqual(sound.on(), true);
  sound.turn(false);
  sound.wake(); sound.play('good');
  assert.deepStrictEqual([p.made.length, p.notes.length, p.stored['aws-saa.sound']], [0, 0, 'off']);
  const again = create(p.options);
  assert.strictEqual(again.on(), false);
  again.turn(true); // answers with a sound
  assert.ok(p.notes.length > 0);
  assert.strictEqual(create(p.options).on(), true);
});

test('a phone without sound, or that refuses it, never stops the page', async () => {
  const none = phone();
  none.options.Context = undefined;
  const refused = phone({ state: 'suspended', resume: () => Promise.reject(new Error('NotAllowedError')) });
  const thrown = phone({ state: 'interrupted', resume: () => { throw new Error('InvalidStateError'); } });
  const old = phone({ state: 'suspended', resume: () => undefined });
  const locked = phone();
  locked.options.storage = { getItem() { throw new Error('private'); }, setItem() { throw new Error('private'); } };
  for (const p of [none, phone({ broken: true }), refused, thrown, old, locked]) {
    const sound = create(p.options);
    sound.wake(); sound.play('good'); sound.play('no such effect'); sound.turn(false); sound.turn(true);
  }
  await later(5); // an unhandled rejection would fail the run
});

test('a sound that could only start late is dropped', async () => {
  const wait = (ms) => ({ state: 'suspended', resume: (c) => later(ms).then(() => { c.state = 'running'; }) });
  const quick = phone(wait(5)), slow = phone(wait(450));
  create(quick.options).play('good'); create(slow.options).play('good');
  await later(500);
  assert.ok(quick.notes.length > 0);
  assert.strictEqual(slow.notes.length, 0);
});

test('leaving the page lets go of the audio; coming back starts afresh', () => {
  const p = phone(), sound = create(p.options);
  sound.play('good'); p.hide(true);
  assert.ok(p.made[0].closed);
  const n = p.notes.length;
  sound.play('done'); // a timed quiz ran out in the background
  assert.deepStrictEqual([p.made.length, p.notes.length], [1, n]);
  p.hide(false); sound.play('good');
  assert.strictEqual(p.made.length, 2);
});

test('the end of a round waits for the last card to finish sounding', () => {
  const p = phone(), sound = create(p.options);
  sound.play('good');
  const n = p.notes.length;
  sound.play('done');
  assert.ok(Math.min(...p.notes.slice(n)) >= 0.15);
});
