/* Screens. ES5 only, see core.js. */
(function () {
  'use strict';
  var core = window.SAA, draw = window.SAA_VISUALS, QUESTIONS = window.SAA_QUESTIONS, CARDS = window.SAA_CARDS;
  var RUN_KEY = 'aws-saa-thu.run', ROUND = 20;
  var view = document.getElementById('view'), tabs = document.getElementById('tabs'), notice = document.getElementById('notice');
  var ICON = {
    home: 'M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z', cards: 'M4 8h12v12H4zM8 8V4h12v12h-4',
    quiz: 'M5 4h14v16H5zM8.5 9l1.5 1.5L12.5 8M8.5 15l1.5 1.5 2.5-2.5M15 9.5h1M15 15.5h1', progress: 'M4 20V10M10 20V4M16 20v-8M21 20H3',
    flame: 'M12 21c-4 0-6.5-2.6-6.5-6 0-4 3.5-5.5 3.5-10 3 1.2 4.5 3.5 4.5 6 .8-.6 1.3-1.5 1.5-2.5 2 1.7 3.5 4 3.5 6.5 0 3.4-2.5 6-6.5 6z',
    close: 'M6 6l12 12M18 6L6 18', undo: 'M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H9',
    sound: 'M4 9.5v5h3.5L12 18V6L7.5 9.5zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', mute: 'M4 9.5v5h3.5L12 18V6L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5'
  };

  var questionById = index(QUESTIONS), cardById = index(CARDS), topicById = {};
  core.TOPICS.forEach(function (t) { topicById[t[0]] = t; });
  function index(list) { var o = {}; list.forEach(function (x) { o[x.id] = x; }); return o; }

  /* ---- storage ---- */
  function load(key) {
    try { return JSON.parse(window.localStorage.getItem(key)); } catch (e) { return null; }
  }
  function full(yes) {
    if (yes) notice.textContent = 'Điện thoại không lưu được tiến độ. Vẫn học được, nhưng nhớ vào Tiến độ để xuất ra trước khi đóng trang.';
    notice.hidden = !yes;
  }
  function saveRun() {
    try {
      if (run) window.localStorage.setItem(RUN_KEY, JSON.stringify(run));
      else window.localStorage.removeItem(RUN_KEY);
    } catch (e) { full(true); }
  }
  /* Private windows of old Safari have no usable storage; the page still runs there. */
  var storage = (function () { try { return window.localStorage; } catch (e) { return null; } })() ||
    { getItem: function () { return null; }, setItem: function () { throw new Error('no storage'); }, removeItem: function () {} };
  var clock = null, onKey = null, tab = 'home', run = load(RUN_KEY);
  var sync = window.SAA_SYNC({
    core: core, storage: storage, fetch: function (url, init) { return window.fetch(url, init); },
    full: full, status: syncStatus,
    changed: function () { state = core.build(sync.events()); refresh(); }
  });
  var state = core.build(sync.events());
  /* Without sound.js, or on a phone that refuses sound, the page works the same. */
  var sound = window.SAA_SOUND ? window.SAA_SOUND({
    Context: window.AudioContext || window.webkitAudioContext, session: navigator.audioSession, document: document, storage: storage
  }) : null;
  function play(name) { if (sound) sound.play(name); }
  /* The first right answer of a day that carries the streak on gets its own sound. */
  function playAnswer(right) {
    var today = core.dayOf(Date.now()), log = core.peekLog(state, today);
    play(!right ? 'again' : log[0] - log[1] + log[4] === 1 && core.streak(state, today) > 1 ? 'streak' : 'good');
  }
  var setup = { count: 10, timed: false, topic: 0, cardTopic: 0, filter: 'today' };
  /* Everything the page remembers goes through here. Returns the event's id. */
  function record(kind, item, value, data) {
    var e = core.event(kind, item, value, data, Date.now());
    if (kind === 'undo') { sync.add([e]); state = core.build(sync.events()); } else { core.apply(state, e); sync.add([e]); }
    return e[0];
  }
  function add(events) { var n = sync.add(events); state = core.build(sync.events()); return n; }

  /* ---- small DOM helpers ---- */
  function el(tag, attrs, children) {
    var node = document.createElement(tag), k;
    for (k in attrs || {}) {
      if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k]; // only ever our own card and question text
      else if (k === 'click' || k === 'change') node.addEventListener(k, attrs[k]);
      else if (attrs[k] === true) node.setAttribute(k, '');
      else if (attrs[k] !== false && attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
    }
    [].concat(children || []).forEach(function (c) {
      if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }
  function button(text, kind, click, disabled) {
    return el('button', { type: 'button', 'class': 'btn ' + (kind || ''), text: text, click: click, disabled: !!disabled });
  }
  function iconButton(icon, label, click) {
    return el('button', { type: 'button', 'class': 'icon', 'aria-label': label, click: click }, draw.line(ICON[icon]));
  }
  function soundButton() {
    var b;
    if (!sound) return null;
    function paint() {
      b.innerHTML = '';
      b.appendChild(draw.line(ICON[sound.on() ? 'sound' : 'mute']));
      b.setAttribute('aria-label', sound.on() ? 'Tắt tiếng' : 'Bật tiếng');
    }
    b = iconButton('sound', '', function () { sound.turn(!sound.on()); paint(); });
    paint();
    return b;
  }
  /* mode: '' for a tab, 'running' for a full-screen session */
  function show(nodes, mode) {
    if (clock) { clearInterval(clock); clock = null; }
    onKey = null;
    document.body.className = mode || '';
    view.innerHTML = '';
    nodes.forEach(function (n) { if (n) view.appendChild(n); });
    window.scrollTo(0, 0);
    view.focus();
  }
  function percent(part, whole) { return whole ? Math.round(part * 100 / whole) : 0; }
  /* Redraw after changing a setting, without jumping back to the top. */
  function redraw(screen) { var y = window.pageYOffset; screen(); window.scrollTo(0, y); }
  function topicSelect(id, value, change) {
    var s = el('select', { id: id, change: function () { change(+s.value); } });
    s.appendChild(el('option', { value: '0', text: 'Tất cả chủ đề' }));
    core.TOPICS.forEach(function (t) {
      if (id === 'quiz-topic' && !hasQuestions(t[0])) return;
      s.appendChild(el('option', { value: t[0], text: t[1] }));
    });
    s.value = String(value);
    return s;
  }
  function hasQuestions(topic) { return QUESTIONS.some(function (q) { return q.t === topic; }); }
  function segment(label, options, value, change) {
    return el('div', { 'class': 'seg', role: 'group', 'aria-label': label }, options.map(function (o) {
      return el('button', { type: 'button', 'aria-pressed': String(o[0] === value), text: o[1], click: function () { change(o[0]); } });
    }));
  }
  function field(label, control, forId) {
    return el('div', { 'class': 'field' }, [el(forId ? 'label' : 'span', { 'class': 'label', 'for': forId, text: label }), control]);
  }
  function meter(share, kind) {
    var i = el('i', { style: 'width:' + Math.round(Math.min(1, share) * 100) + '%' });
    if (kind) i.style.backgroundColor = draw.KINDS[kind][0];
    return el('span', { 'class': 'meter', 'aria-hidden': 'true' }, i);
  }
  /* New progress came from the other device. A session on screen is left alone. */
  function refresh() {
    var on = document.activeElement;
    if (document.body.className === 'running' || (on && /^(INPUT|TEXTAREA|SELECT)$/.test(on.tagName))) return;
    redraw(function () { goto(tab); });
  }
  function syncText() {
    var s = sync.status(), n = sync.waiting(), d = new Date(s.at);
    if (!sync.email()) return '';
    if (s.state === 'busy') return 'Đang đồng bộ…';
    if (s.state === 'offline' || s.state === 'error') return s.message + (n ? ' ' + n + ' mục đang chờ gửi.' : '');
    return s.at ? 'Đã đồng bộ lúc ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2) : n ? n + ' mục đang chờ gửi' : '';
  }
  function syncStatus() {
    var line = document.getElementById('sync-status');
    if (line) line.textContent = syncText();
  }
  function goto(name) {
    tab = name;
    Array.prototype.forEach.call(tabs.children, function (b) {
      if (b.getAttribute('data-tab') === name) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    ({ home: homeScreen, quiz: quizHome, cards: cardsHome, progress: progressHome })[name]();
  }

  /* ---- the open round ---- */
  /* A card round or quiz that was left half way, or null. */
  function openRound() {
    if (!run) return null;
    if (run.kind === 'quiz') return run.finished ? null : run;
    core.fitRound(run, state, Date.now());
    if (run.queue.length + run.learning.length) return run;
    run = null; saveRun(); // the rest was done on the other device, or no longer fits the daily limit
    return null;
  }
  /* How many cards of a round are new, being learned and up for review. */
  function kindsLeft() {
    var n = [0, 0, 0];
    run.queue.concat(run.learning).forEach(function (id) {
      var c = core.getCard(state, id);
      n[c.type === core.NEW ? 0 : core.isLearning(c) ? 1 : 2]++;
    });
    return n;
  }
  function openText(r) {
    if (r.kind === 'quiz') return 'Lượt tình huống đang ở câu ' + (r.at + 1) + ' trên ' + r.ids.length;
    return 'Lượt thẻ đang dở, còn ' + (r.queue.length + r.learning.length) + ' thẻ';
  }
  /* Said next to every button that would take the open round's place. */
  function replaceNote() {
    var r = openRound();
    return r ? el('p', { 'class': 'soft small after', text: openText(r) + ', sẽ đóng lại khi bắt đầu lượt mới. ' +
      (r.timed ? 'Bài tính giờ chưa nộp thì các câu đã chọn không được lưu.' : 'Phần đã trả lời vẫn được lưu.') }) : null;
  }

  /* ---- today ---- */
  function homeScreen() {
    var now = Date.now(), today = core.dayOf(now), log = core.peekLog(state, today), fire = core.streak(state, today);
    var due = core.pickCards(CARDS, state, 0, 'due', now).length;
    var fresh = Math.min(core.freshLeft(state, now), core.pickCards(CARDS, state, 0, 'new', now).length);
    var examDay = core.dayOfDate(state.s.exam), left = examDay === null ? null : examDay - today;
    var title = left === null || left < 0 ? 'Học gì hôm nay?' : left === 0 ? 'Hôm nay thi, chúc bạn đỗ!' : left + ' ngày nữa thi';
    var plots = core.TOPICS.map(function (t) { return { topic: t[0], kind: t[3], value: core.solidity(CARDS, state, t[0]) }; });
    var whole = Math.round(core.solidity(CARDS, state, 0) * 100);
    var wrong = missed(0), goal = 2 * ROUND, open = openRound(), ready = core.roundCount(CARDS, state, 0, 'today', now);
    show([
      el('section', { 'class': 'hero' }, [
        el('div', { 'class': 'hero-top' }, [
          el('h1', { text: title }),
          fire ? el('span', { 'class': 'fire', 'aria-label': 'Học ' + fire + ' ngày liên tiếp' }, [draw.line(ICON.flame), String(fire)]) : null
        ]),
        el('p', { text: 'Vững ' + whole + '%. Khối càng cao, nhớ càng chắc.' }),
        draw.city(plots, topicScreen),
        open && open.kind === 'cards'
          ? button('Ôn tiếp, còn ' + (open.queue.length + open.learning.length) + ' thẻ', 'sun', resume)
          : button(ready ? 'Ôn ' + Math.min(ROUND, ready) + ' thẻ' : 'Hết thẻ hôm nay', 'sun', function () { startRound(0, 'today'); }, !ready),
        el('p', { 'class': 'hero-note', text: due + ' thẻ tới hạn, ' + fresh + ' thẻ mới cho hôm nay' }),
        sync.email() ? el('p', { id: 'sync-status', 'class': 'hero-sync', text: syncText() }) : null
      ]),
      sync.email() ? null : el('div', { 'class': 'panel tip' }, [
        el('p', { text: 'Đăng nhập bằng tài khoản Time để điện thoại và máy tính dùng chung một tiến độ.' }),
        button('Đăng nhập', '', function () { goto('progress'); })
      ]),
      wrong.all ? el('div', { 'class': 'panel tip' }, [
        el('b', { text: 'Câu sai thi thử' }),
        el('p', { text: wrong.all + ' thẻ' + (wrong.fresh ? ', ' + wrong.fresh + ' thẻ chưa học.' : ', đã học hết một lượt.') }),
        button('Ôn ' + Math.min(ROUND, wrong.all) + ' thẻ câu sai', '', function () { startRound(0, 'wrong'); })
      ]) : null,
      el('div', { 'class': 'today' }, [
        el('div', { 'class': 'goal' }, [
          draw.ring(log[0] / goal, '', log[0] + ' trên ' + goal + ' thẻ'),
          el('div', { 'class': 'goal-text' }, [el('b', { text: log[0] + '/' + goal }), el('span', { text: 'lượt thẻ hôm nay' })])
        ]),
        el('button', { type: 'button', 'class': 'side', click: function () { if (openRound()) goto('quiz'); else startQuiz(0, 10, false); } }, [
          el('b', { text: '10 câu tình huống' }),
          el('span', { text: log[3] ? 'Hôm nay đúng ' + log[4] + '/' + log[3] : 'Luyện đọc đề kiểu SAA-C03' })
        ])
      ]),
      el('h2', { text: 'Nên ôn trước' }),
      el('ul', { 'class': 'rows' }, weakest(plots).map(topicRow)),
      forecastChart(now, left)
    ]);
  }
  function weakest(plots) {
    return plots.slice().sort(function (a, b) { return a.value - b.value; }).slice(0, 3).map(function (p) { return p.topic; });
  }
  function topicRow(id) {
    var t = topicById[id], share = core.solidity(CARDS, state, id);
    return el('li', {}, el('button', { type: 'button', 'class': 'row', click: function () { topicScreen(id); } }, [
      draw.glyph(t[3]),
      el('span', { 'class': 'grow' }, [el('span', { 'class': 'name', text: t[1] }), meter(share, t[3])]),
      el('span', { 'class': 'num', text: Math.round(share * 100) + '%' })
    ]));
  }
  function forecastChart(now, left) {
    var days = left !== null && left > 0 ? Math.min(14, left + 1) : 7, list = core.forecast(CARDS, state, now, days);
    var most = Math.max.apply(null, list.concat(1)), start = new Date(now);
    if (!list.some(Boolean)) return null;
    return el('section', {}, [
      el('h2', { text: left !== null && left > 0 ? 'Thẻ tới hạn từ nay tới ngày thi' : 'Thẻ tới hạn 7 ngày tới' }),
      el('div', { 'class': 'bars' }, list.map(function (n, i) {
        var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        var exam = left !== null && i === left;
        return el('div', { 'class': 'bar-col' + (exam ? ' exam' : ''), 'aria-label': d.getDate() + '/' + (d.getMonth() + 1) + ': ' + n + ' thẻ' }, [
          el('span', { 'class': 'bar-n', text: String(n) }),
          el('span', { 'class': 'bar-v', style: 'height:' + Math.max(3, Math.round(n / most * 90)) + 'px' }),
          el('span', { 'class': 'bar-d', text: exam ? 'Thi' : i ? String(d.getDate()) : 'Nay' })
        ]);
      }))
    ]);
  }
  function topicScreen(id) {
    var now = Date.now(), t = topicById[id], n = quizTotals(id);
    function count(f) { return core.pickCards(CARDS, state, id, f, now).length; }
    var ready = Math.min(ROUND, core.roundCount(CARDS, state, id, 'today', now)), known = core.roundCount(CARDS, state, id, 'all', now);
    show([
      el('div', { 'class': 'head' }, el('div', { 'class': 'top' }, iconButton('close', 'Đóng', function () { goto(tab); }))),
      el('div', { 'class': 'topic-head' }, [draw.glyph(t[3], 'huge'), el('div', {}, [el('h1', { text: t[1] }), el('p', { 'class': 'soft', text: t[2] })])]),
      el('div', { 'class': 'stats' }, [
        stat(Math.round(core.solidity(CARDS, state, id) * 100) + '%', 'độ vững'),
        stat(String(count('due')), 'tới hạn'), stat(String(count('new')), 'chưa học'), stat(String(count('often')), 'hay sai')
      ]),
      ready ? button('Ôn ' + ready + ' thẻ', 'primary', function () { startRound(id, 'today'); })
        : button(known ? 'Ôn trước hạn ' + Math.min(ROUND, known) + ' thẻ' : 'Chưa có thẻ nào tới hạn', 'primary', function () { startRound(id, 'all'); }, !known),
      n.all ? button('Làm ' + n.all + ' câu tình huống, đã đúng ' + n.right, '', function () { startQuiz(id, 0, false); })
        : el('p', { 'class': 'soft small', style: 'margin-top:14px', text: 'Chủ đề này chưa có câu tình huống.' }),
      replaceNote()
    ], 'running');
  }

  /* ---- cards ---- */
  var FILTERS = [
    ['wrong', 'Câu sai thi thử', 'Thẻ chưa vững ra trước, học vượt giới hạn ngày', 'ops'],
    ['today', 'Theo lịch', 'Tới hạn, thêm thẻ mới trong giới hạn ngày', 'loop'], ['new', 'Chưa học', 'Chỉ thẻ mới, học vượt giới hạn ngày', 'bolt'],
    ['often', 'Hay sai', 'Đã quên từ 3 lần trở lên', 'shield'], ['all', 'Tất cả', 'Ôn trước hạn, thẻ mới vẫn theo giới hạn', 'box']
  ];
  /* The learner's own cards from mock exams: how many, and how many not started. */
  function missed(topic) {
    var list = core.pickCards(CARDS, state, topic, 'wrong', Date.now());
    return { all: list.length, fresh: list.filter(function (c) { return core.getCard(state, c.id).type === core.NEW; }).length };
  }
  function cardsHome() {
    var now = Date.now(), open = openRound(), n, chosen;
    if (setup.filter === 'wrong' && !missed(setup.cardTopic).all) setup.filter = 'today';
    function count(f) { return core.roundCount(CARDS, state, setup.cardTopic, f, now); }
    if (open && open.kind === 'cards') n = kindsLeft();
    chosen = Math.min(ROUND, count(setup.filter));
    show([
      el('h1', { text: 'Thẻ ghi nhớ' }),
      n ? el('div', { 'class': 'panel tip' }, [
        el('b', { text: 'Lượt đang dở' }),
        el('p', { text: (open.topic ? topicById[open.topic][1] : 'Tất cả chủ đề') + ', ' + FILTERS.filter(function (f) { return f[0] === open.filter; })[0][1].toLowerCase() + '. Còn ' + n[0] + ' mới, ' + n[1] + ' đang học, ' + n[2] + ' ôn lại.' }),
        button('Ôn tiếp ' + (n[0] + n[1] + n[2]) + ' thẻ', 'primary', resume)
      ]) : null,
      n ? el('h2', { text: 'Bắt đầu lượt khác' }) : null,
      field('Chủ đề', topicSelect('card-topic', setup.cardTopic, function (v) { setup.cardTopic = v; redraw(cardsHome); }), 'card-topic'),
      el('ul', { 'class': 'rows pick' }, FILTERS.filter(function (f) { return f[0] !== 'wrong' || missed(setup.cardTopic).all; }).map(function (f) {
        return el('li', {}, el('button', { type: 'button', 'class': 'row', 'aria-pressed': String(setup.filter === f[0]), click: function () { setup.filter = f[0]; redraw(cardsHome); } }, [
          draw.glyph(f[3]),
          el('span', { 'class': 'grow' }, [el('span', { 'class': 'name', text: f[1] }), el('span', { 'class': 'sub', text: f[2] })]),
          el('b', { 'class': 'num strong', text: String(count(f[0])) })
        ]));
      })),
      button(chosen ? (n ? 'Bắt đầu lượt mới, ' : 'Ôn ') + chosen + ' thẻ' : 'Không có thẻ nào', n ? '' : 'primary', function () { startRound(setup.cardTopic, setup.filter); }, !chosen),
      replaceNote(),
      el('p', { 'class': 'soft small after', text: 'Mỗi lượt tối đa ' + ROUND + ' thẻ. Hôm nay còn ' + core.freshLeft(state, now) + ' thẻ mới trong giới hạn ' + state.s.fresh + ' thẻ mỗi ngày, đổi ở tab Tiến độ. Lịch ở đây không đồng bộ ngược về Anki, nên hãy chọn một nơi để ôn.' })
    ]);
  }
  function startRound(topic, filter) {
    var list = core.makeRound(CARDS, state, topic, filter, ROUND, Date.now());
    run = {
      kind: 'cards', topic: topic, filter: filter, queue: list.map(function (c) { return c.id; }), learning: [],
      size: list.length, finished: 0, answers: 0, again: 0, combo: 0, best: 0, undo: null
    };
    saveRun();
    if (sound) sound.wake();
    cardScreen(false);
  }
  function resume() {
    if (sound) sound.wake();
    if (run.kind === 'cards') cardScreen(false);
    else if (run.finished) resultScreen();
    else questionScreen();
  }
  function rate(id, rating) {
    var at = run.queue.indexOf(id), next;
    var before = {
      id: id, queue: run.queue.slice(), learning: run.learning.slice(),
      finished: run.finished, answers: run.answers, again: run.again, combo: run.combo, best: run.best
    };
    before.event = record('card', id, rating);
    next = core.getCard(state, id);
    if (at >= 0) run.queue.splice(at, 1);
    run.learning = run.learning.filter(function (x) { return x !== id; });
    if (core.isLearning(next)) run.learning.push(id); else run.finished++;
    run.answers++;
    if (rating === 1) { run.again++; run.combo = 0; } else run.combo++;
    run.best = Math.max(run.best, run.combo);
    run.undo = before;
    saveRun();
    playAnswer(rating > 1);
    cardScreen(false);
  }
  function undo() {
    var u = run.undo;
    if (!u) return;
    record('undo', u.event);
    ['queue', 'learning', 'finished', 'answers', 'again', 'combo', 'best'].forEach(function (k) { run[k] = u[k]; });
    run.undo = null;
    saveRun();
    cardScreen(false, u.id);
  }
  function cardScreen(flipped, forced) {
    var now = Date.now(), id;
    core.fitRound(run, state, now, forced);
    id = forced || core.nextInRound(run, state, now);
    if (!id) { roundDone(); return; }
    var c = cardById[id], t = topicById[c.t], card = core.getCard(state, id), labels = core.previews(card, now), kinds = kindsLeft();
    var face = el('div', { 'class': 'card' + (flipped ? ' flipped' : ''), lang: 'en' }, [
      el('div', { 'class': 'card-top', style: 'background-color:' + draw.KINDS[t[3]][0], lang: 'vi' }, [
        draw.line(draw.KINDS[t[3]][1]), el('span', { text: t[1] }), el('span', { 'class': 'grow' }), state.w[id] ? el('b', { 'class': 'missed', text: 'Câu sai' }) : null, c.x ? el('b', { text: 'Bẫy hay gặp' }) : null
      ]),
      el('div', { 'class': 'card-body' }, [
        el('div', { 'class': 'front', html: c.c ? core.clozeHtml(c.f, c.c, flipped) : c.f }),
        flipped ? backOf(c) : null
      ])
    ]);
    function flip() {
      onKey = null;
      face.className += ' turning';
      setTimeout(function () { cardScreen(true, id); }, 130);
    }
    var names = ['Again', 'Hard', 'Good', 'Easy'];
    show([
      el('div', { 'class': 'head' }, [el('div', { 'class': 'top' }, [
        iconButton('close', 'Thoát', function () { goto(tab); }),
        el('div', { 'class': 'grow' }, meter(run.finished / run.size)),
        run.undo ? iconButton('undo', 'Hoàn tác lần chấm trước', undo) : el('span', { 'class': 'icon' }),
        soundButton()
      ]), el('div', { 'class': 'counts' }, [
        el('span', { 'class': 'c-new', text: kinds[0] + ' mới' }), el('span', { 'class': 'c-learn', text: kinds[1] + ' đang học' }), el('span', { 'class': 'c-review', text: kinds[2] + ' ôn lại' }),
        run.combo >= 3 ? el('span', { 'class': 'combo', role: 'status', text: run.combo + ' thẻ liền!' }) : null
      ])]),
      face,
      el('div', { 'class': 'sticky' }, flipped
        ? el('div', { 'class': 'rates' }, names.map(function (n, i) {
          return el('button', { type: 'button', 'class': 'rate r' + (i + 1), click: function () { rate(id, i + 1); } }, [el('span', { text: labels[i] }), el('b', { text: n })]);
        }))
        : button('Lật thẻ', 'primary', flip))
    ], 'running');
    onKey = function (key) {
      if (!flipped && (key === ' ' || key === 'Enter')) { flip(); return true; }
      if (flipped && (key === ' ' || key === 'Enter')) { rate(id, 3); return true; }
      if (flipped && key >= '1' && key <= '4') { rate(id, +key); return true; }
      if (key === 'u' && run.undo) { undo(); return true; }
    };
    if (!flipped) face.addEventListener('click', flip);
    else swipe(face, function (right) { rate(id, right ? 3 : 1); });
  }
  function backOf(c) {
    var b = core.parseBack(c.b), names = b.head || b.compare ? [] : draw.services(c.b);
    return el('div', { 'class': 'back' }, [
      names.length ? el('div', { 'class': 'named', 'aria-hidden': 'true' }, names.map(function (n) { return el('span', {}, [draw.glyph(draw.kindOf(n), 'small'), n]); })) : null,
      b.head ? el('div', { 'class': 'answer' }, [draw.glyph(draw.kindOf(b.head)), el('b', { html: b.head })]) : null,
      b.compare ? el('div', { 'class': 'versus' }, b.points.map(function (p) {
        return p.term
          ? el('div', { 'class': 'side-by' }, [el('div', { 'class': 'side-head' }, [draw.glyph(draw.kindOf(p.term), 'small'), el('b', { html: p.term })]), el('span', { html: p.text })])
          : el('p', { html: p.text });
      })) : b.points.length ? el(b.points.length > 1 ? 'ul' : 'div', { 'class': 'points' }, b.points.map(function (p) {
        return el(b.points.length > 1 ? 'li' : 'p', { html: (p.term ? '<b>' + p.term + '</b>: ' : '') + p.text });
      })) : null,
      c.src ? sourceLink(c) : null
    ]);
  }
  /* Swipe a turned card: right is Good, left is Again. */
  function swipe(node, done) {
    var x0 = null, y0 = 0, dx = 0, on = false;
    node.addEventListener('touchstart', function (e) {
      x0 = e.touches.length === 1 ? e.touches[0].clientX : null;
      y0 = e.touches[0].clientY; dx = 0; on = false;
    });
    node.addEventListener('touchmove', function (e) {
      if (x0 === null) return;
      dx = e.touches[0].clientX - x0;
      if (!on && Math.abs(dx) > 14 && Math.abs(dx) > 1.6 * Math.abs(e.touches[0].clientY - y0)) on = true;
      if (!on) return;
      e.preventDefault();
      node.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 28 + 'deg)';
      node.setAttribute('data-swipe', dx > 90 ? 'good' : dx < -90 ? 'again' : '');
    }, { passive: false });
    node.addEventListener('touchend', function () {
      x0 = null;
      if (on && Math.abs(dx) > 90) done(dx > 0);
      else { node.style.transform = ''; node.setAttribute('data-swipe', ''); }
    });
    node.addEventListener('touchcancel', function () { x0 = null; node.style.transform = ''; });
  }
  function roundDone() {
    var r = run, good = r.answers - r.again;
    var more = Math.min(ROUND, core.roundCount(CARDS, state, 0, 'today', Date.now()));
    run = null; saveRun();
    play('done');
    show([
      el('div', { 'class': 'done' }, [
        el('div', { 'class': 'done-ring' }, [draw.ring(good / Math.max(1, r.answers), 'big', 'Nhớ ' + percent(good, r.answers) + '%'), el('b', { text: percent(good, r.answers) + '%' })]),
        el('h1', { text: 'Xong ' + r.size + ' thẻ!' }),
        el('p', { 'class': 'soft', text: 'Nhớ ' + good + '/' + r.answers + ' lượt, dài nhất ' + r.best + ' thẻ liền.' })
      ]),
      more ? button('Ôn thêm ' + more + ' thẻ', 'primary', function () { startRound(0, 'today'); }) : null,
      button('Về trang chính', more ? '' : 'primary', function () { goto('home'); })
    ], 'running');
    draw.confetti();
  }

  /* ---- quiz: start screen ---- */
  function quizTotals(topic) {
    var t = { all: 0, done: 0, right: 0 };
    QUESTIONS.forEach(function (q) {
      if (topic && q.t !== topic) return;
      var r = state.q[q.id];
      t.all++;
      if (r) { t.done++; if (r[2]) t.right++; }
    });
    return t;
  }
  function quizHome() {
    var pool = quizTotals(setup.topic).all, open = openRound();
    show([
      el('h1', { text: 'Câu tình huống' }),
      el('p', { 'class': 'soft', text: 'Viết theo kiểu SAA-C03. Câu chưa làm ra trước, rồi tới câu từng sai.' }),
      open && open.kind === 'quiz' ? el('div', { 'class': 'panel tip' }, [
        el('p', { text: openText(open) + '.' }), button('Làm tiếp', 'primary', resume)
      ]) : null,
      field('Chủ đề', topicSelect('quiz-topic', setup.topic, function (v) { setup.topic = v; redraw(quizHome); }), 'quiz-topic'),
      field('Số câu', segment('Số câu', [[5, '5'], [10, '10'], [20, '20'], [0, 'Hết (' + pool + ')']], setup.count, function (v) { setup.count = v; redraw(quizHome); })),
      field('Cách làm', segment('Cách làm', [[false, 'Từng câu'], [true, 'Tính giờ']], setup.timed, function (v) { setup.timed = v; redraw(quizHome); })),
      el('p', { 'class': 'soft small', text: setup.timed ? '2 phút mỗi câu, giống tốc độ thi thật. Giải thích hiện sau khi nộp bài.' : 'Trả lời xong là thấy hình đường đi của đáp án và vì sao từng lựa chọn đúng hoặc sai.' }),
      button(open ? 'Bắt đầu lượt mới' : 'Bắt đầu', open && open.kind === 'quiz' ? '' : 'primary', function () { startQuiz(setup.topic, setup.count, setup.timed); }),
      replaceNote(),
      el('h2', { text: 'Theo chủ đề' }),
      el('ul', { 'class': 'rows' }, core.TOPICS.filter(function (t) { return hasQuestions(t[0]); }).map(function (t) {
        var n = quizTotals(t[0]);
        return el('li', {}, el('button', { type: 'button', 'class': 'row', click: function () { startQuiz(t[0], 0, false); } }, [
          draw.glyph(t[3]),
          el('span', { 'class': 'grow' }, [el('span', { 'class': 'name', text: t[1] }), meter(n.right / n.all, t[3])]),
          el('span', { 'class': 'num', text: n.right + '/' + n.all })
        ]));
      }))
    ]);
  }

  /* ---- quiz: run ---- */
  function startQuiz(topic, count, timed) { startWith(core.pickQuestions(QUESTIONS, state, topic, count), timed, topic); }
  function startWith(list, timed, topic) {
    run = {
      kind: 'quiz', timed: timed, topic: topic, at: 0, finished: false, combo: 0,
      ids: list.map(function (q) { return q.id; }),
      order: list.map(function (q) { return core.shuffle(q.o.map(function (o, i) { return i; })); }),
      picks: list.map(function () { return []; }),
      checked: list.map(function () { return false; }),
      endsAt: timed ? Date.now() + list.length * core.SECONDS_PER_QUESTION * 1000 : 0
    };
    saveRun();
    if (sound) sound.wake();
    questionScreen();
  }
  /* MOST, LEAST and TWO decide the answer, so they stand out as they do in the exam. */
  function askHtml(q) {
    return q.q.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\b(MOST|LEAST|BEST|TWO|FORECASTED)\b/g, '<mark>$1</mark>');
  }
  function optionNode(q, i, letter, picked, revealed, click) {
    var o = q.o[i], on = picked.indexOf(i) >= 0, many = core.rightCount(q) > 1;
    var cls = 'opt' + (revealed ? ' shown' : ''), label = '', mark = letter;
    if (revealed && o[0]) { cls += ' right'; mark = '✓'; label = on ? 'Đúng, bạn đã chọn' : 'Đáp án đúng, bạn chưa chọn'; }
    else if (revealed && on) { cls += ' wrong'; mark = '✕'; label = 'Bạn đã chọn, chưa đúng'; }
    return el(revealed ? 'div' : 'button', revealed ? { 'class': cls } : {
      type: 'button', 'class': cls, role: many ? 'checkbox' : 'radio', 'aria-checked': String(on), click: click
    }, [
      el('span', { 'class': 'mark', 'aria-hidden': 'true', text: mark }),
      el('span', { 'class': 'body' }, [
        el('span', { lang: 'en', text: o[1] }),
        label ? el('span', { 'class': 'state', text: label }) : null,
        revealed ? el('span', { 'class': 'why', text: o[2] }) : null
      ])
    ]);
  }
  function explained(q) {
    return el('div', { 'class': 'picture' }, [
      el('p', { 'class': 'picture-title', text: 'Đường đi của đáp án (' + topicById[q.t][1] + ', ' + core.DOMAINS[q.d].toLowerCase() + ')' }), draw.path(q.v)
    ]);
  }
  function sourceLink(q) {
    return el('p', { 'class': 'small' }, el('a', { href: q.src, target: '_blank', rel: 'noopener', text: 'Đọc thêm trên tài liệu AWS' }));
  }
  function questionScreen() {
    var n = run.at, q = questionById[run.ids[n]], picked = run.picks[n], need = core.rightCount(q);
    var revealed = !run.timed && run.checked[n], last = n === run.ids.length - 1;
    var timer = el('span', { 'class': 'timer', 'aria-label': 'Thời gian còn lại' });
    var action = el('div', { 'class': 'sticky' });
    var options = el('div', { role: need > 1 ? 'group' : 'radiogroup', 'aria-label': 'Các lựa chọn' });

    function paint() {
      options.innerHTML = '';
      run.order[n].forEach(function (i, k) {
        options.appendChild(optionNode(q, i, 'ABCDE'.charAt(k), picked, revealed, function () { choose(i); }));
      });
      action.innerHTML = '';
      if (run.timed) {
        action.appendChild(el('div', { 'class': 'pair' }, [
          button('Câu trước', '', function () { move(-1); }, n === 0),
          last ? button('Nộp bài', 'primary', submit) : button('Câu sau', 'primary', function () { move(1); })
        ]));
      } else if (revealed) {
        action.appendChild(button(last ? 'Xem kết quả' : 'Câu sau', right ? 'ok' : 'primary', next));
      } else {
        action.appendChild(button('Trả lời', 'primary', check, picked.length !== need));
      }
    }
    function next() { if (last) finish(); else move(1); }
    function choose(i) {
      var at = picked.indexOf(i);
      if (need === 1) picked = [i];
      else if (at >= 0) picked = picked.filter(function (x) { return x !== i; });
      else picked = picked.concat(i).slice(-need);
      run.picks[n] = picked;
      saveRun();
      paint();
      var again = options.children[run.order[n].indexOf(i)];
      if (again) again.focus();
    }
    function check() {
      var ok = core.isRight(q, picked);
      run.checked[n] = true;
      run.combo = ok ? run.combo + 1 : 0;
      record('question', q.id, ok ? 1 : 0);
      saveRun();
      playAnswer(ok);
      questionScreen();
    }
    function submit() {
      var blank = run.picks.filter(function (p) { return !p.length; }).length;
      if (blank && !window.confirm('Còn ' + blank + ' câu chưa trả lời. Nộp bài luôn?')) return;
      finish();
    }

    var right = revealed && core.isRight(q, picked);
    show([
      el('div', { 'class': 'head' }, el('div', { 'class': 'top' }, [
        iconButton('close', 'Thoát', function () { goto(tab); }),
        el('div', { 'class': 'grow' }, meter((n + (revealed ? 1 : 0)) / run.ids.length)),
        run.timed ? timer : el('span', { 'class': 'timer', text: (n + 1) + '/' + run.ids.length }),
        soundButton()
      ])),
      el('p', { 'class': 'question', lang: 'en', html: askHtml(q) }),
      need > 1 && !revealed ? el('p', { 'class': 'soft small', text: 'Chọn ' + need + ' đáp án.' }) : null,
      revealed ? el('p', { 'class': 'verdict ' + (right ? 'ok' : 'bad'), role: 'status', text: right ? (run.combo >= 3 ? run.combo + ' câu đúng liền!' : 'Đúng rồi!') : 'Chưa đúng' }) : null,
      revealed ? explained(q) : null,
      options,
      revealed ? sourceLink(q) : null,
      action
    ], 'running');
    paint();
    onKey = function (key) {
      var k = 'abcde'.indexOf(key.toLowerCase());
      if (key >= '1' && key <= '5') k = +key - 1;
      if (!revealed && k >= 0 && k < q.o.length && key.length === 1) { choose(run.order[n][k]); return true; }
      if (key === 'Enter') {
        if (revealed) next();
        else if (run.timed) { if (last) submit(); else move(1); }
        else if (picked.length === need) check();
        return true;
      }
    };
    if (run.timed) {
      var tick = function () {
        var left = Math.max(0, Math.round((run.endsAt - Date.now()) / 1000));
        timer.textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
        timer.className = 'timer' + (left < 60 ? ' late' : '');
        if (!left) finish();
      };
      clock = setInterval(tick, 1000);
      tick();
    }
  }
  function move(step) { run.at += step; saveRun(); questionScreen(); }
  function finish() {
    var right = 0;
    if (run.finished) { resultScreen(); return; }
    run.ids.forEach(function (id, i) {
      var ok = core.isRight(questionById[id], run.picks[i]);
      if (ok) right++;
      if (run.timed) record('question', id, ok ? 1 : 0); // otherwise each was saved when it was checked
    });
    record('quiz', '', right, { all: run.ids.length, timed: run.timed, topic: run.topic });
    run.finished = true;
    saveRun();
    play('done');
    if (resultScreen() >= 0.8) draw.confetti();
  }
  function resultScreen() {
    var right = 0, wrong = [], domains = {}, r = run;
    r.ids.forEach(function (id, i) {
      var q = questionById[id], ok = core.isRight(q, r.picks[i]);
      var d = domains[q.d] = domains[q.d] || [0, 0];
      d[1]++;
      if (ok) { right++; d[0]++; } else wrong.push(q);
    });
    var all = r.ids.length, share = right / all;
    show([
      el('div', { 'class': 'done' }, [
        el('div', { 'class': 'done-ring' }, [draw.ring(share, 'big', 'Đúng ' + percent(right, all) + '%'), el('b', { text: right + '/' + all })]),
        el('h1', { text: share >= 0.8 ? 'Tốt lắm!' : share >= 0.6 ? 'Gần tới rồi' : 'Xem lại câu sai nhé' })
      ]),
      el('ul', { 'class': 'rows' }, ['S', 'R', 'P', 'C'].filter(function (k) { return domains[k]; }).map(function (k) {
        var d = domains[k];
        return el('li', {}, el('div', { 'class': 'row' }, [
          el('span', { 'class': 'grow' }, [el('span', { 'class': 'name', text: core.DOMAINS[k] }), meter(d[0] / d[1])]),
          el('span', { 'class': 'num', text: d[0] + '/' + d[1] })
        ]));
      })),
      el('div', { 'class': 'after' }, [
        wrong.length ? button('Làm lại ' + wrong.length + ' câu sai', 'primary', function () { startWith(wrong, false, r.topic); }) : null,
        button('Về trang chính', wrong.length ? '' : 'primary', function () { run = null; saveRun(); goto('home'); })
      ]),
      el('h2', { text: 'Xem lại từng câu' }),
      el('ul', { 'class': 'rows' }, r.ids.map(function (id, i) {
        var q = questionById[id], ok = core.isRight(q, r.picks[i]);
        return el('li', {}, el('button', { type: 'button', 'class': 'row', click: function () { reviewScreen(r, i); } }, [
          draw.glyph(topicById[q.t][3]),
          el('span', { 'class': 'grow small', lang: 'en', text: q.q.slice(0, 70).replace(/\s+\S*$/, '') + '…' }),
          el('span', { 'class': 'num ' + (ok ? 'ok' : 'bad'), text: ok ? 'Đúng' : 'Sai' })
        ]));
      }))
    ], 'running');
    return share;
  }
  function reviewScreen(from, i) {
    var q = questionById[from.ids[i]], more = i + 1 < from.ids.length;
    function next() { if (more) reviewScreen(from, i + 1); else resultScreen(); }
    show([
      el('div', { 'class': 'head' }, el('div', { 'class': 'top' }, [
        iconButton('close', 'Về kết quả', resultScreen), el('div', { 'class': 'grow' }, meter((i + 1) / from.ids.length)),
        el('span', { 'class': 'timer', text: (i + 1) + '/' + from.ids.length })
      ])),
      el('p', { 'class': 'question', lang: 'en', html: askHtml(q) }),
      explained(q),
      el('div', {}, from.order[i].map(function (k, x) { return optionNode(q, k, 'ABCDE'.charAt(x), from.picks[i], true); })),
      sourceLink(q),
      el('div', { 'class': 'sticky' }, button(more ? 'Câu sau' : 'Về kết quả', 'primary', next))
    ], 'running');
    onKey = function (key) { if (key === 'Enter') { next(); return true; } };
  }

  /* ---- progress ---- */
  function progressHome(message, bad) {
    var now = Date.now(), t = quizTotals(0);
    var file = el('input', { type: 'file', id: 'import-file', 'class': 'small', change: function () {
      var reader = new FileReader();
      if (!file.files[0]) return;
      reader.onload = function () { importText(String(reader.result)); };
      reader.onerror = function () { progressHome('Không mở được file này. Thử chép nội dung file rồi dán vào ô bên dưới.', true); };
      reader.readAsText(file.files[0]);
    } });
    var paste = el('textarea', { id: 'import-text', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
    var out = el('textarea', { id: 'export-text', readonly: true, hidden: true, 'aria-label': 'Nội dung file tiến độ' });
    var exam = el('input', { type: 'date', id: 'exam-date', value: state.s.exam, change: function () {
      record('set', 'exam', 0, core.dayOfDate(exam.value) === null ? null : exam.value);
    } });
    var byTopic = [el('h2', { text: 'Theo chủ đề' }), el('ul', { 'class': 'rows' }, core.TOPICS.map(function (x) { return topicRow(x[0]); }))];
    var importing = [
      el('h2', { text: 'Nạp tiến độ' }),
      el('div', { 'class': 'panel' }, [
        field('Chọn file .json', file, 'import-file'),
        field('Hoặc dán nội dung file', paste, 'import-text'),
        button('Nạp nội dung đã dán', '', function () { importText(paste.value); }),
        el('p', { 'class': 'soft small after', text: state.anki ? 'Đang nối tiếp tiến độ Anki ngày ' + state.anki.asOf.split('-').reverse().join('/') + '. Nạp thêm file chỉ thêm phần còn thiếu.' : 'Chưa có tiến độ Anki. Nạp file chỉ thêm vào, không làm mất phần đã học.' })
      ])
    ];
    show([
      el('h1', { text: 'Tiến độ' }),
      message ? el('p', { 'class': 'verdict ' + (bad ? 'bad' : 'ok'), role: 'status', text: message }) : null,
      el('div', { 'class': 'stats' }, [
        stat(Math.round(core.solidity(CARDS, state, 0) * 100) + '%', 'độ vững'),
        stat(String(core.pickCards(CARDS, state, 0, 'due', now).length), 'tới hạn'),
        stat(String(core.pickCards(CARDS, state, 0, 'new', now).length), 'chưa học'),
        stat(t.right + '/' + t.all, 'câu đúng')
      ])
    ].concat(syncPanel(), scores(), byTopic, importing, [
      el('h2', { text: 'Cài đặt' }),
      el('div', { 'class': 'panel' }, [
        field('Ngày thi', exam, 'exam-date'),
        field('Thẻ mới mỗi ngày', segment('Thẻ mới mỗi ngày', [[0, '0'], [10, '10'], [20, '20'], [30, '30']], state.s.fresh, function (v) { record('set', 'fresh', v); redraw(progressHome); })),
        el('p', { 'class': 'soft small after', text: 'Áp dụng ngay: giảm số này thì lượt đang dở cũng bỏ bớt thẻ mới. Riêng mục Chưa học trong tab Thẻ không tính giới hạn.' })
      ]),
      el('h2', { text: 'Xuất tiến độ' }),
      el('div', { 'class': 'panel' }, [
        el('p', { 'class': 'soft small', text: sync.email() ? 'Tiến độ đã có bản đồng bộ. File này là bản giữ thêm.' : 'Khi chưa đăng nhập, tiến độ chỉ nằm trên máy này. Safari có thể xoá nếu 7 ngày không mở trang.' }),
        button('Lưu thành file', '', function () { exportFile(out); }),
        button('Chép nội dung', '', function () { copyText(out); }),
        el('p', { id: 'export-status', 'class': 'small after', role: 'status' }),
        out
      ]),
      el('p', { 'class': 'soft small', text: 'Bản ngoài Màn hình chính lưu riêng với Safari, nên cần đăng nhập thêm một lần ở đó.' })
    ]));
  }
  function syncPanel() {
    var mail, pass, note, go, form;
    if (sync.email()) {
      return [el('h2', { text: 'Đồng bộ' }), el('div', { 'class': 'panel' }, [
        el('p', { text: 'Đang dùng tài khoản ' + sync.email() + '.' }),
        el('p', { id: 'sync-status', 'class': 'soft small', role: 'status', text: syncText() }),
        el('div', { 'class': 'pair' }, [
          button('Đồng bộ ngay', '', function () { sync.sync(); }),
          button('Đăng xuất', '', function () { sync.signOut(); redraw(progressHome); })
        ])
      ])];
    }
    mail = el('input', { type: 'email', id: 'sync-email', autocomplete: 'username', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', required: true });
    pass = el('input', { type: 'password', id: 'sync-password', autocomplete: 'current-password', required: true });
    note = el('p', { 'class': 'bad small', role: 'alert' });
    go = el('button', { type: 'submit', 'class': 'btn primary', text: 'Đăng nhập' });
    form = el('form', { 'class': 'panel' }, [
      el('p', { 'class': 'soft small', text: 'Dùng email và mật khẩu của Time. Phần đã học trên máy này được gộp vào tài khoản, không mất gì.' }),
      field('Email', mail, 'sync-email'), field('Mật khẩu Time', pass, 'sync-password'), note, go
    ]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      go.disabled = true; go.textContent = 'Đang đăng nhập…'; note.textContent = '';
      sync.signIn(mail.value.trim(), pass.value, function () {
        return window.confirm('Máy này đang giữ tiến độ của một tài khoản khác. Thay bằng tiến độ của tài khoản vừa nhập?');
      }).then(function () { if (tab === 'progress' && !document.body.className) redraw(progressHome); }, function (x) {
        go.disabled = false; go.textContent = 'Đăng nhập'; note.textContent = x.message;
      });
    });
    return [el('h2', { text: 'Đồng bộ điện thoại và máy tính' }), form];
  }
  /* The score of each finished quiz, oldest first. */
  function scores() {
    var list = state.quizzes.slice(-10);
    if (!list.length) return [];
    return [
      el('h2', { text: 'Điểm từng lượt tình huống' }),
      el('div', { 'class': 'bars' }, list.map(function (z) {
        var d = new Date(z.at), p = percent(z.right, z.all), date = d.getDate() + '/' + (d.getMonth() + 1);
        return el('div', { 'class': 'bar-col', 'aria-label': date + ': đúng ' + z.right + ' trên ' + z.all }, [
          el('span', { 'class': 'bar-n', text: p + '%' }), el('span', { 'class': 'bar-v', style: 'height:' + Math.max(3, Math.round(p * 0.7)) + 'px' }),
          el('span', { 'class': 'bar-d', text: z.right + '/' + z.all }), el('span', { 'class': 'bar-d', text: date })
        ]);
      })),
      state.quizzes.length > 10 ? el('p', { 'class': 'soft small after', text: '10 lượt gần nhất trong ' + state.quizzes.length + ' lượt.' }) : null
    ];
  }
  function stat(value, label) { return el('div', { 'class': 'stat' }, [el('b', { text: value }), el('span', { text: label })]); }
  function importText(text) {
    var events, n, anki;
    try { events = core.readFile(text); } catch (e) { progressHome(e.message, true); return; }
    n = add(events);
    anki = events.filter(function (e) { return e[2] === 'anki'; })[0];
    if (run && run.kind === 'cards') { run = null; saveRun(); }
    progressHome(!n ? 'Máy này đã có đủ nội dung của file.' : anki ? 'Đã nạp tiến độ Anki của ' + Object.keys(anki[5].items).length + ' thẻ.' : 'Đã thêm ' + n + ' mục tiến độ.');
  }
  function exportStatus(text) { document.getElementById('export-status').textContent = text; }
  function showText(out) { out.value = core.writeFile(sync.events()); out.hidden = false; }
  function exportFile(out) {
    var now = new Date(), two = function (n) { return ('0' + n).slice(-2); };
    var name = 'aws-saa-tien-do-' + now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate()) + '.json';
    var text = core.writeFile(sync.events()), link = document.createElement('a');
    // Older iOS ignores the download attribute, so give the text to copy instead.
    if (!('download' in link) || !window.Blob || !window.URL) {
      showText(out);
      exportStatus('Máy này không lưu file trực tiếp được. Hãy chép nội dung bên dưới rồi gửi vào Ghi chú.');
      return;
    }
    link.href = window.URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { window.URL.revokeObjectURL(link.href); }, 60000);
    exportStatus('Đã gửi file ' + name + ' cho trình duyệt. Không thấy file thì dùng Chép nội dung.');
  }
  function copyText(out) {
    var ok = false;
    showText(out);
    out.focus();
    out.setSelectionRange(0, out.value.length);
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    exportStatus(ok ? 'Đã chép. Dán vào Ghi chú hoặc tin nhắn để giữ lại.' : 'Chưa chép được. Hãy giữ tay vào ô bên dưới rồi chọn Chép.');
  }

  /* ---- start ---- */
  if (run && !validRun(run)) { run = null; saveRun(); }
  function validRun(r) {
    if (r.kind === 'cards') {
      return !!r.queue && !!r.learning && r.queue.length + r.learning.length > 0 &&
        r.queue.concat(r.learning).every(function (id) { return cardById[id]; });
    }
    return r.kind === 'quiz' && !!r.ids && r.ids.length > 0 && r.ids.every(function (id, i) {
      return questionById[id] && r.order[i].length === questionById[id].o.length;
    });
  }
  document.addEventListener('keydown', function (e) {
    var on = e.target.tagName;
    if (!onKey || e.metaKey || e.ctrlKey || e.altKey || e.repeat || on === 'INPUT' || on === 'TEXTAREA' || on === 'SELECT') return;
    if ((e.key === ' ' || e.key === 'Enter') && on === 'BUTTON' && e.target.className.indexOf('opt') < 0) return; // the button's own press
    if (on === 'A') return;
    if (onKey(e.key)) e.preventDefault();
  });
  Array.prototype.forEach.call(tabs.children, function (b) {
    b.insertBefore(draw.line(ICON[b.getAttribute('data-tab')]), b.firstChild);
    b.addEventListener('click', function () { goto(b.getAttribute('data-tab')); });
  });
  window.addEventListener('storage', function (e) { sync.storageChanged(e.key); });
  window.addEventListener('online', function () { sync.sync(); });
  document.addEventListener('visibilitychange', function () { sync.sync(); }); // send before leaving, fetch when back
  goto('home');
  sync.sync();
})();
