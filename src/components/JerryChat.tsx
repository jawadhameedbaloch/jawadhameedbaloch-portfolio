import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, X } from 'lucide-react';

type Msg = { role: 'user' | 'assistant'; content: string };

const GREETING: Msg = {
  role: 'assistant',
  content: "Hi, I'm Jerry! Ask me anything about Jawad — his projects, skills, services or how to hire him.",
};

const QUICK = ['What has Jawad built?', 'What are his skills?', 'How much does a project cost?', 'How can I hire him?'];

const MAX_QUESTIONS = 3; // per burst
const COOLDOWN_SECONDS = 30; // wait timer after 3 questions

/** Jerry: a sleepy crescent moon with a twinkling star friend. */
export function JerryIcon({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="jerry-sway" aria-hidden="true">
      <defs>
        <linearGradient id="jerryMoon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe29a" />
          <stop offset="55%" stopColor="#ffd166" />
          <stop offset="100%" stopColor="#ff9e4f" />
        </linearGradient>
        <mask id="jerryCrescent">
          <rect width="100" height="100" fill="#fff" />
          <circle cx="72" cy="38" r="34" fill="#000" />
        </mask>
      </defs>
      {/* crescent moon */}
      <circle cx="46" cy="52" r="40" fill="url(#jerryMoon)" mask="url(#jerryCrescent)" />
      {/* sleepy happy eye (blinks) */}
      <g className="jerry-eyes" stroke="#7a4a12" strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M24 50 Q30 43 36 50" />
      </g>
      {/* gentle smile */}
      <path d="M23 62 Q30 69 38 64" fill="none" stroke="#7a4a12" strokeWidth="4" strokeLinecap="round" />
      {/* cheek */}
      <circle cx="24" cy="60" r="4.5" fill="#ff8fab" opacity="0.8" />
      {/* twinkling star */}
      <path className="jerry-star" fill="#7dd3fc" d="M78 12 L81.5 22 L92 25.5 L81.5 29 L78 39 L74.5 29 L64 25.5 L74.5 22 Z" />
      <circle className="jerry-star" cx="88" cy="52" r="2.6" fill="#a5b4fc" style={{ animationDelay: '.7s' }} />
      <circle className="jerry-star" cx="70" cy="72" r="2" fill="#fda4af" style={{ animationDelay: '1.2s' }} />
    </svg>
  );
}

