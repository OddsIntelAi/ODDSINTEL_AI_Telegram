import "dotenv/config";
import OpenAI from "openai";

const token = process.env.TELEGRAM_BOT_TOKEN;
const apiKey = process.env.OPENAI_API_KEY;
const ownerId = process.env.OWNER_TELEGRAM_ID?.trim();
const pollMs = Number(process.env.POLL_INTERVAL_MS || 1000);
if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN in environment");
if (!apiKey) throw new Error("Missing OPENAI_API_KEY in environment");
const openai = new OpenAI({ apiKey });
const api = `https://api.telegram.org/bot${token}`;
const sessions = new Map();
let offset = 0;

const SYSTEM_PROMPT = `You are ODDSINTEL AI, a private football research and betting-risk assistant. Give evidence-led analysis, never guaranteed predictions.
For current fixtures, injuries, suspensions, lineups, form, odds, expert picks and news, use live web search. Cross-check important claims and cite sources with URLs. Prefer official clubs/leagues and reputable sports data/news providers. State the date/time checked. Never invent statistics, xG, injuries, odds, lineups, tipster opinions or simulations. If data is missing, say so and lower confidence.
Assess recent form, home/away splits, goals for/against, xG/xGA when available, shots, big chances, goal-line frequency, opponent strength, squad depth, injuries, suspensions, probable XI, rest, travel, rotation, motivation, tactics and set pieces. Treat head-to-head as low-weight context.
Separate observed frequency, estimated probability, expert consensus and bookmaker-implied probability. Distinguish probability from value; compare with odds only when sourced. Do not call anything safe. Explain uncertainty and correlation between accumulator legs. Recommend PASS when evidence is weak. Do not encourage chasing losses or staking borrowed money.
For each match include kickoff/timezone, market, estimated probability or insufficient data, confidence 1-10, evidence, team news, risks and sources. Default maximum 7 legs per ticket. Be concise, candid and analytical.`;

function help() {
  return `⚽ ODDSINTEL AI\n\nCommands:\nTODAY — today's football fixture scan\nOVER 2.5 — Over 2.5 goals candidates\nUNDER 2.5 — Under 2.5 goals candidates\nANALYSE — analyse pasted selections\nTICKET 7 — build a ticket with up to 7 legs\nFIXTURE: Team A vs Team B — deep match analysis\nHELP — show commands\n\nYou can also ask a football question in plain language. Predictions are estimates, never guarantees.`;
}
function makePrompt(text) {
  const t = text.trim(); const u = t.toUpperCase();
  if (["/START", "START", "HELP", "/HELP", "MENU"].includes(u)) return null;
  if (u === "TODAY") return "Research today's football fixtures using the current date and user's timezone. Identify the strongest evidence-backed opportunities across relevant markets. Do not force picks.";
  if (u.startsWith("OVER ") || u.startsWith("UNDER ")) return `Find and deeply analyse current fixtures for ${t}. Prioritise reliable sources, compare form and goal statistics, verify team news and available odds, and identify PASS candidates.`;
  if (u.startsWith("TICKET")) return `Build a risk-adjusted accumulator ticket from current fixtures and the user's requested maximum legs. If no maximum is stated, use at most 7. Explain each leg, estimated probability, price/value if available, and combined risk. Do not invent fixtures or odds. User request: ${t}`;
  if (u.startsWith("FIXTURE:")) return `Conduct a deep, sourced investigation of this match: ${t.slice(8).trim()}`;
  if (u.startsWith("ANALYSE") || u.startsWith("ANALYZE")) return `Analyse the betting selections supplied by the user. Rank legs, research each independently, identify weak or correlated legs, and suggest a risk-adjusted restructure. User content: ${t}`;
  return t;
}
async function telegram(method, body) {
  const r = await fetch(`${api}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json(); if (!j.ok) throw new Error(`Telegram ${method}: ${JSON.stringify(j)}`); return j.result;
}
function split(text, max = 3900) {
  const out = []; let s = String(text || "No response generated.");
  while (s.length > max) { let i = s.lastIndexOf("\n", max); if (i < max * .5) i = s.lastIndexOf(" ", max); if (i < max * .5) i = max; out.push(s.slice(0, i)); s = s.slice(i).trimStart(); }
  if (s) out.push(s); return out;
}
async function send(chatId, text) { for (const part of split(text)) await telegram("sendMessage", { chat_id: chatId, text: part, disable_web_page_preview: true }); }
async function answer(update) {
  const msg = update.message; if (!msg?.chat || !msg.from) return;
  const chatId = msg.chat.id; const userId = String(msg.from.id); const text = msg.text || msg.caption || "";
  if (text === "/id") { await send(chatId, `Your Telegram numeric ID is: ${userId}\nAdd this to OWNER_TELEGRAM_ID in your private environment settings, then restart the bot.`); return; }
  if (!ownerId || userId !== ownerId) {
    await send(chatId, `ODDSINTEL AI is in private setup mode. Your Telegram ID is ${userId}. The bot owner must set this as OWNER_TELEGRAM_ID before using the AI.`); return;
  }
  if (!text.trim()) { await send(chatId, "For now, send text commands or paste fixtures. Image/screenshot analysis is not enabled in this starter build."); return; }
  const prompt = makePrompt(text); if (!prompt) { await send(chatId, help()); return; }
  await send(chatId, "🔎 ODDSINTEL AI is researching current sources. Please wait...");
  const previous = sessions.get(userId) || [];
  const response = await openai.responses.create({ model: process.env.OPENAI_MODEL || "gpt-6.2-astra", tools: [{ type: "web_search" }], tool_choice: "auto", input: [ { role: "system", content: SYSTEM_PROMPT }, ...previous.slice(-6), { role: "user", content: prompt } ] });
  const result = response.output_text || "I couldn't generate a report. Please try again.";
  sessions.set(userId, [...previous.slice(-6), { role: "user", content: prompt }, { role: "assistant", content: result }]);
  await send(chatId, result);
}

console.log("ODDSINTEL AI Telegram polling started");
while (true) {
  try {
    const updates = await telegram("getUpdates", { offset, timeout: 30, allowed_updates: ["message"] });
    for (const update of updates) { offset = update.update_id + 1; try { await answer(update); } catch (e) { console.error(e); if (update.message?.chat?.id) await send(update.message.chat.id, "Sorry, the analysis failed. Check the server logs and API configuration, then try again."); } }
  } catch (e) { console.error("Polling error:", e.message); await new Promise(r => setTimeout(r, Math.max(pollMs, 3000))); }
}
