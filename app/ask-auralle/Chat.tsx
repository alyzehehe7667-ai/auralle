"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { Notice } from "@/components/ui";
import { SendIcon } from "@/components/icons";

type Msg = { role: "user" | "assistant"; content: string };
const SUGGESTIONS = [
  "Can I use niacinamide and vitamin C together?",
  "What's a simple routine for oily, acne-prone skin?",
  "How do I choose a foundation shade online?",
  "Is fragrance in skincare bad for sensitive skin?",
];

export function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ chat: boolean }>("/api/status").then((s) => setAvailable(s.chat)).catch(() => setAvailable(false));
  }, []);
 useEffect(() => {
  endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
}, [messages, busy]);

  async function send(text: string) {
    const content = text.trim().slice(0, 2000);
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setErr(null);
    setBusy(true);
    try {
      const { reply } = await api<{ reply: string }>("/api/chat", { method: "POST", body: JSON.stringify({ messages: next.slice(-12) }) });
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (e) {
      setErr((e as Error).message);
      setMessages(messages); // roll back so the user can retry
      setInput(content);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card flex h-[calc(100dvh-15rem)] min-h-[460px] flex-col overflow-hidden lg:h-[640px]">
      <div className="flex items-center gap-3 border-b border-rose-light/50 px-5 py-4">
        <span className="relative flex h-10 w-10 items-center justify-center">
          <span className="animate-glow-ring absolute -inset-1 rounded-full bg-rose/30 blur-sm" aria-hidden />
          <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-rose font-display text-lg text-white shadow-soft">A</span>
        </span>
        <div>
          <p className="font-medium">Ask Auralle</p>
          <p className="text-xs text-cocoa-soft">{available === false ? "Not connected" : "Skincare · makeup · products"}</p>
        </div>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto bg-cream/50 p-5" aria-live="polite">
        {available === false && <Notice tone="warn">Ask Auralle isn&apos;t connected yet. Once the chatbot API key is configured, you can chat here.</Notice>}
        {messages.length === 0 && available !== false && (
          <div className="mx-auto max-w-md py-6 text-center">
            <h2 className="text-2xl">Hi, I&apos;m Auralle ✦</h2>
            <p className="mt-2 text-sm text-cocoa-soft">Ask me about skincare, makeup or products. I can&apos;t diagnose or prescribe. For serious concerns, please see a dermatologist.</p>
            <div className="mt-6 grid gap-2">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-2xl border border-rose-light bg-white px-4 py-3 text-left text-sm transition hover:border-rose hover:text-rose">{s}</button>)}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`animate-msg-in flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-4 py-3 text-sm leading-relaxed ${m.role === "user" ? "rounded-br-lg bg-rose text-white shadow-soft" : "rounded-bl-lg bg-white text-cocoa shadow-soft"}`}>{m.content}</div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start"><div className="flex gap-1.5 rounded-3xl rounded-bl-lg bg-white px-4 py-4 shadow-soft">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-rose-light" style={{ animationDelay: `${i * 150}ms` }} />)}</div></div>
        )}
        {err && <Notice tone="error">{err}</Notice>}
        <div ref={endRef} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2 border-t border-rose-light/50 bg-white p-3">
        <textarea
          className="input max-h-32 min-h-[48px] resize-none"
          rows={1}
          placeholder="Ask about skincare, makeup or products…"
          value={input}
          maxLength={2000}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
          disabled={available === false}
          aria-label="Message"
        />
        <button className="btn-primary h-12 w-12 shrink-0 p-0" disabled={busy || !input.trim() || available === false} aria-label="Send"><SendIcon width={18} height={18} /></button>
      </form>
    </div>
  );
}
