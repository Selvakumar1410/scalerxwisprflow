# VoiceBook — Voice-First Shop Ledger for India

> **Scaler × Wispr Flow Hackathon (Build for Bharat · Round 2)**  
> **Theme:** Livelihoods and Small Business

VoiceBook is a hands-free, pan-Indian multilingual voice ledger built for India's 12M+ solo neighborhood shops, provision stores, milk booths, and street vendors. During peak counter rush, shopkeepers speak naturally in **English, Tamil, Hindi, Kannada, or mixed speech** to log credit entries, cash repayments, edits/undo, daily closing summaries, and polite regional WhatsApp payment reminders.

---

## Quick Start (Zero API Keys Required)

### Option 1: Docker Compose (Recommended)
```bash
docker compose up --build
```
Open **http://localhost:3000** in Chrome/Edge (recommended for Web Speech API microphone support).

- **No `.env` file or secret keys required.** The app boots immediately with a built-in deterministic code-mixed voice parser, browser SpeechRecognition + SpeechSynthesis, and 6 pre-seeded Indian customer accounts.
- Optional AI enhancement: copy `.env.example` to `.env` and add `GEMINI_API_KEY` if you want LLM fallback parsing. If omitted, the UI displays *"Optional AI key not set · Running local voice engine"* and runs end-to-end without keys.

### Option 2: Local Node.js (Node 20+)
```bash
npm install
npm run build
npm start
```
For development with hot reload (`http://localhost:5173`):
```bash
npm run dev
```

### Run Automated Tests
```bash
npm test
```

---

## Core Voice Flow & Edge-Case Handling

| Flow / Edge Case | Example Spoken Utterance | System Behavior |
| :--- | :--- | :--- |
| **Hinglish Credit** | *"Ramesh Sharma ko 2 kilo aata aur 1 packet biscuit dedh sau rupay udhaar likh do"* | Normalizes *"dedh sau"* → `₹150`, extracts items, updates balance, speaks confirmation. |
| **Tanglish Payment** | *"Lakshmi Amma 200 rupees balance kuduthanga"* | Deducts `₹200`, records cash repayment, speaks remaining balance. |
| **Duplicate Name** | *"Add 140 rupees credit for Ramesh"* | Detects 2 matches (*Ramesh Auto* vs *Ramesh Sharma*) and asks aloud before saving. |
| **High Shop Noise** | Loud background audio / low confidence | Blocks silent save; prompts user to repeat name and amount closer to the mic. |
| **10s Voice Edit / Undo** | *"Wrong amount, make it 180"* or *"Cancel last entry"* | Edits or deletes the latest entry and recalculates customer balance immediately. |
| **Closing & Nudges** | *"Aaj ka hisaab batao"* / *"Send reminders over 500"* | Speaks daily totals + top debtors and generates localized `wa.me` WhatsApp links. |
| **Offline Resilience** | Toggle **Offline** or lose connectivity | Saves voice entries in `localStorage` queue and auto-syncs when online. |

---

## Architecture Overview

- **Frontend (`client/`):** React 18 + Vite + Tailwind CSS mobile-first counter UI, `Web Speech API` (`en-IN`, `hi-IN`, `ta-IN`, `kn-IN`), `Web Audio API` ambient shop-noise meter, `SpeechSynthesis` audio readback, and 1-click voice simulation presets for mic-less evaluation.
- **Backend (`server/`):** Node 20 + Express serving `/api/*` and the production `dist/` bundle on port `3000`.
- **Storage (`data/ledger.json`):** Zero-native-dependency atomic JSON store pre-seeded with 6 Indian shop accounts (`Ramesh Sharma`, `Ramesh Auto`, `Lakshmi Amma`, `Suresh Chai`, `Abdul Bhai`, `Priya Hostel`).

---

## Environment Variables (`.env.example`)

| Variable | Required? | Description |
| :--- | :--- | :--- |
| `PORT` | Optional | Server port (defaults to `3000`) |
| `GEMINI_API_KEY` | Optional | Optional Gemini Flash API key for LLM parse boost; app runs cleanly without it |

