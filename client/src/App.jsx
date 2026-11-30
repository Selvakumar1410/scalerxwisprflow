import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  CloudOff,
  MessageCircle,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, UI_COPY } from './data/locales.js';
import { useVoiceEngine } from './hooks/useVoiceEngine.js';

const OFFLINE_QUEUE_KEY = 'voicebook_offline_queue_v1';

function formatRupees(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function loadOfflineQueue() {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

export default function App() {
  const [selectedLang, setSelectedLang] = useState('en-IN');
  const copy = UI_COPY[selectedLang] || UI_COPY['en-IN'];

  const [health, setHealth] = useState({
    parserMode: 'local-keyless',
    keyStatus: 'key not set',
  });
  const [ledger, setLedger] = useState({
    customers: [],
    transactions: [],
    summary: {
      todayCredit: 0,
      todayCash: 0,
      totalPendingUdhaar: 0,
      topDebtors: [],
    },
  });
  const [activeTab, setActiveTab] = useState('ledger');
  const [manualInput, setManualInput] = useState('');
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState(loadOfflineQueue);
  const [feedback, setFeedback] = useState(null);
  const [pendingContext, setPendingContext] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [undoSecondsLeft, setUndoSecondsLeft] = useState(0);
  const undoTimerRef = useRef(null);

  const isOffline = simulateOffline || !navigator.onLine;

  const refreshState = useCallback(async () => {
    try {
      const [hRes, lRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/ledger'),
      ]);
      if (hRes.ok) setHealth(await hRes.json());
      if (lRes.ok) setLedger(await lRes.json());
    } catch {
      // keep existing UI state if offline
    }
  }, []);

  useEffect(() => {
    refreshState();
  }, [refreshState]);

  useEffect(() => {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  const startUndoCountdown = useCallback(() => {
    if (undoTimerRef.current) clearInterval(undoTimerRef.current);
    setUndoSecondsLeft(10);
    undoTimerRef.current = setInterval(() => {
      setUndoSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(undoTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const voiceEngineRef = useRef(null);

  const handleVoiceSubmission = useCallback(
    async ({ transcript, confidence = 0.93, noiseLevel = 0.18 }) => {
      const text = transcript.trim();
      if (!text) return;
      const activeCopy = UI_COPY[selectedLang] || UI_COPY['en-IN'];

      if (isOffline) {
        const queuedItem = {
          id: `offline-${Date.now()}`,
          transcript: text,
          confidence,
          noiseLevel,
          preferredLang: selectedLang,
          createdAt: new Date().toISOString(),
        };
        setOfflineQueue((q) => [queuedItem, ...q]);
        const offlineMsg = `${activeCopy.statusTitles.offline}: "${text}"`;
        setFeedback({
          tone: 'amber',
          title: activeCopy.statusTitles.offline,
          transcript: text,
          spokenReply: offlineMsg,
          allowUndo: false,
        });
        voiceEngineRef.current?.speak(offlineMsg, selectedLang);
        return;
      }

      voiceEngineRef.current?.setMicState('thinking');
      try {
        const res = await fetch('/api/voice/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: text,
            confidence,
            noiseLevel,
            preferredLang: selectedLang,
            pendingContext,
          }),
        });
        const data = await res.json();

        if (data.customers && data.transactions && data.summary) {
          setLedger({
            customers: data.customers,
            transactions: data.transactions,
            summary: data.summary,
          });
        }

        if (data.status === 'needs_disambiguation') {
          setPendingContext({
            type: 'disambiguation',
            intent: data.intent,
            candidates: data.candidates,
            amount: data.amount,
            items: data.items,
          });
          setFeedback({
            tone: 'amber',
            title: activeCopy.statusTitles.disambiguation,
            transcript: text,
            spokenReply: data.spokenReply,
            candidates: data.candidates,
            allowUndo: false,
          });
        } else if (data.status === 'needs_amount') {
          setPendingContext({
            type: 'needs_amount',
            intent: data.intent,
            customer: data.customer,
            newCustomerName: data.newCustomerName,
            items: data.items,
          });
          setFeedback({
            tone: 'amber',
            title: activeCopy.statusTitles.needs_amount,
            transcript: text,
            spokenReply: data.spokenReply,
            allowUndo: false,
          });
        } else if (
          data.status === 'low_confidence' ||
          data.status === 'needs_customer'
        ) {
          setPendingContext(null);
          setFeedback({
            tone: 'amber',
            title:
              data.status === 'low_confidence'
                ? activeCopy.statusTitles.low_confidence
                : activeCopy.statusTitles.needs_customer,
            transcript: text,
            spokenReply: data.spokenReply,
            allowUndo: false,
          });
        } else {
          setPendingContext(null);
          if (data.intent === 'reminders') {
            setReminders(data.reminders || []);
            setActiveTab('reminders');
          }
          const isPayment = data.intent === 'payment';
          const isTx =
            data.intent === 'credit' ||
            data.intent === 'payment' ||
            data.intent === 'edit_last';

          if (isTx) startUndoCountdown();

          const titleKey = data.intent in activeCopy.statusTitles ? data.intent : 'summary';
          setFeedback({
            tone: isPayment
              ? 'blue'
              : data.intent === 'credit' || data.intent === 'edit_last'
              ? 'green'
              : 'slate',
            title: activeCopy.statusTitles[titleKey],
            transcript: text,
            spokenReply: data.spokenReply,
            transaction: data.transaction,
            detectedLang: data.detectedLang,
            allowUndo: isTx,
          });
        }

        voiceEngineRef.current?.speak(data.spokenReply, data.speechLang || selectedLang);
      } catch {
        const errCopy = UI_COPY[selectedLang] || UI_COPY['en-IN'];
        setFeedback({
          tone: 'amber',
          title: errCopy.statusTitles.low_confidence,
          transcript: text,
          spokenReply: errCopy.connectionError,
          allowUndo: false,
        });
        voiceEngineRef.current?.setMicState('idle');
      }
    },
    [isOffline, pendingContext, selectedLang, startUndoCountdown]
  );

  const handleVoiceError = useCallback(() => {
    const errCopy = UI_COPY[selectedLang] || UI_COPY['en-IN'];
    setFeedback({
      tone: 'amber',
      title: errCopy.statusTitles.low_confidence,
      spokenReply: errCopy.micError,
      allowUndo: false,
    });
    voiceEngineRef.current?.speak(errCopy.micError, selectedLang);
  }, [selectedLang]);

  const voice = useVoiceEngine({
    lang: selectedLang,
    onTranscript: handleVoiceSubmission,
    onError: handleVoiceError,
  });
  voiceEngineRef.current = voice;

  // Auto-sync offline queue when returning online
  useEffect(() => {
    if (isOffline || offlineQueue.length === 0) return;

    let cancelled = false;
    (async () => {
      const pending = [...offlineQueue].reverse();
      for (const item of pending) {
        if (cancelled) return;
        await fetch('/api/voice/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: item.transcript,
            confidence: item.confidence,
            noiseLevel: item.noiseLevel,
            preferredLang: item.preferredLang || selectedLang,
            syncStatus: 'synced-from-offline',
          }),
        });
      }
      if (!cancelled) {
        setOfflineQueue([]);
        await refreshState();
        const activeCopy = UI_COPY[selectedLang] || UI_COPY['en-IN'];
        setFeedback({
          tone: 'green',
          title: activeCopy.statusTitles.sync,
          spokenReply: activeCopy.offlineSyncedMsg(pending.length),
          allowUndo: false,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOffline, offlineQueue, refreshState, selectedLang]);

  const handleLanguageChange = (newLang) => {
    setSelectedLang(newLang);
    setPendingContext(null);
    setFeedback(null);
    window.speechSynthesis?.cancel();
  };

  const handleUndo = async () => {
    const res = await fetch('/api/transactions/undo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferredLang: selectedLang }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setLedger({
      customers: data.customers,
      transactions: data.transactions,
      summary: data.summary,
    });
    setUndoSecondsLeft(0);
    setFeedback({
      tone: 'slate',
      title: copy.statusTitles.undo,
      spokenReply: data.spokenReply,
      allowUndo: false,
    });
    voice.speak(data.spokenReply, data.speechLang || selectedLang);
  };

  const handleResetDemo = async () => {
    const res = await fetch('/api/demo/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferredLang: selectedLang }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setLedger({
      customers: data.customers,
      transactions: data.transactions,
      summary: data.summary,
    });
    setPendingContext(null);
    setReminders([]);
    setOfflineQueue([]);
    setUndoSecondsLeft(0);
    setFeedback(null);
  };

  const defaultReminders = useMemo(() => {
    if (reminders.length > 0) return reminders;
    return ledger.customers
      .filter((c) => c.balance >= 500)
      .map((c) => {
        const targetLang = selectedLang !== 'en-IN' ? selectedLang : c.preferredLang;
        const msg =
          targetLang === 'ta-IN'
            ? `Vanakkam ${c.name}, ungal kadai balance ₹${c.balance} ullathu. Mudiyum pothu UPI allathu cash-il anuppavum. Nandri! - VoiceBook`
            : targetLang === 'hi-IN'
            ? `Namaste ${c.name}, aapka shop balance ₹${c.balance} hai. Suvidha anusar UPI ya cash jama kar dein. Dhanyavaad! - VoiceBook`
            : `Hello ${c.name}, friendly reminder that your store balance is ₹${c.balance}. Kindly settle via UPI or cash at your convenience. - VoiceBook`;
        return {
          id: c.id,
          name: c.name,
          balance: c.balance,
          preferredLang: targetLang,
          message: msg,
          waUrl: `https://wa.me/${c.phone || ''}?text=${encodeURIComponent(msg)}`,
        };
      });
  }, [ledger.customers, reminders, selectedLang]);

  const liveSlots = useMemo(() => {
    const raw = (voice.interimText || '').trim();
    if (!raw) return { customer: null, amount: null, type: null };
    const lower = raw.toLowerCase();

    const matchedCust = ledger.customers.find((c) => {
      const tokens = c.name.toLowerCase().split(/\s+/);
      return lower.includes(c.name.toLowerCase()) || tokens.some((t) => t.length >= 3 && lower.includes(t));
    });
    const tamilName =
      /ரமேஷ்|ரமேஸ்/.test(raw) ? 'Ramesh' : /லட்சுமி|லக்ஷ்மி/.test(raw) ? 'Lakshmi' : /சுரேஷ்/.test(raw) ? 'Suresh' : null;
    const hindiName =
      /रमेश/.test(raw) ? 'Ramesh' : /लक्ष्मी/.test(raw) ? 'Lakshmi' : /सुरेश/.test(raw) ? 'Suresh' : null;

    const numMatch = raw.match(/\b(\d{1,6})\b/);
    const isPay = /(paid|cash|gave|கொடுத்தாங்க|கொடுத்தார்|வசூல்|जमा|नकद|दिया)/i.test(raw);
    const isCred = /(credit|udhaar|udhar|கடன்|சென்ட்|उधार|ಸಾಲ)/i.test(raw);
    const activeCopy = UI_COPY[selectedLang] || UI_COPY['en-IN'];

    return {
      customer: matchedCust?.name || tamilName || hindiName || null,
      amount: numMatch ? `₹${numMatch[1]}` : null,
      type: isPay ? activeCopy.paidLabel : isCred ? activeCopy.creditLabel : null,
    };
  }, [ledger.customers, selectedLang, voice.interimText]);

  const orbStyle =
    voice.micState === 'listening'
      ? 'from-rose-500 to-orange-500 shadow-rose-500/30'
      : voice.micState === 'thinking'
      ? 'from-amber-500 to-orange-500 shadow-amber-500/30'
      : voice.micState === 'speaking'
      ? 'from-emerald-500 to-teal-500 shadow-emerald-500/30'
      : 'from-slate-900 to-indigo-950 shadow-indigo-900/20 hover:from-indigo-900 hover:to-slate-900';

  const orbHeadline =
    voice.micState === 'listening'
      ? copy.listeningTitle
      : voice.micState === 'thinking'
      ? copy.thinkingTitle
      : voice.micState === 'speaking'
      ? copy.speakingTitle
      : copy.tapToSpeak;

  const feedbackToneStyles = {
    green: 'bg-emerald-50/90 border-emerald-200 text-emerald-950',
    blue: 'bg-sky-50/90 border-sky-200 text-sky-950',
    amber: 'bg-amber-50/90 border-amber-200 text-amber-950',
    slate: 'bg-slate-900 border-slate-800 text-white',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Non-Blocking Floating AI Voice Message Popup */}
      {voice.micState === 'listening' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-lg rounded-3xl bg-slate-900/95 backdrop-blur-xl text-white border border-slate-700/80 shadow-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                <span className="orb-ring absolute inset-0 rounded-full bg-rose-400/50" />
                <div className="relative z-10 w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow">
                  <Mic className="w-5 h-5 text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-bold text-white leading-tight">
                  {copy.popupTitle}
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {copy.popupSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={voice.cancelListening}
              className="shrink-0 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1 text-[11px] font-semibold text-slate-300 transition"
            >
              {copy.cancelBtn}
            </button>
          </div>

          {/* Live Slot-Filling Progress Pills */}
          <div className="grid grid-cols-3 gap-2">
            <div
              className={`rounded-2xl px-2.5 py-2 text-xs font-semibold border transition ${
                liveSlots.customer
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300'
              }`}
            >
              <span className="block text-[10px] opacity-70">{copy.slotCustomer}</span>
              <span className="truncate block">
                {liveSlots.customer ? `✓ ${liveSlots.customer}` : copy.popupSteps[0]}
              </span>
            </div>

            <div
              className={`rounded-2xl px-2.5 py-2 text-xs font-semibold border transition ${
                liveSlots.amount
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300'
              }`}
            >
              <span className="block text-[10px] opacity-70">{copy.slotAmount}</span>
              <span className="truncate block">
                {liveSlots.amount ? `✓ ${liveSlots.amount}` : copy.popupSteps[1]}
              </span>
            </div>

            <div
              className={`rounded-2xl px-2.5 py-2 text-xs font-semibold border transition ${
                liveSlots.type
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300'
              }`}
            >
              <span className="block text-[10px] opacity-70">{copy.slotType}</span>
              <span className="truncate block">
                {liveSlots.type ? `✓ ${liveSlots.type}` : copy.popupSteps[2]}
              </span>
            </div>
          </div>

          {/* Live Captured Speech Bubble or Example */}
          <div className="rounded-2xl bg-slate-800/80 border border-slate-700/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-100 leading-snug">
              {voice.interimText ? (
                <span>&ldquo;{voice.interimText}&rdquo;</span>
              ) : (
                <span className="text-slate-400">{copy.popupExample}</span>
              )}
            </p>
            {voice.interimText && (
              <button
                type="button"
                onClick={voice.stopListening}
                className="shrink-0 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3 py-1.5 text-xs font-bold transition"
              >
                {copy.sendNowBtn} ✓
              </button>
            )}
          </div>
        </div>
      )}

      {/* Clean AI Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-slate-900 to-indigo-900 text-amber-300 flex items-center justify-center font-black text-sm tracking-tight shadow-sm">
              VB
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-slate-900">
                  VoiceBook
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  <Sparkles className="w-3 h-3" />
                  AI Ledger
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                {copy.subtitle}
              </p>
            </div>
          </div>

          {/* 4-Language Segmented Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-full border border-slate-200/70">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = selectedLang === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleLanguageChange(opt.code)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="sm:hidden">{opt.native}</span>
                  <span className="hidden sm:inline">{opt.short}</span>
                </button>
              );
            })}
          </div>

          {/* Subtle Utility Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSimulateOffline((v) => !v)}
              title="Toggle Offline Mode"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                isOffline
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-emerald-700 hover:bg-slate-50'
              }`}
            >
              {isOffline ? (
                <WifiOff className="w-3.5 h-3.5" />
              ) : (
                <Wifi className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">
                {isOffline ? 'Offline' : 'Online'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => voice.setVoiceMuted((m) => !m)}
              title={voice.voiceMuted ? 'Unmute Voice' : 'Mute Voice'}
              className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition"
            >
              {voice.voiceMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleResetDemo}
              title="Reset Starter Data"
              className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column AI Workspace */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: AI Voice Copilot Studio */}
        <section className="lg:col-span-5 space-y-4">
          <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6">
            {/* Subtle ambient AI backdrop */}
            <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-gradient-to-tr from-indigo-500/10 via-amber-400/10 to-emerald-400/10 blur-2xl" />

            {/* Voice Orb Centerpiece */}
            <div className="relative flex flex-col items-center text-center pt-2 pb-4">
              <div className="relative flex items-center justify-center">
                {voice.micState === 'listening' && (
                  <span className="orb-ring absolute w-28 h-28 rounded-full bg-rose-400/35" />
                )}
                {voice.micState === 'speaking' && (
                  <span className="orb-ring absolute w-28 h-28 rounded-full bg-emerald-400/35" />
                )}
                <button
                  type="button"
                  onClick={voice.startListening}
                  aria-label={copy.tapToSpeak}
                  className={`relative z-10 w-24 h-24 rounded-full bg-gradient-to-br ${orbStyle} text-white shadow-xl flex items-center justify-center transition-all duration-200 active:scale-95`}
                >
                  {voice.speechSupported ? (
                    <Mic className="w-9 h-9" />
                  ) : (
                    <MicOff className="w-9 h-9" />
                  )}
                </button>
              </div>

              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {orbHeadline}
              </h2>
              <p className="mt-1 text-xs text-slate-500 max-w-xs">
                {voice.speechSupported ? copy.tapHint : copy.micUnsupported}
              </p>

              {/* Clean Live Audio Bars */}
              <div className="mt-3 flex items-center gap-1 h-4">
                {[0.35, 0.7, 1, 0.7, 0.35].map((scale, i) => {
                  const activeHeight =
                    voice.micState === 'listening'
                      ? Math.max(4, Math.round(voice.noiseLevel * 16 * scale))
                      : voice.micState === 'speaking'
                      ? 10 + (i % 2) * 5
                      : 4;
                  return (
                    <span
                      key={i}
                      style={{ height: `${activeHeight}px` }}
                      className={`w-1 rounded-full transition-all duration-150 ${
                        voice.noiseLevel > 0.72
                          ? 'bg-rose-500'
                          : voice.micState === 'listening'
                          ? 'bg-indigo-500'
                          : voice.micState === 'speaking'
                          ? 'bg-emerald-500'
                          : 'bg-slate-200'
                      }`}
                    />
                  );
                })}
              </div>

              {voice.interimText && (
                <div className="mt-3 rounded-2xl bg-slate-100 px-3.5 py-2 text-xs text-slate-700 italic max-w-full">
                  &ldquo;{voice.interimText}&rdquo;
                </div>
              )}
            </div>

            {/* Clean Dictate / Type Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!manualInput.trim()) return;
                handleVoiceSubmission({
                  transcript: manualInput,
                  confidence: 0.96,
                  noiseLevel: 0.1,
                });
                setManualInput('');
              }}
              className="mt-2 flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200 p-1.5 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-400 transition"
            >
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder={copy.inputPlaceholder}
                className="flex-1 bg-transparent px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-semibold transition"
              >
                <Send className="w-3.5 h-3.5" />
                {copy.sendBtn}
              </button>
            </form>

            {/* Language-Matched Quick Prompts */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {copy.presetsLabel}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {copy.presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleVoiceSubmission(preset)}
                    className="rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200/70 hover:border-indigo-200 px-3 py-1 text-xs font-medium text-slate-700 transition"
                  >
                    {preset.badge}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* AI Dialogue / Confirmation Card */}
          {feedback && (
            <div
              className={`rounded-3xl border p-5 shadow-sm transition-all ${
                feedbackToneStyles[feedback.tone] || feedbackToneStyles.slate
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {feedback.tone === 'amber' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  ) : (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        feedback.tone === 'slate' ? 'text-emerald-400' : 'text-emerald-600'
                      }`}
                    />
                  )}
                  <span className="text-xs font-bold uppercase tracking-wide">
                    {feedback.title}
                  </span>
                </div>

                {feedback.allowUndo && undoSecondsLeft > 0 && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="inline-flex items-center gap-1 rounded-full bg-white text-slate-900 border border-slate-300 px-2.5 py-1 text-xs font-semibold shadow-sm hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {copy.undoLabel} ({undoSecondsLeft}s)
                  </button>
                )}
              </div>

              {feedback.transcript && (
                <p className="mt-2.5 text-xs opacity-75">
                  <span className="font-semibold">{copy.heardLabel}:</span> &ldquo;{feedback.transcript}&rdquo;
                </p>
              )}

              <p className="mt-1.5 text-sm font-semibold leading-relaxed">
                {feedback.spokenReply}
              </p>

              {feedback.transaction?.items?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {feedback.transaction.items.map((item, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg bg-white/80 border border-slate-200/70 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}

              {feedback.candidates?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {feedback.candidates.map((cand) => (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() =>
                        handleVoiceSubmission({
                          transcript: cand.name,
                          confidence: 0.99,
                          noiseLevel: 0.05,
                        })
                      }
                      className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-1.5 text-xs font-semibold shadow-sm transition"
                    >
                      {cand.name} · {formatRupees(cand.balance)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Offline Queue Card */}
          {offlineQueue.length > 0 && (
            <div className="rounded-3xl bg-amber-50 border border-amber-200 p-4">
              <div className="flex items-center gap-2 text-amber-950 font-semibold text-xs">
                <CloudOff className="w-4 h-4" />
                {offlineQueue.length} Offline {offlineQueue.length === 1 ? 'Entry' : 'Entries'} Queued
              </div>
              <div className="mt-2 space-y-1.5">
                {offlineQueue.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white/90 px-3 py-2 text-xs text-slate-700 flex items-center justify-between"
                  >
                    <span className="truncate pr-2">&ldquo;{item.transcript}&rdquo;</span>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      Offline saved
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Clean Counter Khata & Insights */}
        <section className="lg:col-span-7 space-y-4">
          {/* 3 Spacious KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>{copy.kpiCredit}</span>
                <ArrowUpRight className="w-4 h-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {formatRupees(ledger.summary.todayCredit)}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>{copy.kpiCash}</span>
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
                {formatRupees(ledger.summary.todayCash)}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>{copy.kpiPending}</span>
                <Wallet className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-2xl font-bold text-slate-900 tabular-nums">
                  {formatRupees(ledger.summary.totalPendingUdhaar)}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleVoiceSubmission({
                      transcript:
                        selectedLang === 'ta-IN'
                          ? 'இன்றைய கணக்கு சொல்லு'
                          : selectedLang === 'hi-IN'
                          ? 'आज का हिसाब बताओ'
                          : selectedLang === 'kn-IN'
                          ? 'ಇಂದಿನ ಲೆಕ್ಕ ಹೇಳಿ'
                          : 'daily summary today sales',
                      confidence: 0.98,
                      noiseLevel: 0.1,
                    })
                  }
                  className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  {copy.summaryBtn} →
                </button>
              </div>
            </div>
          </div>

          {/* Tabbed Ledger Panel */}
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-4 pt-3 pb-0 border-b border-slate-100 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('ledger')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
                  activeTab === 'ledger'
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {copy.tabActivity}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('customers')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition inline-flex items-center gap-1.5 ${
                  activeTab === 'customers'
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                {copy.tabCustomers} ({ledger.customers.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reminders')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition inline-flex items-center gap-1.5 ${
                  activeTab === 'reminders'
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {copy.tabNudges} ({defaultReminders.length})
              </button>
            </div>

            <div className="p-4 divide-y divide-slate-100">
              {activeTab === 'ledger' &&
                ledger.transactions.slice(0, 7).map((tx) => {
                  const isPayment = tx.type === 'payment';
                  return (
                    <div
                      key={tx.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 ${
                            isPayment
                              ? 'bg-sky-50 text-sky-600'
                              : 'bg-emerald-50 text-emerald-600'
                          }`}
                        >
                          {isPayment ? (
                            <ArrowDownLeft className="w-5 h-5" />
                          ) : (
                            <ArrowUpRight className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm text-slate-900 truncate">
                              {tx.customerName}
                            </p>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                              {tx.detectedLang || 'Voice'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {tx.items?.length > 0
                              ? tx.items.join(' · ')
                              : `"${tx.rawTranscript}"`}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p
                          className={`text-sm font-bold tabular-nums ${
                            isPayment ? 'text-sky-700' : 'text-emerald-700'
                          }`}
                        >
                          {isPayment ? '-' : '+'}
                          {formatRupees(tx.amount)}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                          {copy.balLabel} {formatRupees(tx.balanceAfter)} · {formatTime(tx.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}

              {activeTab === 'customers' &&
                ledger.customers.map((c) => (
                  <div
                    key={c.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.label}</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-sm font-bold tabular-nums ${
                          c.balance >= 500 ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {formatRupees(c.balance)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {c.balance >= 500 ? copy.overdueLabel : copy.activeLabel}
                      </p>
                    </div>
                  </div>
                ))}

              {activeTab === 'reminders' &&
                (defaultReminders.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-400">
                    {copy.noRemindersMsg}
                  </p>
                ) : (
                  defaultReminders.map((rem) => (
                    <div key={rem.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-slate-900">
                          {rem.name}
                        </span>
                        <span className="text-sm font-bold text-rose-600 tabular-nums">
                          {formatRupees(rem.balance)}
                        </span>
                      </div>
                      <p className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3 text-xs text-slate-700 leading-relaxed">
                        {rem.message}
                      </p>
                      <a
                        href={rem.waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {copy.sendWhatsAppBtn}
                      </a>
                    </div>
                  ))
                ))}
            </div>
          </div>

          {/* Subtle Compliance Status Pill */}
          <div className="flex items-center justify-between px-2 text-[11px] text-slate-400">
            <span>
              Engine:{' '}
              {health.keyStatus === 'configured'
                ? 'Hybrid Gemini + Local Voice'
                : 'Local Voice Engine (Optional AI key not set)'}
            </span>
            <span>Zero-key Docker Compose ready</span>
          </div>
        </section>
      </main>
    </div>
  );
}
