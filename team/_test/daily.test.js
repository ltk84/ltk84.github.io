// node --test team/_test/daily.test.js      (no dependencies; Pages skips _test)
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const TEAM = require("../data.js"), MAU = require("../mau.js");
const cover = s => TEAM.money(s).map(x => x[1] ? "•" : x[0]).join("");

test("the sample digest is clean", () => {
  const r = TEAM.checkDaily(MAU.digest("2026-03-10"));
  assert.deepStrictEqual(r.errors, []);
  assert.strictEqual(r.data.pending.length, 23);
});

test("a bad line is dropped and named, the rest stays", () => {
  const r = TEAM.checkDaily({ pending: [{ title: "a", channel: "c", waits_on: "me", urgency: "soon", due: "10/3", with: "Bob", channel_link: "https://evil.example/", link: "javascript:alert(1)" }, { title: "b" }, null],
    night: [{ who: "Bob", items: [] }, { who: "Tân", items: [{ title: " " }, { title: "x" }] }], plan: [{ who: "me", title: "y", start: "9:00" }] });
  assert.deepStrictEqual(r.data.pending, [{ title: "a", channel: "c", waits_on: "me", urgency: "soon" }]);
  assert.deepStrictEqual(r.data.night, [{ who: "Tân", items: [{ title: "x" }] }]);
  assert.deepStrictEqual(r.data.plan, [{ who: "me", title: "y" }]);
  ["pending[0].due", "pending[0].with", "pending[0].channel_link", "pending[0].link", "pending[1].channel", "pending[2]", "night[0].who", "night[1].items[0].title", "plan[0].start"].forEach(e => assert(r.errors.indexOf(e) >= 0, e));
  [null, "x", [], {}].forEach(c => assert.strictEqual(TEAM.checkDaily(c).data.pending.length, 0));
});

test("only known sites can be linked", () => {
  const ok = link => !!TEAM.checkDaily({ pending: [], plan: [], night: [{ who: "Tân", items: [{ title: "x", link }] }] }).data.night[0].items[0].link;
  ["https://claude.ai/messages", "https://ltk84.github.io/team/", "https://github.com/ltk84/x/pull/1"].forEach(l => assert(ok(l), l));
  ["http://claude.ai/x", "https://claude.ai.evil.com/", "https://claude.ai@evil.com/", "https://github.com/other/x"].forEach(l => assert(!ok(l), l));
});

test("money is covered, nothing else is, and old marks read as plain text", () => {
  assert.strictEqual(cover("Trả [[Bình]] 1.250.000đ, còn 45k và 1,2 triệu, [[90.000đ]], $20"), "Trả Bình •, còn • và •, •, •");
  ["UTMB 50K", "chạy 5 km", "cân 61,5 kg", "400/400 câu", "2 đội", "7 trang", "3 khoản", "10:30"].forEach(s => assert.strictEqual(cover(s), s));
  assert.deepStrictEqual(TEAM.money(null), []);
});

test("a question is kept as one, any other kind is dropped", () => {
  const p = kind => TEAM.checkDaily({ night: [], plan: [], pending: [{ title: "a", channel: "c", waits_on: "me", urgency: "now", kind, private: true }] }).data.pending[0];
  assert.strictEqual(p("question").kind, "question");
  assert.deepStrictEqual(p("x"), { title: "a", channel: "c", waits_on: "me", urgency: "now" });
});

test("nothing newer than ES2017 or iOS 13's CSS", () => {
  const js = ["data.js", "mau.js", "index.html"].map(f => fs.readFileSync(path.join(__dirname, "..", f), "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  [/\?\.[a-z(\[]/i, /\?\?/, /\(\?<[=!]/, /\.at\(/, /replaceAll|\.flat\(|flatMap|matchAll|fromEntries/, /catch\s*\{/, /light-dark\(/, /\binset:/].forEach(x => assert(!x.test(js), String(x)));
  const css = /<style>([\s\S]*?)<\/style>/.exec(fs.readFileSync(path.join(__dirname, "../index.html"), "utf8"))[1];
  (css.match(/[^{}]+\{[^{}]*\}/g) || []).forEach(r => assert(!(/display:flex/.test(r) && /[;{]gap:/.test(r)), r));
});
