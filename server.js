/**
 * PaisaRoast server
 * Voice-first Indian expense tracker and spend-roast agent powered by Sarvam AI.
 *
 * Sarvam products used:
 *  - Saaras / Saarika speech-to-text  (POST /speech-to-text)
 *  - Sarvam chat LLM                  (POST /v1/chat/completions)
 *  - Bulbul text-to-speech            (POST /text-to-speech)
 *  - Mayura translate                 (POST /translate)
 *
 * The API key is read from process.env.SARVAM_API_KEY at runtime and never logged.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const { AsyncLocalStorage } = require('async_hooks');
const express = require('express');
const multer = require('multer');

// Optional .env loader (no dependency). Real environment variables take priority.
(function loadDotEnv() {
  const p = path.join(__dirname, '.env');
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
})();

const PORT = Number(process.env.PORT) || 4100;
const SARVAM_BASE = 'https://api.sarvam.ai';

const MODELS = {
  llm: process.env.SARVAM_LLM_MODEL || 'sarvam-105b',
  stt: process.env.SARVAM_STT_MODEL || 'saaras:v4',
  tts: process.env.SARVAM_TTS_MODEL || 'bulbul:v3',
  translate: process.env.SARVAM_TRANSLATE_MODEL || 'mayura:v1',
};

const LANGUAGES = {
  'en-IN': 'English',
  'hi-IN': 'हिन्दी',
  'mr-IN': 'मराठी',
  'ta-IN': 'தமிழ்',
  'te-IN': 'తెలుగు',
  'kn-IN': 'ಕನ್ನಡ',
  'bn-IN': 'বাংলা',
  'gu-IN': 'ગુજરાતી',
  'ml-IN': 'മലയാളം',
  'pa-IN': 'ਪੰਜਾਬੀ',
  'od-IN': 'ଓଡ଼ିଆ',
};

const PERSONAS = {
  parent: { id: 'parent', name: 'Strict Indian Parent', speaker: 'aditya', pace: 1.0 },
  friend: { id: 'friend', name: 'Sarcastic Best Friend', speaker: 'rohan', pace: 1.05 },
  coach: { id: 'coach', name: 'Calm Financial Coach', speaker: 'priya', pace: 0.95 },
};

// ---------------------------------------------------------------------------
// Sarvam status tracking (lets the UI show whether live APIs or fallback ran)
// ---------------------------------------------------------------------------
const sarvamStatus = {
  lastError: null,
  calls: { llm: { ok: 0, fail: 0 }, stt: { ok: 0, fail: 0 }, tts: { ok: 0, fail: 0 }, translate: { ok: 0, fail: 0 } },
};

function apiKey() {
  return (process.env.SARVAM_API_KEY || '').trim();
}

class SarvamError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function noteFailure(kind, err) {
  sarvamStatus.calls[kind].fail++;
  sarvamStatus.lastError = { code: err.code || String(err.status || 'error'), message: err.message, at: new Date().toISOString() };
}

// ---------------------------------------------------------------------------
// Sarvam credit protection: in-memory rate limits on every outbound Sarvam call.
//  - per IP: RATE_LIMIT_PER_IP_HOURLY calls in a rolling hour (default 15)
//  - global: RATE_LIMIT_GLOBAL_DAILY calls per IST day across all visitors (default 150)
// Set a limit to 0 to block Sarvam calls entirely (offline engine only).
// ---------------------------------------------------------------------------
const requestContext = new AsyncLocalStorage();

function envLimit(name, fallback) {
  const v = Number(process.env[name]);
  return process.env[name] !== undefined && String(process.env[name]).trim() !== '' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
}
const RATE_LIMITS = {
  perIpHourly: envLimit('RATE_LIMIT_PER_IP_HOURLY', 15),
  globalDaily: envLimit('RATE_LIMIT_GLOBAL_DAILY', 150),
};
const HOUR_MS = 60 * 60 * 1000;
const ipHits = new Map(); // ip -> timestamps (ms) of Sarvam calls in the last hour
let dailyUsage = { day: '', used: 0, blocked: 0 };
const rateLimitStats = { blockedIp: 0, blockedGlobal: 0 };

function rollDaily() {
  const day = ymd();
  if (dailyUsage.day !== day) dailyUsage = { day, used: 0, blocked: 0 };
}
function recentHits(ip, now) {
  const hits = (ipHits.get(ip) || []).filter((t) => now - t < HOUR_MS);
  if (hits.length) ipHits.set(ip, hits); else ipHits.delete(ip);
  return hits;
}
function clientIp(req) {
  return String(req.ip || (req.socket && req.socket.remoteAddress) || 'unknown');
}

class RateLimitError extends SarvamError {
  constructor(scope, retryAfterSec) {
    super(scope === 'global'
      ? 'The daily Sarvam AI limit for this demo has been reached. It resets at midnight IST.'
      : 'Too many AI requests from your connection in the last hour. Please try again later.', 429, 'rate_limited');
    this.scope = scope;
    this.retryAfterSec = retryAfterSec;
  }
}

/** Reserve one Sarvam call for the current request, or throw RateLimitError. */
function takeSarvamSlot() {
  const ctx = requestContext.getStore();
  const ip = (ctx && ctx.ip) || 'unknown';
  const now = Date.now();
  rollDaily();
  if (dailyUsage.used >= RATE_LIMITS.globalDaily) {
    dailyUsage.blocked++; rateLimitStats.blockedGlobal++;
    if (ctx) ctx.rateLimited = 'global';
    // seconds until next IST midnight
    const p = istParts();
    const secsToday = Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second);
    throw new RateLimitError('global', Math.max(1, 86400 - secsToday));
  }
  const hits = recentHits(ip, now);
  if (hits.length >= RATE_LIMITS.perIpHourly) {
    rateLimitStats.blockedIp++;
    if (ctx) ctx.rateLimited = 'ip';
    throw new RateLimitError('ip', Math.max(1, Math.ceil((hits[0] + HOUR_MS - now) / 1000)));
  }
  hits.push(now);
  ipHits.set(ip, hits);
  dailyUsage.used++;
}

function rateLimitStatus(ip) {
  rollDaily();
  const hits = ip ? recentHits(ip, Date.now()) : [];
  return {
    perIpHourly: RATE_LIMITS.perIpHourly,
    globalDaily: RATE_LIMITS.globalDaily,
    globalUsedToday: dailyUsage.used,
    globalRemainingToday: Math.max(0, RATE_LIMITS.globalDaily - dailyUsage.used),
    day: dailyUsage.day,
    yourIpUsedLastHour: hits.length,
    yourIpRemaining: Math.max(0, RATE_LIMITS.perIpHourly - hits.length),
    blocked: { ip: rateLimitStats.blockedIp, global: rateLimitStats.blockedGlobal },
    resetsDailyAt: 'midnight Asia/Kolkata',
  };
}

