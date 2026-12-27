/* PaisaRoast front-end */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const state = { data: null, lastExpense: null, lastCheck: null, shareTarget: null, recording: null, health: null, config: null };

  // ---------------------------------------------------------------- local store
  // Every visitor's data (expenses, skips / Money Saved, budget, savings goal,
  // persona, language, onboarding flag) lives only in their own browser.
  const STORE_KEY = 'paisaroast.v1';
  const PERSONAS_OK = ['parent', 'friend', 'coach'];
  const LANGS = { 'en-IN': 'English', 'hi-IN': 'हिन्दी', 'mr-IN': 'मराठी', 'ta-IN': 'தமிழ்', 'te-IN': 'తెలుగు', 'kn-IN': 'ಕನ್ನಡ', 'bn-IN': 'বাংলা', 'gu-IN': 'ગુજરાતી', 'ml-IN': 'മലയാളം', 'pa-IN': 'ਪੰਜਾਬੀ', 'od-IN': 'ଓଡ଼ିଆ' };
  const DEFAULT_SETTINGS = { monthlyBudget: 15000, persona: 'parent', language: 'en-IN', name: '', savingsGoal: 25000, savingsGoalName: 'Emergency Fund', simpleMode: false, localOnly: false };
  const tr = (text) => window.PaisaI18n ? window.PaisaI18n.t(text) : text;
  const isLocalOnly = () => !!loadLocal().settings.localOnly;

  function emptyLocal() {
    const d = { version: 1, settings: { ...DEFAULT_SETTINGS }, expenses: [], savedItems: [], coolingOff: [], demo: false, onboarded: false };
    // Keep the previous skips field as an alias for existing data and views.
    Object.defineProperty(d, 'skips', {
      enumerable: true,
      get() { return this.savedItems; },
      set(value) { this.savedItems = value; }
    });
    return d;
  }
  function normalizeLocal(raw) {
    const d = emptyLocal();
    if (!raw || typeof raw !== 'object') return d;
    const st = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    if (Number(st.monthlyBudget) > 0) d.settings.monthlyBudget = Math.round(Number(st.monthlyBudget) * 100) / 100;
    if (PERSONAS_OK.includes(st.persona)) d.settings.persona = st.persona;
    if (LANGS[st.language]) d.settings.language = st.language;
    d.settings.simpleMode = st.simpleMode === true;
    d.settings.localOnly = st.localOnly === true;
    if (typeof st.name === 'string') d.settings.name = st.name.slice(0, 40);
    if (Number(st.savingsGoal) > 0) d.settings.savingsGoal = Math.round(Number(st.savingsGoal) * 100) / 100;
    if (typeof st.savingsGoalName === 'string' && st.savingsGoalName.trim()) d.settings.savingsGoalName = st.savingsGoalName.trim().slice(0, 60);
    if (Array.isArray(raw.expenses)) d.expenses = raw.expenses.filter((e) => e && typeof e === 'object' && e.id && Number(e.amount) > 0);
    const saved = Array.isArray(raw.savedItems) ? raw.savedItems : raw.skips;
    if (Array.isArray(saved)) d.savedItems = saved.filter((k) => k && typeof k === 'object' && k.id && Number(k.amount) > 0);
    if (Array.isArray(raw.coolingOff)) d.coolingOff = raw.coolingOff.filter((k) => k && typeof k === 'object' && k.id && Number(k.amount) > 0 && Number.isFinite(Number(k.readyAt)));
    d.demo = !!raw.demo;
    d.onboarded = !!raw.onboarded;
    return d;
  }
  let memoryStore = null; // used only if localStorage is unavailable (e.g. blocked)
  function loadLocal() {
    if (memoryStore) return memoryStore;
    try {
      const txt = localStorage.getItem(STORE_KEY);
      return normalizeLocal(txt ? JSON.parse(txt) : null);
    } catch (_) { return emptyLocal(); }
  }
  function saveLocal(d) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); memoryStore = null; }
    catch (_) { memoryStore = d; }
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ---------------------------------------------------------------- IST dates
  const IST_PARTS = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  const pad2 = (n) => String(n).padStart(2, '0');
  function istToday() {
    const p = {};
    for (const x of IST_PARTS.formatToParts(new Date())) p[x.type] = x.value;
    return p.year + '-' + p.month + '-' + p.day;
  }
  function shiftDay(key, delta) {
    const [y, m, d] = key.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d + delta));
    return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
  }
  // Stored stamps are IST wall time; show them as-is regardless of the device timezone.
  function formatWhen(v) {
    const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
    if (!m) return '';
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    let out = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    if (m[4] !== undefined) {
      const h = +m[4];
      out += ' · ' + (h % 12 || 12) + ':' + m[5] + (h < 12 ? ' am' : ' pm');
    }
    return out;
  }
  function istStamp() {
    const p = {};
    for (const x of IST_PARTS.formatToParts(new Date())) p[x.type] = x.value;
    return p.year + '-' + p.month + '-' + p.day + 'T' + (p.hour === '24' ? '00' : p.hour) + ':' + p.minute + ':' + p.second;
  }
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const sumAmt = (list) => list.reduce((a, e) => a + (Number(e.amount) || 0), 0);

  // Same budget math as the server, with day / month boundaries pinned to IST.
  function computeSummary(store) {
    const today = istToday();
    const [y, m, day] = today.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const daysLeft = daysInMonth - day + 1;
    const monthKey = today.slice(0, 7);
    const budget = Number(store.settings.monthlyBudget) || 0;
    const monthExp = store.expenses.filter((e) => String(e.date).slice(0, 7) === monthKey);
    const todayExp = monthExp.filter((e) => String(e.date).slice(0, 10) === today);
    const monthSkips = store.skips.filter((k) => String(k.date).slice(0, 7) === monthKey);
    const spentMonth = sumAmt(monthExp);
    const spentToday = sumAmt(todayExp);
    const savedMonth = sumAmt(monthSkips);
    const savedTotal = sumAmt(store.skips);
    const dailyLimit = daysLeft > 0 ? Math.max(0, (budget - (spentMonth - spentToday)) / daysLeft) : 0;
    const byVerdict = { NEED: 0, WANT: 0, OFFER_TRAP: 0 };
    const byCategory = {};
    for (const e of monthExp) {
      const v = byVerdict[e.verdict] !== undefined ? e.verdict : 'WANT';
      byVerdict[v] += Number(e.amount) || 0;
      byCategory[e.category || 'Other'] = (byCategory[e.category || 'Other'] || 0) + (Number(e.amount) || 0);
    }
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const key = shiftDay(today, -i);
      const [ty, tm, td] = key.split('-').map(Number);
      trend.push({ date: key, label: new Date(Date.UTC(ty, tm - 1, td)).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }), total: r2(sumAmt(store.expenses.filter((e) => String(e.date).slice(0, 10) === key))) });
    }
    return {
      monthKey, today, daysInMonth, daysLeft, monthlyBudget: budget,
      spentMonth: r2(spentMonth), spentToday: r2(spentToday), remainingMonth: r2(budget - spentMonth),
      dailyLimit: r2(dailyLimit), safeToday: r2(dailyLimit - spentToday),
      savedMonth: r2(savedMonth), savedTotal: r2(savedTotal), skipsCount: monthSkips.length, expenseCount: monthExp.length,
      savingsGoal: Number(store.settings.savingsGoal) || 0,
      byVerdict: { NEED: r2(byVerdict.NEED), WANT: r2(byVerdict.WANT), OFFER_TRAP: r2(byVerdict.OFFER_TRAP) },
      byCategory: Object.fromEntries(Object.entries(byCategory).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, r2(v)])),
      trend,
    };
  }

  const byDateDesc = (a, b) => String(b.date).localeCompare(String(a.date));
  function buildView(d = loadLocal()) {
    return {
      settings: d.settings,
      summary: computeSummary(d),
      expenses: showAllExpenses ? [...d.expenses].sort(byDateDesc) : [...d.expenses].sort(byDateDesc).slice(0, 60),
      skips: [...d.skips].sort(byDateDesc).slice(0, 20),
      demo: d.demo,
      onboarded: d.onboarded,
    };
  }
  function refresh() { render(buildView()); }

  /** Compact context sent with AI requests so the stateless server can use this visitor's budget. */
  function aiContext() {
    const d = loadLocal();
    return {
      settings: d.settings,
      expenses: d.expenses.slice(-1000).map((e) => ({ date: e.date, amount: e.amount, category: e.category, verdict: e.verdict })),
      skips: d.skips.slice(-300).map((k) => ({ date: k.date, amount: k.amount })),
    };
  }

  const PERSONA_LABEL = { parent: '😠 Strict Indian Parent', friend: '😏 Sarcastic Best Friend', coach: '🧘 Calm Financial Coach' };
  const CAT_EMOJI = {
    'Food Delivery': '🍔', 'Dining Out': '🍽️', Groceries: '🥦', Transport: '🚕', Shopping: '🛍️', Entertainment: '🎬',
    'Bills & Recharge': '📱', Health: '💊', Travel: '✈️', Education: '📚', 'Rent & EMI': '🏠', Other: '💸',
  };
  const VERDICT_LABEL = { NEED: 'NEED', WANT: 'WANT', OFFER_TRAP: 'OFFER TRAP' };
  const LANG_TTS = { 'en-IN': 'en-IN', 'hi-IN': 'hi-IN', 'mr-IN': 'mr-IN', 'ta-IN': 'ta-IN', 'te-IN': 'te-IN', 'kn-IN': 'kn-IN', 'bn-IN': 'bn-IN', 'gu-IN': 'gu-IN', 'ml-IN': 'ml-IN', 'pa-IN': 'pa-IN', 'od-IN': 'or-IN' };

  const inr = (n) => (Number(n) < 0 ? '-₹' : '₹') + Math.abs(Math.round(Number(n) || 0)).toLocaleString('en-IN');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let toastTimer;
  let undoExpenseId = null;
  function announce(id, message) {
    const el = $(id);
    if (!el) return;
    el.textContent = '';
    setTimeout(() => { el.textContent = tr(message); }, 30);
  }
  function hideToast() {
    clearTimeout(toastTimer);
    $('toast').classList.add('hidden');
    undoExpenseId = null;
  }
  function scheduleToast(ms) {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      const t = $('toast');
      if (undoExpenseId && (t.matches(':hover') || t.contains(document.activeElement))) {
        scheduleToast(2000);
        return;
      }
      hideToast();
    }, ms);
  }
  function toast(msg, ms = 2800) {
    const t = $('toast');
    undoExpenseId = null;
    t.classList.remove('with-action');
    t.textContent = msg;
    t.classList.remove('hidden');
    announce('toastLive', msg);
    scheduleToast(ms);
  }
  function showUndo(e) {
    const t = $('toast');
    const message = 'Added ' + inr(e.amount) + ' · ' + expenseName(e);
    t.textContent = '';
    const label = document.createElement('span');
    label.textContent = message;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'undoExpenseBtn';
    button.className = 'undo-btn';
    button.textContent = 'Undo';
    button.setAttribute('aria-label', 'Undo last expense');
    button.addEventListener('click', () => undoExpense(e.id));
    t.append(label, button);
    t.classList.add('with-action');
    t.classList.remove('hidden');
    undoExpenseId = e.id;
    announce('toastLive', tr(message) + '. ' + tr('Undo'));
    if (window.PaisaI18n) window.PaisaI18n.apply();
    scheduleToast(10000);
  }
  function undoExpense(id) {
    const d = loadLocal();
    d.expenses = d.expenses.filter((e) => String(e.id) !== String(id));
    saveLocal(d);
    if (state.lastExpense && String(state.lastExpense.id) === String(id)) {
      state.lastExpense = null;
      $('roastCard').classList.add('hidden');
      ['roastAmount', 'roastText', 'roastTip', 'roastMeta', 'roastEngine', 'roastLive'].forEach((key) => { $(key).textContent = ''; });
    }
    stopAudio();
    if (editingExpenseId != null && String(editingExpenseId) === String(id)) closeEditExpense();
    refresh();
    toast('Expense removed');
  }

  function localExpense(text, source, extra = {}) {
    const d = loadLocal();
    const summary = computeSummary(d);
    let parsed = null;
    if (source === 'sms') {
      parsed = window.PaisaLocal.parseSms(text);
      if (!parsed) throw new Error('Could not find a debit amount in that message.');
      if (parsed.credit) throw new Error('That looks like a credit message. PaisaRoast logs spends only.');
    }
    const normalized = String(text).replace(/[०-९]/g, (c) => String('०१२३४५६७८९'.indexOf(c)));
    const a = window.PaisaLocal.fallbackExpenseAnalysis({ text: normalized, parsed, summary, persona: d.settings.persona });
    if (parsed) a.amount = parsed.amount;
    if (extra.price) a.amount = r2(extra.price);
    if (extra.item) { a.item = String(extra.item).slice(0, 60); a.merchant = String(extra.item).slice(0, 40); }
    if (!(a.amount > 0)) throw new Error('Could not find an amount. Enter the item and amount, for example "Chai 20".');
    const expense = {
      id: uid(), date: istStamp(), amount: r2(a.amount), merchant: a.merchant, item: a.item,
      category: a.category, verdict: a.verdict, roast: a.roast, tip: a.tip,
      note: String(text).slice(0, 300), source, persona: d.settings.persona, engine: 'local'
    };
    localizeOnDevice(expense, d.settings.language);
    return { expense, summary, engine: 'local', persona: d.settings.persona, localization: { ok: true } };
  }

  function localizeOnDevice(obj, lang) {
    if (lang !== 'mr-IN' && lang !== 'hi-IN') return;
    const mr = lang === 'mr-IN';
    const amount = inr(obj.amount || obj.price);
    const item = obj.item || '';
    if (obj.verdict === 'NEED') {
      obj.roastLocal = mr ? item + ' साठी ' + amount + ' हा आवश्यक खर्च दिसतो. पुढील खर्चही बजेटमध्ये ठेवा.' : item + ' पर ' + amount + ' ज़रूरी खर्च लगता है। आगे भी खर्च बजट में रखें।';
      obj.tipLocal = mr ? 'महिन्याच्या सुरुवातीला आवश्यक खर्चाचे नियोजन करा.' : 'महीने की शुरुआत में ज़रूरी खर्चों की योजना बनाएँ।';
    } else {
      obj.roastLocal = mr ? item + ' साठी ' + amount + '? पुढच्या वेळी खरेदी करण्यापूर्वी 24 तास विचार करा.' : item + ' पर ' + amount + '? अगली बार खरीदने से पहले 24 घंटे सोचें।';
      obj.tipLocal = mr ? 'मजेसाठी आठवड्याचे बजेट ठरवा आणि अनावश्यक खरेदी टाळा.' : 'मनोरंजन के लिए साप्ताहिक बजट तय करें और गैर-ज़रूरी खरीदारी टालें।';
    }
    if ('alternative' in obj) obj.alternativeLocal = obj.decision === 'SKIP' ? (mr ? 'ही खरेदी टाळल्यास ' + amount + ' वाचतील.' : 'यह खरीदारी टालने से ' + amount + ' बचेंगे।') : '';
  }

  function localApi(path, body = {}) {
    if (path === '/api/log-expense') return localExpense(String(body.text || '').trim().slice(0, 1000), body.source || 'text');
    if (path === '/api/bought-anyway') return localExpense(String(body.item || '') + ' ' + body.price + ' ' + (body.reason || ''), 'text', { price: Number(body.price), item: body.item });
    if (path === '/api/parse-sms') {
      const parsed = window.PaisaLocal.parseSms(body.text);
      if (!parsed) throw new Error('Could not find a debit amount in that message.');
      if (parsed.credit) throw new Error('That looks like a credit message. PaisaRoast logs spends only.');
      return { parsed };
    }
    if (path === '/api/should-i-buy') {
      const d = loadLocal();
      const item = String(body.item || '').slice(0, 120);
      const price = Number(body.price);
      const reason = String(body.reason || '').slice(0, 200);
      const check = { id: uid(), item, price, reason, ...window.PaisaLocal.checkPurchase({ item, price, reason, summary: computeSummary(d), persona: d.settings.persona }), persona: d.settings.persona, date: istStamp() };
      localizeOnDevice(check, d.settings.language);
      return { check, engine: 'local' };
    }
    if (path === '/api/translate') {
      const texts = body.texts || [];
      return { translations: texts, engine: 'local' };
    }
    throw new Error('Local-only mode is on');
  }

  async function api(path, opts = {}) {
    if (isLocalOnly() && opts.method && opts.method !== 'GET') return localApi(path, opts.body);
    const res = await fetch(path, { headers: opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}, ...opts, body: opts.body && !(opts.body instanceof FormData) ? JSON.stringify(opts.body) : opts.body });
    let data = null;
    try { data = await res.json(); } catch (_) { data = {}; }
    if (!res.ok) { const err = new Error((data && data.error) || 'Request failed (' + res.status + ')'); err.status = res.status; err.data = data; throw err; }
    return data;
  }

  const settings = () => (state.data && state.data.settings) || { persona: 'parent', language: 'en-IN', monthlyBudget: 15000 };

  // ------------------------------------------------------------------ render
  function render(data) {
    state.data = data;
    const s = data.summary;
    $('safeToday').textContent = inr(s.safeToday);
    $('safeToday').classList.toggle('neg', s.safeToday < 0);
    $('dailyLimitText').textContent = 'Daily limit ' + inr(s.dailyLimit) + ' · ' + s.daysLeft + ' day' + (s.daysLeft > 1 ? 's' : '') + ' left';
    $('spentToday').textContent = inr(s.spentToday);
    $('spentMonth').textContent = inr(s.spentMonth);
    $('remainingMonth').textContent = inr(s.remainingMonth);
    $('savedMonth').textContent = inr(s.savedMonth);
    $('budgetText').textContent = inr(s.monthlyBudget);
    const pct = s.monthlyBudget > 0 ? Math.min(100, Math.max(0, (s.spentMonth / s.monthlyBudget) * 100)) : 0;
    $('ringPct').textContent = Math.round(pct) + '%';
    const C = 2 * Math.PI * 52;
    $('ringFg').style.strokeDashoffset = String(C - (C * pct) / 100);
    $('ringFg').style.stroke = pct > 90 ? '#e8352b' : pct > 70 ? '#f2a516' : '#ff6b2c';
    $('monthLabel').textContent = new Date(s.monthKey + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

    // split
    const v = s.byVerdict;
    const tot = v.NEED + v.WANT + v.OFFER_TRAP;
    const segs = $('splitBar').children;
    segs[0].style.width = (tot ? (v.NEED / tot) * 100 : 0) + '%';
    segs[1].style.width = (tot ? (v.WANT / tot) * 100 : 0) + '%';
    segs[2].style.width = (tot ? (v.OFFER_TRAP / tot) * 100 : 0) + '%';
    $('needAmt').textContent = inr(v.NEED);
    $('wantAmt').textContent = inr(v.WANT);
    $('trapAmt').textContent = inr(v.OFFER_TRAP);

    // trend
    const max = Math.max(s.dailyLimit || 0, ...s.trend.map((d) => d.total), 1);
    $('trend').innerHTML = s.trend.map((d) => {
      const h = Math.max(3, Math.round((d.total / max) * 78));
      const over = s.dailyLimit > 0 && d.total > s.dailyLimit;
      return '<div class="col"><span class="v">' + (d.total ? inr(d.total) : '') + '</span><div class="bar' + (over ? ' over' : '') + '" style="height:' + h + 'px"></div><span class="d">' + esc(d.label) + '</span></div>';
    }).join('');

    // categories
    const cats = Object.entries(s.byCategory);
    const cmax = Math.max(...cats.map((c) => c[1]), 1);
    $('categories').innerHTML = cats.length ? cats.slice(0, 7).map(([k, val]) =>
      '<div class="cat"><span>' + (CAT_EMOJI[k] || '💸') + ' ' + esc(k) + '</span><div class="track"><div class="fill" style="width:' + (val / cmax) * 100 + '%"></div></div><b>' + inr(val) + '</b></div>').join('')
      : '<p class="empty">No spending yet this month.</p>';

    // expenses
    $('expCount').textContent = data.expenses.length ? data.expenses.length + ' logged' : '';
    $('expenseList').innerHTML = data.expenses.length ? data.expenses.map((e) => {
      const when = formatWhen(e.date);
      const src = e.source === 'voice' ? '🎙️' : e.source === 'sms' ? '📩' : '⌨️';
      return '<li class="item" data-id="' + esc(e.id) + '"><div class="emoji">' + (CAT_EMOJI[e.category] || '💸') + '</div>' +
        '<div class="expense-info"><div class="t">' + esc(expenseName(e)) + '</div>' +
        '<div class="m"><span class="mini-badge ' + esc(e.verdict) + '" style="background:var(--' + (e.verdict === 'NEED' ? 'need' : e.verdict === 'WANT' ? 'want' : 'trap') + ')">' + esc(VERDICT_LABEL[e.verdict] || e.verdict) + '</span>' + src + ' ' + esc(when) + (e.demo ? ' · sample' : '') + '</div>' +
        '<div class="m">' + esc(e.category || 'Other') + (e.recurring ? '<span class="recurring-badge">🔁 Monthly Recurring</span>' : '') + '</div></div>' +
        '<div class="amt">' + inr(e.amount) + '</div>' +
        '<div class="expense-actions"><button type="button" class="small-btn edit-exp" aria-label="Edit ' + esc(expenseName(e)) + '">Edit</button><button type="button" class="small-btn danger del-exp" title="Delete" aria-label="Delete ' + esc(expenseName(e)) + '">Delete</button><button type="button" class="small-btn share-exp" title="Share roast card" aria-label="Share roast card">📤</button></div></li>';
    }).join('') : '<li class="empty">Nothing logged yet. Say it, type it, or paste a UPI SMS. 👆</li>';

    // skips
    $('skipsBlock').classList.toggle('hidden', !data.skips.length);
    $('skipList').innerHTML = data.skips.map((k) => '<li class="item" data-id="' + esc(k.id) + '"><div class="emoji">✅</div><div><div class="t">' + esc(k.item) + '</div><div class="m">' + esc(k.reason || 'Skipped impulse buy') + (k.demo ? ' · sample' : '') + '</div></div><div class="amt" style="color:var(--saved)">+' + inr(k.amount) + '</div><button type="button" class="del del-skip" title="Remove" aria-label="Remove saved item">🗑️</button></li>').join('');

    $('demoBanner').classList.toggle('hidden', !data.demo);
    $('welcomeBanner').classList.toggle('hidden', !!data.onboarded || !!data.demo || data.expenses.length > 0 || data.skips.length > 0);
    renderHabits(s);
    $('personaChip').textContent = PERSONA_LABEL[data.settings.persona] || PERSONA_LABEL.parent;
    $('langSelect').value = data.settings.language;
    $('langSelect2').value = data.settings.language;
    document.querySelectorAll('.persona-opt').forEach((b) => {
      b.classList.toggle('on', b.dataset.persona === data.settings.persona);
      b.setAttribute('aria-pressed', String(b.dataset.persona === data.settings.persona));
    });
    document.body.classList.toggle('simple-mode', !!data.settings.simpleMode);
    $('simpleModeToggle').checked = !!data.settings.simpleMode;
    $('localOnlyToggle').checked = !!data.settings.localOnly;
    if (data.settings.localOnly) {
      $('micStatus').textContent = 'Local-only mode is on. Type your expense below; your entry stays in this browser.';
      $('engineBanner').classList.add('hidden');
    } else if ($('micStatus').dataset.localOnly === 'true') {
      $('micStatus').textContent = 'Tap and say it: "Swiggy pe 420 ka biryani, 50% off coupon se"';
    }
    $('micStatus').dataset.localOnly = String(!!data.settings.localOnly);
    if (window.PaisaI18n) window.PaisaI18n.setLanguage(data.settings.language);
  }

  function engineNote(engine, note, code) {
    if (engine === 'local') return 'Processed on this device';
    if (engine === 'sarvam') return 'Analysed by Sarvam LLM';
    if (code === 'rate_limited') return 'Offline roast engine (demo AI limit reached for now, try again later)';
    if (code === 'insufficient_quota_error') return 'Offline roast engine (Sarvam API: no credits available on this key)';
    return 'Offline roast engine' + (note ? ' (' + note + ')' : '');
  }

  async function refreshHealth() {
    try {
      const h = await api('/api/health');
      state.health = h;
      const banner = $('engineBanner');
      if (isLocalOnly()) {
        banner.classList.add('hidden');
        $('healthInfo').textContent = 'Local-only mode is on';
        return;
      }
      const le = h.sarvam.lastError;
      if (!h.sarvam.configured) {
        banner.textContent = '⚠️ SARVAM_API_KEY is not set on the server. Running with the built-in offline roast engine.';
        banner.classList.remove('hidden');
      } else if (le && le.code === 'insufficient_quota_error') {
        banner.textContent = '⚠️ Sarvam AI key has no credits right now, so roasts use the built-in offline engine. Add credits and everything switches back to Sarvam automatically.';
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
      $('healthInfo').textContent = 'Sarvam models: ' + Object.values(h.sarvam.models).join(' · ') + (h.sarvam.configured ? '' : ' · key missing');
    } catch (_) {}
  }

  // ------------------------------------------------------------------ audio
  let currentAudioUrl = null;
  let audioGeneration = 0;
  async function speak(text, btn, persona) {
    if (!text) return;
    const lang = settings().language || 'en-IN';
    if (isLocalOnly()) { browserSpeak(text, lang); return; }
    const audioRun = ++audioGeneration;
    const old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Loading voice…'; }
    try {
      const r = await api('/api/tts', { method: 'POST', body: { text, language: lang, persona: persona || settings().persona } });
      if (audioRun !== audioGeneration || isLocalOnly()) return;
      const player = $('player');
      if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
      const bin = atob(r.audio);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      currentAudioUrl = URL.createObjectURL(new Blob([bytes], { type: r.mime || 'audio/wav' }));
      player.src = currentAudioUrl;
      await player.play();
    } catch (e) {
      if (audioRun === audioGeneration) browserSpeak(text, lang);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = old; }
    }
  }

  function browserSpeak(text, lang) {
    if (!('speechSynthesis' in window)) { toast('Voice is not available on this device.'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANG_TTS[lang] || 'en-IN';
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang === u.lang) || voices.find((x) => x.lang && x.lang.startsWith(u.lang.slice(0, 2))) || voices.find((x) => /en-IN/i.test(x.lang));
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
    if (state.health && state.health.sarvam.lastError) toast('Sarvam voice unavailable right now, using device voice.');
  }

  // ------------------------------------------------------------------ translation
  async function localizeText(texts, lang) {
    if (!lang || lang === 'en-IN') return texts;
    if (isLocalOnly()) return texts;
    try {
      const r = await api('/api/translate', { method: 'POST', body: { texts, target: lang, source: 'en-IN' } });
      return r.translations;
    } catch (e) {
      toast('Translation unavailable, showing English.');
      return texts;
    }
  }

  // ------------------------------------------------------------------ logging
  function showExpense(resp) {
    const e = resp.expense;
    state.lastExpense = e;
    $('roastCard').classList.remove('hidden');
    const badge = $('roastBadge');
    badge.textContent = VERDICT_LABEL[e.verdict] || e.verdict;
    badge.className = 'badge ' + e.verdict;
    $('roastMeta').textContent = (PERSONA_LABEL[resp.persona] || '').replace(/^\S+\s/, '') + ' · ' + (e.source === 'voice' ? 'voice' : e.source === 'sms' ? 'UPI SMS' : 'typed');
    $('roastAmount').textContent = inr(e.amount) + ' · ' + (e.merchant && e.merchant !== 'Unknown' ? e.merchant : e.item || '') + (e.category ? ' · ' + e.category : '');
    $('roastText').textContent = '“' + (e.roastLocal || e.roast) + '”';
    $('roastTip').textContent = e.tipLocal || e.tip || '';
    $('roastTip').classList.toggle('hidden', !(e.tipLocal || e.tip));
    document.querySelectorAll('.tag-btn').forEach((b) => b.classList.toggle('on', b.dataset.verdict === e.verdict));
    $('roastEngine').textContent = engineNote(resp.engine, resp.engineNote, resp.engineCode) + (resp.localization && !resp.localization.ok ? ' · translation unavailable' : '');
    announce('roastLive', $('roastAmount').textContent + '. ' + $('roastText').textContent + ' ' + $('roastTip').textContent);
    $('roastCard').scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    speak(e.roastLocal || e.roast, $('playRoastBtn'), resp.persona);
  }

  async function logExpense(text, source) {
    text = String(text || '').trim();
    if (!text) { toast('Tell me what you spent first.'); return; }
    const recurring = $('logRecurring').checked;
    const generation = dataGeneration;
    toast('Logging…', 10000);
    try {
      const resp = await api('/api/log-expense', { method: 'POST', body: { text, source, persona: settings().persona, language: settings().language, context: aiContext() } });
      if (generation !== dataGeneration) return;
      const d = loadLocal();
      resp.expense.recurring = recurring;
      d.expenses.push(resp.expense);
      if (recurring) $('logRecurring').checked = false;
      saveLocal(d);
      refresh();
      showExpense(resp);
      showUndo(resp.expense);
      refreshHealth();
    } catch (e) {
      toast(e.message, 4000);
    }
  }

  // ------------------------------------------------------------------ voice
  function pickMime() {
    const c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (const m of c) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
    return '';
  }

  async function startRecording() {
    if (isLocalOnly()) {
      toast('Local-only mode is on. Type your expense below; your entry stays in this browser.', 4500);
      selectTab('text');
      $('textInput').focus();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      return startBrowserRecognition();
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      toast('Microphone permission denied. You can type the expense instead.');
      return;
    }
    const mime = pickMime();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = [];
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      $('micBtn').classList.remove('recording');
      const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
      state.recording = null;
      if (blob.size < 800) { $('micStatus').textContent = 'Too short. Tap and speak again.'; return; }
      $('micStatus').textContent = 'Transcribing with Sarvam…';
      try {
        const fd = new FormData();
        const ext = /mp4/.test(blob.type) ? 'mp4' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
        fd.append('file', blob, 'voice.' + ext);
        const generation = dataGeneration;
        const r = await api('/api/stt', { method: 'POST', body: fd });
        if (generation !== dataGeneration) return;
        $('voiceText').value = r.transcript;
        $('micStatus').textContent = 'Heard: "' + r.transcript + '" (' + (r.language_code || 'auto') + ')';
        await logExpense(r.transcript, 'voice');
      } catch (e) {
        $('micStatus').textContent = 'Voice failed: ' + e.message + ' Type it below instead.';
        refreshHealth();
      }
    };
    if (isLocalOnly()) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    rec.stream = stream;
    rec.start();
    state.recording = rec;
    $('micBtn').classList.add('recording');
    $('micStatus').textContent = 'Listening… tap again to stop';
    setTimeout(() => { if (state.recording === rec && rec.state === 'recording') rec.stop(); }, 20000);
  }

  function startBrowserRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('Voice recording is not supported in this browser. Please type it.'); return; }
    const rec = new SR();
    rec.lang = LANG_TTS[settings().language] || 'en-IN';
    rec.onresult = (ev) => { const t = ev.results[0][0].transcript; $('voiceText').value = t; logExpense(t, 'voice'); };
    rec.onerror = () => { $('micBtn').classList.remove('recording'); toast('Could not hear you. Try again.'); };
    rec.onend = () => $('micBtn').classList.remove('recording');
    rec.start();
    $('micBtn').classList.add('recording');
  }

  // ------------------------------------------------------------------ should I buy
  function showCheck(resp) {
    const c = resp.check;
    state.lastCheck = c;
    $('buyResult').classList.remove('hidden');
    $('buyBadge').textContent = c.decision;
    $('buyBadge').className = 'badge big-badge ' + c.decision;
    const parts = [inr(c.price) + ' · ' + c.item, c.pctRemaining + '% of remaining budget'];
    if (c.daysOfBudget != null) parts.push(c.daysOfBudget + ' day' + (c.daysOfBudget === 1 ? '' : 's') + ' of daily budget');
    $('buyMeta').textContent = parts.join(' · ');
    $('buyRoast').textContent = '“' + (c.roastLocal || c.roast) + '”';
    $('buyTip').textContent = c.tipLocal || c.tip || '';
    $('buyAlt').textContent = (c.alternativeLocal || c.alternative) ? '↔️ ' + (c.alternativeLocal || c.alternative) : '';
    ['skippedBtn', 'coolOffBtn', 'boughtBtn'].forEach((id) => { $(id).disabled = false; });
    c.decisionMade = null;
    $('skippedBtn').textContent = 'Skipped it — Add to Saved 🎉';
    $('coolOffBtn').textContent = 'Cool Off for 24h ⏳';
    $('buyEngine').textContent = engineNote(resp.engine, resp.engineNote, resp.engineCode);
    announce('roastLive', $('buyBadge').textContent + '. ' + $('buyMeta').textContent + '. ' + $('buyRoast').textContent);
    $('buyResult').scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    speak(c.roastLocal || c.roast, $('playBuyBtn'), c.persona);
  }

  // ------------------------------------------------------------------ share card
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    const out = lines.slice(0, maxLines || lines.length);
    if (maxLines && lines.length > maxLines) out[maxLines - 1] = out[maxLines - 1].replace(/\s*\S*$/, '') + '…';
    out.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
    return y + out.length * lineHeight;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawShareCard(card) {
    const canvas = $('shareCanvas');
    const ctx = canvas.getContext('2d');
    const W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    ctx.fillStyle = '#FAF9F6'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#15803D'; ctx.fillRect(0, 0, W, 16);

    const F = 'Inter, "Noto Sans Devanagari", "Noto Sans", Arial, sans-serif';
    // header
    ctx.fillStyle = '#ECFDF5'; roundRect(ctx, 80, 80, 96, 96, 28); ctx.fill();
    ctx.font = '60px ' + F; ctx.textAlign = 'center'; ctx.fillText('🔥', 128, 150);
    ctx.textAlign = 'left'; ctx.fillStyle = '#1C1917'; ctx.font = '800 64px ' + F; ctx.fillText('PaisaRoast', 200, 150);
    ctx.fillStyle = '#57534E'; ctx.font = '500 30px ' + F; ctx.fillText('Track. Get roasted. Save more.', 202, 190);

    // badge
    const colors = { 'OFFER TRAP': '#C2410C', NEED: '#15803D', WANT: '#B45309', 'SMART SKIP': '#15803D', SKIP: '#C2410C', BUY: '#15803D' };
    ctx.font = '900 44px ' + F;
    const bw = ctx.measureText(card.badge).width + 70;
    ctx.fillStyle = colors[card.badge] || '#15803D';
    roundRect(ctx, 80, 260, bw, 86, 22); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(card.badge, 115, 320);

    // amount
    ctx.fillStyle = '#1C1917'; ctx.font = '900 150px ' + F;
    ctx.fillText((card.saved ? '+' : '') + inr(card.amount), 80, 520);
    ctx.fillStyle = '#57534E'; ctx.font = '600 46px ' + F;
    wrapText(ctx, card.title, 80, 590, W - 160, 56, 2);

    // quote box
    ctx.fillStyle = '#FFFFFF'; roundRect(ctx, 80, 680, W - 160, 420, 36); ctx.fill(); ctx.strokeStyle = '#E7E5E4'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#C2410C'; ctx.font = '900 150px Georgia, serif'; ctx.fillText('“', 110, 810);
    ctx.fillStyle = '#1C1917'; ctx.font = '700 50px ' + F;
    wrapText(ctx, card.quote, 130, 870, W - 260, 66, 5);
    ctx.fillStyle = '#57534E'; ctx.font = '600 32px ' + F; ctx.textAlign = 'right';
    ctx.fillText('— ' + card.persona, W - 120, 1064); ctx.textAlign = 'left';

    // stats strip
    if (state.data) {
      const s = state.data.summary;
      ctx.fillStyle = '#ECFDF5'; roundRect(ctx, 80, 1130, W - 160, 90, 24); ctx.fill();
      ctx.fillStyle = '#166534'; ctx.font = '600 32px ' + F;
      ctx.fillText('💰 Money saved this month: ' + inr(s.savedMonth), 110, 1187);
      ctx.textAlign = 'right'; ctx.fillText('Left: ' + inr(s.remainingMonth), W - 110, 1187); ctx.textAlign = 'left';
    }

    // footer
    ctx.fillStyle = '#15803D'; ctx.font = '800 36px ' + F;
    ctx.fillText('#PaisaRoast  #SarvamAI', 80, 1290);
    ctx.fillStyle = '#57534E'; ctx.font = '500 28px ' + F; ctx.textAlign = 'right';
    ctx.fillText('Built with Sarvam AI', W - 80, 1290); ctx.textAlign = 'left';
  }

  function openShare(card) {
    state.shareTarget = card;
    drawShareCard(card);
    $('shareModal').classList.remove('hidden');
  }

  function canvasBlob() {
    return new Promise((resolve) => $('shareCanvas').toBlob(resolve, 'image/png'));
  }


  // ------------------------------------------------------------------ mobile install
  // Android / desktop Chrome fires beforeinstallprompt; we show our own Install App button.
  // iPhone / iPad Safari has no install prompt, so it gets a one-line Add to Home Screen tip.
  let deferredInstall = null;
  const INSTALL_TIP_KEY = 'paisaroast.installTipDismissed';
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function isIOS() {
    const ua = navigator.userAgent || '';
    return /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }
  function tipDismissed() { try { return localStorage.getItem(INSTALL_TIP_KEY) === '1'; } catch (_) { return false; } }
  function showInstallUI(on) {
    $('installBanner').classList.toggle('hidden', !on);
  }
  async function promptInstall() {
    if (!deferredInstall) return;
    const ev = deferredInstall;
    deferredInstall = null;
    showInstallUI(false);
    try { ev.prompt(); await ev.userChoice; } catch (_) {}
  }
  function setupInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstall = e;
      if (!isStandalone()) showInstallUI(true);
    });
    window.addEventListener('appinstalled', () => { deferredInstall = null; showInstallUI(false); $('iosInstallTip').classList.add('hidden'); });
    $('installBannerBtn').addEventListener('click', promptInstall);
    $('iosInstallClose').addEventListener('click', () => {
      $('iosInstallTip').classList.add('hidden');
      try { localStorage.setItem(INSTALL_TIP_KEY, '1'); } catch (_) {}
    });
    if (isIOS() && !isStandalone() && !tipDismissed()) $('iosInstallTip').classList.remove('hidden');
  }

  // ------------------------------------------------------------------ shared UPI SMS (Web Share Target)
  function selectTab(name) {
    document.querySelectorAll('.tab').forEach((x) => {
      const active = x.dataset.tab === name;
      x.classList.toggle('active', active);
      x.setAttribute('aria-selected', String(active));
      x.tabIndex = active ? 0 : -1;
    });
    ['voice', 'text', 'sms'].forEach((k) => $('panel-' + k).classList.toggle('hidden', k !== name));
  }
  function looksLikeSms(text) {
    return /\b(debited|credited|spent|withdrawn|txn|upi|vpa|a\/c|acct|account|imps|neft|card|paid to|sent)\b/i.test(text) || /@[a-z]{2,}/i.test(text);
  }
  // Reads ?shared_text= / ?shared_title= / ?shared_url= (or ?text= / ?title=) and pre-fills the matching input.
  // Nothing is logged until the user checks it and taps log.
  function handleSharedText() {
    const q = new URLSearchParams(location.search);
    const parts = [q.get('shared_title') || q.get('title'), q.get('shared_text') || q.get('text'), q.get('shared_url') || q.get('url')]
      .map((s) => (s || '').trim()).filter(Boolean);
    const shared = [...new Set(parts)].join(' ').replace(/\s+/g, ' ').trim().slice(0, 1000);
    if (!shared) return false;
    ['shared_title', 'shared_text', 'shared_url', 'title', 'text', 'url'].forEach((k) => q.delete(k));
    const rest = q.toString();
    try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); } catch (_) {}
    if (looksLikeSms(shared)) {
      selectTab('sms');
      $('smsInput').value = shared;
      $('smsInput').dispatchEvent(new Event('input'));
      $('smsInput').focus();
    } else {
      selectTab('text');
      $('textInput').value = shared;
      $('textInput').focus();
    }
    toast('Shared message added. Check it and tap log.', 3500);
    const card = $('quickLog').closest('.card');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }

  // ------------------------------------------------------------------ money habits
  let dataGeneration = 0;
  let editingExpenseId = null;
  let editReturnFocus = null;
  let showAllExpenses = false;

  const expenseName = (e) => String(e.merchant && e.merchant !== 'Unknown' ? e.merchant : (e.item || 'Expense'));
  const clampPct = (n) => Math.min(100, Math.max(0, Number(n) || 0));

  function savingStreak(saved) {
    const days = new Set(saved.map((k) => String(k.date || '').slice(0, 10)));
    let day = istToday();
    if (!days.has(day)) day = shiftDay(day, -1);
    let count = 0;
    while (days.has(day)) { count++; day = shiftDay(day, -1); }
    return count;
  }

  // Repeated payments for the same subscription in later months count only once.
  function recurringKey(e) {
    return expenseName(e).trim().toLowerCase() + '|' + String(e.category || 'Other').trim().toLowerCase();
  }
  function recurringItems(d) {
    const groups = new Map();
    for (const e of [...d.expenses].sort(byDateDesc)) {
      if (!e.recurring) continue;
      const key = recurringKey(e);
      const month = String(e.date || '').slice(0, 7);
      if (!groups.has(key)) groups.set(key, { month, items: [] });
      const g = groups.get(key);
      if (g.month === month) g.items.push(e);
    }
    return [...groups.values()].flatMap((g) => g.items);
  }

  function countdownText(readyAt) {
    const left = Number(readyAt) - Date.now();
    if (!(left > 0)) return 'Ready to decide';
    const minutes = Math.floor(left / 60000);
    if (minutes < 1) return 'Less than 1m left';
    return Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm left';
  }

  function updateCountdowns() {
    document.querySelectorAll('[data-ready-at]').forEach((el) => {
      const text = countdownText(el.getAttribute('data-ready-at'));
      el.textContent = text;
      el.classList.toggle('ready', text === 'Ready to decide');
    });
  }

  function setProgress(id, fillId, value) {
    const pct = clampPct(value);
    $(fillId).style.width = pct + '%';
    $(id).setAttribute('aria-valuenow', String(Math.round(pct)));
  }

  function categoryHtml(entries, total) {
    if (!entries.length) return '<p class="empty">No spending yet this month.</p>';
    const max = Math.max(...entries.map((c) => c[1]), 1);
    return entries.map(([k, val]) =>
      '<div class="cat"><span>' + (CAT_EMOJI[k] || '💸') + ' ' + esc(k) + '</span><div class="track"><div class="fill" style="width:' + (val / max) * 100 + '%"></div></div><b>' + inr(val) +
      (total > 0 ? ' <small class="muted">' + Math.round(val / total * 100) + '%</small>' : '') + '</b></div>').join('');
  }

  function buildNudges(d, s, recurring, streak) {
    const nudges = [];
    const today = s.today;
    const start = shiftDay(today, -6);
    const week = d.expenses.filter((e) => {
      const day = String(e.date || '').slice(0, 10);
      return day >= start && day <= today;
    });
    const cats = new Map();
    for (const e of week) {
      const k = e.category || 'Other';
      const c = cats.get(k) || { amount: 0, count: 0 };
      c.amount += Number(e.amount) || 0;
      c.count++;
      cats.set(k, c);
    }
    const top = [...cats.entries()].sort((a, b) => b[1].amount - a[1].amount || a[0].localeCompare(b[0]))[0];

    if (s.spentMonth > s.monthlyBudget) {
      nudges.push({ icon: '⚠️', text: 'You are ' + inr(s.spentMonth - s.monthlyBudget) + ' over this month’s budget. Consider limiting non-essential spending for the remaining ' + s.daysLeft + ' day' + (s.daysLeft === 1 ? '' : 's') + '.' });
    } else if (s.monthlyBudget > 0 && s.spentMonth >= s.monthlyBudget * 0.8) {
      nudges.push({ icon: '⚠️', text: 'You have used ' + Math.round(s.spentMonth / s.monthlyBudget * 100) + '% of your monthly budget, with ' + inr(s.remainingMonth) + ' left.' });
    }

    if (top) {
      const [name, c] = top;
      let text = name + ' is your top spending category over the last 7 days: ' + inr(c.amount) + ' across ' + c.count + ' expense' + (c.count === 1 ? '' : 's') + '.';
      const discretionary = week.filter((e) => (e.category || 'Other') === name && e.verdict !== 'NEED');
      if (discretionary.length) text += ' Cutting a quarter of the non-essential spending here could free up about ' + inr(sumAmt(discretionary) * 0.25) + ' per week.';
      nudges.push({ icon: CAT_EMOJI[name] || '📊', text });
    }

    const late = week.filter((e) => {
      const m = String(e.date || '').match(/T(\d{2}):/);
      if (!m || e.verdict === 'NEED') return false;
      const h = Number(m[1]);
      return h >= 21 || h < 5;
    });
    if (late.length) {
      nudges.push({ icon: '🌙', text: late.length + ' non-essential expense' + (late.length === 1 ? '' : 's') + ' worth ' + inr(sumAmt(late)) + ' happened late at night (between 9 PM and 5 AM IST) in the last 7 days. Try parking your next late-night purchase in the Cooling-Off Vault.' });
    }

    if (recurring.length) {
      const monthly = sumAmt(recurring);
      const largest = [...recurring].sort((a, b) => Number(b.amount) - Number(a.amount))[0];
      nudges.push({ icon: '🔁', text: 'Recurring payments add up to ' + inr(monthly) + '/month, or ' + inr(monthly * 12) + '/year. The largest is ' + expenseName(largest) + ' at ' + inr(largest.amount) + '/month. Review any subscription you no longer use.' });
    }

    if (d.coolingOff.length) {
      const ready = d.coolingOff.filter((c) => Number(c.readyAt) <= Date.now());
      if (ready.length) {
        nudges.push({ icon: '⏳', text: ready.length + ' cooling-off item' + (ready.length === 1 ? ' is' : 's are') + ' ready for a decision (' + inr(sumAmt(ready)) + '). Do you still need ' + (ready.length === 1 ? 'it' : 'them') + '?' });
      } else {
        nudges.push({ icon: '⏳', text: 'You paused ' + inr(sumAmt(d.coolingOff)) + ' of purchases. Wait for the 24-hour timer before deciding.' });
      }
    }

    if (streak > 0) {
      const remaining = Math.max(0, d.settings.savingsGoal - s.savedTotal);
      nudges.push({ icon: '🔥', text: streak + '-day saving streak! You have avoided ' + inr(s.savedTotal) + ' of purchases in total. ' +
        (remaining > 0 ? inr(remaining) + ' to go for ' + d.settings.savingsGoalName + '.' : 'You have reached your ' + d.settings.savingsGoalName + ' target.') });
    } else if (d.savedItems.length) {
      nudges.push({ icon: '🌱', text: 'You have saved ' + inr(s.savedTotal) + ' by skipping purchases before. Skipping one unnecessary purchase today starts a new saving streak.' });
    }

    if (!nudges.length) {
      nudges.push({ icon: '🌱', text: 'Log a few expenses or skip an impulse purchase. Your personal spending patterns will appear here.' });
    }
    return nudges;
  }

  function renderHabits(s) {
    const d = loadLocal();
    const daily = Math.max(0, (s.monthlyBudget - s.spentMonth) / s.daysLeft);
    const streak = savingStreak(d.savedItems);
    $('habitDaily').textContent = inr(daily);
    $('habitDays').textContent = 'Remaining budget ÷ ' + s.daysLeft + ' day' + (s.daysLeft === 1 ? '' : 's') + ' left, including today';
    $('habitSaved').textContent = inr(s.savedTotal);
    $('habitStreak').textContent = '🔥 ' + streak + '-day saving streak';
    $('habitBudgetText').textContent = inr(s.spentMonth) + ' / ' + inr(s.monthlyBudget);
    setProgress('habitBudgetProgress', 'habitBudgetFill', s.monthlyBudget > 0 ? s.spentMonth / s.monthlyBudget * 100 : 0);
    $('habitBudgetProgress').classList.toggle('over', s.spentMonth > s.monthlyBudget);
    $('habitGoalTitle').textContent = '🎯 ' + d.settings.savingsGoalName;
    $('habitGoalText').textContent = inr(s.savedTotal) + ' / ' + inr(d.settings.savingsGoal);
    setProgress('habitGoalProgress', 'habitGoalFill', d.settings.savingsGoal > 0 ? s.savedTotal / d.settings.savingsGoal * 100 : 0);
    $('habitCategories').innerHTML = categoryHtml(Object.entries(s.byCategory), s.spentMonth);

    $('coolingCount').textContent = d.coolingOff.length ? d.coolingOff.length + ' parked · ' + inr(sumAmt(d.coolingOff)) : '';
    $('coolingList').innerHTML = d.coolingOff.length ? [...d.coolingOff].sort((a, b) => a.readyAt - b.readyAt).map((c) =>
      '<li class="habit-item" data-id="' + esc(c.id) + '"><div class="habit-item-head"><div><div class="t">' + esc(c.item) + '</div>' +
      (c.reason ? '<div class="m">' + esc(c.reason) + '</div>' : '') + '</div><b>' + inr(c.amount) + '</b></div>' +
      '<span class="countdown" data-ready-at="' + esc(c.readyAt) + '">' + esc(countdownText(c.readyAt)) + '</span>' +
      '<div class="habit-item-actions"><button type="button" class="small-btn good" data-cool="drop">Dropped it (Saved!)</button>' +
      '<button type="button" class="small-btn" data-cool="buy">Bought it</button><button type="button" class="small-btn" data-cool="remove">Remove</button></div></li>'
    ).join('') : '<li class="empty">Nothing parked. Use “Cool Off for 24h” after checking a purchase.</li>';
    updateCountdowns();

    const recurring = recurringItems(d);
    const monthly = r2(sumAmt(recurring));
    $('recurringMonthly').textContent = inr(monthly) + '/mo';
    $('recurringAnnual').textContent = inr(monthly * 12) + '/yr';
    $('recurringCount').textContent = recurring.length ? recurring.length + ' active' : '';
    $('recurringList').innerHTML = recurring.length ? [...recurring].sort((a, b) => Number(b.amount) - Number(a.amount)).map((e) =>
      '<li class="habit-item" data-id="' + esc(e.id) + '"><div class="habit-item-head"><div><div class="t">' + esc(expenseName(e)) + '</div><div class="m">' +
      esc(e.category || 'Other') + ' · ' + inr(Number(e.amount) * 12) + '/yr</div></div><b>' + inr(e.amount) + '/mo</b></div>' +
      '<div class="habit-item-actions"><button type="button" class="small-btn" data-recurring="edit">Edit</button><button type="button" class="small-btn" data-recurring="stop">Stop tracking</button></div></li>'
    ).join('') : '<li class="empty">No recurring expenses marked yet.</li>';

    $('nudgeList').innerHTML = buildNudges(d, s, recurring, streak).map((n) =>
      '<li><span aria-hidden="true">' + n.icon + '</span><p>' + esc(n.text) + '</p></li>').join('');

    $('showAllExpenses').classList.toggle('hidden', d.expenses.length <= 60);
    $('showAllExpenses').textContent = showAllExpenses ? 'Show recent 60' : 'Show all ' + d.expenses.length + ' expenses';
  }

  function addSaved(d, item, amount, reason) {
    d.savedItems.push({ id: uid(), date: istStamp(), item: String(item || 'Impulse buy').slice(0, 120), amount: r2(amount), reason: String(reason || '').slice(0, 200) });
    d.onboarded = true;
  }

  function lockDecision() {
    ['skippedBtn', 'coolOffBtn', 'boughtBtn'].forEach((id) => { $(id).disabled = true; });
  }

  function closeHabitsForm() {
    $('habitsForm').classList.add('hidden');
    $('editHabitsBtn').setAttribute('aria-expanded', 'false');
  }

  function openEditExpense(id) {
    const e = loadLocal().expenses.find((x) => String(x.id) === String(id));
    if (!e) return;
    editingExpenseId = e.id;
    editReturnFocus = document.activeElement;
    $('editExpenseItem').value = expenseName(e);
    $('editExpenseAmount').value = e.amount;
    const cats = Object.keys(CAT_EMOJI);
    const current = e.category || 'Other';
    if (!cats.includes(current)) cats.push(current);
    $('editExpenseCategory').innerHTML = cats.map((c) => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('');
    $('editExpenseCategory').value = current;
    $('editExpenseRecurring').checked = !!e.recurring;
    $('editExpenseModal').classList.remove('hidden');
    $('editExpenseItem').focus();
  }

  function closeEditExpense() {
    $('editExpenseModal').classList.add('hidden');
    editingExpenseId = null;
    if (editReturnFocus && document.contains(editReturnFocus)) editReturnFocus.focus({ preventScroll: true });
    editReturnFocus = null;
  }

  function downloadFile(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function csvCell(value) {
    let v = value == null ? '' : String(value);
    // Prevent spreadsheet programs from treating user-entered text as a formula.
    if (typeof value !== 'number' && /^[\s]*[=+\-@\t\r\n]/.test(v)) v = "'" + v;
    return '"' + v.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    const d = loadLocal();
    const rows = [['Date (IST)', 'Item', 'Description', 'Amount (INR)', 'Category', 'Verdict', 'Monthly Recurring', 'Source', 'Note', 'Sample Data']];
    for (const e of [...d.expenses].sort(byDateDesc)) {
      rows.push([e.date, expenseName(e), e.item || '', Number(e.amount), e.category || 'Other', e.verdict || '', e.recurring ? 'Yes' : 'No', e.source || '', e.note || '', e.demo ? 'Yes' : 'No']);
    }
    downloadFile('paisaroast-expenses-' + istToday() + '.csv', '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n', 'text/csv;charset=utf-8');
    toast('Expenses exported as CSV');
  }

  function exportJson() {
    const backup = { app: 'PaisaRoast', exportedAt: new Date().toISOString(), storageKey: STORE_KEY, data: loadLocal() };
    downloadFile('paisaroast-backup-' + istToday() + '.json', JSON.stringify(backup, null, 2), 'application/json');
    toast('Full backup exported as JSON');
  }

  function stopAudio() {
    audioGeneration++;
    try {
      const p = $('player');
      p.pause();
      p.removeAttribute('src');
      p.load();
    } catch (_) {}
    if (currentAudioUrl) { URL.revokeObjectURL(currentAudioUrl); currentAudioUrl = null; }
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (_) {}
  }

  function wipeAllData() {
    const wipeLang = loadLocal().settings.language;
    const wipeQuestion = wipeLang === 'mr-IN'
      ? 'डिव्हाइसवरील सर्व डेटा हटवायचा? या ब्राउझरमधील तुमचे खर्च, बचत, थांबवलेल्या खरेदी आणि सेटिंग्ज कायमचे हटवले जातील. प्रत ठेवायची असल्यास आधी बॅकअप डाउनलोड करा.'
      : wipeLang === 'hi-IN'
        ? 'डिवाइस का सारा डेटा हटाएँ? इस ब्राउज़र से आपके खर्च, बचत, रोकी गई खरीदारियाँ और सेटिंग्स हमेशा के लिए हट जाएँगी। कॉपी रखनी हो तो पहले बैकअप डाउनलोड करें।'
        : 'Wipe all local data? This permanently deletes your expenses, savings, cooling-off items and settings from this browser. Export a backup first if you want to keep a copy.';
    if (!confirm(wipeQuestion)) return;
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (_) {
      try { localStorage.removeItem(STORE_KEY); localStorage.removeItem(INSTALL_TIP_KEY); localStorage.removeItem('pr_seen'); } catch (__) {}
    }
    memoryStore = null;
    resetTransientUI();
    refresh();
    toast('All local data wiped');
  }

  function resetTransientUI() {
    dataGeneration++;
    hideToast();
    state.lastExpense = null;
    state.lastCheck = null;
    state.shareTarget = null;
    if (state.recording) {
      try {
        if (state.recording.stream) state.recording.onstop = null;
        const rec = state.recording;
        if (rec.stream) {
          rec.stream.getTracks().forEach((t) => t.stop());
          rec.stop();
        } else if (rec.abort) rec.abort();
      } catch (_) {}
      state.recording = null;
      $('micBtn').classList.remove('recording');
    }
    stopAudio();
    ['roastCard', 'buyResult', 'settingsSheet', 'shareModal', 'editExpenseModal', 'smsPreview', 'demoBanner'].forEach((id) => $(id).classList.add('hidden'));
    editingExpenseId = null;
    editReturnFocus = null;
    showAllExpenses = false;
    closeHabitsForm();
    ['voiceText', 'textInput', 'smsInput', 'buyItem', 'buyPrice', 'buyReason', 'habitBudget', 'habitGoalName', 'habitGoalTarget', 'budgetInput',
      'editExpenseItem', 'editExpenseAmount'].forEach((id) => { $(id).value = ''; });
    ['roastAmount', 'roastText', 'roastTip', 'roastMeta', 'roastEngine', 'buyMeta', 'buyRoast', 'buyTip', 'buyAlt', 'buyEngine', 'smsPreview'].forEach((id) => { $(id).textContent = ''; });
    $('logRecurring').checked = false;
    $('editExpenseRecurring').checked = false;
    const canvas = $('shareCanvas');
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    selectTab('voice');
    if (typeof resetPendingPersona === 'function') resetPendingPersona();
  }

  let resetPendingPersona = null;

  function bindHabits() {
    $('editHabitsBtn').addEventListener('click', () => {
      const st = loadLocal().settings;
      $('habitBudget').value = st.monthlyBudget;
      $('habitGoalName').value = st.savingsGoalName;
      $('habitGoalTarget').value = st.savingsGoal;
      $('habitsForm').classList.remove('hidden');
      $('editHabitsBtn').setAttribute('aria-expanded', 'true');
      $('habitBudget').focus();
    });
    $('cancelHabitsBtn').addEventListener('click', closeHabitsForm);
    $('habitsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const budget = Number($('habitBudget').value);
      const target = Number($('habitGoalTarget').value);
      const name = $('habitGoalName').value.trim().slice(0, 60);
      if (!Number.isFinite(budget) || budget < 0.01 || budget > 1e9) { toast('Monthly budget must be a positive number.'); return; }
      if (!name) { toast('Enter a name for your savings goal.'); return; }
      if (!Number.isFinite(target) || target < 0.01 || target > 1e9) { toast('Savings target must be a positive number.'); return; }
      const d = loadLocal();
      d.settings.monthlyBudget = r2(budget);
      d.settings.savingsGoalName = name;
      d.settings.savingsGoal = r2(target);
      d.onboarded = true;
      saveLocal(d);
      closeHabitsForm();
      refresh();
      toast(memoryStore ? 'Browser storage is unavailable; changes are only kept until you close this page.' : 'Budget and savings goal saved');
    });

    $('coolOffBtn').addEventListener('click', () => {
      const c = state.lastCheck;
      if (!c || $('coolOffBtn').disabled) return;
      const d = loadLocal();
      const now = Date.now();
      c.decisionMade = 'cooling';
      d.coolingOff.push({
        id: uid(), item: String(c.item || 'Impulse buy').slice(0, 120), amount: r2(c.price),
        reason: String(c.reason || '').slice(0, 200), category: String(c.category || guessLocalCategory(c.item)),
        createdAt: now, readyAt: now + 24 * 60 * 60 * 1000, date: istStamp()
      });
      d.onboarded = true;
      saveLocal(d);
      lockDecision();
      $('coolOffBtn').textContent = '⏳ Parked for 24 hours';
      refresh();
      toast('Parked in the Cooling-Off Vault. Decide again in 24 hours ⏳');
    });

    $('coolingList').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-cool]');
      const li = ev.target.closest('[data-id]');
      if (!btn || !li) return;
      const d = loadLocal();
      const c = d.coolingOff.find((x) => String(x.id) === li.dataset.id);
      if (!c) return;
      const action = btn.dataset.cool;
      d.coolingOff = d.coolingOff.filter((x) => x.id !== c.id);
      if (action === 'drop') {
        addSaved(d, c.item, c.amount, c.reason || 'Dropped after cooling off');
      } else if (action === 'buy') {
        d.expenses.push({
          id: uid(), date: istStamp(), amount: r2(c.amount), merchant: c.item, item: c.item,
          category: c.category || 'Other', verdict: 'WANT', roast: 'You took time to think before buying ' + c.item + '.',
          tip: 'Keep checking your remaining budget before your next purchase.', note: c.reason || '',
          source: 'text', persona: d.settings.persona, engine: 'offline', recurring: false
        });
      } else if (action !== 'remove') return;
      saveLocal(d);
      refresh();
      if (action === 'buy') { showUndo(d.expenses[d.expenses.length - 1]); return; }
      toast(action === 'drop' ? '🎉 ' + inr(c.amount) + ' added to Money Saved' : action === 'buy' ? 'Purchase added to your expenses' : 'Removed from the Cooling-Off Vault');
    });

    $('recurringList').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-recurring]');
      const li = ev.target.closest('[data-id]');
      if (!btn || !li) return;
      const d = loadLocal();
      const e = d.expenses.find((x) => String(x.id) === li.dataset.id);
      if (!e) return;
      if (btn.dataset.recurring === 'edit') { openEditExpense(e.id); return; }
      const key = recurringKey(e);
      d.expenses.forEach((x) => { if (x.recurring && recurringKey(x) === key) x.recurring = false; });
      saveLocal(d);
      refresh();
      toast('Stopped tracking this recurring expense');
    });

    $('editExpenseForm').addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (editingExpenseId == null) return;
      const item = $('editExpenseItem').value.trim().slice(0, 120);
      const amount = Number($('editExpenseAmount').value);
      const category = $('editExpenseCategory').value;
      if (!item) { toast('Enter an item name.'); return; }
      if (!Number.isFinite(amount) || amount < 0.01 || amount > 1e9) { toast('Amount must be a positive number.'); return; }
      const d = loadLocal();
      const e = d.expenses.find((x) => x.id === editingExpenseId);
      if (!e) { closeEditExpense(); refresh(); toast('This expense no longer exists.'); return; }
      if (item !== expenseName(e)) { e.item = item; e.merchant = item; }
      e.amount = r2(amount);
      e.category = category || 'Other';
      e.recurring = $('editExpenseRecurring').checked;
      saveLocal(d);
      if (state.lastExpense && state.lastExpense.id === e.id) {
        state.lastExpense = { ...state.lastExpense, ...e };
        $('roastAmount').textContent = inr(e.amount) + ' · ' + expenseName(e) + ' · ' + e.category;
      }
      closeEditExpense();
      refresh();
      toast('Expense updated');
    });
    $('closeEditExpense').addEventListener('click', closeEditExpense);
    $('cancelEditExpense').addEventListener('click', closeEditExpense);
    $('editExpenseModal').addEventListener('click', (e) => { if (e.target === $('editExpenseModal')) closeEditExpense(); });
    document.addEventListener('keydown', (e) => {
      if ($('editExpenseModal').classList.contains('hidden')) return;
      if (e.key === 'Escape') { closeEditExpense(); return; }
      if (e.key === 'Tab') {
        const focusable = [...$('editExpenseModal').querySelectorAll('button, input, select')].filter((el) => !el.disabled);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    $('showAllExpenses').addEventListener('click', () => { showAllExpenses = !showAllExpenses; refresh(); });
    $('exportCsvBtn').addEventListener('click', exportCsv);
    $('exportJsonBtn').addEventListener('click', exportJson);
    $('wipeDataBtn').addEventListener('click', wipeAllData);

    let lastDay = istToday();
    setInterval(() => {
      if (!state.data) return;
      updateCountdowns();
      const today = istToday();
      if (today !== lastDay) { lastDay = today; refresh(); }
    }, 15000);
  }

  function guessLocalCategory(text) {
    const rules = [
      ['Food Delivery', /swiggy|zomato/i], ['Groceries', /grocer|blinkit|zepto|dmart/i],
      ['Transport', /uber|ola|auto|metro|petrol/i], ['Entertainment', /netflix|spotify|movie|game|hotstar/i],
      ['Bills & Recharge', /recharge|bill|airtel|jio/i], ['Health', /medicine|gym|pharmacy/i],
      ['Travel', /flight|hotel|trip|travel/i], ['Education', /course|book/i],
      ['Dining Out', /coffee|chai|cafe|restaurant|pizza/i]
    ];
    for (const [cat, re] of rules) if (re.test(String(text || ''))) return cat;
    return 'Shopping';
  }

  function scrollBehavior() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }

  function validateBackup(input) {
    const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
    const fail = () => { throw new Error('Invalid backup'); };
    if (!isObj(input)) fail();
    let raw = input;
    if ('data' in input || 'app' in input) {
      if (input.app !== 'PaisaRoast' || !isObj(input.data)) fail();
      if (input.storageKey && input.storageKey !== STORE_KEY) fail();
      raw = input.data;
    }
    if (!isObj(raw) || !isObj(raw.settings) || !Array.isArray(raw.expenses)) fail();
    if (raw.version != null && raw.version !== 1) fail();
    const st = raw.settings;
    const number = (v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(Number(v)) && Number(v) > 0 && Number(v) <= 1e9;
    if (st.monthlyBudget != null && !number(st.monthlyBudget)) fail();
    if (st.savingsGoal != null && !number(st.savingsGoal)) fail();
    if (st.language != null && !Object.prototype.hasOwnProperty.call(LANGS, st.language)) fail();
    if (st.persona != null && !PERSONAS_OK.includes(st.persona)) fail();

    const saved = raw.savedItems !== undefined ? raw.savedItems : (raw.skips !== undefined ? raw.skips : []);
    const cooling = raw.coolingOff !== undefined ? raw.coolingOff : [];
    const cleanList = (list, kind) => {
      if (!Array.isArray(list) || list.length > 20000) fail();
      const ids = new Set();
      return list.map((entry) => {
        if (!isObj(entry)) fail();
        if (!((typeof entry.id === 'string' && entry.id) || (typeof entry.id === 'number' && Number.isFinite(entry.id)))) fail();
        const id = String(entry.id);
        if (ids.has(id) || !number(entry.amount)) fail();
        ids.add(id);
        if (typeof entry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?/.test(entry.date)) fail();
        const out = { id, date: entry.date, amount: r2(entry.amount) };
        const fields = ['item', 'merchant', 'category', 'roast', 'tip', 'note', 'reason', 'roastLocal', 'tipLocal', 'source', 'persona', 'engine'];
        for (const f of fields) {
          if (entry[f] == null) continue;
          if (typeof entry[f] !== 'string') fail();
          out[f] = entry[f].slice(0, 4000);
        }
        if (entry.demo != null) out.demo = entry.demo === true;
        if (kind === 'expense') {
          out.verdict = ['NEED', 'WANT', 'OFFER_TRAP'].includes(entry.verdict) ? entry.verdict : 'WANT';
          if (entry.recurring != null) out.recurring = entry.recurring === true;
        }
        if (kind === 'cooling') {
          if (!Number.isFinite(Number(entry.readyAt)) || Number(entry.readyAt) <= 0) fail();
          out.readyAt = Number(entry.readyAt);
          if (entry.createdAt != null && Number.isFinite(Number(entry.createdAt))) out.createdAt = Number(entry.createdAt);
        }
        return out;
      });
    };
    const clean = {
      version: 1, settings: { ...st },
      expenses: cleanList(raw.expenses, 'expense'),
      savedItems: cleanList(saved, 'saved'),
      coolingOff: cleanList(cooling, 'cooling'),
      demo: raw.demo === true,
      onboarded: raw.onboarded == null ? true : raw.onboarded === true
    };
    return normalizeLocal(clean);
  }

  async function restoreBackup(file) {
    if (!file) return;
    let restored;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('Backup too large');
      restored = validateBackup(JSON.parse((await file.text()).replace(/^\uFEFF/, '')));
    } catch (_) {
      toast('Could not restore this file. Choose a valid PaisaRoast JSON backup. Your current data has not changed.', 6000);
      return;
    }
    const lang = loadLocal().settings.language;
    const question = lang === 'mr-IN'
      ? 'हा बॅकअप पुनर्संचयित करायचा? या ब्राउझरमधील सध्याचा डेटा बदलला जाईल.'
      : lang === 'hi-IN'
        ? 'यह बैकअप पुनर्स्थापित करें? इस ब्राउज़र का मौजूदा डेटा बदल जाएगा।'
        : 'Restore this backup? It will replace the data currently in this browser.';
    if (!confirm(question)) return;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(restored));
      memoryStore = null;
    } catch (_) {
      toast('Could not save the backup in this browser. Your current data has not changed.', 6000);
      return;
    }
    resetTransientUI();
    refresh();
    refreshHealth();
    toast('Backup restored', 4000);
  }

  function bindAccessibilityAndBackup() {
    document.querySelector('.skip-link').addEventListener('click', (e) => {
      e.preventDefault();
      $('mainContent').focus();
      $('mainContent').scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    });

    const preference = (id, key, label) => {
      $(id).addEventListener('change', () => {
        const d = loadLocal();
        d.settings[key] = $(id).checked;
        saveLocal(d);
        if (key === 'localOnly' && d.settings.localOnly) {
          stopAudio();
          if (state.recording) {
            const rec = state.recording;
            try {
              if (rec.stream) {
                rec.onstop = null;
                rec.stream.getTracks().forEach((t) => t.stop());
                rec.stop();
              } else if (rec.abort) rec.abort();
            } catch (_) {}
            state.recording = null;
            $('micBtn').classList.remove('recording');
          }
        }
        refresh();
        if (key === 'localOnly') refreshHealth();
        toast(memoryStore ? 'Browser storage is unavailable; changes are only kept until you close this page.' : label + (d.settings[key] ? ' is on' : ' is off'));
      });
    };
    preference('simpleModeToggle', 'simpleMode', 'Simple / Large-Text Mode');
    preference('localOnlyToggle', 'localOnly', 'Local-only mode');

    $('settingsExportJsonBtn').addEventListener('click', exportJson);
    ['restoreJsonBtn', 'settingsRestoreJsonBtn'].forEach((id) => $(id).addEventListener('click', () => $('restoreJsonInput').click()));
    $('restoreJsonInput').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      await restoreBackup(file);
    });

    const tabs = [...document.querySelectorAll('.tab')];
    tabs.forEach((tab, index) => tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      selectTab(tabs[next].dataset.tab);
      tabs[next].focus();
    }));

    const mic = $('micBtn');
    const syncMic = () => {
      const recording = mic.classList.contains('recording');
      mic.setAttribute('aria-pressed', String(recording));
      mic.setAttribute('aria-label', recording ? 'Stop recording' : 'Tap to speak');
      if (window.PaisaI18n) window.PaisaI18n.apply();
    };
    new MutationObserver(syncMic).observe(mic, { attributes: true, attributeFilter: ['class'] });

    const dialogs = ['settingsSheet', 'editExpenseModal', 'shareModal'].map($);
    let activeDialog = null;
    let returnFocus = null;
    const focusable = (dialog) => [...dialog.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0);
    const syncDialogs = () => {
      const open = dialogs.filter((d) => !d.classList.contains('hidden'));
      const next = open[open.length - 1] || null;
      if (next === activeDialog) return;
      const previous = activeDialog;
      if (!previous && next) returnFocus = document.activeElement;
      activeDialog = next;
      document.querySelector('.app').inert = !!next;
      dialogs.forEach((d) => { d.inert = !!next && d !== next; });
      if (next) {
        if (!next.contains(document.activeElement)) {
          const first = focusable(next)[0];
          if (first) first.focus({ preventScroll: true });
        }
      } else if (previous) {
        if (returnFocus && document.contains(returnFocus) && returnFocus.getClientRects().length) returnFocus.focus({ preventScroll: true });
        returnFocus = null;
      }
    };
    const observer = new MutationObserver(syncDialogs);
    dialogs.forEach((d) => observer.observe(d, { attributes: true, attributeFilter: ['class'] }));
    document.addEventListener('keydown', (e) => {
      if (!activeDialog) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeDialog.id === 'editExpenseModal') closeEditExpense();
        else activeDialog.classList.add('hidden');
        return;
      }
      if (e.key === 'Tab') {
        const items = focusable(activeDialog);
        if (!items.length) { e.preventDefault(); return; }
        const first = items[0], last = items[items.length - 1];
        if (!activeDialog.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // ------------------------------------------------------------------ events
  function bind() {
    document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab)));

    // Quick log: one tap logs a common everyday spend.
    let quickBusy = false;
    document.querySelectorAll('.chip[data-quick]').forEach((c) => c.addEventListener('click', async () => {
      if (quickBusy) return;
      quickBusy = true;
      c.disabled = true;
      try { await logExpense(c.dataset.quick, 'text'); } finally { quickBusy = false; c.disabled = false; }
    }));

    $('micBtn').addEventListener('click', () => {
      if (state.recording && state.recording.state === 'recording') { state.recording.stop(); return; }
      startRecording();
    });
    $('voiceLogBtn').addEventListener('click', () => logExpense($('voiceText').value, 'voice'));
    $('voiceText').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); logExpense($('voiceText').value, 'voice'); } });

    $('textForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('textInput').value; logExpense(v, 'text').then(() => { $('textInput').value = ''; }); });
    document.querySelectorAll('.chip[data-fill]').forEach((c) => c.addEventListener('click', () => { $('textInput').value = c.dataset.fill; $('textInput').focus(); }));

    let smsTimer;
    $('smsInput').addEventListener('input', () => {
      clearTimeout(smsTimer);
      smsTimer = setTimeout(async () => {
        const text = $('smsInput').value.trim();
        const p = $('smsPreview');
        if (!text) { p.classList.add('hidden'); return; }
        try {
          const r = await api('/api/parse-sms', { method: 'POST', body: { text } });
          p.textContent = 'Detected: ' + inr(r.parsed.amount) + ' · ' + r.parsed.merchant + ' · ' + r.parsed.category;
        } catch (e) { p.textContent = e.message; }
        p.classList.remove('hidden');
      }, 250);
    });
    document.querySelectorAll('.chip[data-sms]').forEach((c) => c.addEventListener('click', () => { $('smsInput').value = c.dataset.sms; $('smsInput').dispatchEvent(new Event('input')); }));
    $('smsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      logExpense($('smsInput').value, 'sms').then(() => { $('smsInput').value = ''; $('smsPreview').classList.add('hidden'); });
    });

    // roast card
    $('playRoastBtn').addEventListener('click', () => { const e = state.lastExpense; if (e) speak(e.roastLocal || e.roast, $('playRoastBtn'), e.persona); });
    $('shareRoastBtn').addEventListener('click', () => {
      const e = state.lastExpense; if (!e) return;
      openShare({ badge: VERDICT_LABEL[e.verdict] || e.verdict, amount: e.amount, title: 'spent on ' + (e.merchant && e.merchant !== 'Unknown' ? e.merchant : e.item || 'something') + (e.item && e.merchant !== e.item ? ' (' + e.item + ')' : ''), quote: e.roastLocal || e.roast, persona: (PERSONA_LABEL[e.persona || settings().persona] || '').replace(/^\S+\s/, '') });
    });
    document.querySelectorAll('.tag-btn').forEach((b) => b.addEventListener('click', async () => {
      const e = state.lastExpense; if (!e) return;
      try {
        const d = loadLocal();
        const stored = d.expenses.find((x) => x.id === e.id);
        if (stored) { stored.verdict = b.dataset.verdict; saveLocal(d); }
        e.verdict = b.dataset.verdict;
        refresh();
        $('roastBadge').textContent = VERDICT_LABEL[e.verdict];
        $('roastBadge').className = 'badge ' + e.verdict;
        document.querySelectorAll('.tag-btn').forEach((x) => x.classList.toggle('on', x === b));
      } catch (err) { toast(err.message); }
    }));

    // list actions
    $('expenseList').addEventListener('click', async (ev) => {
      const li = ev.target.closest('.item'); if (!li) return;
      const e = state.data.expenses.find((x) => x.id === li.dataset.id); if (!e) return;
      if (ev.target.closest('.edit-exp')) {
        openEditExpense(e.id);
      } else if (ev.target.closest('.del-exp')) {
        try { const d = loadLocal(); d.expenses = d.expenses.filter((x) => x.id !== e.id); saveLocal(d); refresh(); toast('Expense deleted'); if (state.lastExpense && state.lastExpense.id === e.id) { state.lastExpense = null; $('roastCard').classList.add('hidden'); } } catch (err) { toast(err.message); }
      } else if (ev.target.closest('.share-exp')) {
        state.lastExpense = e;
        openShare({ badge: VERDICT_LABEL[e.verdict] || e.verdict, amount: e.amount, title: 'spent on ' + (e.merchant && e.merchant !== 'Unknown' ? e.merchant : e.item || 'something'), quote: e.roastLocal || e.roast, persona: (PERSONA_LABEL[e.persona || settings().persona] || '').replace(/^\S+\s/, '') });
      }
    });
    $('skipList').addEventListener('click', async (ev) => {
      const li = ev.target.closest('.item'); if (!li || !ev.target.closest('.del-skip')) return;
      const d = loadLocal(); d.skips = d.skips.filter((x) => x.id !== li.dataset.id); saveLocal(d); refresh();
    });

    // buy
    $('buyForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const item = $('buyItem').value.trim();
      const price = Number($('buyPrice').value);
      if (!item || !(price > 0)) { toast('Enter the item and price.'); return; }
      const btn = e.target.querySelector('button[type=submit]');
      btn.disabled = true;
      const generation = dataGeneration;
      try {
        const resp = await api('/api/should-i-buy', { method: 'POST', body: { item, price, reason: $('buyReason').value.trim(), persona: settings().persona, language: settings().language, context: aiContext() } });
        if (generation !== dataGeneration) return;
        showCheck(resp);
        refreshHealth();
      } catch (err) { toast(err.message); } finally { btn.disabled = false; }
    });
    $('playBuyBtn').addEventListener('click', () => { const c = state.lastCheck; if (c) speak(c.roastLocal || c.roast, $('playBuyBtn'), c.persona); });
    $('shareBuyBtn').addEventListener('click', () => {
      const c = state.lastCheck; if (!c) return;
      const skipped = c.decisionMade === 'saved';
      openShare({ badge: skipped ? 'SMART SKIP' : c.decision, amount: c.price, saved: skipped, title: (skipped ? 'saved by skipping ' : c.decision === 'SKIP' ? 'thinking of buying ' : 'okay to buy ') + c.item + (c.reason ? ' (' + c.reason + ')' : ''), quote: c.roastLocal || c.roast, persona: (PERSONA_LABEL[c.persona] || '').replace(/^\S+\s/, '') });
    });
    $('skippedBtn').addEventListener('click', async () => {
      const c = state.lastCheck; if (!c || c.decisionMade) return;
      try {
        const d = loadLocal();
        addSaved(d, c.item, c.price, c.reason);
        saveLocal(d);
        c.decisionMade = 'saved';
        lockDecision();
        refresh();
        $('skippedBtn').textContent = '🎉 Saved ' + inr(c.price) + '! Added to Money Saved';
        toast('Smart skip! ' + inr(c.price) + ' added to Money Saved 💰');
      } catch (err) { toast(err.message); }
    });
    $('boughtBtn').addEventListener('click', async () => {
      const c = state.lastCheck; if (!c || c.decisionMade) return;
      const generation = dataGeneration;
      c.decisionMade = 'buying';
      lockDecision();
      try {
        const r = await api('/api/bought-anyway', { method: 'POST', body: { item: c.item, price: c.price, reason: c.reason, persona: settings().persona, language: settings().language, context: aiContext() } });
        if (generation !== dataGeneration) return;
        const d = loadLocal();
        d.expenses.push(r.expense);
        saveLocal(d);
        c.decisionMade = 'bought';
        refresh();
        if (state.lastCheck === c) $('buyResult').classList.add('hidden');
        showExpense({ expense: r.expense, persona: settings().persona, engine: r.engine, engineNote: r.engineNote, localization: r.localization });
        showUndo(r.expense);
      } catch (err) {
        if (generation !== dataGeneration) return;
        c.decisionMade = null;
        if (state.lastCheck === c) ['skippedBtn', 'coolOffBtn', 'boughtBtn'].forEach((id) => { $(id).disabled = false; });
        toast(err.message);
      }
    });

    // language
    const onLang = async (lang) => {
      try {
        const d = loadLocal();
        if (LANGS[lang]) { d.settings.language = lang; saveLocal(d); }
        refresh();
        // re-translate currently shown roast/check
        const e = state.lastExpense;
        if (e && !$('roastCard').classList.contains('hidden')) {
          const [r, t] = await localizeText([e.roast, e.tip || ''], lang);
          e.roastLocal = lang === 'en-IN' ? null : r; e.tipLocal = lang === 'en-IN' ? null : t;
          $('roastText').textContent = '“' + (e.roastLocal || e.roast) + '”';
          if (e.tip) $('roastTip').textContent = e.tipLocal || e.tip;
        }
        const c = state.lastCheck;
        if (c && !$('buyResult').classList.contains('hidden')) {
          const [r, t, a] = await localizeText([c.roast, c.tip || '', c.alternative || ''], lang);
          c.roastLocal = lang === 'en-IN' ? null : r; c.tipLocal = lang === 'en-IN' ? null : t; c.alternativeLocal = lang === 'en-IN' ? null : a;
          $('buyRoast').textContent = '“' + (c.roastLocal || c.roast) + '”';
          if (c.tip) $('buyTip').textContent = c.tipLocal || c.tip;
        }
        refreshHealth();
      } catch (err) { toast(err.message); }
    };
    $('langSelect').addEventListener('change', (e) => onLang(e.target.value));

    // settings
    const openSettings = () => {
      const st = loadLocal().settings;
      $('budgetInput').value = st.monthlyBudget;
      $('settingsGoalName').value = st.savingsGoalName;
      $('settingsGoalTarget').value = st.savingsGoal;
      $('langSelect2').value = st.language;
      $('settingsSheet').classList.remove('hidden');
      refreshHealth();
    };
    $('settingsBtn').addEventListener('click', openSettings);
    $('editBudgetBtn').addEventListener('click', openSettings);
    $('closeSettings').addEventListener('click', () => $('settingsSheet').classList.add('hidden'));
    $('settingsSheet').addEventListener('click', (e) => { if (e.target === $('settingsSheet')) $('settingsSheet').classList.add('hidden'); });
    let pendingPersona = null;
    document.querySelectorAll('.persona-opt').forEach((b) => b.addEventListener('click', () => {
      pendingPersona = b.dataset.persona;
      document.querySelectorAll('.persona-opt').forEach((x) => x.classList.toggle('on', x === b));
    }));
    $('saveSettings').addEventListener('click', async () => {
      try {
        const budget = Number($('budgetInput').value);
        if (!(budget > 0) || budget > 1e9) { toast('Monthly budget must be a positive number.'); return; }
        const goalName = $('settingsGoalName').value.trim().slice(0, 60);
        const goalTarget = Number($('settingsGoalTarget').value);
        if (!goalName) { toast('Enter a name for your savings goal.'); return; }
        if (!Number.isFinite(goalTarget) || goalTarget < 0.01 || goalTarget > 1e9) { toast('Savings target must be a positive number.'); return; }
        const d = loadLocal();
        const lang = $('langSelect2').value;
        const languageChanged = !!LANGS[lang] && lang !== d.settings.language;
        if (languageChanged) d.settings.language = lang;
        d.settings.monthlyBudget = Math.round(budget * 100) / 100;
        d.settings.savingsGoalName = goalName;
        d.settings.savingsGoal = r2(goalTarget);
        if (pendingPersona && PERSONAS_OK.includes(pendingPersona)) d.settings.persona = pendingPersona;
        d.onboarded = true;
        saveLocal(d);
        refresh();
        pendingPersona = null;
        $('settingsSheet').classList.add('hidden');
        if (languageChanged) await onLang(lang);
        toast('Settings saved');
      } catch (err) { toast(err.message); }
    });

    const loadDemo = async () => {
      const generation = dataGeneration;
      try {
        const sample = await api('/api/demo');
        if (generation !== dataGeneration) return;
        const d = loadLocal();
        d.expenses = d.expenses.filter((e) => !e.demo).concat(sample.expenses || []);
        d.skips = d.skips.filter((k) => !k.demo).concat(sample.skips || []);
        d.demo = true;
        d.onboarded = true;
        saveLocal(d);
        refresh();
        toast('Sample data loaded');
      } catch (err) { toast('Could not load sample data: ' + err.message); }
    };
    const clearDemo = async () => {
      const d = loadLocal();
      d.expenses = d.expenses.filter((e) => !e.demo);
      d.skips = d.skips.filter((k) => !k.demo);
      d.demo = false;
      saveLocal(d);
      refresh();
      $('roastCard').classList.add('hidden');
      toast('Demo data cleared');
    };
    $('welcomeDemoBtn').addEventListener('click', loadDemo);
    $('welcomeStartBtn').addEventListener('click', () => {
      const d = loadLocal(); d.onboarded = true; saveLocal(d); refresh();
      openSettings();
    });
    $('loadDemoBtn').addEventListener('click', loadDemo);
    $('clearDemoBtn').addEventListener('click', clearDemo);
    $('clearDemoBtn2').addEventListener('click', clearDemo);
    $('resetAllBtn').addEventListener('click', wipeAllData);
    resetPendingPersona = () => {
      pendingPersona = null;
      $('settingsGoalName').value = '';
      $('settingsGoalTarget').value = '';
    };
    bindHabits();
    bindAccessibilityAndBackup();

    // share modal
    $('closeShare').addEventListener('click', () => $('shareModal').classList.add('hidden'));
    $('shareModal').addEventListener('click', (e) => { if (e.target === $('shareModal')) $('shareModal').classList.add('hidden'); });
    $('downloadCardBtn').addEventListener('click', async () => {
      const blob = await canvasBlob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'paisaroast-card.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    $('nativeShareBtn').addEventListener('click', async () => {
      const blob = await canvasBlob();
      const file = new File([blob], 'paisaroast-card.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'PaisaRoast', text: 'My spend roast 🔥 #PaisaRoast #SarvamAI' }); } catch (_) {}
      } else {
        $('downloadCardBtn').click();
        toast('Sharing not supported here, downloaded the card instead.');
      }
    });
  }

  async function init() {
    bind();
    setupInstall();
    try {
      let langs = LANGS;
      try { state.config = await api('/api/config'); if (state.config && state.config.languages) langs = state.config.languages; } catch (_) {}
      const opts = Object.entries(langs).map(([k, v]) => '<option value="' + k + '">' + esc(v) + '</option>').join('');
      $('langSelect').innerHTML = opts;
      $('langSelect2').innerHTML = opts;
      // First visit starts clean: sample data is only loaded if the visitor asks for it.
      refresh();
      handleSharedText();
    } catch (e) { toast('Could not load data: ' + e.message); }
    refreshHealth();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.data) refresh(); });
  window.addEventListener('storage', (e) => {
    if (!state.data) return;
    if (e.key === null) { resetTransientUI(); refresh(); }
    else if (e.key === STORE_KEY) {
      if (e.newValue === null) resetTransientUI();
      refresh();
    }
  });

  document.addEventListener('DOMContentLoaded', init);
})();
