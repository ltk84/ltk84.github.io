/* Data for the team status page: sign-in, read-only queries and the sums.
   The artifact runs SQL through Claude's Supabase connector. A normal browser
   can't, so this reads the same rows through the REST API (RLS: only the
   signed-in owner's rows come back) and does the SQL's arithmetic here.

   Written for old iPhones (iOS 13): ES2017 only. No ?. ?? .at() replaceAll,
   no optional catch binding; in CSS no light-dark() and no flex gap. These files
   are served as is, nothing transpiles them.

   The Time, Ledger and Vital cards show the same sums as the "Trạng thái đội"
   Claude artifact: change one, change the other. The morning digest and the eye
   button exist only here. This repo is public, so no real figures, no digest
   text and no bank names in here. */
"use strict";
var TEAM = (function () {
  // Publishable keys: public by design. RLS is what protects the data.
  const DB = {
    time: { url: "https://znenqgplnmnegoxguiyn.supabase.co", key: "sb_publishable_HUkMR6zAxdCs81zxqg_sxw_Xnd_kJTY" },
    ledger: { url: "https://ltbzbnnuodyjudwzworz.supabase.co", key: "sb_publishable_e5Wv9Wnjd7GoVMaXKCc7dg_Uor17Ans" }
  };

  /* ---------- time: Vietnam is UTC+7 all year ---------- */
  const VN = 7 * 36e5, DAY = 864e5;
  const ms = s => Date.parse(String(s).replace(/(\.\d{3})\d+/, "$1").replace(/([+-]\d\d)$/, "$1:00"));
  const vnDay = t => new Date((typeof t === "number" ? t : ms(t)) + VN).toISOString().slice(0, 10);
  const vnTime = t => t ? new Date(ms(t) + VN).toISOString().slice(11, 16) : null;
  const addDays = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
  const startOf = d => new Date(Date.parse(d) - VN).toISOString(); // midnight in Vietnam, as UTC

  /* ---------- sign-in: one session per database, kept under this page's own
     names so it never rotates the refresh tokens Time, Vital or Ledger hold ---------- */
  const mem = {};
  const store = {
    get: k => { try { const v = localStorage.getItem(k); return v === null ? mem[k] || null : v; } catch (e) { return mem[k] || null; } },
    set: (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* private mode: memory only */ } },
    del: k => { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* same */ } }
  };
  const load = db => { try { return JSON.parse(store.get("team_" + db)); } catch (e) { return null; } };
  const keep = (db, s) => store.set("team_" + db, JSON.stringify({
    access_token: s.access_token, refresh_token: s.refresh_token,
    expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600)
  }));
  const signedIn = db => { const s = load(db); return !!(s && s.refresh_token); };

  const fail = (msg, code) => { const e = new Error(msg); e.code = code; return e; };
  const send = async (url, opt) => {
    try { return await fetch(url, opt); } catch (e) { throw fail("Không kết nối được. Kiểm tra mạng rồi thử lại.", "offline"); }
  };
  const auth = async (db, path, body, token) => {
    const headers = { "Content-Type": "application/json", apikey: DB[db].key };
    if (token) headers.Authorization = "Bearer " + token;
    const r = await send(DB[db].url + "/auth/v1/" + path, { method: "POST", headers: headers, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) return d;
    const e = fail(d.msg || d.error_description || d.message || "Đăng nhập không được (" + r.status + ")", d.error_code || d.error);
    e.status = r.status;
    throw e;
  };
  const signIn = async (db, email, password) => keep(db, await auth(db, "token?grant_type=password", { email: email, password: password }));
  const signOut = async db => {
    const s = load(db);
    store.del("team_" + db);
    // scope=local ends this page's session only; the apps stay signed in
    if (s) await auth(db, "logout?scope=local", {}, s.access_token).catch(() => {});
  };

  /* Refresh tokens are single use, so parallel reads share one refresh. Only a
     real rejection signs out; a bad network must not. */
  const refreshing = {};
  const refresh = db => {
    if (!refreshing[db]) {
      const done = () => { delete refreshing[db]; };
      refreshing[db] = auth(db, "token?grant_type=refresh_token", { refresh_token: load(db).refresh_token })
        .then(s => keep(db, s), e => {
          if (e.status === 400 || e.status === 401 || e.status === 403) { store.del("team_" + db); throw fail("Phiên đăng nhập đã hết.", "signed_out"); }
          throw e;
        });
      refreshing[db].then(done, done);
    }
    return refreshing[db];
  };
  const token = async db => {
    if (!signedIn(db)) throw fail("Chưa đăng nhập.", "signed_out");
    if (load(db).expires_at * 1000 < Date.now() + 60000) await refresh(db);
    return load(db).access_token;
  };

  /* Every row of a query. The API caps a page (1000 by default), so go by the
     total it reports instead of trusting one answer to be complete. */
  const page = async (db, path, from, retried) => {
    const r = await send(DB[db].url + "/rest/v1/" + path + (from ? "&offset=" + from : ""), {
      headers: { apikey: DB[db].key, Authorization: "Bearer " + await token(db), Prefer: "count=exact" }
    });
    if (r.status === 401 && !retried) { await refresh(db); return page(db, path, from, true); }
    const d = await r.json().catch(() => null);
    if (!r.ok || !Array.isArray(d)) throw fail((d && d.message) || "Supabase trả lời lỗi " + r.status, "http");
    return { rows: d, total: +String(r.headers.get("Content-Range")).split("/")[1] };
  };
  const all = async (db, path) => {
    let p = await page(db, path, 0), rows = p.rows;
    if (path.indexOf("&limit=") > 0) return rows;
    if (isNaN(p.total)) throw fail("Không biết đã đọc đủ dòng chưa.", "http");
    while (rows.length < p.total && p.rows.length) { p = await page(db, path, rows.length); rows = rows.concat(p.rows); }
    return rows;
  };

  /* ---------- Time + Vital ---------- */
  const readTime = async d => {
    const from = startOf(d), to = startOf(addDays(d, 1)), q = p => all("time", p);
    const cols = "tasks?select=id,title,area,completed,activity_id,time_block_start,time_block_end";
    const open = "tasks?select=id&completed=is.false&activity_id=is.null";
    const r = await Promise.all([
      q(cols + "&time_block_start=gte." + from + "&time_block_start=lt." + to + "&order=time_block_start,id"),
      q(cols + "&time_block_start=is.null&all_day_date=eq." + d + "&order=id"),
      q(open + "&time_block_start=lt." + from + "&order=id"),
      q(open + "&time_block_start=is.null&all_day_date=lt." + d + "&order=id"),
      q("tasks?select=title,created_at&activity_id=is.null&created_at=gte." + from + "&created_at=lt." + to + "&order=created_at.desc&limit=12"),
      q("tasks?select=updated_at&updated_at=not.is.null&order=updated_at.desc&limit=1"),
      q("tasks?select=title&completed=is.true&title=like.*/400%20learned*&order=id"),
      q("body_entries?select=date,weight&weight=not.is.null&order=date.desc&limit=20"),
      q("sessions?select=session_date&completed_at=not.is.null&session_date=gt." + addDays(d, -28) + "&order=session_date,id")
    ]);
    return sumTime(r);
  };
  const sumTime = r => ({
    today: r[0].concat(r[1])
      .map(t => ({ i: t.id, n: t.title, ar: t.area, c: t.completed, h: t.activity_id !== null, s: vnTime(t.time_block_start), e: vnTime(t.time_block_end) }))
      .sort((a, b) => !a.e - !b.e || (a.s || "99").localeCompare(b.s || "99")),
    late: r[2].length + r[3].length,
    added: r[4].map(t => ({ h: vnTime(t.created_at), n: t.title })),
    upd: r[5].length ? vnDay(r[5][0].updated_at) : null,
    aws: r[6].reduce((m, t) => { const x = /^(\d+)\/400 learned/.exec(t.title); return x ? Math.max(m, +x[1]) : m; }, 0),
    wt: r[7].map(x => ({ d: x.date, w: +x.weight })),
    se: r[8].map(x => ({ d: x.session_date }))
  });

  /* ---------- Ledger ---------- */
  const readLedger = async d => {
    const q = p => all("ledger", p);
    const r = await Promise.all([
      q("transactions?select=id,date,amount,category_id,payee_id,payee,transfer_account_id,opening,created_at&order=id"),
      q("categories?select=id,name,group_id,is_income,is_system,system_key&order=id"),
      q("category_groups?select=id,space_id&order=id"),
      q("spaces?select=id,name&order=sort_order,id"),
      q("budgets?select=category_id,month,budgeted&order=id"),
      q("payees?select=id,name&order=id")
    ]);
    return sumLedger(r[0], r[1], r[2], r[3], r[4], r[5], d);
  };
  const byId = rows => rows.reduce((m, x) => { m[x.id] = x; return m; }, {});
  const nextMonth = m => m.slice(5) === "12" ? +m.slice(0, 4) + 1 + "-01" : m.slice(0, 5) + ("0" + (+m.slice(5) + 1)).slice(-2);

  const sumLedger = (txs, cats, groups, spaces, budgets, payees, d) => {
    const cat = byId(cats), group = byId(groups), space = byId(spaces), payee = byId(payees), now = d.slice(0, 7);
    const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
    const spent = {}, budget = {}, first = {}; // "category|YYYY-MM" -> sum, category -> first month
    const seen = (c, m) => { if (!first[c] || m < first[c]) first[c] = m; };
    txs.forEach(t => {
      const c = cat[t.category_id], m = t.date.slice(0, 7);
      if (t.transfer_account_id || !(+t.amount < 0) || !t.category_id || (c && c.is_income)) return;
      add(spent, t.category_id + "|" + m, -t.amount); seen(t.category_id, m);
    });
    budgets.forEach(b => {
      add(budget, b.category_id + "|" + b.month, +b.budgeted);
    });
    Object.keys(budget).forEach(k => { if (budget[k]) seen(k.split("|")[0], k.split("|")[1]); });

    // Envelopes: what is left at a month's end carries over, overspending doesn't.
    const env = [];
    cats.forEach(c => {
      const g = group[c.group_id], s = g && space[g.space_id];
      if (c.is_income || c.is_system || !s || !first[c.id] || first[c.id] > now) return;
      let carry = 0;
      for (let m = first[c.id]; m < now; m = nextMonth(m))
        carry = Math.max(0, (budget[c.id + "|" + m] || 0) + carry - (spent[c.id + "|" + m] || 0));
      env.push({ n: c.name, sp: s.name, s: spent[c.id + "|" + now] || 0, a: (budget[c.id + "|" + now] || 0) + carry });
    });

    const perSpace = {}, perDay = {}, debt = {};
    env.forEach(e => add(perSpace, e.sp, e.s));
    txs.forEach(t => {
      const c = cat[t.category_id], sys = c ? c.system_key : null;
      if (+t.amount < 0 && !t.transfer_account_id && !sys && !t.opening) add(perDay, t.date, -t.amount);
      if (sys === "debt" && !t.transfer_account_id && payee[t.payee_id]) add(debt, payee[t.payee_id].name, -t.amount);
    });
    const days = [];
    for (let i = 13; i >= 0; i--) { const x = addDays(d, -i); days.push({ d: x, s: perDay[x] || 0 }); }

    return {
      sp: spaces.filter(s => s.name in perSpace).map(s => ({ n: s.name, s: perSpace[s.name] })),
      env: env.filter(e => e.s > 0).sort((a, b) => b.s - a.s).slice(0, 6),
      over: env.filter(e => e.a > 0 && e.s > e.a).length,
      days: days,
      last: txs.reduce((m, t) => !m || t.date > m ? t.date : m, null),
      debt: Object.keys(debt).filter(n => Math.abs(debt[n]) >= 1).map(n => ({ n: n, o: debt[n] })).sort((a, b) => b.o - a.o),
      log: txs.filter(t => vnDay(t.created_at) === d)
        .sort((a, b) => ms(b.created_at) - ms(a.created_at)).slice(0, 12)
        .map(t => ({ h: vnTime(t.created_at), n: t.payee || (cat[t.category_id] ? cat[t.category_id].name : "Chuyển khoản"), a: +t.amount }))
    };
  };

  /* ---------- Morning digest: table team_daily in Time's database, one row per
     day, written by the 4:00 run with SQL (team/_db/). `content` is

     { headline?: text,
       pending: [{ title, channel, waits_on, urgency: "now"|"soon"|"later",
                   note?, due?: "YYYY-MM-DD", link?, private?: true }],
       night:   [{ who, items: [{ title, link?, private?: true }] }],
       plan:    [{ who, title, start?: "HH:MM", end?: "HH:MM", area?, task_id?,
                   main?: true, private?: true }],
       unread?: [text] }

     who and waits_on: "me" is the page's owner; a role is Thư, Nhật, Ngân, Khang
     or Tân; waits_on may also name anyone else. night lists roles only.
     [[…]] inside any text marks a sensitive part, private:true a whole item. The
     eye button hides both, and amounts of money or kg even when nobody marked
     them. task_id ties a plan line to Time, so it ticks off during the day.
     unread names the channels or apps the run couldn't read. */
  const ROLES = ["Thư", "Nhật", "Ngân", "Khang", "Tân"];
  const LINK = /^https:\/\/(claude\.ai|ltk84\.github\.io|github\.com\/ltk84)\/[^\s]*$/;
  const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s));
  const isTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

  // Keeps what is usable and lists what isn't, so one bad line can't blank the page.
  const checkDaily = c => {
    const errors = [], o = c && typeof c === "object" ? c : {};
    const list = (x, at) => { if (Array.isArray(x)) return x; errors.push(at + ": cần một danh sách"); return []; };
    const pick = (rows, at, need, opt) => list(rows, at).map((x, i) => {
      const y = {}, where = at + "[" + i + "]", bad = k => errors.push(where + "." + k);
      let ok = !!x && typeof x === "object";
      if (!ok) { errors.push(where); return null; }
      Object.keys(need).forEach(k => { if (typeof x[k] === "string" && x[k].trim() && need[k](x[k])) y[k] = x[k].trim(); else { bad(k); ok = false; } });
      Object.keys(opt).forEach(k => { if (x[k] === undefined || x[k] === null || x[k] === "") return; if (opt[k](x[k])) y[k] = x[k]; else bad(k); });
      return ok ? y : null;
    }).filter(x => x);
    const any = () => true, text = x => typeof x === "string", flag = x => typeof x === "boolean";
    const link = x => text(x) && LINK.test(x), role = x => ROLES.indexOf(x) >= 0;
    const data = {
      headline: text(o.headline) ? o.headline.trim() : "",
      pending: pick(o.pending, "pending", { title: any, channel: any, waits_on: any, urgency: x => x === "now" || x === "soon" || x === "later" },
        { note: text, due: isDay, link: link, private: flag }),
      night: list(o.night, "night").map((n, i) => {
        if (!n || !role(n.who)) { errors.push("night[" + i + "].who"); return null; }
        return { who: n.who, items: pick(n.items, "night[" + i + "].items", { title: any }, { link: link, private: flag }) };
      }).filter(x => x),
      plan: pick(o.plan, "plan", { who: x => x === "me" || role(x), title: any },
        { start: isTime, end: isTime, area: text, task_id: text, main: flag, private: flag }),
      unread: o.unread === undefined || o.unread === null ? [] : list(o.unread, "unread").filter(text)
    };
    return { data: data, errors: errors };
  };
  const readDaily = async () => (await all("time", "team_daily?select=day,content,updated_at&order=day.desc&limit=14"))
    .map(x => Object.assign({ day: x.day, at: x.updated_at }, checkDaily(x.content)));

  /* Splits a text into [part, sensitive] pairs. Money and weights count as
     sensitive unmarked; "50K", "3 km" and "400/400" don't. */
  const SECRET = /\[\[([\s\S]+?)\]\]|(?:\$\s?\d[\d.,]*|\d[\d.,]*\s?(?:đồng|đ|₫|vnđ|vnd|VNĐ|VND|USD|tr|triệu|tỷ|nghìn|ngàn|k|kg)(?![0-9A-Za-zÀ-ỹ]))/g;
  const secrets = s => {
    const out = [], t = String(s === null || s === undefined ? "" : s);
    let at = 0;
    t.replace(SECRET, (m, inner, i) => { if (i > at) out.push([t.slice(at, i), false]); out.push([inner || m, true]); at = i + m.length; return m; });
    if (at < t.length) out.push([t.slice(at), false]);
    return out;
  };

  return {
    ROLES: ROLES, readDaily: readDaily, checkDaily: checkDaily, secrets: secrets, addDays: addDays,
    signedIn: signedIn, signIn: signIn, signOut: signOut,
    readTime: readTime, readLedger: readLedger,
    sumTime: sumTime, sumLedger: sumLedger, vnDay: vnDay, vnTime: vnTime
  };
})();
if (typeof module !== "undefined") module.exports = TEAM;