export default function JerryChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const [cooldown, setCooldown] = useState(0); // seconds remaining
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy, open]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          setCount(0);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown > 0]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy || cooldown > 0) return;
    const next: Msg[] = [...messages, { role: 'user', content: q }];
    setMessages(next);
    setInput('');
    setBusy(true);

    const newCount = count + 1;
    setCount(newCount);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) {
        setMessages((m) => [...m, { role: 'assistant', content: data.reply || 'Please wait a few seconds and ask again.' }]);
        setCooldown(Math.min(Math.max(data.retryAfter || COOLDOWN_SECONDS, 1), 60));
      } else if (!res.ok || !data.reply) {
        setMessages((m) => [...m, { role: 'assistant', content: data.error || 'Sorry, I could not answer that. Please try again.' }]);
      } else {
        setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
        if (newCount >= MAX_QUESTIONS) setCooldown(COOLDOWN_SECONDS);
      }
    } catch {
      setMessages((m) => [...m, { role: 'assistant', content: 'Network hiccup — please try again in a moment.' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* Floating Jerry button */}
      <motion.button
        onClick={() => setOpen((o) => !o)}
        initial={{ opacity: 0, scale: 0.6, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 1.2, type: 'spring', stiffness: 260, damping: 18 }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        aria-label={open ? 'Close Jerry chat' : 'Chat with Jerry'}
        className="fixed bottom-5 right-5 z-[60] w-16 h-16 rounded-full bg-black border border-white/25 shadow-[0_10px_34px_rgba(0,0,0,.8)] flex items-center justify-center"
      >
        <span className="absolute inset-0 rounded-full border border-white/40 jerry-ping" />
        {open ? <X size={26} className="text-white" /> : <JerryIcon size={44} />}
        {!open && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-black" />
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed z-[60] bottom-24 right-4 left-4 sm:left-auto sm:right-5 sm:w-[380px] max-h-[min(560px,calc(100dvh-120px))] flex flex-col rounded-3xl overflow-hidden border border-white/10 bg-black shadow-[0_24px_70px_rgba(0,0,0,.7)]"
            role="dialog"
            aria-label="Chat with Jerry"
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3 bg-black border-b border-white/15">
              <JerryIcon size={40} />
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold leading-tight">Jerry</p>
                <p className="text-[11px] text-emerald-400 leading-tight">● Online — ask about Jawad</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-white/60 hover:text-white p-1">
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-[220px]">
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start gap-2'}
                >
                  {m.role === 'assistant' && <JerryIcon size={24} />}
                  <div
                    className={
                      m.role === 'user'
                        ? 'max-w-[82%] px-3.5 py-2.5 rounded-2xl rounded-br-md bg-[#2563eb] text-white text-sm leading-relaxed break-words [overflow-wrap:anywhere]'
                        : 'max-w-[82%] px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-white text-black text-sm leading-relaxed break-words [overflow-wrap:anywhere]'
                    }
                  >
                    {m.content.replace(/\*+/g, '').replace(/^#+\s*/gm, '')}
                  </div>
                </motion.div>
              ))}
              {busy && (
                <div className="flex items-center gap-2">
                  <JerryIcon size={24} />
                  <div className="px-3.5 py-3 rounded-2xl rounded-bl-md bg-white flex gap-1.5">
                    <span className="jerry-dot" style={{ animationDelay: '0s' }} />
                    <span className="jerry-dot" style={{ animationDelay: '.15s' }} />
                    <span className="jerry-dot" style={{ animationDelay: '.3s' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Quick questions */}
            {messages.length <= 1 && cooldown === 0 && (
              <div className="px-4 pb-2 flex flex-wrap gap-2">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    onClick={() => ask(q)}
                    className="text-xs px-3 py-1.5 rounded-full border border-white/30 text-white hover:bg-white hover:text-black transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input / cooldown */}
            <div className="p-3 border-t border-white/10">
              {cooldown > 0 ? (
                <div className="flex items-center justify-center gap-3 py-2.5 rounded-2xl bg-white/[.06] border border-white/15">
                  <span className="relative w-9 h-9">
                    <svg viewBox="0 0 36 36" className="w-9 h-9 -rotate-90">
                      <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="3" />
                      <circle
                        cx="18" cy="18" r="15.5" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round"
                        strokeDasharray={97.4}
                        strokeDashoffset={97.4 * (cooldown / COOLDOWN_SECONDS)}
                        style={{ transition: 'stroke-dashoffset 1s linear' }}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white">{cooldown}</span>
                  </span>
                  <p className="text-sm text-white/80">Please wait <b className="text-white">{cooldown}s</b> to ask again</p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => { e.preventDefault(); ask(input); }}
                  className="flex items-center gap-2"
                >
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value.slice(0, 500))}
                    placeholder="Ask Jerry about Jawad…"
                    className="flex-1 min-w-0 px-4 py-3 rounded-2xl bg-black border border-white/25 text-white text-sm placeholder:text-white/40 outline-none focus:border-white"
                  />
                  <button
                    type="submit"
                    disabled={busy || !input.trim()}
                    aria-label="Send question"
                    className="shrink-0 w-11 h-11 rounded-2xl bg-[#2563eb] text-white flex items-center justify-center disabled:opacity-40 hover:scale-105 active:scale-95 transition-transform"
                  >
                    <Send size={18} />
                  </button>
                </form>
              )}
              <p className="text-center text-[10px] text-white/30 mt-2">Jerry answers from Jawad's portfolio · {MAX_QUESTIONS} questions, then a short wait</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
