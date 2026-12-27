/* The history on this device, and keeping it the same on every device.
   Works signed out and offline: events are saved here first and sent when they
   can be. The table (saa_history in Time's database) only ever gets new rows, so
   syncing is: send what the table has not got, fetch what this device has not got.
   No DOM here, so _test/sync.test.js can run two devices against a pretend table.
   ES5 plus fetch and Promise, which iOS 11 has. */
(function (root) {
  'use strict';
  /* The publishable key is public by design. Row level security is what protects the data. */
  var URL = 'https://znenqgplnmnegoxguiyn.supabase.co', API_KEY = 'sb_publishable_HUkMR6zAxdCs81zxqg_sxw_Xnd_kJTY';
  var HISTORY = 'aws-saa.history', SESSION = 'aws-saa.session';
  var BATCH = 200, PAGE = 1000, TIMEOUT = 20000;
  var READS = 2; // raise when core.readEvent learns a new kind of event
  var LOOK_BACK = 2 * BATCH; // rows of a slower request can land behind ones already fetched

  function fail(message, code) { var e = new Error(message); e.code = code; return e; }

  /* options: core, storage, fetch, changed(), status(), full(bool) */
  function create(options) {
    var core = options.core, storage = options.storage, known, history, session, working = null, again = false, timer = null;
    var status = { state: 'idle', at: 0, message: '' };

    function read(key) { try { return JSON.parse(storage.getItem(key)); } catch (e) { return null; } }
    function write(key, value) {
      try {
        if (value === null) storage.removeItem(key); else storage.setItem(key, JSON.stringify(value));
        if (key === HISTORY) options.full(false);
      } catch (e) { if (key === HISTORY) options.full(true); }
    }
    function open(saved) {
      var ok = saved && saved.v === 3 && saved.events;
      history = ok ? saved : { v: 3, user: null, seq: 0, events: [], unsent: [] };
      known = Object.create(null);
      history.events.forEach(function (e) { known[e[0]] = 1; });
      // an older page skipped the kinds of event it did not know, so read the table once from the start
      if (history.reads !== READS) { history.reads = READS; history.seq = 0; }
    }
    open(read(HISTORY));
    session = read(SESSION);

    /* Adds the events not here yet and says how many there were. */
    function insert(list, unsent) {
      var n = 0;
      list.forEach(function (e) {
        if (known[e[0]]) return;
        known[e[0]] = 1; n++;
        history.events.push(e);
        if (unsent) history.unsent.push(e[0]);
      });
      return n;
    }
    function add(list) {
      var n = insert(list, true);
      write(HISTORY, history);
      if (n && session) {
        clearTimeout(timer);
        timer = setTimeout(sync, 2500);
      }
      return n;
    }
    /* Another tab of this browser saved: take what it has, so neither overwrites the other. */
    function storageChanged(key) {
      var other, news;
      if (key === SESSION) { session = read(SESSION); tell(session ? status.state : 'idle'); }
      if (key !== HISTORY) return;
      other = read(HISTORY);
      if (!other || other.v !== 3) return;
      if (other.user !== history.user && other.user) { open(other); options.changed(); return; }
      news = Object.create(null);
      other.events.forEach(function (e) { if (!known[e[0]]) news[e[0]] = 1; });
      if (!insert(other.events, false)) return;
      other.unsent.forEach(function (id) { if (news[id]) history.unsent.push(id); }); // that tab may close before sending
      options.changed();
    }

    function tell(state, message) {
      status.state = state; status.message = message || '';
      if (state === 'done') status.at = Date.now();
      options.status();
    }

    /* ---- requests ---- */
    function request(path, init) {
      var wait, late = new Promise(function (_, no) { wait = setTimeout(function () { no(fail('Mạng chậm quá, sẽ thử lại sau.', 'offline')); }, TIMEOUT); });
      init.headers.apikey = API_KEY;
      return Promise.race([options.fetch(URL + path, init), late]).then(function (r) {
        return r.text().then(function (text) {
          clearTimeout(wait);
          var body = null;
          try { body = JSON.parse(text); } catch (e) { /* an empty answer is fine */ }
          return { ok: r.ok, code: r.status, body: body };
        });
      }, function (e) { clearTimeout(wait); throw e.code ? e : fail('Chưa có mạng, sẽ gửi sau.', 'offline'); });
    }
    function auth(path, body) {
      return request('/auth/v1/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
        var b = r.body || {}, code = b.error_code || b.error;
        if (r.ok && b.access_token) return b;
        if (code === 'invalid_credentials' || code === 'invalid_grant') throw fail('Sai email hoặc mật khẩu của Time.', 'refused');
        throw fail('Đăng nhập chưa được (' + r.code + '). Thử lại sau ít phút.', r.code === 400 || r.code === 401 || r.code === 403 ? 'refused' : 'http');
      });
    }
    function keep(b) {
      session = { access: b.access_token, refresh: b.refresh_token, until: Date.now() + (b.expires_in || 3600) * 1000, user: b.user.id, email: b.user.email };
      write(SESSION, session);
    }
    function renew() {
      return auth('token?grant_type=refresh_token', { refresh_token: session.refresh }).then(keep, function (e) {
        // only a real refusal signs out; a bad network must not
        if (e.code === 'refused') { session = null; write(SESSION, null); throw fail('Phiên đăng nhập đã hết, hãy đăng nhập lại.', 'signed_out'); }
        throw e;
      });
    }
    function rest(path, init, renewed) {
      var ready = session.until < Date.now() + 60000 ? renew() : Promise.resolve();
      return ready.then(function () {
        init.headers.Authorization = 'Bearer ' + session.access;
        return request('/rest/v1/saa_history' + path, init);
      }).then(function (r) {
        if (r.code === 401 && !renewed) return renew().then(function () { return rest(path, init, true); });
        if (!r.ok) throw fail('Máy chủ trả lời lỗi ' + r.code + ', sẽ thử lại sau.', 'http');
        return r.body;
      });
    }

    /* ---- sync ---- */
    function push() {
      var ids = history.unsent.slice(0, BATCH), wanted = Object.create(null), rows;
      if (!ids.length) return Promise.resolve();
      ids.forEach(function (id) { wanted[id] = 1; });
      rows = history.events.filter(function (e) { return wanted[e[0]]; }).map(function (e) {
        return { id: e[0], at_ms: e[1], kind: e[2], item: e[3], value: e[4], data: e[5] };
      });
      return rest('?on_conflict=user_id,id', {
        method: 'POST', body: JSON.stringify(rows),
        headers: { 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' }
      }).then(function () {
        history.unsent = history.unsent.filter(function (id) { return !wanted[id]; });
        write(HISTORY, history);
        return push();
      });
    }
    function pull(from, found) {
      return rest('?select=seq,id,at_ms,kind,item,value,data&order=seq&limit=' + PAGE + '&seq=gt.' + from, { method: 'GET', headers: {} }).then(function (rows) {
        if (!rows || !rows.length) return found;
        found += insert(rows.map(function (r) { return core.readEvent([r.id, r.at_ms, r.kind, r.item, r.value, r.data]); }).filter(Boolean), false);
        var last = rows[rows.length - 1].seq;
        history.seq = Math.max(history.seq, last);
        return pull(last, found); // the server may cap a page, so only an empty one is the end
      });
    }
    function sync() {
      clearTimeout(timer);
      if (!session) return Promise.resolve();
      if (working) { again = true; return working; }
      tell('busy');
      working = push().then(function () { return pull(Math.max(0, history.seq - LOOK_BACK), 0); }).then(function (n) {
        write(HISTORY, history);
        working = null;
        tell('done');
        if (n) options.changed();
      }, function (e) {
        write(HISTORY, history);
        working = null; again = false;
        tell(e.code === 'signed_out' ? 'idle' : e.code === 'offline' ? 'offline' : 'error', e.message);
      }).then(function () {
        if (again) { again = false; return sync(); }
      });
      return working;
    }

    /* confirmReplace is asked when this device holds another account's progress. */
    function signIn(email, password, confirmReplace) {
      return auth('token?grant_type=password', { email: email, password: password }).then(function (b) {
        var other = history.user && history.user !== b.user.id;
        if (other && !confirmReplace()) throw fail('Chưa đăng nhập. Tiến độ trên máy được giữ nguyên.', 'kept');
        keep(b);
        if (other) open(null);
        if (!history.user) { // first time here: everything on this device belongs to this account
          history.user = b.user.id;
          history.unsent = history.events.map(function (e) { return e[0]; });
        }
        write(HISTORY, history);
        if (other) options.changed();
        return sync();
      });
    }
    /* Ends this page's session only; Time stays signed in. Progress stays on the device. */
    function signOut() {
      var s = session;
      session = null; write(SESSION, null); clearTimeout(timer);
      tell('idle');
      if (!s) return Promise.resolve();
      return request('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: 'Bearer ' + s.access } }).then(null, function () { /* it expires by itself */ });
    }

    return {
      add: add, sync: sync, signIn: signIn, signOut: signOut, storageChanged: storageChanged,
      events: function () { return history.events; },
      waiting: function () { return history.unsent.length; },
      email: function () { return session ? session.email : null; },
      status: function () { return status; }
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = create;
  else root.SAA_SYNC = create;
})(this);
