/* Rules for choosing questions, scheduling cards and reading progress files.
   No DOM and no storage here, so _test/core.test.js can run it in Node.
   ES5 only: this page has to work on iPhones that can no longer be updated. */
(function (root) {
  'use strict';

  var TOPICS = [
    [11, 'Giám sát', 'CloudWatch, CloudTrail, Config, SSM'],
    [12, 'So sánh dịch vụ', 'Chọn đúng giữa hai dịch vụ giống nhau'],
    [13, 'Analytics và ML', 'Kinesis, Athena, Glue, Redshift'],
    [14, 'Beanstalk, CloudFormation', 'Triển khai và hạ tầng bằng mã'],
    [15, 'Di chuyển lên AWS', 'DMS, MGN, DataSync, Snowball'],
    [16, 'Dịch vụ khác', 'Outposts, AppSync, WorkSpaces'],
    [1, 'Lưu trữ', 'S3, EBS, EFS, FSx'],
    [3, 'VPC và mạng', 'Endpoint, NAT, Transit Gateway'],
    [2, 'IAM, Organizations', 'SCP, role, Identity Center'],
    [4, 'EC2, ELB, Auto Scaling', 'Placement group, co giãn, giá'],
    [5, 'Bảo mật', 'KMS, WAF, GuardDuty'],
    [6, 'HA và phục hồi', 'Multi-AZ, Multi-Region, DR'],
    [7, 'RDS, Aurora', 'Replica, failover, backup'],
    [8, 'DynamoDB, ElastiCache', 'Khoá, chỉ mục, cache'],
    [9, 'Serverless, container', 'Lambda, ECS, EKS, Fargate'],
    [10, 'Tích hợp ứng dụng', 'SQS, SNS, EventBridge']
  ];
  var DOMAINS = { S: 'Bảo mật', R: 'Chịu lỗi', P: 'Hiệu năng', C: 'Chi phí' };
  var OFTEN_WRONG = 3;            // lapses before a card counts as "hay sai"
  var STEP_DAYS = [1, 2, 4, 7];   // short steps: the exam is days away
  var SECONDS_PER_QUESTION = 120; // 130 minutes for 65 questions in the real exam

  function emptyState() { return { v: 1, q: {}, c: {}, anki: null }; }

  /* Whole days in the phone's own time zone. */
  function dayOf(ms) {
    var d = new Date(ms);
    return Math.floor((ms - d.getTimezoneOffset() * 60000) / 86400000);
  }
  function dayOfDate(text) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text || '');
    return m ? Math.floor(Date.UTC(+m[1], m[2] - 1, +m[3]) / 86400000) : null;
  }

  function shuffle(list, random) {
    var a = list.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor((random || Math.random)() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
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
    var r = state.q[id] || [0, 0, 0, 0];
    state.q[id] = [r[0] + (right ? 1 : 0), r[1] + (right ? 0 : 1), right ? 1 : 0, now];
  }

  /* ---- cards ---- */
  /* record: [step, due day, times forgotten, times remembered, time] */
  function cardInfo(state, id, today) {
    var own = state.c[id];
    var base = state.anki && state.anki.items[id];
    var asOf = state.anki ? dayOfDate(state.anki.asOf) : null;
    var seen = !!own || !!(base && base[0]);
    var due = own ? own[1] <= today : !!(base && base[0] && asOf + base[1] <= today);
    var wrong = (base ? base[2] : 0) + (own ? own[2] : 0);
    return { seen: seen, due: due, often: wrong >= OFTEN_WRONG, wrong: wrong };
  }
  function recordCard(state, id, remembered, now) {
    var r = state.c[id] || [0, 0, 0, 0, 0];
    var step = remembered ? Math.min(r[0] + 1, STEP_DAYS.length) : 0;
    state.c[id] = [
      step,
      dayOf(now) + (remembered ? STEP_DAYS[step - 1] : 0),
      r[2] + (remembered ? 0 : 1),
      r[3] + (remembered ? 1 : 0),
      now
    ];
  }
  function matches(info, filter) {
    return filter === 'due' ? info.due
      : filter === 'new' ? !info.seen
      : filter === 'often' ? info.often
      : true;
  }
  function pickCards(cards, state, topic, filter, today) {
    return cards.filter(function (c) {
      return (!topic || c.t === topic) && matches(cardInfo(state, c.id, today), filter);
    });
  }
  /* Cloze text to HTML. The number n is the blank being asked; others are shown. */
  function clozeHtml(text, n, reveal) {
    return text.replace(/\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g, function (all, num, answer, hint) {
      if (+num !== n) return answer;
      return '<span class="blank">' + (reveal ? answer : '[' + (hint || '…') + ']') + '</span>';
    });
  }

  /* ---- progress files ---- */
  function isInt(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }
  function cleanRecords(source, size, known, timed) {
    var out = {}, id, r;
    for (id in source || {}) {
      r = source[id];
      if (!Object.prototype.hasOwnProperty.call(known, id)) continue;
      if (Object.prototype.toString.call(r) !== '[object Array]' || r.length !== size) continue;
      if (!r.every(isInt)) continue;
      if (timed && r[size - 1] <= 0) continue;
      out[id] = r.slice();
    }
    return out;
  }
  function countKeys(o) { return Object.keys(o).length; }
  function fail(message) { throw new Error(message); }

  /* Accepts a file this page exported, the Anki progress file, or both in one. */
  function readFile(text, knownQuestions, knownCards) {
    var data;
    try { data = JSON.parse(text); } catch (e) { fail('File này không đọc được. Hãy chọn đúng file tiến độ có đuôi .json.'); }
    if (!data || data.format !== 'aws-saa-progress') fail('Đây không phải file tiến độ của trang ôn SAA.');
    if (data.version !== 1) fail('File này được tạo từ bản mới hơn của trang. Hãy tải lại trang rồi thử lại.');
    var result = {
      q: cleanRecords(data.q, 4, knownQuestions, true),
      c: cleanRecords(data.c, 5, knownCards, true),
      anki: null
    };
    if (data.anki && dayOfDate(data.anki.asOf) !== null) {
      result.anki = { asOf: data.anki.asOf, items: cleanRecords(data.anki.items, 3, knownCards, false) };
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
    newer(state.c, incoming.c, 4);
    if (incoming.anki && (!state.anki || incoming.anki.asOf >= state.anki.asOf)) state.anki = incoming.anki;
    return state;
  }
  function writeFile(state) {
    return JSON.stringify({ format: 'aws-saa-progress', version: 1, q: state.q, c: state.c, anki: state.anki });
  }

  var core = {
    TOPICS: TOPICS, DOMAINS: DOMAINS, SECONDS_PER_QUESTION: SECONDS_PER_QUESTION,
    emptyState: emptyState, dayOf: dayOf, dayOfDate: dayOfDate, shuffle: shuffle,
    isRight: isRight, rightCount: rightCount, pickQuestions: pickQuestions, recordAnswer: recordAnswer,
    cardInfo: cardInfo, recordCard: recordCard, pickCards: pickCards, clozeHtml: clozeHtml,
    readFile: readFile, merge: merge, writeFile: writeFile
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  else root.SAA = core;
})(this);
