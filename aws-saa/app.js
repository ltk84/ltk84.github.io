/* Screens. ES5 only, see core.js. */
(function () {
  'use strict';
  var core = window.SAA, QUESTIONS = window.SAA_QUESTIONS, CARDS = window.SAA_CARDS;
  var KEY = 'aws-saa.progress', RUN_KEY = 'aws-saa.run';
  var view = document.getElementById('view');
  var tabs = document.getElementById('tabs');
  var notice = document.getElementById('notice');

  var questionById = index(QUESTIONS), cardById = index(CARDS), topicName = {};
  core.TOPICS.forEach(function (t) { topicName[t[0]] = t[1]; });
  function index(list) { var o = {}; list.forEach(function (x) { o[x.id] = x; }); return o; }

  /* ---- storage ---- */
  function load(key) {
    try { return JSON.parse(window.localStorage.getItem(key)); } catch (e) { return null; }
  }
  function save(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify(value));
      notice.hidden = true;
    } catch (e) {
      notice.textContent = 'Điện thoại không lưu được tiến độ. Vẫn học được, nhưng nhớ vào Tiến độ để xuất ra trước khi đóng trang.';
      notice.hidden = false;
    }
  }
  var state = load(KEY);
  if (!state || state.v !== 1 || !state.q || !state.c) state = core.emptyState();
  var run = load(RUN_KEY);
  var setup = { count: 10, timed: false, topic: 0, cardTopic: 0, filter: '' };
  var clock = null;
  function saveState() { save(KEY, state); }
  function saveRun() { save(RUN_KEY, run); }

  /* ---- small DOM helpers ---- */
  function el(tag, attrs, children) {
    var node = document.createElement(tag), k;
    for (k in attrs || {}) {
      if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k]; // only ever our own card text
      else if (k === 'click') node.addEventListener('click', attrs[k]);
      else if (k === 'change') node.addEventListener('change', attrs[k]);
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
  function show(nodes, running) {
    if (clock) { clearInterval(clock); clock = null; }
    document.body.className = running ? 'running' : '';
    view.innerHTML = '';
    nodes.forEach(function (n) { if (n) view.appendChild(n); });
    window.scrollTo(0, 0);
    view.focus();
  }
  /* Redraw after changing a setting, without jumping back to the top. */
  function redraw(screen) { var y = window.pageYOffset; screen(); window.scrollTo(0, y); }
  function percent(part, whole) { return whole ? Math.round(part * 100 / whole) : 0; }
  function topicSelect(id, value, change) {
    var s = el('select', { id: id, change: function () { change(+s.value); } });
    s.appendChild(el('option', { value: '0', text: 'Tất cả chủ đề' }));
    core.TOPICS.forEach(function (t) {
      if (id === 'quiz-topic' && !QUESTIONS.some(function (q) { return q.t === t[0]; })) return;
      s.appendChild(el('option', { value: t[0], text: t[1] }));
    });
    s.value = String(value);
    return s;
  }
  function segment(label, options, value, change) {
    return el('div', { 'class': 'seg', role: 'group', 'aria-label': label }, options.map(function (o) {
      return el('button', { type: 'button', 'aria-pressed': String(o[0] === value), text: o[1], click: function () { change(o[0]); } });
    }));
  }
  function goto(tab) {
    Array.prototype.forEach.call(tabs.children, function (b) {
      if (b.getAttribute('data-tab') === tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    ({ quiz: quizHome, cards: cardsHome, progress: progressHome })[tab]();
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
  function resumePanel(kind) {
    if (!run || run.kind !== kind) return null;
    var left = kind === 'cards' ? run.queue.length : run.ids.length - run.at;
    return el('div', { 'class': 'panel' }, [
      el('p', { text: kind === 'cards' ? 'Đang ôn dở, còn ' + left + ' thẻ.' : 'Đang làm dở, tới câu ' + (run.at + 1) + ' trên ' + run.ids.length + '.' }),
      button('Làm tiếp', 'primary', resume)
    ]);
  }
  function resume() {
    if (run.kind === 'cards') cardScreen();
    else if (run.finished) resultScreen();
    else questionScreen();
  }
  function quizHome() {
    var pool = quizTotals(setup.topic).all;
    show([
      el('h1', { text: 'Câu tình huống' }),
      el('p', { 'class': 'soft', text: 'Câu viết kiểu SAA-C03. Câu chưa làm ra trước, rồi tới câu từng sai.' }),
      resumePanel('quiz'),
      el('div', { 'class': 'panel' }, [
        el('div', { 'class': 'field' }, [
          el('label', { 'for': 'quiz-topic', text: 'Chủ đề' }),
          topicSelect('quiz-topic', setup.topic, function (v) { setup.topic = v; redraw(quizHome); })
        ]),
        el('div', { 'class': 'field' }, [
          el('span', { 'class': 'label', text: 'Số câu' }),
          segment('Số câu', [[5, '5'], [10, '10'], [20, '20'], [0, 'Hết (' + pool + ')']], setup.count, function (v) { setup.count = v; redraw(quizHome); })
        ]),
        el('div', { 'class': 'field' }, [
          el('span', { 'class': 'label', text: 'Cách làm' }),
          segment('Cách làm', [[false, 'Từng câu'], [true, 'Tính giờ']], setup.timed, function (v) { setup.timed = v; redraw(quizHome); }),
          el('p', { 'class': 'soft small', style: 'margin-top:8px', text: setup.timed ? '2 phút mỗi câu, giống tốc độ thi thật. Giải thích hiện sau khi nộp bài.' : 'Trả lời xong là thấy vì sao từng lựa chọn đúng hoặc sai.' })
        ]),
        button('Bắt đầu', 'primary', function () { startQuiz(setup.topic, setup.count, setup.timed); })
      ]),
      el('h2', { text: 'Theo chủ đề' }),
      el('ul', { 'class': 'rows' }, core.TOPICS.map(function (t) {
        var n = quizTotals(t[0]);
        if (!n.all) return null;
        return el('li', {}, el('button', { type: 'button', 'class': 'row', click: function () { startQuiz(t[0], 0, false); } }, [
          el('span', { 'class': 'grow' }, [
            el('span', { text: t[1] }),
            el('span', { 'class': 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + percent(n.right, n.all) + '%' }))
          ]),
          el('span', { 'class': 'num', text: 'đúng ' + n.right + '/' + n.all })
        ]));
      }))
    ]);
  }

  /* ---- quiz: run ---- */
  function startQuiz(topic, count, timed) {
    var picked = core.pickQuestions(QUESTIONS, state, topic, count);
    startWith(picked, timed);
  }
  function startWith(list, timed) {
    run = {
      kind: 'quiz', timed: timed, at: 0, finished: false,
      ids: list.map(function (q) { return q.id; }),
      order: list.map(function (q) { return core.shuffle(q.o.map(function (o, i) { return i; })); }),
      picks: list.map(function () { return []; }),
      checked: list.map(function () { return false; }),
      endsAt: timed ? Date.now() + list.length * core.SECONDS_PER_QUESTION * 1000 : 0
    };
    saveRun();
    questionScreen();
  }
  function optionNode(q, i, picked, revealed, click) {
    var o = q.o[i], on = picked.indexOf(i) >= 0, many = core.rightCount(q) > 1;
    var cls = 'opt' + (many ? ' multi' : '') + (revealed ? ' done' : '');
    var label = '', mark = on ? '✓' : '';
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
  function topicTag(q) {
    return el('span', { 'class': 'tag', text: topicName[q.t] + ', ' + core.DOMAINS[q.d].toLowerCase() });
  }
  function sourceLink(q) {
    return el('p', { 'class': 'small' }, el('a', { href: q.src, target: '_blank', rel: 'noopener', text: 'Đọc thêm trên tài liệu AWS' }));
  }
  function questionScreen() {
    var n = run.at, q = questionById[run.ids[n]], picked = run.picks[n], need = core.rightCount(q);
    var revealed = !run.timed && run.checked[n], last = n === run.ids.length - 1;
    var timer = el('span', { 'class': 'slot', 'aria-label': 'Thời gian còn lại' });
    var action = el('div', { 'class': 'sticky' });
    var options = el('div', { role: need > 1 ? 'group' : 'radiogroup', 'aria-label': 'Các lựa chọn' });

    function draw() {
      options.innerHTML = '';
      run.order[n].forEach(function (i) {
        options.appendChild(optionNode(q, i, picked, revealed, function () { choose(i); }));
      });
      action.innerHTML = '';
      if (run.timed) {
        action.appendChild(el('div', { 'class': 'pair' }, [
          button('Câu trước', '', function () { move(-1); }, n === 0),
          last ? button('Nộp bài', 'primary', submit) : button('Câu sau', 'primary', function () { move(1); })
        ]));
      } else if (revealed) {
        action.appendChild(button(last ? 'Xem kết quả' : 'Câu sau', 'primary', function () { if (last) finish(); else move(1); }));
      } else {
        action.appendChild(button('Trả lời', 'primary', check, picked.length !== need));
      }
    }
    function choose(i) {
      var at = picked.indexOf(i);
      if (need === 1) picked = [i];
      else if (at >= 0) picked = picked.filter(function (x) { return x !== i; });
      else picked = picked.concat(i).slice(-need);
      run.picks[n] = picked;
      saveRun();
      draw();
      var again = options.children[run.order[n].indexOf(i)];
      if (again) again.focus();
    }
    function check() {
      run.checked[n] = true;
      core.recordAnswer(state, q.id, core.isRight(q, picked), Date.now());
      saveState(); saveRun();
      questionScreen();
    }
    function submit() {
      var blank = run.picks.filter(function (p) { return !p.length; }).length;
      if (blank && !window.confirm('Còn ' + blank + ' câu chưa trả lời. Nộp bài luôn?')) return;
      finish();
    }

    var right = revealed && core.isRight(q, picked);
    show([
      el('div', { 'class': 'top' }, [
        el('button', { type: 'button', text: 'Thoát', click: function () { goto('quiz'); } }),
        el('span', { 'class': 'where', text: 'Câu ' + (n + 1) + '/' + run.ids.length }),
        timer
      ]),
      revealed ? topicTag(q) : null, // before that it would give the answer away
      el('p', { 'class': 'question', lang: 'en', text: q.q }),
      need > 1 && !revealed ? el('p', { 'class': 'soft small', text: 'Chọn ' + need + ' đáp án.' }) : null,
      revealed ? el('p', { 'class': 'verdict ' + (right ? 'ok' : 'bad'), role: 'status', text: right ? 'Đúng rồi.' : 'Chưa đúng. Xem vì sao ở từng lựa chọn.' }) : null,
      options,
      revealed ? sourceLink(q) : null,
      action
    ], true);
    draw();
    if (run.timed) {
      var tick = function () {
        var left = Math.max(0, Math.round((run.endsAt - Date.now()) / 1000));
        timer.textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
        timer.className = 'slot' + (left < 60 ? ' late' : '');
        if (!left) finish();
      };
      clock = setInterval(tick, 1000);
      tick();
    }
  }
  function move(step) { run.at += step; saveRun(); questionScreen(); }
  function finish() {
    if (run.timed && !run.finished) {
      run.ids.forEach(function (id, i) {
        core.recordAnswer(state, id, core.isRight(questionById[id], run.picks[i]), Date.now());
      });
      saveState();
    }
    run.finished = true;
    saveRun();
    resultScreen();
  }
  function resultScreen() {
    var right = 0, wrong = [], domains = {};
    run.ids.forEach(function (id, i) {
      var q = questionById[id], ok = core.isRight(q, run.picks[i]);
      var d = domains[q.d] = domains[q.d] || [0, 0];
      d[1]++;
      if (ok) { right++; d[0]++; } else wrong.push(q);
    });
    var all = run.ids.length, finished = run;
    show([
      el('p', { 'class': 'soft', style: 'margin:8px 0 2px', text: 'Kết quả' }),
      el('p', { 'class': 'score', text: right + '/' + all }),
      el('p', { 'class': 'soft', text: 'Đúng ' + percent(right, all) + '%.' }),
      el('ul', { 'class': 'rows' }, ['S', 'R', 'P', 'C'].map(function (k) {
        var d = domains[k];
        return d ? el('li', {}, el('div', { 'class': 'row' }, [
          el('span', { 'class': 'grow' }, [
            el('span', { text: core.DOMAINS[k] }),
            el('span', { 'class': 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + percent(d[0], d[1]) + '%' }))
          ]),
          el('span', { 'class': 'num', text: d[0] + '/' + d[1] })
        ])) : null;
      })),
      el('div', { style: 'margin-top:16px' }, [
        wrong.length ? button('Làm lại ' + wrong.length + ' câu sai', 'primary', function () { startWith(wrong, false); }) : null,
        button('Về trang chính', wrong.length ? '' : 'primary', function () { run = null; saveRun(); goto('quiz'); })
      ]),
      el('h2', { text: 'Xem lại từng câu' }),
      el('ul', { 'class': 'rows' }, finished.ids.map(function (id, i) {
        var q = questionById[id], ok = core.isRight(q, finished.picks[i]);
        return el('li', {}, el('button', { type: 'button', 'class': 'row', click: function () { reviewScreen(finished, i); } }, [
          el('span', { 'class': 'grow small', lang: 'en', text: q.q.slice(0, 90) + '…' }),
          el('span', { 'class': 'num verdict ' + (ok ? 'ok' : 'bad'), style: 'margin:0', text: ok ? 'Đúng' : 'Sai' })
        ]));
      }))
    ], true);
  }
  function reviewScreen(from, i) {
    var q = questionById[from.ids[i]], next = i + 1 < from.ids.length;
    show([
      el('div', { 'class': 'top' }, [
        el('button', { type: 'button', text: 'Kết quả', click: resultScreen }),
        el('span', { 'class': 'where', text: 'Câu ' + (i + 1) + '/' + from.ids.length }),
        el('span', { 'class': 'slot' })
      ]),
      topicTag(q),
      el('p', { 'class': 'question', lang: 'en', text: q.q }),
      el('div', {}, from.order[i].map(function (k) { return optionNode(q, k, from.picks[i], true); })),
      sourceLink(q),
      el('div', { 'class': 'sticky' }, button(next ? 'Câu sau' : 'Về kết quả', 'primary', function () { if (next) reviewScreen(from, i + 1); else resultScreen(); }))
    ], true);
  }

  /* ---- cards ---- */
  function cardsHome() {
    var today = core.dayOf(Date.now());
    if (!setup.filter) setup.filter = state.anki ? 'new' : 'all';
    function count(f) { return core.pickCards(CARDS, state, setup.cardTopic, f, today).length; }
    var filters = [['due', 'Tới hạn'], ['new', 'Chưa học'], ['often', 'Hay sai'], ['all', 'Tất cả']];
    var chosen = count(setup.filter);
    show([
      el('h1', { text: 'Thẻ ghi nhớ' }),
      el('p', { 'class': 'soft', text: 'Bộ 424 thẻ Essentials. Ôn ở đây không đồng bộ ngược về Anki.' }),
      state.anki ? null : el('div', { 'class': 'panel' }, [
        el('p', { text: 'Nạp file tiến độ Anki để trang biết thẻ nào tới hạn, chưa học và hay sai.' }),
        button('Nạp tiến độ', '', function () { goto('progress'); })
      ]),
      resumePanel('cards'),
      el('div', { 'class': 'panel' }, [
        el('div', { 'class': 'field' }, [
          el('label', { 'for': 'card-topic', text: 'Chủ đề' }),
          topicSelect('card-topic', setup.cardTopic, function (v) { setup.cardTopic = v; redraw(cardsHome); })
        ]),
        el('div', { 'class': 'field' }, [
          el('span', { 'class': 'label', text: 'Loại thẻ' }),
          segment('Loại thẻ', filters, setup.filter, function (v) { setup.filter = v; redraw(cardsHome); })
        ]),
        button(chosen ? 'Ôn ' + chosen + ' thẻ' : 'Không có thẻ nào', 'primary', startCards, !chosen)
      ]),
      el('p', { 'class': 'soft small', text: 'Thẻ hay sai là thẻ đã quên từ 3 lần trở lên.' })
    ]);
  }
  function startCards() {
    var list = core.pickCards(CARDS, state, setup.cardTopic, setup.filter, core.dayOf(Date.now()));
    run = { kind: 'cards', queue: core.shuffle(list).map(function (c) { return c.id; }), good: 0, again: 0 };
    saveRun();
    cardScreen();
  }
  function cardScreen(flipped) {
    if (!run.queue.length) {
      var good = run.good, again = run.again;
      run = null; saveRun();
      show([
        el('h1', { text: 'Xong lượt này' }),
        el('p', { text: 'Nhớ ' + good + ' thẻ, quên ' + again + ' lần.' }),
        button('Về mục Thẻ', 'primary', function () { goto('cards'); })
      ], true);
      return;
    }
    var c = cardById[run.queue[0]];
    var front = c.c ? core.clozeHtml(c.f, c.c, !!flipped) : c.f;
    function rate(remembered) {
      var id = run.queue.shift();
      core.recordCard(state, id, remembered, Date.now());
      if (remembered) run.good++;
      else { run.again++; run.queue.splice(Math.min(5, run.queue.length), 0, id); } // comes back a few cards later
      saveState(); saveRun();
      cardScreen();
    }
    show([
      el('div', { 'class': 'top' }, [
        el('button', { type: 'button', text: 'Thoát', click: function () { goto('cards'); } }),
        el('span', { 'class': 'where', text: 'Còn ' + run.queue.length + ' thẻ' }),
        el('span', { 'class': 'slot' })
      ]),
      el('span', { 'class': 'tag' }, [topicName[c.t], c.x ? el('b', { text: ', bẫy hay gặp' }) : null]),
      el('div', { 'class': 'panel flash', lang: 'en' }, [
        el('div', { html: front }),
        flipped ? el('div', { 'class': 'back', html: c.b }) : null
      ]),
      el('div', { 'class': 'sticky' }, flipped
        ? el('div', { 'class': 'pair' }, [
          button('Quên', 'bad', function () { rate(false); }),
          button('Nhớ', 'ok', function () { rate(true); })
        ])
        : button('Xem đáp án', 'primary', function () { cardScreen(true); }))
    ], true);
  }

  /* ---- progress ---- */
  function progressHome(message, bad) {
    var today = core.dayOf(Date.now()), t = quizTotals(0);
    var due = core.pickCards(CARDS, state, 0, 'due', today).length;
    var fresh = core.pickCards(CARDS, state, 0, 'new', today).length;
    var file = el('input', { type: 'file', id: 'import-file', 'class': 'small', change: function () {
      var reader = new FileReader();
      if (!file.files[0]) return;
      reader.onload = function () { importText(String(reader.result)); };
      reader.onerror = function () { progressHome('Không mở được file này. Thử chép nội dung file rồi dán vào ô bên dưới.', true); };
      reader.readAsText(file.files[0]);
    } });
    var paste = el('textarea', { id: 'import-text', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
    var out = el('textarea', { id: 'export-text', readonly: true, hidden: true, 'aria-label': 'Nội dung file tiến độ' });
    var byTopic = [
      el('h2', { text: 'Theo chủ đề' }),
      el('ul', { 'class': 'rows' }, core.TOPICS.map(function (x) {
        var n = quizTotals(x[0]), cards = core.pickCards(CARDS, state, x[0], 'all', today).length;
        var seen = cards - core.pickCards(CARDS, state, x[0], 'new', today).length;
        return el('li', {}, el('div', { 'class': 'row' }, [
          el('span', { 'class': 'grow' }, [el('span', { text: x[1] }), el('br'), el('span', { 'class': 'soft small', text: x[2] })]),
          el('span', { 'class': 'num' }, [n.all ? 'câu ' + n.right + '/' + n.all : 'chưa có câu', el('br'), 'thẻ ' + seen + '/' + cards])
        ]));
      }))
    ];
    var importing = [
      el('h2', { text: 'Nạp tiến độ' }),
      el('div', { 'class': 'panel' }, [
        el('div', { 'class': 'field' }, [el('label', { 'for': 'import-file', text: 'Chọn file .json' }), file]),
        el('div', { 'class': 'field' }, [el('label', { 'for': 'import-text', text: 'Hoặc dán nội dung file' }), paste]),
        button('Nạp nội dung đã dán', '', function () { importText(paste.value); }),
        el('p', { 'class': 'soft small', style: 'margin-top:12px', text: state.anki ? 'Đang dùng tiến độ Anki ngày ' + state.anki.asOf.split('-').reverse().join('/') + '. Nạp thêm file không làm mất phần mới hơn trên máy.' : 'Chưa có tiến độ Anki. Nạp file không làm mất phần đã làm trên máy.' })
      ])
    ];
    show([
      el('h1', { text: 'Tiến độ' }),
      message ? el('p', { 'class': 'verdict ' + (bad ? 'bad' : 'ok'), role: 'status', text: message }) : null,
      el('div', { 'class': 'stats' }, [
        stat(t.right + '/' + t.all, 'câu đúng'),
        stat(state.anki ? String(due) : '?', 'thẻ tới hạn'),
        stat(state.anki ? String(fresh) : '?', 'thẻ chưa học')
      ])
    ].concat(state.anki ? byTopic.concat(importing) : importing.concat(byTopic), [ // first visit: import comes first
      el('h2', { text: 'Xuất tiến độ' }),
      el('div', { 'class': 'panel' }, [
        el('p', { 'class': 'soft small', text: 'Tiến độ chỉ nằm trên điện thoại này. Safari có thể xoá nếu 7 ngày không mở trang, nên thỉnh thoảng hãy xuất ra một bản.' }),
        button('Lưu thành file', '', function () { exportFile(out); }),
        button('Chép nội dung', '', function () { copyText(out); }),
        el('p', { id: 'export-status', 'class': 'small', role: 'status', style: 'margin:12px 0 0' }),
        out
      ]),
      el('p', { 'class': 'soft small', text: 'Nếu muốn thêm trang vào Màn hình chính, hãy thêm trước rồi mới nạp tiến độ trong đó, vì bản ngoài Màn hình chính lưu riêng với Safari.' })
    ]));
  }
  function stat(value, label) { return el('div', { 'class': 'stat' }, [el('b', { text: value }), el('span', { text: label })]); }
  function importText(text) {
    var data;
    try { data = core.readFile(text, questionById, cardById); } catch (e) { progressHome(e.message, true); return; }
    core.merge(state, data);
    saveState();
    setup.filter = '';
    var parts = [];
    if (data.anki) parts.push(Object.keys(data.anki.items).length + ' thẻ từ Anki');
    if (Object.keys(data.q).length) parts.push(Object.keys(data.q).length + ' câu tình huống');
    if (Object.keys(data.c).length) parts.push(Object.keys(data.c).length + ' thẻ ôn trên trang');
    progressHome('Đã nạp ' + parts.join(', ') + '.');
  }
  function exportStatus(text) { document.getElementById('export-status').textContent = text; }
  function showText(out) { out.value = core.writeFile(state); out.hidden = false; }
  function exportFile(out) {
    var now = new Date(), two = function (n) { return ('0' + n).slice(-2); };
    var name = 'aws-saa-tien-do-' + now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate()) + '.json';
    var text = core.writeFile(state), link = document.createElement('a');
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
    if (r.kind === 'cards') return !!r.queue && r.queue.length > 0 && r.queue.every(function (id) { return cardById[id]; });
    return r.kind === 'quiz' && !!r.ids && r.ids.length > 0 && r.ids.every(function (id, i) {
      return questionById[id] && r.order[i].length === questionById[id].o.length;
    });
  }
  Array.prototype.forEach.call(tabs.children, function (b) {
    b.addEventListener('click', function () { goto(b.getAttribute('data-tab')); });
  });
  goto('quiz');
})();
