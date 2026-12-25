# PaisaRoast 🔥

**Track. Get roasted. Save more.**

PaisaRoast is a voice-first Indian expense tracker and spend-roast agent. You log what you spend by speaking, typing, or pasting a UPI/bank SMS. It tags each spend as **Need**, **Want**, or **Offer Trap**, checks it against your daily and monthly budget, and answers back with a funny roast in the voice of a **Strict Indian Parent**, a **Sarcastic Best Friend**, or a **Calm Financial Coach**. Before you buy something, you can ask **"Should I buy this?"**, and every impulse buy you skip is added to your **Money Saved** counter.

**Hackathon:** Sarvam AI Year-End Hackathon
**Track:** Resolution 03: Save More Money

## Why

Most people in India pay by UPI many times a day and lose track of small spends. Sales, coupons and late-night food offers quietly eat the monthly budget. PaisaRoast makes tracking take two seconds and makes saving feel like a game: the roast is the hook, and the budget maths underneath is real and useful every day.

## Sarvam AI products used

| Sarvam product | Model | Used for |
| --- | --- | --- |
| Speech-to-Text (Saaras / Saarika family) | `saaras:v4` | Voice expense logging in English, Hinglish, Hindi and Marathi |
| Chat LLM | `sarvam-105b` | Extracts amount, merchant, category; decides Need / Want / Offer Trap; writes the persona roast and tip; gives BUY / SKIP verdicts |
| Text-to-Speech (Bulbul) | `bulbul:v3` | Speaks the roast aloud, with a different speaker per persona |
| Translate (Mayura) | `mayura:v1` | Translates roasts, tips and verdicts into Hindi, Marathi, Tamil, Telugu, Kannada, Bengali and Gujarati, which Bulbul then speaks |

> Model names follow the current Sarvam API. `sarvam-m`, `bulbul:v2` and `saarika:v2.5` are deprecated on the API, so the app uses their current replacements. Each model can be overridden with the `SARVAM_*_MODEL` environment variables.

If Sarvam is unreachable or the key has no credits, the app keeps working with a built-in offline parser and roast engine, and the device voice for speech. The UI shows which engine produced each roast.

## Features

- **2-second expense logging**
  - 🎙️ **Voice:** tap the mic and speak. The browser records with MediaRecorder, `/api/stt` sends the audio to Sarvam speech-to-text (converted to 16 kHz WAV), and the transcript is logged automatically.
  - 📩 **UPI / bank SMS:** paste any Indian debit SMS. A parser pulls out the amount, merchant (VPA or payee) and category, and ignores credit messages.
  - ⌨️ **Type:** write naturally, e.g. `Swiggy 420 biryani 50% off coupon` or `1.5k on shoes`.
- **Smart categorisation and roasts:** Need / Want / Offer Trap verdict, category, persona roast and a practical saving tip. You can correct the tag with one tap.
- **"Should I buy this?" guard:** enter an item, price and reason. The app works out what share of your remaining monthly budget the price is and how many days of daily budget it uses, then gives a BUY / SKIP verdict with a roast. **I Skipped It! (+Money Saved)** adds the amount to Money Saved. **I bought it anyway** logs it as an expense.
- **Regional language toggle:** English, हिन्दी, मराठी, தமிழ், తెలుగు, ಕನ್ನಡ, বাংলা, ગુજરાતી.
- **Shareable Spend Roast Card:** a 1080×1350 PNG made in the browser with the verdict badge (OFFER TRAP, SMART SKIP, NEED, WANT), the amount, the roast quote and a `#PaisaRoast #SarvamAI` footer. Download it or share it with the native share sheet.
- **Daily dashboard:** safe-to-spend today, daily limit, spent today and this month, left this month, Money Saved, month-used ring, Need vs Want vs Offer Trap split, last 7 days chart, category breakdown, recent expenses with delete and share, and smart skips.
- **Budget settings:** editable monthly budget. The daily safe-to-spend limit is the budget left before today divided by the days left in the month.
- **Clean first visit:** new visitors start with an empty dashboard and a welcome banner offering **Set my budget** or **Load sample data**. Sample data is never added unless you ask for it, and **Reset / Clear demo data** removes only the sample entries.
- **Indian time:** "today", the 7-day chart and monthly budget boundaries always use India Standard Time (Asia/Kolkata), even when the server runs in UTC.
- **Sarvam credit protection:** every Sarvam call is rate limited per visitor IP and by a global daily cap. When a limit is reached, roasts use the built-in offline engine and voice endpoints reply with a clear message.
- **PWA:** installable on a phone home screen (manifest, icons, service worker).
- **Private per-visitor storage:** expenses, skips (Money Saved), monthly budget, savings goal, persona, language and the onboarding flag are kept in each visitor's own browser (`localStorage`). No sign-up, no database, and visitors never see or overwrite each other's data. The server keeps no user data.

## Tech stack

- Node.js 18+ and Express
- Vanilla HTML, CSS and JavaScript (mobile-first, no build step)
- Sarvam AI REST APIs

## Project structure

```
paisaroast/
├── server.js          # Express API + Sarvam integrations + offline fallback engine
├── public/
│   ├── index.html     # Mobile-first UI
│   ├── app.js         # UI logic, recorder, canvas share card
│   ├── styles.css
│   ├── manifest.json  # PWA manifest
│   ├── sw.js          # Service worker (app shell cache)
│   └── icons/
├── .env.example
└── package.json
```

## Run locally

```bash
git clone https://github.com/1423pratik/paisaroast.git
cd paisaroast
npm install
cp .env.example .env        # then put your Sarvam API key in .env
npm start
```

Open http://127.0.0.1:4100 on your computer, or open the same address with your computer's LAN IP on your phone. Microphone access in the browser needs `localhost` or HTTPS.

Get a Sarvam API key from https://dashboard.sarvam.ai (Key Management). You can also pass it as an environment variable instead of using `.env`:

```bash
SARVAM_API_KEY=your_sarvam_api_key_here PORT=4100 npm start
```

`ffmpeg` is optional. When it is installed, browser recordings are converted to 16 kHz WAV before they go to speech-to-text.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Server status, configured Sarvam models, call counters, IST time, rate-limit status |
| GET | `/api/config` | Default settings, supported languages and personas |
| POST | `/api/log-expense` | Analyse `text`, `voice` or `sms` input using the `context` (this visitor's settings, expenses, skips) sent by the browser; returns the analysed expense and roast for the browser to save |
| POST | `/api/parse-sms` | Preview SMS parsing |
| POST | `/api/should-i-buy` | Pre-spend BUY / SKIP check using the `context` sent by the browser |
| POST | `/api/bought-anyway` | Analyse an item you decided to buy after a check; the browser saves it |
| POST | `/api/stt` | Audio upload (`file`) to transcript |
| POST | `/api/tts` | Text to base64 WAV in the persona voice |
| POST | `/api/translate` | Translate text into an Indian language |
| GET / POST | `/api/demo` | Generate sample expenses and skips (dated in IST) for the browser to store |

Editing, tagging, deleting, settings, skips, clearing sample data and deleting all data happen in the browser.

## Privacy

Your expenses stay in your own browser. When you log an expense or ask "Should I buy this?", the browser sends your budget summary inputs (settings, expense amounts, dates, categories and skips) along with the text so the roast can use your budget; the server does not store them. Only the text or audio needed for transcription, analysis, translation or speech is sent to Sarvam AI. The API key stays on the server and is never sent to the browser.

## License

MIT
