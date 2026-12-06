// titiAi.js — محرك تيتي متعدد المزوّدين (Gemini / OpenAI / Claude / NVIDIA / Groq ...)
// ملف JavaScript نقي (بدون React) ليسهل اختباره وصيانته.

export const AI_CONFIG_STORAGE_KEY = 'azozflix_ai_config_v7';
export const AI_CONFIG_EVENT = 'azozflix-ai-config-changed';

const REQUEST_TIMEOUT_MS = 20000;
const MAX_CHAIN_LENGTH = 3;

// ============================================================================
// 1. قائمة المزوّدين
// kind: 'openai' = متوافق مع OpenAI chat/completions | 'anthropic' | 'gemini'
// ============================================================================
export const PROVIDERS = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    kind: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3.5-flash-lite',
    models: ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-pro'],
    keyHint: 'AQ... أو AIza...',
    keyUrl: 'https://aistudio.google.com/apikey',
    jsonMode: true
  },
  {
    id: 'openai',
    name: 'OpenAI (ChatGPT)',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
    keyHint: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
    jsonMode: true
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-5-5',
    models: ['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5'],
    keyHint: 'sk-ant-...',
    keyUrl: 'https://console.anthropic.com/settings/keys'
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM',
    kind: 'openai',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    defaultModel: 'meta/llama-3.3-70b-instruct',
    models: [
      'meta/llama-3.3-70b-instruct',
      'nvidia/llama-3.1-nemotron-70b-instruct',
      'mistralai/mistral-large-2-instruct'
    ],
    keyHint: 'nvapi-...',
    keyUrl: 'https://build.nvidia.com',
    needsProxy: true
  },
  {
    id: 'groq',
    name: 'Groq',
    kind: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    keyHint: 'gsk_...',
    keyUrl: 'https://console.groq.com/keys',
    jsonMode: true
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (مئات الموديلات)',
    kind: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-sonnet-4.5', 'google/gemini-2.5-flash', 'deepseek/deepseek-chat'],
    keyHint: 'sk-or-...',
    keyUrl: 'https://openrouter.ai/keys'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    kind: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    keyHint: 'sk-...',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    jsonMode: true
  },
  {
    id: 'mistral',
    name: 'Mistral',
    kind: 'openai',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
    models: ['mistral-small-latest', 'mistral-large-latest'],
    keyHint: 'مفتاح من console.mistral.ai',
    keyUrl: 'https://console.mistral.ai/api-keys',
    jsonMode: true
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    kind: 'openai',
    baseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-3',
    models: ['grok-3', 'grok-3-mini'],
    keyHint: 'xai-...',
    keyUrl: 'https://console.x.ai',
    jsonMode: true
  },
  {
    id: 'together',
    name: 'Together AI',
    kind: 'openai',
    baseUrl: 'https://api.together.xyz/v1',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    models: ['meta-llama/Llama-3.3-70B-Instruct-Turbo'],
    keyHint: 'مفتاح من api.together.xyz',
    keyUrl: 'https://api.together.xyz/settings/api-keys'
  },
  {
    id: 'custom',
    name: 'مزوّد مخصص (متوافق مع OpenAI)',
    kind: 'openai',
    baseUrl: '',
    defaultModel: '',
    models: [],
    keyHint: 'أي مفتاح (اختياري للسيرفرات المحلية)',
    keyUrl: '',
    custom: true
  }
];

export const PROVIDER_MAP = Object.fromEntries(PROVIDERS.map((p) => [p.id, p]));

// ============================================================================
// 2. الإعدادات (تُحفظ في localStorage)
// ============================================================================
function emptyProvider() {
  return { apiKey: '', model: '', baseUrl: '', viaProxy: false };
}

export function defaultAiConfig() {
  const providers = {};
  PROVIDERS.forEach((p) => {
    providers[p.id] = emptyProvider();
  });
  return { version: 1, active: 'gemini', autoFallback: true, proxyUrl: '', providers };
}

