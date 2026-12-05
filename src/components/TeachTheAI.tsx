import { useEffect, useRef, useState } from 'react';
import { KeyRound, Mic, Send, Settings2, Sparkles, Volume2, VolumeX } from 'lucide-react';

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

function loadKey(): string {
  try {
    const saved = localStorage.getItem(GEMINI_KEY_STORAGE);
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  return (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? '';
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
    const cleaned = keyDraft.trim();
    setApiKey(cleaned);
    try {
      localStorage.setItem(GEMINI_KEY_STORAGE, cleaned);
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
        text: "I'd love to grade that! Tap the settings gear icon at the top-right and paste your Gemini API key so I can reply for real. — Snappy",
      };
    }

    const systemPrompt = `You are ${AI_NAME}, a confused classmate in a study app called SnapSyllabus. The student is teaching you the chapter "${chapterLabel}". Reply in the same language style the student used (English, Tenglish/Telugu-English mix, or Hinglish). Stay in character as a curious classmate: ask exactly 2 simple follow-up questions about parts you didn't understand, then give a score out of 10 and list any textbook points the student missed. Keep it short and friendly — replies are also read aloud, so avoid markdown symbols and long lists.`;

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
          `${vertexBase}/gemini-3.5-flash-lite:generateContent?key=${encodedKey}`,
          `${aiStudioBase}/gemini-3.5-flash-lite:generateContent?key=${encodedKey}`,
        ]
      : [
          `${aiStudioBase}/gemini-3.5-flash-lite:generateContent?key=${encodedKey}`,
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
      setError('Voice input failed. Please type your explanation or try again.');
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      const spoken = finalText.trim();
      if (spoken) sendRef.current(spoken);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#00F0FF]/10">
            <Sparkles className="h-4 w-4 text-[#00F0FF]" />
          </span>
          <div>
            <p className="text-xs font-semibold text-white">
              {AI_NAME} {speaking ? '· Speaking…' : ''}
            </p>
            <p className="text-[11px] text-white/50">Teach &amp; get scored out of 10</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSpeak}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-white/60 transition-colors hover:text-[#00F0FF]"
            aria-label={speakOn ? 'Mute voice' : 'Unmute voice'}
          >
            {speakOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setKeyDraft(apiKey);
              setShowSettings((s) => !s);
            }}
            className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
              apiKey
                ? 'border-white/10 text-white/60 hover:text-[#00F0FF]'
                : 'border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#00F0FF]'
            }`}
            aria-label="API Key Settings"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showSettings && (
        <div className="rounded-2xl border border-[#00F0FF]/30 bg-white/[0.04] p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#00F0FF]">
            <KeyRound className="h-3.5 w-3.5" />
            Gemini API Key
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder="Paste AQ. or AIza... key here"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#00F0FF] focus:outline-none"
            />
            <button
              type="button"
              onClick={saveKey}
              className="rounded-xl bg-[#00F0FF] px-3.5 py-2 text-xs font-semibold text-black"
            >
              Save
            </button>
          </div>
        </div>
      )}

      <div className="flex max-h-[52vh] min-h-[280px] flex-col gap-3 overflow-y-auto rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
              m.role === 'user'
                ? 'self-end bg-[#00F0FF] font-medium text-black'
                : 'self-start border border-white/10 bg-white/[0.05] text-white/90'
            }`}
          >
            {m.text}
          </div>
        ))}
        {thinking && (
          <div className="self-start rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-xs text-white/50">
            {AI_NAME} is thinking…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-center gap-2"
      >
        {voiceSupported && (
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              listening
                ? 'border-red-500 bg-red-500/20 text-red-400'
                : 'border-white/10 bg-white/5 text-white/70 hover:text-[#00F0FF]'
            }`}
            aria-label={listening ? 'Stop recording' : 'Start voice input'}
          >
            <Mic className="h-4 w-4" />
          </button>
        )}

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Explain the chapter to Snappy…"
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-[#00F0FF] focus:outline-none"
        />

        <button
          type="submit"
          disabled={!input.trim() || thinking}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00F0FF] text-black transition-opacity disabled:opacity-40"
          aria-label="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
 
