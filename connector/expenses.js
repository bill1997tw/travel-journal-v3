"use strict";

const { randomUUID } = require("node:crypto");
const { Invalid } = require("./itinerary");
const scope = "expenses:write";
const { expenseCategories } = require("./v2-contract");
const dayMs = 86400000;

function calendarDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Invalid();
  const time = Date.parse(value + "T00:00:00Z");
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) throw new Invalid();
  return time;
}

function resolveExpense(body, state) {
  if (!Number.isSafeInteger(body.amount) || body.amount < 1 || body.amount > 100000000 ||
      !expenseCategories.includes(body.category) || ("notes" in body &&
      (typeof body.notes !== "string" || body.notes.length > 500 || body.notes.includes("\0")))) throw new Invalid();
  const trip = state?.trip;
  const day = 1 + (calendarDay(body.date) - calendarDay(trip?.date)) / dayMs;
  const duration = Number(trip?.duration);
  if (!Number.isSafeInteger(duration) || !Number.isSafeInteger(day) || day < 1 || day > duration) throw new Invalid();
  return { id: "exp-" + randomUUID(), amount: body.amount, category: body.category, date: body.date,
    day, notes: body.notes?.trim() || "" };
}

function applyExpense(state, expense) {
  const next = structuredClone(state);
  const trip = next.trip;
  if (trip.ledger === undefined) trip.ledger = [];
  if (!Array.isArray(trip.ledger) || trip.ledger.some(item => item?.id === expense.id)) throw new Invalid();
  trip.ledger.push({
    id: expense.id, name: expense.category, day: expense.day, date: expense.date,
    category: expense.category, cost: expense.amount, notes: expense.notes, splitCount: 1,
    originalCurrency: "TWD", originalAmount: expense.amount, payer: "", exchangeRateSnapshot: null
  });
  return next;
}

module.exports = { scope, resolveExpense, applyExpense };
