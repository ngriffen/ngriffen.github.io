// Nickie voice guide relay: forwards visitor messages to a Workers AI model.
// Runs on the Cloudflare Workers Free plan. When the daily free AI allowance
// is used up, requests fail with a 429 instead of being billed.
import { SYSTEM_PROMPT } from './prompt.js';

const MAX_MESSAGES = 14; // recent turns sent to the model
const MAX_CHARS = 600;   // per message
const MAX_TOKENS = 220;  // reply length cap

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });
}

export function extractReply(result) {
  if (!result) return '';
  if (typeof result === 'string') return result.trim();
  if (typeof result.response === 'string') return result.response.trim();
  const content = result.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content.trim() : '';
}

export function cleanMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return null;
  const recent = messages.slice(-MAX_MESSAGES);
  const clean = [];
  for (const m of recent) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return null;
    const content = m.content.trim().slice(0, MAX_CHARS);
    if (content) clean.push({ role: m.role, content });
  }
  if (!clean.length || clean[clean.length - 1].role !== 'user') return null;
  return clean;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!allowed.includes(origin)) return new Response('Forbidden', { status: 403 });

    const headers = corsHeaders(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

    const url = new URL(request.url);
    if (url.pathname !== '/chat' || request.method !== 'POST') return json({ error: 'not_found' }, 404, headers);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'bad_request' }, 400, headers);
    }
    const messages = cleanMessages(body && body.messages);
    if (!messages) return json({ error: 'bad_request' }, 400, headers);

    try {
      const result = await env.AI.run(env.MODEL, {
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
        max_tokens: MAX_TOKENS,
        temperature: 0.7,
      });
      const reply = extractReply(result);
      if (!reply) return json({ error: 'model_error' }, 502, headers);
      return json({ reply }, 200, headers);
    } catch (err) {
      const message = String((err && err.message) || err);
      const overLimit = /limit|quota|neuron|capacity|4006|429/i.test(message);
      return json({ error: overLimit ? 'daily_limit' : 'model_error' }, overLimit ? 429 : 502, headers);
    }
  },
};
