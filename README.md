# PaisaRoast

**Track spending. Build saving habits.**

PaisaRoast is a mobile-first installable web app that helps people in India understand their spending, stay within a budget and save toward their goals. Log expenses by speaking, typing, using quick-add buttons or pasting a bank or UPI message. Check planned purchases against your budget and review your spending patterns over time.

**Live app:** [https://paisaroast.onrender.com/](https://paisaroast.onrender.com/)

**Hackathon:** Sarvam AI Year-End Hackathon

**Track:** Resolution 03: Save More Money

**Repository:** [https://github.com/1423pratik/paisaroast](https://github.com/1423pratik/paisaroast)

## Run locally

Requires Node.js 18 or later.

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/1423pratik/paisaroast.git
   cd paisaroast
   npm install
   ```

2. Create a `.env` file from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   On Windows Command Prompt, use `copy .env.example .env`. Set `SARVAM_API_KEY` in `.env` to your Sarvam AI API key, available from [Sarvam Dashboard](https://dashboard.sarvam.ai) under Key Management. Keep this key private; `.env` is ignored by Git.

3. Start the server:

   ```bash
   npm start
   ```

4. Open [http://127.0.0.1:4100](http://127.0.0.1:4100). The default port is **4100**; change it with `PORT`. On a phone, use your computer's LAN IP with the same port. Microphone access, home-screen installation and the share target require `localhost` or HTTPS.

Alternatively, pass the key directly as an environment variable:

```bash
SARVAM_API_KEY=your_sarvam_api_key_here PORT=4100 npm start
```

To use the offline engine without spending Sarvam credits:

```bash
SARVAM_API_KEY="" PORT=4100 npm start
```

`ffmpeg` is optional. When installed, it converts browser recordings to 16 kHz WAV before sending them to speech-to-text.

## Tests

```bash
npm test
```

The tests in `test/api.test.js` use Node.js's built-in test runner and start isolated servers on available ports. They check static pages, PWA assets, input validation, offline fallbacks and rate limits. Outbound network access is disabled, and rate-limit tests use mocked Sarvam responses. No API key is needed and no Sarvam credits are used.

## Using PaisaRoast

The app has three main tabs, with additional settings grouped under **More**.

- **Home:** see how much is safe to spend today, what you spent today and what remains this month. Log an expense, read the feedback and review your three most recent expenses.
- **Check:** see how a planned purchase affects your budget, then skip it and save the money or pause it for 24 hours.
- **Insights:** track savings and goals, spending patterns, recurring expenses, habit tips and your full expense history.
- **More (settings):** change language, Simple Mode, feedback style, budget and savings goal, privacy settings, backups, sample data and app installation.

## Why

People in India make many small UPI payments throughout the day, and it is easy to lose track of them. PaisaRoast makes these expenses quick to record on a phone without requiring a bank login or SMS permissions, so users can decide how much to spend and how much to save.

## Sarvam AI products used

| Sarvam product | Model | Used for |
| --- | --- | --- |
| Speech-to-Text (Saaras) | `saaras:v4` | Voice expense logging. Detects the spoken language automatically, including English, Hinglish and Indian languages |
| Chat LLM | `sarvam-105b` | Extracts amount, merchant and category; decides Need / Want / Offer Trap; writes feedback in your chosen tone and a tip; gives BUY / SKIP verdicts |
| Text-to-Speech (Bulbul) | `bulbul:v3` | Speaks the feedback aloud in the selected language, with a different speaker per persona |
| Translate (Mayura) | `mayura:v1` | Translates feedback, tips and verdicts into the 10 Indian languages below, which Bulbul then speaks |

Each model can be overridden with the `SARVAM_*_MODEL` environment variables.

If Sarvam is unreachable, the key has no credits, or a rate limit is reached, the app keeps working with a built-in offline parser and guidance engine, and the device voice for speech. The UI shows which engine produced each response.

## Languages

PaisaRoast supports **11 languages**: English and 10 Indian languages. Feedback, tips and spoken replies are available in all of them.

| Language | Code | Language | Code |
| --- | --- | --- | --- |
| English | `en-IN` | Kannada (ಕನ್ನಡ) | `kn-IN` |
| Hindi (हिन्दी) | `hi-IN` | Bengali (বাংলা) | `bn-IN` |
| Marathi (मराठी) | `mr-IN` | Gujarati (ગુજરાતી) | `gu-IN` |
| Tamil (தமிழ்) | `ta-IN` | Malayalam (മലയാളം) | `ml-IN` |
| Telugu (తెలుగు) | `te-IN` | Punjabi (ਪੰਜਾਬੀ) | `pa-IN` |
| | | Odia (ଓଡ଼ିଆ) | `od-IN` |

Pick a language from the **Language** selector at the top of the app or in **More**. The choice is saved in your browser.

Selecting **Marathi (मराठी)** or **Hindi (हिन्दी)** translates the whole interface, including navigation, headings, buttons, forms, quick-log chips, settings and empty states. These interface translations are built into the app and work offline. The interface for the other languages remains in English, while their feedback and spoken replies are still translated.

## Accessibility

- **Simple / Large-Text Mode:** turn it on in **More** for larger text, controls at least 48 px tall, higher contrast and a simpler layout. The preference is saved in this browser.
- **Screen readers:** semantic landmarks, labelled controls and live announcements for spending feedback, purchase checks and notifications.
- **Keyboard:** skip to main content, move between the main tabs and expense-entry tabs with the arrow keys, close dialogs with Escape, and follow the visible focus outline.

## Money Habit Engine

PaisaRoast turns everyday expense tracking into a daily saving habit. These features run in the browser and do not need additional Sarvam API calls.

- **Budget and savings goal:** set a monthly budget (default ₹15,000) and a named savings goal, such as an Emergency Fund of ₹25,000. **Safe to spend today** takes the monthly budget remaining before today, divides it by the days left in the month, including today (IST), and subtracts what you have spent today. Progress bars show budget usage and progress toward the goal, alongside spending by category.
- **Skipped It — Saved:** after a "Should I buy this?" check, mark the purchase as skipped to add it to Money Saved and build a saving streak based on consecutive days with a skipped purchase.
- **24-Hour Cooling-Off Vault:** park an impulse purchase with a countdown. When you decide, mark it as **Dropped it (Saved!)** to add it to your savings, **Bought it** to log an expense, or **Remove** to discard it.
- **Recurring Silent Leaks:** mark subscriptions, bills and autopays as **Monthly Recurring** when logging or editing an expense. See the fixed monthly burn and annualized cost, and stop tracking payments you no longer want to monitor.
- **Smart Habit Nudges:** deterministic, on-device suggestions based on your expenses, savings and cooling-off items, including top weekly spending categories, non-essential spending after 9 PM IST, recurring costs and saving streaks. These are general habit suggestions to verify before making financial decisions.
- **Edit and delete expenses:** correct an expense's item, amount, category or recurring status, or delete it. Totals and charts update immediately.
- **Data controls:** export expenses to CSV, download a full JSON backup, or wipe all local data after confirming. Existing saved expenses and skips from earlier versions are preserved.

## Features

### Log a spend in seconds
- 🎙️ **Voice:** tap the mic and speak. The browser records with MediaRecorder, `/api/stt` sends the audio to Sarvam speech-to-text (converted to 16 kHz WAV), and the transcript is logged automatically.
- ⌨️ **Type:** write naturally, e.g. `Swiggy 420 biryani 50% off coupon` or `1.5k on shoes`.
- ⚡ **Quick-log chips:** one tap on **Chai ₹20**, **Auto ₹50**, **Coffee ₹180** or **Swiggy ₹320** logs that everyday spend.
- ↩️ **Undo:** after logging an expense, tap **Undo** in the notification to remove that entry.
- 📩 **UPI / bank SMS:** paste any Indian debit SMS. A parser pulls out the amount, merchant (VPA or payee) and category, and ignores credit messages.
- 📤 **Share a UPI SMS (Web Share Target):** on Android, install PaisaRoast, then share a bank or UPI debit SMS from Messages, GPay or PhonePe and pick **PaisaRoast**. The app opens with the message filled in on the UPI SMS tab (or the Type tab for plain text), so you can check it and tap log. No SMS-read permission is needed. The same works by opening `/?shared_text=<message>`.

### Understand and control spending
- **Smart categorisation and feedback:** Need / Want / Offer Trap verdict, category, feedback in your chosen tone and a practical saving tip. You can correct the tag with one tap.
- **"Should I buy this?" guard:** enter an item, price and reason. The app works out what share of your remaining monthly budget the price is and how many days of daily budget it uses, then gives a BUY / SKIP verdict with a helpful tip. **Skip & save 🎉** adds the amount to Money Saved. **Cool Off for 24h ⏳** parks it in the Cooling-Off Vault. **I bought it anyway** logs it as an expense.
- **Daily dashboard:** safe-to-spend today, spent today, left this month, Money Saved, Need vs Want vs Offer Trap split, last 7 days chart, category breakdown, expense history with edit, delete and share, and smart skips.
- **Budget settings:** editable monthly budget. The daily safe-to-spend limit is the budget left before today divided by the days left in the month.
- **Shareable spending card:** a 1080×1350 PNG made in the browser with the verdict badge (OFFER TRAP, SMART SKIP, NEED, WANT), the amount, the feedback, and a `#PaisaRoast #SarvamAI` footer. Download it or share it with the native share sheet.

### Made for phones
- **1-tap install (PWA):** installable on a phone home screen (manifest, icons, service worker) and opens full screen like an app. Open **More → Install app** and tap **Install App** when it is available. On iPhone and iPad, tap **Share → Add to Home Screen**.
- **Privacy badge:** the footer shows **DPDP · On-device data · No bank login · No SMS**.
- **Clean first visit:** new visitors start with an empty dashboard. Set a budget or choose **Load sample data** in **More**. Sample data is never added unless you ask for it, and **Clear sample data** removes only the sample entries.

### Private and safe to run publicly
- **Private per-visitor storage:** expenses, skips (Money Saved), monthly budget, savings goal, persona, language and the onboarding flag are kept in each visitor's own browser (`localStorage`). No sign-up, no database, and visitors never see or overwrite each other's data. The server keeps no user data.
- **Indian time:** "today", the 7-day chart and monthly budget boundaries always use India Standard Time (Asia/Kolkata), even when the server runs in UTC.
- **Sarvam credit protection:** every Sarvam call is rate limited per visitor IP (default 15 calls per hour) and by a global daily cap (default 150 calls per IST day). When a limit is reached, feedback and translations use the built-in offline engine and voice endpoints reply with a clear message.

## Tech stack

- Node.js 18+ and Express
- Vanilla HTML, CSS and JavaScript (mobile-first, no build step)
- Browser `localStorage` for each visitor's data
- Sarvam AI REST APIs

## Project structure

```
paisaroast/
├── server.js          # Express API + Sarvam integrations + offline fallback engine + rate limiting
├── public/
│   ├── index.html     # Mobile-first UI
│   ├── app.js         # UI logic, localStorage store, recorder, install prompt, share target, canvas share card
│   ├── i18n.js        # Marathi and Hindi interface translations
│   ├── local-engine.js # On-device parsing and offline guidance
│   ├── styles.css
│   ├── manifest.json  # PWA manifest with Web Share Target
│   ├── sw.js          # Service worker (app shell cache)
│   └── icons/
├── test/
│   └── api.test.js    # Offline API and static asset tests
├── .env.example
└── package.json
```

## Deploy on Render

1. Push this repository to GitHub (already at https://github.com/1423pratik/paisaroast).
2. In the [Render dashboard](https://dashboard.render.com), choose **New → Web Service** and connect the `1423pratik/paisaroast` repository.
3. Use these settings:
   - **Runtime:** Node
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Instance type:** Free
4. Add environment variables:
   | Name | Value |
   | --- | --- |
   | `SARVAM_API_KEY` | your Sarvam API key |
   | `RATE_LIMIT_PER_IP_HOURLY` | `15` (optional) |
   | `RATE_LIMIT_GLOBAL_DAILY` | `150` (optional) |

   Do not set `PORT`; Render provides it and the server reads it automatically.
5. Click **Create Web Service**. Render builds the app and gives it an HTTPS address such as `https://paisaroast.onrender.com`. HTTPS is required for the microphone, home-screen install and UPI share target.
6. Open the link on an Android phone in Chrome and open **More**, then tap **Install App**. After installing, PaisaRoast appears in the Android share sheet for shared text.

On the free instance the server sleeps after inactivity, so the first visit after a while can take a few seconds to load. Visitor data is not affected, because it lives in each phone's browser.

## Environment variables

| Name | Default | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | none | Sarvam API key. If empty, the app runs on the offline engine |
| `PORT` | `4100` | HTTP port |
| `RATE_LIMIT_PER_IP_HOURLY` | `15` | Sarvam calls allowed per visitor IP per hour (`0` disables live Sarvam calls) |
| `RATE_LIMIT_GLOBAL_DAILY` | `150` | Sarvam calls allowed in total per IST day (`0` disables live Sarvam calls) |
| `SARVAM_LLM_MODEL`, `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TRANSLATE_MODEL` | see table above | Optional model overrides |

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Server status, configured Sarvam models, call counters, IST time, rate-limit status |
| GET | `/api/config` | Default settings, supported languages and personas |
| POST | `/api/log-expense` | Analyse `text`, `voice` or `sms` input using the `context` (this visitor's settings, expenses, skips) sent by the browser; returns the analysed expense and feedback for the browser to save |
| POST | `/api/parse-sms` | Preview SMS parsing |
| POST | `/api/should-i-buy` | Pre-spend BUY / SKIP check using the `context` sent by the browser |
| POST | `/api/bought-anyway` | Analyse an item you decided to buy after a check; the browser saves it |
| POST | `/api/stt` | Audio upload (`file`) to transcript |
| POST | `/api/tts` | Text to base64 WAV in the persona voice |
| POST | `/api/translate` | Translate text into an Indian language |
| GET / POST | `/api/demo` | Generate sample expenses and skips (dated in IST) for the browser to store |

Editing, tagging, deleting, settings, skips, clearing sample data and deleting all data happen in the browser.

## Privacy and DPDP

PaisaRoast stores saved expenses, savings and settings only in your browser's local storage on your device. There is no account or server-side database. When you log an expense or ask "Should I buy this?", the browser sends your budget summary inputs (settings, expense amounts, dates, categories and skips) along with the text so the feedback can take your budget into account; the server does not store them. Only the text or audio needed for transcription, analysis, translation or speech is sent to Sarvam AI. The API key stays on the server and is never sent to the browser. PaisaRoast never asks for bank login, SMS access or contacts. The microphone is used only while you tap to speak.

The **Privacy & Data** section supports access and erasure controls in line with India's Digital Personal Data Protection (DPDP) Act: **Export CSV** downloads all logged expenses, **Export JSON** downloads a complete backup (settings, expenses, savings and cooling-off items), **Restore JSON backup** reads a previously exported backup on your device and, after confirmation, replaces the current browser data. **Wipe All Local Data** asks for confirmation before clearing this browser's local storage. Settings includes a privacy notice and an optional **Local-only mode**. When enabled, expenses, pasted SMS and purchase checks are processed entirely in the browser, and speech uses the device voice. Cloud voice recording is disabled in this mode; type the expense instead. Turning the mode on stops further online processing of your entries.

These controls help users manage their data; they are not a certification of legal compliance.

## License

MIT
