import { getMsg, normalizeLang } from './i18n.js';

/**
 * Multilingual & code-mixed (Tamil, Hindi, Kannada, Tanglish, Hinglish, English)
 * deterministic voice parser for BolKhata. Works 100% locally with zero API keys,
 * with optional Gemini API enhancement when GEMINI_API_KEY is configured.
 */

const UNIT_WORDS = {
  ek: 1, one: 1, onnu: 1,
  do: 2, two: 2, rendu: 2,
  teen: 3, three: 3, moonu: 3,
  chaar: 4, char: 4, four: 4, naalu: 4,
  paanch: 5, panch: 5, five: 5, anju: 5,
  che: 6, chhe: 6, six: 6, aaru: 6,
  saat: 7, seven: 7, ezhu: 7,
  aath: 8, eight: 8, ettu: 8,
  nau: 9, nine: 9, onbathu: 9,
  das: 10, ten: 10, patthu: 10,
  bees: 20, twenty: 20, iruvathu: 20,
  tees: 30, thirty: 30,
  chaalis: 40, forty: 40,
  pachaas: 50, pachas: 50, fifty: 50, aimbathu: 50,
  saath: 60, sixty: 60,
  sattar: 70, seventy: 70,
  assi: 80, eighty: 80,
  nabbe: 90, ninety: 90,
};

// Native Tamil / Hindi / Kannada script transliteration helpers for customer names, units & numbers
const INDIC_REPLACEMENTS = [
  // Tamil customer names (handles dative suffixes like -வுக்கு, -க்கு, -கு, -இடம் & ஷ/ச variants)
  [/(?:ரமேஷ்|ரமேஸ்)\s*(?:சர்மா|ஷர்மா)(?:வுக்கு|விற்கு|க்கு|கு|இடம்|ஆல்)?/g, ' Ramesh Sharma '],
  [/(?:ரமேஷ்|ரமேஸ்)\s*ஆட்டோ(?:வுக்கு|க்கு|கு|இடம்)?/g, ' Ramesh Auto '],
  [/(?:ரமேஷ்|ரமேஸ்)(?:ுக்கு|வுக்கு|க்கு|கு|இடம்|ஆல்)?/g, ' Ramesh '],
  [/(?:லட்சுமி|லக்ஷ்மி|லச்சுமி)\s*அம்மா(?:வுக்கு|க்கு|கு|இடம்)?/g, ' Lakshmi Amma '],
  [/(?:லட்சுமி|லக்ஷ்மி|லச்சுமி)(?:க்கு|வுக்கு|கு|இடம்)?/g, ' Lakshmi '],
  [/(?:சுரேஷ்|சுரேஸ்)\s*சாய்(?:க்கு|கு)?|(?:சுரேஷ்|சுரேஸ்)(?:ுக்கு|வுக்கு|க்கு|கு|இடம்)?/g, ' Suresh '],
  [/அப்துல்\s*பாய்(?:க்கு|கு)?|அப்துல்(?:ுக்கு|லுக்கு|க்கு|கு|இடம்)?/g, ' Abdul '],
  [/பிரியா\s*ஹாஸ்டல்(?:ுக்கு|க்கு)?|பிரியா(?:வுக்கு|க்கு|கு|இடம்)?/g, ' Priya '],
  [/கிலோ/g, ' kilo '],
  [/லிட்டர்/g, ' litre '],
  [/பாக்கெட்/g, ' packet '],
  [/ரூபாய்|ரூபா|ருபீஸ்|ரூபீஸ்/g, ' rupees '],
  [/அரிசி/g, 'rice'],
  [/பால்/g, 'milk'],
  [/சர்க்கரை/g, 'sugar'],
  [/எண்ணெய்/g, 'oil'],
  [/நூறு/g, '100'],
  [/இருநூறு/g, '200'],
  [/முந்நூறு/g, '300'],
  [/நாநூறு/g, '400'],
  [/ஐநூறு/g, '500'],
  [/ஆயிரம்/g, '1000'],
  [/ஒன்று|ஒரு/g, '1'],
  [/இரண்டு|ரெண்டு/g, '2'],
  [/மூன்று|மூணு/g, '3'],
  [/அரை/g, '0.5'],
  [/கடன்|உதார்|பற்று|எழுது|சேர்|போடு|சென்ட்\s*பண்ணனும்|சென்ட்\s*பண்ணு|சென்ட்|அனுப்பணும்|அனுப்பு/g, ' udhaar '],
  [/கொடுத்தாங்க|கொடுத்தார்|கொடுத்தா|வசூல்|பணம்|செலுத்தினார்/g, ' paid '],
  [/கணக்கு|மொத்தம்|இன்றைய/g, ' hisaab '],
  [/நினைவூட்டல்|வாட்ஸ்அப்/g, ' reminder '],
  [/ரத்து|நீக்கு|தவறு/g, ' undo '],

  // Hindi Devanagari customer names & keywords
  [/रमेश\s*शर्मा/g, 'Ramesh Sharma'],
  [/रमेश\s*ऑटो/g, 'Ramesh Auto'],
  [/रमेश/g, 'Ramesh'],
  [/लक्ष्मी\s*अम्मा|लक्ष्मी/g, 'Lakshmi'],
  [/सुरेश/g, 'Suresh'],
  [/अब्दुल/g, 'Abdul'],
  [/प्रिया/g, 'Priya'],
  [/किलो/g, ' kilo '],
  [/लीटर/g, ' litre '],
  [/पैकेट/g, ' packet '],
  [/रुपये|रुपए|रुपया/g, ' rupees '],
  [/चावल/g, 'chawal'],
  [/आटा/g, 'aata'],
  [/दूध/g, 'milk'],
  [/चीनी/g, 'sugar'],
  [/तेल/g, 'oil'],
  [/डेढ़\s*सौ/g, '150'],
  [/ढाई\s*सौ/g, '250'],
  [/सौ/g, '100'],
  [/हज़ार|हजार/g, '1000'],
  [/आधा/g, '0.5'],
  [/उधार|लिख\s*दो|लिखो/g, ' udhaar '],
  [/जमा|दिया|दिए|नकद/g, ' paid '],
  [/हिसाब/g, ' hisaab '],
  [/रिमाइंडर|व्हाट्सएप/g, ' reminder '],
  [/रद्द|हटाओ/g, ' undo '],

  // Kannada script customer names & keywords
  [/ರಮೇಶ್\s*ಶರ್ಮಾ/g, 'Ramesh Sharma'],
  [/ರಮೇಶ್\s*ಆಟೋ/g, 'Ramesh Auto'],
  [/ರಮೇಶ್/g, 'Ramesh'],
  [/ಲಕ್ಷ್ಮಿ/g, 'Lakshmi'],
  [/ಸುರೇಶ್/g, 'Suresh'],
  [/ಅಬ್ದುಲ್/g, 'Abdul'],
  [/ಪ್ರಿಯಾ/g, 'Priya'],
  [/ಕೆಜಿ|ಕಿಲೋ/g, ' kilo '],
  [/ಲೀಟರ್/g, ' litre '],
  [/ರೂಪಾಯಿ/g, ' rupees '],
  [/ಅಕ್ಕಿ/g, 'rice'],
  [/ಹಾಲು/g, 'milk'],
  [/ಸಾಲ|ಉದ್ರಿ/g, ' udhaar '],
  [/ಕೊಟ್ಟರು|ನಗದು/g, ' paid '],
  [/ಲೆಕ್ಕ/g, ' hisaab '],
  [/ರದ್ದು/g, ' undo '],
];

