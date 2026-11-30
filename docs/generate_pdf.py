"""Generate a clean, selectable-text 8-slide PDF pitch deck for BolKhata using Python stdlib only."""
from pathlib import Path
import textwrap

SLIDES = [
    {
        "tag": "SCALER x WISPR FLOW | BUILD FOR BHARAT | ROUND 2",
        "title": "VoiceBook - Pan-Indian Voice Ledger & Shop Credit Copilot",
        "bullets": [
            "Theme: Livelihoods and Small Business (India's 12M+ Neighborhood Shops)",
            "Core Promise: Replace 35 seconds of English typing and menu-tapping with one 3-second spoken sentence in English, Tamil, Hindi, Kannada, or mixed speech.",
            "Team: Selvakumar K (Solo) | Submission: Working Dockerized Prototype + Demo",
        ],
    },
    {
        "tag": "1. THE PROBLEM",
        "title": "Kirana Owners Lose Rs 3,000-8,000/Month to Unrecorded Udhaar",
        "bullets": [
            "Physical Bottleneck: Over 80% of India's 12-13M kirana, milk, and produce counters are solo-operated. During 7-10 AM and 6-9 PM rush hours (40-60 transactions/day), hands are busy weighing groceries and counting cash.",
            "Typing Apps Fail at the Counter: Unlocking a phone, searching a customer, and typing items in English takes 30-40 seconds per sale and creates queues - causing high 7-day abandonment.",
            "Language & Literacy Barrier: Shopkeepers calculate in Hinglish, Tanglish, or regional languages ('dedh sau rupay', 'adha kilo'), not QWERTY keyboards.",
            "Impact of Leakage: Forgotten credit slips, 45 minutes of nightly paper reconciliation, awkward disputes, and eroded 4-12% net retail margins.",
        ],
    },
    {
        "tag": "2. THE VOICE-FIRST SOLUTION",
        "title": "Speak Naturally in Mixed Speech -> Verified Ledger in 3 Seconds",
        "bullets": [
            "Step 1 (Speak): Tap the 96px mic button and say: 'Ramesh Sharma ko 2 kilo aata aur 1 packet biscuit dedh sau rupay udhaar likh do.'",
            "Step 2 (Parse & Guard): Normalizes code-mixed numbers ('dedh sau' = Rs 150) and extracts items, customer, and credit/payment intent.",
            "Step 3 (Confirm & 10s Undo): Updates balance, shows high-contrast card with 10s voice/tap Undo ('Wrong amount, make it 180'), and speaks a 2-second audio confirmation.",
            "Step 4 (Close & Collect): Ask 'Aaj ka hisaab batao' for spoken daily totals and 1-tap polite regional WhatsApp payment reminders.",
            "Counter Trust Guardrails: Web Audio shop-noise meter blocks silent corruption; duplicate-name detection asks aloud ('Ramesh Auto or Ramesh Sharma?'); offline queue auto-syncs on reconnect.",
        ],
    },
    {
        "tag": "3. USERS & ADDRESSABLE MARKET",
        "title": "Serving India's 12M+ Neighborhood Micro-Retailers",
        "bullets": [
            "TAM (~12-13 Million Outlets): Unorganized kirana stores, vegetable vendors, dairy booths, tea stalls, and neighborhood pharmacies across India.",
            "SAM (~6.5 Million Outlets): Smartphone-enabled Tier-1/2/3 shopkeepers already using UPI and WhatsApp daily who extend recurring monthly credit (udhaar).",
            "SOM (Year 1 Target: 50,000 Stores): Initial rollout across regional clusters in Tamil Nadu, Karnataka, and NCR/UP (~0.8% of SAM), recovering Rs 3,000+/month per store.",
            "Secondary Beneficiaries: Tens of millions of neighborhood households gain transparent, dispute-free credit records and polite regional reminders.",
        ],
    },
    {
        "tag": "4. TECHNICAL ARCHITECTURE",
        "title": "Keyless-First Hybrid Stack Running via One-Command Docker",
        "bullets": [
            "Frontend: React 18, Vite, Tailwind CSS mobile-first counter UI with 96px mic dock and 1-click simulation presets.",
            "Browser Voice Layer: Web Speech API (en-IN, hi-IN, ta-IN, kn-IN), Web Audio ambient shop-noise analyzer, and SpeechSynthesis spoken confirmation.",
            "Backend & Persistence: Node.js 20 + Express + atomic JSON ledger store (zero native C++ dependencies; starts via 'docker compose up' on port 3000 with zero API keys).",
            "Hybrid Intelligence: Deterministic local code-mixed parser handles 80%+ standard utterances at zero cost, with optional GEMINI_API_KEY enhancement and clean fallback.",
        ],
    },
    {
        "tag": "5. THIRD-PARTY DEPENDENCIES & RISK MATRIX",
        "title": "Voice Providers, Model APIs, Cost & Availability Risks",
        "bullets": [
            "Web Speech API & SpeechSynthesis (Prototype): Rs 0 cost, zero key required. Risk: Chrome/Android browser variance & noise degradation. Mitigation: Server ASR + offline audio queue in production.",
            "Indic ASR / TTS (Sarvam AI / Bhashini / Whisper): Needed for production accuracy across 10+ Indian languages. Cost risk: ~Rs 0.30-0.80/min (~Rs 180-400/store/month). Mitigation: 3-5s push-to-talk + local VAD trimming cuts audio volume by 60%.",
            "LLM Extraction (Gemini Flash / Fine-Tuned SLM): Handles complex multi-item ambiguity. Cost/Latency risk: Token spend & API outages. Mitigation: Deterministic local parser handles standard traffic at Rs 0; LLM runs only on fallback.",
            "WhatsApp Business API vs. wa.me Links: Utility templates cost ~Rs 0.12-0.80/msg. Mitigation: Free wa.me pre-filled links for base tier; automated bulk reminders gated to Pro tier.",
        ],
    },
    {
        "tag": "6. GO-TO-MARKET & LAUNCH PLAN",
        "title": "Bottom-Up Distribution via Kirana Clusters & WhatsApp Viral Loops",
        "bullets": [
            "Phase 1 - 90-Day Pilot (500 Stores): Partner with FMCG distributors and local merchant associations in 2 city clusters; 3-minute voice onboarding imports top 20 credit customers.",
            "Pilot Success Targets: >=65% 60-day daily retention (20+ voice entries/day), <5s logging time, >=Rs 3,000/month recovered udhaar, and 30% faster repayment cycles.",
            "Phase 2 - Viral Loop: Every polite regional WhatsApp payment reminder includes a subtle 'Powered by BolKhata' footer reaching neighboring vendors and customers organically.",
            "Revenue Model: Free core voice ledger; Rs 199/month Pro tier (automated bulk WhatsApp nudges, voice stock alerts, GST export) + NBFC/UPI working-capital credit referrals from verified cash-flow logs.",
        ],
    },
    {
        "tag": "7. ROUND 3 ROADMAP (ON-CAMPUS FINALE)",
        "title": "Scaling from Round 2 Prototype to Production Counter Copilot",
        "bullets": [
            "Indic Streaming ASR: Integrate Sarvam Saaras / Bhashini streaming ASR for native Tamil, Hindi, Kannada, Marathi, and Telugu code-mixed speech.",
            "Hands-Free Wake Word & UPI QR Closing: Always-on counter mode plus automatic UPI payment QR links inside WhatsApp reminders.",
            "Voice Inventory Deduction: Automatically decrement fast-moving staples (milk, atta, cooking oil) from spoken sales and alert before stockouts.",
            "Submission Ready: Public GitHub repo, zero-key 'docker compose up', <=3 min live voice YouTube demo, and selectable-text Pitch Deck PDF.",
        ],
    },
]