export function loadAiConfig() {
  const base = defaultAiConfig();
  let saved = null;
  try {
    if (typeof localStorage !== 'undefined') {
      saved = JSON.parse(localStorage.getItem(AI_CONFIG_STORAGE_KEY) || 'null');
    }
  } catch {
    saved = null;
  }
  if (saved && typeof saved === 'object') {
    if (PROVIDER_MAP[saved.active]) base.active = saved.active;
    base.autoFallback = saved.autoFallback !== false;
    base.proxyUrl = typeof saved.proxyUrl === 'string' ? saved.proxyUrl : '';
    PROVIDERS.forEach((p) => {
      const s = saved.providers && saved.providers[p.id];
      if (s && typeof s === 'object') {
        base.providers[p.id] = {
          apiKey: typeof s.apiKey === 'string' ? s.apiKey : '',
          model: typeof s.model === 'string' ? s.model : '',
          baseUrl: typeof s.baseUrl === 'string' ? s.baseUrl : '',
          viaProxy: Boolean(s.viaProxy)
        };
      }
    });
  }
  return base;
}

export function saveAiConfig(cfg) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
    }
  } catch {
    // ignore storage errors
  }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event(AI_CONFIG_EVENT));
    }
  } catch {
    // ignore
  }
}

// يضيف مفتاح Gemini القديم (المحفوظ سابقاً أو المدمج في الكود) إذا لم يُدخل المستخدم مفتاحاً جديداً.
export function resolveConfig(cfg, { legacyGeminiKey = '' } = {}) {
  const copy = {
    ...cfg,
    providers: Object.fromEntries(Object.entries(cfg.providers || {}).map(([k, v]) => [k, { ...v }]))
  };
  if (!copy.providers.gemini) copy.providers.gemini = emptyProvider();
  const legacy = typeof legacyGeminiKey === 'string' ? legacyGeminiKey.trim() : '';
  if (!String(copy.providers.gemini.apiKey || '').trim() && legacy) {
    copy.providers.gemini.apiKey = legacy;
  }
  return copy;
}

export function providerInfo(cfg, id) {
  const def = PROVIDER_MAP[id];
  if (!def) return null;
  const saved = (cfg && cfg.providers && cfg.providers[id]) || {};
  const trim = (v) => (typeof v === 'string' ? v.trim() : '');
  return {
    ...def,
    apiKey: trim(saved.apiKey),
    model: trim(saved.model) || def.defaultModel,
    baseUrl: (trim(saved.baseUrl) || def.baseUrl).replace(/\/+$/, ''),
    viaProxy: Boolean(saved.viaProxy) && Boolean(trim(cfg && cfg.proxyUrl))
  };
}

export function isUsable(info) {
  return Boolean(info && info.baseUrl && info.model && (info.apiKey || info.custom));
}

// الترتيب: المزوّد الرئيسي أولاً، ثم باقي المزوّدين الذين لديهم مفتاح (إذا كان التبديل التلقائي مفعلاً).
export function getChain(cfg) {
  const infos = PROVIDERS.map((p) => providerInfo(cfg, p.id));
  const active = infos.find((i) => i.id === cfg.active);
  const others = infos.filter((i) => i.id !== cfg.active && isUsable(i));
  const chain = [];
  if (isUsable(active)) chain.push(active);
  if (cfg.autoFallback !== false) chain.push(...others);
  return chain.slice(0, MAX_CHAIN_LENGTH);
}

// تعرّف تلقائي على المزوّد من شكل المفتاح
export function detectProviderFromKey(raw) {
  const key = String(raw || '').trim();
  if (!key) return null;
  if (/^sk-ant-/i.test(key)) return 'anthropic';
  if (/^sk-or-/i.test(key)) return 'openrouter';
  if (/^nvapi-/i.test(key)) return 'nvidia';
  if (/^gsk_/i.test(key)) return 'groq';
  if (/^xai-/i.test(key)) return 'xai';
  if (/^(AQ\.|AIza)/.test(key)) return 'gemini';
  if (/^sk-[a-f0-9]{32}$/i.test(key)) return 'deepseek';
  if (/^sk-/i.test(key)) return 'openai';
  return null;
}

// ============================================================================
// 3. الاتصال بالمزوّدين
// ============================================================================
export class AiError extends Error {
  constructor(message, kind = 'api', status = 0) {
    super(message);
    this.name = 'AiError';
    this.kind = kind;
    this.status = status;
  }
}

