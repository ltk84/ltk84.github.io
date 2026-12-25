// node --test team/_test/data.test.js      (no dependencies; Pages skips _test)
const test = require("node:test"), assert = require("node:assert");
const TEAM = require("../data.js");

const cats = [
  { id: "food", name: "Food", group_id: "g", is_income: false, is_system: false, system_key: null },
  { id: "debt", name: "Debt", group_id: "g", is_income: false, is_system: true, system_key: "debt" }];
const tx = (date, amount, category_id, x) => Object.assign({ date, amount, category_id, payee_id: null, payee: null,
  transfer_account_id: null, opening: false, created_at: "2026-01-01T00:00:00+00:00" }, x);
const sum = (txs, budgets) => TEAM.sumLedger(txs, cats, [{ id: "g", space_id: "s" }], [{ id: "s", name: "Personal" }],
  budgets, [{ id: "p", name: "Ann" }], "2026-03-10");

test("envelopes carry what is left over a year end, never overspending", () => {
  const b = [["2025-12", 100], ["2026-01", 100], ["2026-02", 100], ["2026-03", 100]].map(x => ({ category_id: "food", month: x[0], budgeted: x[1] }));
  const r = sum([tx("2025-12-05", -40, "food"), tx("2026-01-05", -500, "food"), tx("2026-02-05", -30, "food"), tx("2026-03-05", -180, "food")], b);
  assert.deepStrictEqual(r.env, [{ n: "Food", sp: "Personal", s: 180, a: 170 }]); // Dec +60, Jan 0, Feb +70, Mar 100
  assert.strictEqual(r.over, 1);
});

test("debt nets per person; transfers, openings and system rows stay out of daily spend", () => {
  const r = sum([tx("2026-03-10", -300, "debt", { payee_id: "p" }), tx("2026-03-10", 100, "debt", { payee_id: "p" }),
    tx("2026-03-10", -50, "food"), tx("2026-03-10", -70, null, { transfer_account_id: "a" }), tx("2026-03-10", -90, null, { opening: true })], []);
  assert.deepStrictEqual(r.debt, [{ n: "Ann", o: 200 }]);
  assert.strictEqual(r.days[13].s, 50);
});

test("days and times are Vietnam's", () => {
  assert.strictEqual(TEAM.vnDay("2026-03-09T17:00:00.123456+00:00"), "2026-03-10");
  assert.strictEqual(TEAM.vnTime("2026-03-09T16:59:00+00:00"), "23:59");
});
