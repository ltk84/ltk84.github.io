/* Rules: the study history, the Anki-style scheduler, choosing what to study.
   No DOM and no storage here, so _test/core.test.js can run it in Node.
   ES5 only: this page has to work on iPhones that can no longer be updated. */
(function (root) {
  'use strict';

  /* number, name, services, picture (see visuals.js) */
  var TOPICS = [
    [11, 'Giám sát', 'CloudWatch, CloudTrail, Config, SSM', 'ops'],
    [12, 'So sánh dịch vụ', 'Hai dịch vụ giống nhau, chọn cái nào', 'compare'],
    [13, 'Analytics và ML', 'Kinesis, Athena, Glue, Redshift', 'data'],
    [14, 'Beanstalk, CloudFormation', 'Triển khai, hạ tầng bằng mã', 'build'],
    [15, 'Di chuyển lên AWS', 'DMS, MGN, DataSync, Snowball', 'move'],
    [16, 'Dịch vụ khác', 'Outposts, AppSync, WorkSpaces', 'cloud'],
    [1, 'Lưu trữ', 'S3, EBS, EFS, FSx', 'storage'],
    [3, 'VPC và mạng', 'Endpoint, NAT, Transit Gateway', 'network'],
    [2, 'IAM, Organizations', 'SCP, role, Identity Center', 'key'],
    [4, 'EC2, ELB, Auto Scaling', 'Placement group, co giãn, giá', 'compute'],
    [5, 'Bảo mật', 'KMS, WAF, GuardDuty', 'shield'],
    [6, 'HA và phục hồi', 'Multi-AZ, Multi-Region, DR', 'loop'],
    [7, 'RDS, Aurora', 'Replica, failover, backup', 'database'],
    [8, 'DynamoDB, ElastiCache', 'Khoá, chỉ mục, cache', 'bolt'],
    [9, 'Serverless, container', 'Lambda, ECS, EKS, Fargate', 'box'],
    [10, 'Tích hợp ứng dụng', 'SQS, SNS, EventBridge', 'queue']
  ];
  var DOMAINS = { S: 'Bảo mật', R: 'Chịu lỗi', P: 'Hiệu năng', C: 'Chi phí' };
  var OFTEN_WRONG = 3;            // lapses before a card counts as "hay sai"
  var SECONDS_PER_QUESTION = 120; // 130 minutes for 65 questions in the real exam
  var DAY = 86400000, MINUTE = 60000;
  var ROLLOVER = 4 * 3600000;     // like Anki, a study day ends at 4 am

  /* The options of the owner's Anki deck, which are Anki's SM-2 defaults. */
  var ANKI = {
    learn: [1, 10], relearn: [10], graduate: 1, graduateEasy: 4,
    ease: 2500, minEase: 1300, hard: 1.2, easy: 1.3, maxInterval: 36500
  };
  var NEW = 0, LEARN = 1, REVIEW = 2, RELEARN = 3;

  function map() { return Object.create(null); }
  function emptyState() { return { q: map(), c: map(), d: map(), s: { exam: '', fresh: 20 }, w: map(), anki: null, quizzes: [] }; }

  /* ---- days ---- */
  function dayOf(ms) {
    var t = ms - ROLLOVER;
    return Math.floor((t - new Date(t).getTimezoneOffset() * MINUTE) / DAY);
  }
  function dayOfDate(text) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text || '');
    return m ? Math.floor(Date.UTC(+m[1], m[2] - 1, +m[3]) / DAY) : null;
  }
  function shuffle(list, random) {
    var a = list.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor((random || Math.random)() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---- cards ----
     Record: [type, due, interval, ease, lapses, reps, step, time of last answer].
     `due` is a time in ms while (re)learning and a day number in review.
     Anki item: [type, interval, ease, due in days, lapses, reps, days since last review],
     all counted from anki.asOf. */
  function getCard(state, id) {
    var own = state.c[id], base = state.anki && state.anki.items[id];
    if (own) return { type: own[0], due: own[1], ivl: own[2], ease: own[3], lapses: own[4], reps: own[5], step: own[6] };
    if (base && base[0] !== NEW) {
      return {
        type: base[0], due: base[0] === REVIEW ? dayOfDate(state.anki.asOf) + base[3] : 0,
        ivl: base[1], ease: base[2], lapses: base[4], reps: base[5], step: 0
      };
    }
    return { type: NEW, due: 0, ivl: 0, ease: ANKI.ease, lapses: 0, reps: 0, step: 0 };
  }
  /* Anki already knows about this card's later review, so an older answer here is only counted. */
  function ankiIsNewer(state, id, at) {
    var base = state.anki && state.anki.items[id];
    return !!base && base[0] !== NEW && dayOfDate(state.anki.asOf) - base[6] > dayOf(at);
  }
  function isLearning(card) { return card.type === LEARN || card.type === RELEARN; }
  function isDue(card, now) {
    return isLearning(card) ? dayOf(card.due) <= dayOf(now) : card.type === REVIEW && card.due <= dayOf(now);
  }

  function reviewIntervals(card, today) {
    var late = today - card.due, ease = card.ease / 1000, hard, good, easy, elapsed;
    if (late >= 0) {
      hard = Math.max(Math.round(card.ivl * ANKI.hard), card.ivl + 1);
      good = Math.max(Math.round((card.ivl + late / 2) * ease), hard + 1);
      easy = Math.max(Math.round((card.ivl + late) * ease * ANKI.easy), good + 1);
    } else { // studied ahead of time: credit only the days that really passed
      elapsed = Math.max(0, card.ivl + late);
      hard = Math.max(1, Math.round(Math.max(elapsed * ANKI.hard, card.ivl * ANKI.hard / 2)));
      good = Math.max(hard, Math.round(Math.max(elapsed * ease, card.ivl)));
      easy = Math.max(good, Math.round(Math.max(elapsed * ease, card.ivl) * (1 + (ANKI.easy - 1) / 2)));
    }
    return [hard, good, easy].map(function (d) { return Math.min(d, ANKI.maxInterval); });
  }

  /* What a card becomes for answer 1 Again, 2 Hard, 3 Good, 4 Easy.
     Same rules as Anki's SM-2 scheduler, without its random fuzz. */
  function answer(card, rating, now) {
    var today = dayOf(now), next = {}, k, steps, wait, days;
    for (k in card) next[k] = card[k];
    next.reps++;
    function learnFor(type, step, minutes) {
      next.type = type; next.step = step; next.due = now + Math.round(minutes * MINUTE);
      return next;
    }
    function reviewIn(d) { next.type = REVIEW; next.step = 0; next.ivl = d; next.due = today + d; return next; }

    if (card.type === REVIEW) {
      if (rating === 1) {
        next.lapses++;
        next.ivl = 1;
        next.ease = Math.max(ANKI.minEase, card.ease - 200);
        return learnFor(RELEARN, 0, ANKI.relearn[0]);
      }
      days = reviewIntervals(card, today)[rating - 2];
      next.ease = Math.max(ANKI.minEase, card.ease + (rating === 2 ? -150 : rating === 4 ? 150 : 0));
      return reviewIn(days);
    }
    k = card.type === RELEARN ? RELEARN : LEARN;
    steps = k === RELEARN ? ANKI.relearn : ANKI.learn;
    if (rating === 1) return learnFor(k, 0, steps[0]);
    if (rating === 2) {
      wait = steps[card.step];
      if (card.step === 0) wait = steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[0] * 1.5;
      return learnFor(k, card.step, wait);
    }
    if (rating === 3 && card.step + 1 < steps.length) return learnFor(k, card.step + 1, steps[card.step + 1]);
    if (k === RELEARN) return reviewIn(Math.max(1, card.ivl) + (rating === 4 ? 1 : 0));
    return reviewIn(rating === 4 ? ANKI.graduateEasy : ANKI.graduate);
  }
  /* The time each button would give, for its label. */
  function previews(card, now) {
    return [1, 2, 3, 4].map(function (r) {
      var n = answer(card, r, now);
      return n.type === REVIEW ? daysText(n.ivl) : Math.round((n.due - now) / MINUTE) + ' phút';
    });
  }
  function daysText(d) {
    function one(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
    return d < 30 ? d + ' ngày' : d < 365 ? one(d / 30) + ' tháng' : one(d / 365) + ' năm';
  }
  function recordCard(state, id, rating, now) {
    var before = getCard(state, id), n = answer(before, rating, now), log = logOf(state, now);
    if (!ankiIsNewer(state, id, now)) state.c[id] = [n.type, n.due, n.ivl, n.ease, n.lapses, n.reps, n.step, now];
    log[0]++;
    if (rating === 1) log[1]++;
    if (before.type === NEW) log[2]++;
    return n;
  }

  /* ---- day log: [card answers, Again, new cards, questions, questions right] ---- */
  function logOf(state, now) {
    var day = dayOf(now);
    return state.d[day] || (state.d[day] = [0, 0, 0, 0, 0]);
  }
  function peekLog(state, day) { return state.d[day] || [0, 0, 0, 0, 0]; }
  function active(state, day) { var l = peekLog(state, day); return l[0] + l[3] > 0; }
  function streak(state, today) {
    var day = active(state, today) ? today : today - 1, n = 0;
    while (active(state, day)) { n++; day--; }
    return n;
  }

  /* ---- choosing cards ---- */
  function freshLeft(state, now) {
    return Math.max(0, state.s.fresh - peekLog(state, dayOf(now))[2]);
  }
  function matches(card, filter, now) {
    return filter === 'due' ? isDue(card, now)
      : filter === 'new' ? card.type === NEW
      : filter === 'often' ? card.lapses >= OFTEN_WRONG
      : true;
  }
  /* 'wrong' is the learner's own list of cards missed in a mock exam, kept in state.w. */
  function pickCards(cards, state, topic, filter, now) {
    return cards.filter(function (c) {
      return (!topic || c.t === topic) && (filter !== 'wrong' || !!state.w[c.id]) && matches(getCard(state, c.id), filter, now);
    });
  }
  function noLimit(filter) { return filter === 'new' || filter === 'wrong'; }
  /* What a round may hold for a choice on the page. Only 'new' and 'wrong' go past the daily limit of new cards. */
  function poolFor(cards, state, topic, filter, now) {
    var known = [], fresh = [], room = noLimit(filter) ? Infinity : filter === 'often' ? 0 : freshLeft(state, now);
    pickCards(cards, state, topic, filter === 'today' ? 'due' : filter, now).forEach(function (c) {
      if (getCard(state, c.id).type !== NEW) known.push(c);
    });
    if (room) fresh = pickCards(cards, state, topic, 'new', now).filter(function (c) { return filter !== 'wrong' || state.w[c.id]; });
    return { known: known, fresh: fresh, room: Math.min(room, fresh.length) };
  }
  function roundCount(cards, state, topic, filter, now) {
    var pool = poolFor(cards, state, topic, filter, now);
    return pool.known.length + pool.room;
  }
  /* A new card comes after about every third known one, and cards missed in a mock exam
     come before others. A round of only those starts with the least settled ones. */
  function missedLast(list, state) { // rounds are dealt from the end of the list
    return list.filter(function (c) { return !state.w[c.id]; }).concat(list.filter(function (c) { return state.w[c.id]; }));
  }
  function makeRound(cards, state, topic, filter, size, now, random) {
    var pool = poolFor(cards, state, topic, filter, now), out = [];
    var known = shuffle(pool.known, random), fresh = shuffle(pool.fresh, random);
    function settled(c) {
      var card = getCard(state, c.id);
      return card.type !== REVIEW ? -2 : isDue(card, now) ? -1 : card.ivl;
    }
    if (filter === 'wrong') return fresh.concat(known.sort(function (a, b) { return settled(a) - settled(b); })).slice(0, size);
    known = missedLast(known, state); fresh = missedLast(fresh, state).slice(-pool.room);
    if (!pool.room) fresh = [];
    while (out.length < size && (known.length || fresh.length)) {
      if (fresh.length && (!known.length || out.length % 4 === 3)) out.push(fresh.pop());
      else out.push(known.pop());
    }
    return out;
  }
  /* An open round keeps its list, but the daily limit may have changed since, or the
     other device may have done some of its cards. Takes out what no longer belongs.
     `keep` is the card on screen. */
  function fitRound(run, state, now, keep) {
    var room = noLimit(run.filter) ? Infinity : freshLeft(state, now);
    run.queue = run.queue.filter(function (id) {
      var card = getCard(state, id);
      if (id === keep) return true;
      if (card.type === NEW) return room-- > 0;
      return run.filter !== 'today' || isDue(card, now);
    });
    run.learning = run.learning.filter(function (id) { return id === keep || isLearning(getCard(state, id)); });
    run.size = run.finished + run.queue.length + run.learning.length;
  }
  /* In a round: a learning card whose wait is over, then the queue, then learning cards early. */
  function nextInRound(run, state, now) {
    var wait = run.learning.slice().sort(function (a, b) { return getCard(state, a).due - getCard(state, b).due; });
    if (wait.length && (getCard(state, wait[0]).due <= now || !run.queue.length)) return wait[0];
    return run.queue.length ? run.queue[0] : null;
  }
  /* Cards coming due on each day; everything overdue counts today. */
  function forecast(cards, state, now, days) {
    var today = dayOf(now), out = [], i;
    for (i = 0; i < days; i++) out.push(0);
    cards.forEach(function (c) {
      var card = getCard(state, c.id), day;
      if (card.type === NEW) return;
      day = Math.max(0, (isLearning(card) ? dayOf(card.due) : card.due) - today);
      if (day < days) out[day]++;
    });
    return out;
  }
  /* 0 to 1: how well the cards of a topic have settled. Three weeks counts as solid, as in Anki. */
  function solidity(cards, state, topic) {
    var sum = 0, n = 0;
    cards.forEach(function (c) {
      if (topic && c.t !== topic) return;
      var card = getCard(state, c.id);
      n++;
      if (card.type === REVIEW) sum += 0.3 + 0.7 * Math.min(1, card.ivl / 21);
      else if (card.type !== NEW) sum += 0.2;
    });
    return n ? sum / n : 0;
  }

  /* Cloze text to HTML. The number n is the blank being asked; others are shown. */
  function clozeHtml(text, n, reveal) {
    return text.replace(/\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g, function (all, num, hidden, hint) {
      if (+num !== n) return hidden;
      return '<span class="blank">' + (reveal ? hidden : hint || '&nbsp;?&nbsp;') + '</span>';
    });
  }
  /* Splits a card's back into a headline answer and points, so it can be drawn. */
  function parseBack(html) {
    var lines = html.split(/<br\s*\/?>/).map(function (l) { return l.replace(/^\s*•\s*/, '').trim(); }).filter(Boolean);
    var term = /^<b>([^<]+)<\/b>\s*(\([^)]*\))?\s*:\s*(.+)$/;
    var points = lines.map(function (l) {
      var m = term.exec(l);
      return m ? { term: m[1] + (m[2] ? ' ' + m[2] : ''), text: m[3] } : { text: l };
    });
    var terms = points.filter(function (p) { return p.term; }).length, head = '', m;
    if (terms < 2 && lines.length) {
      m = /^<b>([^<]+)<\/b>\s*(\([^)]*\))?\s*(?:[:,\-]\s*)?([\s\S]*)$/.exec(lines[0]);
      if (m && m[1].length <= 60) {
        head = m[1];
        points = points.slice(1);
        if (m[2] || m[3]) points.unshift({ text: ((m[2] || '') + ' ' + (m[3] || '')).trim() });
      }
    }
    return { head: head, points: points, compare: terms >= 2 };
  }

  /* ---- questions ---- */
  function isRight(question, picked) {
    var i, on;
    for (i = 0; i < question.o.length; i++) {
      on = picked.indexOf(i) >= 0;
      if (on !== !!question.o[i][0]) return false;
    }
    return true;
  }
  function rightCount(question) {
    return question.o.filter(function (o) { return o[0]; }).length;
  }
  /* Not answered yet, then last answer wrong, then the rest. */
  function pickQuestions(questions, state, topic, count, random) {
    var groups = [[], [], []];
    questions.forEach(function (q) {
      if (topic && q.t !== topic) return;
      var r = state.q[q.id];
      groups[!r ? 0 : r[2] ? 2 : 1].push(q);
    });
    var all = [];
    groups.forEach(function (g) { all = all.concat(shuffle(g, random)); });
    return count ? all.slice(0, count) : all;
  }
  /* record: [times right, times wrong, last answer right?, time] */
  function recordAnswer(state, id, right, now) {
    var r = state.q[id] || [0, 0, 0, 0], log = logOf(state, now);
    state.q[id] = [r[0] + (right ? 1 : 0), r[1] + (right ? 0 : 1), right ? 1 : 0, now];
    log[3]++;
    if (right) log[4]++;
  }

  /* ---- history ----
     Everything that happened is a list of events, and the state above is worked
     out by replaying them. Two devices that were both used simply put their lists
     together, so no answer is lost. Nothing in the list is ever changed; taking
     an answer back adds an 'undo' event that names it.
     Event: [id, time, kind, item, value, data]
       card      card id      1 Again to 4 Easy
       question  question id  1 right, 0 wrong
       quiz                   questions right    { all, timed, topic }
       undo      event id
       set       exam|fresh   cards per day      date of the exam
       set       wrong                           { cards }, missed in a mock exam
       anki                                      { asOf, items }                */
  function event(kind, item, value, data, now, random) {
    var r = random || Math.random, tail = '', i;
    for (i = 0; i < 8; i++) tail += Math.floor(r() * 36).toString(36);
    return [now.toString(36) + '-' + tail, now, kind, item || '', value || 0, data || null];
  }
  function apply(state, e) {
    var at = e[1], item = e[3], value = e[4];
    if (e[2] === 'card') return recordCard(state, item, value, at);
    if (e[2] === 'question') recordAnswer(state, item, value === 1, at);
    else if (e[2] === 'quiz') state.quizzes.push({ at: at, right: value, all: e[5].all, timed: e[5].timed, topic: e[5].topic });
    else if (e[2] === 'set' && item === 'wrong') e[5].cards.forEach(function (id) { state.w[id] = 1; });
    else if (e[2] === 'set') state.s[item] = item === 'exam' ? e[5] || '' : value;
  }
  function build(events) {
    var state = emptyState(), undone = map(), anki = null;
    events.forEach(function (e) {
      if (e[2] === 'undo') undone[e[3]] = 1;
      if (e[2] === 'anki' && (!anki || e[5].asOf > anki[5].asOf || (e[5].asOf === anki[5].asOf && e[1] > anki[1]))) anki = e;
    });
    if (anki) state.anki = anki[5]; // the latest snapshot is the ground everything else is replayed on
    events.filter(function (e) { return !undone[e[0]] && e[2] !== 'undo' && e[2] !== 'anki'; })
      .sort(function (a, b) { return a[1] - b[1] || (a[0] < b[0] ? -1 : 1); })
      .forEach(function (e) { apply(state, e); });
    return state;
  }

  function isInt(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }
  function isArray(x) { return Object.prototype.toString.call(x) === '[object Array]'; }
  function isDate(x) { return typeof x === 'string' && dayOfDate(x) !== null; }
  function inRange(x, lo, hi) { return isInt(x) && x >= lo && x <= hi; }
  /* A checked copy of an event that came from a file or from the other device, or null. */
  function readEvent(e) {
    var d, items, id, r;
    if (!isArray(e) || !/^[A-Za-z0-9][A-Za-z0-9-]{4,39}$/.test(e[0]) || !inRange(e[1], 1.5e12, 9e12)) return null;
    if (typeof e[3] !== 'string' || !/^[A-Za-z0-9-]{0,40}$/.test(e[3]) || !isInt(e[4])) return null;
    d = e[5];
    switch (e[2]) {
      case 'card': return e[3] && inRange(e[4], 1, 4) ? e.slice(0, 5).concat(null) : null;
      case 'question': return e[3] && inRange(e[4], 0, 1) ? e.slice(0, 5).concat(null) : null;
      case 'undo': return e[3] ? e.slice(0, 5).concat(null) : null;
      case 'quiz':
        if (!d || !inRange(d.all, 1, 500) || !inRange(e[4], 0, d.all)) return null;
        return e.slice(0, 5).concat({ all: d.all, timed: !!d.timed, topic: inRange(d.topic, 0, 99) ? d.topic : 0 });
      case 'set':
        if (e[3] === 'exam') return !d || isDate(d) ? e.slice(0, 5).concat(d || null) : null;
        if (e[3] === 'wrong') {
          if (!d || !isArray(d.cards) || !d.cards.length || d.cards.length > 500) return null;
          if (!d.cards.every(function (x) { return typeof x === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(x); })) return null;
          return e.slice(0, 5).concat({ cards: d.cards.slice() });
        }
        return e[3] === 'fresh' && inRange(e[4], 0, 200) ? e.slice(0, 5).concat(null) : null;
      case 'anki':
        if (!d || !isDate(d.asOf) || !d.items) return null;
        items = {};
        for (id in d.items) {
          r = d.items[id];
          if (/^\d{1,20}$/.test(id) && isArray(r) && r.length === 7 && r.every(isInt) && inRange(r[0], 0, 3) && (!r[0] || r[2] >= ANKI.minEase)) items[id] = r.slice();
        }
        return Object.keys(items).length ? e.slice(0, 5).concat({ asOf: d.asOf, items: items }) : null;
    }
    return null;
  }

  /* ---- progress files ---- */
  function readFile(text) {
    var data, events;
    try { data = JSON.parse(text); } catch (e) { throw new Error('File này không đọc được. Hãy chọn đúng file tiến độ có đuôi .json.'); }
    if (!data || data.format !== 'aws-saa-progress') throw new Error('Đây không phải file tiến độ của trang ôn SAA.');
    if (data.version !== 3 || !isArray(data.events)) throw new Error('File này thuộc phiên bản khác của trang. Hãy tải lại trang rồi thử lại.');
    events = data.events.map(readEvent).filter(Boolean);
    if (!events.length) throw new Error('File đúng loại nhưng không có tiến độ nào trong đó.');
    return events;
  }
  function writeFile(events) { return JSON.stringify({ format: 'aws-saa-progress', version: 3, events: events }); }

  var core = {
    TOPICS: TOPICS, DOMAINS: DOMAINS, SECONDS_PER_QUESTION: SECONDS_PER_QUESTION,
    NEW: NEW, LEARN: LEARN, REVIEW: REVIEW, RELEARN: RELEARN,
    emptyState: emptyState, dayOf: dayOf, dayOfDate: dayOfDate, shuffle: shuffle,
    getCard: getCard, isDue: isDue, isLearning: isLearning, answer: answer, previews: previews, daysText: daysText,
    recordCard: recordCard, peekLog: peekLog, streak: streak, freshLeft: freshLeft,
    pickCards: pickCards, roundCount: roundCount, makeRound: makeRound, fitRound: fitRound, nextInRound: nextInRound, forecast: forecast, solidity: solidity,
    clozeHtml: clozeHtml, parseBack: parseBack,
    isRight: isRight, rightCount: rightCount, pickQuestions: pickQuestions, recordAnswer: recordAnswer,
    event: event, apply: apply, build: build, readEvent: readEvent, readFile: readFile, writeFile: writeFile
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  else root.SAA = core;
})(this);