def escape_pdf_text(s: str) -> str:
    return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def build_page_stream(slide: dict, page_num: int, total: int) -> bytes:
    cmds = []
    # Top accent bar (landscape A4: 842 x 595 pt)
    cmds.append("0.06 0.09 0.16 rg 0 535 842 60 re f")
    cmds.append("0.96 0.62 0.04 rg 0 531 842 4 re f")

    # Tag inside header
    cmds.append("BT /F2 10 Tf 0.99 0.83 0.30 rg 48 568 Td (" + escape_pdf_text(slide["tag"]) + ") Tj ET")
    # Slide title inside header
    cmds.append("BT /F2 17 Tf 1 1 1 rg 48 546 Td (" + escape_pdf_text(slide["title"]) + ") Tj ET")

    # Body bullets
    y = 492
    for bullet in slide["bullets"]:
        wrapped = textwrap.wrap(bullet, width=92)
        for idx, line in enumerate(wrapped):
            prefix = "- " if idx == 0 else "  "
            font = "/F2" if idx == 0 and ":" in line else "/F1"
            cmds.append(f"BT {font} 12 Tf 0.12 0.16 0.23 rg 52 {y} Td ({escape_pdf_text(prefix + line)}) Tj ET")
            y -= 18
        y -= 10

    # Footer
    cmds.append("0.88 0.90 0.94 RG 1 w 48 42 m 794 42 l S")
    footer_left = "VoiceBook | Scaler x Wispr Flow Hackathon (Build for Bharat)"
    footer_right = f"Slide {page_num} of {total}"
    cmds.append(f"BT /F1 9 Tf 0.40 0.45 0.52 rg 48 26 Td ({escape_pdf_text(footer_left)}) Tj ET")
    cmds.append(f"BT /F1 9 Tf 0.40 0.45 0.52 rg 730 26 Td ({escape_pdf_text(footer_right)}) Tj ET")

    return "\n".join(cmds).encode("latin-1", errors="replace")


