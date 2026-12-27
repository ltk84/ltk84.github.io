/* Short sounds after an answer, made from tones so there is nothing to download.
   Studying comes first: whatever goes wrong with audio here is swallowed, and a
   sound that cannot start at once is dropped.
   On an iPhone, Web Audio plays in the "ambient" session: it follows the silent
   switch and mixes with music from other apps. It may only start after a tap.
   ES5 only, see core.js. */
(function (root) {
  'use strict';
  var KEY = 'aws-saa-thu.sound', LATE = 300; // ms

  /* [pitch in Hz, start in s, length in s, level 0 to 1] */
  var SCORE = {
    good: [[783.99, 0, 0.16, 0.16], [1046.5, 0.07, 0.26, 0.2]],
    again: [[349.23, 0, 0.24, 0.16]],
    streak: [[523.25, 0, 0.2, 0.12], [659.26, 0, 0.2, 0.1], [698.46, 0.16, 0.75, 0.12], [880, 0.16, 0.75, 0.11], [1046.5, 0.16, 0.75, 0.11], [1396.91, 0.3, 0.6, 0.09]],
    done: [[523.25, 0, 0.3, 0.16], [659.26, 0.11, 0.3, 0.16], [783.99, 0.22, 0.3, 0.16], [1046.5, 0.33, 0.8, 0.2], [1318.51, 0.33, 0.8, 0.08]]
  };
  /* Overtones that die away first, like a struck wooden bar: [times the pitch, level, length] */
  var BAR = [[1, 1, 1], [2, 0.22, 0.6], [4, 0.07, 0.25]];

  function schedule(ctx, score, at) {
    score.forEach(function (n) {
      BAR.forEach(function (b) {
        var tone = ctx.createOscillator(), level = ctx.createGain(), start = at + n[1], end = start + n[2] * b[2];
        tone.frequency.value = n[0] * b[0];
        level.gain.setValueAtTime(0.0001, start);
        level.gain.linearRampToValueAtTime(n[3] * b[1], start + 0.006);
        level.gain.exponentialRampToValueAtTime(0.0001, end);
        tone.connect(level);
        level.connect(ctx.destination);
        tone.start(start);
        tone.stop(end);
      });
    });
  }
  function nothing() {}

  /* options: Context, document, storage, session (navigator.audioSession, where it exists) */
  function create(options) {
    var ctx = null, quiet = 0, on = true;
    try { on = options.storage.getItem(KEY) !== 'off'; } catch (e) { /* stays on */ }

    /* Has to be called from a tap the first time. */
    function ready(then) {
      var mine, asked = Date.now(), wait;
      if (!on || !options.Context || options.document.hidden) return;
      try {
        if (!ctx) {
          if (options.session) options.session.type = 'ambient';
          ctx = new options.Context();
          quiet = 0;
        }
        if (ctx.state === 'running') { then(); return; }
        mine = ctx;
        wait = ctx.resume();
        if (wait && wait.then) wait.then(function () { if (ctx === mine && Date.now() - asked < LATE) then(); }).then(null, nothing);
      } catch (e) { /* no sound this time */ }
    }
    /* iOS can bring a page back with audio that says it runs but is silent, so
       each visit gets a new context. It also frees the speaker meanwhile. */
    function letGo() {
      var old = ctx, wait;
      ctx = null;
      try { wait = old && old.close(); if (wait && wait.then) wait.then(null, nothing); } catch (e) { /* gone already */ }
    }
    options.document.addEventListener('visibilitychange', function () { if (options.document.hidden) letGo(); });

    function play(name) {
      ready(function () {
        var at = ctx.currentTime + 0.01;
        if (name === 'done') at = Math.max(at, quiet); // the last card's own sound comes first
        schedule(ctx, SCORE[name], at);
        quiet = at + SCORE[name][0][2];
      });
    }
    return {
      on: function () { return on; },
      turn: function (yes) {
        on = yes;
        try { options.storage.setItem(KEY, yes ? 'on' : 'off'); } catch (e) { /* kept until the page closes */ }
        if (yes) play('good'); else letGo();
      },
      wake: function () { ready(nothing); },
      play: play
    };
  }
  create.SCORE = SCORE;
  create.schedule = schedule;

  if (typeof module !== 'undefined' && module.exports) module.exports = create;
  else root.SAA_SOUND = create;
})(this);
