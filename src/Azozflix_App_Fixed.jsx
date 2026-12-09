import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play, Pause, Volume2, VolumeX, Maximize, Search, Film, Tv,
  MessageSquare, Send, Shield, User, Lock, LogOut,
  Trash2, ArrowUp, ArrowDown, Sparkles, Subtitles,
  Upload, RefreshCw, AlertTriangle, Star,
  Eye, EyeOff, Mic, Square, CornerUpLeft, Share2, Palette,
  Download, CheckCircle2, Users, Link2, Radio, Crown, Cpu,
  Layers, Key, Wifi, WifiOff, SkipBack, SkipForward,
  MessageCircle, ChevronDown
} from 'lucide-react';

// ============================================================================
// 1. TITI AI MULTI-PROVIDER ENGINE (دمج titiAi)
// ============================================================================
export const AI_CONFIG_STORAGE_KEY = 'azozflix_ai_config_v7';
export const AI_STATUS_STORAGE_KEY = 'azozflix_ai_test_results_v1';
export const AI_CONFIG_EVENT = 'azozflix-ai-config-changed';

const REQUEST_TIMEOUT_MS = 20000;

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

function emptyProvider() {
  return { apiKey: '', model: '', baseUrl: '', viaProxy: false };
}

export function defaultAiConfig() {
  const providers = {};
  PROVIDERS.forEach((p) => {
    providers[p.id] = emptyProvider();
  });
  return { version: 2, active: 'gemini', autoFallback: true, proxyUrl: '', providers };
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

export function loadAiTestResults() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = JSON.parse(localStorage.getItem(AI_STATUS_STORAGE_KEY) || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    }
  } catch {
    // ignore
  }
  return {};
}

export function saveAiTestResult(providerId, result) {
  try {
    if (typeof localStorage !== 'undefined') {
      const prev = loadAiTestResults();
      localStorage.setItem(
        AI_STATUS_STORAGE_KEY,
        JSON.stringify({
          ...prev,
          [providerId]: { ...result, testedAt: new Date().toISOString() }
        })
      );
    }
  } catch {
    // ignore
  }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event(AI_CONFIG_EVENT));
    }
  } catch {
    // ignore
  }
}

export function resolveConfig(cfg, { legacyGeminiKey = '' } = {}) {
  const copy = {
    ...defaultAiConfig(),
    ...cfg,
    version: 2,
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

export function getChain(cfg) {
  const infos = PROVIDERS.map((p) => providerInfo(cfg, p.id));
  const active = infos.find((i) => i.id === cfg.active);
  const others = infos.filter((i) => i.id !== cfg.active && isUsable(i));
  const chain = [];
  if (isUsable(active)) chain.push(active);
  if (cfg.autoFallback !== false) chain.push(...others);
  return chain;
}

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
      if (!retryable || i === attempts.length - 1) throw e;
    }
  }
  throw lastError;
}

export async function testProvider(cfg, id) {
  const info = providerInfo(cfg, id);
  if (!isUsable(info)) {
    const res = { ok: false, error: 'أدخل المفتاح (واسم الموديل / الرابط للمزوّد المخصص) أولاً' };
    saveAiTestResult(id, res);
    return res;
  }
  const started = Date.now();
  try {
    const text = await callProvider(
      info,
      { system: '', user: 'قل تم الاتصال بنجاح بكلمة واحدة', json: false, temperature: undefined },
      cfg.proxyUrl
    );
    const res = { ok: true, text: shorten(text, 80), ms: Date.now() - started, model: info.model };
    saveAiTestResult(id, res);
    return res;
  } catch (e) {
    const res = { ok: false, error: e && e.message ? e.message : 'فشل الاتصال', model: info.model };
    saveAiTestResult(id, res);
    return res;
  }
}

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

export async function runTitiEngine(args) {
  const { mode, userMessage, sender, contextSnapshot, fallback, geminiApiKey } = args;
  const ctx = contextSnapshot || {};
  const callFallback = () =>
    fallback({ mode, userMessage, sender, contextSnapshot: ctx, geminiApiKey: '' });

  const isOwner =
    sender && sender.role === 'owner' && String(sender.username || '').toLowerCase() === 'azoz';
  const isPublic = mode === 'public';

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
      saveAiTestResult(info.id, {
        ok: true,
        text: 'رد فعلي ناجح',
        ms: 0,
        model: info.model
      });

      if (isPublic) {
        return { steps: [], reply: text.slice(0, 1200), action: 'NONE', payload: {}, provider: info.id, providerName: info.name };
      }

      const result = sanitizePrivateResult(extractJson(text), text);
      if (failures.length > 0) {
        result.steps = [`↪️ تعذّر ${failures.map((f) => f.name).join(' و ')} — أجاب ${info.name} بدلاً منه`, ...result.steps];
      }
      return { ...result, provider: info.id, providerName: info.name };
    } catch (e) {
      const errMsg = e && e.message ? e.message : 'خطأ غير معروف';
      saveAiTestResult(info.id, { ok: false, error: errMsg, model: info.model });
      failures.push({ name: info.name, message: errMsg });
    }
  }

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

// ============================================================================
// 2. AI PROVIDER PANEL & STATUS HOOK (دمج AiProviderPanel)
// ============================================================================
export function useAiStatus({ legacyGeminiKey = '' } = {}) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener(AI_CONFIG_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(AI_CONFIG_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  const cfg = resolveConfig(loadAiConfig(), { legacyGeminiKey });
  const testResults = loadAiTestResults();
  const activeInfo = providerInfo(cfg, cfg.active);
  const activeTest = activeInfo ? testResults[activeInfo.id] : null;
  const chain = getChain(cfg);
  const testedOkProvider = chain.find((item) => testResults[item.id] && testResults[item.id].ok === true && testResults[item.id].model === item.model);

  let state = 'unconfigured';
  let label = 'لم يُختبر / غير مضبوط';
  let providerName = activeInfo ? activeInfo.name : '';

  if (activeTest && activeTest.ok === true && activeInfo && activeTest.model === activeInfo.model) {
    state = 'connected';
    label = `متصل — ${activeInfo.name}`;
    providerName = activeInfo.name;
  } else if (testedOkProvider) {
    state = 'connected';
    label = `متصل (احتياطي) — ${testedOkProvider.name}`;
    providerName = testedOkProvider.name;
  } else if (activeTest && activeTest.ok === false && activeInfo && (!activeTest.model || activeTest.model === activeInfo.model)) {
    state = 'failed';
    label = `فشل الاتصال — ${activeInfo.name}`;
    providerName = activeInfo.name;
  } else if (isUsable(activeInfo)) {
    state = 'configured_untested';
    label = `مضبوط (لم يُختبر) — ${activeInfo.name}`;
    providerName = activeInfo.name;
  }

  return {
    state,
    label,
    connected: state === 'connected',
    providerName,
    providerCount: chain.length,
    lastResult: activeTest || null
  };
}

export function AiProviderPanel({ accentColor = '#e50914', showToast, legacyGeminiKey = '' }) {
  const [config, setConfig] = useState(() => loadAiConfig());
  const [selected, setSelected] = useState(() => loadAiConfig().active);
  const [showKey, setShowKey] = useState(false);
  const [quickKey, setQuickKey] = useState('');
  const [quickMsg, setQuickMsg] = useState('');
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState(() => loadAiTestResults());
  const [modelLists, setModelLists] = useState({});
  const [loadingModels, setLoadingModels] = useState(false);

  const toast = (msg) => {
    if (typeof showToast === 'function') showToast(msg);
  };

  const commit = (next) => {
    setConfig(next);
    saveAiConfig(next);
  };

  const patchProvider = (id, patch) => {
    commit({
      ...config,
      providers: { ...config.providers, [id]: { ...config.providers[id], ...patch } }
    });
  };

  const resolved = resolveConfig(config, { legacyGeminiKey });
  const aiStatus = useAiStatus({ legacyGeminiKey });
  const def = PROVIDER_MAP[selected];
  const saved = config.providers[selected] || { apiKey: '', model: '', baseUrl: '', viaProxy: false };
  const result = results[selected];
  const hasProxy = Boolean((config.proxyUrl || '').trim());

  const hasKey = (id) => {
    const p = providerInfo(resolved, id);
    return Boolean(p && (p.apiKey || (p.custom && p.baseUrl)));
  };

  const handleQuickSave = () => {
    const key = quickKey.trim();
    if (!key) return;
    const id = detectProviderFromKey(key);
    if (!id) {
      setQuickMsg('تعذر التعرف على المزوّد من شكل المفتاح — اختر المزوّد من القائمة بالأسفل ثم الصق المفتاح في خانته.');
      return;
    }
    commit({
      ...config,
      active: id,
      providers: { ...config.providers, [id]: { ...config.providers[id], apiKey: key } }
    });
    setSelected(id);
    setQuickKey('');
    setQuickMsg(`✅ تم حفظ مفتاح ${PROVIDER_MAP[id].name} — الحالة حالياً "مضبوط (لم يُختبر)". اضغط "اختبار الاتصال" للتحقق الفعلي.`);
    toast(`تم حفظ مفتاح ${PROVIDER_MAP[id].name}`);
  };

  const handleTest = async () => {
    setTesting(true);
    setResults((prev) => ({ ...prev, [selected]: { pending: true } }));
    const r = await testProvider(resolved, selected);
    const updated = loadAiTestResults();
    setResults(updated);
    setTesting(false);
    toast(r.ok ? `✅ ${def.name} متصل` : `⚠️ ${def.name}: فشل الاتصال`);
  };

  const handleFetchModels = async () => {
    setLoadingModels(true);
    const r = await listModels(resolved, selected);
    setLoadingModels(false);
    if (r.ok) {
      setModelLists((prev) => ({ ...prev, [selected]: r.models }));
      toast(`تم جلب ${r.models.length} موديل`);
    } else {
      setResults((prev) => ({ ...prev, [selected]: { ok: false, error: r.error } }));
    }
  };

  const modelOptions = modelLists[selected] || def.models || [];

  return (
    <div className="bg-gradient-to-l from-purple-950/40 via-black/40 to-black/40 border border-purple-500/30 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Key className="w-5 h-5 text-purple-400" />
          ربط تيتي بالذكاء الاصطناعي (أكثر من مزوّد)
        </h3>
        <span
          className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
            aiStatus.state === 'connected'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : aiStatus.state === 'failed'
              ? 'bg-red-500/20 text-red-300 border border-red-500/30'
              : aiStatus.state === 'configured_untested'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
          }`}
        >
          {aiStatus.state === 'connected' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          {aiStatus.label}
        </span>
      </div>

      <p className="text-xs text-gray-300 mb-3 leading-relaxed">
        الصق أي مفتاح API هنا (OpenAI، NVIDIA، Claude، Gemini، Groq، OpenRouter، DeepSeek ...) وسيتعرف تيتي على المزوّد
        تلقائياً، ثم استخدم «اختبار الاتصال» للتحقق الفعلي من نجاح الطلب.
      </p>

      <div className="flex flex-col sm:flex-row gap-2 mb-2">
        <input
          type="password"
          value={quickKey}
          onChange={(e) => setQuickKey(e.target.value)}
          onPaste={() => setQuickMsg('')}
          placeholder="الصق مفتاح API هنا: sk-... / nvapi-... / AIza... / sk-ant-..."
          className="flex-1 bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-mono text-white focus:outline-none focus:border-purple-400"
        />
        <button
          type="button"
          onClick={handleQuickSave}
          className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white flex items-center justify-center gap-2 transition"
          style={{ backgroundColor: accentColor }}
        >
          <Key className="w-4 h-4" />
          حفظ المفتاح
        </button>
      </div>
      {quickMsg && (
        <p className="text-xs font-bold text-emerald-300 bg-black/40 border border-white/10 rounded-xl p-3 mb-3">
          {quickMsg}
        </p>
      )}

      <div className="flex flex-wrap gap-2 my-4">
        {PROVIDERS.map((p) => {
          const isSel = selected === p.id;
          const isActive = config.active === p.id;
          const pRes = results[p.id];
          const dotClass =
            pRes && pRes.ok === true
              ? 'bg-emerald-400'
              : pRes && pRes.ok === false
              ? 'bg-red-400'
              : hasKey(p.id)
              ? 'bg-sky-400'
              : 'bg-gray-600';
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                isSel ? 'text-white border-transparent shadow-lg' : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
              }`}
              style={isSel ? { backgroundColor: accentColor } : {}}
            >
              <span className={`w-2 h-2 rounded-full ${dotClass}`} />
              {p.name}
              {isActive && <Star className="w-3 h-3 fill-current text-amber-300" />}
            </button>
          );
        })}
      </div>

      <div className="bg-black/40 border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-white">{def.name}</h4>
          {def.keyUrl && (
            <a
              href={def.keyUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-sky-400 hover:text-sky-300 underline"
            >
              احصل على مفتاح من هنا
            </a>
          )}
        </div>

        {def.needsProxy && (
          <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-2.5 leading-relaxed">
            ملاحظة: سيرفرات NVIDIA غالباً تمنع الطلبات المباشرة من المتصفح (CORS). إذا ظهرت رسالة "تعذر الاتصال" فعّل
            خيار "عبر البروكسي" بالأسفل بعد نشر دالة Supabase المرفقة.
          </p>
        )}

        <div>
          <label className="text-xs text-gray-400 block mb-1">مفتاح API</label>
          <div className="flex gap-2">
            <input
              type={showKey ? 'text' : 'password'}
              value={saved.apiKey}
              onChange={(e) => patchProvider(selected, { apiKey: e.target.value })}
              placeholder={
                selected === 'gemini' && !saved.apiKey && legacyGeminiKey
                  ? 'يعمل حالياً بمفتاح Gemini المدمج — الصق مفتاحاً جديداً لاستبداله'
                  : def.keyHint
              }
              className="flex-1 bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-white focus:outline-none focus:border-purple-400"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 shrink-0"
              title={showKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'}
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => patchProvider(selected, { apiKey: '' })}
              className="p-2.5 rounded-xl bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white shrink-0"
              title="مسح المفتاح"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1">
            الموديل {def.defaultModel ? `(الافتراضي: ${def.defaultModel})` : ''}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              list={`ai-models-${selected}`}
              value={saved.model}
              onChange={(e) => patchProvider(selected, { model: e.target.value })}
              placeholder={def.defaultModel || 'اسم الموديل'}
              className="flex-1 bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-white focus:outline-none focus:border-purple-400"
            />
            <datalist id={`ai-models-${selected}`}>
              {modelOptions.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={handleFetchModels}
              disabled={loadingModels}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1.5 shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingModels ? 'animate-spin' : ''}`} />
              جلب الموديلات
            </button>
          </div>
        </div>

        <details className="text-xs text-gray-300" open={Boolean(def.custom)}>
          <summary className="cursor-pointer text-gray-400 hover:text-white">إعدادات متقدمة</summary>
          <div className="mt-2 space-y-3">
            <div>
              <label className="text-xs text-gray-400 block mb-1">
                رابط الـ API {def.custom ? '(مطلوب، مثل http://localhost:11434/v1)' : '(اتركه فارغاً للافتراضي)'}
              </label>
              <input
                type="text"
                value={saved.baseUrl}
                onChange={(e) => patchProvider(selected, { baseUrl: e.target.value })}
                placeholder={def.baseUrl || 'https://.../v1'}
                className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <label className={`flex items-center gap-2 ${hasProxy ? '' : 'opacity-50'}`}>
              <input
                type="checkbox"
                checked={Boolean(saved.viaProxy)}
                disabled={!hasProxy}
                onChange={(e) => patchProvider(selected, { viaProxy: e.target.checked })}
              />
              <span>عبر البروكسي (يحل مشكلة CORS — يتطلب رابط البروكسي بالأسفل)</span>
            </label>
          </div>
        </details>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="px-4 py-2 rounded-xl font-bold text-xs sm:text-sm text-white flex items-center gap-2 transition disabled:opacity-50"
            style={{ backgroundColor: accentColor }}
          >
            <Wifi className="w-4 h-4" />
            {testing ? 'جاري الفحص...' : 'اختبار الاتصال'}
          </button>

          <button
            type="button"
            onClick={() => {
              commit({ ...config, active: selected });
              toast(`${def.name} هو المزوّد الرئيسي الآن`);
            }}
            disabled={config.active === selected}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-xs sm:text-sm text-white flex items-center gap-2 transition disabled:opacity-50"
          >
            <Star className="w-4 h-4 text-amber-300" />
            {config.active === selected ? 'المزوّد الرئيسي حالياً' : 'اجعله المزوّد الرئيسي'}
          </button>
        </div>

        {result && result.pending && (
          <p className="text-xs text-gray-300 bg-black/40 border border-white/10 rounded-xl p-3">
            جاري اختبار اتصال تيتي بـ {def.name}...
          </p>
        )}
        {result && !result.pending && result.ok && (
          <p className="text-xs font-bold text-emerald-300 bg-black/40 border border-emerald-500/20 rounded-xl p-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            متصل ({result.model} — {result.ms}ms{result.testedAt ? ` — ${new Date(result.testedAt).toLocaleString('ar-SA')}` : ''}): {result.text}
          </p>
        )}
        {result && !result.pending && !result.ok && (
          <p className="text-xs font-bold text-red-300 bg-black/40 border border-red-500/25 rounded-xl p-3">
            ⚠️ فشل الاتصال{result.testedAt ? ` (${result.testedAt})` : ''}: {result.error}
          </p>
        )}
      </div>

      <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
        <label className="flex items-center gap-2 text-xs text-gray-200">
          <input
            type="checkbox"
            checked={config.autoFallback !== false}
            onChange={(e) => commit({ ...config, autoFallback: e.target.checked })}
          />
          <Layers className="w-4 h-4 text-purple-300" />
          <span>تبديل تلقائي: إذا فشل المزوّد الرئيسي يجرب تيتي المزوّدين الآخرين الذين لديهم مفتاح</span>
        </label>

        <div>
          <label className="text-xs text-gray-400 block mb-1">
            رابط البروكسي (اختياري — دالة Supabase Edge Function باسم ai-proxy)
          </label>
          <input
            type="text"
            value={config.proxyUrl || ''}
            onChange={(e) => commit({ ...config, proxyUrl: e.target.value })}
            placeholder="https://xxxx.supabase.co/functions/v1/ai-proxy"
            className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-purple-400"
          />
        </div>

        <p className="text-[11px] text-gray-400 leading-relaxed">
          ⚠️ المفاتيح تُحفظ في متصفحك فقط (localStorage) ولا تُرسل إلا للمزوّد نفسه. لا تضع مفتاحاً ذا رصيد مفتوح داخل كود
          الموقع العام؛ يراه كل من يفتح الموقع.
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// 3. CONSTANTS, EMBEDDED KEY, STORAGE KEYS & STRICT MEDIA NORMALIZER
// ============================================================================
const DEFAULT_TMDB_KEY = 'ed0a9e8e27ac279d7986435d51e6a5a6';
const EMBEDDED_GEMINI_API_KEY = ''; // لا تضع مفاتيح مزوّدات الذكاء داخل كود الواجهة العام
const DEMO_PLAYER_STREAM_URL = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

const STORAGE_KEYS = {
  SESSION: 'azozflix_session_v6',
  USERS: 'azozflix_users_v6',
  CATALOG: 'azozflix_catalog_v6',
  CATEGORIES: 'azozflix_categories_v6',
  ADDONS: 'azozflix_addons_v6',
  THEME: 'azozflix_theme_v6',
  PUBLIC_CHAT: 'azozflix_public_chat_v6',
  TITI_PRIVATE_CHAT: 'azozflix_titi_private_v6',
  GEMINI_KEY: 'azozflix_gemini_key_v6',
  WATCH_PARTY: 'azozflix_watch_party_v6'
};

const REALTIME_CHANNEL_NAME = 'azozflix_realtime';

const DEFAULT_ADDONS = [
  {
    id: 'addon-notorrent',
    name: 'NoTorrent Worker',
    url: 'https://addon.notorrent2.workers.dev/manifest.json',
    enabled: true
  },
  {
    id: 'addon-flixnest',
    name: 'FlixNest Streams',
    url: 'https://flixnest.app/flix-streams/manifest.json',
    enabled: true
  },
  {
    id: 'addon-netflix-cat',
    name: 'Netflix Catalog Beamup',
    url: 'https://7a82163c306e-stremio-netflix-catalog-addon.baby-beamup.club/manifest.json',
    enabled: true
  },
  {
    id: 'addon-aiostreams',
    name: 'AIOStreams ElfHosted',
    url: 'https://aiostreams.elfhosted.com/stremio/manifest.json',
    enabled: true
  },
  {
    id: 'addon-specter',
    name: 'Specter DuckDNS',
    url: 'https://getspecter.duckdns.org/manifest.json',
    enabled: true
  },
  {
    id: 'addon-tmdb-beamup',
    name: 'TMDB Addon Beamup',
    url: 'https://94c8cb9f702d-tmdb-addon.baby-beamup.club/manifest.json',
    enabled: true
  }
];

const DEFAULT_SUBCATEGORIES = {
  movie: [
    'الكل',
    'أفلام أجنبية',
    'أفلام هندية',
    'أفلام تركية',
    'أفلام 2025',
    'أفلام 2026',
    'أكشن',
    'خيال علمي'
  ],
  series: [
    'الكل',
    'مسلسلات أجنبية',
    'مسلسلات تركية',
    'مسلسلات عربية',
    'مسلسلات 2025',
    'مسلسلات 2026'
  ]
};

const DEFAULT_THEME = {
  accentColor: '#e50914',
  bgColor: '#07090f',
  surfaceColor: '#101522',
  cardRadius: '16px',
  fontFamily: 'Tajawal, Cairo, sans-serif',
  announcement: '🎬 مرحباً بكم في منصة Azozflix — مشاهدة سينمائية فائقة الجودة ووضع المشاهدة سوياً مع الأصدقاء!',
  customCss: '',
  customHtml: '',
  heroId: ''
};

const FALLBACK_POSTER = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#111827"/>
        <stop offset="100%" stop-color="#030712"/>
      </linearGradient>
    </defs>
    <rect width="500" height="750" fill="url(#g)"/>
    <circle cx="250" cy="330" r="64" fill="#e50914" fill-opacity="0.2" stroke="#e50914" stroke-width="4"/>
    <polygon points="236,302 280,330 236,358" fill="#e50914"/>
    <text x="250" y="445" font-family="sans-serif" font-size="30" font-weight="bold" fill="#ffffff" text-anchor="middle">AZOZFLIX</text>
    <text x="250" y="485" font-family="sans-serif" font-size="16" fill="#9ca3af" text-anchor="middle">CINEMA STREAMING</text>
  </svg>`
)}`;

const FALLBACK_BACKDROP = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="50%" stop-color="#07090f"/>
        <stop offset="100%" stop-color="#1e1b4b"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#bg)"/>
    <text x="640" y="370" font-family="sans-serif" font-size="52" font-weight="bold" fill="#ffffff" fill-opacity="0.14" text-anchor="middle">AZOZFLIX CINEMA</text>
  </svg>`
)}`;

function normalizeMediaItem(raw) {
  const item = raw && typeof raw === 'object' ? raw : {};
  const isSeries =
    item.type === 'series' ||
    item.media_type === 'tv' ||
    Boolean(item.first_air_date) ||
    Array.isArray(item.seasons);

  const type = isSeries ? 'series' : 'movie';
  const title =
    String(item.title || item.name || item.original_title || item.original_name || 'عمل سينمائي').trim();
  const originalTitle = String(
    item.originalTitle || item.original_title || item.original_name || title
  ).trim();

  const resolveImg = (path, fallback) => {
    if (!path || typeof path !== 'string') return fallback;
    if (path.startsWith('http') || path.startsWith('data:')) return path;
    if (path.startsWith('/')) return `https://image.tmdb.org/t/p/w500${path}`;
    return fallback;
  };

  const resolveBackdrop = (path, fallback) => {
    if (!path || typeof path !== 'string') return fallback;
    if (path.startsWith('http') || path.startsWith('data:')) return path;
    if (path.startsWith('/')) return `https://image.tmdb.org/t/p/original${path}`;
    return fallback;
  };

  const releaseRaw = String(item.year || item.release_date || item.first_air_date || '2025');
  const year = releaseRaw.slice(0, 4) || '2025';
  const ratingNum = Number(item.rating ?? item.vote_average ?? 8.4);
  const rating = Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum.toFixed(1) : '8.4';

  let seasons = [];
  if (type === 'series') {
    if (Array.isArray(item.seasons) && item.seasons.length > 0) {
      seasons = item.seasons.map((s, idx) => {
        const sNum = Number(s.seasonNumber || s.season_number || idx + 1) || idx + 1;
        const epCount =
          Number(s.episodeCount || s.episode_count || (Array.isArray(s.episodes) ? s.episodes.length : 10)) ||
          10;
        const episodes =
          Array.isArray(s.episodes) && s.episodes.length > 0
            ? s.episodes.map((ep, eIdx) => ({
                episodeNumber: Number(ep.episodeNumber || ep.episode_number || eIdx + 1) || eIdx + 1,
                title: String(ep.title || ep.name || `الحلقة ${eIdx + 1}`)
              }))
            : Array.from({ length: Math.min(epCount, 24) }, (_, eIdx) => ({
                episodeNumber: eIdx + 1,
                title: `الحلقة ${eIdx + 1}`
              }));
        return {
          seasonNumber: sNum,
          name: String(s.name || `الموسم ${sNum}`),
          episodes
        };
      });
    } else {
      const numSeasons = Math.min(Math.max(Number(item.number_of_seasons) || 2, 1), 10);
      seasons = Array.from({ length: numSeasons }, (_, sIdx) => ({
        seasonNumber: sIdx + 1,
        name: `الموسم ${sIdx + 1}`,
        episodes: Array.from({ length: 10 }, (_, eIdx) => ({
          episodeNumber: eIdx + 1,
          title: `الحلقة ${eIdx + 1}`
        }))
      }));
    }
  }

  const rawImdb = String(item.imdbId || item.imdb_id || '').trim();
  const validImdb = /^tt\d+$/i.test(rawImdb) ? rawImdb : '';

  return {
    id: String(item.id || `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    tmdbId: item.tmdbId || item.id || '',
    imdbId: validImdb,
    title,
    originalTitle,
    type,
    poster: resolveImg(item.poster || item.poster_path, FALLBACK_POSTER),
    backdrop: resolveBackdrop(item.backdrop || item.backdrop_path, FALLBACK_BACKDROP),
    overview:
      String(item.overview || '').trim() ||
      'عمل سينمائي متاح للمشاهدة المباشرة بجودة عالية وترجمة عربية متكاملة على منصة Azozflix.',
    year,
    rating,
    subCategory: String(
      item.subCategory || (type === 'movie' ? 'أفلام أجنبية' : 'مسلسلات أجنبية')
    ),
    seasons,
    customStreams: Array.isArray(item.customStreams) ? item.customStreams : []
  };
}

const INITIAL_CATALOG = [
  {
    id: 'tmdb-27205',
    title: 'Inception - استهلال',
    originalTitle: 'Inception',
    type: 'movie',
    poster: 'https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
    backdrop: 'https://image.tmdb.org/t/p/original/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
    overview:
      'لص محترف يسرق الأسرار من أعماق العقل الباطن أثناء الحلم، يُكلف بمهمة مستحيلة وهي زرع فكرة داخل عقل مستهدف.',
    year: '2010',
    rating: '8.8',
    imdbId: 'tt1375666',
    subCategory: 'خيال علمي',
    customStreams: []
  },
  {
    id: 'tmdb-157336',
    title: 'Interstellar - بين النجوم',
    originalTitle: 'Interstellar',
    type: 'movie',
    poster: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdrop: 'https://image.tmdb.org/t/p/original/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    overview:
      'فريق من المستكشفين يسافر عبر ثقب دودي في الفضاء في محاولة لضمان بقاء البشرية وإيجاد كوكب بديل للأرض.',
    year: '2014',
    rating: '8.7',
    imdbId: 'tt0816692',
    subCategory: 'خيال علمي',
    customStreams: []
  },
  {
    id: 'tmdb-155',
    title: 'The Dark Knight - فارس الظلام',
    originalTitle: 'The Dark Knight',
    type: 'movie',
    poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    backdrop: 'https://image.tmdb.org/t/p/original/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg',
    overview:
      'يواجه باتمان التحدي الأكبر في حياته عندما يظهر الجوكر ويثير الفوضى والدمار في مدينة جوثام.',
    year: '2008',
    rating: '9.0',
    imdbId: 'tt0468569',
    subCategory: 'أكشن',
    customStreams: []
  },
  {
    id: 'tmdb-693134',
    title: 'Dune: Part Two - كثيب: الجزء الثاني',
    originalTitle: 'Dune: Part Two',
    type: 'movie',
    poster: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    backdrop: 'https://image.tmdb.org/t/p/original/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
    overview:
      'يتحد بول أتريديس مع تشاني والفريمن في رحلة انتقام ضد المتآمرين الذين دمروا عائلته.',
    year: '2024',
    rating: '8.3',
    imdbId: 'tt15239678',
    subCategory: 'أفلام أجنبية',
    customStreams: []
  },
  {
    id: 'tmdb-62688',
    title: 'Limitless - بلا حدود',
    originalTitle: 'Limitless',
    type: 'series',
    poster: 'https://image.tmdb.org/t/p/w500/v5k2B4V8j7p4yE2s0B9y6f0w3lM.jpg',
    backdrop: 'https://image.tmdb.org/t/p/original/4t3a3w5b5P8n1q2R9c4v6x8z0L1.jpg',
    overview:
      'يكتشف برايان فينش عقاراً غامضاً يُدعى NZT-48 يمنحه القدرة على استخدام 100% من قدرات عقله، فيُجبر على التعاون مع مكتب التحقيقات الفيدرالي.',
    year: '2015',
    rating: '8.4',
    imdbId: 'tt4422836',
    subCategory: 'مسلسلات أجنبية',
    seasons: [
      {
        seasonNumber: 1,
        name: 'الموسم الأول',
        episodes: Array.from({ length: 22 }, (_, i) => ({
          episodeNumber: i + 1,
          title: `الحلقة ${i + 1}`
        }))
      }
    ],
    customStreams: []
  },
  {
    id: 'tmdb-1396',
    title: 'Breaking Bad - اختلال ضال',
    originalTitle: 'Breaking Bad',
    type: 'series',
    poster: 'https://image.tmdb.org/t/p/w500/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg',
    backdrop: 'https://image.tmdb.org/t/p/original/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
    overview:
      'مدرس كيمياء في المرحلة الثانوية يُشخص بسرطان الرئة فيتحول إلى تصنيع وبيع الميثامفيتامين لتأمين مستقبل عائلته.',
    year: '2008',
    rating: '9.5',
    imdbId: 'tt0903747',
    subCategory: 'مسلسلات أجنبية',
    number_of_seasons: 5,
    customStreams: []
  },
  {
    id: 'tmdb-1399',
    title: 'Game of Thrones - صراع العروش',
    originalTitle: 'Game of Thrones',
    type: 'series',
    poster: 'https://image.tmdb.org/t/p/w500/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg',
    backdrop: 'https://image.tmdb.org/t/p/original/zZqpAXxVSBtxV9qPBcscfXBcL2w.jpg',
    overview:
      'تتصارع تسع عائلات نبيلة للسيطرة على أراضي ويستروس الأسطورية بينما يعود عدو قديم بعد آلاف السنين.',
    year: '2011',
    rating: '9.2',
    imdbId: 'tt0944947',
    subCategory: 'مسلسلات أجنبية',
    number_of_seasons: 8,
    customStreams: []
  },
  {
    id: 'tmdb-66732',
    title: 'Stranger Things - أشياء غريبة',
    originalTitle: 'Stranger Things',
    type: 'series',
    poster: 'https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
    backdrop: 'https://image.tmdb.org/t/p/original/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
    overview:
      'عندما يختفي صبي صغير في بلدة صغيرة، يكشف السكان عن لغز يتعلق بتجارب سرية وقوى خارقة للطبيعة.',
    year: '2016',
    rating: '8.6',
    imdbId: 'tt4574334',
    subCategory: 'مسلسلات أجنبية',
    number_of_seasons: 4,
    customStreams: []
  }
].map(normalizeMediaItem);

// ============================================================================
// 4. STRICT ERROR BOUNDARIES
// ============================================================================
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'حدث خطأ غير متوقع في الواجهة'
    };
  }

  componentDidCatch(error, info) {
    console.error('Azozflix AppErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#07090f] text-white flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white/5 backdrop-blur-xl border border-red-500/30 rounded-3xl p-8 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
            <h2 className="text-xl font-bold mb-2">تمت حماية المنصة من الشاشة البيضاء</h2>
            <p className="text-sm text-gray-400 mb-6 leading-relaxed">
              واجه أحد المكونات خللاً تقنياً وتم عزله فوراً.
              <span className="block text-xs text-red-300/80 mt-2 font-mono">
                {this.state.errorMessage}
              </span>
            </p>
            <button
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="w-full py-3 px-5 rounded-xl bg-red-600 hover:bg-red-700 font-bold text-white transition flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              استعادة الواجهة فوراً
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

class PlayerErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'تعذر تحميل المشغل لهذا العمل'
    };
  }

  componentDidCatch(error, info) {
    console.error('PlayerErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-[#111625] border border-red-500/30 rounded-3xl p-6 text-center text-white shadow-2xl">
            <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold mb-2">حدث خلل في عرض هذا العمل</h3>
            <p className="text-sm text-gray-400 mb-5">
              تم احتواء الخطأ لمنع توقف التطبيق. يمكنك إعادة المحاولة أو العودة للمكتبة.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => this.setState({ hasError: false, errorMessage: '' })}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 font-bold text-sm transition"
              >
                إعادة المحاولة
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  if (this.props.onClose) this.props.onClose();
                }}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-sm transition"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// 5. DEVICE DETECTION & SUBTITLE CONVERSION UTILITIES
// ============================================================================
function detectDeviceInfo() {
  if (typeof navigator === 'undefined') {
    return { type: 'web', label: 'متصفح الويب', color: '#ffffff', isMobile: false };
  }
  const ua = navigator.userAgent || '';
  if (/web0s|webos|lg netcast/i.test(ua)) {
    return { type: 'lgtv', label: 'شاشة LG ذكية', color: '#ef4444', isMobile: false };
  }
  if (/iphone|ipad|ipod/i.test(ua)) {
    return { type: 'iphone', label: 'iPhone / iOS', color: '#38bdf8', isMobile: true };
  }
  if (/android/i.test(ua)) {
    return { type: 'android', label: 'Android', color: '#22c55e', isMobile: true };
  }
  return { type: 'web', label: 'متصفح الويب', color: '#ffffff', isMobile: false };
}

function parseTimestampToSeconds(ts) {
  const clean = ts.replace(',', '.');
  const [h, m, s] = clean.split(':');
  return Number(h) * 3600 + Number(m) * 60 + parseFloat(s);
}

function secondsToVttTimestamp(totalSec) {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = (totalSec % 60).toFixed(3);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(6, '0')}`;
}

function formatAssTime(assTime, offset) {
  const parts = assTime.split(':');
  if (parts.length !== 3) return '00:00:00.000';
  const sec = Number(parts[0]) * 3600 + Number(parts[1]) * 60 + parseFloat(parts[2]) + offset;
  return secondsToVttTimestamp(Math.max(0, sec));
}

function convertToWebVTT(rawText, offsetSeconds = 0) {
  if (!rawText || typeof rawText !== 'string') return 'WEBVTT\n\n';
  const text = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();

  if (text.includes('[Events]')) {
    const lines = text.split('\n');
    const cues = ['WEBVTT\n'];
    lines.forEach((line) => {
      if (line.startsWith('Dialogue:')) {
        const parts = line.split(',');
        if (parts.length >= 10) {
          const start = formatAssTime(parts[1].trim(), offsetSeconds);
          const end = formatAssTime(parts[2].trim(), offsetSeconds);
          const dialogue = parts.slice(9).join(',').replace(/\{[^}]*\}/g, '').replace(/\\N/g, '\n');
          cues.push(`${start} --> ${end}\n${dialogue}\n`);
        }
      }
    });
    return cues.join('\n');
  }

  const blocks = text.replace(/^WEBVTT\s*\n*/i, '').split(/\n\n+/);
  const out = ['WEBVTT\n'];

  blocks.forEach((block) => {
    const lines = block.split('\n').filter((l) => l.trim() !== '');
    if (lines.length === 0) return;
    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) return;

    const match = lines[timeLineIdx].match(
      /(\d{1,2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{3})/
    );
    if (!match) return;

    const startSec = Math.max(0, parseTimestampToSeconds(match[1]) + offsetSeconds);
    const endSec = Math.max(startSec + 0.5, parseTimestampToSeconds(match[2]) + offsetSeconds);
    const captionText = lines.slice(timeLineIdx + 1).join('\n');
    out.push(`${secondsToVttTimestamp(startSec)} --> ${secondsToVttTimestamp(endSec)}\n${captionText}\n`);
  });

  return out.join('\n');
}