const COMPOUND_NUMBER_PHRASES = [
  [/\bdedh\s*sau\b/gi, '150'],
  [/\bdhai\s*sau\b/gi, '250'],
  [/\bsadhe\s*teen\s*sau\b/gi, '350'],
  [/\bsadhe\s*chaar\s*sau\b/gi, '450'],
  [/\bek\s*sau\b/gi, '100'],
  [/\bdo\s*sau\b/gi, '200'],
  [/\bteen\s*sau\b/gi, '300'],
  [/\bchaar\s*sau\b/gi, '400'],
  [/\bpaanch\s*sau\b/gi, '500'],
  [/\bpanch\s*sau\b/gi, '500'],
  [/\bek\s*hazaar\b/gi, '1000'],
  [/\bdo\s*hazaar\b/gi, '2000'],
  [/\bnooru\b/gi, '100'],
  [/\birunooru\b/gi, '200'],
  [/\bmunnooru\b/gi, '300'],
  [/\bainooru\b/gi, '500'],
  [/\baayiram\b/gi, '1000'],
  [/\bone\s*hundred\b/gi, '100'],
  [/\btwo\s*hundred\b/gi, '200'],
  [/\bthree\s*hundred\b/gi, '300'],
  [/\bfour\s*hundred\b/gi, '400'],
  [/\bfive\s*hundred\b/gi, '500'],
  [/\bone\s*thousand\b/gi, '1000'],
  [/\b(?:adha|aadha|arai)\s*(?=kg|kilo|kilos|l|litre|liter|dozen)/gi, '0.5 '],
];

