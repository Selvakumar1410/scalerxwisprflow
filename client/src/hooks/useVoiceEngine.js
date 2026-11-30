import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Manages continuous browser SpeechRecognition with a natural silence debounce
 * so multi-word sentences ("Ramesh ... 150 rupees credit") are not cut off
 * mid-breath, plus SpeechSynthesis voice matching per language.
 *
 * Avoids opening a competing getUserMedia stream during SpeechRecognition so
 * Windows/Android audio drivers never hit mic contention (`audio-capture`).
 */
export function useVoiceEngine({ lang = 'en-IN', onTranscript, onError }) {
  const [micState, setMicState] = useState('idle'); // idle | listening | thinking | speaking
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [interimText, setInterimText] = useState('');
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [voices, setVoices] = useState([]);

  const recognitionRef = useRef(null);
  const pulseTimerRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const noSpeechTimerRef = useRef(null);
  const finalBufferRef = useRef('');
  const latestFullTextRef = useRef('');
  const confidenceRef = useRef(0.92);
  const cancelledRef = useRef(false);
  const submittedRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (noSpeechTimerRef.current) {
      clearTimeout(noSpeechTimerRef.current);
      noSpeechTimerRef.current = null;
    }
    if (pulseTimerRef.current) {
      clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    setNoiseLevel(0);
  }, []);

  useEffect(() => {
    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) setSpeechSupported(false);

    const loadVoices = () => {
      if (window.speechSynthesis) {
        setVoices(window.speechSynthesis.getVoices());
      }
    };
    loadVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    }

    return () => {
      clearTimers();
      if (window.speechSynthesis) {
        window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, [clearTimers]);

  const pickVoiceForLang = useCallback(
    (targetLang) => {
      const pool =
        voices.length > 0
          ? voices
          : window.speechSynthesis?.getVoices?.() || [];
      if (!pool.length) return null;
      const exact = pool.find(
        (v) => v.lang?.toLowerCase() === targetLang.toLowerCase()
      );
      if (exact) return exact;
      const prefix = targetLang.split('-')[0].toLowerCase();
      return pool.find((v) => v.lang?.toLowerCase().startsWith(prefix)) || null;
    },
    [voices]
  );

  const hasVoiceForLang = Boolean(pickVoiceForLang(lang));

  const speak = useCallback(
    (text, preferredLang = lang) => {
      if (!text || voiceMuted || !window.speechSynthesis) {
        setMicState('idle');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const targetLang = preferredLang || lang;
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = targetLang;
        const matchedVoice = pickVoiceForLang(targetLang);
        if (matchedVoice) utter.voice = matchedVoice;
        utter.rate = 1.0;
        setMicState('speaking');
        utter.onend = () => setMicState('idle');
        utter.onerror = () => setMicState('idle');
        window.speechSynthesis.speak(utter);
      } catch {
        setMicState('idle');
      }
    },
    [lang, pickVoiceForLang, voiceMuted]
  );

  const finalizeAndSubmit = useCallback(() => {
    if (submittedRef.current || cancelledRef.current) return;
    submittedRef.current = true;
    clearTimers();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }

    const captured = (latestFullTextRef.current || finalBufferRef.current).trim();
    setInterimText('');

    if (captured) {
      setMicState('thinking');
      onTranscript({
        transcript: captured,
        confidence: confidenceRef.current,
        noiseLevel: 0.16,
      });
    } else {
      setMicState('idle');
      onError?.('no-speech');
    }
  }, [clearTimers, onError, onTranscript]);

  const cancelListening = useCallback(() => {
    cancelledRef.current = true;
    clearTimers();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }
    setInterimText('');
    setMicState('idle');
  }, [clearTimers]);

  const startListening = useCallback(() => {
    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      return false;
    }

    if (micState === 'listening') {
      finalizeAndSubmit();
      return true;
    }

    window.speechSynthesis?.cancel();
    clearTimers();
    finalBufferRef.current = '';
    latestFullTextRef.current = '';
    confidenceRef.current = 0.92;
    cancelledRef.current = false;
    submittedRef.current = false;

    setInterimText('');
    setMicState('listening');
    setNoiseLevel(0.25);

    const rec = new SpeechRec();
    recognitionRef.current = rec;
    rec.lang = lang;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = true;

    pulseTimerRef.current = setInterval(() => {
      setNoiseLevel((prev) =>
        latestFullTextRef.current ? 0.35 + ((prev * 10) % 0.35) : 0.22
      );
    }, 220);

    noSpeechTimerRef.current = setTimeout(() => {
      if (!latestFullTextRef.current.trim()) {
        finalizeAndSubmit();
      }
    }, 10000);

    rec.onspeechstart = () => {
      setNoiseLevel(0.45);
    };

    rec.onresult = (event) => {
      if (noSpeechTimerRef.current) {
        clearTimeout(noSpeechTimerRef.current);
        noSpeechTimerRef.current = null;
      }

      let finalized = '';
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalized += `${res[0].transcript} `;
          confidenceRef.current = res[0].confidence || 0.92;
        } else {
          interim += res[0].transcript;
        }
      }

      finalBufferRef.current = finalized.trim();
      const combined = `${finalized}${interim}`.trim();
      latestFullTextRef.current = combined;
      setInterimText(combined);
      setNoiseLevel(0.55);

      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        finalizeAndSubmit();
      }, 2200);
    };

    rec.onerror = (event) => {
      if (cancelledRef.current || submittedRef.current) return;
      if (event?.error === 'no-speech' && latestFullTextRef.current.trim()) {
        finalizeAndSubmit();
        return;
      }
      clearTimers();
      setMicState('idle');
      onError?.(event?.error || 'speech-error');
    };

    rec.onend = () => {
      if (!cancelledRef.current && !submittedRef.current) {
        finalizeAndSubmit();
      }
    };

    try {
      rec.start();
      return true;
    } catch {
      clearTimers();
      setMicState('idle');
      return false;
    }
  }, [clearTimers, finalizeAndSubmit, lang, micState, onError]);

  return {
    micState,
    setMicState,
    noiseLevel,
    interimText,
    voiceMuted,
    setVoiceMuted,
    speechSupported,
    hasVoiceForLang,
    startListening,
    stopListening: finalizeAndSubmit,
    cancelListening,
    speak,
  };
}