// Periodically drop idle IPs so the map cannot grow without bound.
setInterval(() => { const now = Date.now(); for (const ip of [...ipHits.keys()]) recentHits(ip, now); }, 10 * 60 * 1000).unref();

async function sarvamFetch(kind, url, options, timeoutMs = 45000) {
  const key = apiKey();
  if (!key) throw new SarvamError('SARVAM_API_KEY is not configured on the server.', 503, 'no_key');
  takeSarvamSlot();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, { ...options, headers: { ...(options.headers || {}), 'api-subscription-key': key }, signal: ctrl.signal });
  } catch (e) {
    clearTimeout(t);
    const err = new SarvamError(e.name === 'AbortError' ? 'Sarvam API timed out.' : 'Could not reach Sarvam API.', 502, 'network_error');
    noteFailure(kind, err);
    throw err;
  }
  clearTimeout(t);
  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch (_) { body = null; }
  if (!res.ok) {
    const e = (body && body.error) || {};
    const msg = typeof e === 'string' ? e : e.message || (body && body.detail ? JSON.stringify(body.detail).slice(0, 200) : '') || text.slice(0, 200) || res.statusText;
    const err = new SarvamError(msg, res.status, (e && e.code) || 'http_' + res.status);
    noteFailure(kind, err);
    throw err;
  }
  sarvamStatus.calls[kind].ok++;
  return body;
}

// ---------------------------------------------------------------------------
// User data lives in each visitor's browser (localStorage), not on the server.
// The server is stateless: AI routes receive the caller's budget context in the
// request body ("context") and never read or write a shared store.
// ---------------------------------------------------------------------------
const DEFAULT_SETTINGS = { monthlyBudget: 15000, persona: 'parent', language: 'en-IN', name: '', savingsGoal: 0 };

function emptyStore() {
  return { settings: { ...DEFAULT_SETTINGS }, expenses: [], skips: [], demo: false };
}

function cleanDate(v) {
  const s = String(v || '');
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 19) : istStamp();
}

/** Build a per-request store from the context the browser sends. Missing or bad fields fall back to defaults. */
function storeFromContext(body) {
  const b = body && typeof body === 'object' ? body : {};
  const c = b.context && typeof b.context === 'object' ? b.context : {};
  const st = c.settings && typeof c.settings === 'object' ? c.settings : {};
  const store = emptyStore();
  const budget = Number(st.monthlyBudget);
  if (budget > 0 && budget <= 1e9) store.settings.monthlyBudget = r2(budget);
  if (PERSONAS[st.persona]) store.settings.persona = st.persona;
  if (LANGUAGES[st.language]) store.settings.language = st.language;
  if (typeof st.name === 'string') store.settings.name = st.name.slice(0, 40);
  const goal = Number(st.savingsGoal);
  if (goal > 0 && goal <= 1e9) store.settings.savingsGoal = r2(goal);
  if (Array.isArray(c.expenses)) {
    store.expenses = c.expenses.slice(-3000)
      .filter((e) => e && typeof e === 'object' && Number(e.amount) > 0)
      .map((e) => ({
        date: cleanDate(e.date),
        amount: r2(Number(e.amount)),
        category: String(e.category || 'Other').slice(0, 30),
        verdict: VALID_VERDICTS.has(e.verdict) ? e.verdict : 'WANT',
      }));
  }
  if (Array.isArray(c.skips)) {
    store.skips = c.skips.slice(-1000)
      .filter((k) => k && typeof k === 'object' && Number(k.amount) > 0)
      .map((k) => ({ date: cleanDate(k.date), amount: r2(Number(k.amount)) }));
  }
  store.demo = !!c.demo;
  return store;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------------------------------------------------------------------------
// Date helpers: always Indian Standard Time (Asia/Kolkata), stored as
// YYYY-MM-DDTHH:mm:ss without zone, whatever timezone the server runs in.
// ---------------------------------------------------------------------------
const APP_TZ = 'Asia/Kolkata';
const IST_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
function pad(n) { return String(n).padStart(2, '0'); }

function istParts(d = new Date()) {
  const out = {};
  for (const p of IST_PARTS.formatToParts(d)) out[p.type] = p.value;
  if (out.hour === '24') out.hour = '00';
  return out;
}
function ymd(d = new Date()) { const p = istParts(d); return p.year + '-' + p.month + '-' + p.day; }
function localStamp(d = new Date()) { const p = istParts(d); return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute + ':' + p.second; }
const istStamp = localStamp;

/** Shift a YYYY-MM-DD key by whole days (calendar arithmetic, timezone independent). */
function shiftDay(key, delta) {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + delta));
  return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate());
}
function weekdayShort(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });
}

function monthInfo(now = new Date()) {
  const today = ymd(now);
  const [y, m, day] = today.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { daysInMonth, day, daysLeft: daysInMonth - day + 1, monthKey: today.slice(0, 7), today };
}

/** Accept "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm[:ss]" as IST wall time; other parseable values are converted to IST. */
function parseClientDate(v) {
  const s = String(v || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s + 'T12:00:00';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) return s.length === 16 ? s + ':00' : s;
  const d = new Date(s);
  return isNaN(d) ? localStamp() : localStamp(d);
}

function inr(n) {
  return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
}
function sum(list) { return list.reduce((a, e) => a + (Number(e.amount) || 0), 0); }
function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }

// ---------------------------------------------------------------------------
// Budget math
// ---------------------------------------------------------------------------
function computeSummary(store) {
  const mi = monthInfo();
  const budget = Number(store.settings.monthlyBudget) || 0;
  const monthExp = store.expenses.filter((e) => String(e.date).slice(0, 7) === mi.monthKey);
  const todayExp = monthExp.filter((e) => String(e.date).slice(0, 10) === mi.today);
  const monthSkips = store.skips.filter((s) => String(s.date).slice(0, 7) === mi.monthKey);

  const spentMonth = sum(monthExp);
  const spentToday = sum(todayExp);
  const savedMonth = monthSkips.reduce((a, s) => a + (Number(s.amount) || 0), 0);
  const savedTotal = store.skips.reduce((a, s) => a + (Number(s.amount) || 0), 0);
  const remainingMonth = budget - spentMonth;

  // Daily safe-to-spend: what was left of the budget before today, spread over the days left.
  const remainingBeforeToday = budget - (spentMonth - spentToday);
  const dailyLimit = mi.daysLeft > 0 ? Math.max(0, remainingBeforeToday / mi.daysLeft) : 0;
  const safeToday = dailyLimit - spentToday;

  const byVerdict = { NEED: 0, WANT: 0, OFFER_TRAP: 0 };
  const byCategory = {};
  for (const e of monthExp) {
    const v = byVerdict[e.verdict] !== undefined ? e.verdict : 'WANT';
    byVerdict[v] += Number(e.amount) || 0;
    byCategory[e.category || 'Other'] = (byCategory[e.category || 'Other'] || 0) + (Number(e.amount) || 0);
  }

  const trend = [];
  for (let i = 6; i >= 0; i--) {
    const key = shiftDay(mi.today, -i);
    trend.push({ date: key, label: weekdayShort(key), total: r2(sum(store.expenses.filter((e) => String(e.date).slice(0, 10) === key))) });
  }

  return {
    monthKey: mi.monthKey,
    today: mi.today,
    daysInMonth: mi.daysInMonth,
    daysLeft: mi.daysLeft,
    monthlyBudget: budget,
    spentMonth: r2(spentMonth),
    spentToday: r2(spentToday),
    remainingMonth: r2(remainingMonth),
    dailyLimit: r2(dailyLimit),
    safeToday: r2(safeToday),
    savedMonth: r2(savedMonth),
    savedTotal: r2(savedTotal),
    skipsCount: monthSkips.length,
    expenseCount: monthExp.length,
    byVerdict: { NEED: r2(byVerdict.NEED), WANT: r2(byVerdict.WANT), OFFER_TRAP: r2(byVerdict.OFFER_TRAP) },
    byCategory: Object.fromEntries(Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, r2(v)])),
    trend,
  };
}

