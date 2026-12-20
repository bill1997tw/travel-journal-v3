"use strict";
// 支出多幣別：原幣保存、可靠匯率才換算台幣、查不到標「待換算」不猜、預算以台幣彙總。
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const fx = require("../exchange-rate.js");
const { resolveExpenseEdit } = require("../connector/expenses.js");

const now = new Date("2026-12-21T04:00:00.000Z");
const rates = { TWD: 1, JPY: 4.8, USD: 0.031, EUR: 0.029, KRW: 43, THB: 1.1, NZD: 0.053, HKD: 0.24, GBP: 0.025 };
const live = { baseCurrency: "TWD", rates, observedAt: "2026-12-21T00:00:00.000Z",
  fetchedAt: "2026-12-21T01:00:00.000Z", provider: "open.er-api.com", status: "live" };

test("a reliable rate converts to NT$ and keeps the rate source and time", () => {
  const result = fx.convertExpense(3000, "JPY", live, now);
  assert.equal(result.status, "converted");
  assert.equal(result.cost, 625);
  assert.equal(result.audit.provider, "open.er-api.com");
  assert.equal(result.audit.observedAt, "2026-12-21T00:00:00.000Z");
  assert.equal(fx.convertExpense(1234.4, "TWD", live, now).cost, 1234);
});

test("the built-in estimate, an old cache or a missing rate is 待換算, never a guess", () => {
  assert.equal(fx.convertExpense(3000, "JPY", fx.fallbackSnapshot(), now).status, "pending");
  const stale = { ...live, status: "cached", observedAt: "2026-12-17T00:00:00.000Z" };
  assert.equal(fx.convertExpense(3000, "JPY", stale, now).status, "pending", "older than 72 hours");
  const future = { ...live, observedAt: "2026-12-22T00:00:00.000Z" };
  assert.equal(fx.convertExpense(3000, "JPY", future, now).status, "pending");
  const pending = fx.convertExpense(3000, "JPY", null, now);
  assert.deepEqual(pending, { status: "pending", cost: 0, audit: null });
  const cached = { ...live, status: "cached", observedAt: "2026-12-19T12:00:00.000Z" };
  assert.equal(fx.convertExpense(3000, "JPY", cached, now).status, "converted", "within 72 hours");
  assert.throws(() => fx.convertExpense(5, "XYZ", live, now), /unsupported/);
});

test("rows describe the original amount, rate source and date, or 待換算", () => {
  const converted = { originalCurrency: "JPY", originalAmount: 3000, cost: 625,
    exchangeRateSnapshot: fx.createRateAudit(live, "JPY") };
  assert.match(fx.describeExpenseRate(converted), /^3,000 JPY · 匯率 open\.er-api\.com /);
  const pending = { originalCurrency: "USD", originalAmount: 12.5, cost: 0, conversionPending: true };
  assert.equal(fx.describeExpenseRate(pending), "12.5 USD · 待換算");
  assert.equal(fx.isPendingExpense(pending), true);
  assert.equal(fx.describeExpenseRate({ originalCurrency: "TWD", cost: 100 }), "");
});

test("the website saves pending expenses, excludes them from NT$ totals and converts only on request", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(app, /conversionPending && \{ conversionPending: true \}/);
  assert.match(app, /isPendingExpense\(item\) \? 0 : \(parseInt\(item\.cost\) \|\| 0\)/);
  assert.match(app, /if \(window\.VoyageExchangeRates\?\.isPendingExpense\(item\)\) return;/);
  assert.match(app, /未計入上方台幣總額與分帳/);
  assert.match(app, /window\.convertPendingExpenses = function/);
  // Editing other fields keeps the historical conversion instead of re-pricing it.
  assert.match(app, /unchangedForeign/);
  assert.doesNotMatch(app, /這筆外幣支出尚未儲存/);
});

test("the AI API cannot edit a pending expense, so it never reports a fake NT$0", () => {
  const trip = { date: "2026-12-01", duration: 3, ledger: [
    { id: "exp-1", name: "機票", cost: 0, category: "交通", day: 1, originalCurrency: "JPY",
      originalAmount: 30000, conversionPending: true }
  ] };
  assert.throws(() => resolveExpenseEdit({ action: "update", expenseId: "exp-1", fields: { notes: "x" } }, { trip }));
  assert.throws(() => resolveExpenseEdit({ action: "delete", expenseId: "exp-1" }, { trip }));
  trip.ledger[0] = { id: "exp-1", name: "午餐", cost: 300, category: "餐飲", day: 1, originalCurrency: "TWD" };
  assert.equal(resolveExpenseEdit({ action: "update", expenseId: "exp-1", fields: { notes: "x" } }, { trip }).changes.notes, "x");
});