const UNIT_ALIASES = {
  kg: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg',
  gm: 'g', gram: 'g', grams: 'g', g: 'g',
  l: 'L', litre: 'L', litres: 'L', liter: 'L', liters: 'L',
  packet: 'packet', packets: 'packet', pack: 'packet',
  bottle: 'bottle', bottles: 'bottle',
  dozen: 'dozen', piece: 'pcs', pieces: 'pcs', pcs: 'pcs',
};

const STOP_NAMES = new Set([
  'add', 'put', 'give', 'gave', 'paid', 'pay', 'took', 'take', 'credit', 'udhaar',
  'udhar', 'cash', 'rupees', 'rupay', 'rs', 'inr', 'balance', 'amount', 'rupaye',
  'likh', 'likho', 'kardo', 'karo', 'please', 'for', 'from', 'to', 'the', 'and',
  'ko', 'ne', 'ka', 'ki', 'ke', 'me', 'mein', 'on', 'his', 'her', 'my', 'aaj',
  'today', 'send', 'reminder', 'reminders', 'whatsapp', 'cancel', 'undo', 'last',
  'entry', 'wrong', 'make', 'it', 'change', 'bhai', 'ji', 'amma', 'auto', 'chai',
  'kuduthanga', 'vaanginanga', 'kadan', 'jama', 'vasool', 'hisaab',
]);

export function hasConfiguredGeminiKey() {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && !key.startsWith('your_optional'));
}

export function normalizeMultilingualText(text) {
  let out = text;
  for (const [pattern, replacement] of INDIC_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  for (const [pattern, replacement] of COMPOUND_NUMBER_PHRASES) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(/\b([a-z]+)\b/gi, (match) => {
    const lower = match.toLowerCase();
    return Object.prototype.hasOwnProperty.call(UNIT_WORDS, lower)
      ? String(UNIT_WORDS[lower])
      : match;
  });
  return out.replace(/\s+/g, ' ').trim();
}

export function detectLanguageTag(rawText, preferredLang = 'en-IN') {
  const lower = rawText.toLowerCase();
  if (/[\u0B80-\u0BFF]/.test(rawText) || /\b(kuduthanga|vaanginanga|kadan|nooru|irunooru|ainooru|rendu|onnu|moonu|arai|pannunga)\b/.test(lower)) {
    return 'Tamil / Tanglish';
  }
  if (/[\u0900-\u097F]/.test(rawText) || /\b(udhaar|udhar|rupay|rupaye|likh|jama|diya|diye|hisaab|aaj|kilo|aata|chawal|tel|dedh|dhai|karo|bhejo|batao|ne|ko)\b/.test(lower)) {
    return 'Hindi / Hinglish';
  }
  if (/[\u0C80-\u0CFF]/.test(rawText)) {
    return 'Kannada';
  }
  if (preferredLang === 'ta-IN') return 'Tamil / EN';
  if (preferredLang === 'hi-IN') return 'Hindi / EN';
  if (preferredLang === 'kn-IN') return 'Kannada / EN';
  return 'Indian English';
}

export function extractItemsAndCleanText(normalizedText) {
  const items = [];
  const itemRegex =
    /\b(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|gm|gram|grams|l|litre|litres|liter|liters|packet|packets|pack|bottle|bottles|dozen|piece|pieces|pcs)\s+(?:of\s+)?([a-zA-Z]+(?:\s+(?!and\b|aur\b|rupees\b|rupay\b|rupaye\b|rs\b|for\b|to\b|on\b|credit\b|udhaar\b|udhar\b|cash\b|paid\b|put\b|add\b|likh\b)[a-zA-Z]+)?)/gi;

  const cleanedText = normalizedText.replace(
    itemRegex,
    (_, qty, rawUnit, itemName) => {
      const unit = UNIT_ALIASES[rawUnit.toLowerCase()] || rawUnit.toLowerCase();
      items.push(`${qty} ${unit} ${itemName.trim()}`);
      return ' ';
    }
  );

  return { items, cleanedText };
}

export function extractAmount(textWithoutItems) {
  const currencyPatterns = [
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)/i,
    /(\d+(?:\.\d+)?)\s*(?:rupees|rupee|rupaye|rupay|rs\.?|inr|\/-)\b/i,
  ];
  for (const regex of currencyPatterns) {
    const match = textWithoutItems.match(regex);
    if (match) return Math.round(Number(match[1]));
  }

  const numbers = [...textWithoutItems.matchAll(/\b(\d+(?:\.\d+)?)\b/g)].map(
    (m) => Number(m[1])
  );
  if (numbers.length > 0) {
    return Math.round(numbers[numbers.length - 1]);
  }
  return null;
}

