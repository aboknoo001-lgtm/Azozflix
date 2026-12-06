// supabase/functions/ai-proxy/index.ts
//
// بروكسي صغير يمرّر طلبات تيتي إلى مزوّدي الذكاء الاصطناعي من السيرفر،
// فيتجاوز حظر CORS في المتصفح (مثل NVIDIA NIM).
//
// النشر:
//   supabase functions deploy ai-proxy --no-verify-jwt
//
// اختياري (Secrets):
//   supabase secrets set ALLOWED_ORIGIN=https://موقعك.com
//   supabase secrets set EXTRA_ALLOWED_HOSTS=my-llm.example.com,other.example.com
//
// الأمان: يمرّر فقط إلى مواقع محددة مسبقاً (قائمة بيضاء)، ويمرّر المفتاح الذي يرسله
// المتصفح نفسه — لا يخزّن أي مفتاح ولا يستطيع أحد استخدامه لصرف رصيد غيرك.

const ALLOWED_HOSTS = new Set([
  'api.openai.com',
  'integrate.api.nvidia.com',
  'api.anthropic.com',
  'generativelanguage.googleapis.com',
  'api.groq.com',
  'openrouter.ai',
  'api.deepseek.com',
  'api.mistral.ai',
  'api.x.ai',
  'api.together.xyz',
]);

const EXTRA_HOSTS = (Deno.env.get('EXTRA_ALLOWED_HOSTS') ?? '')
  .split(',')
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

const FORWARD_HEADERS = new Set([
  'content-type',
  'authorization',
  'x-api-key',
  'anthropic-version',
  'anthropic-dangerous-direct-browser-access',
  'http-referer',
  'x-title',
]);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let payload: { url?: string; method?: string; headers?: Record<string, unknown>; body?: unknown };
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  let target: URL;
  try {
    target = new URL(String(payload?.url ?? ''));
  } catch {
    return json({ error: 'Invalid url' }, 400);
  }

  const host = target.hostname.toLowerCase();
  if (target.protocol !== 'https:' || !(ALLOWED_HOSTS.has(host) || EXTRA_HOSTS.includes(host))) {
    return json({ error: `Host not allowed: ${host}` }, 403);
  }

  const method = String(payload?.method ?? 'POST').toUpperCase();
  if (method !== 'GET' && method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const headers = new Headers();
  for (const [key, value] of Object.entries(payload?.headers ?? {})) {
    if (FORWARD_HEADERS.has(key.toLowerCase()) && typeof value === 'string') headers.set(key, value);
  }

  try {
    const upstream = await fetch(target, {
      method,
      headers,
      body: method === 'GET' ? undefined : JSON.stringify(payload?.body ?? {}),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch (e) {
    return json({ error: `Upstream request failed: ${(e as Error).message}` }, 502);
  }
});
