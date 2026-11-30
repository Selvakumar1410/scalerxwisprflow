# VoiceBook — 2.5-Minute YouTube Demo Script (Max 3:00)

**Setup before recording:**
- Open Chrome/Edge at `http://localhost:3000`.
- Click the Reset button once so the starter 6 customers look clean.

---

## Shot-by-Shot Script (~2 min 30 sec)

### 0:00 – 0:25 | The Problem & Hook
- **On screen:** VoiceBook AI Voice Copilot workspace (`English` mode).
- **Voiceover:** *"Across India, 12 million solo neighborhood shopkeepers lose ₹3,000 to ₹8,000 every month because during rush hour their hands are busy weighing groceries—they can't stop to type credit entries into complex apps. This is VoiceBook: a pan-Indian, voice-first shop ledger."*

### 0:25 – 0:55 | Live Voice Credit Entry (Continuous Listening + Live Chips)
- **Action:** Tap the mic button and speak naturally:
  > *"Ramesh Sharma took 2 kg rice and 1 packet biscuit 150 rupees credit"*
- **Point out on screen:**
  - Non-blocking floating voice popup keeps customer names visible.
  - Live chips light up (`✓ Ramesh Sharma`, `✓ ₹150`, `✓ Credit`).
  - Green confirmation card + 10-second Undo timer + spoken confirmation.

### 0:55 – 1:30 | True Multilingual Mode (Tamil / Hindi / Kannada)
- **Action 1:** Click **`தமிழ்`** in the top bar. Show the entire UI, presets, and mic prompt switch to Tamil.
- **Action 2:** Speak or run: *"ரமேஷ் சர்மா 2 கிலோ அரிசி 150 ரூபாய் கடன் எழுது"* and *"லட்சுமி அம்மா 200 ரூபாய் கொடுத்தாங்க"* → VoiceBook confirms strictly in Tamil.
- **Action 3:** Switch to **`हिन्दी`** and show Devanagari credit confirmation strictly in Hindi.

### 1:30 – 2:00 | Duplicate Disambiguation, Noise Guard & Offline Sync
- **Action 1:** Trigger `"Add 140 rupees credit for Ramesh"` → shows duplicate-name disambiguation (`Ramesh Sharma` vs `Ramesh Auto`) without guessing silently.
- **Action 2:** Trigger `Noise Guard` → blocks noisy/low-confidence input before corrupting balances.
- **Action 3:** Toggle **Offline** on → log an entry (`Offline saved`) → toggle **Online** → auto-syncs.

### 2:00 – 2:30 | Today's Summary, WhatsApp Nudges & Zero-Key Docker
- **Action:** Click **Today's Summary** + open **WhatsApp Nudges** tab showing localized reminder previews (`Send via WhatsApp`).
- **Voiceover:** *"Starts with one command `docker compose up`, requires zero API keys, and gives India's shopkeepers a trusted hands-free ledger in 3 seconds. Thank you."*
