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

function findEditableExpense(trip, expenseId) {
  if (!Array.isArray(trip?.ledger)) throw new Invalid();
  const matches = trip.ledger.filter(item => item?.id === expenseId);
  // A 待換算 (pending conversion) expense has no NT$ amount yet; the website owner converts it first.
  if (matches.length !== 1 || matches[0].payer || matches[0].conversionPending === true ||
      (Array.isArray(trip.advances) && trip.advances.some(row => row?.expenseId === expenseId))) throw new Invalid();
  return matches[0];
}

function resolveExpenseEdit(body, state) {
  const {action, expenseId, fields} = body;
  if (!["update","delete"].includes(action) || typeof expenseId !== "string" ||
      !/^[A-Za-z0-9_-]{1,96}$/.test(expenseId)) throw new Invalid();
  const trip = state?.trip;
  const item = findEditableExpense(trip, expenseId);
  const before = {name:item.name, amount:item.cost, category:item.category, date:item.date,
    day:item.day, notes:item.notes};
  if (action === "delete") {
    if ("fields" in body) throw new Invalid();
    return {action,id:expenseId,before};
  }
  if (!fields || typeof fields !== "object" || Array.isArray(fields) ||
      !Object.keys(fields).length || !Object.keys(fields).every(key => ["amount","category","date","notes"].includes(key))) throw new Invalid();
  const changes = {};
  if ("amount" in fields) {
    if (!Number.isSafeInteger(fields.amount) || fields.amount < 1 || fields.amount > 100000000 ||
        (item.originalCurrency && item.originalCurrency !== "TWD") || item.exchangeRateSnapshot) throw new Invalid();
    changes.cost = fields.amount;
    changes.originalAmount = fields.amount;
  }
  if ("category" in fields) {
    if (!expenseCategories.includes(fields.category)) throw new Invalid();
    changes.category = fields.category;
  }
  if ("date" in fields) {
    const day = 1 + (calendarDay(fields.date) - calendarDay(trip.date)) / dayMs;
    if (!Number.isSafeInteger(day) || day < 1 || day > Number(trip.duration)) throw new Invalid();
    changes.date = fields.date;
    changes.day = day;
  }
  if ("notes" in fields) {
    if (typeof fields.notes !== "string" || fields.notes.length > 500 || fields.notes.includes("\0")) throw new Invalid();
    changes.notes = fields.notes.trim();
  }
  return {action,id:expenseId,before,changes};
}

function applyExpense(state, expense) {
  const next = structuredClone(state);
  const trip = next.trip;
  if (expense.action === "update" || expense.action === "delete") {
    const item = findEditableExpense(trip, expense.id);
    if (expense.action === "delete") trip.ledger.splice(trip.ledger.indexOf(item),1);
    else Object.assign(item, expense.changes);
    return next;
  }
  if (trip.ledger === undefined) trip.ledger = [];
  if (!Array.isArray(trip.ledger) || trip.ledger.some(item => item?.id === expense.id)) throw new Invalid();
  trip.ledger.push({
    id: expense.id, name: expense.category, day: expense.day, date: expense.date,
    category: expense.category, cost: expense.amount, notes: expense.notes, splitCount: 1,
    originalCurrency: "TWD", originalAmount: expense.amount, payer: "", exchangeRateSnapshot: null
  });
  return next;
}

module.exports = { scope, resolveExpense, resolveExpenseEdit, applyExpense };
