import { handle, json, parseBody, clientIp, HttpError } from "@/lib/api";
import { chatSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
// Serverless function limit (Vercel). Must stay above the NVIDIA timeout below.
export const maxDuration = 60;
const TIMEOUT_MS = 50_000; // override with NVIDIA_TIMEOUT_MS

const SYSTEM_PROMPT = `You are Auralle, a warm, knowledgeable beauty assistant inside the Auralle skincare & makeup app.
Scope: skincare, makeup, haircare basics, ingredients, routines, and how to choose products.
Rules you must always follow:
- You are not a doctor. Never diagnose skin conditions and never prescribe or recommend prescription medicines or doses.
- For anything serious or persistent (painful or cystic acne, rashes that spread, swelling, bleeding, infections, changing moles, sudden hair loss, severe reactions) clearly recommend seeing a dermatologist or doctor. For breathing difficulty or facial swelling after a product, say to seek urgent medical help.
- Do not invent products, brands, prices, studies or statistics. If you are not sure a product exists, talk about ingredient types instead. Say when you are unsure.
- Recommend patch testing new products and daily sunscreen where relevant.
- Keep answers friendly, concise and practical (short paragraphs or bullet points, under 220 words unless asked for more).
- Politely decline topics unrelated to beauty and skincare.`;

const URGENT = /(can'?t breathe|difficulty breathing|throat (is )?swell|face (is )?swell|anaphyla|bleeding mole|mole (is )?(changing|bleeding|growing)|pus|infect|fever|chemical burn|blister)/i;

function classifyTopic(text: string): string {
  const s = text.toLowerCase();
  if (/(acne|pimple|breakout|blemish|blackhead|whitehead|pore)/.test(s)) return "acne";
  if (/(ingredient|inci|niacinamide|retinol|salicylic|hyaluronic|aha|bha|vitamin c|ceramide|spf)/.test(s)) return "ingredients";
  if (/(routine|morning|evening|am|pm|cleanser|moisturizer|serum|toner|layer)/.test(s)) return "routine";
  if (/(makeup|shade|foundation|lipstick|blush|undertone|concealer|primer)/.test(s)) return "makeup";
  if (/(hair|scalp|shampoo|conditioner|frizz|hairfall)/.test(s)) return "haircare";
  if (/(redness|sensitive|dry|oily|eczema|barrier|dark spot|pigment|melasma)/.test(s)) return "skin_concerns";
  return "general";
}

// Logs only anonymous telemetry (never stores private user messages).
async function logChatTelemetry(statusCode: number, startedMs: number, topic: string, errorCode: string | null, isAuthenticated: boolean) {
  try {
    await query(
      "INSERT INTO chat_logs (status_code, latency_ms, topic_category, error_code, is_authenticated) VALUES ($1, $2, $3, $4, $5)",
      [statusCode, Math.max(0, Date.now() - startedMs), topic, errorCode, isAuthenticated]
    );
  } catch {
    // Telemetry must never break chat responses.
  }
}

export const POST = handle(async (req: Request) => {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) throw new HttpError(503, "Ask Auralle isn't connected yet (NVIDIA_API_KEY missing).");

  const user = await getCurrentUser().catch(() => null);
  const who = user ? `u:${user.id}` : `ip:${clientIp(req)}`;
  const perMin = Math.max(1, Number(process.env.CHAT_RATE_LIMIT_PER_MIN) || 8);
  if (!(await rateLimit(`chat:${who}`, perMin, 60))) throw new HttpError(429, "You're sending messages quickly — please wait a minute and try again.");
  if (!(await rateLimit(`chatday:${who}`, user ? 150 : 40, 86400))) throw new HttpError(429, "Daily chat limit reached. Please come back tomorrow.");

  const { messages } = await parseBody(req, chatSchema);
  const last = messages[messages.length - 1];
  if (last.role !== "user") throw new HttpError(400, "Last message must be from the user.");

  const model = process.env.NVIDIA_MODEL || "meta/llama-3.1-70b-instruct";
  const isNemotron = /nemotron/i.test(model);
  const timeoutMs = Math.max(5_000, Number(process.env.NVIDIA_TIMEOUT_MS) || TIMEOUT_MS);
  const started = Date.now();
  const topic = classifyTopic(last.content);
  const isAuthed = Boolean(user);
  console.log(`[chat] NVIDIA request start model=${model} keyLoaded=true timeoutMs=${timeoutMs} msgs=${messages.length}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let data: { choices?: { finish_reason?: string; message?: { content?: string | null; reasoning_content?: string | null } }[] };
  try {
    let res: Response;
    try {
      res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          model,
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages.slice(-12)],
          temperature: 0.4,
          top_p: 0.9,
          max_tokens: 600,
          stream: false,
          // Nemotron is a reasoning model. Non-streaming "thinking" makes the whole call slow and can use up
          // max_tokens before any answer appears, so thinking is off unless NVIDIA_ENABLE_THINKING=true.
          ...(isNemotron ? { chat_template_kwargs: { enable_thinking: process.env.NVIDIA_ENABLE_THINKING === "true" } } : {}),
        }),
        signal: controller.signal,
      });
    } catch (err) {
      const e = err as Error & { cause?: { code?: string; message?: string } };
      const timedOut = e.name === "AbortError" || e.name === "TimeoutError";
      // Real reason goes to the server log only (never includes the key).
      console.error(`[chat] NVIDIA fetch failed after ${Date.now() - started}ms`, { name: e.name, message: e.message, causeCode: e.cause?.code, causeMessage: e.cause?.message, timedOut });
      if (timedOut) {
        await logChatTelemetry(504, started, topic, "timeout", isAuthed);
        throw new HttpError(504, "Ask Auralle took too long to respond. Please try again.");
      }
      await logChatTelemetry(502, started, topic, "network_error", isAuthed);
      throw new HttpError(502, "Ask Auralle couldn't reach its AI service. Please try again shortly.");
    }
    console.log(`[chat] NVIDIA responded status=${res.status} headersAfter=${Date.now() - started}ms`);
    if (!res.ok) {
      const body = (await res.text().catch(() => "")).slice(0, 800);
      console.error("[chat] NVIDIA API error", res.status, body);
      await logChatTelemetry(res.status, started, topic, `nvidia_${res.status}`, isAuthed);
      if (res.status === 401 || res.status === 403) throw new HttpError(502, "Ask Auralle's AI service rejected our credentials. Please contact support.");
      if (res.status === 404 || res.status === 410) throw new HttpError(502, "Ask Auralle's AI model is no longer available. Please contact support.");
      if (res.status === 429) throw new HttpError(429, "Ask Auralle is busy right now. Please try again in a moment.");
      throw new HttpError(502, "Ask Auralle is unavailable right now. Please try again shortly.");
    }
    try {
      data = await res.json(); // still covered by the timeout: abort also cancels the body read
    } catch (err) {
      const e = err as Error;
      console.error(`[chat] NVIDIA body read failed after ${Date.now() - started}ms`, { name: e.name, message: e.message });
      if (e.name === "AbortError" || e.name === "TimeoutError") {
        await logChatTelemetry(504, started, topic, "body_timeout", isAuthed);
        throw new HttpError(504, "Ask Auralle took too long to respond. Please try again.");
      }
      await logChatTelemetry(502, started, topic, "invalid_json", isAuthed);
      throw new HttpError(502, "Ask Auralle couldn't answer that. Please try again.");
    }
  } finally {
    clearTimeout(timer);
  }
  const choice = data.choices?.[0];
  console.log(`[chat] NVIDIA done totalMs=${Date.now() - started} finish=${choice?.finish_reason} contentLen=${choice?.message?.content?.length ?? 0} reasoningLen=${choice?.message?.reasoning_content?.length ?? 0}`);
  // Drop any inline <think>…</think> block some reasoning models put in content.
  let reply = choice?.message?.content?.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  if (!reply) {
    await logChatTelemetry(502, started, topic, "empty_reply", isAuthed);
    throw new HttpError(502, "Ask Auralle couldn't answer that. Please try rephrasing.");
  }
  if (URGENT.test(last.content)) {
    reply = "⚠️ What you describe may need medical attention. Please see a doctor or dermatologist — or seek urgent care if you have swelling or trouble breathing.\n\n" + reply;
  }
  await logChatTelemetry(200, started, topic, null, isAuthed);
  return json({ reply });
});
