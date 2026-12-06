import React, { useEffect, useState } from 'react';
import { Key, Wifi, WifiOff, Eye, EyeOff, RefreshCw, Trash2, CheckCircle2, Star, Layers } from 'lucide-react';
import {
  AI_CONFIG_EVENT,
  PROVIDERS,
  PROVIDER_MAP,
  loadAiConfig,
  saveAiConfig,
  resolveConfig,
  providerInfo,
  getChain,
  testProvider,
  listModels,
  detectProviderFromKey
} from './titiAi';

// ----------------------------------------------------------------------------
// Hook: حالة الاتصال الحالية (يتحدث تلقائياً عند تغيير الإعدادات)
// ----------------------------------------------------------------------------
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
  const chain = getChain(cfg);
  return {
    connected: chain.length > 0,
    providerName: chain[0] ? chain[0].name : '',
    providerCount: chain.length
  };
}

// ----------------------------------------------------------------------------
// لوحة الربط: الصق أي مفتاح API وسيتعرف تيتي على المزوّد تلقائياً
// ----------------------------------------------------------------------------
export default function AiProviderPanel({ accentColor = '#e50914', showToast, legacyGeminiKey = '' }) {
  const [config, setConfig] = useState(() => loadAiConfig());
  const [selected, setSelected] = useState(() => loadAiConfig().active);
  const [showKey, setShowKey] = useState(false);
  const [quickKey, setQuickKey] = useState('');
  const [quickMsg, setQuickMsg] = useState('');
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState({});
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
  const chain = getChain(resolved);
  const connected = chain.length > 0;
  const def = PROVIDER_MAP[selected];
  const info = providerInfo(resolved, selected);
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
    setQuickMsg(`✅ تم التعرف على المفتاح: ${PROVIDER_MAP[id].name} — صار هو المزوّد الرئيسي. اضغط "اختبار الاتصال" للتأكد.`);
    toast(`تم حفظ مفتاح ${PROVIDER_MAP[id].name}`);
  };

  const handleTest = async () => {
    setTesting(true);
    setResults((prev) => ({ ...prev, [selected]: { pending: true } }));
    const r = await testProvider(resolved, selected);
    setResults((prev) => ({ ...prev, [selected]: r }));
    setTesting(false);
    toast(r.ok ? `✅ ${def.name} يعمل` : `⚠️ ${def.name}: فشل الاتصال`);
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
            connected
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
          }`}
        >
          {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          {connected ? `متصل — ${chain[0].name} 🟢` : 'وضع محلي ذكي 🟡'}
        </span>
      </div>

      <p className="text-xs text-gray-300 mb-3 leading-relaxed">
        الصق أي مفتاح API هنا (OpenAI، NVIDIA، Claude، Gemini، Groq، OpenRouter، DeepSeek ...) وسيتعرف تيتي على المزوّد
        تلقائياً ويبدأ العمل به.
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
              <span className={`w-2 h-2 rounded-full ${hasKey(p.id) ? 'bg-emerald-400' : 'bg-gray-600'}`} />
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
            ملاحظة: سيرفرات NVIDIA غالباً تمنع الطلبات المباشرة من المتصفح (CORS). إذا ظهرت رسالة &quot;تعذر الاتصال&quot; فعّل
            خيار &quot;عبر البروكسي&quot; بالأسفل بعد نشر دالة Supabase المرفقة.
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
            تم الربط بنجاح ({result.model} — {result.ms}ms): {result.text}
          </p>
        )}
        {result && !result.pending && !result.ok && (
          <p className="text-xs font-bold text-red-300 bg-black/40 border border-red-500/25 rounded-xl p-3">
            ⚠️ {result.error}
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