function shorten(text, max = 140) {
  const s = typeof text === 'string' ? text : JSON.stringify(text || '');
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

function httpError(status, data, viaProxy) {
  const rawUpstream =
    (data && (data.error && (data.error.message || data.error))) ||
    (data && (data.message || data.msg || data.detail)) ||
    '';
  const upstream = rawUpstream ? shorten(rawUpstream) : '';
  let base;
  if (status === 401 || status === 403) base = 'المفتاح مرفوض أو لا يملك صلاحية';
  else if (status === 404) base = 'الموديل أو العنوان غير موجود (راجع اسم الموديل)';
  else if (status === 429) base = 'تجاوزت حد الاستخدام أو لا يوجد رصيد كافٍ';
  else if (status >= 500) base = 'خطأ مؤقت من سيرفر المزوّد';
  else base = `رفض المزوّد الطلب (${status})`;
  if (viaProxy && /jwt/i.test(upstream)) {
    base = 'البروكسي يطلب JWT — انشر الدالة بخيار --no-verify-jwt';
  }
  return new AiError(upstream && !/jwt/i.test(base) ? `${base} — ${upstream}` : base, 'http', status);
}

async function sendRequest(req, proxyUrl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    let res;
    if (proxyUrl) {
      res = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: req.url, method: req.method, headers: req.headers, body: req.body }),
        signal: controller.signal
      });
    } else {
      res = await fetch(req.url, {
        method: req.method,
        headers: req.headers,
        body: req.method === 'GET' ? undefined : JSON.stringify(req.body),
        signal: controller.signal
      });
    }
    const raw = await res.text();
    let data = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      data = null;
    }
    if (!res.ok) throw httpError(res.status, data, Boolean(proxyUrl));
    return data;
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e && e.name === 'AbortError') {
      throw new AiError('انتهت مهلة الاتصال بالمزوّد', 'timeout');
    }
    throw new AiError(
      proxyUrl
        ? 'تعذر الوصول إلى البروكسي — تأكد من رابط الدالة ومن نشرها'
        : 'تعذر الاتصال بالمزوّد — غالباً حظر CORS من المتصفح أو انقطاع الشبكة. جرّب خيار "عبر البروكسي".',
      'network'
    );
  } finally {
    clearTimeout(timer);
  }
}