export function matchCustomers(normalizedText, customers) {
  const lower = normalizedText.toLowerCase();
  const normalizedTokens = lower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const exactFullMatches = customers.filter((c) =>
    lower.includes(c.name.toLowerCase())
  );
  if (exactFullMatches.length === 1) {
    return { status: 'matched', customer: exactFullMatches[0] };
  }
  if (exactFullMatches.length > 1) {
    return { status: 'ambiguous', candidates: exactFullMatches };
  }

  const tokenMatches = customers.filter((c) => {
    const nameTokens = c.name.toLowerCase().split(/\s+/);
    return nameTokens.some(
      (nt) => nt.length >= 3 && !STOP_NAMES.has(nt) && normalizedTokens.includes(nt)
    );
  });

  if (tokenMatches.length === 1) {
    return { status: 'matched', customer: tokenMatches[0] };
  }
  if (tokenMatches.length > 1) {
    return { status: 'ambiguous', candidates: tokenMatches };
  }

  return { status: 'none', candidates: [] };
}

export function inferNewCustomerName(normalizedText, rawText = '') {
  const patterns = [
    /\b(?:for|from|to)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/,
    /\b([A-Za-z]{3,})\s+(?:ko|ne|paid|gave|took|kuduthanga|vaanginanga)\b/i,
    /^([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})?)/,
  ];
  for (const regex of patterns) {
    const match = normalizedText.match(regex);
    if (match) {
      const candidate = match[1].trim();
      const lower = candidate.toLowerCase();
      if (!STOP_NAMES.has(lower)) {
        return candidate.charAt(0).toUpperCase() + candidate.slice(1);
      }
    }
  }

  // Fallback for non-seeded Indic script names (e.g. "கார்த்திக் 200 ரூபாய் கடன்")
  const indicFirstWord = (rawText || '').trim().match(/^([\u0B80-\u0BFF\u0900-\u097F\u0C80-\u0CFF]{2,})/);
  if (indicFirstWord) {
    const token = indicFirstWord[1].replace(/(?:வுக்கு|விற்கு|க்கு|கு|இடம்|ஆல்)$/, '');
    const indicStop = /^(?:வணக்கம்|நமஸ்தே|கடன்|ரூபாய்|கிலோ|இன்றைய|கணக்கு|உதார்|என்ன|ஏதோ|இல்லை|நான்|हिसाब|उधार|नमस्ते|कुछ|नहीं|क्या|मुझे|मैं|ನಮಸ್ಕಾರ|ಸಾಲ|ಲೆಕ್ಕ|ಏನು|ಇಲ್ಲ)$/;
    if (token.length >= 2 && !indicStop.test(token)) {
      return token;
    }
  }
  return null;
}

export function detectIntent(normalizedText) {
  const lower = normalizedText.toLowerCase();

  if (
    /^(?:hello|hi|hey|vanakkam|namaste|namaskara|namaskaram|வணக்கம்|नमस्ते|ನಮಸ್ಕಾರ)[!.\s]*$/i.test(
      normalizedText.trim()
    )
  ) {
    return 'greeting';
  }
  if (/\b(cancel|undo|delete\s+last|remove\s+last|hatao|galat\s+entry)\b/.test(lower)) {
    return 'undo';
  }
  if (
    /\b(wrong\s+amount|make\s+it|change\s+last|edit\s+last|update\s+last|nahi\s+\d+|kar\s*do)\b/.test(lower) &&
    !/\b(udhaar|udhar|credit|paid|gave|took|liya|liye)\b/.test(lower)
  ) {
    return 'edit_last';
  }
  if (/\b(hisaab|hisab|summary|how\s+much\s+credit|total\s+today|today\s+sales|kitna\s+udhaar|daily\s+report)\b/.test(lower)) {
    return 'summary';
  }
  if (/\b(reminder|reminders|remind|whatsapp|nudge|bhejo|owing\s+over|se\s+zyada)\b/.test(lower)) {
    return 'reminders';
  }
  if (/\b(paid|pay|gave|cash|jama|diya|diye|kuduthanga|kuduthaan|vasool|received|wapas\s+kiya)\b/.test(lower)) {
    return 'payment';
  }
  return 'credit';
}

