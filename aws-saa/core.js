/* Rules: the Anki-style scheduler, choosing what to study, progress files.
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

  function emptyState() { return { v: 2, q: {}, c: {}, d: {}, s: { exam: '', fresh: 20 }, anki: null }; }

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
     Saved record: [type, due, interval, ease, lapses, reps, step, time of last answer].
     `due` is a time in ms while (re)learning and a day number in review.
     Anki item:    [type, interval, ease, due in days, lapses, reps, days since last review],
     all counted from anki.asOf. The later review wins. */
  function getCard(state, id) {
    var own = state.c[id], base = state.anki && state.anki.items[id], asOf;
    if (base) asOf = dayOfDate(state.anki.asOf);
    if (own && !(base && base[0] !== NEW && asOf - base[6] > dayOf(own[7]))) {
      return { type: own[0], due: own[1], ivl: own[2], ease: own[3], lapses: own[4], reps: own[5], step: own[6] };
    }
    if (base && base[0] !== NEW) {
      return {
        type: base[0], due: base[0] === REVIEW ? asOf + base[3] : 0,
        ivl: base[1], ease: base[2], lapses: base[4], reps: base[5], step: 0
      };
    }
    return { type: NEW, due: 0, ivl: 0, ease: ANKI.ease, lapses: 0, reps: 0, step: 0 };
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
    state.c[id] = [n.type, n.due, n.ivl, n.ease, n.lapses, n.reps, n.step, now];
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
  function pickCards(cards, state, topic, filter, now) {
    return cards.filter(function (c) {
      return (!topic || c.t === topic) && matches(getCard(state, c.id), filter, now);
    });
  }
  /* One round for today: due cards, with a new one after about every third. */
  function todayRound(cards, state, topic, size, now, random) {
    var due = shuffle(pickCards(cards, state, topic, 'due', now), random);
    var fresh = shuffle(pickCards(cards, state, topic, 'new', now), random).slice(0, freshLeft(state, now));
    var out = [];
    while (out.length < size && (due.length || fresh.length)) {
      if (fresh.length && (!due.length || out.length % 4 === 3)) out.push(fresh.pop());
      else out.push(due.pop());
    }
    return out;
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

  /* ---- progress files ---- */
  function isInt(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function cleanRecords(source, size, known, ok) {
    var out = {}, id, r;
    for (id in source || {}) {
      r = source[id];
      if (known ? !has(known, id) : !/^\d{4,6}$/.test(id)) continue;
      if (Object.prototype.toString.call(r) !== '[object Array]' || r.length !== size || !r.every(isInt)) continue;
      if (ok && !ok(r)) continue;
      out[id] = r.slice();
    }
    return out;
  }
  function countKeys(o) { return Object.keys(o).length; }
  function fail(message) { throw new Error(message); }

  /* Accepts a file this page exported, the Anki progress file, or both in one. */
  function readFile(text, knownQuestions, knownCards) {
    var data, result, s;
    try { data = JSON.parse(text); } catch (e) { fail('File này không đọc được. Hãy chọn đúng file tiến độ có đuôi .json.'); }
    if (!data || data.format !== 'aws-saa-progress') fail('Đây không phải file tiến độ của trang ôn SAA.');
    if (data.version !== 2) fail('File này thuộc phiên bản khác của trang. Hãy tải lại trang rồi thử lại.');
    s = data.s || {};
    result = {
      q: cleanRecords(data.q, 4, knownQuestions, function (r) { return r[3] > 0; }),
      c: cleanRecords(data.c, 8, knownCards, function (r) { return r[0] >= 1 && r[0] <= 3 && r[3] >= ANKI.minEase && r[7] > 0; }),
      d: cleanRecords(data.d, 5, null),
      s: {
        exam: dayOfDate(s.exam) !== null ? s.exam : '',
        fresh: isInt(s.fresh) && s.fresh >= 0 && s.fresh <= 200 ? s.fresh : null
      },
      anki: null
    };
    if (data.anki && dayOfDate(data.anki.asOf) !== null) {
      result.anki = {
        asOf: data.anki.asOf,
        items: cleanRecords(data.anki.items, 7, knownCards, function (r) { return r[0] === 0 || (r[0] <= 3 && r[2] >= ANKI.minEase); })
      };
      if (!countKeys(result.anki.items)) result.anki = null;
    }
    if (!result.anki && !countKeys(result.q) && !countKeys(result.c)) fail('File đúng loại nhưng không có tiến độ nào trong đó.');
    return result;
  }
  /* For each item the newer record wins, so importing never loses newer work. */
  function merge(state, incoming) {
    function newer(mine, theirs, at) {
      Object.keys(theirs).forEach(function (id) {
        if (!mine[id] || theirs[id][at] > mine[id][at]) mine[id] = theirs[id];
      });
    }
    newer(state.q, incoming.q, 3);
    newer(state.c, incoming.c, 7);
    Object.keys(incoming.d).forEach(function (day) {
      var mine = state.d[day] || [0, 0, 0, 0, 0];
      state.d[day] = mine.map(function (x, i) { return Math.max(x, incoming.d[day][i]); });
    });
    if (incoming.s.exam) state.s.exam = incoming.s.exam;
    if (incoming.s.fresh !== null) state.s.fresh = incoming.s.fresh;
    if (incoming.anki && (!state.anki || incoming.anki.asOf >= state.anki.asOf)) state.anki = incoming.anki;
    return state;
  }
  function writeFile(state) {
    return JSON.stringify({ format: 'aws-saa-progress', version: 2, q: state.q, c: state.c, d: state.d, s: state.s, anki: state.anki });
  }

  var core = {
    TOPICS: TOPICS, DOMAINS: DOMAINS, SECONDS_PER_QUESTION: SECONDS_PER_QUESTION,
    NEW: NEW, LEARN: LEARN, REVIEW: REVIEW, RELEARN: RELEARN,
    emptyState: emptyState, dayOf: dayOf, dayOfDate: dayOfDate, shuffle: shuffle,
    getCard: getCard, isDue: isDue, isLearning: isLearning, answer: answer, previews: previews, daysText: daysText,
    recordCard: recordCard, peekLog: peekLog, streak: streak, freshLeft: freshLeft,
    pickCards: pickCards, todayRound: todayRound, nextInRound: nextInRound, forecast: forecast, solidity: solidity,
    clozeHtml: clozeHtml, parseBack: parseBack,
    isRight: isRight, rightCount: rightCount, pickQuestions: pickQuestions, recordAnswer: recordAnswer,
    readFile: readFile, merge: merge, writeFile: writeFile
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  else root.SAA = core;
})(this);