// ---------------------------------------------------------------------------
// Local parsing (SMS, hints for the LLM, and offline fallback)
// ---------------------------------------------------------------------------
const CATEGORY_RULES = [
  ['Food Delivery', /swiggy|zomato|eatsure|box8|faasos|behrouz/i],
  ['Groceries', /blinkit|zepto|instamart|bigbasket|dmart|d-mart|reliance fresh|grofers|jiomart|kirana|grocery|groceries|vegetables|sabzi|milk|dairy/i],
  ['Transport', /uber|ola\b|rapido|irctc|metro|petrol|fuel|indian oil|hpcl|bpcl|fastag|redbus|namma yatri|\bauto\b|\bcab\b|\bbus\b/i],
  ['Shopping', /amazon|flipkart|myntra|ajio|meesho|nykaa|tatacliq|tata cliq|shopsy|snapdeal|croma|reliance digital|\bmall\b|zara|h&m|decathlon|boat\b|headphones|sneakers|shoes/i],
  ['Entertainment', /netflix|hotstar|prime video|spotify|bookmyshow|pvr|inox|youtube premium|sonyliv|jiocinema|zee5|movie|gaming/i],
  ['Bills & Recharge', /airtel|jio\b|vodafone|\bvi\b|bsnl|electricity|recharge|broadband|wifi|\bbill\b|\bgas\b|water bill|postpaid|prepaid|dth/i],
  ['Health', /pharmacy|pharmeasy|1mg|apollo|medplus|netmeds|hospital|clinic|doctor|\bgym\b|cult\.?fit|medicine/i],
  ['Travel', /makemytrip|goibibo|cleartrip|ixigo|easemytrip|indigo|air india|vistara|\boyo\b|hotel|flight/i],
  ['Education', /udemy|coursera|unacademy|byjus|\bbooks?\b|course|tuition|exam/i],
  ['Rent & EMI', /\brent\b|\bemi\b|\bloan\b/i],
  ['Dining Out', /restaurant|cafe|coffee|starbucks|ccd|domino|mcdonald|kfc|pizza hut|burger king|chai|dhaba|biryani|ice cream/i],
];

const OFFER_WORDS = /\b(sale|offer|offers|coupon|coupons|discount|discounted|% ?off|\d+ ?%|bogo|buy ?1 ?get ?1|deal|cashback|limited|flash sale|free delivery|combo)\b|ऑफर|ऑफ़र|सेल|छूट|डिस्काउंट|ऑफरमुळे|सूट/i;
const IMPULSE_WORDS = /\b(late night|midnight|bored|craving|just because|impulse|random|fomo|trending|new launch|latest|upgrade)\b/i;
const NEED_CATEGORIES = new Set(['Groceries', 'Bills & Recharge', 'Health', 'Rent & EMI', 'Education', 'Transport']);

function guessCategory(text) {
  for (const [cat, re] of CATEGORY_RULES) if (re.test(text)) return cat;
  return 'Other';
}

const NUM_WORDS = { sau: 100, hazaar: 1000, hazar: 1000, thousand: 1000, hundred: 100, k: 1000, lakh: 100000, 'सौ': 100, 'हज़ार': 1000, 'हजार': 1000, 'शंभर': 100 };

/** Extract an amount in rupees from free text (English, Hinglish, Hindi, Marathi). */
function extractAmount(text) {
  const t = String(text || '').replace(/(\d),(?=\d{2,3}\b)/g, '$1');
  let m = t.match(/(\d+(?:\.\d+)?)\s*(k|hazaar|hazar|thousand|hundred|sau|lakh|हज़ार|हजार|सौ|शंभर)\b/i);
  if (m) return r2(parseFloat(m[1]) * (NUM_WORDS[m[2].toLowerCase()] || NUM_WORDS[m[2]] || 1));
  m = t.match(/(?:₹|rs\.?|inr|rupees?|रुपये|रुपए|रु\.?)\s*(\d+(?:\.\d{1,2})?)/i) || t.match(/(\d+(?:\.\d{1,2})?)\s*(?:₹|rs\b\.?|inr|rupees?|रुपये|रुपए|रु\.?|\/-)/i);
  if (m) return r2(parseFloat(m[1]));
  const nums = [...t.matchAll(/\d+(?:\.\d{1,2})?/g)].filter((x) => {
    const after = t.slice(x.index + x[0].length, x.index + x[0].length + 2);
    const before = t.slice(Math.max(0, x.index - 1), x.index);
    return !/^\s*%/.test(after) && !/[:\/-]/.test(before) && !/^[:\/-]/.test(after);
  });
  if (nums.length) return r2(parseFloat(nums[0][0]));
  return null;
}