async function tryGeminiParse(rawText, customers) {
  if (!hasConfiguredGeminiKey()) return null;

  const customerNames = customers.map((c) => c.name).join(', ');
  const prompt = `Extract kirana voice ledger intent from: "${rawText}".
Known customers: [${customerNames}].
Return ONLY valid JSON:
{"intent":"credit|payment|undo|edit_last|summary|reminders","customerQuery":"string|null","amount":number|null,"items":["string"],"threshold":number|null}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const apiKey = process.env.GEMINI_API_KEY.trim();
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function parseVoiceUtterance({
  transcript = '',
  confidence = 0.92,
  noiseLevel = 0.2,
  preferredLang = 'en-IN',
  customers = [],
  pendingContext = null,
}) {
  const lang = normalizeLang(preferredLang);
  const rawText = (transcript || '').trim();
  const detectedLang = detectLanguageTag(rawText, lang);

  if (!rawText || noiseLevel > 0.72 || confidence < 0.55) {
    return {
      status: 'low_confidence',
      detectedLang,
      spokenReply: getMsg(lang, 'lowConfidence'),
    };
  }

  const normalized = normalizeMultilingualText(rawText);

  if (pendingContext?.type === 'disambiguation') {
    const match = matchCustomers(normalized, pendingContext.candidates || customers);
    if (match.status === 'matched') {
      return {
        status: 'ready',
        intent: pendingContext.intent || 'credit',
        customer: match.customer,
        amount: pendingContext.amount,
        items: pendingContext.items || [],
        detectedLang,
        parserUsed: 'local-followup',
      };
    }
  }

  if (pendingContext?.type === 'needs_amount') {
    const followUpAmount = extractAmount(normalized);
    if (followUpAmount && followUpAmount > 0) {
      return {
        status: 'ready',
        intent: pendingContext.intent || 'credit',
        customer: pendingContext.customer,
        newCustomerName: pendingContext.newCustomerName,
        amount: followUpAmount,
        items: pendingContext.items || [],
        detectedLang,
        parserUsed: 'local-followup',
      };
    }
  }

  let intent = detectIntent(normalized);
  const { items, cleanedText } = extractItemsAndCleanText(normalized);
  let amount = extractAmount(cleanedText);
  let parserUsed = 'local-keyless';

  const geminiResult = await tryGeminiParse(rawText, customers);
  if (geminiResult && geminiResult.intent) {
    intent = geminiResult.intent;
    if (typeof geminiResult.amount === 'number' && geminiResult.amount > 0) {
      amount = Math.round(geminiResult.amount);
    }
    parserUsed = 'hybrid-gemini';
  }

  if (intent === 'greeting') {
    return { status: 'ready', intent: 'greeting', detectedLang, parserUsed };
  }
  if (intent === 'undo') {
    return { status: 'ready', intent: 'undo', detectedLang, parserUsed };
  }
  if (intent === 'summary') {
    return { status: 'ready', intent: 'summary', detectedLang, parserUsed };
  }
  if (intent === 'reminders') {
    const threshold = amount && amount > 0 ? amount : 500;
    return { status: 'ready', intent: 'reminders', threshold, detectedLang, parserUsed };
  }
  if (intent === 'edit_last') {
    if (!amount || amount <= 0) {
      return {
        status: 'needs_amount',
        intent: 'edit_last',
        detectedLang,
        spokenReply: getMsg(lang, 'needsEditAmount'),
      };
    }
    return { status: 'ready', intent: 'edit_last', amount, detectedLang, parserUsed };
  }

  const customerQuery = geminiResult?.customerQuery
    ? normalizeMultilingualText(geminiResult.customerQuery)
    : normalized;
  const custMatch = matchCustomers(customerQuery, customers);

  if (custMatch.status === 'ambiguous') {
    const names = custMatch.candidates.map((c) => c.name).join(' / ');
    return {
      status: 'needs_disambiguation',
      intent,
      candidates: custMatch.candidates,
      amount,
      items,
      detectedLang,
      spokenReply: getMsg(lang, 'disambiguate', { names }),
    };
  }

  const newCustomerName =
    custMatch.status === 'none' ? inferNewCustomerName(normalized, rawText) : null;

  if (custMatch.status === 'none' && !newCustomerName) {
    return {
      status: 'needs_customer',
      intent,
      amount,
      items,
      detectedLang,
      spokenReply: getMsg(lang, 'needsCustomer'),
    };
  }

  if (!amount || amount <= 0) {
    const targetName = custMatch.customer?.name || newCustomerName;
    return {
      status: 'needs_amount',
      intent,
      customer: custMatch.customer || null,
      newCustomerName,
      items,
      detectedLang,
      spokenReply: getMsg(lang, 'needsAmount', {
        targetName,
        isPayment: intent === 'payment',
      }),
    };
  }

  return {
    status: 'ready',
    intent,
    customer: custMatch.customer || null,
    newCustomerName,
    amount,
    items,
    detectedLang,
    parserUsed,
  };
}