def write_pdf(out_path: Path):
    objects = []

    def add_obj(body: bytes) -> int:
        objects.append(body)
        return len(objects)

    # 1: Catalog, 2: Pages (placeholders updated after page creation)
    add_obj(b"")
    add_obj(b"")
    font1_id = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    font2_id = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

    page_ids = []
    total = len(SLIDES)
    for i, slide in enumerate(SLIDES, start=1):
        stream = build_page_stream(slide, i, total)
        content_id = add_obj(
            f"<< /Length {len(stream)} >>\nstream\n".encode("ascii")
            + stream
            + b"\nendstream"
        )
        page_id = add_obj(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] "
            f"/Resources << /Font << /F1 {font1_id} 0 R /F2 {font2_id} 0 R >> >> "
            f"/Contents {content_id} 0 R >>".encode("ascii")
        )
        page_ids.append(page_id)

    kids = " ".join(f"{pid} 0 R" for pid in page_ids)
    objects[0] = b"<< /Type /Catalog /Pages 2 0 R >>"
    objects[1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("ascii")

    pdf_parts = [b"%PDF-1.4\n"]
    offsets = [0]
    for idx, obj in enumerate(objects, start=1):
        offsets.append(sum(len(p) for p in pdf_parts))
        pdf_parts.append(f"{idx} 0 obj\n".encode("ascii") + obj + b"\nendobj\n")

    xref_pos = sum(len(p) for p in pdf_parts)
    xref = [f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii")]
    for off in offsets[1:]:
        xref.append(f"{off:010d} 00000 n \n".encode("ascii"))

    trailer = (
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref_pos}\n%%EOF\n"
    ).encode("ascii")

    out_path.write_bytes(b"".join(pdf_parts + xref + [trailer]))


if __name__ == "__main__":
    target = Path(__file__).resolve().parent / "VoiceBook-Pitch-Deck.pdf"
    write_pdf(target)
    print(f"Generated {target} ({target.stat().st_size} bytes)")

