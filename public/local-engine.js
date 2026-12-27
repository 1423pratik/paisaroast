/* On-device parsing and offline roasts, shared by the browser and server. */
(function (root) {
  'use strict';
  const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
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


  function checkPurchase({ item, price, reason, summary, persona }) {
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
    const roast = decision === 'SKIP'
      ? fillTemplate(pick(p[kind], price + item.length), vars)
      : 'Okay, ' + item + ' for ' + inr(price) + ' fits your budget. Buy it mindfully, and skip the add-ons at checkout.';
    return {
      decision, roast, category, pctRemaining, daysOfBudget,
      tip: decision === 'SKIP' ? 'Wait 24 hours. If you still want it and it fits your budget, buy it then.' : 'Pay with money you have already set aside for wants.',
      alternative: decision === 'SKIP' ? 'Skipping this saves ' + inr(price) + (daysOfBudget !== null ? ', about ' + daysOfBudget + ' day(s) of your daily budget.' : '.') : '',
    };
  }

  const api = { FALLBACK_TIPS, parseSms, extractAmount, guessCategory, guessMerchantFromText, localVerdict, fallbackExpenseAnalysis, checkPurchase };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PaisaLocal = api;
})(typeof window !== 'undefined' ? window : globalThis);
