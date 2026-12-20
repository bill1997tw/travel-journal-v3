(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.VoyageExchangeRates = Object.freeze(api);
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const CACHE_KEY = "voyage_exchange_rate_snapshot_v1";
  const MAX_CACHE_AGE_MS = 7 * 24 * 60 * 60 * 1000;
  const SUPPORTED_CURRENCIES = Object.freeze([
    "TWD", "JPY", "USD", "EUR", "KRW", "THB", "NZD", "HKD", "GBP"
  ]);
  const FALLBACK_RATES = Object.freeze({
    TWD: 1,
    JPY: 4.65,
    USD: 0.031,
    EUR: 0.0285,
    KRW: 42.5,
    THB: 1.12,
    NZD: 0.052,
    HKD: 0.242,
    GBP: 0.0245
  });

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeRates(rates) {
    if (!rates || typeof rates !== "object" || Array.isArray(rates)) {
      throw new TypeError("exchange_rates_invalid");
    }
    const normalized = {};
    for (const currency of SUPPORTED_CURRENCIES) {
      const rate = Number(rates[currency]);
      if (!Number.isFinite(rate) || rate <= 0) {
        throw new TypeError(`exchange_rate_invalid:${currency}`);
      }
      normalized[currency] = rate;
    }
    if (normalized.TWD !== 1) {
      throw new TypeError("exchange_rate_base_invalid");
    }
    return normalized;
  }

  function normalizeTimestamp(value, fallback) {
    const timestamp = new Date(value || fallback);
    if (Number.isNaN(timestamp.getTime())) {
      throw new TypeError("exchange_rate_timestamp_invalid");
    }
    return timestamp.toISOString();
  }

  function normalizeApiResponse(payload, now = new Date()) {
    if (
      !payload
      || payload.result !== "success"
      || String(payload.base_code || "").toUpperCase() !== "TWD"
    ) {
      throw new TypeError("exchange_rate_response_invalid");
    }
    const observedAt = payload.time_last_update_unix
      ? new Date(Number(payload.time_last_update_unix) * 1000)
      : payload.time_last_update_utc;
    return Object.freeze({
      baseCurrency: "TWD",
      rates: Object.freeze(normalizeRates(payload.rates)),
      observedAt: normalizeTimestamp(observedAt, now),
      fetchedAt: normalizeTimestamp(now, now),
      provider: "open.er-api.com",
      status: "live"
    });
  }

  function fallbackSnapshot() {
    return Object.freeze({
      baseCurrency: "TWD",
      rates: FALLBACK_RATES,
      observedAt: null,
      fetchedAt: null,
      provider: "built-in-estimate",
      status: "estimate"
    });
  }

  function saveSnapshot(storage, snapshot) {
    if (!storage || typeof storage.setItem !== "function") return false;
    try {
      storage.setItem(CACHE_KEY, JSON.stringify(snapshot));
      return true;
    } catch (error) {
      return false;
    }
  }

  function loadSnapshot(storage, now = new Date()) {
    if (!storage || typeof storage.getItem !== "function") return fallbackSnapshot();
    try {
      const parsed = JSON.parse(storage.getItem(CACHE_KEY) || "null");
      if (!parsed || parsed.baseCurrency !== "TWD") return fallbackSnapshot();
      const fetchedAt = normalizeTimestamp(parsed.fetchedAt, now);
      const age = now.getTime() - new Date(fetchedAt).getTime();
      if (age < 0 || age > MAX_CACHE_AGE_MS) return fallbackSnapshot();
      return Object.freeze({
        baseCurrency: "TWD",
        rates: Object.freeze(normalizeRates(parsed.rates)),
        observedAt: normalizeTimestamp(parsed.observedAt, fetchedAt),
        fetchedAt,
        provider: String(parsed.provider || "cached"),
        status: "cached"
      });
    } catch (error) {
      return fallbackSnapshot();
    }
  }

  function convertReference(amount, fromCurrency, toCurrency, snapshot) {
    const numericAmount = Number(amount);
    const from = String(fromCurrency || "").toUpperCase();
    const to = String(toCurrency || "").toUpperCase();
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      throw new TypeError("exchange_amount_invalid");
    }
    const rates = normalizeRates(snapshot?.rates);
    if (!SUPPORTED_CURRENCIES.includes(from) || !SUPPORTED_CURRENCIES.includes(to)) {
      throw new TypeError("exchange_currency_unsupported");
    }
    return (numericAmount / rates[from]) * rates[to];
  }

  // Expenses only use a real provider rate observed within 72 hours. The built-in estimate and
  // stale caches never become a stored NT$ amount: the expense is kept as 待換算 instead.
  const EXPENSE_RATE_MAX_AGE_MS = 72 * 60 * 60 * 1000;

  function usableExpenseRate(snapshot, currency, now = new Date()) {
    if (!snapshot || !["live", "cached"].includes(snapshot.status)) return null;
    const observed = Date.parse(snapshot.observedAt || snapshot.fetchedAt || "");
    const age = now.getTime() - observed;
    if (!Number.isFinite(observed) || age < -5 * 60 * 1000 || age > EXPENSE_RATE_MAX_AGE_MS) return null;
    const rate = Number(snapshot.rates?.[currency]);
    return Number.isFinite(rate) && rate > 0 ? rate : null;
  }

  function convertExpense(amount, currency, snapshot, now = new Date()) {
    const value = Number(amount);
    const code = String(currency || "TWD").toUpperCase();
    if (!Number.isFinite(value) || value < 0) throw new TypeError("expense_amount_invalid");
    if (!SUPPORTED_CURRENCIES.includes(code)) throw new TypeError("expense_currency_unsupported");
    if (code === "TWD") return { status: "converted", cost: Math.round(value), audit: null };
    const rate = usableExpenseRate(snapshot, code, now);
    if (!rate) return { status: "pending", cost: 0, audit: null };
    return { status: "converted", cost: Math.round(value / rate), audit: createRateAudit(snapshot, code) };
  }

  function isPendingExpense(item) {
    return Boolean(item && item.conversionPending === true);
  }

  // Short label for a converted expense, e.g. "¥3,000 · open.er-api.com 2026/12/20".
  function describeExpenseRate(item) {
    if (!item || !item.originalCurrency || item.originalCurrency === "TWD") return "";
    const amount = Number(item.originalAmount);
    const original = `${Number.isFinite(amount) ? amount.toLocaleString("zh-TW") : "?"} ${item.originalCurrency}`;
    if (isPendingExpense(item)) return `${original} · 待換算`;
    const audit = item.exchangeRateSnapshot;
    if (!audit) return original;
    const when = audit.observedAt ? new Date(audit.observedAt) : null;
    const date = when && !Number.isNaN(when.getTime()) ? when.toLocaleDateString("zh-TW") : "時間不明";
    return `${original} · 匯率 ${audit.provider || "來源不明"} ${date}`;
  }

  function createRateAudit(snapshot, quoteCurrency) {
    const currency = String(quoteCurrency || "").toUpperCase();
    const rates = normalizeRates(snapshot?.rates);
    if (currency === "TWD" || !SUPPORTED_CURRENCIES.includes(currency)) {
      throw new TypeError("exchange_quote_currency_invalid");
    }
    return Object.freeze({
      baseCurrency: "TWD",
      quoteCurrency: currency,
      quotePerBase: rates[currency],
      observedAt: snapshot.observedAt || null,
      fetchedAt: snapshot.fetchedAt || null,
      provider: String(snapshot.provider || "unknown"),
      status: String(snapshot.status || "unknown")
    });
  }

  return {
    CACHE_KEY,
    SUPPORTED_CURRENCIES,
    normalizeApiResponse,
    fallbackSnapshot,
    saveSnapshot,
    loadSnapshot,
    convertReference,
    createRateAudit,
    EXPENSE_RATE_MAX_AGE_MS,
    usableExpenseRate,
    convertExpense,
    isPendingExpense,
    describeExpenseRate,
    clone
  };
});