function formatTimeMMSS(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

// ============================================================================
// 6. LOCAL SMART FALLBACK ENGINE (محرك تيتي المحلي الاحتياطي)
// ============================================================================
async function runLocalTitiFallback({
  mode,
  userMessage,
  sender,
  contextSnapshot
}) {
  const isOwner = sender?.role === 'owner' && sender?.username?.toLowerCase() === 'azoz';
  const cleanPrompt = userMessage.replace(/@?تيتي/gi, '').trim();

  if (mode === 'public') {
    const lower = cleanPrompt.toLowerCase();
    const titles = contextSnapshot.sampleTitles || [];
    const randomPick = titles[Math.floor(Math.random() * Math.max(titles.length, 1))] || 'Interstellar';

    if (/اصلح|صلح|عدل|غير|احذف|اضف|أضف|باند|حظر|ترقية|لون|ثيم/.test(lower)) {
      if (isOwner) {
        return {
          steps: [],
          reply: `هلا والله بالمعزب azoz 👑😂! هنا الشات العام للوناسة والطقطقة مع الشباب، ما أشتغل رسمي قدام الناس! مرّني غرفتي الخاصة في "غرفة الإدارة" وعطني الأمر هناك وراح أعدّل لك الموقع بنفس اللحظة!`,
          action: 'NONE',
          payload: {}
        };
      }
      return {
        steps: [],
        reply: `يا ${sender?.username || 'صاحبي'} 😂 أنا هنا في الشات العام جاي أونسكم وأسولف عن الأفلام، صلاحيات التعديل محصورة لـ azoz في غرفتي الخاصة! تبي أرشح لك فيلم يروق مزاجك؟`,
        action: 'NONE',
        payload: {}
      };
    }

    if (/وش اتابع|اقترح|رشح|فلم|فيلم|مسلسل|طفشان|ملل/.test(lower)) {
      return {
        steps: [],
        reply: `جهّز الفشار والمشروب البارد 🍿🥤! دامك محتار، أنصحك تفتح "${randomPick}" الحين، وبتعيش جو ثاني!`,
        action: 'NONE',
        payload: {}
      };
    }

    if (/هلا|سلام|مرحبا|كيفك|اخبارك|شلونك|صباح|مساء/.test(lower)) {
      return {
        steps: [],
        reply: isOwner
          ? `يا هلا ومسهلا بقائد الأسطول azoz 🔥✨! نورت الشات العام، كيف المزاج اليوم؟`
          : `هلا والله ومليون غلا يا ${sender?.username || 'بطل'} 😄🎬! منور Azozflix، عساك مستمتع بالمشاهدة اليوم؟`,
        action: 'NONE',
        payload: {}
      };
    }

    const wittyReplies = [
      `لبيه يا ${sender?.username || 'غالي'}! سمعت اسمي وجيتك 🚀، آمرني وش فيلم السهرة اللي في بالك؟`,
      `عيون تيتي يا ${sender?.username || 'صاحبي'} 😄! قاعد أتابع معكم وأجهز لكم توصيات سينمائية نار 🔥`,
      `حاضرين للطيبين يا ${sender?.username || 'بطل'}! إذا تبي فيلم يفجر الحماس جرب "${randomPick}" من المكتبة الحين 🎬`
    ];
    return {
      steps: [],
      reply: wittyReplies[Math.floor(Math.random() * wittyReplies.length)],
      action: 'NONE',
      payload: {}
    };
  }

  if (!isOwner) {
    return {
      steps: ['التحقق من هوية المرسل...'],
      reply: `عذراً يا ${sender?.username}، هذه الغرفة الخاصة وتنفيذ الأوامر الجذرية حصرية للمالك azoz فقط.`,
      action: 'NONE',
      payload: {}
    };
  }

  const lower = userMessage.trim().toLowerCase();

  if (/ذهبي|ذهب|gold|ملكي/.test(lower)) {
    return {
      steps: [
        'الدخول إلى نواة التصميم بصلاحيات SYSTEM ROOT...',
        'تطبيق لوحة الألوان الملكية الذهبية (#eab308) على الأزرار والشارات...',
        'حقن توهج ذهبي سينمائي على البطاقات والهيدر...'
      ],
      reply: 'تم تنفيذ فكرتك وتحويل Azozflix بالكامل إلى الطابع الملكي الذهبي الفخم يا azoz! ✨👑',
      action: 'CUSTOM_DESIGN_IDEA',
      payload: {
        accentColor: '#eab308',
        bgColor: '#090804',
        surfaceColor: '#17140b',
        customCss: `header { border-bottom-color: rgba(234, 179, 8, 0.35) !important; } .group:hover { box-shadow: 0 10px 30px rgba(234, 179, 8, 0.25) !important; }`
      }
    };
  }

  if (/ازرق|أزرق|سماوي|blue|بحري/.test(lower)) {
    return {
      steps: [
        'تفعيل صلاحيات التعديل الجذري على الثيم...',
        'تحويل الهوية البصرية إلى الأزرق السينمائي العميق (#0ea5e9)...',
        'حفظ وتحديث الواجهة الحية...'
      ],
      reply: 'تم تغيير تصميم المنصة بالكامل إلى الثيم الأزرق السينمائي يا azoz! 🌊🎬',
      action: 'CUSTOM_DESIGN_IDEA',
      payload: {
        accentColor: '#0ea5e9',
        bgColor: '#040914',
        surfaceColor: '#0c1629',
        customCss: `.group:hover { box-shadow: 0 10px 30px rgba(14, 165, 233, 0.25) !important; }`
      }
    };
  }

  if (/بنفسجي|purple|نيون|سايبر/.test(lower)) {
    return {
      steps: [
        'الوصول إلى محرك CSS الحي بصلاحيات كاملة...',
        'تطبيق ثيم النيون البنفسجي (#a855f7) مع إضاءة نيون حول البطاقات...',
        'تأكيد التحديث البصري للمنصة...'
      ],
      reply: 'تم تحويل المنصة إلى ثيم النيون البنفسجي الساحر يا azoz! 💜⚡',
      action: 'CUSTOM_DESIGN_IDEA',
      payload: {
        accentColor: '#a855f7',
        bgColor: '#080412',
        surfaceColor: '#140b26',
        customCss: `.group:hover { box-shadow: 0 0 28px rgba(168, 85, 247, 0.4) !important; border-color: rgba(168, 85, 247, 0.6) !important; }`
      }
    };
  }

  if (/اخضر|أخضر|زمردي|emerald|green/.test(lower)) {
    return {
      steps: [
        'تعديل متغيرات التصميم الجذرية...',
        'تطبيق الثيم الزمردي الأخضر (#10b981) على كامل المنصة...',
        'حفظ التغييرات...'
      ],
      reply: 'تم تحويل ألوان Azozflix إلى الأخضر الزمردي الفاخر يا azoz! 💚✨',
      action: 'CUSTOM_DESIGN_IDEA',
      payload: {
        accentColor: '#10b981',
        bgColor: '#040d0a',
        surfaceColor: '#0b1f18',
        customCss: ''
      }
    };
  }

  if (/دائري|حواف|انحناء|مربع|حاده|حادة/.test(lower)) {
    const isSharp = /مربع|حاده|حادة/.test(lower);
    const radius = isSharp ? '4px' : '28px';
    return {
      steps: [
        'تعديل هندسة البطاقات والحاويات في النظام...',
        `ضبط انحناء الحواف إلى ${radius}...`,
        'تطبيق التغيير على شبكة الأفلام والمسلسلات...'
      ],
      reply: `تم تغيير شكل حواف البطاقات إلى ${isSharp ? 'الحواف الحادة السينمائية' : 'الحواف الدائرية الناعمة'} يا azoz!`,
      action: 'CUSTOM_DESIGN_IDEA',
      payload: { cardRadius: radius }
    };
  }

  if (/شريط ترحيب|بانر|بنر|رسالة ترحيب|وسام/.test(lower)) {
    return {
      steps: [
        'إنشاء عنصر HTML تفاعلي مخصص في أعلى الواجهة...',
        'حقن التنسيق الزجاجي الفاخر وتفعيله فوراً...'
      ],
      reply: 'تمت إضافة بانر ترحيبي فاخر في أعلى الصفحة بصلاحيات ROOT يا azoz!',
      action: 'CUSTOM_DESIGN_IDEA',
      payload: {
        customHtml: `<div style="background: linear-gradient(90deg, rgba(229,9,20,0.25), rgba(168,85,247,0.25)); padding: 10px 16px; text-align: center; font-weight: 800; font-size: 13px; color: #fff; border-bottom: 1px solid rgba(255,255,255,0.12);">👑 منصة Azozflix الرسمية — تجربة مشاهدة سينمائية حصرية بإدارة azoz</div>`
      }
    };
  }

  if (/رجع|الافتراضي|اصلي|أصلي|الطبيعي|الغاء التعديلات/.test(lower)) {
    return {
      steps: [
        'استعادة الإعدادات الافتراضية للنواة...',
        'تنظيف أكواد CSS والبانرات المخصصة...',
        'تأكيد العودة للشكل الأصلي...'
      ],
      reply: 'تمت إعادة Azozflix إلى تصميمه الأصلي النظيف بنجاح يا azoz! 👌',
      action: 'RESET_DESIGN',
      payload: {}
    };
  }

  if (/اقبل الكل|وافق على الكل|تفعيل الاعضاء|قبول الاعضاء/.test(lower)) {
    return {
      steps: [
        'الوصول إلى قاعدة بيانات الأعضاء بصلاحيات ROOT...',
        'تفعيل جميع الحسابات المعلقة فوراً...',
        'حفظ الصلاحيات المحدثة...'
      ],
      reply: 'تم قبول وتفعيل جميع العضويات المعلقة في المنصة دفعة واحدة يا azoz! ✅',
      action: 'MANAGE_USER',
      payload: { userOp: 'approve_all' }
    };
  }

  const banMatch = userMessage.match(/(?:احظر|حظر|باند)\s+([^\s]+)/i);
  if (banMatch && banMatch[1]) {
    const target = banMatch[1].trim();
    return {
      steps: [
        `البحث عن العضو "${target}" في قاعدة البيانات...`,
        'تطبيق الحظر الفوري وإلغاء جلسة الدخول...'
      ],
      reply: `تم حظر العضو "${target}" من المنصة بنجاح يا azoz.`,
      action: 'MANAGE_USER',
      payload: { userOp: 'ban', targetUser: target }
    };
  }

  const promoteMatch = userMessage.match(/(?:رقي|رقّي|ترقية|خل)\s+([^\s]+)\s*(?:مشرف|ادمن|أدمن)?/i);
  if (promoteMatch && promoteMatch[1] && !/موقع|تصميم|لون/.test(promoteMatch[1])) {
    const target = promoteMatch[1].trim();
    return {
      steps: [
        `تحديد حساب العضو "${target}"...`,
        'منح صلاحيات الإشراف وتفعيل الحساب...'
      ],
      reply: `تمت ترقية "${target}" إلى رتبة مشرف بنجاح يا azoz! 🛡️`,
      action: 'MANAGE_USER',
      payload: { userOp: 'promote', targetUser: target }
    };
  }

  const addCatMatch = userMessage.match(/(?:اضف|أضف)\s+(?:قسم|تصنيف)\s+(.+)/i);
  if (addCatMatch && addCatMatch[1]) {
    const catName = addCatMatch[1].trim();
    const isSeries = /مسلسل/.test(catName);
    return {
      steps: [
        `تحديث هيكل الأقسام في ${isSeries ? 'المسلسلات' : 'الأفلام'}...`,
        `إضافة القسم الجديد "${catName}" إلى شريط الفلاتر...`
      ],
      reply: `تمت إضافة قسم "${catName}" بنجاح وأصبح ظاهراً للجميع في الواجهة يا azoz!`,
      action: 'ADD_CATEGORY',
      payload: { mediaType: isSeries ? 'series' : 'movie', categoryName: catName }
    };
  }

  const pinMatch = userMessage.match(/(?:ثبت|ثبّت|اعرض بالواجهة|خل بالواجهة)\s+(?:فيلم|فلم|مسلسل)?\s*(.+)/i);
  if (pinMatch && pinMatch[1]) {
    const target = pinMatch[1].trim();
    return {
      steps: [
        `البحث عن "${target}" في المكتبة...`,
        'تعيينه كعمل رئيسي في البانر العملاق أعلى الصفحة...'
      ],
      reply: `تم تثبيت "${target}" في واجهة العرض الرئيسية العملاقة يا azoz! 🌟`,
      action: 'PIN_HERO',
      payload: { targetTitle: target }
    };
  }

  const delMatch = userMessage.match(/(?:احذف|امسح|حذف|شيل)\s+(?:فيلم|فلم|مسلسل)?\s*(.+)/i);
  if (delMatch && delMatch[1]) {
    const target = delMatch[1].trim();
    return {
      steps: [
        'الدخول إلى قاعدة بيانات المحتوى بصلاحيات ROOT...',
        `حذف "${target}" من الفهرس العام...`,
        'تحديث واجهة العرض...'
      ],
      reply: `تم حذف "${target}" من مكتبة Azozflix نهائياً يا azoz! 🗑️`,
      action: 'DELETE_MEDIA',
      payload: { targetTitle: target }
    };
  }

  const importMatch = userMessage.match(/(?:اضف|أضف|جيب|استورد|نزل|حمل)\s+(?:فيلم|فلم|مسلسل)?\s*(.+)/i);
  if (importMatch && importMatch[1]) {
    const q = importMatch[1].trim();
    return {
      steps: [
        `الاتصال بقاعدة بيانات TMDB للبحث عن "${q}"...`,
        'سحب البوسترات عالية الدقة والقصة العربية والمعرفات...',
        'إدراج العمل في مكتبة Azozflix وتحديث الواجهة فوراً...'
      ],
      reply: `تم جلب "${q}" من TMDB وإضافته إلى مكتبة Azozflix بنجاح يا azoz! 🎬`,
      action: 'IMPORT_TMDB_QUERY',
      payload: { tmdbQuery: q }
    };
  }

  const announceMatch = userMessage.match(/(?:اعلان|إعلان|شريط الاخبار|غير الشريط)\s*[:\-]?\s*(.+)/i);
  if (announceMatch && announceMatch[1] && announceMatch[1].length > 2) {
    return {
      steps: [
        'تحديث شريط الإعلانات العلوي بصلاحيات النظام...',
        'نشر النص الجديد لجميع الزوار فوراً...'
      ],
      reply: `تم تحديث شريط الإعلانات العلوي إلى: "${announceMatch[1].trim()}" يا azoz! 📢`,
      action: 'SET_ANNOUNCEMENT',
      payload: { announcement: announceMatch[1].trim() }
    };
  }

  if (/اصلح المشغل|صلح المشغل|حدث المشغل|اعادة تشغيل المشغل/.test(lower)) {
    return {
      steps: [
        'فحص محرك البث HLS.js ومسارات الترجمة WebVTT...',
        'إعادة تهيئة جلسات المشغل وتنظيف الذاكرة المؤقتة...',
        'تأكيد جاهزية المشغل بنسبة 100%...'
      ],
      reply: 'تمت إعادة تهيئة محرك البث ومسارات الترجمة بنجاح يا azoz! ⚡',
      action: 'FIX_PLAYER',
      payload: {}
    };
  }

  if (/افحص الاضافات|حدث الاضافات|فعل الاضافات|السيرفرات/.test(lower)) {
    return {
      steps: [
        'فحص اتصال إضافات Stremio الست...',
        'تنشيط جميع الإضافات وتحديث أولويات الجلب...'
      ],
      reply: `تم فحص وتفعيل جميع إضافات Stremio الـ ${contextSnapshot.activeAddonsCount} وجاهزة للعمل بأقصى سرعة يا azoz!`,
      action: 'TEST_ADDONS',
      payload: {}
    };
  }

  const cleanQ = userMessage.trim();
  const smartGeneralReplies = [
    `سمّ يا azoz، بخصوص "${cleanQ}": أقدر أساعدك فيها أو أطبّقها لك مباشرة على واجهة Azozflix إذا تبي تعديل ألوان أو أقسام أو أعضاء أو إضافة أفلام من TMDB.`,
    `فهمت عليك يا azoz بخصوص "${cleanQ}". عطني الأمر التنفيذي الواضح لو تبي تغيير ثيم، إضافة عمل، إدارة الأعضاء، أو تعديل الإعلانات وأنفذه قدامك فوراً.`,
    `هلا بالمعزب azoz! بخصوص "${cleanQ}": الفكرة وصلت، وباستطاعتي تنفيذ التعديلات المتاحة على المنصة مباشرة أو مساعدتك في صياغة الأمر المطلوب.`
  ];

  return {
    steps: [
      'استلام رسالتك في الغرفة الخاصة وتحليل نية الطلب...',
      'فحص جاهزية الربط السحابي وتنفيذ الرد المناسب...'
    ],
    reply: smartGeneralReplies[Math.floor(Math.random() * smartGeneralReplies.length)],
    action: 'NONE',
    payload: {}
  };
}


// Stremio/TMDB helpers: لا نرسل معرّفاً افتراضياً مطلقاً.
function extractTmdbNumericId(item) {
  const candidates = [item?.tmdbId, item?.id];
  for (const value of candidates) {
    const match = String(value || '').match(/(?:tmdb-(?:movie|series)-?|tmdb-)?(\d+)/i);
    if (match) return match[1];
  }
  return '';
}

function addonSupportsStream(manifest, mediaType) {
  if (!manifest || typeof manifest !== 'object') return false;
  const resources = Array.isArray(manifest.resources) ? manifest.resources : [];
  const hasStream = resources.some((resource) =>
    resource === 'stream' || (resource && typeof resource === 'object' && resource.name === 'stream')
  );
  const types = Array.isArray(manifest.types) ? manifest.types : [];
  return hasStream && types.includes(mediaType);
}

function classifyAddonStream(stream) {
  if (!stream || typeof stream !== 'object') return { kind: 'unsupported', reason: 'نتيجة ناقصة أو غير مفهومة' };
  if (typeof stream.url === 'string' && /^https?:\/\//i.test(stream.url.trim())) {
    const url = stream.url.trim();
    const isHls = /\.m3u8(?:$|[?#])/i.test(url);
    const isMp4 = /\.mp4(?:$|[?#])/i.test(url);
    const isWebm = /\.webm(?:$|[?#])/i.test(url);
    if (isHls || isMp4 || isWebm) return { kind: 'playable', url, format: isHls ? 'HLS' : isMp4 ? 'MP4' : 'WebM' };
    return { kind: 'unsupported', reason: 'الرابط HTTP لكن صيغته غير معروفة للمشغل' };
  }
  if (typeof stream.infoHash === 'string' && stream.infoHash.trim()) {
    return { kind: 'unsupported', reason: 'مصدر تورنت (infoHash) وليس رابط فيديو مباشر' };
  }
  return { kind: 'unsupported', reason: 'لا يحتوي على رابط مباشر أو infoHash صالح' };
}

async function fetchJsonWithProxies(targetUrl, timeoutMs = 7000) {
  const candidates = [
    targetUrl,
    `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`
  ];
  let lastStatus = 0;
  let lastError = 'تعذر الوصول إلى المصدر';
  for (const candidate of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(candidate, { signal: controller.signal });
      lastStatus = response.status;
      if (!response.ok) {
        lastError = `HTTP ${response.status}`;
        continue;
      }
      const data = await response.json();
      if (!data || typeof data !== 'object') {
        lastError = 'استجابة JSON غير صالحة';
        continue;
      }
      return { ok: true, status: response.status, data, error: '' };
    } catch (error) {
      lastError = error?.name === 'AbortError' ? `انتهت المهلة (${timeoutMs / 1000}s)` : 'خطأ شبكة أو CORS';
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, status: lastStatus, data: null, error: lastError };
}

// ============================================================================
// 7. UNIFIED AZOZFLIX HTML5 + HLS.JS + WEBVTT + WATCH TOGETHER PLAYER MODAL
// ============================================================================
function MediaDetailAndPlayerModal({
  item,
  onClose,
  addons,
  onShareToChat,
  accentColor,
  playerSignal,
  onSaveCustomStream,
  currentUser,
  watchParty,
  onStartWatchParty,
  onSyncWatchPartyState,
  onEndWatchParty,
  chatMessages,
  onQuickSendChatMessage,
  onRequireAuth
}) {
  const safeItem = useMemo(() => normalizeMediaItem(item), [item]);
  const videoRef = useRef(null);
  const hlsInstanceRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastSyncPushRef = useRef(0);
  const addonSearchRunRef = useRef(0);

  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [streams, setStreams] = useState([]);
  const [addonReports, setAddonReports] = useState([]);
  const [addonUnsupported, setAddonUnsupported] = useState([]);
  const [showDemoInList, setShowDemoInList] = useState(false);
  const [loadingStreams, setLoadingStreams] = useState(false);
  const [activeStreamUrl, setActiveStreamUrl] = useState('');
  const [activeStreamLabel, setActiveStreamLabel] = useState('');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [playerStatus, setPlayerStatus] = useState('جاهز للتشغيل');
  const [playerError, setPlayerError] = useState('');
  const [hlsReady, setHlsReady] = useState(typeof window !== 'undefined' && Boolean(window.Hls));

  const [isPlayingState, setIsPlayingState] = useState(false);
  const [currentTimeState, setCurrentTimeState] = useState(0);
  const [durationState, setDurationState] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const [showOverlayChat, setShowOverlayChat] = useState(true);
  const [quickReplyDrawerOpen, setQuickReplyDrawerOpen] = useState(false);
  const [quickReplyText, setQuickReplyText] = useState('');
  const [quickReplySpoiler, setQuickReplySpoiler] = useState(false);

  const [rawSubtitleText, setRawSubtitleText] = useState('');
  const [subtitleName, setSubtitleName] = useState('');
  const [subtitleOffset, setSubtitleOffset] = useState(0);
  const [subFontSize, setSubFontSize] = useState('100%');
  const [subColor, setSubColor] = useState('#ffffff');
  const [vttBlobUrl, setVttBlobUrl] = useState('');
  const [loadingSubs, setLoadingSubs] = useState(false);

  const isPartyActiveForThisMedia = Boolean(
    watchParty && watchParty.active && watchParty.mediaId === safeItem.id
  );
  const isPartyHost = Boolean(
    isPartyActiveForThisMedia &&
      currentUser &&
      watchParty.hostUsername?.toLowerCase() === currentUser.username?.toLowerCase()
  );
  const isPartyLockedGuest = Boolean(isPartyActiveForThisMedia && !isPartyHost);

  const recentOverlayMessages = useMemo(() => {
    return (Array.isArray(chatMessages) ? chatMessages : []).slice(-5);
  }, [chatMessages]);

  useEffect(() => {
    if (window.Hls) {
      setHlsReady(true);
      return;
    }
    const existing = document.querySelector('script[data-azoz-hls="true"]');
    if (existing) {
      existing.addEventListener('load', () => setHlsReady(true));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js';
    script.async = true;
    script.dataset.azozHls = 'true';
    script.onload = () => setHlsReady(true);
    script.onerror = () => setHlsReady(false);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (isPartyLockedGuest && watchParty) {
      if (watchParty.season) setSelectedSeason(watchParty.season);
      if (watchParty.episode) setSelectedEpisode(watchParty.episode);
      return;
    }
    if (safeItem.type === 'series' && Array.isArray(safeItem.seasons) && safeItem.seasons.length > 0) {
      setSelectedSeason(safeItem.seasons[0].seasonNumber || 1);
      setSelectedEpisode(safeItem.seasons[0].episodes?.[0]?.episodeNumber || 1);
    } else {
      setSelectedSeason(1);
      setSelectedEpisode(1);
    }
  }, [safeItem, isPartyLockedGuest, watchParty?.season, watchParty?.episode]);

  useEffect(() => {
    if (!rawSubtitleText) {
      setVttBlobUrl('');
      return;
    }
    const vttContent = convertToWebVTT(rawSubtitleText, subtitleOffset);
    const blob = new Blob([vttContent], { type: 'text/vtt;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    setVttBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [rawSubtitleText, subtitleOffset]);

  const fetchAddonStreams = useCallback(async () => {
    const runId = ++addonSearchRunRef.current;
    setLoadingStreams(true);
    setPlayerError('');
    setAddonReports([]);
    setAddonUnsupported([]);
    const collected = [];
    const unsupported = [];

    if (Array.isArray(safeItem.customStreams)) {
      safeItem.customStreams.forEach((custom, index) => {
        if (custom && typeof custom.url === 'string' && /^https?:\/\//i.test(custom.url.trim())) {
          const classification = classifyAddonStream({ url: custom.url });
          if (classification.kind === 'playable') collected.push({
            id: `custom-${index}`, addon: 'Azozflix Direct',
            title: custom.label || `سيرفر مخصص ${index + 1}`,
            url: classification.url, format: classification.format
          });
        }
      });
    }

    const activeAddons = (Array.isArray(addons) ? addons : []).filter(
      (addon) => addon && addon.enabled !== false && typeof addon.url === 'string' && addon.url.trim()
    );
    setAddonReports(activeAddons.map((addon) => ({
      id: addon.id, name: addon.name || 'Stremio Addon',
      connected: false, status: 0, totalFound: 0, playableCount: 0,
      state: 'pending', error: 'جارٍ فحص manifest والبحث عن المصادر...'
    })));

    // احصل على IMDb من TMDB عند غيابه، ولا تستبدله بمعرّف وهمي.
    let imdbId = safeItem.imdbId;
    if (!imdbId) {
      const tmdbId = extractTmdbNumericId(safeItem);
      if (tmdbId) {
        try {
          const tmdbType = safeItem.type === 'series' ? 'tv' : 'movie';
          const detailUrl = `https://api.themoviedb.org/3/${tmdbType}/${tmdbId}?api_key=${DEFAULT_TMDB_KEY}&append_to_response=external_ids`;
          const detail = await fetchJsonWithProxies(detailUrl);
          const candidate = detail.data?.external_ids?.imdb_id || detail.data?.imdb_id || '';
          if (detail.ok && /^tt\d+$/i.test(candidate)) imdbId = candidate;
        } catch (error) {
          console.warn('[Azozflix/TMDB] IMDb lookup failed', error);
        }
      }
    }

    if (runId !== addonSearchRunRef.current) return;
    if (!imdbId) {
      setStreams(collected);
      setAddonReports(activeAddons.map((addon) => ({
        id: addon.id, name: addon.name || 'Stremio Addon',
        connected: false, status: 0, totalFound: 0, playableCount: 0,
        state: 'missing_id', error: 'معرّف IMDb غير متوفر؛ تعذر طلب مصادر Stremio لهذا العمل'
      })));
      setAddonUnsupported(unsupported);
      setLoadingStreams(false);
      return;
    }

    const mediaType = safeItem.type === 'series' ? 'series' : 'movie';
    const contentId = mediaType === 'movie'
      ? imdbId
      : `${imdbId}:${Number(selectedSeason) || 1}:${Number(selectedEpisode) || 1}`;

    const reports = await Promise.all(activeAddons.map(async (addon) => {
      const manifestUrl = addon.url.trim().replace(/\/+$/, '').endsWith('/manifest.json')
        ? addon.url.trim()
        : `${addon.url.trim().replace(/\/+$/, '')}/manifest.json`;
      const manifestResult = await fetchJsonWithProxies(manifestUrl);
      if (!manifestResult.ok) return {
        id: addon.id, name: addon.name || 'Stremio Addon', connected: false,
        status: manifestResult.status, totalFound: 0, playableCount: 0,
        state: 'connection_failed', error: `فشل جلب manifest: ${manifestResult.error}`
      };

      const manifest = manifestResult.data;
      if (!addonSupportsStream(manifest, mediaType)) return {
        id: addon.id, name: addon.name || manifest.name || 'Stremio Addon',
        connected: true, status: manifestResult.status, totalFound: 0,
        playableCount: 0, state: 'unsupported',
        error: `الإضافة لا تعلن دعم stream لنوع ${mediaType}`
      };

      const baseUrl = manifestUrl.replace(/\/manifest\.json\/?$/i, '');
      const endpoint = `${baseUrl}/stream/${mediaType}/${contentId}.json`;
      const outcome = await fetchJsonWithProxies(endpoint);
      if (!outcome.ok) return {
        id: addon.id, name: addon.name || manifest.name || 'Stremio Addon',
        connected: false, status: outcome.status, totalFound: 0, playableCount: 0,
        state: 'connection_failed', error: outcome.error
      };

      const rawStreams = Array.isArray(outcome.data?.streams) ? outcome.data.streams : null;
      if (!rawStreams) return {
        id: addon.id, name: addon.name || manifest.name || 'Stremio Addon',
        connected: true, status: outcome.status, totalFound: 0, playableCount: 0,
        state: 'unsupported', error: 'استجابة الإضافة لا تحتوي مصفوفة streams مفهومة'
      };

      let playableCount = 0;
      rawStreams.forEach((stream, index) => {
        const classified = classifyAddonStream(stream);
        if (classified.kind === 'playable') {
          playableCount += 1;
          collected.push({
            id: `${addon.id}-${index}`, addon: addon.name || manifest.name || 'Stremio Addon',
            title: stream.title || stream.name || `${addon.name || 'الإضافة'} #${index + 1}`,
            url: classified.url, format: classified.format,
            quality: stream.behaviorHints?.filename || stream.description || '',
            language: Array.isArray(stream.lang) ? stream.lang.join(', ') : (stream.lang || '')
          });
        } else {
          unsupported.push({
            id: `${addon.id}-unsupported-${index}`,
            addon: addon.name || manifest.name || 'Stremio Addon',
            title: stream?.title || stream?.name || `نتيجة ${index + 1}`,
            reason: classified.reason
          });
        }
      });

      return {
        id: addon.id, name: addon.name || manifest.name || 'Stremio Addon',
        connected: true, status: outcome.status, totalFound: rawStreams.length,
        playableCount,
        state: playableCount ? 'found' : rawStreams.length ? 'unsupported' : 'empty',
        error: playableCount ? '' : rawStreams.length
          ? 'الإضافة أعادت نتائج لكنها لا تحتوي روابط مباشرة يدعمها المشغل'
          : 'اتصال ناجح، لا توجد نتائج لهذا العمل'
      };
    }));

    if (runId !== addonSearchRunRef.current) return;
    collected.sort((a, b) => {
      const rank = (stream) => stream.format === 'HLS' || stream.format === 'MP4' || stream.format === 'WebM' ? 1 : 0;
      return rank(b) - rank(a);
    });
    setAddonReports(reports);
    setAddonUnsupported(unsupported);
    setStreams(collected);
    setActiveStreamUrl((current) => {
      if (current && collected.some((stream) => stream.url === current)) return current;
      return '';
    });
    setActiveStreamLabel((current) => current);
    setLoadingStreams(false);
  }, [safeItem.id, safeItem.tmdbId, safeItem.imdbId, safeItem.type, safeItem.customStreams, addons, selectedSeason, selectedEpisode]);

  const fetchArabicSubtitles = useCallback(async () => {
    if (!safeItem.imdbId) {
      setSubtitleName('ترجمة تلقائية تتطلب معرّف IMDb');
      return;
    }
    setLoadingSubs(true);
    try {
      const subPath =
        safeItem.type === 'movie'
          ? `subtitles/movie/${safeItem.imdbId}.json`
          : `subtitles/series/${safeItem.imdbId}:${selectedSeason}:${selectedEpisode}.json`;
      const target = `https://opensubtitles-v3.strem.io/${subPath}`;
      const proxies = [
        target,
        `https://corsproxy.io/?${encodeURIComponent(target)}`,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`
      ];

      let subList = [];
      for (const u of proxies) {
        try {
          const res = await fetch(u);
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json?.subtitles)) {
              subList = json.subtitles;
              break;
            }
          }
        } catch {
          // continue
        }
      }

      const arabicSub =
        subList.find((s) => /ara|arabic|ar/i.test(String(s.lang || s.id || ''))) || subList[0];

      if (arabicSub && arabicSub.url) {
        const subFetchUrls = [
          arabicSub.url,
          `https://corsproxy.io/?${encodeURIComponent(arabicSub.url)}`
        ];
        for (const su of subFetchUrls) {
          try {
            const sr = await fetch(su);
            if (sr.ok) {
              const text = await sr.text();
              if (text && text.length > 20) {
                setRawSubtitleText(text);
                setSubtitleName(`ترجمة تلقائية (${arabicSub.lang || 'العربية'})`);
                setLoadingSubs(false);
                return;
              }
            }
          } catch {
            // continue
          }
        }
      }
      setRawSubtitleText(
        `WEBVTT\n\n00:00:01.000 --> 00:00:06.000\nمرحباً بك في مشغل Azozflix السينمائي الموحد\n\n00:00:06.500 --> 00:00:12.000\nالترجمة مدمجة مع الفيديو وتعمل في وضع ملء الشاشة ووضع المشاهدة سوياً`
      );
      setSubtitleName('ترجمة Azozflix المدمجة');
    } catch {
      setSubtitleName('تعذر جلب الترجمة');
    }
    setLoadingSubs(false);
  }, [safeItem, selectedSeason, selectedEpisode]);

  useEffect(() => {
    fetchAddonStreams();
    fetchArabicSubtitles();
    return () => { addonSearchRunRef.current += 1; };
  }, [fetchAddonStreams, fetchArabicSubtitles]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!activeStreamUrl) {
      video.pause();
      video.removeAttribute('src');
      video.load();
      setPlayerStatus('اختر مصدراً لبدء المشاهدة');
      return;
    }

    setPlayerError('');
    setPlayerStatus('جاري تهيئة البث...');
    if (hlsInstanceRef.current) {
      try { hlsInstanceRef.current.destroy(); } catch { /* cleanup */ }
      hlsInstanceRef.current = null;
    }
    video.pause();
    video.removeAttribute('src');
    video.load();

    const isHls = /\.m3u8(?:$|[?#])/i.test(activeStreamUrl);
    const isMp4 = /\.mp4(?:$|[?#])/i.test(activeStreamUrl);
    const isWebm = /\.webm(?:$|[?#])/i.test(activeStreamUrl);
    const onVideoError = () => {
      const code = video.error?.code;
      const message = code === 4
        ? 'صيغة الفيديو أو نوع الرابط غير مدعوم من المشغل'
        : code === 2
          ? 'تعذر تحميل الرابط — تحقق من المصدر أو الاتصال'
          : code === 3
            ? 'تعذر فك ترميز الفيديو'
            : 'تعذر تشغيل المصدر الحالي';
      setPlayerError(message);
      setPlayerStatus('فشل التشغيل');
    };
    video.addEventListener('error', onVideoError);

    if (isHls && window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls({ enableWorker: true, lowLatencyMode: true, backBufferLength: 60 });
      hlsInstanceRef.current = hls;
      hls.loadSource(activeStreamUrl);
      hls.attachMedia(video);
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        setPlayerStatus('متصل وجاهز');
        video.play().catch(() => setPlayerStatus('اضغط تشغيل لبدء الفيديو'));
      });
      hls.on(window.Hls.Events.ERROR, (_, data) => {
        if (!data?.fatal) return;
        if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) {
          setPlayerStatus('تعذر الاتصال بالمصدر — يمكنك إعادة المحاولة');
          setPlayerError('فشل تحميل بث HLS من المصدر الحالي');
        } else if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) {
          setPlayerStatus('محاولة إصلاح الوسائط...');
          hls.recoverMediaError();
        } else {
          setPlayerError('صيغة HLS غير قابلة للتشغيل أو أن المصدر رفض الطلب');
          setPlayerStatus('فشل التشغيل');
        }
      });
    } else if (isHls && video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = activeStreamUrl;
      video.load();
      video.play().catch(() => setPlayerStatus('اضغط تشغيل لبدء الفيديو'));
    } else if (isMp4 || isWebm) {
      video.src = activeStreamUrl;
      video.load();
      video.play().catch(() => setPlayerStatus('اضغط تشغيل لبدء الفيديو'));
    } else {
      setPlayerError('الرابط ليس MP4 أو WebM أو HLS معروفاً؛ لن نرسله إلى عنصر الفيديو.');
      setPlayerStatus('صيغة غير مدعومة');
    }

    return () => {
      video.removeEventListener('error', onVideoError);
      video.pause();
      video.removeAttribute('src');
      video.load();
      if (hlsInstanceRef.current) {
        try { hlsInstanceRef.current.destroy(); } catch { /* cleanup */ }
        hlsInstanceRef.current = null;
      }
    };
  }, [activeStreamUrl, hlsReady, playerSignal]);

  useEffect(() => {
    if (!isPartyLockedGuest || !watchParty || !videoRef.current) return;
    const video = videoRef.current;

    if (typeof watchParty.currentTime === 'number' && Number.isFinite(watchParty.currentTime)) {
      const drift = Math.abs(video.currentTime - watchParty.currentTime);
      if (drift > 1.8) {
        try {
          video.currentTime = watchParty.currentTime;
        } catch {
          // ignore
        }
      }
    }

    if (watchParty.isPlaying && video.paused) {
      video.play().catch(() => {});
    } else if (!watchParty.isPlaying && !video.paused) {
      video.pause();
    }
  }, [
    isPartyLockedGuest,
    watchParty?.currentTime,
    watchParty?.isPlaying,
    watchParty?.updatedAt
  ]);

  const broadcastHostPulse = useCallback(
    (forceImmediate = false) => {
      if (!isPartyHost || !videoRef.current || !onSyncWatchPartyState) return;
      const now = Date.now();
      if (!forceImmediate && now - lastSyncPushRef.current < 1200) return;
      lastSyncPushRef.current = now;
      onSyncWatchPartyState({
        currentTime: videoRef.current.currentTime || 0,
        isPlaying: !videoRef.current.paused,
        season: selectedSeason,
        episode: selectedEpisode
      });
    },
    [isPartyHost, onSyncWatchPartyState, selectedSeason, selectedEpisode]
  );

  const handleTogglePlayPause = () => {
    if (isPartyLockedGuest) return;
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    setTimeout(() => broadcastHostPulse(true), 50);
  };

  const handleSeekTo = (newTime) => {
    if (isPartyLockedGuest) return;
    const video = videoRef.current;
    if (!video || !Number.isFinite(newTime)) return;
    const clamped = Math.max(0, Math.min(newTime, video.duration || newTime));
    video.currentTime = clamped;
    setCurrentTimeState(clamped);
    broadcastHostPulse(true);
  };

  const handleSkipSeconds = (delta) => {
    if (isPartyLockedGuest) return;
    const video = videoRef.current;
    if (!video) return;
    handleSeekTo((video.currentTime || 0) + delta);
  };

  const handleStartWatchPartyClick = () => {
    if (!currentUser) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    const video = videoRef.current;
    if (onStartWatchParty) {
      onStartWatchParty({
        media: safeItem,
        season: selectedSeason,
        episode: selectedEpisode,
        currentTime: video?.currentTime || 0,
        isPlaying: video ? !video.paused : true
      });
    }
  };

  const handleQuickReplySubmit = (e) => {
    e.preventDefault();
    if (!currentUser) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    const text = quickReplyText.trim();
    if (!text) return;
    if (onQuickSendChatMessage) {
      onQuickSendChatMessage(text, quickReplySpoiler);
    }
    setQuickReplyText('');
    setQuickReplySpoiler(false);
    setShowOverlayChat(true);
  };

  const handleLocalSubtitleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const buffer = ev.target?.result;
      if (!(buffer instanceof ArrayBuffer)) return;
      let decoded = new TextDecoder('utf-8').decode(buffer);
      if (decoded.includes('\uFFFD')) {
        try {
          decoded = new TextDecoder('windows-1256').decode(buffer);
        } catch {
          // keep utf-8
        }
      }
      setRawSubtitleText(decoded);
      setSubtitleName(file.name);
      setSubtitleOffset(0);
    };
    reader.readAsArrayBuffer(file);
  };

  const triggerNativeFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (typeof video.webkitEnterFullscreen === 'function') {
      video.webkitEnterFullscreen();
    } else if (video.requestFullscreen) {
      video.requestFullscreen().catch(() => {});
    }
  };

  const currentSeasonObj = useMemo(() => {
    if (safeItem.type !== 'series' || !Array.isArray(safeItem.seasons)) return null;
    return safeItem.seasons.find((s) => s.seasonNumber === selectedSeason) || safeItem.seasons[0] || null;
  }, [safeItem, selectedSeason]);

  const handleAddCustomUrl = (e) => {
    e.preventDefault();
    const url = customUrlInput.trim();
    if (!url) return;
    setActiveStreamUrl(url);
    setActiveStreamLabel('رابط بث مباشر مخصص');
    if (onSaveCustomStream) {
      onSaveCustomStream(safeItem.id, { label: 'رابط مخصص', url, quality: 'HD' });
    }
    setCustomUrlInput('');
  };

  const handleRunPlayerTest = () => {
    setShowDemoInList(true);
    setActiveStreamUrl(DEMO_PLAYER_STREAM_URL);
    setActiveStreamLabel('اختبار المشغل (فيديو تجريبي HLS)');
    setPlayerError('');
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl overflow-y-auto"
      style={{ overflowAnchor: 'none' }}
    >
      <style>{`
        video::cue {
          color: ${subColor};
          font-size: ${subFontSize};
          background-color: rgba(0, 0, 0, 0.72);
          font-family: Tajawal, Cairo, sans-serif;
          text-shadow: 0 2px 4px rgba(0,0,0,0.9);
        }
        @keyframes azozSlideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up {
          animation: azozSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      <div className="max-w-6xl mx-auto min-h-screen p-3 sm:p-6 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 bg-white/5 border border-white/10 rounded-2xl p-3 sm:p-4">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="px-2.5 py-1 rounded-lg text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {safeItem.type === 'movie' ? 'فيلم' : 'مسلسل'}
            </span>
            <h2 className="text-base sm:text-xl font-bold text-white truncate">{safeItem.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRunPlayerTest}
              className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-xs font-bold text-amber-200 transition"
            >
              اختبار المشغل
            </button>

            {isPartyHost ? (
              <button
                onClick={onEndWatchParty}
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-1.5 transition"
              >
                <Users className="w-4 h-4" />
                إنهاء المشاهدة الجماعية
              </button>
            ) : !isPartyLockedGuest ? (
              <button
                onClick={handleStartWatchPartyClick}
                className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 shadow-lg hover:scale-[1.02] transition"
                style={{ backgroundColor: accentColor }}
              >
                <Users className="w-4 h-4" />
                مشاركة للمشاهدة سوياً 🍿
              </button>
            ) : null}

            <button
              onClick={() => onShareToChat && onShareToChat(safeItem)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5 transition"
            >
              <Share2 className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">مشاركة بالشات</span>
            </button>

            <button
              onClick={onClose}
              className="p-2.5 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 transition"
              aria-label="إغلاق"
            >
              <span className="font-bold text-sm px-1">✕</span>
            </button>
          </div>
        </div>

        {!safeItem.imdbId && (
          <div className="mb-4 rounded-2xl p-3 sm:px-4 border bg-amber-950/50 border-amber-500/40 text-xs sm:text-sm font-bold text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>معرّف IMDb غير متوفر لهذا العمل — تم إيقاف طلب إضافات Stremio حتى لا تُجلب نتائج لعمل آخر. يمكنك إضافة رابط بث مباشر يدوياً أو استخدام «اختبار المشغل».</span>
          </div>
        )}

        {isPartyActiveForThisMedia && (
          <div
            className={`mb-4 rounded-2xl p-3 sm:px-4 border flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold ${
              isPartyHost
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              {isPartyHost ? (
                <span>
                  أنت الآن مضيف المشاهدة الجماعية 👑 — تحكمك بالوقت والتشغيل ينعكس تلقائياً على جميع المنضمين
                </span>
              ) : (
                <span>
                  المتحكم بالوقت: {watchParty.hostUsername} 🔒 — مزامنة تلقائية (لا يمكنك تقديم أو إيقاف البث)
                </span>
              )}
            </div>
            <span className="text-[11px] opacity-80">
              الوقت المتزامن: {formatTimeMMSS(watchParty.currentTime)}
            </span>
          </div>
        )}

        <div className="relative rounded-2xl overflow-hidden bg-black border border-white/15 shadow-2xl mb-6">
          <div className="aspect-video w-full bg-black relative select-none">
            <video
              ref={videoRef}
              controls={!isPartyLockedGuest}
              playsInline
              crossOrigin="anonymous"
              poster={safeItem.backdrop}
              className="w-full h-full object-contain bg-black"
              onPlay={() => {
                setIsPlayingState(true);
                broadcastHostPulse(true);
              }}
              onPause={() => {
                setIsPlayingState(false);
                broadcastHostPulse(true);
              }}
              onSeeked={() => {
                broadcastHostPulse(true);
              }}
              onTimeUpdate={(e) => {
                setCurrentTimeState(e.currentTarget.currentTime || 0);
                setDurationState(e.currentTarget.duration || 0);
                broadcastHostPulse(false);
              }}
              onLoadedMetadata={(e) => {
                setDurationState(e.currentTarget.duration || 0);
                if (isPartyLockedGuest && watchParty?.currentTime) {
                  e.currentTarget.currentTime = watchParty.currentTime;
                }
              }}
              onError={() =>
                setPlayerError('تعذر تحميل الفيديو من المصدر الحالي. اختر سيرفراً بديلاً أو استخدم «اختبار المشغل».')
              }
            >
              {vttBlobUrl && (
                <track
                  key={vttBlobUrl}
                  kind="subtitles"
                  src={vttBlobUrl}
                  srcLang="ar"
                  label={subtitleName || 'العربية'}
                  default
                />
              )}
            </video>

            {showOverlayChat && recentOverlayMessages.length > 0 && (
              <div
                dir="rtl"
                className="top-3 sm:top-4 left-3 sm:left-4 absolute z-30 max-w-[260px] sm:max-w-[350px] pointer-events-none flex flex-col gap-1.5 opacity-40 transition-opacity duration-300"
              >
                {recentOverlayMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-black/30 backdrop-blur-[2px] border border-white/10 rounded-xl px-2.5 py-1.5 text-[11px] sm:text-xs shadow-sm"
                  >
                    <span
                      className="font-extrabold ml-1.5"
                      style={{ color: msg.deviceColor || '#ffffff' }}
                    >
                      {msg.sender}:
                    </span>
                    <span className="text-white/95 leading-snug">
                      {msg.isSpoiler ? '⚠️ [حرق للأحداث]' : msg.text}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {quickReplyDrawerOpen && (
              <div
                dir="rtl"
                className="absolute inset-x-0 bottom-0 z-40 bg-[#0b0f1c]/90 backdrop-blur-xl border-t border-white/15 p-3 sm:p-4 animate-slide-up"
              >
                <form onSubmit={handleQuickReplySubmit} className="flex items-center gap-2 max-w-3xl mx-auto">
                  <button
                    type="button"
                    onClick={() => setQuickReplySpoiler((s) => !s)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-extrabold border transition shrink-0 ${
                      quickReplySpoiler
                        ? 'bg-amber-400 text-black border-amber-300'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    حرق
                  </button>

                  <input
                    type="text"
                    autoFocus
                    value={quickReplyText}
                    onChange={(e) => setQuickReplyText(e.target.value)}
                    placeholder="اكتب ردك السريع أثناء المشاهدة..."
                    className="flex-1 bg-white/10 border border-white/20 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder-gray-300 focus:outline-none focus:border-white/50"
                  />

                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    إرسال
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuickReplyDrawerOpen(false)}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-gray-300 shrink-0"
                    aria-label="إغلاق قائمة الرد"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            {playerError && (
              <div className="absolute inset-0 z-30 bg-black/85 flex flex-col items-center justify-center p-6 text-center">
                <AlertTriangle className="w-10 h-10 text-amber-400 mb-2" />
                <p className="text-sm sm:text-base font-bold text-white mb-3">{playerError}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    onClick={() => { setPlayerError(''); setPlayerSignal((value) => value + 1); }}
                    disabled={!activeStreamUrl}
                    className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white transition disabled:opacity-40"
                    style={{ backgroundColor: accentColor }}
                  >
                    إعادة محاولة المصدر الحالي
                  </button>
                  <button
                    onClick={handleRunPlayerTest}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold text-white transition"
                  >
                    اختبار المشغل
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#0a0e19] border-t border-white/10 px-3 sm:px-4 py-2.5 flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-gray-400 w-10 text-center">
                {formatTimeMMSS(currentTimeState)}
              </span>

              <div className="flex-1 relative flex items-center">
                <input
                  type="range"
                  min={0}
                  max={durationState || 100}
                  step={0.5}
                  value={currentTimeState}
                  disabled={isPartyLockedGuest}
                  onChange={(e) => handleSeekTo(parseFloat(e.target.value))}
                  className={`w-full h-1.5 rounded-lg appearance-none bg-white/15 accent-red-600 ${
                    isPartyLockedGuest ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                  }`}
                />
              </div>

              <span className="text-[11px] font-mono text-gray-400 w-10 text-center">
                {formatTimeMMSS(durationState)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {isPartyLockedGuest ? (
                  <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    المتحكم بالوقت: {watchParty.hostUsername} 🔒
                  </span>
                ) : (
                  <>
                    <button
                      onClick={() => handleSkipSeconds(-10)}
                      className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1"
                      title="ترجيع 10 ثواني"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      10s
                    </button>

                    <button
                      onClick={handleTogglePlayPause}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5"
                      style={{ backgroundColor: accentColor }}
                    >
                      {isPlayingState ? (
                        <>
                          <Pause className="w-3.5 h-3.5 fill-current" />
                          إيقاف مؤقت
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          تشغيل
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleSkipSeconds(10)}
                      className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1"
                      title="تقديم 10 ثواني"
                    >
                      10s
                      <SkipBack className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  onClick={() => {
                    const v = videoRef.current;
                    if (!v) return;
                    v.muted = !v.muted;
                    setIsMuted(v.muted);
                  }}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                  title={isMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowOverlayChat((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                    showOverlayChat
                      ? 'bg-white/10 border-white/20 text-white hover:bg-white/15'
                      : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                  }`}
                >
                  {showOverlayChat ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
                  {showOverlayChat ? 'إخفاء الشات' : 'إظهار الشات'}
                </button>

                <button
                  onClick={() => setQuickReplyDrawerOpen((prev) => !prev)}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-600/25 hover:bg-sky-600/40 border border-sky-400/40 text-xs font-bold text-sky-200 flex items-center gap-1.5 transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  رد سريع 💬
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[#0d121f] border-t border-white/10 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold text-white">{activeStreamLabel || 'لم يُختر مصدر بعد'}</span>
              <span className="text-gray-500">|</span>
              <span>{playerStatus}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={fetchArabicSubtitles}
                disabled={loadingSubs}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              >
                <Subtitles className="w-4 h-4 text-amber-400" />
                {loadingSubs ? 'جاري الجلب...' : 'ترجمة تلقائية'}
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              >
                <Upload className="w-4 h-4 text-emerald-400" />
                ملف ترجمة (.srt/.vtt)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".srt,.vtt,.ass"
                onChange={handleLocalSubtitleUpload}
                className="hidden"
              />

              <div className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-xl px-2 py-1 text-xs">
                <button
                  onClick={() => setSubtitleOffset((prev) => Number((prev - 0.5).toFixed(1)))}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white font-bold"
                >
                  -0.5s
                </button>
                <span className="px-1.5 text-gray-300 font-mono">{subtitleOffset}s</span>
                <button
                  onClick={() => setSubtitleOffset((prev) => Number((prev + 0.5).toFixed(1)))}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white font-bold"
                >
                  +0.5s
                </button>
              </div>

              <select
                value={subFontSize}
                onChange={(e) => setSubFontSize(e.target.value)}
                className="bg-black/40 border border-white/10 rounded-xl px-2 py-1.5 text-xs text-white"
              >
                <option value="85%">خط صغير</option>
                <option value="100%">خط متوسط</option>
                <option value="125%">خط كبير</option>
              </select>

              <select
                value={subColor}
                onChange={(e) => setSubColor(e.target.value)}
                className="bg-black/40 border border-white/10 rounded-xl px-2 py-1.5 text-xs text-white"
              >
                <option value="#ffffff">أبيض</option>
                <option value="#facc15">أصفر سينمائي</option>
                <option value="#38bdf8">سماوي</option>
              </select>

              <button
                onClick={triggerNativeFullscreen}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 transition"
                style={{ backgroundColor: accentColor }}
              >
                <Maximize className="w-4 h-4" />
                ملء الشاشة
              </button>
            </div>
          </div>
        </div>

        {safeItem.type === 'series' && Array.isArray(safeItem.seasons) && safeItem.seasons.length > 0 && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Tv className="w-5 h-5" style={{ color: accentColor }} />
                المواسم والحلقات
                {isPartyLockedGuest && (
                  <span className="text-xs text-amber-300 font-normal">(مقفل حسب اختيار المضيف)</span>
                )}
              </h3>
              <div className="flex flex-wrap gap-2">
                {safeItem.seasons.map((season) => {
                  const isSelected = season.seasonNumber === selectedSeason;
                  return (
                    <button
                      key={season.seasonNumber}
                      disabled={isPartyLockedGuest}
                      onClick={() => {
                        if (isPartyLockedGuest) return;
                        const firstEp = season.episodes?.[0]?.episodeNumber || 1;
                        setSelectedSeason(season.seasonNumber);
                        setSelectedEpisode(firstEp);
                        if (isPartyHost && onSyncWatchPartyState) {
                          onSyncWatchPartyState({
                            season: season.seasonNumber,
                            episode: firstEp,
                            currentTime: 0
                          });
                        }
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                        isSelected
                          ? 'text-white shadow-lg'
                          : 'bg-white/5 text-gray-300 hover:bg-white/10'
                      } ${isPartyLockedGuest ? 'opacity-65 cursor-not-allowed' : ''}`}
                      style={isSelected ? { backgroundColor: accentColor } : {}}
                    >
                      {season.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {currentSeasonObj && Array.isArray(currentSeasonObj.episodes) && (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {currentSeasonObj.episodes.map((ep) => {
                  const activeEp = ep.episodeNumber === selectedEpisode;
                  return (
                    <button
                      key={ep.episodeNumber}
                      disabled={isPartyLockedGuest}
                      onClick={() => {
                        if (isPartyLockedGuest) return;
                        setSelectedEpisode(ep.episodeNumber);
                        if (isPartyHost && onSyncWatchPartyState) {
                          onSyncWatchPartyState({
                            season: selectedSeason,
                            episode: ep.episodeNumber,
                            currentTime: 0
                          });
                        }
                      }}
                      className={`p-3 rounded-xl border text-right transition flex flex-col gap-1 ${
                        activeEp
                          ? 'border-white/40 bg-white/15 text-white'
                          : 'border-white/10 bg-black/30 text-gray-300 hover:bg-white/10'
                      } ${isPartyLockedGuest ? 'opacity-65 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={activeEp ? { color: accentColor } : {}}>
                          الحلقة {ep.episodeNumber}
                        </span>
                        {activeEp && <Play className="w-3.5 h-3.5 fill-current" />}
                      </div>
                      <span className="text-xs text-gray-400 truncate">{ep.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-emerald-400" />
                سيرفرات المشاهدة (Stremio Addons)
              </h3>
              <button
                onClick={fetchAddonStreams}
                disabled={loadingStreams}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingStreams ? 'animate-spin' : ''}`} />
                تحديث الروابط
              </button>
            </div>

            {addonReports.length > 0 && (
              <div className="mb-4 bg-black/40 border border-white/10 rounded-xl p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-gray-400 mb-1">سجل نتائج الإضافات:</div>
                {addonReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px] border-b border-white/5 last:border-b-0 pb-1 last:pb-0"
                  >
                    <span className="font-bold text-white">{rep.name}</span>
                    <span className="text-gray-400 font-mono">
                      {rep.connected ? `اتصال ناجح · HTTP ${rep.status}` : `فشل (${rep.status || 'ERR'})`} | أعاد: {rep.totalFound} | قابل للتشغيل: {rep.playableCount} | {rep.state === 'pending' ? 'جارٍ البحث' : rep.state === 'found' ? 'وجد روابط' : rep.state === 'empty' ? 'لا توجد نتائج' : rep.state === 'unsupported' ? 'غير مدعوم' : rep.state === 'missing_id' ? 'المعرّف غير متوفر' : 'فشل الاتصال'}
                    </span>
                    {rep.error && (
                      <span className={rep.connected ? 'text-amber-300' : 'text-red-300'}>{rep.error}</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {addonUnsupported.length > 0 && (
              <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 space-y-2">
                <div className="text-[11px] font-bold text-amber-300">نتائج أعادتها الإضافات لكنها غير قابلة للتشغيل هنا</div>
                {addonUnsupported.slice(0, 12).map((entry) => (
                  <div key={entry.id} className="text-[11px] text-gray-300">
                    <span className="font-bold text-white">{entry.addon}</span> — {entry.title}: {entry.reason}
                  </div>
                ))}
              </div>
            )}

            {loadingStreams ? (
              <div className="py-8 text-center text-gray-400 text-sm">
                جاري جلب الروابط من إضافات Azozflix...
              </div>
            ) : streams.length === 0 ? (
              <div className="py-6 px-4 text-center text-gray-300 text-xs sm:text-sm bg-black/30 border border-white/10 rounded-xl mb-4">
                لا توجد روابط مباشرة متاحة لهذا العمل حالياً. يمكنك إدخال رابط مباشر بالأسفل أو استخدام «اختبار المشغل».
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1 mb-4">
                {streams.map((st) => {
                  const isCurrent = st.url === activeStreamUrl;
                  return (
                    <button
                      key={st.id}
                      onClick={() => {
                        setActiveStreamUrl(st.url);
                        setActiveStreamLabel(st.title);
                      }}
                      className={`w-full p-3 rounded-xl border text-right flex items-center justify-between gap-3 transition ${
                        isCurrent
                          ? 'bg-white/15 border-white/40 text-white'
                          : 'bg-black/30 border-white/10 text-gray-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-sky-400 mb-0.5">{st.addon}</div>
                        <div className="text-sm font-semibold truncate">{st.title}</div>
                      </div>
                      <span
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: isCurrent ? accentColor : 'rgba(255,255,255,0.1)' }}
                      >
                        {isCurrent ? 'يعمل حالياً' : 'تشغيل'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {showDemoInList && (
              <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-amber-300">وضع اختبار المشغل فقط</div>
                  <div className="text-xs text-gray-200 truncate">فيديو تجريبي HLS (ليس مصدراً للعمل)</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStreamUrl(DEMO_PLAYER_STREAM_URL);
                    setActiveStreamLabel('اختبار المشغل (فيديو تجريبي HLS)');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 text-xs font-bold text-amber-200 shrink-0"
                >
                  تشغيل الاختبار
                </button>
              </div>
            )}

            <form onSubmit={handleAddCustomUrl} className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-white/10">
              <input
                type="url"
                value={customUrlInput}
                onChange={(e) => setCustomUrlInput(e.target.value)}
                placeholder="أدخل رابط بث مباشر (.m3u8 أو .mp4)..."
                className="flex-1 bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white/40"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-1.5 transition"
                style={{ backgroundColor: accentColor }}
              >
                <Link2 className="w-4 h-4" />
                تشغيل الرابط
              </button>
            </form>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex gap-4">
              <img
                src={safeItem.poster}
                alt={safeItem.title}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_POSTER;
                }}
                className="w-24 h-36 object-cover rounded-xl border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <h4 className="font-bold text-white text-base mb-1 line-clamp-2">{safeItem.title}</h4>
                <p className="text-xs text-gray-400 mb-2">{safeItem.originalTitle}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold flex items-center gap-1">
                    <Star className="w-3 h-3 fill-current" />
                    {safeItem.rating}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-gray-300">{safeItem.year}</span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-gray-300">{safeItem.subCategory}</span>
                </div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">{safeItem.overview}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. MAIN AZOZFLIX APPLICATION COMPONENT
// ============================================================================
function AzozflixMain() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SESSION);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [usersList, setUsersList] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.USERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.some((u) => u.username === 'azoz')) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      {
        id: 'owner-azoz',
        username: 'azoz',
        password: '123456',
        role: 'owner',
        approved: true,
        banned: false,
        pin: '',
        avatar: ''
      }
    ];
  });

  const [profileUnlocked, setProfileUnlocked] = useState(false);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState('');
  const [showPinRecovery, setShowPinRecovery] = useState(false);
  const [recoveryPassword, setRecoveryPassword] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authMessage, setAuthMessage] = useState({ type: '', text: '' });

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');

  const [activeTab, setActiveTab] = useState('movie');
  const [selectedSubCategory, setSelectedSubCategory] = useState('الكل');
  const [searchQuery, setSearchQuery] = useState('');

  const [catalog, setCatalog] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CATALOG);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeMediaItem);
      }
    } catch {
      // ignore
    }
    return INITIAL_CATALOG;
  });

  const [selectedMedia, setSelectedMedia] = useState(null);
  const [playerSignal, setPlayerSignal] = useState(0);

  const [watchParty, setWatchParty] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WATCH_PARTY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [tmdbApiKey] = useState(DEFAULT_TMDB_KEY);
  const [geminiApiKey] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || EMBEDDED_GEMINI_API_KEY || '';
    } catch {
      return EMBEDDED_GEMINI_API_KEY || '';
    }
  });

  const aiStatus = useAiStatus({ legacyGeminiKey: geminiApiKey });

  const [addons, setAddons] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ADDONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_ADDONS;
  });

  const [subCategories, setSubCategories] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (saved) return { ...DEFAULT_SUBCATEGORIES, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_SUBCATEGORIES;
  });

  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved) return { ...DEFAULT_THEME, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_THEME;
  });

  const [chatMessages, setChatMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PUBLIC_CHAT);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      {
        id: 'sys-welcome-1',
        sender: 'النظام',
        role: 'system',
        deviceColor: '#f59e0b',
        deviceLabel: 'إدارة المنصة',
        text: 'مرحباً بكم في الشات العام لمنصة Azozflix! نادِ "تيتي" أو منشنه (@تيتي) للدردشة واقتراح الأفلام، أو شاركوا المشاهدة سوياً.',
        isSpoiler: false,
        replyTo: null,
        mediaCard: null,
        watchPartyInvite: null,
        audioUrl: '',
        reactions: {},
        timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });
  const [chatInput, setChatInput] = useState('');
  const [isSpoilerMode, setIsSpoilerMode] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [publicTitiTyping, setPublicTitiTyping] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState({});

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const chatEndRef = useRef(null);

  const [adminTab, setAdminTab] = useState('titi_room');
  const [titiPrivateMessages, setTitiPrivateMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TITI_PRIVATE_CHAT);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      {
        id: 'titi-room-welcome',
        sender: 'تيتي (المعماري الخارق 🤖)',
        role: 'ai',
        steps: ['تفعيل صلاحيات SYSTEM ROOT المطلقة للمالك azoz'],
        text: 'هلا والله بقائد المنصة azoz! 👑 هذه غرفتي الخاصة في لوحة الإدارة — هنا ما تحتاج تناديني أو تمنشني أبداً، أي رسالة تكتبها هنا أعرف إنها موجهة لي مباشرة. معي صلاحيات كاملة على كل شبر بالموقع، وتقدر تربط أكثر من مزوّد ذكاء اصطناعي (Gemini / OpenAI / Claude / NVIDIA / Groq ...) في تبويب "الربط بالشبكة والتصميم" أو تعطيني أمرك مباشرة الحين!',
        timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });
  const [titiPrivateInput, setTitiPrivateInput] = useState('');
  const [titiPrivateWorking, setTitiPrivateWorking] = useState(false);
  const [titiLiveStep, setTitiLiveStep] = useState('');
  const titiPrivateEndRef = useRef(null);

  const [tmdbSearchQuery, setTmdbSearchQuery] = useState('');
  const [tmdbResults, setTmdbResults] = useState([]);
  const [loadingTmdb, setLoadingTmdb] = useState(false);
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonUrl, setNewAddonUrl] = useState('');
  const [newSubCatName, setNewSubCatName] = useState('');
  const [newSubCatType, setNewSubCatType] = useState('movie');
  const [toastNotification, setToastNotification] = useState('');

  const detectedDevice = useMemo(() => detectDeviceInfo(), []);
  const [deviceOverride, setDeviceOverride] = useState('auto');
  const activeDeviceInfo = useMemo(() => {
    if (deviceOverride === 'iphone') return { type: 'iphone', label: 'iPhone', color: '#38bdf8', isMobile: true };
    if (deviceOverride === 'android') return { type: 'android', label: 'Android', color: '#22c55e', isMobile: true };
    if (deviceOverride === 'lgtv') return { type: 'lgtv', label: 'LG TV', color: '#ef4444', isMobile: false };
    if (deviceOverride === 'web') return { type: 'web', label: 'Web', color: '#ffffff', isMobile: false };
    return detectedDevice;
  }, [deviceOverride, detectedDevice]);

  const showToast = useCallback((msg) => {
    setToastNotification(msg);
    setTimeout(() => setToastNotification(''), 3500);
  }, []);

  const broadcastChannelRef = useRef(null);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(REALTIME_CHANNEL_NAME);
    broadcastChannelRef.current = ch;

    ch.onmessage = (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'WATCH_PARTY_UPDATE') {
        setWatchParty(msg.payload);
      } else if (msg.type === 'CHAT_MESSAGES_UPDATE' && Array.isArray(msg.payload)) {
        setChatMessages(msg.payload);
      }
    };

    return () => {
      ch.close();
      broadcastChannelRef.current = null;
    };
  }, []);

  useEffect(() => {
    const handleStorageSync = (e) => {
      if (e.key === STORAGE_KEYS.WATCH_PARTY) {
        try {
          setWatchParty(e.newValue ? JSON.parse(e.newValue) : null);
        } catch {
          // ignore
        }
      } else if (e.key === STORAGE_KEYS.PUBLIC_CHAT) {
        try {
          if (e.newValue) setChatMessages(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  useEffect(() => {
    try {
      if (currentUser) {
        const latestUser = usersList.find((u) => u.id === currentUser.id) || currentUser;
        localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(latestUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
      }
    } catch {
      // ignore
    }
  }, [currentUser, usersList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(usersList));
    } catch {
      // ignore
    }
  }, [usersList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CATALOG, JSON.stringify(catalog));
    } catch {
      // ignore
    }
  }, [catalog]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(subCategories));
    } catch {
      // ignore
    }
  }, [subCategories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ADDONS, JSON.stringify(addons));
    } catch {
      // ignore
    }
  }, [addons]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, JSON.stringify(theme));
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PUBLIC_CHAT, JSON.stringify(chatMessages.slice(-80)));
    } catch {
      // ignore
    }
  }, [chatMessages]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TITI_PRIVATE_CHAT, JSON.stringify(titiPrivateMessages.slice(-80)));
    } catch {
      // ignore
    }
  }, [titiPrivateMessages]);

  useEffect(() => {
    const fetchTrendingTmdb = async () => {
      try {
        const [movRes, tvRes] = await Promise.all([
          fetch(`https://api.themoviedb.org/3/trending/movie/week?api_key=${tmdbApiKey}&language=ar-SA`),
          fetch(`https://api.themoviedb.org/3/trending/tv/week?api_key=${tmdbApiKey}&language=ar-SA`)
        ]);
        const movJson = movRes.ok ? await movRes.json() : { results: [] };
        const tvJson = tvRes.ok ? await tvRes.json() : { results: [] };

        const fetchedMovies = (Array.isArray(movJson.results) ? movJson.results : [])
          .slice(0, 8)
          .map((m) =>
            normalizeMediaItem({
              ...m,
              id: `tmdb-m-${m.id}`,
              type: 'movie',
              subCategory: 'أفلام أجنبية'
            })
          );

        const fetchedSeries = (Array.isArray(tvJson.results) ? tvJson.results : [])
          .slice(0, 8)
          .map((s) =>
            normalizeMediaItem({
              ...s,
              id: `tmdb-s-${s.id}`,
              type: 'series',
              subCategory: 'مسلسلات أجنبية',
              number_of_seasons: 3
            })
          );

        if (fetchedMovies.length > 0 || fetchedSeries.length > 0) {
          setCatalog((prev) => {
            const existingIds = new Set(prev.map((i) => i.id));
            const merged = [...prev];
            [...fetchedMovies, ...fetchedSeries].forEach((item) => {
              if (!existingIds.has(item.id)) merged.push(item);
            });
            return merged;
          });
        }
      } catch {
        // Keep initial seed catalog
      }
    };
    fetchTrendingTmdb();
  }, [tmdbApiKey]);

  useEffect(() => {
    if (!currentUser) {
      setProfileUnlocked(false);
    } else if (!currentUser.pin) {
      setProfileUnlocked(true);
    }
  }, [currentUser]);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, publicTitiTyping, activeTab]);

  useEffect(() => {
    if (activeTab === 'admin' && adminTab === 'titi_room') {
      titiPrivateEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [titiPrivateMessages, titiLiveStep, activeTab, adminTab]);

  const publishWatchParty = useCallback((partyObj) => {
    setWatchParty(partyObj);
    try {
      if (partyObj) {
        localStorage.setItem(STORAGE_KEYS.WATCH_PARTY, JSON.stringify(partyObj));
      } else {
        localStorage.removeItem(STORAGE_KEYS.WATCH_PARTY);
      }
    } catch {
      // ignore
    }
    broadcastChannelRef.current?.postMessage({
      type: 'WATCH_PARTY_UPDATE',
      payload: partyObj
    });
  }, []);

  const appendPublicMessagesAndBroadcast = useCallback((updater) => {
    setChatMessages((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      broadcastChannelRef.current?.postMessage({
        type: 'CHAT_MESSAGES_UPDATE',
        payload: next.slice(-80)
      });
      return next;
    });
  }, []);

  const handleStartWatchParty = ({ media, season, episode, currentTime, isPlaying }) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const safe = normalizeMediaItem(media);
    const partyState = {
      active: true,
      hostUsername: currentUser.username,
      mediaId: safe.id,
      mediaTitle: safe.title,
      mediaType: safe.type,
      season: season || 1,
      episode: episode || 1,
      currentTime: Number(currentTime) || 0,
      isPlaying: Boolean(isPlaying),
      updatedAt: Date.now()
    };
    publishWatchParty(partyState);

    const inviteMsg = {
      id: `wp-invite-${Date.now()}`,
      sender: currentUser.username,
      role: currentUser.role,
      deviceColor: activeDeviceInfo.color,
      deviceLabel: activeDeviceInfo.label,
      text: `🎬 أطلق ${currentUser.username} جلسة مشاهدة جماعية لـ "${safe.title}"! انضموا الآن وتابعوا معي بنفس اللحظة.`,
      isSpoiler: false,
      replyTo: null,
      mediaCard: null,
      watchPartyInvite: {
        hostUsername: currentUser.username,
        media: safe,
        season: season || 1,
        episode: episode || 1
      },
      audioUrl: '',
      reactions: {},
      timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
    };

    appendPublicMessagesAndBroadcast((prev) => [...prev, inviteMsg]);
    showToast('تم إرسال دعوة المشاهدة سوياً إلى الشات العام 🍿');
  };

  const handleSyncWatchPartyState = useCallback((partialState) => {
    setWatchParty((prev) => {
      if (!prev || !prev.active) return prev;
      const next = {
        ...prev,
        ...partialState,
        updatedAt: Date.now()
      };
      try {
        localStorage.setItem(STORAGE_KEYS.WATCH_PARTY, JSON.stringify(next));
      } catch {
        // ignore
      }
      broadcastChannelRef.current?.postMessage({
        type: 'WATCH_PARTY_UPDATE',
        payload: next
      });
      return next;
    });
  }, []);

  const handleEndWatchParty = () => {
    publishWatchParty(null);
    showToast('تم إنهاء جلسة المشاهدة الجماعية');
  };

  const handleJoinWatchPartyFromInvite = (invite) => {
    if (!invite || !invite.media) return;
    const targetMedia =
      catalog.find((c) => c.id === invite.media.id) || normalizeMediaItem(invite.media);
    setSelectedMedia(targetMedia);
    showToast(`انضممت لمشاهدة ${invite.hostUsername} 🔒`);
  };

  const handleQuickSendFromPlayer = (text, isSpoiler = false) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const msg = {
      id: `player-msg-${Date.now()}`,
      sender: currentUser.username,
      role: currentUser.role,
      deviceColor: activeDeviceInfo.color,
      deviceLabel: activeDeviceInfo.label,
      text,
      isSpoiler,
      replyTo: null,
      mediaCard: null,
      watchPartyInvite: null,
      audioUrl: '',
      reactions: {},
      timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
    };
    appendPublicMessagesAndBroadcast((prev) => [...prev, msg]);
  };

  const handleSelectMedia = useCallback((item) => {
    if (!item) return;
    setSelectedMedia(normalizeMediaItem(item));
  }, []);

  const filteredCatalog = useMemo(() => {
    const targetType = activeTab === 'series' ? 'series' : 'movie';
    return catalog.filter((item) => {
      if (item.type !== targetType) return false;
      if (selectedSubCategory !== 'الكل' && item.subCategory !== selectedSubCategory) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchOrig = item.originalTitle.toLowerCase().includes(q);
        if (!matchTitle && !matchOrig) return false;
      }
      return true;
    });
  }, [catalog, activeTab, selectedSubCategory, searchQuery]);

  const featuredItem = useMemo(() => {
    if (theme.heroId) {
      const pinned = catalog.find((c) => c.id === theme.heroId);
      if (pinned) return pinned;
    }
    return filteredCatalog[0] || catalog[0] || null;
  }, [filteredCatalog, catalog, theme.heroId]);

  const executeTitiRootAction = useCallback(
    async (aiResponse) => {
      if (!currentUser || currentUser.role !== 'owner' || currentUser.username.toLowerCase() !== 'azoz') {
        return;
      }
      const act = aiResponse?.action;
      const pay = aiResponse?.payload || {};

      if (act === 'CUSTOM_DESIGN_IDEA') {
        setTheme((prev) => ({
          ...prev,
          accentColor: pay.accentColor || prev.accentColor,
          bgColor: pay.bgColor || prev.bgColor,
          surfaceColor: pay.surfaceColor || prev.surfaceColor,
          cardRadius: pay.cardRadius || prev.cardRadius,
          customCss: pay.customCss ? `${prev.customCss || ''}\n${pay.customCss}` : prev.customCss,
          customHtml: pay.customHtml !== undefined ? pay.customHtml : prev.customHtml
        }));
        showToast('تم تطبيق التعديل التصميمي على الموقع فوراً');
      } else if (act === 'RESET_DESIGN') {
        setTheme({ ...DEFAULT_THEME });
        showToast('تمت استعادة التصميم الافتراضي للموقع');
      } else if (act === 'SET_ANNOUNCEMENT' && pay.announcement) {
        setTheme((prev) => ({ ...prev, announcement: pay.announcement }));
        showToast('تم تحديث شريط الإعلانات العلوي');
      } else if (act === 'FIX_PLAYER') {
        setPlayerSignal((s) => s + 1);
        showToast('تمت إعادة تهيئة المشغل الموحد');
      } else if (act === 'TEST_ADDONS') {
        setAddons((prev) => prev.map((a) => ({ ...a, enabled: true })));
        showToast('تم فحص وتفعيل جميع إضافات Stremio');
      } else if (act === 'ADD_ADDON' && pay.addonUrl) {
        setAddons((prev) => [
          ...prev,
          {
            id: `addon-${Date.now()}`,
            name: pay.addonName || 'إضافة تيتي المخصصة',
            url: pay.addonUrl,
            enabled: true
          }
        ]);
        showToast(`تمت إضافة السورس: ${pay.addonName || pay.addonUrl}`);
      } else if (act === 'ADD_CATEGORY' && pay.categoryName) {
        const mType = pay.mediaType === 'series' ? 'series' : 'movie';
        setSubCategories((prev) => ({
          ...prev,
          [mType]: [...new Set([...(prev[mType] || ['الكل']), pay.categoryName])]
        }));
        showToast(`تمت إضافة قسم "${pay.categoryName}"`);
      } else if (act === 'DELETE_CATEGORY' && pay.categoryName) {
        const mType = pay.mediaType === 'series' ? 'series' : 'movie';
        setSubCategories((prev) => ({
          ...prev,
          [mType]: (prev[mType] || []).filter((c) => c !== pay.categoryName && c !== 'الكل')
        }));
        showToast(`تم حذف قسم "${pay.categoryName}"`);
      } else if (act === 'PIN_HERO' && pay.targetTitle) {
        const q = pay.targetTitle.toLowerCase();
        const found = catalog.find(
          (c) => c.title.toLowerCase().includes(q) || c.originalTitle.toLowerCase().includes(q)
        );
        if (found) {
          setTheme((prev) => ({ ...prev, heroId: found.id }));
          showToast(`تم تثبيت "${found.title}" في الواجهة الرئيسية`);
        }
      } else if (act === 'DELETE_MEDIA' && pay.targetTitle) {
        const q = pay.targetTitle.toLowerCase();
        if (q === 'all' || q === 'الكل') {
          setCatalog([]);
          showToast('تم مسح جميع الأعمال من المكتبة');
        } else {
          setCatalog((prev) =>
            prev.filter(
              (item) =>
                !item.title.toLowerCase().includes(q) &&
                !item.originalTitle.toLowerCase().includes(q)
            )
          );
          showToast(`تم حذف "${pay.targetTitle}" من المكتبة`);
        }
      } else if (act === 'MANAGE_USER') {
        if (pay.userOp === 'approve_all') {
          setUsersList((prev) => prev.map((u) => ({ ...u, approved: true })));
          showToast('تم قبول جميع العضويات المعلقة');
        } else if (pay.targetUser) {
          const tName = pay.targetUser.toLowerCase();
          if (tName !== 'azoz') {
            setUsersList((prev) =>
              prev.map((u) => {
                if (u.username.toLowerCase() !== tName) return u;
                if (pay.userOp === 'ban') return { ...u, banned: true };
                if (pay.userOp === 'unban') return { ...u, banned: false };
                if (pay.userOp === 'promote') return { ...u, role: 'admin', approved: true };
                if (pay.userOp === 'demote') return { ...u, role: 'member' };
                if (pay.userOp === 'approve') return { ...u, approved: true };
                return u;
              })
            );
            showToast(`تم تحديث حالة العضو: ${pay.targetUser}`);
          }
        }
      } else if (act === 'IMPORT_TMDB_QUERY' && pay.tmdbQuery) {
        try {
          const res = await fetch(
            `https://api.themoviedb.org/3/search/multi?api_key=${tmdbApiKey}&language=ar-SA&query=${encodeURIComponent(
              pay.tmdbQuery
            )}`
          );
          if (res.ok) {
            const data = await res.json();
            const first = (Array.isArray(data?.results) ? data.results : []).find(
              (r) => r.media_type === 'movie' || r.media_type === 'tv'
            );
            if (first) {
              const type = first.media_type === 'tv' ? 'series' : 'movie';
              let fullDetails = first;
              try {
                const detRes = await fetch(
                  `https://api.themoviedb.org/3/${type === 'movie' ? 'movie' : 'tv'}/${first.id}?api_key=${tmdbApiKey}&language=ar-SA&append_to_response=external_ids`
                );
                if (detRes.ok) {
                  const detJson = await detRes.json();
                  fullDetails = {
                    ...first,
                    ...detJson,
                    imdbId: detJson?.external_ids?.imdb_id || ''
                  };
                }
              } catch {
                // use basic result
              }
              const normalized = normalizeMediaItem({
                ...fullDetails,
                id: `tmdb-${type}-${first.id}`,
                type,
                subCategory: type === 'movie' ? 'أفلام أجنبية' : 'مسلسلات أجنبية'
              });
              setCatalog((prev) => [normalized, ...prev.filter((i) => i.id !== normalized.id)]);
              showToast(`تم جلب وإضافة "${normalized.title}" إلى المكتبة!`);
            } else {
              showToast(`لم يتم العثور على نتائج لـ "${pay.tmdbQuery}"`);
            }
          }
        } catch {
          showToast('تعذر الاتصال بـ TMDB حالياً');
        }
      }
    },
    [currentUser, catalog, showToast, tmdbApiKey]
  );

  const handleSendTitiPrivateMessage = async (e, overrideText = null) => {
    if (e) e.preventDefault();
    const text = (overrideText !== null ? overrideText : titiPrivateInput).trim();
    if (!text || titiPrivateWorking) return;

    const ownerMsg = {
      id: `owner-priv-${Date.now()}`,
      sender: currentUser?.username || 'azoz',
      role: 'owner',
      steps: [],
      text,
      timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
    };

    setTitiPrivateMessages((prev) => [...prev, ownerMsg]);
    if (overrideText === null) setTitiPrivateInput('');
    setTitiPrivateWorking(true);
    setTitiLiveStep('🧠 تيتي يحلل رسالتك في غرفته الخاصة...');

    try {
      const moviesCount = catalog.filter((c) => c.type === 'movie').length;
      const seriesCount = catalog.filter((c) => c.type === 'series').length;
      const activeAddonsCount = addons.filter((a) => a.enabled).length;
      const recentChat = titiPrivateMessages
        .slice(-8)
        .map((m) => `${m.sender}: ${m.text}`)
        .join('\n');

      const aiResponse = await runTitiEngine({
        mode: 'private_admin',
        userMessage: text,
        sender: currentUser,
        geminiApiKey,
        fallback: async () => ({
          steps: ['فحص الاتصال بشبكة الذكاء الاصطناعي...'],
          reply: '⚠️ غير متصل بمزوّد ذكاء اصطناعي حالياً — تم التحويل إلى الوضع المحلي.',
          action: 'NONE',
          payload: {}
        }),
        contextSnapshot: {
          totalMedia: catalog.length,
          moviesCount,
          seriesCount,
          activeAddonsCount,
          usersSummary: `${usersList.length} عضو (${usersList.filter((u) => !u.approved).length} بانتظار الموافقة)`,
          announcement: theme.announcement,
          accentColor: theme.accentColor,
          bgColor: theme.bgColor,
          sampleTitles: catalog.slice(0, 8).map((c) => c.title),
          recentChat
        }
      });

      const stepsList = Array.isArray(aiResponse.steps) ? aiResponse.steps : ['تنفيذ المهمة...'];
      const responderLabel = aiResponse.providerName
        ? `تيتي (${aiResponse.providerName} 🤖)`
        : 'تيتي (الوضع المحلي 🤖)';
      for (let i = 0; i < stepsList.length; i++) {
        setTitiLiveStep(`⚙️ [${i + 1}/${stepsList.length}] ${stepsList[i]}`);
        await new Promise((r) => setTimeout(r, 350));
      }

      await executeTitiRootAction(aiResponse);

      const titiReplyMsg = {
        id: `titi-priv-rep-${Date.now()}`,
        sender: responderLabel,
        role: 'ai',
        steps: stepsList,
        text: aiResponse.reply,
        timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
      };

      setTitiPrivateMessages((prev) => [...prev, titiReplyMsg]);
    } catch {
      setTitiPrivateMessages((prev) => [
        ...prev,
        {
          id: `titi-priv-err-${Date.now()}`,
          sender: 'تيتي (المعماري الخارق 🤖)',
          role: 'ai',
          steps: ['حدث خطأ غير متوقع أثناء المعالجة'],
          text: 'المعذرة يا azoz، واجهت مشكلة مؤقتة أثناء التنفيذ. جرب ترسل الأمر مرة ثانية!',
          timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setTitiLiveStep('');
      setTitiPrivateWorking(false);
    }
  };

  const handleSendPublicChat = async (e) => {
    if (e) e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;

    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    const userMsg = {
      id: `msg-${Date.now()}`,
      sender: currentUser.username,
      role: currentUser.role,
      deviceColor: activeDeviceInfo.color,
      deviceLabel: activeDeviceInfo.label,
      text,
      isSpoiler: isSpoilerMode,
      replyTo: replyingTo
        ? { id: replyingTo.id, sender: replyingTo.sender, text: replyingTo.text.slice(0, 60) }
        : null,
      mediaCard: null,
      watchPartyInvite: null,
      audioUrl: '',
      reactions: {},
      timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
    };

    const isReplyingToTiti = replyingTo && replyingTo.role === 'ai';
    const isCallingTiti = /تيتي|titi/i.test(text) || isReplyingToTiti;

    appendPublicMessagesAndBroadcast((prev) => [...prev, userMsg]);
    setChatInput('');
    setIsSpoilerMode(false);
    setReplyingTo(null);

    if (isCallingTiti) {
      setPublicTitiTyping(true);
      try {
        const recentChat = chatMessages
          .slice(-6)
          .map((m) => `${m.sender}: ${m.text}`)
          .join('\n');

        const aiResponse = await runTitiEngine({
          mode: 'public',
          userMessage: text,
          sender: currentUser,
          geminiApiKey,
          fallback: async () => ({
            steps: [],
            reply: '⚠️ غير متصل بمزوّد ذكاء اصطناعي حالياً — تم التحويل إلى الوضع المحلي.',
            action: 'NONE',
            payload: {}
          }),
          contextSnapshot: {
            totalMedia: catalog.length,
            sampleTitles: catalog.slice(0, 8).map((c) => c.title),
            recentChat
          }
        });

        await new Promise((r) => setTimeout(r, 380));

        const titiPublicMsg = {
          id: `titi-pub-${Date.now()}`,
          sender: aiResponse.providerName ? `تيتي (${aiResponse.providerName}) 😄` : 'تيتي (محلي) 😄',
          role: 'ai',
          deviceColor: '#c084fc',
          deviceLabel: aiResponse.providerName ? `خارجي: ${aiResponse.providerName}` : 'الوضع المحلي',
          text: aiResponse.reply,
          isSpoiler: false,
          replyTo: { id: userMsg.id, sender: userMsg.sender, text: userMsg.text.slice(0, 50) },
          mediaCard: null,
          watchPartyInvite: null,
          audioUrl: '',
          reactions: {},
          timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
        };

        appendPublicMessagesAndBroadcast((prev) => [...prev, titiPublicMsg]);
      } finally {
        setPublicTitiTyping(false);
      }
    }
  };

  const handleToggleReaction = (messageId, emoji) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const uid = currentUser.username;
    appendPublicMessagesAndBroadcast((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId) return msg;
        const currentReactions = { ...(msg.reactions || {}) };
        if (currentReactions[uid] === emoji) {
          delete currentReactions[uid];
        } else {
          currentReactions[uid] = emoji;
        }
        return { ...msg, reactions: currentReactions };
      })
    );
  };

  const startVoiceRecording = async () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(blob);
        appendPublicMessagesAndBroadcast((prev) => [
          ...prev,
          {
            id: `voice-${Date.now()}`,
            sender: currentUser.username,
            role: currentUser.role,
            deviceColor: activeDeviceInfo.color,
            deviceLabel: activeDeviceInfo.label,
            text: 'رسالة صوتية',
            isSpoiler: false,
            replyTo: null,
            mediaCard: null,
            watchPartyInvite: null,
            audioUrl,
            reactions: {},
            timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);

      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((sec) => {
          if (sec >= 29) {
            stopVoiceRecording();
            return 30;
          }
          return sec + 1;
        });
      }, 1000);
    } catch {
      showToast('تعذر الوصول للميكروفون في هذا المتصفح');
    }
  };

  const stopVoiceRecording = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordSeconds(0);
  };

  const handleShareMediaToChat = (mediaItem) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const safe = normalizeMediaItem(mediaItem);
    appendPublicMessagesAndBroadcast((prev) => [
      ...prev,
      {
        id: `share-${Date.now()}`,
        sender: currentUser.username,
        role: currentUser.role,
        deviceColor: activeDeviceInfo.color,
        deviceLabel: activeDeviceInfo.label,
        text: `شاهدوا هذا العمل الرائع: ${safe.title}`,
        isSpoiler: false,
        replyTo: null,
        mediaCard: safe,
        watchPartyInvite: null,
        audioUrl: '',
        reactions: {},
        timestamp: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setSelectedMedia(null);
    setActiveTab('chat');
    showToast('تمت مشاركة العمل في الشات العام');
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthMessage({ type: '', text: '' });
    const uname = authUsername.trim();
    const pass = authPassword;

    if (!uname || !pass) {
      setAuthMessage({ type: 'error', text: 'يرجى إدخال اسم المستخدم وكلمة المرور.' });
      return;
    }

    if (authMode === 'login') {
      const found = usersList.find((u) => u.username.toLowerCase() === uname.toLowerCase());
      if (!found || found.password !== pass) {
        setAuthMessage({ type: 'error', text: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
        return;
      }
      if (found.banned) {
        setAuthMessage({ type: 'error', text: 'تم حظر هذا الحساب من قبل الإدارة.' });
        return;
      }
      if (!found.approved && found.role !== 'owner') {
        setAuthMessage({ type: 'error', text: 'حسابك بانتظار موافقة الإدارة لتفعيله.' });
        return;
      }

      setCurrentUser(found);
      setProfileUnlocked(!found.pin);
      setAuthModalOpen(false);
      setAuthUsername('');
      setAuthPassword('');
      showToast(`مرحباً بعودتك، ${found.username}!`);
    } else {
      if (pass !== authConfirmPassword) {
        setAuthMessage({ type: 'error', text: 'كلمتا المرور غير متطابقتين!' });
        return;
      }
      if (pass.length < 4) {
        setAuthMessage({ type: 'error', text: 'كلمة المرور يجب أن تكون 4 أحرف على الأقل.' });
        return;
      }
      const exists = usersList.some((u) => u.username.toLowerCase() === uname.toLowerCase());
      if (exists) {
        setAuthMessage({ type: 'error', text: 'اسم المستخدم مسجل مسبقاً.' });
        return;
      }

      const newUser = {
        id: `user-${Date.now()}`,
        username: uname,
        password: pass,
        role: 'member',
        approved: false,
        banned: false,
        pin: '',
        avatar: ''
      };
      setUsersList((prev) => [...prev, newUser]);
      setAuthMessage({
        type: 'success',
        text: 'تم إرسال طلب التسجيل! بانتظار موافقة الإدارة لتفعيل حسابك.'
      });
      setAuthUsername('');
      setAuthPassword('');
      setAuthConfirmPassword('');
    }
  };

  const handlePinUnlock = (e) => {
    e.preventDefault();
    if (!currentUser) return;
    if (pinEntry === currentUser.pin) {
      setProfileUnlocked(true);
      setPinEntry('');
      setPinError('');
    } else {
      setPinError('رمز الدخول غير صحيح، حاول مرة أخرى.');
    }
  };

  const handlePinRecovery = (e) => {
    e.preventDefault();
    if (!currentUser) return;
    if (recoveryPassword === currentUser.password) {
      const updated = { ...currentUser, pin: '' };
      setCurrentUser(updated);
      setUsersList((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setProfileUnlocked(true);
      setShowPinRecovery(false);
      setRecoveryPassword('');
      showToast('تم إلغاء قفل الـ PIN بنجاح');
    } else {
      setPinError('كلمة مرور الحساب غير صحيحة.');
    }
  };

  const handleSaveProfilePin = () => {
    if (!currentUser) return;
    if (newPinInput && !/^\d{4}$/.test(newPinInput)) {
      showToast('رمز PIN يجب أن يتكون من 4 أرقام بالضبط');
      return;
    }
    const updated = { ...currentUser, pin: newPinInput };
    setCurrentUser(updated);
    setUsersList((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    setNewPinInput('');
    showToast(newPinInput ? 'تم تفعيل قفل PIN للملف الشخصي' : 'تم إزالة قفل PIN');
  };

  const handleMobileAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, size, size);
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          const updated = { ...currentUser, avatar: compressed };
          setCurrentUser(updated);
          setUsersList((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
          showToast('تم تحديث صورة الملف الشخصي');
        }
      };
      if (typeof ev.target?.result === 'string') img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const isAdminOrOwner = currentUser && (currentUser.role === 'owner' || currentUser.role === 'admin');
  const isOwnerUser = currentUser && currentUser.role === 'owner' && currentUser.username.toLowerCase() === 'azoz';

  const handleTmdbSearch = async (e) => {
    e.preventDefault();
    if (!tmdbSearchQuery.trim()) return;
    setLoadingTmdb(true);
    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/search/multi?api_key=${tmdbApiKey}&language=ar-SA&query=${encodeURIComponent(
          tmdbSearchQuery.trim()
        )}`
      );
      const data = await res.json();
      const filtered = (Array.isArray(data?.results) ? data.results : []).filter(
        (r) => r.media_type === 'movie' || r.media_type === 'tv'
      );
      setTmdbResults(filtered);
    } catch {
      showToast('حدث خطأ أثناء البحث في TMDB');
    }
    setLoadingTmdb(false);
  };

  const handleImportTmdbItem = async (rawTmdb) => {
    const type = rawTmdb.media_type === 'tv' ? 'series' : 'movie';
    let details = rawTmdb;
    try {
      const endpoint = type === 'movie' ? `movie/${rawTmdb.id}` : `tv/${rawTmdb.id}`;
      const res = await fetch(
        `https://api.themoviedb.org/3/${endpoint}?api_key=${tmdbApiKey}&language=ar-SA&append_to_response=external_ids`
      );
      if (res.ok) {
        const full = await res.json();
        details = {
          ...rawTmdb,
          ...full,
          imdbId: full?.external_ids?.imdb_id || ''
        };
      }
    } catch {
      // use basic search info
    }

    const normalized = normalizeMediaItem({
      ...details,
      id: `tmdb-${type}-${rawTmdb.id}`,
      type,
      subCategory: type === 'movie' ? 'أفلام أجنبية' : 'مسلسلات أجنبية'
    });

    setCatalog((prev) => [normalized, ...prev.filter((item) => item.id !== normalized.id)]);
    showToast(`تمت إضافة "${normalized.title}" إلى المكتبة`);
  };

  const handleAddAddon = (e) => {
    e.preventDefault();
    if (!newAddonUrl.trim()) return;
    setAddons((prev) => [
      ...prev,
      {
        id: `addon-${Date.now()}`,
        name: newAddonName.trim() || 'إضافة Stremio مخصصة',
        url: newAddonUrl.trim(),
        enabled: true
      }
    ]);
    setNewAddonName('');
    setNewAddonUrl('');
    showToast('تمت إضافة السيرفر بنجاح');
  };

  const moveAddon = (idx, dir) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= addons.length) return;
    const copy = [...addons];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    setAddons(copy);
  };

  const handleUserAction = (targetUser, action) => {
    if (targetUser.role === 'owner' || targetUser.username.toLowerCase() === 'azoz') {
      showToast('لا يمكن تعديل أو حظر حساب المالك المؤسس azoz');
      return;
    }
    setUsersList((prev) =>
      prev.map((u) => {
        if (u.id !== targetUser.id) return u;
        if (action === 'approve') return { ...u, approved: true };
        if (action === 'ban') return { ...u, banned: !u.banned };
        if (action === 'promote' && isOwnerUser) {
          return { ...u, role: u.role === 'admin' ? 'member' : 'admin' };
        }
        return u;
      })
    );
    showToast('تم تحديث صلاحيات العضو');
  };

  const handleSaveCustomStream = (mediaId, streamObj) => {
    setCatalog((prev) =>
      prev.map((m) =>
        m.id === mediaId
          ? normalizeMediaItem({
              ...m,
              customStreams: [...(Array.isArray(m.customStreams) ? m.customStreams : []), streamObj]
            })
          : m
      )
    );
    showToast('تم حفظ رابط البث المخصص');
  };

  const downloadWebOsAppInfo = () => {
    const appInfo = {
      id: 'com.azozflix.app',
      version: '3.1.0',
      vendor: 'Azozflix',
      type: 'web',
      main: 'index.html',
      title: 'Azozflix',
      icon: 'icon.png',
      largeIcon: 'largeIcon.png',
      resolution: '1920x1080',
      disableBackHistoryAPI: true
    };
    const blob = new Blob([JSON.stringify(appInfo, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'appinfo.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (currentUser && !profileUnlocked) {
    return (
      <div
        dir="rtl"
        className="min-h-screen flex items-center justify-center p-4 text-white"
        style={{ backgroundColor: theme.bgColor, fontFamily: theme.fontFamily }}
      >
        <div className="max-w-sm w-full bg-white/5 backdrop-blur-2xl border border-white/15 rounded-3xl p-8 text-center shadow-2xl">
          <div className="w-24 h-24 rounded-3xl mx-auto mb-4 overflow-hidden border-2 border-white/20 bg-white/10 flex items-center justify-center">
            {currentUser.avatar ? (
              <img src={currentUser.avatar} alt={currentUser.username} className="w-full h-full object-cover" />
            ) : (
              <User className="w-12 h-12 text-gray-300" />
            )}
          </div>
          <h2 className="text-xl font-bold mb-1">{currentUser.username}</h2>
          <p className="text-xs text-gray-400 mb-6">هذا الملف الشخصي محمي برمز PIN مكون من 4 أرقام</p>

          {!showPinRecovery ? (
            <form onSubmit={handlePinUnlock} className="space-y-4">
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={pinEntry}
                onChange={(e) => setPinEntry(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full text-center tracking-[0.75em] text-2xl font-bold bg-black/40 border border-white/15 rounded-2xl py-3.5 text-white focus:outline-none focus:border-white/40"
              />
              {pinError && <p className="text-xs text-red-400">{pinError}</p>}
              <button
                type="submit"
                className="w-full py-3 rounded-xl font-bold text-sm text-white transition"
                style={{ backgroundColor: theme.accentColor }}
              >
                فتح الملف الشخصي
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPinRecovery(true);
                  setPinError('');
                }}
                className="text-xs text-gray-400 hover:text-white underline block mx-auto"
              >
                نسيت رمز الدخول؟
              </button>
            </form>
          ) : (
            <form onSubmit={handlePinRecovery} className="space-y-4">
              <p className="text-xs text-gray-300">أدخل كلمة مرور حسابك لإعادة تعيين رمز PIN:</p>
              <input
                type="password"
                value={recoveryPassword}
                onChange={(e) => setRecoveryPassword(e.target.value)}
                placeholder="كلمة مرور الحساب"
                className="w-full bg-black/40 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none"
              />
              {pinError && <p className="text-xs text-red-400">{pinError}</p>}
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl font-bold text-xs text-white"
                  style={{ backgroundColor: theme.accentColor }}
                >
                  تأكيد وإلغاء القفل
                </button>
                <button
                  type="button"
                  onClick={() => setShowPinRecovery(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 text-xs font-bold"
                >
                  رجوع
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen text-white selection:bg-red-600 selection:text-white pb-24 sm:pb-12"
      style={{ backgroundColor: theme.bgColor, fontFamily: theme.fontFamily }}
    >
      {theme.customCss && <style>{theme.customCss}</style>}

      {toastNotification && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-white/15 backdrop-blur-2xl border border-white/25 text-white px-5 py-3 rounded-2xl shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastNotification}</span>
        </div>
      )}

      {watchParty && watchParty.active && !selectedMedia && (
        <div className="bg-gradient-to-l from-emerald-950/90 via-black/90 to-purple-950/90 border-b border-emerald-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-200">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span>
              جلسة مشاهدة جماعية نشطة الآن بقيادة <strong>{watchParty.hostUsername}</strong>: "{watchParty.mediaTitle}"
            </span>
          </div>
          <button
            onClick={() => {
              const target = catalog.find((c) => c.id === watchParty.mediaId);
              if (target) setSelectedMedia(target);
            }}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg transition"
          >
            انضمام للمشاهدة الآن 🍿
          </button>
        </div>
      )}

      {theme.announcement && (
        <div
          className="text-xs sm:text-sm font-semibold py-2 px-4 text-center text-white/95 border-b border-white/10"
          style={{ backgroundColor: `${theme.accentColor}28` }}
        >
          {theme.announcement}
        </div>
      )}

      {theme.customHtml && (
        <div
          className="border-b border-white/10"
          dangerouslySetInnerHTML={{ __html: theme.customHtml }}
        />
      )}

      <header className="sticky top-0 z-40 bg-[#07090f]/80 backdrop-blur-2xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button
              onClick={() => {
                setActiveTab('movie');
                setSelectedSubCategory('الكل');
              }}
              className="flex items-center gap-2.5 text-2xl sm:text-3xl font-black tracking-tight"
            >
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-lg"
                style={{ backgroundColor: theme.accentColor }}
              >
                <Play className="w-5 h-5 fill-current" />
              </span>
              <span>
                AZOZ<span style={{ color: theme.accentColor }}>FLIX</span>
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-2">
              <button
                onClick={() => {
                  setActiveTab('movie');
                  setSelectedSubCategory('الكل');
                }}
                className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                  activeTab === 'movie'
                    ? 'text-white shadow-lg'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
                style={activeTab === 'movie' ? { backgroundColor: theme.accentColor } : {}}
              >
                <Film className="w-4 h-4" />
                الأفلام
              </button>

              <button
                onClick={() => {
                  setActiveTab('series');
                  setSelectedSubCategory('الكل');
                }}
                className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                  activeTab === 'series'
                    ? 'text-white shadow-lg'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
                style={activeTab === 'series' ? { backgroundColor: theme.accentColor } : {}}
              >
                <Tv className="w-4 h-4" />
                المسلسلات
              </button>

              <button
                onClick={() => setActiveTab('chat')}
                className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                  activeTab === 'chat'
                    ? 'text-white shadow-lg'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
                style={activeTab === 'chat' ? { backgroundColor: theme.accentColor } : {}}
              >
                <MessageSquare className="w-4 h-4" />
                الشات العام
              </button>

              {isAdminOrOwner && (
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                    activeTab === 'admin'
                      ? 'text-white shadow-lg'
                      : 'text-amber-300 bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20'
                  }`}
                  style={activeTab === 'admin' ? { backgroundColor: theme.accentColor } : {}}
                >
                  <Shield className="w-4 h-4" />
                  غرفة الإدارة
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {(activeTab === 'movie' || activeTab === 'series') && (
              <div className="relative w-36 sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن فيلم أو مسلسل..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl pr-9 pl-3 py-2 text-xs sm:text-sm text-white placeholder-gray-400 focus:outline-none focus:border-white/30"
                />
              </div>
            )}

            {currentUser ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setProfileModalOpen(true)}
                  className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-2.5 py-1.5 transition"
                >
                  <div className="w-7 h-7 rounded-lg overflow-hidden bg-white/10 flex items-center justify-center">
                    {currentUser.avatar ? (
                      <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-gray-300" />
                    )}
                  </div>
                  <span className="text-xs sm:text-sm font-bold hidden sm:inline">
                    {currentUser.username}
                  </span>
                  {currentUser.role === 'owner' && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                </button>

                <button
                  onClick={() => {
                    setCurrentUser(null);
                    setActiveTab('movie');
                    showToast('تم تسجيل الخروج');
                  }}
                  className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-400 border border-white/10 transition"
                  title="تسجيل الخروج"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthMode('login');
                  setAuthMessage({ type: '', text: '' });
                  setAuthModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white shadow-lg transition"
                style={{ backgroundColor: theme.accentColor }}
              >
                تسجيل الدخول
              </button>
            )}
          </div>
        </div>
      </header>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0a0e1a]/95 backdrop-blur-2xl border-t border-white/10 flex items-center justify-around py-2 px-1">
        <button
          onClick={() => setActiveTab('movie')}
          className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold ${
            activeTab === 'movie' ? 'text-white' : 'text-gray-400'
          }`}
          style={activeTab === 'movie' ? { color: theme.accentColor } : {}}
        >
          <Film className="w-5 h-5" />
          الأفلام
        </button>

        <button
          onClick={() => setActiveTab('series')}
          className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold ${
            activeTab === 'series' ? 'text-white' : 'text-gray-400'
          }`}
          style={activeTab === 'series' ? { color: theme.accentColor } : {}}
        >
          <Tv className="w-5 h-5" />
          المسلسلات
        </button>

        <button
          onClick={() => setActiveTab('chat')}
          className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold ${
            activeTab === 'chat' ? 'text-white' : 'text-gray-400'
          }`}
          style={activeTab === 'chat' ? { color: theme.accentColor } : {}}
        >
          <MessageSquare className="w-5 h-5" />
          الشات العام
        </button>

        {isAdminOrOwner && (
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold ${
              activeTab === 'admin' ? 'text-amber-400' : 'text-gray-400'
            }`}
          >
            <Shield className="w-5 h-5" />
            الإدارة
          </button>
        )}
      </nav>

      {(activeTab === 'movie' || activeTab === 'series') && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
          {featuredItem && (
            <section className="relative rounded-3xl overflow-hidden border border-white/15 mb-8 shadow-2xl min-h-[340px] sm:min-h-[420px] flex items-end">
              <img
                src={featuredItem.backdrop}
                alt={featuredItem.title}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_BACKDROP;
                }}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07090f] via-[#07090f]/60 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-l from-[#07090f]/90 via-transparent to-transparent" />

              <div className="relative z-10 p-6 sm:p-10 max-w-2xl">
                <div className="flex items-center gap-2 mb-3">
                  <span
                    className="px-3 py-1 rounded-lg text-xs font-bold text-white"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    {featuredItem.type === 'movie' ? 'فيلم مميز' : 'مسلسل مميز'}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-xs font-bold text-amber-400 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {featuredItem.rating}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-xs font-bold text-gray-200">
                    {featuredItem.year}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-black text-white mb-3 leading-tight">
                  {featuredItem.title}
                </h1>
                <p className="text-xs sm:text-sm text-gray-300 line-clamp-3 mb-6 leading-relaxed">
                  {featuredItem.overview}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => handleSelectMedia(featuredItem)}
                    className="px-6 py-3 rounded-2xl font-bold text-sm text-white flex items-center gap-2 shadow-xl hover:scale-[1.02] transition"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    <Play className="w-5 h-5 fill-current" />
                    مشاهدة الآن
                  </button>
                  <button
                    onClick={() => handleShareMediaToChat(featuredItem)}
                    className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 font-bold text-sm text-white flex items-center gap-2 transition"
                  >
                    <Share2 className="w-4 h-4" />
                    مشاركة بالشات
                  </button>
                </div>
              </div>
            </section>
          )}

          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar">
            {(subCategories[activeTab] || ['الكل']).map((sub) => {
              const isSelected = selectedSubCategory === sub;
              return (
                <button
                  key={sub}
                  onClick={() => setSelectedSubCategory(sub)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap border transition ${
                    isSelected
                      ? 'text-white border-transparent shadow-lg'
                      : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                  }`}
                  style={isSelected ? { backgroundColor: theme.accentColor } : {}}
                >
                  {sub}
                </button>
              );
            })}
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="bg-white/5 border border-white/10 rounded-3xl p-12 text-center">
              <Film className="w-12 h-12 text-gray-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white mb-1">
                {catalog.length === 0 ? 'المكتبة فارغة حالياً' : 'لا توجد نتائج مطابقة'}
              </h3>
              <p className="text-sm text-gray-400">
                {catalog.length === 0
                  ? 'تم حفظ المكتبة فارغة؛ يمكنك استيراد أعمال جديدة من غرفة الإدارة.'
                  : 'جرب البحث بكلمة أخرى أو اختر تصنيفاً مختلفاً.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {filteredCatalog.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectMedia(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleSelectMedia(item);
                  }}
                  style={{ borderRadius: theme.cardRadius, backgroundColor: theme.surfaceColor }}
                  className="group relative border border-white/10 overflow-hidden cursor-pointer hover:border-white/30 hover:-translate-y-1 transition-all duration-300 shadow-lg"
                >
                  <div className="aspect-[2/3] relative overflow-hidden bg-black/50">
                    <img
                      src={item.poster}
                      alt={item.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_POSTER;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-95 transition" />

                    <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-lg bg-black/75 backdrop-blur-md text-xs font-bold text-amber-400 flex items-center gap-1">
                        <Star className="w-3 h-3 fill-current" />
                        {item.rating}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-black/75 backdrop-blur-md text-[11px] font-bold text-gray-200">
                        {item.year}
                      </span>
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white shadow-2xl scale-90 group-hover:scale-100 transition"
                        style={{ backgroundColor: theme.accentColor }}
                      >
                        <Play className="w-6 h-6 fill-current" />
                      </div>
                    </div>

                    <div className="absolute bottom-0 inset-x-0 p-3">
                      <span className="text-[11px] font-semibold text-gray-300 block mb-0.5">
                        {item.subCategory}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-white line-clamp-2 leading-snug">
                        {item.title}
                      </h3>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {activeTab === 'chat' && (
        <main className="max-w-4xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6">
          <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[calc(100vh-11rem)] sm:h-[calc(100vh-10rem)]">
            <div className="p-4 bg-white/5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: theme.accentColor }}
                >
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-white">الشات العام لمجتمع Azozflix</h2>
                  <p className="text-[11px] text-gray-400">
                    نادِ <span className="text-purple-300 font-bold">تيتي</span> للدردشة، أو انضم لدعوات المشاهدة سوياً 🍿
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] bg-black/30 px-3 py-1.5 rounded-xl border border-white/10">
                <span className="text-[#38bdf8]">● iPhone</span>
                <span className="text-[#22c55e]">● Android</span>
                <span className="text-[#ef4444]">● LG TV</span>
                <span className="text-white">● Web</span>
                <select
                  value={deviceOverride}
                  onChange={(e) => setDeviceOverride(e.target.value)}
                  className="bg-white/10 text-white rounded-lg px-1.5 py-0.5 text-[10px] mr-1"
                  title="معاينة لون الجهاز"
                >
                  <option value="auto">تلقائي</option>
                  <option value="iphone">iPhone</option>
                  <option value="android">Android</option>
                  <option value="lgtv">LG TV</option>
                  <option value="web">Web</option>
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((msg) => {
                const isMine = currentUser && msg.sender === currentUser.username;
                const isSpoilerHidden = msg.isSpoiler && !revealedSpoilers[msg.id];
                const reactionEntries = Object.entries(msg.reactions || {});

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3.5 border ${
                        msg.role === 'ai'
                          ? 'bg-purple-950/40 border-purple-500/30'
                          : msg.role === 'system'
                          ? 'bg-amber-950/30 border-amber-500/30'
                          : isMine
                          ? 'bg-white/10 border-white/20'
                          : 'bg-[#121829] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 mb-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="text-xs font-extrabold"
                            style={{ color: msg.deviceColor || '#ffffff' }}
                          >
                            {msg.sender}
                          </span>
                          {msg.role === 'owner' && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                              المالك
                            </span>
                          )}
                          {msg.role === 'ai' && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold">
                              {msg.deviceLabel || 'تيتي'}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-500">{msg.timestamp}</span>
                      </div>

                      {msg.replyTo && (
                        <div className="mb-2 p-2 rounded-xl bg-black/40 border-r-2 border-sky-400 text-[11px] text-gray-300">
                          <span className="font-bold text-sky-400 block">{msg.replyTo.sender}</span>
                          <span className="line-clamp-1">{msg.replyTo.text}</span>
                        </div>
                      )}

                      {msg.audioUrl ? (
                        <div className="py-1">
                          <audio controls src={msg.audioUrl} className="h-9 max-w-full" />
                        </div>
                      ) : (
                        <div
                          onClick={() => {
                            if (msg.isSpoiler) {
                              setRevealedSpoilers((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }));
                            }
                          }}
                          className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                            isSpoilerHidden
                              ? 'blur-sm select-none cursor-pointer bg-amber-500/10 p-2 rounded-xl border border-amber-500/30'
                              : 'text-gray-100'
                          }`}
                        >
                          {isSpoilerHidden ? '⚠️ محتوى حرق للأحداث — اضغط للكشف' : msg.text}
                        </div>
                      )}

                      {msg.watchPartyInvite && msg.watchPartyInvite.media && (
                        <div className="mt-3 p-3 rounded-2xl bg-gradient-to-l from-emerald-950/70 to-black/70 border border-emerald-500/40 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={msg.watchPartyInvite.media.poster}
                              alt=""
                              onError={(e) => {
                                e.currentTarget.src = FALLBACK_POSTER;
                              }}
                              className="w-12 h-16 object-cover rounded-xl shrink-0 border border-white/15"
                            />
                            <div className="min-w-0">
                              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                                🍿 دعوة مشاهدة سوياً
                              </span>
                              <div className="text-xs sm:text-sm font-bold text-white truncate mt-1">
                                {msg.watchPartyInvite.media.title}
                              </div>
                              <div className="text-[11px] text-gray-300">
                                المضيف: {msg.watchPartyInvite.hostUsername} 🔒
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleJoinWatchPartyFromInvite(msg.watchPartyInvite)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shrink-0 shadow-lg transition"
                          >
                            انضمام للمشاهدة الآن
                          </button>
                        </div>
                      )}

                      {msg.mediaCard && (
                        <div
                          onClick={() => handleSelectMedia(msg.mediaCard)}
                          className="mt-2.5 p-2.5 rounded-xl bg-black/50 border border-white/15 flex items-center gap-3 cursor-pointer hover:bg-black/70 transition"
                        >
                          <img
                            src={msg.mediaCard.poster}
                            alt=""
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_POSTER;
                            }}
                            className="w-12 h-16 object-cover rounded-lg shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] text-red-400 font-bold">
                              {msg.mediaCard.type === 'movie' ? 'فيلم' : 'مسلسل'}
                            </span>
                            <div className="text-xs font-bold text-white truncate">
                              {msg.mediaCard.title}
                            </div>
                            <span className="text-[11px] text-sky-400 underline">اضغط للمشاهدة الآن</span>
                          </div>
                        </div>
                      )}

                      <div className="mt-2 pt-1.5 border-t border-white/5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-1">
                          {['❤️', '🔥', '😂', '😮'].map((emo) => {
                            const userPickedThis =
                              currentUser && msg.reactions?.[currentUser.username] === emo;
                            const count = reactionEntries.filter(([, v]) => v === emo).length;
                            return (
                              <button
                                key={emo}
                                onClick={() => handleToggleReaction(msg.id, emo)}
                                className={`px-1.5 py-0.5 rounded-lg text-xs transition ${
                                  userPickedThis
                                    ? 'bg-white/20 border border-white/30'
                                    : 'hover:bg-white/10 opacity-75 hover:opacity-100'
                                }`}
                              >
                                {emo} {count > 0 && <span className="text-[10px]">{count}</span>}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          onClick={() => setReplyingTo(msg)}
                          className="text-[11px] text-gray-400 hover:text-white flex items-center gap-1"
                        >
                          <CornerUpLeft className="w-3 h-3" />
                          رد
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {publicTitiTyping && (
                <div className="flex items-center gap-2 text-xs text-purple-300 bg-purple-950/30 border border-purple-500/20 rounded-2xl px-4 py-2.5 w-fit">
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>تيتي يكتب رداً مرحاً...</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {replyingTo && (
              <div className="px-4 py-2 bg-white/5 border-t border-white/10 flex items-center justify-between text-xs">
                <div className="truncate">
                  <span className="text-sky-400 font-bold">الرد على {replyingTo.sender}: </span>
                  <span className="text-gray-300">{replyingTo.text}</span>
                </div>
                <button onClick={() => setReplyingTo(null)} className="text-gray-400 hover:text-white">
                  ✕
                </button>
              </div>
            )}

            <form onSubmit={handleSendPublicChat} className="p-3 bg-black/40 border-t border-white/10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSpoilerMode((s) => !s)}
                className={`px-2.5 py-2.5 rounded-xl text-xs font-extrabold border transition shrink-0 ${
                  isSpoilerMode
                    ? 'bg-amber-400 text-black border-amber-300 shadow-lg'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
                }`}
                title="إخفاء الرسالة كحرق للأحداث"
              >
                حرق
              </button>

              {isRecording ? (
                <div className="flex-1 bg-red-950/50 border border-red-500/40 rounded-xl px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-red-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                    <span>جاري التسجيل الصوتي... ({30 - recordSeconds}ث متبقية)</span>
                  </div>
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    إرسال الصوت
                  </button>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={
                      currentUser
                        ? 'اكتب رسالتك أو نادِ "تيتي" للدردشة والوناسة...'
                        : 'سجل الدخول للمشاركة في الشات العام...'
                    }
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-400 focus:outline-none focus:border-white/30"
                  />

                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 transition shrink-0"
                    title="تسجيل رسالة صوتية (حتى 30 ثانية)"
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  <button
                    type="submit"
                    className="p-2.5 rounded-xl text-white font-bold transition shrink-0"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </>
              )}
            </form>
          </div>
        </main>
      )}

      {activeTab === 'admin' && isAdminOrOwner && (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
          <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-5 sm:p-8 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-white/10">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                  <Shield className="w-6 h-6 text-amber-400" />
                  غرفة إدارة Azozflix
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  مرحباً {currentUser.username} ({currentUser.role === 'owner' ? 'المالك المؤسس' : 'مشرف'})
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'titi_room', label: 'غرفة تيتي الخاصة 🤖' },
                  { id: 'design', label: 'الربط بالشبكة والتصميم' },
                  { id: 'content', label: 'المحتوى و TMDB' },
                  { id: 'addons', label: 'الإضافات (6)' },
                  { id: 'users', label: 'الأعضاء والصلاحيات' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setAdminTab(t.id)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                      adminTab === t.id ? 'text-white shadow-lg' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                    }`}
                    style={adminTab === t.id ? { backgroundColor: theme.accentColor } : {}}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {adminTab === 'titi_room' && (
              <div className="bg-black/40 border border-white/10 rounded-3xl overflow-hidden flex flex-col h-[560px]">
                <div className="p-4 bg-gradient-to-l from-purple-950/60 via-black/40 to-transparent border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-purple-600/30 border border-purple-400/40 flex items-center justify-center text-purple-300">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-white">
                        غرفة تيتي الخاصة (صلاحيات كاملة على الموقع — بدون منشن)
                      </h3>
                      <p className="text-[11px] text-gray-400">
                        اكتب أي فكرة أو أمر مباشرة وسيقوم تيتي بكتابة خطوات التنفيذ وتطبيقها على الموقع في نفس اللحظة
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setAdminTab('design')}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 border transition ${
                      aiStatus.state === 'connected'
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : aiStatus.state === 'failed'
                        ? 'bg-red-500/15 border-red-500/30 text-red-300'
                        : 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                    }`}
                  >
                    {aiStatus.state === 'connected' ? (
                      <>
                        <Wifi className="w-3.5 h-3.5" />
                        {aiStatus.label}
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3.5 h-3.5" />
                        {aiStatus.label} (اضغط لإعداد/اختبار المزوّدين)
                      </>
                    )}
                  </button>
                </div>

                <div className="px-4 py-2.5 bg-white/[0.02] border-b border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
                  <span className="text-[11px] text-gray-400 shrink-0">أفكار فورية:</span>
                  {[
                    'خل تصميم الموقع ملكي ذهبي فخم',
                    'أضف فيلم Oppenheimer للمكتبة',
                    'غير لون الموقع للأزرق السينمائي',
                    'أضف بانر ترحيبي أعلى الموقع',
                    'اقبل جميع الأعضاء المعلقين',
                    'رجع التصميم الافتراضي'
                  ].map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => handleSendTitiPrivateMessage(null, idea)}
                      className="px-3 py-1 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-gray-200 whitespace-nowrap transition"
                    >
                      {idea}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {titiPrivateMessages.map((m) => {
                    const isOwnerMsg = m.role === 'owner';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isOwnerMsg ? 'items-start' : 'items-end'}`}
                      >
                        <div
                          className={`max-w-[88%] sm:max-w-[78%] rounded-2xl p-4 border ${
                            isOwnerMsg
                              ? 'bg-white/10 border-white/20 text-white'
                              : 'bg-purple-950/35 border-purple-500/30 text-gray-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-4 mb-1.5">
                            <span className="text-xs font-extrabold text-amber-300">{m.sender}</span>
                            <span className="text-[10px] text-gray-400">{m.timestamp}</span>
                          </div>

                          {Array.isArray(m.steps) && m.steps.length > 0 && (
                            <div className="mb-3 p-2.5 rounded-xl bg-black/50 border border-emerald-500/25 space-y-1">
                              {m.steps.map((st, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="text-[11px] text-emerald-300 font-mono flex items-center gap-1.5"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                                  <span>{st}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                            {m.text}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {titiPrivateWorking && (
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl p-3.5 bg-purple-900/35 border border-purple-400/40 text-xs text-purple-200 flex items-center gap-2.5 animate-pulse">
                        <RefreshCw className="w-4 h-4 animate-spin text-purple-300 shrink-0" />
                        <span className="font-mono">{titiLiveStep || 'جاري التنفيذ...'}</span>
                      </div>
                    </div>
                  )}
                  <div ref={titiPrivateEndRef} />
                </div>

                <form
                  onSubmit={(e) => handleSendTitiPrivateMessage(e)}
                  className="p-3 bg-black/60 border-t border-white/10 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={titiPrivateInput}
                    onChange={(e) => setTitiPrivateInput(e.target.value)}
                    placeholder="اكتب فكرتك أو أمرك لتيتي مباشرة هنا (بدون منشن)..."
                    className="flex-1 bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder-gray-400 focus:outline-none focus:border-purple-400"
                  />
                  <button
                    type="submit"
                    disabled={titiPrivateWorking}
                    className="px-5 py-3 rounded-xl font-bold text-xs sm:text-sm text-white flex items-center gap-2 transition disabled:opacity-50"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    <Send className="w-4 h-4" />
                    تنفيذ
                  </button>
                </form>
              </div>
            )}

            {adminTab === 'design' && (
              <div className="space-y-8">
                <AiProviderPanel
                  accentColor={theme.accentColor}
                  showToast={showToast}
                  legacyGeminiKey={geminiApiKey}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Palette className="w-5 h-5 text-pink-400" />
                      تخصيص الهوية البصرية الحية
                    </h3>

                    <div>
                      <label className="text-xs text-gray-400 block mb-1">اللون الأساسي للمنصة</label>
                      <input
                        type="color"
                        value={theme.accentColor}
                        onChange={(e) => setTheme((prev) => ({ ...prev, accentColor: e.target.value }))}
                        className="w-full h-11 rounded-xl bg-black/40 border border-white/15 cursor-pointer"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-gray-400 block mb-1">لون الخلفية العام</label>
                      <input
                        type="color"
                        value={theme.bgColor}
                        onChange={(e) => setTheme((prev) => ({ ...prev, bgColor: e.target.value }))}
                        className="w-full h-11 rounded-xl bg-black/40 border border-white/15 cursor-pointer"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-gray-400 block mb-1">نص شريط الإعلانات العلوي</label>
                      <input
                        type="text"
                        value={theme.announcement}
                        onChange={(e) => setTheme((prev) => ({ ...prev, announcement: e.target.value }))}
                        className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-gray-400 block mb-1">أكواد CSS مخصصة</label>
                      <textarea
                        rows={3}
                        value={theme.customCss}
                        onChange={(e) => setTheme((prev) => ({ ...prev, customCss: e.target.value }))}
                        placeholder="/* أضف تنسيقات CSS إضافية هنا */"
                        className="w-full bg-black/40 border border-white/15 rounded-xl p-3 text-xs font-mono text-gray-200"
                      />
                    </div>
                  </div>

                  <div className="bg-black/40 border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-white mb-2">
                        تصدير التطبيق للأجهزة الذكية (iOS & LG TV)
                      </h3>
                      <p className="text-xs text-gray-300 leading-relaxed mb-4">
                        • <strong>لأجهزة iPhone:</strong> افتح المنصة في متصفح Safari ثم اضغط زر المشاركة
                        واختر "إضافة إلى الشاشة الرئيسية" لتعمل كتطبيق كامل بدون شريط متصفح.
                        <br />
                        <br />• <strong>لشاشات LG webOS الذكية:</strong> قم بتحميل ملف التعريف الرسمي
                        <code className="text-sky-400 mx-1">appinfo.json</code> لتثبيت المنصة عبر وضع
                        المطورين.
                      </p>
                    </div>

                    <button
                      onClick={downloadWebOsAppInfo}
                      className="w-full py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition"
                      style={{ backgroundColor: theme.accentColor }}
                    >
                      <Download className="w-4 h-4" />
                      تحميل ملف LG webOS (appinfo.json)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {adminTab === 'content' && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-base font-bold text-white mb-3">
                    استيراد فوري من قاعدة بيانات TMDB
                  </h3>
                  <form onSubmit={handleTmdbSearch} className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={tmdbSearchQuery}
                      onChange={(e) => setTmdbSearchQuery(e.target.value)}
                      placeholder="ابحث عن أي فيلم أو مسلسل بالاسم العربي أو الإنجليزي..."
                      className="flex-1 bg-black/40 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                    />
                    <button
                      type="submit"
                      disabled={loadingTmdb}
                      className="px-5 py-2.5 rounded-xl font-bold text-sm text-white"
                      style={{ backgroundColor: theme.accentColor }}
                    >
                      {loadingTmdb ? 'جاري البحث...' : 'بحث TMDB'}
                    </button>
                  </form>

                  {tmdbResults.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-80 overflow-y-auto p-1">
                      {tmdbResults.map((res) => (
                        <div
                          key={res.id}
                          className="bg-black/40 border border-white/10 rounded-2xl p-3 flex items-center gap-3"
                        >
                          <img
                            src={
                              res.poster_path
                                ? `https://image.tmdb.org/t/p/w200${res.poster_path}`
                                : FALLBACK_POSTER
                            }
                            alt=""
                            className="w-12 h-18 object-cover rounded-lg shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">
                              {res.title || res.name}
                            </div>
                            <div className="text-[11px] text-gray-400 mb-2">
                              {res.media_type === 'tv' ? 'مسلسل' : 'فيلم'} •{' '}
                              {(res.release_date || res.first_air_date || '').slice(0, 4)}
                            </div>
                            <button
                              onClick={() => handleImportTmdbItem(res)}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white"
                            >
                              + إضافة للمكتبة
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-white/10 pt-6">
                  <h3 className="text-base font-bold text-white mb-3">إدارة الأقسام والتصنيفات</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newSubCatName.trim()) return;
                      setSubCategories((prev) => ({
                        ...prev,
                        [newSubCatType]: [
                          ...(prev[newSubCatType] || ['الكل']),
                          newSubCatName.trim()
                        ]
                      }));
                      setNewSubCatName('');
                      showToast('تمت إضافة التصنيف الجديد');
                    }}
                    className="flex flex-wrap gap-2 mb-4"
                  >
                    <select
                      value={newSubCatType}
                      onChange={(e) => setNewSubCatType(e.target.value)}
                      className="bg-black/40 border border-white/15 rounded-xl px-3 py-2 text-xs sm:text-sm text-white"
                    >
                      <option value="movie">قسم أفلام</option>
                      <option value="series">قسم مسلسلات</option>
                    </select>
                    <input
                      type="text"
                      value={newSubCatName}
                      onChange={(e) => setNewSubCatName(e.target.value)}
                      placeholder="اسم التصنيف الجديد (مثلاً: أنمي، رعب)..."
                      className="flex-1 min-w-[200px] bg-black/40 border border-white/15 rounded-xl px-4 py-2 text-xs sm:text-sm text-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white"
                      style={{ backgroundColor: theme.accentColor }}
                    >
                      إضافة قسم
                    </button>
                  </form>
                </div>

                <div className="border-t border-white/10 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="text-base font-bold text-white">
                      الأعمال الحالية في المكتبة ({catalog.length})
                    </h3>
                    {catalog.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCatalog([]);
                          showToast('تم تفريغ المكتبة وحفظها فارغة');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 text-xs font-bold transition"
                      >
                        حذف المكتبة بالكامل
                      </button>
                    )}
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {catalog.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 bg-black/30 border border-white/10 rounded-xl p-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.poster}
                            alt=""
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_POSTER;
                            }}
                            className="w-10 h-14 object-cover rounded-lg shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-white truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-gray-400">
                              {item.type === 'movie' ? 'فيلم' : 'مسلسل'} • {item.subCategory}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            setCatalog((prev) => prev.filter((c) => c.id !== item.id))
                          }
                          className="p-2 rounded-xl bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white transition"
                          title="حذف العمل"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {adminTab === 'addons' && (
              <div className="space-y-6">
                <form onSubmit={handleAddAddon} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newAddonName}
                    onChange={(e) => setNewAddonName(e.target.value)}
                    placeholder="اسم السيرفر أو الإضافة"
                    className="bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white"
                  />
                  <input
                    type="url"
                    value={newAddonUrl}
                    onChange={(e) => setNewAddonUrl(e.target.value)}
                    placeholder="https://.../manifest.json"
                    className="bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white"
                  />
                  <button
                    type="submit"
                    className="py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold text-white"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    + إضافة سورس Stremio
                  </button>
                </form>

                <div className="space-y-2.5">
                  {addons.map((addon, idx) => (
                    <div
                      key={addon.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-black/35 border border-white/10 rounded-2xl p-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-white/10 text-gray-300">
                            #{idx + 1}
                          </span>
                          <span className="text-sm font-bold text-white truncate">{addon.name}</span>
                        </div>
                        <div className="text-xs text-gray-400 truncate mt-1">{addon.url}</div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => moveAddon(idx, -1)}
                          disabled={idx === 0}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => moveAddon(idx, 1)}
                          disabled={idx === addons.length - 1}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() =>
                            setAddons((prev) =>
                              prev.map((a) => (a.id === addon.id ? { ...a, enabled: !a.enabled } : a))
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            addon.enabled
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-white/10 text-gray-400'
                          }`}
                        >
                          {addon.enabled ? 'مفعل' : 'معطل'}
                        </button>
                        <button
                          onClick={() => setAddons((prev) => prev.filter((a) => a.id !== addon.id))}
                          className="p-2 rounded-xl bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminTab === 'users' && (
              <div className="space-y-3">
                {usersList.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 bg-black/35 border border-white/10 rounded-2xl p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center font-bold text-white">
                        {u.username.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{u.username}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              u.role === 'owner'
                                ? 'bg-amber-500/20 text-amber-300'
                                : u.role === 'admin'
                                ? 'bg-sky-500/20 text-sky-300'
                                : 'bg-white/10 text-gray-300'
                            }`}
                          >
                            {u.role === 'owner' ? 'المالك' : u.role === 'admin' ? 'مشرف' : 'عضو'}
                          </span>
                          {!u.approved && (
                            <span className="px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-300 text-[10px] font-bold">
                              بانتظار الموافقة
                            </span>
                          )}
                          {u.banned && (
                            <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-bold">
                              محظور
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {u.role !== 'owner' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {!u.approved && (
                          <button
                            onClick={() => handleUserAction(u, 'approve')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white"
                          >
                            موافقة وتفعيل
                          </button>
                        )}
                        {isOwnerUser && (
                          <button
                            onClick={() => handleUserAction(u, 'promote')}
                            className="px-3 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/40 text-sky-300 text-xs font-bold"
                          >
                            {u.role === 'admin' ? 'إزالة الإشراف' : 'ترقية لمشرف'}
                          </button>
                        )}
                        <button
                          onClick={() => handleUserAction(u, 'ban')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                            u.banned
                              ? 'bg-white/10 text-gray-200 hover:bg-white/20'
                              : 'bg-red-600/20 text-red-300 hover:bg-red-600 hover:text-white'
                          }`}
                        >
                          {u.banned ? 'فك الحظر' : 'حظر'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      )}

      {selectedMedia && (
        <PlayerErrorBoundary onClose={() => setSelectedMedia(null)}>
          <MediaDetailAndPlayerModal
            item={selectedMedia}
            onClose={() => setSelectedMedia(null)}
            addons={addons}
            onShareToChat={handleShareMediaToChat}
            accentColor={theme.accentColor}
            playerSignal={playerSignal}
            onSaveCustomStream={handleSaveCustomStream}
            currentUser={currentUser}
            watchParty={watchParty}
            onStartWatchParty={handleStartWatchParty}
            onSyncWatchPartyState={handleSyncWatchPartyState}
            onEndWatchParty={handleEndWatchParty}
            chatMessages={chatMessages}
            onQuickSendChatMessage={handleQuickSendFromPlayer}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        </PlayerErrorBoundary>
      )}

      {authModalOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-[#101522] border border-white/15 rounded-3xl p-6 sm:p-8 text-white shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">
                {authMode === 'login' ? 'تسجيل الدخول إلى Azozflix' : 'إنشاء حساب جديد'}
              </h3>
              <button
                onClick={() => setAuthModalOpen(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthMessage({ type: '', text: '' });
                }}
                className={`py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                  authMode === 'login' ? 'bg-white/15 text-white' : 'text-gray-400'
                }`}
              >
                دخول
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthMessage({ type: '', text: '' });
                }}
                className={`py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                  authMode === 'register' ? 'bg-white/15 text-white' : 'text-gray-400'
                }`}
              >
                حساب جديد
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-gray-400 block mb-1">اسم المستخدم</label>
                <input
                  type="text"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder="أدخل اسم المستخدم"
                  className="w-full bg-black/40 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div>
                <label className="text-xs text-gray-400 block mb-1">كلمة المرور</label>
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-black/40 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              {authMode === 'register' && (
                <div>
                  <label className="text-xs text-gray-400 block mb-1">تأكيد كلمة المرور</label>
                  <input
                    type="password"
                    value={authConfirmPassword}
                    onChange={(e) => setAuthConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-black/40 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/40"
                  />
                </div>
              )}

              {authMessage.text && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold ${
                    authMessage.type === 'success'
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-red-500/15 text-red-300 border border-red-500/30'
                  }`}
                >
                  {authMessage.text}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl font-bold text-sm text-white shadow-lg transition"
                style={{ backgroundColor: theme.accentColor }}
              >
                {authMode === 'login' ? 'دخول' : 'إرسال طلب التسجيل'}
              </button>
            </form>
          </div>
        </div>
      )}

      {profileModalOpen && currentUser && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-[#101522] border border-white/15 rounded-3xl p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold">إعدادات الملف الشخصي</h3>
              <button
                onClick={() => setProfileModalOpen(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-gray-300" />
                )}
              </div>
              <div>
                <div className="font-bold text-base">{currentUser.username}</div>
                <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  تغيير الصورة الرمزية
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleMobileAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4">
              <label className="text-xs text-gray-400 block mb-1.5">
                رمز قفل الملف الشخصي (4 أرقام — اتركه فارغاً لإلغاء القفل)
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  maxLength={4}
                  inputMode="numeric"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder={currentUser.pin ? 'مفعل حالياً (••••)' : 'مثال: 1234'}
                  className="flex-1 bg-black/40 border border-white/15 rounded-xl px-3.5 py-2 text-sm text-white"
                />
                <button
                  onClick={handleSaveProfilePin}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: theme.accentColor }}
                >
                  حفظ PIN
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AzozflixMain />
    </AppErrorBoundary>
  );
}