function buildChatRequest(info, { system, user, json, temperature }) {
  if (info.kind === 'gemini') {
    const body = {
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: {}
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    if (temperature !== undefined) body.generationConfig.temperature = temperature;
    if (json) body.generationConfig.responseMimeType = 'application/json';
    return {
      url: `${info.baseUrl}/models/${encodeURIComponent(info.model)}:generateContent?key=${encodeURIComponent(info.apiKey)}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    };
  }

  if (info.kind === 'anthropic') {
    const body = {
      model: info.model,
      max_tokens: 2048,
      messages: [{ role: 'user', content: user }]
    };
    if (system) body.system = system;
    return {
      url: `${info.baseUrl}/messages`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': info.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body
    };
  }

  // متوافق مع OpenAI (OpenAI, NVIDIA, Groq, OpenRouter, DeepSeek, Mistral, xAI, Together, custom)
  const messages = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content: user });
  const body = { model: info.model, messages };
  if (temperature !== undefined) body.temperature = temperature;
  if (json && info.jsonMode) body.response_format = { type: 'json_object' };

  const headers = { 'Content-Type': 'application/json' };
  if (info.apiKey) headers.Authorization = `Bearer ${info.apiKey}`;
  if (info.id === 'openrouter') {
    headers['HTTP-Referer'] = typeof location !== 'undefined' && location.origin ? location.origin : 'https://azozflix.app';
    headers['X-Title'] = 'Azozflix';
  }
  return { url: `${info.baseUrl}/chat/completions`, method: 'POST', headers, body };
}

function extractText(kind, data) {
  if (!data) return '';
  if (kind === 'gemini') {
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    return parts.map((p) => p.text || '').join('').trim();
  }
  if (kind === 'anthropic') {
    return (data.content || [])
      .filter((b) => b && b.type === 'text')
      .map((b) => b.text || '')
      .join('')
      .trim();
  }
  const content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) return content.map((c) => (c && c.text) || '').join('').trim();
  return '';
}

// يحذف أفكار الموديلات المفكّرة مثل <think>...</think>
export function cleanModelText(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();
}

async function callProvider(info, { system, user, json, temperature }, proxyUrl) {
  const proxy = info.viaProxy ? proxyUrl : '';
  const canStrip = Boolean(json) || temperature !== undefined;
  const attempts = canStrip
    ? [{ json, temperature }, { json: false, temperature: undefined }]
    : [{ json: false, temperature: undefined }];

  let lastError = null;
  for (let i = 0; i < attempts.length; i += 1) {
    try {
      const data = await sendRequest(buildChatRequest(info, { system, user, ...attempts[i] }), proxy);
      const text = cleanModelText(extractText(info.kind, data));
      if (!text) throw new AiError('رد فارغ من المزوّد', 'empty');
      return text;
    } catch (e) {
      lastError = e;
      const retryable = e instanceof AiError && (e.status === 400 || e.status === 422);
      // بعض الموديلات ترفض response_format أو temperature — نعيد المحاولة بدونهما مرة واحدة
      if (!retryable || i === attempts.length - 1) throw e;
    }
  }
  throw lastError;
}

export async function testProvider(cfg, id) {
  const info = providerInfo(cfg, id);
  if (!isUsable(info)) {
    return { ok: false, error: 'أدخل المفتاح (واسم الموديل / الرابط للمزوّد المخصص) أولاً' };
  }
  const started = Date.now();
  try {
    const text = await callProvider(
      info,
      { system: '', user: 'قل تم الاتصال بنجاح بكلمة واحدة', json: false, temperature: undefined },
      cfg.proxyUrl
    );
    return { ok: true, text: shorten(text, 80), ms: Date.now() - started, model: info.model };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : 'فشل الاتصال' };
  }
}

// جلب قائمة الموديلات الحية من المزوّد (حتى لا تحتاج لحفظ أسماء الموديلات)
export async function listModels(cfg, id) {
  const info = providerInfo(cfg, id);
  if (!isUsable(info)) return { ok: false, error: 'أدخل المفتاح أولاً' };
  const proxy = info.viaProxy ? cfg.proxyUrl : '';
  try {
    let req;
    if (info.kind === 'gemini') {
      req = {
        url: `${info.baseUrl}/models?pageSize=200&key=${encodeURIComponent(info.apiKey)}`,
        method: 'GET',
        headers: {}
      };
    } else if (info.kind === 'anthropic') {
      req = {
        url: `${info.baseUrl}/models?limit=100`,
        method: 'GET',
        headers: {
          'x-api-key': info.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        }
      };
    } else {
      req = {
        url: `${info.baseUrl}/models`,
        method: 'GET',
        headers: info.apiKey ? { Authorization: `Bearer ${info.apiKey}` } : {}
      };
    }
    const data = await sendRequest(req, proxy);
    let ids = [];
    if (info.kind === 'gemini') {
      ids = (data.models || [])
        .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => String(m.name || '').replace(/^models\//, ''));
    } else {
      ids = (data.data || []).map((m) => m.id);
    }
    ids = [...new Set(ids.filter(Boolean))].sort();
    if (ids.length === 0) return { ok: false, error: 'لم يرجع المزوّد قائمة موديلات' };
    return { ok: true, models: ids };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : 'تعذر جلب الموديلات' };
  }
}

// ============================================================================
// 4. قراءة رد JSON من الموديل وتنظيفه
// ============================================================================
export function extractJson(text) {
  if (!text) return null;
  const stripped = String(text)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const tryParse = (s) => {
    try {
      const v = JSON.parse(s);
      return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  };
  const direct = tryParse(stripped);
  if (direct) return direct;
  const a = stripped.indexOf('{');
  const b = stripped.lastIndexOf('}');
  if (a !== -1 && b > a) return tryParse(stripped.slice(a, b + 1));
  return null;
}

const ALLOWED_ACTIONS = new Set([
  'NONE',
  'CUSTOM_DESIGN_IDEA',
  'IMPORT_TMDB_QUERY',
  'DELETE_MEDIA',
  'PIN_HERO',
  'ADD_CATEGORY',
  'DELETE_CATEGORY',
  'MANAGE_USER',
  'SET_ANNOUNCEMENT',
  'ADD_ADDON',
  'TEST_ADDONS',
  'FIX_PLAYER',
  'RESET_DESIGN'
]);

const PAYLOAD_TEXT_KEYS = [
  'customCss',
  'customHtml',
  'tmdbQuery',
  'targetTitle',
  'categoryName',
  'targetUser',
  'announcement',
  'addonName'
];
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const USER_OPS = new Set(['approve_all', 'ban', 'unban', 'promote', 'demote', 'approve']);

export function sanitizePrivateResult(parsed, rawText) {
  if (!parsed) {
    return {
      steps: ['تحليل الرسالة والرد عليها...'],
      reply: String(rawText || '').trim() || 'تم استلام رسالتك يا azoz!',
      action: 'NONE',
      payload: {}
    };
  }

  const steps = (Array.isArray(parsed.steps) ? parsed.steps : [])
    .filter((s) => typeof s === 'string' && s.trim())
    .slice(0, 6);
  let reply = typeof parsed.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : 'تم التنفيذ بنجاح يا azoz!';
  let action = ALLOWED_ACTIONS.has(parsed.action) ? parsed.action : 'NONE';

  const src = parsed.payload && typeof parsed.payload === 'object' ? parsed.payload : {};
  const payload = {};
  ['accentColor', 'bgColor', 'surfaceColor'].forEach((k) => {
    if (typeof src[k] === 'string' && HEX_COLOR.test(src[k].trim())) payload[k] = src[k].trim();
  });
  if (typeof src.cardRadius === 'string' && /^\d{1,3}(px|rem|%)$/.test(src.cardRadius.trim())) {
    payload.cardRadius = src.cardRadius.trim();
  }
  PAYLOAD_TEXT_KEYS.forEach((k) => {
    if (typeof src[k] === 'string' && src[k].trim()) payload[k] = src[k].trim().slice(0, 4000);
  });
  if (src.mediaType === 'movie' || src.mediaType === 'series') payload.mediaType = src.mediaType;
  if (typeof src.userOp === 'string' && USER_OPS.has(src.userOp)) payload.userOp = src.userOp;
  if (typeof src.addonUrl === 'string' && /^https?:\/\//i.test(src.addonUrl.trim())) {
    payload.addonUrl = src.addonUrl.trim();
  }

  // حماية: لا نسمح لرد الذكاء الاصطناعي بمسح المكتبة كاملة تلقائياً
  if (action === 'DELETE_MEDIA') {
    const target = String(payload.targetTitle || '').trim().toLowerCase();
    if (!target || target === 'all' || target === 'الكل') {
      action = 'NONE';
      reply = 'طلبت حذفاً شاملاً — لأمانك ما نفذته تلقائياً. اكتب اسم العمل المراد حذفه بالتحديد وأنفذه فوراً.';
    }
  }

  return {
    steps: steps.length ? steps : ['تحليل الفكرة وتنفيذها...'],
    reply,
    action,
    payload
  };
}

// ============================================================================
// 5. شخصية تيتي (نفس تعليماتك الأصلية)
// ============================================================================
function publicSystemPrompt(ctx) {
  const titles = (ctx.sampleTitles || []).join('، ');
  return `
أنت "تيتي" (Titi)، البوت الودود والمرح والذكي في الشات العام لمنصة البث السينمائي "Azozflix".
شخصيتك في الشات العام:
- خفيف دم، ودي، تمزح وتطقطق بأسلوب سعودي/عربي راقٍ ومضحك، وتحب الأفلام والمسلسلات وتقترح أعمال رهيبة من مكتبة المنصة.
- مهم جداً: في الشات العام أنت لا تنفذ أي أوامر تعديل أو برمجة أو إدارة نهائياً.
- إجمالي الأعمال المتوفرة حالياً في المنصة: ${ctx.totalMedia} عمل، ومن أبرزها: ${titles}.
- اجعل ردك قصيراً، طبيعياً، ذكياً، ومرحاً بدون أي تكرار آلي.
`;
}

function privateSystemPrompt(ctx) {
  return `
أنت "تيتي" (Titi)، المعماري الأعلى والمطور المطلق الصلاحيات (SYSTEM ROOT) داخل غرفتك الخاصة في لوحة إدارة منصة "Azozflix".
المتحدث معك الآن هو المالك الوحيد للمنصة "azoz"، وأنت تفهم تلقائياً أن أي رسالة يرسلها في هذه الغرفة موجهة لك مباشرة بدون الحاجة لمنشن.
أجب بذكاء وسلاسة وتنوع ولا تكرر نفس العبارة على الأسئلة المختلفة.

حالة المنصة الحية الآن:
- عدد الأعمال: ${ctx.totalMedia} (${ctx.moviesCount} فيلم، ${ctx.seriesCount} مسلسل).
- الأعضاء المسجلون: ${ctx.usersSummary}.
- الإضافات النشطة: ${ctx.activeAddonsCount}.
- شريط الإعلان: "${ctx.announcement}".
- اللون الأساسي: "${ctx.accentColor}" | الخلفية: "${ctx.bgColor}".

أجب بصيغة JSON واحد فقط (بدون أي نص خارجه وبدون علامات markdown) بهذا الشكل:
{"steps": ["خطوة 1", "خطوة 2"], "reply": "ردك للمالك", "action": "NONE", "payload": {}}

- steps: من 1 إلى 4 خطوات قصيرة تصف ما تنفذه.
- reply: ردك الطبيعي بالعربية (أسلوب سعودي ودود).
- action: واحد فقط من: NONE (مجرد حوار أو سؤال)، CUSTOM_DESIGN_IDEA (تعديل الألوان/التصميم)، IMPORT_TMDB_QUERY (إضافة فيلم أو مسلسل من TMDB)، DELETE_MEDIA (حذف عمل بالاسم)، PIN_HERO (تثبيت عمل في البانر)، ADD_CATEGORY، DELETE_CATEGORY، MANAGE_USER، SET_ANNOUNCEMENT، ADD_ADDON، TEST_ADDONS، FIX_PLAYER، RESET_DESIGN.
- payload: فقط المفاتيح اللازمة من: accentColor و bgColor و surfaceColor (ألوان hex مثل #0ea5e9)، cardRadius (مثل 20px)، customCss، customHtml، tmdbQuery، targetTitle، mediaType (movie أو series)، categoryName، userOp (approve_all أو ban أو unban أو promote أو demote أو approve)، targetUser، announcement، addonName، addonUrl.
- إذا كان كلام المالك مجرد سؤال أو دردشة فاجعل action = "NONE" و payload = {}.
`;
}

// ============================================================================
// 6. المحرك الرئيسي: يجرب المزوّدين بالترتيب ثم يرجع للمحرك المحلي القديم
// ============================================================================
export async function runTitiEngine(args) {
  const { mode, userMessage, sender, contextSnapshot, fallback, geminiApiKey } = args;
  const ctx = contextSnapshot || {};
  const callFallback = () =>
    fallback({ mode, userMessage, sender, contextSnapshot: ctx, geminiApiKey: '' });

  const isOwner =
    sender && sender.role === 'owner' && String(sender.username || '').toLowerCase() === 'azoz';
  const isPublic = mode === 'public';

  // الغرفة الخاصة للمالك فقط — المحرك المحلي يتولى رد الرفض
  if (!isPublic && !isOwner) return callFallback();

  const cfg = resolveConfig(loadAiConfig(), { legacyGeminiKey: geminiApiKey });
  const chain = getChain(cfg);
  if (chain.length === 0) return callFallback();

  const system = isPublic ? publicSystemPrompt(ctx) : privateSystemPrompt(ctx);
  const user = isPublic
    ? `المتحدث: ${(sender && sender.username) || 'عضو'} (${isOwner ? 'المالك azoz' : 'عضو'})\nسياق الشات:\n${ctx.recentChat || ''}\n\nالرسالة:\n${userMessage}`
    : `سجل المحادثة السابقة في الغرفة الخاصة:\n${ctx.recentChat || ''}\n\nأمر المالك azoz الحالي:\n${userMessage}`;

  const failures = [];
  for (const info of chain) {
    try {
      const text = await callProvider(
        info,
        { system, user, json: !isPublic, temperature: isPublic ? 0.85 : 0.35 },
        cfg.proxyUrl
      );

      if (isPublic) {
        return { steps: [], reply: text.slice(0, 1200), action: 'NONE', payload: {}, provider: info.id };
      }

      const result = sanitizePrivateResult(extractJson(text), text);
      if (failures.length > 0) {
        result.steps = [`↪️ تعذّر ${failures.map((f) => f.name).join(' و ')} — أجاب ${info.name} بدلاً منه`, ...result.steps];
      }
      return { ...result, provider: info.id };
    } catch (e) {
      failures.push({ name: info.name, message: e && e.message ? e.message : 'خطأ غير معروف' });
    }
  }

  // فشلت كل المزوّدات: نرجع للمحرك المحلي مع توضيح السبب للمالك
  if (typeof console !== 'undefined') console.warn('Titi AI providers failed:', failures);
  const local = await callFallback();
  if (!isPublic) {
    const why = failures.map((f) => `${f.name}: ${f.message}`).join(' | ');
    return {
      ...local,
      steps: [`⚠️ تعذر الاتصال بمزوّدي الذكاء (${why}) — تم التحويل للوضع المحلي`, ...(local.steps || [])]
    };
  }
  return local;
}
