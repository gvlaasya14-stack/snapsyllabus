import { useEffect, useRef, useState } from 'react';
import { KeyRound, Mic, Send, Settings2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Msg = { role: 'user' | 'ai'; text: string };

const AI_NAME = 'Snappy';
const GEMINI_KEY_STORAGE = 'snapsyllabus.geminiKey';
const SPEAK_STORAGE = 'snapsyllabus.speakReplies';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionResultLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

interface SpeechRecognitionResultLike {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const DEFAULT_GEMINI_KEY = "PASTE_YOUR_PRIVATE_GEMINI_KEY_HERE";

function loadKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || DEFAULT_GEMINI_KEY;
  } catch {
    return DEFAULT_GEMINI_KEY;
  }
}

  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

function loadSpeakPref(): boolean {
  try {
    return localStorage.getItem(SPEAK_STORAGE) !== 'off';
  } catch {
    return true;
  }
}

export default function TeachTheAI({ chapterLabel }: { chapterLabel: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(loadKey);
  const [keyDraft, setKeyDraft] = useState(apiKey);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [speakOn, setSpeakOn] = useState(loadSpeakPref);
  const [speaking, setSpeaking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const sendRef = useRef<(text: string) => void>(() => {});

  const voiceSupported = getRecognitionCtor() !== null;

  useEffect(() => {
    setMessages([
      {
        role: 'ai',
        text: `Hi, I'm ${AI_NAME}! I'm a bit confused about "${chapterLabel}". Can you explain the chapter to me in your own words? You can speak or type in English, Tenglish, or Hinglish — I'll follow along.`,
      },
    ]);
  }, [chapterLabel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const saveKey = () => {
    setApiKey(keyDraft.trim());
    try {
      localStorage.setItem(GEMINI_KEY_STORAGE, keyDraft.trim());
    } catch {
      // storage unavailable — keep in memory only
    }
    setShowSettings(false);
  };

  const toggleSpeak = () => {
    setSpeakOn((on) => {
      const next = !on;
      try {
        localStorage.setItem(SPEAK_STORAGE, next ? 'on' : 'off');
      } catch {
        // pref stays for this session only
      }
      if (!next) window.speechSynthesis?.cancel();
      return next;
    });
  };

  const speak = (text: string) => {
    if (!speakOn || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 1;
    const voices = synth.getVoices();
    const preferred =
      voices.find((v) => v.lang === 'en-IN') ??
      voices.find((v) => v.lang.startsWith('en'));
    if (preferred) utterance.voice = preferred;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    synth.speak(utterance);
  };

    const askGemini = async (userText: string, history: Msg[]) => {
    const key = apiKey.trim();
    if (!key) {
      return {
        text: "I'd love to grade that! Add your Gemini API key from the settings (top-right) so I can reply for real. — Snappy",
      };
    }

    const chapterTitle = chapterLabel;
    const systemPrompt = `You are ${AI_NAME}, a confused classmate in a study app called SnapSyllabus. The student is teaching you the chapter "${chapterTitle}". Reply in the same language style the student used (English, Tenglish/Telugu-English mix, or Hinglish). Stay in character as a curious classmate: ask exactly 2 simple follow-up questions about parts you didn't understand, then give a score out of 10 and list any textbook points the student missed. Keep it short and friendly — replies are also read aloud, so avoid markdown symbols and long lists.`;

    const contents = [
      ...history.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      })),
      { role: 'user', parts: [{ text: userText }] },
    ];

    const payload = JSON.stringify({
      contents,
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: { temperature: 0.7, maxOutputTokens: 400 },
    });

    const host = 'googleapis.com';
    const aiStudioBase = `https://generativelanguage.${host}/v1beta/models`;
    const vertexBase = `https://aiplatform.${host}/v1/publishers/google/models`;
    const encodedKey = encodeURIComponent(key);

    const endpoints = key.startsWith('AQ.')
      ? [
          `${vertexBase}/gemini-2.5-flash:generateContent?key=${encodedKey}`,
          `${aiStudioBase}/gemini-2.5-flash:generateContent?key=${encodedKey}`,
        ]
      : [
          `${aiStudioBase}/gemini-2.5-flash:generateContent?key=${encodedKey}`,
          `${aiStudioBase}/gemini-2.0-flash:generateContent?key=${encodedKey}`,
        ];

    let lastError = 'Could not reach the AI brain.';
    for (const url of endpoints) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        });
        const data = await res.json();
        if (!res.ok) {
          lastError = data?.error?.message ?? `Error ${res.status}`;
          continue;
        }
        const text: string | undefined = data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? '')
          .join('');
        if (text) return { text };
      } catch {
        lastError = 'Network hiccup — check your internet connection.';
      }
    }

    return { text: `Snappy hit an API error: ${lastError}` };
  };


  const send = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || thinking) return;
    setError('');
    setInput('');
    window.speechSynthesis?.cancel();
    const history = messages;
    setMessages((m) => [...m, { role: 'user', text }]);
    setThinking(true);
    const reply = await askGemini(text, history);
    setMessages((m) => [...m, { role: 'ai', text: reply.text }]);
    setThinking(false);
    speak(reply.text);
  };

  sendRef.current = (text: string) => void send(text);

  const stopListening = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
  };

  const startListening = () => {
    const Ctor = getRecognitionCtor();
    if (!Ctor || thinking) return;
    window.speechSynthesis?.cancel();
    const recognition = new Ctor();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;

    let finalText = '';
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const chunk = result[0]?.transcript ?? '';
        if (result.isFinal) finalText += `${chunk} `;
        else interim += chunk;
      }
      setInput((finalText + interim).trim());
    };
    recognition.onerror = () => {
      setListening(false);
      recognitionRef.current = null;
      setError('Voice input failed. Check microphone permission and try again.');
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      const text = finalText.trim();
      if (text) sendRef.current(text);
    };

    recognitionRef.current = recognition;
    setError('');
    setListening(true);
    recognition.start();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-white/50">
          <Sparkles className="h-4 w-4 text-[#00F0FF]" />
          Chapter: <span className="text-white/80">{chapterLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleSpeak}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
              speakOn
                ? 'border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#00F0FF]'
                : 'border-white/10 text-white/60'
            }`}
            aria-label={speakOn ? 'Turn AI voice off' : 'Turn AI voice on'}
          >
            {speakOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            onClick={() => { setShowSettings(true); setKeyDraft(apiKey); }}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/60 transition-colors hover:text-[#00F0FF]"
            aria-label="Gemini API key settings"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!apiKey && (
        <button
          onClick={() => setShowSettings(true)}
          className="flex items-center gap-2 rounded-xl border border-[#00F0FF]/30 bg-[#00F0FF]/5 px-3 py-2 text-left text-xs text-[#00F0FF]"
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          Add a Gemini API key so Snappy can reply and score you out of 10.
        </button>
      )}

      <div className="card-surface flex max-h-[60vh] min-h-[24rem] flex-col gap-3 overflow-y-auto p-4 no-scrollbar">
        {messages.map((m, i) => (
          <div key={i} className="flex max-w-[85%] flex-col gap-1">
            {m.role === 'ai' && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-[#00F0FF]">
                <Sparkles className="h-3 w-3" /> {AI_NAME}
              </span>
            )}
            <div
              className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'self-end bg-[#00F0FF] text-[#0A0A0A]'
                  : 'bg-white/5 text-white/90'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="self-start rounded-2xl bg-white/5 px-3.5 py-2.5 text-sm text-white/50">
            Thinking…
          </div>
        )}
        {speaking && (
          <div className="self-start flex items-center gap-1.5 rounded-full bg-[#00F0FF]/10 px-3 py-1 text-[11px] text-[#00F0FF]">
            <Volume2 className="h-3 w-3 animate-pulse" /> {AI_NAME} is speaking — tap the mic to answer
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <div className="flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void send();
          }}
          placeholder={listening ? 'Listening… speak now' : 'Explain the chapter in your own words…'}
          className="field-input flex-1"
        />
        {voiceSupported && (
          <button
            onClick={() => (listening ? stopListening() : startListening())}
            disabled={thinking}
            className={`flex h-[46px] w-[46px] flex-none items-center justify-center rounded-xl transition-colors disabled:opacity-40 ${
              listening
                ? 'animate-pulse bg-red-500/90 text-white'
                : 'bg-[#00F0FF]/15 text-[#00F0FF] ring-1 ring-[#00F0FF]/40'
            }`}
            aria-label={listening ? 'Stop and send' : 'Speak your answer'}
          >
            <Mic className="h-5 w-5" />
          </button>
        )}
        <button
          onClick={() => void send()}
          disabled={thinking || !input.trim()}
          className="btn-cyan h-[46px] w-[46px] flex-none rounded-xl p-0"
          aria-label="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>

      {voiceSupported && (
        <p className="text-center text-[11px] text-white/40">
          {listening
            ? `${AI_NAME} is listening — tap the mic again to stop and send.`
            : speakOn
              ? `Tap the mic to speak — ${AI_NAME} replies out loud.`
              : `Voice replies are off — tap the speaker to hear ${AI_NAME}.`}
        </p>
      )}

      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="card-surface w-full max-w-md p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Gemini API Key</h2>
              <button
                onClick={() => setShowSettings(false)}
                className="text-white/50"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <p className="mb-3 text-xs leading-relaxed text-white/60">
              Paste your Google Gemini API key. It stays on this device only and is used
              directly by the app to power the chat replies and your score.
            </p>
            <input
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder="AIza…"
              className="field-input mb-3"
              type="password"
            />
            <button onClick={saveKey} className="btn-cyan w-full">
              Save key
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
 