function cleanMerchant(s) {
  return String(s || '')
    .replace(/[._]+/g, ' ')
    .replace(/\b(pvt|ltd|limited|india|payments?|technologies|private)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 4)
    .map((w) => (w.length > 2 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

/** Parse an Indian bank / UPI debit SMS. */
function parseSms(raw) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const isCredit = /\b(credited|received|deposited)\b/i.test(text) && !/\b(debited|spent|paid|sent|withdrawn|deducted)\b/i.test(text);
  if (isCredit) return { credit: true };
  const amount = extractAmount(text);
  if (!amount) return null;
  const debit = /\b(debited|spent|paid|sent|withdrawn|deducted|purchase|txn|transaction|dr)\b/i.test(text);

  let merchant = '';
  const patterns = [
    /(?:VPA|UPI ID)\s+([A-Za-z0-9._-]+)@[A-Za-z0-9]+/i,
    /\bto\s+(?:VPA\s+)?([A-Za-z0-9][A-Za-z0-9 .&'_-]{1,40}?)(?:@[A-Za-z0-9]+)?\s*(?:\.|,|;|\(|on\b|ref\b|upi\b|via\b|avl\b|available|$)/i,
    /\bat\s+([A-Za-z0-9][A-Za-z0-9 .&'_-]{1,40}?)\s*(?:\.|,|;|\(|on\b|ref\b|avl\b|available|$)/i,
    /\b(?:Info|trf to|transfer to)[:\s-]+(?:UPI[/-])?(?:[0-9]+[/-])?([A-Za-z][A-Za-z0-9 .&'_-]{1,40}?)(?:\.|,|;|\(|$)/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1] && !/^(a\/c|ac|account|your|xx|\d)/i.test(m[1].trim())) { merchant = cleanMerchant(m[1].split('@')[0]); break; }
  }
  const category = guessCategory((merchant || '') + ' ' + text);
  if (!merchant) {
    const rule = CATEGORY_RULES.find((c) => c[0] === category);
    merchant = rule ? cleanMerchant((text.match(rule[1]) || [''])[0]) : '';
  }
  const acct = (text.match(/(?:a\/c|ac|account|card)\s*(?:no\.?\s*)?[xX*]*\s*(\d{3,4})/i) || [])[1] || '';
  return { amount, merchant: merchant || 'Unknown', category, debit, account: acct };
}

function guessMerchantFromText(text) {
  const t = String(text || '');
  for (const [, re] of CATEGORY_RULES) {
    const m = t.match(re);
    if (m && /[a-z]/i.test(m[0])) return cleanMerchant(m[0]);
  }
  const m = t.match(/\b(?:on|at|from|to|pe|par)\s+([A-Za-z][\w&'-]*)/i);
  if (m && !/^(sale|offer|the|a|food|lunch|dinner)$/i.test(m[1])) return cleanMerchant(m[1]);
  return '';
}

function escapeRe(s) { return String(s).replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&'); }

function itemFromText(text, merchant) {
  let t = String(text || '').replace(/\b(spent|paid|bought|kharcha|खर्च|rs\.?|inr|rupees?)\b/gi, ' ');
  t = t.replace(/\d[\d,]*(?:\.\d+)?\s*(?:%|k\b|hazaar|rupees?|rs)?/gi, ' ');
  if (merchant) t = t.replace(new RegExp(escapeRe(merchant), 'ig'), ' ');
  t = t.replace(/\b(debited|credited|spent|sent|from|your|acct|account|card|upi|vpa|ref|refno|avl|bal|available|info|txn|bank|hdfc|icici|sbi|axis|kotak|xx+|x\d+)\b/gi, ' ');
  t = t.replace(/\b(on|at|for|pe|par|ka|ki|ke|with|because|of|a|the|using|se|liye|liya|mein|off|coupon|sale|offer|discount)\b/gi, ' ').replace(/[^\w\u0900-\u097F ]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.split(' ').slice(0, 4).join(' ') : (merchant && merchant !== 'this' ? merchant : 'this purchase');
}

// ---------------------------------------------------------------------------
// Offline roast engine (fallback when Sarvam is unavailable)
// ---------------------------------------------------------------------------
const FALLBACK_ROASTS = {
  parent: {
    OFFER_TRAP: [
      'Beta, {merchant} gave you {discount} and took {amount}? "Discount" is not a salary.',
      'Sale ka laalach! {amount} on {item} because it was "cheap"? Cheap things you don\'t need are expensive.',
      'In my time we bought what we needed, not what had a coupon. {amount} gone on {item}.',
    ],
    WANT: [
      '{amount} on {item}? Do you think money grows on the mango tree outside?',
      'Again {item}? Beta, your bank balance is not a video game with unlimited lives.',
      '{amount} for {item}? Padhai pe itna dhyaan dete toh aaj kuch aur hota.',
    ],
    NEED: [
      'Theek hai, {item} was needed. But keep the bill, and no extra "small treats" with it.',
      '{amount} on {item}. Necessary, fine. Just don\'t let "necessary" become an excuse for everything.',
    ],
    OVER: [
      'You have crossed today\'s safe limit! Ab mahine ke end mein Maggi khana padega.',
      'Budget khatam hone wala hai, beta. Switch off the apps and switch on some sense.',
    ],
  },
  friend: {
    OFFER_TRAP: [
      'Congrats, {merchant} ran a sale and you ran straight into it. {amount} lighter, one more thing you won\'t use.',
      'You didn\'t save {discount}, you spent {amount}. The marketing team is sending you a thank-you card.',
      'POV: the coupon won again. {item}, {amount}. Your wallet sends its condolences.',
    ],
    WANT: [
      '{amount} on {item}? Bold of you to assume payday is coming to save you.',
      'Another {item}? At this rate your savings account needs a missing-person report.',
      '{item} for {amount}. Somewhere, a piggy bank just felt a disturbance.',
    ],
    NEED: [
      'Okay, {item} for {amount} is actually legit. Look at you being responsible. Weird, but nice.',
      '{amount} on {item}: approved. Don\'t let it go to your head.',
    ],
    OVER: [
      'Today\'s limit? You treated it like a suggestion. Respect the confidence, not the maths.',
      'You\'re over today\'s safe spend. Tomorrow\'s plan: water and regret.',
    ],
  },
  coach: {
    OFFER_TRAP: [
      '{discount} looks like saving, but {amount} still left your account. Ask yourself: would you buy {item} at full price?',
      'Offer-driven buys add up quietly. {amount} on {item} was triggered by the deal, not by a need.',
    ],
    WANT: [
      '{amount} on {item} is a want. Wants are fine within budget; just make them deliberate.',
      'Try the 24-hour rule next time before spending {amount} on {item}.',
    ],
    NEED: [
      '{item} for {amount} looks like a genuine need. Good, keep tracking it.',
      'Necessary spend of {amount}. You\'re on track as long as needs stay planned.',
    ],
    OVER: [
      'You\'re above today\'s safe-to-spend. Trim wants for the next few days to get back on pace.',
    ],
  },
};

const FALLBACK_TIPS = {
  OFFER_TRAP: 'Before using a coupon, add the item to the cart and wait 24 hours. If you still want it, buy it.',
  WANT: 'Set a weekly "fun money" limit and stop non-essential spends once it is used.',
  NEED: 'Plan essentials at the start of the month so they never surprise your budget.',
};

function pick(arr, seed) { return arr[Math.abs(Math.floor(seed)) % arr.length]; }

function localVerdict(text, category) {
  if (OFFER_WORDS.test(text)) return 'OFFER_TRAP';
  if (IMPULSE_WORDS.test(text)) return 'WANT';
  if (NEED_CATEGORIES.has(category)) return 'NEED';
  return 'WANT';
}

function discountText(text) {
  const m = String(text).match(/(\d{1,2})\s*%/);
  if (m) return m[1] + '% off';
  if (/bogo|buy ?1 ?get ?1/i.test(text)) return 'buy-1-get-1';
  if (OFFER_WORDS.test(text)) return 'a discount';
  return 'a deal';
}

function fillTemplate(tpl, vars) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
}

function fallbackExpenseAnalysis({ text, parsed, summary, persona }) {
  const amount = (parsed && parsed.amount) || extractAmount(text) || 0;
  const merchant = (parsed && parsed.merchant && parsed.merchant !== 'Unknown' ? parsed.merchant : '') || guessMerchantFromText(text);
  const category = (parsed && parsed.category && parsed.category !== 'Other' ? parsed.category : '') || guessCategory(merchant + ' ' + text);
  const verdict = localVerdict(text + ' ' + merchant, category);
  const p = FALLBACK_ROASTS[persona] || FALLBACK_ROASTS.parent;
  const over = summary && summary.dailyLimit > 0 && summary.spentToday + amount > summary.dailyLimit;
  const pool = over && verdict !== 'NEED' ? p.OVER.concat(p[verdict]) : p[verdict];
  const item = parsed && parsed.sms !== false && parsed.merchant ? (merchant || parsed.merchant) : itemFromText(text, merchant);
  const roast = fillTemplate(pick(pool, amount + text.length), { merchant: merchant || 'that shop', amount: inr(amount), item, discount: discountText(text) });
  return { amount, merchant: merchant || 'Unknown', item, category, verdict, roast, tip: over ? 'You are over today\'s safe-to-spend. Keep your next spends to essentials only.' : FALLBACK_TIPS[verdict] };
}

// ---------------------------------------------------------------------------
// Sarvam LLM
// ---------------------------------------------------------------------------
const FENCE = String.fromCharCode(96, 96, 96);
function extractJson(s) {
  if (!s) return null;
  let t = String(s).replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  if (t.startsWith(FENCE)) t = t.slice(3).replace(/^json\s*/i, '');
  if (t.endsWith(FENCE)) t = t.slice(0, -3);
  t = t.trim();
  try { return JSON.parse(t); } catch (_) {}
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try { return JSON.parse(t.slice(start, end + 1)); } catch (_) {}
  }
  return null;
}

async function sarvamChat(system, user, { maxTokens = 1500, temperature = 0.7 } = {}) {
  const body = {
    model: MODELS.llm,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    temperature,
    max_tokens: maxTokens,
    reasoning_effort: null,
  };
  const data = await sarvamFetch('llm', SARVAM_BASE + '/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const choice = data && data.choices && data.choices[0];
  const msg = (choice && choice.message) || {};
  const json = extractJson(msg.content) || extractJson(msg.reasoning_content);
  if (!json) throw new SarvamError('Sarvam LLM returned an unreadable response.', 502, 'bad_llm_output');
  return json;
}

const PERSONA_STYLE = {
  parent: 'Strict Indian Parent: scolding but loving, uses Hinglish phrases like "beta", "paise ped pe ugte hain kya?". Firm, guilt-inducing, funny.',
  friend: 'Sarcastic Best Friend: savage, meme-y, Gen-Z Hinglish banter, playful roasting, never cruel about real hardship.',
  coach: 'Calm Financial Coach: warm, practical, encouraging, gives a clear money principle. Light humour only.',
};

function budgetContext(summary) {
  return [
    'Monthly budget: ' + inr(summary.monthlyBudget),
    'Spent this month: ' + inr(summary.spentMonth),
    'Remaining this month: ' + inr(summary.remainingMonth),
    'Days left in month (including today): ' + summary.daysLeft,
    'Today\'s safe-to-spend limit: ' + inr(summary.dailyLimit),
    'Spent today so far: ' + inr(summary.spentToday),
    'Safe left for today: ' + inr(summary.safeToday),
    'Money saved by skipping impulses this month: ' + inr(summary.savedMonth),
    'Month split so far: Need ' + inr(summary.byVerdict.NEED) + ', Want ' + inr(summary.byVerdict.WANT) + ', Offer trap ' + inr(summary.byVerdict.OFFER_TRAP),
  ].join('\n');
}

const VALID_VERDICTS = new Set(['NEED', 'WANT', 'OFFER_TRAP']);
function normVerdict(v, fallback) {
  const s = String(v || '').toUpperCase().replace(/[\s-]+/g, '_');
  if (VALID_VERDICTS.has(s)) return s;
  if (s.includes('OFFER') || s.includes('TRAP')) return 'OFFER_TRAP';
  if (s.includes('NEED')) return 'NEED';
  if (s.includes('WANT')) return 'WANT';
  return fallback;
}

async function analyzeExpense({ text, parsed, source, summary, persona }) {
  const local = fallbackExpenseAnalysis({ text, parsed, summary, persona });
  const system = 'You are PaisaRoast, an Indian personal-finance assistant that logs daily expenses and roasts bad spending to help people save money. ' +
    'Persona: ' + PERSONA_STYLE[persona] + ' ' +
    'The user input may be English, Hinglish, Hindi, Marathi or an Indian bank/UPI SMS. Understand amounts written as words (e.g. "paanch sau" = 500, "dedh hazaar" = 1500). ' +
    'Classify verdict: NEED = essential (groceries, rent, bills, medicine, commute, education); WANT = non-essential but deliberate treat; OFFER_TRAP = purchase driven by a sale, coupon, discount, cashback, FOMO or impulse. ' +
    'Roast must be 1-2 short sentences (max 220 characters), in casual Hinglish or English, mention the amount in rupees, be funny, and never abusive, never about body, caste, religion or gender. For NEED spends, praise lightly or give a small nudge instead of roasting. ' +
    'If the spend pushes today above the safe-to-spend limit or the month over budget, mention it. ' +
    'Reply ONLY with a JSON object: {"amount": number, "merchant": string, "item": string, "category": one of ["Food Delivery","Dining Out","Groceries","Transport","Shopping","Entertainment","Bills & Recharge","Health","Travel","Education","Rent & EMI","Other"], "verdict": "NEED"|"WANT"|"OFFER_TRAP", "roast": string, "tip": string (one practical saving tip, max 140 chars)}.';
  const user = 'User budget:\n' + budgetContext(summary) + '\n\nInput source: ' + source + '\nInput: """' + text + '"""' +
    (parsed ? '\nRegex parser hints: ' + JSON.stringify(parsed) : '') +
    '\n\nReturn the JSON.';
  try {
    const j = await sarvamChat(system, user, { temperature: 0.8 });
    const amount = Number(j.amount) > 0 ? r2(Number(j.amount)) : local.amount;
    return {
      amount,
      merchant: String(j.merchant || local.merchant || 'Unknown').slice(0, 40),
      item: String(j.item || local.item || '').slice(0, 60),
      category: String(j.category || local.category || 'Other').slice(0, 30),
      verdict: normVerdict(j.verdict, local.verdict),
      roast: String(j.roast || local.roast).slice(0, 400),
      tip: String(j.tip || local.tip).slice(0, 240),
      engine: 'sarvam',
    };
  } catch (e) {
    return { ...local, engine: 'fallback', engineNote: e.message, engineCode: e.code };
  }
}

async function analyzeBuy({ item, price, reason, summary, persona }) {
  const pctRemaining = summary.remainingMonth > 0 ? r2((price / summary.remainingMonth) * 100) : 100;
  const daysOfBudget = summary.dailyLimit > 0 ? r2(price / summary.dailyLimit) : null;
  const text = item + ' ' + (reason || '');
  const category = guessCategory(text);
  let decision = 'BUY';
  if (price > summary.remainingMonth) decision = 'SKIP';
  else if (pctRemaining >= 25) decision = 'SKIP';
  else if (OFFER_WORDS.test(text) && pctRemaining >= 8) decision = 'SKIP';
  else if (daysOfBudget !== null && daysOfBudget > 2 && !NEED_CATEGORIES.has(category)) decision = 'SKIP';
  else if (summary.safeToday < 0 && !NEED_CATEGORIES.has(category)) decision = 'SKIP';
  const p = FALLBACK_ROASTS[persona] || FALLBACK_ROASTS.parent;
  const kind = OFFER_WORDS.test(text) ? 'OFFER_TRAP' : 'WANT';
  const vars = { merchant: item, amount: inr(price), item, discount: discountText(text) };
  const localRoast = decision === 'SKIP'
    ? fillTemplate(pick(p[kind], price + item.length), vars)
    : 'Okay, ' + item + ' for ' + inr(price) + ' fits your budget. Buy it mindfully, and skip the add-ons at checkout.';
  const local = {
    decision,
    roast: localRoast,
    tip: decision === 'SKIP' ? 'Wait 24 hours. If you still want it and it fits your budget, buy it then.' : 'Pay with money you have already set aside for wants.',
    alternative: decision === 'SKIP' ? 'Skipping this saves ' + inr(price) + (daysOfBudget !== null ? ', about ' + daysOfBudget + ' day(s) of your daily budget.' : '.') : '',
  };

  const system = 'You are PaisaRoast, a pre-spend guard for Indian users. The user asks "Should I buy this?" BEFORE spending. ' +
    'Persona: ' + PERSONA_STYLE[persona] + ' ' +
    'Decide BUY or SKIP using the budget: SKIP if the price exceeds the remaining monthly budget, if it is a large share of what remains, if it is driven by a sale/coupon/impulse and not cheap relative to the budget, or if the user is already over today\'s safe limit. BUY only if it fits comfortably or is a genuine need. ' +
    'roast: 1-2 short sentences (max 220 chars), Hinglish or English, funny, mention the rupee price, never abusive. ' +
    'Reply ONLY with JSON: {"decision": "BUY"|"SKIP", "roast": string, "tip": string, "alternative": string (a cheaper option or what the money could do instead)}.';
  const user = 'User budget:\n' + budgetContext(summary) + '\n\nItem: ' + item + '\nPrice: ' + inr(price) + '\nReason / context: ' + (reason || 'none given') +
    '\nThis price is ' + pctRemaining + '% of the remaining monthly budget' + (daysOfBudget !== null ? ' and equals ' + daysOfBudget + ' day(s) of the daily safe-to-spend limit' : '') + '.\n\nReturn the JSON.';
  let result;
  try {
    const j = await sarvamChat(system, user, { temperature: 0.8 });
    const d = String(j.decision || '').toUpperCase();
    result = {
      decision: d.includes('SKIP') || d.includes('NO') ? 'SKIP' : d.includes('BUY') ? 'BUY' : local.decision,
      roast: String(j.roast || local.roast).slice(0, 400),
      tip: String(j.tip || local.tip).slice(0, 240),
      alternative: String(j.alternative || local.alternative).slice(0, 240),
      engine: 'sarvam',
    };
    if (price > summary.remainingMonth) result.decision = 'SKIP';
  } catch (e) {
    result = { ...local, engine: 'fallback', engineNote: e.message, engineCode: e.code };
  }
  return { ...result, pctRemaining, daysOfBudget };
}

// ---------------------------------------------------------------------------
// Sarvam Translate / TTS / STT
// ---------------------------------------------------------------------------
async function sarvamTranslate(text, target, source = 'en-IN') {
  if (!text || !String(text).trim()) return text;
  const data = await sarvamFetch('translate', SARVAM_BASE + '/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input: String(text).slice(0, 1900), source_language_code: source, target_language_code: target, model: MODELS.translate, mode: 'modern-colloquial' }),
  });
  return (data && data.translated_text) || text;
}

async function sarvamTTS(text, lang, persona) {
  const p = PERSONAS[persona] || PERSONAS.parent;
  const data = await sarvamFetch('tts', SARVAM_BASE + '/text-to-speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: String(text).slice(0, 2400),
      target_language_code: LANGUAGES[lang] ? lang : 'en-IN',
      speaker: p.speaker,
      model: MODELS.tts,
      pace: p.pace,
      speech_sample_rate: 22050,
      output_audio_codec: 'wav',
    }),
  });
  const audio = data && data.audios && data.audios[0];
  if (!audio) throw new SarvamError('Sarvam TTS returned no audio.', 502, 'no_audio');
  return audio;
}

function convertToWav(inputPath, outputPath) {
  return new Promise((resolve) => {
    execFile('ffmpeg', ['-y', '-loglevel', 'error', '-i', inputPath, '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', outputPath], (err) => resolve(!err && fs.existsSync(outputPath)));
  });
}

async function sarvamSTT(buffer, mime, filename) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-'));
  const ext = /wav/.test(mime) ? 'wav' : /mp4|m4a|aac/.test(mime) ? 'mp4' : /ogg/.test(mime) ? 'ogg' : /mpeg|mp3/.test(mime) ? 'mp3' : 'webm';
  const inPath = path.join(dir, 'in.' + ext);
  fs.writeFileSync(inPath, buffer);
  let sendPath = inPath;
  let sendType = mime || 'audio/webm';
  let sendName = filename || 'audio.' + ext;
  try {
    const wavPath = path.join(dir, 'out.wav');
    if (await convertToWav(inPath, wavPath)) {
      sendPath = wavPath; sendType = 'audio/wav'; sendName = 'audio.wav';
    }
    const fd = new FormData();
    fd.append('file', new Blob([fs.readFileSync(sendPath)], { type: sendType }), sendName);
    fd.append('model', MODELS.stt);
    fd.append('language_code', 'unknown');
    if (/^saaras:v[34]/.test(MODELS.stt)) fd.append('mode', 'transcribe');
    const data = await sarvamFetch('stt', SARVAM_BASE + '/speech-to-text', { method: 'POST', body: fd });
    return { transcript: (data && data.transcript) || '', language_code: (data && data.language_code) || null };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Demo data
// ---------------------------------------------------------------------------
function demoData() {
  const today = ymd();
  const day = (offset, h = 13) => {
    let d = shiftDay(today, -offset);
    if (d.slice(0, 7) !== today.slice(0, 7)) d = today.slice(0, 7) + '-01';
    return d + 'T' + pad(h) + ':15:00';
  };
  const mk = (offset, amount, merchant, item, category, verdict, roast, source = 'text') => ({
    id: 'demo-' + uid(), date: day(offset), amount, merchant, item, category, verdict, roast,
    tip: FALLBACK_TIPS[verdict], note: merchant + ' ' + amount + ' ' + item, source, demo: true, engine: 'demo',
  });
  const expenses = [
    mk(6, 1450, 'DMart', 'monthly groceries', 'Groceries', 'NEED', 'Groceries for the month. Theek hai, this is how adults spend.', 'sms'),
    mk(5, 649, 'Swiggy', 'biryani 50% off', 'Food Delivery', 'OFFER_TRAP', 'Beta, 50% off ka matlab free nahi hota. ₹649 still left your account for biryani.'),
    mk(5, 199, 'Netflix', 'subscription', 'Entertainment', 'WANT', 'Another subscription? Your bank statement looks like a streaming catalogue.', 'sms'),
    mk(4, 320, 'Uber', 'office cab', 'Transport', 'NEED', 'Commute is a need. Fine. But metro exists, beta.'),
    mk(3, 1299, 'Myntra', 'sneakers sale', 'Shopping', 'OFFER_TRAP', 'Sneakers on sale! You already own four pairs. The sale owned you.'),
    mk(3, 180, 'Chai Point', 'chai and bun maska', 'Dining Out', 'WANT', 'Chai is life, but ₹180 chai? Tapri wali chai is ₹15, dost.'),
    mk(2, 799, 'Airtel', 'mobile recharge', 'Bills & Recharge', 'NEED', 'Recharge done. Necessary. Carry on.', 'sms'),
    mk(1, 540, 'Zomato', 'late night pizza coupon', 'Food Delivery', 'OFFER_TRAP', 'Midnight pizza with a coupon. Your diet and your budget both cried.', 'voice'),
    mk(1, 250, 'Apollo Pharmacy', 'medicines', 'Health', 'NEED', 'Health first. Good that you did not skip this.'),
    mk(0, 420, 'Swiggy', 'burger combo offer', 'Food Delivery', 'OFFER_TRAP', 'Combo offer! Ab combo mein savings bhi free mein chali gayi.', 'voice'),
  ];
  const skips = [
    { id: 'demo-' + uid(), date: day(4, 20), item: 'Boat headphones', amount: 1799, reason: 'Amazon sale', demo: true },
    { id: 'demo-' + uid(), date: day(2, 22), item: 'Late night ice cream', amount: 350, reason: 'craving', demo: true },
    { id: 'demo-' + uid(), date: day(0, 11), item: 'Smartwatch upgrade', amount: 2499, reason: '60% off', demo: true },
  ];
  return { expenses, skips };
}

// ---------------------------------------------------------------------------
// HTTP app
// ---------------------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
// Behind Render / other proxies the client IP is in X-Forwarded-For.
app.set('trust proxy', envLimit('TRUST_PROXY_HOPS', 1) || false);
app.use(express.json({ limit: '2mb' }));
app.use('/api', (req, res, next) => requestContext.run({ ip: clientIp(req), rateLimited: null }, next));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

function personaOf(store, body) {
  const p = (body && body.persona) || store.settings.persona;
  return PERSONAS[p] ? p : 'parent';
}

async function localize(obj, fields, lang) {
  if (!lang || lang === 'en-IN' || !LANGUAGES[lang]) return { ok: true, lang: 'en-IN' };
  try {
    for (const f of fields) if (obj[f]) obj[f + 'Local'] = await sarvamTranslate(obj[f], lang);
    return { ok: true, lang };
  } catch (e) {
    return { ok: false, lang, error: e.message, code: e.code };
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'PaisaRoast',
    time: new Date().toISOString(),
    timeIST: localStamp(),
    timeZone: APP_TZ,
    storage: 'browser-localStorage',
    languages: LANGUAGES,
    sarvam: { configured: !!apiKey(), models: MODELS, calls: sarvamStatus.calls, lastError: sarvamStatus.lastError },
    rateLimit: rateLimitStatus(clientIp(req)),
  });
});

// App configuration only. Each visitor's data is kept in their own browser.
app.get('/api/config', (req, res) => {
  res.json({
    defaults: DEFAULT_SETTINGS,
    languages: LANGUAGES,
    personas: Object.values(PERSONAS).map(({ id, name }) => ({ id, name })),
    timeZone: APP_TZ,
    today: ymd(),
  });
});

app.post('/api/parse-sms', (req, res) => {
  const parsed = parseSms((req.body || {}).text);
  if (!parsed) return res.status(422).json({ error: 'Could not find a debit amount in that message.' });
  if (parsed.credit) return res.status(422).json({ error: 'That looks like a credit (money received) message. PaisaRoast logs spends only.' });
  res.json({ parsed });
});

app.post('/api/log-expense', async (req, res) => {
  try {
    const b = req.body || {};
    const store = storeFromContext(b);
    const persona = personaOf(store, b);
    const source = ['voice', 'sms', 'text'].includes(b.source) ? b.source : 'text';
    let text = String(b.text || b.sms || '').trim().slice(0, 1000);
    let parsed = null;
    if (source === 'sms') {
      parsed = parseSms(text);
      if (parsed && parsed.credit) return res.status(422).json({ error: 'That looks like a credit message (money received). Only spends are logged.' });
    }
    if (!text && !(Number(b.amount) > 0)) return res.status(400).json({ error: 'Tell me what you spent, e.g. "Swiggy 420 biryani".' });
    if (Number(b.amount) > 0 && !text) text = [b.merchant, b.amount, b.note].filter(Boolean).join(' ');

    const summary = computeSummary(store);
    const a = await analyzeExpense({ text, parsed, source, summary, persona });
    if (Number(b.amount) > 0) a.amount = r2(Number(b.amount));
    else if (parsed && parsed.amount > 0) a.amount = parsed.amount; // SMS amounts are exact
    if (b.merchant) a.merchant = String(b.merchant).slice(0, 40);
    if (b.verdict && VALID_VERDICTS.has(b.verdict)) a.verdict = b.verdict;
    if (!(a.amount > 0)) return res.status(422).json({ error: 'I could not find an amount. Try "Swiggy 420" or paste the debit SMS.', analysis: a });

    const expense = {
      id: uid(),
      date: b.date ? parseClientDate(b.date) : localStamp(),
      amount: a.amount,
      merchant: a.merchant,
      item: a.item,
      category: a.category,
      verdict: a.verdict,
      roast: a.roast,
      tip: a.tip,
      note: text.slice(0, 300),
      source,
      persona,
      engine: a.engine,
    };
    // Not stored on the server: the browser saves the returned expense locally.
    store.expenses.push(expense);

    const lang = b.language || store.settings.language;
    const loc = await localize(expense, ['roast', 'tip'], lang);
    res.json({ expense, summary: computeSummary(store), localization: loc, engine: a.engine, engineNote: a.engineNote || null, engineCode: a.engineCode || null, persona });
  } catch (e) {
    res.status(500).json({ error: 'Could not log expense: ' + e.message });
  }
});

app.post('/api/should-i-buy', async (req, res) => {
  try {
    const b = req.body || {};
    const store = storeFromContext(b);
    const persona = personaOf(store, b);
    const item = String(b.item || '').trim().slice(0, 120);
    const price = Number(b.price) > 0 ? r2(Number(b.price)) : extractAmount(item + ' ' + (b.price || ''));
    const reason = String(b.reason || '').trim().slice(0, 200);
    if (!item) return res.status(400).json({ error: 'What are you thinking of buying?' });
    if (!(price > 0)) return res.status(400).json({ error: 'Enter the price.' });
    const summary = computeSummary(store);
    const r = await analyzeBuy({ item, price, reason, summary, persona });
    const check = { id: uid(), item, price, reason, ...r, persona, date: localStamp() };
    const lang = b.language || store.settings.language;
    const loc = await localize(check, ['roast', 'tip', 'alternative'], lang);
    res.json({ check, summary, localization: loc, engine: r.engine, engineNote: r.engineNote || null, engineCode: r.engineCode || null });
  } catch (e) {
    res.status(500).json({ error: 'Could not check: ' + e.message });
  }
});

app.post('/api/bought-anyway', async (req, res) => {
  const b = req.body || {};
  const store = storeFromContext(b);
  const persona = personaOf(store, b);
  const price = Number(b.price);
  if (!(price > 0)) return res.status(400).json({ error: 'Price must be positive.' });
  const text = [b.item, price, b.reason].filter(Boolean).join(' ');
  const a = await analyzeExpense({ text, parsed: null, source: 'text', summary: computeSummary(store), persona });
  const expense = {
    id: uid(), date: localStamp(), amount: r2(price), merchant: String(b.item || a.merchant).slice(0, 40), item: a.item,
    category: a.category, verdict: a.verdict === 'NEED' ? 'WANT' : a.verdict, roast: a.roast, tip: a.tip,
    note: text.slice(0, 300), source: 'text', persona, engine: a.engine,
  };
  store.expenses.push(expense);
  const loc = await localize(expense, ['roast', 'tip'], b.language || store.settings.language);
  res.json({ expense, summary: computeSummary(store), localization: loc, engine: a.engine, engineNote: a.engineNote || null });
});

app.post('/api/translate', async (req, res) => {
  const b = req.body || {};
  const target = LANGUAGES[b.target] ? b.target : null;
  if (!target) return res.status(400).json({ error: 'Unsupported target language.', supported: Object.keys(LANGUAGES) });
  const source = LANGUAGES[b.source] ? b.source : 'auto';
  const inputs = (Array.isArray(b.texts) ? b.texts : [b.text]).map((t) => String(t || ''));
  if (!inputs.length || inputs.every((t) => !t.trim())) return res.status(400).json({ error: 'Nothing to translate.' });
  if (target === source) return res.json({ translations: inputs, translated_text: inputs[0], target, engine: 'none' });
  try {
    const out = [];
    for (const t of inputs) out.push(await sarvamTranslate(t, target, source));
    res.json({ translations: out, translated_text: out[0], target, engine: 'sarvam', model: MODELS.translate });
  } catch (e) {
    if (e.status === 429) return res.json({ translations: inputs, translated_text: inputs[0], target, engine: 'fallback', rateLimited: true, code: e.code, note: e.message });
    res.status(e.status === 503 ? 503 : 502).json({ error: 'Translation unavailable: ' + e.message, code: e.code, translations: inputs, target, engine: 'fallback' });
  }
});

app.post('/api/tts', async (req, res) => {
  const b = req.body || {};
  const store = storeFromContext(b);
  const text = String(b.text || '').trim();
  if (!text) return res.status(400).json({ error: 'No text to speak.' });
  const lang = LANGUAGES[b.language] ? b.language : 'en-IN';
  const persona = personaOf(store, b);
  try {
    const audio = await sarvamTTS(text, lang, persona);
    res.json({ audio, mime: 'audio/wav', engine: 'sarvam', model: MODELS.tts, speaker: (PERSONAS[persona] || PERSONAS.parent).speaker, language: lang });
  } catch (e) {
    if (e.status === 429) res.set('Retry-After', String(e.retryAfterSec || 60));
    res.status(e.status === 429 ? 429 : e.status === 503 ? 503 : 502).json({ error: e.status === 429 ? e.message + ' Using your device voice instead.' : 'Voice unavailable: ' + e.message, code: e.code, rateLimited: e.status === 429, engine: 'fallback', fallback: 'browser-speech' });
  }
});

app.post('/api/stt', upload.single('file'), async (req, res) => {
  if (!req.file || !req.file.buffer || !req.file.buffer.length) return res.status(400).json({ error: 'No audio received.' });
  try {
    const r = await sarvamSTT(req.file.buffer, req.file.mimetype || '', req.file.originalname || '');
    if (!r.transcript) return res.status(422).json({ error: 'Could not hear anything clearly. Please try again.', ...r });
    const sms = parseSms(r.transcript);
    res.json({ ...r, amount: extractAmount(r.transcript), engine: 'sarvam', model: MODELS.stt, smsHint: sms && !sms.credit ? sms : null });
  } catch (e) {
    if (e.status === 429) res.set('Retry-After', String(e.retryAfterSec || 60));
    res.status(e.status === 429 ? 429 : e.status === 503 ? 503 : 502).json({ error: e.status === 429 ? e.message + ' You can type the expense instead.' : 'Speech-to-text unavailable: ' + e.message, code: e.code, rateLimited: e.status === 429, engine: 'fallback' });
  }
});

// Sample data for visitors who choose "Load sample data". Generated fresh, never stored on the server.
app.get('/api/demo', (req, res) => res.json(demoData()));
app.post('/api/demo', (req, res) => res.json(demoData()));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log('PaisaRoast running on http://127.0.0.1:' + PORT + (apiKey() ? ' (Sarvam key configured)' : ' (SARVAM_API_KEY missing: offline fallback mode)'));
  });
}

module.exports = { app, parseSms, extractAmount, computeSummary, storeFromContext, localStamp, ymd };
