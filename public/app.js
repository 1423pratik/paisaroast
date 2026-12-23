/* PaisaRoast front-end */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const state = { data: null, lastExpense: null, lastCheck: null, shareTarget: null, recording: null, health: null };

  const PERSONA_LABEL = { parent: '😠 Strict Indian Parent', friend: '😏 Sarcastic Best Friend', coach: '🧘 Calm Financial Coach' };
  const CAT_EMOJI = {
    'Food Delivery': '🍔', 'Dining Out': '🍽️', Groceries: '🥦', Transport: '🚕', Shopping: '🛍️', Entertainment: '🎬',
    'Bills & Recharge': '📱', Health: '💊', Travel: '✈️', Education: '📚', 'Rent & EMI': '🏠', Other: '💸',
  };
  const VERDICT_LABEL = { NEED: 'NEED', WANT: 'WANT', OFFER_TRAP: 'OFFER TRAP' };
  const LANG_TTS = { 'en-IN': 'en-IN', 'hi-IN': 'hi-IN', 'mr-IN': 'mr-IN', 'ta-IN': 'ta-IN', 'te-IN': 'te-IN', 'kn-IN': 'kn-IN', 'bn-IN': 'bn-IN', 'gu-IN': 'gu-IN' };

  const inr = (n) => (Number(n) < 0 ? '-₹' : '₹') + Math.abs(Math.round(Number(n) || 0)).toLocaleString('en-IN');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let toastTimer;
  function toast(msg, ms = 2800) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }

  async function api(path, opts = {}) {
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
      const d = new Date(e.date);
      const when = isNaN(d) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
      const src = e.source === 'voice' ? '🎙️' : e.source === 'sms' ? '📩' : '⌨️';
      return '<li class="item" data-id="' + esc(e.id) + '"><div class="emoji">' + (CAT_EMOJI[e.category] || '💸') + '</div>' +
        '<div><div class="t">' + esc(e.merchant && e.merchant !== 'Unknown' ? e.merchant : (e.item || 'Expense')) + '</div>' +
        '<div class="m"><span class="mini-badge ' + esc(e.verdict) + '" style="background:var(--' + (e.verdict === 'NEED' ? 'need' : e.verdict === 'WANT' ? 'want' : 'trap') + ')">' + esc(VERDICT_LABEL[e.verdict] || e.verdict) + '</span>' + src + ' ' + esc(when) + (e.demo ? ' · sample' : '') + '</div></div>' +
        '<div class="amt">' + inr(e.amount) + '</div>' +
        '<div style="display:flex;gap:2px"><button class="del share-exp" title="Share roast card">📤</button><button class="del del-exp" title="Delete">🗑️</button></div></li>';
    }).join('') : '<li class="empty">Nothing logged yet. Say it, type it, or paste a UPI SMS. 👆</li>';

    // skips
    $('skipsBlock').classList.toggle('hidden', !data.skips.length);
    $('skipList').innerHTML = data.skips.map((k) => '<li class="item" data-id="' + esc(k.id) + '"><div class="emoji">✅</div><div><div class="t">' + esc(k.item) + '</div><div class="m">' + esc(k.reason || 'Skipped impulse buy') + (k.demo ? ' · sample' : '') + '</div></div><div class="amt" style="color:var(--saved)">+' + inr(k.amount) + '</div><button class="del del-skip" title="Remove">🗑️</button></li>').join('');

    $('demoBanner').classList.toggle('hidden', !data.demo);
    $('personaChip').textContent = PERSONA_LABEL[data.settings.persona] || PERSONA_LABEL.parent;
    $('langSelect').value = data.settings.language;
    $('langSelect2').value = data.settings.language;
    document.querySelectorAll('.persona-opt').forEach((b) => b.classList.toggle('on', b.dataset.persona === data.settings.persona));
  }

  function engineNote(engine, note, code) {
    if (engine === 'sarvam') return 'Analysed by Sarvam LLM';
    if (code === 'insufficient_quota_error') return 'Offline roast engine (Sarvam API: no credits available on this key)';
    return 'Offline roast engine' + (note ? ' (' + note + ')' : '');
  }

  async function refreshHealth() {
    try {
      const h = await api('/api/health');
      state.health = h;
      const banner = $('engineBanner');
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
  async function speak(text, btn, persona) {
    if (!text) return;
    const lang = settings().language || 'en-IN';
    const old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Loading voice…'; }
    try {
      const r = await api('/api/tts', { method: 'POST', body: { text, language: lang, persona: persona || settings().persona } });
      const player = $('player');
      if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
      const bin = atob(r.audio);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      currentAudioUrl = URL.createObjectURL(new Blob([bytes], { type: r.mime || 'audio/wav' }));
      player.src = currentAudioUrl;
      await player.play();
    } catch (e) {
      browserSpeak(text, lang);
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
    $('roastCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
    speak(e.roastLocal || e.roast, $('playRoastBtn'), resp.persona);
  }

  async function logExpense(text, source) {
    text = String(text || '').trim();
    if (!text) { toast('Tell me what you spent first.'); return; }
    toast('Logging…', 10000);
    try {
      const resp = await api('/api/log-expense', { method: 'POST', body: { text, source, persona: settings().persona, language: settings().language } });
      render(resp.state);
      showExpense(resp);
      $('toast').classList.add('hidden');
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
        const r = await api('/api/stt', { method: 'POST', body: fd });
        $('voiceText').value = r.transcript;
        $('micStatus').textContent = 'Heard: "' + r.transcript + '" (' + (r.language_code || 'auto') + ')';
        await logExpense(r.transcript, 'voice');
      } catch (e) {
        $('micStatus').textContent = 'Voice failed: ' + e.message + ' Type it below instead.';
        refreshHealth();
      }
    };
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
    rec.lang = 'en-IN';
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
    $('skippedBtn').disabled = false;
    $('skippedBtn').textContent = '✅ I Skipped It! (+' + inr(c.price) + ' Money Saved)';
    $('buyEngine').textContent = engineNote(resp.engine, resp.engineNote, resp.engineCode);
    $('buyResult').scrollIntoView({ behavior: 'smooth', block: 'center' });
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
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#2a1a13'); bg.addColorStop(1, '#120b08');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.85, 80, 20, W * 0.85, 80, 620);
    glow.addColorStop(0, 'rgba(255,107,44,.55)'); glow.addColorStop(1, 'rgba(255,107,44,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    const F = 'Inter, "Noto Sans Devanagari", "Noto Sans", Arial, sans-serif';
    // header
    ctx.fillStyle = '#ff8a3d'; roundRect(ctx, 80, 80, 96, 96, 28); ctx.fill();
    ctx.font = '60px ' + F; ctx.textAlign = 'center'; ctx.fillText('🔥', 128, 150);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '800 64px ' + F; ctx.fillText('PaisaRoast', 200, 150);
    ctx.fillStyle = '#d9bfb0'; ctx.font = '500 30px ' + F; ctx.fillText('Track. Get roasted. Save more.', 202, 190);

    // badge
    const colors = { 'OFFER TRAP': '#e8352b', NEED: '#1f9d6a', WANT: '#f2a516', 'SMART SKIP': '#1f9d6a', SKIP: '#e8352b', BUY: '#1f9d6a' };
    ctx.font = '900 44px ' + F;
    const bw = ctx.measureText(card.badge).width + 70;
    ctx.fillStyle = colors[card.badge] || '#ff6b2c';
    roundRect(ctx, 80, 260, bw, 86, 22); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(card.badge, 115, 320);

    // amount
    ctx.fillStyle = '#fff'; ctx.font = '900 150px ' + F;
    ctx.fillText((card.saved ? '+' : '') + inr(card.amount), 80, 520);
    ctx.fillStyle = '#f0d9cb'; ctx.font = '600 46px ' + F;
    wrapText(ctx, card.title, 80, 590, W - 160, 56, 2);

    // quote box
    ctx.fillStyle = '#fff7f0'; roundRect(ctx, 80, 680, W - 160, 420, 36); ctx.fill();
    ctx.fillStyle = '#ff6b2c'; ctx.font = '900 150px Georgia, serif'; ctx.fillText('“', 110, 810);
    ctx.fillStyle = '#221a16'; ctx.font = '700 50px ' + F;
    wrapText(ctx, card.quote, 130, 870, W - 260, 66, 5);
    ctx.fillStyle = '#7a6a60'; ctx.font = '600 32px ' + F; ctx.textAlign = 'right';
    ctx.fillText('— ' + card.persona, W - 120, 1064); ctx.textAlign = 'left';

    // stats strip
    if (state.data) {
      const s = state.data.summary;
      ctx.fillStyle = 'rgba(255,255,255,.08)'; roundRect(ctx, 80, 1130, W - 160, 90, 24); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '600 32px ' + F;
      ctx.fillText('💰 Money saved this month: ' + inr(s.savedMonth), 110, 1187);
      ctx.textAlign = 'right'; ctx.fillText('Left: ' + inr(s.remainingMonth), W - 110, 1187); ctx.textAlign = 'left';
    }

    // footer
    ctx.fillStyle = '#ffb38a'; ctx.font = '800 36px ' + F;
    ctx.fillText('#PaisaRoast  #SarvamAI', 80, 1290);
    ctx.fillStyle = '#a88f82'; ctx.font = '500 28px ' + F; ctx.textAlign = 'right';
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

  // ------------------------------------------------------------------ events
  function bind() {
    document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
      ['voice', 'text', 'sms'].forEach((k) => $('panel-' + k).classList.toggle('hidden', k !== t.dataset.tab));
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
        const st = await api('/api/expenses/' + encodeURIComponent(e.id), { method: 'PATCH', body: { verdict: b.dataset.verdict } });
        e.verdict = b.dataset.verdict;
        render(st);
        $('roastBadge').textContent = VERDICT_LABEL[e.verdict];
        $('roastBadge').className = 'badge ' + e.verdict;
        document.querySelectorAll('.tag-btn').forEach((x) => x.classList.toggle('on', x === b));
      } catch (err) { toast(err.message); }
    }));

    // list actions
    $('expenseList').addEventListener('click', async (ev) => {
      const li = ev.target.closest('.item'); if (!li) return;
      const e = state.data.expenses.find((x) => x.id === li.dataset.id); if (!e) return;
      if (ev.target.closest('.del-exp')) {
        try { render(await api('/api/expenses/' + encodeURIComponent(e.id), { method: 'DELETE' })); toast('Expense deleted'); if (state.lastExpense && state.lastExpense.id === e.id) $('roastCard').classList.add('hidden'); } catch (err) { toast(err.message); }
      } else if (ev.target.closest('.share-exp')) {
        state.lastExpense = e;
        openShare({ badge: VERDICT_LABEL[e.verdict] || e.verdict, amount: e.amount, title: 'spent on ' + (e.merchant && e.merchant !== 'Unknown' ? e.merchant : e.item || 'something'), quote: e.roastLocal || e.roast, persona: (PERSONA_LABEL[e.persona || settings().persona] || '').replace(/^\S+\s/, '') });
      }
    });
    $('skipList').addEventListener('click', async (ev) => {
      const li = ev.target.closest('.item'); if (!li || !ev.target.closest('.del-skip')) return;
      try { render(await api('/api/skips/' + encodeURIComponent(li.dataset.id), { method: 'DELETE' })); } catch (err) { toast(err.message); }
    });

    // buy
    $('buyForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const item = $('buyItem').value.trim();
      const price = Number($('buyPrice').value);
      if (!item || !(price > 0)) { toast('Enter the item and price.'); return; }
      const btn = e.target.querySelector('button[type=submit]');
      btn.disabled = true;
      try {
        const resp = await api('/api/should-i-buy', { method: 'POST', body: { item, price, reason: $('buyReason').value.trim(), persona: settings().persona, language: settings().language } });
        showCheck(resp);
        refreshHealth();
      } catch (err) { toast(err.message); } finally { btn.disabled = false; }
    });
    $('playBuyBtn').addEventListener('click', () => { const c = state.lastCheck; if (c) speak(c.roastLocal || c.roast, $('playBuyBtn'), c.persona); });
    $('shareBuyBtn').addEventListener('click', () => {
      const c = state.lastCheck; if (!c) return;
      const skipped = $('skippedBtn').disabled;
      openShare({ badge: skipped ? 'SMART SKIP' : c.decision, amount: c.price, saved: skipped, title: (skipped ? 'saved by skipping ' : c.decision === 'SKIP' ? 'thinking of buying ' : 'okay to buy ') + c.item + (c.reason ? ' (' + c.reason + ')' : ''), quote: c.roastLocal || c.roast, persona: (PERSONA_LABEL[c.persona] || '').replace(/^\S+\s/, '') });
    });
    $('skippedBtn').addEventListener('click', async () => {
      const c = state.lastCheck; if (!c) return;
      try {
        const r = await api('/api/skips', { method: 'POST', body: { item: c.item, amount: c.price, reason: c.reason } });
        render(r.state);
        $('skippedBtn').disabled = true;
        $('skippedBtn').textContent = '🎉 Saved ' + inr(c.price) + '! Added to Money Saved';
        toast('Smart skip! ' + inr(c.price) + ' added to Money Saved 💰');
      } catch (err) { toast(err.message); }
    });
    $('boughtBtn').addEventListener('click', async () => {
      const c = state.lastCheck; if (!c) return;
      try {
        const r = await api('/api/bought-anyway', { method: 'POST', body: { item: c.item, price: c.price, reason: c.reason, persona: settings().persona, language: settings().language } });
        render(r.state);
        $('buyResult').classList.add('hidden');
        showExpense({ expense: r.expense, persona: settings().persona, engine: r.engine, engineNote: r.engineNote, localization: r.localization });
      } catch (err) { toast(err.message); }
    });

    // language
    const onLang = async (lang) => {
      try {
        render(await api('/api/settings', { method: 'POST', body: { language: lang } }));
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
    const openSettings = () => { $('budgetInput').value = settings().monthlyBudget; $('settingsSheet').classList.remove('hidden'); refreshHealth(); };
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
        const body = { monthlyBudget: Number($('budgetInput').value) };
        if (pendingPersona) body.persona = pendingPersona;
        render(await api('/api/settings', { method: 'POST', body }));
        const lang = $('langSelect2').value;
        if (lang !== settings().language) await onLang(lang);
        pendingPersona = null;
        $('settingsSheet').classList.add('hidden');
        toast('Settings saved');
      } catch (err) { toast(err.message); }
    });

    const loadDemo = async () => { render(await api('/api/demo', { method: 'POST', body: {} })); toast('Sample data loaded'); };
    const clearDemo = async () => { render(await api('/api/demo/clear', { method: 'POST', body: {} })); $('roastCard').classList.add('hidden'); toast('Demo data cleared'); };
    $('loadDemoBtn').addEventListener('click', loadDemo);
    $('clearDemoBtn').addEventListener('click', clearDemo);
    $('clearDemoBtn2').addEventListener('click', clearDemo);
    $('resetAllBtn').addEventListener('click', async () => {
      if (!confirm('Delete all expenses, skips and reset settings?')) return;
      render(await api('/api/reset', { method: 'POST', body: {} }));
      $('roastCard').classList.add('hidden'); $('buyResult').classList.add('hidden');
      toast('All data deleted');
    });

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
    try {
      const data = await api('/api/state');
      const langs = data.languages || {};
      const opts = Object.entries(langs).map(([k, v]) => '<option value="' + k + '">' + esc(v) + '</option>').join('');
      $('langSelect').innerHTML = opts;
      $('langSelect2').innerHTML = opts;
      // First visit: load sample data so the dashboard is rich straight away.
      if (!data.expenses.length && !data.skips.length && !localStorage.getItem('pr_seen')) {
        localStorage.setItem('pr_seen', '1');
        render(await api('/api/demo', { method: 'POST', body: {} }));
      } else {
        render(data);
      }
    } catch (e) { toast('Could not load data: ' + e.message); }
    refreshHealth();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  document.addEventListener('DOMContentLoaded', init);
})();
