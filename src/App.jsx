import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, Search, Film, Tv,
  MessageSquare, Send, Shield, Settings, User, Lock, Unlock, LogOut,
  Plus, Trash2, ArrowUp, ArrowDown, Check, X, Sparkles, Subtitles,
  Upload, RefreshCw, AlertTriangle, Star, Calendar, Globe, Smartphone,
  Monitor, Eye, EyeOff, Mic, Square, CornerUpLeft, Share2, Palette,
  Download, CheckCircle2, Clock, Users, ChevronLeft, ChevronRight,
  Sliders, Link2, Radio, Info, Crown, Ban, Award, Terminal, Cpu,
  Wand2, Layers, Layout, Zap, Key, Wifi, WifiOff, SkipBack, SkipForward,
  MessageCircle, ChevronUp, ChevronDown
} from 'lucide-react';

// ============================================================================
// 1. CONSTANTS, EMBEDDED KEY, STORAGE KEYS & STRICT MEDIA NORMALIZER
// ============================================================================
const DEFAULT_TMDB_KEY = 'ed0a9e8e27ac279d7986435d51e6a5a6';

// المفتاح المدمج الأساسي (يدعم مفاتيح AIza ومفاتيح المصادقة AQ.)
const EMBEDDED_GEMINI_API_KEY = 'AQ.Ab8RN6IdFQHL8mJ_rERoufsyLcHoS8XCEuBz-5_lLSnte14Jkw';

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

  return {
    id: String(item.id || `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    tmdbId: item.tmdbId || item.id || '',
    imdbId: String(item.imdbId || item.imdb_id || (type === 'movie' ? 'tt1375666' : 'tt0903747')),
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
    customStreams: [
      {
        label: 'سيرفر Azozflix المباشر (1080p HLS)',
        url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        quality: '1080p'
      }
    ]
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
    customStreams: [
      {
        label: 'سيرفر Azozflix فائق الجودة (1080p)',
        url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        quality: '1080p'
      }
    ]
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
    customStreams: [
      {
        label: 'سيرفر Azozflix المباشر (1080p)',
        url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        quality: '1080p'
      }
    ]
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
// 2. STRICT ERROR BOUNDARIES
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
// 3. DEVICE DETECTION & SUBTITLE CONVERSION UTILITIES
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

function isStandardGeminiApiKey(key) {
  if (typeof key !== 'string') return false;
  const trimmed = key.trim();
  return /^AIza[A-Za-z0-9_-]{25,}$/.test(trimmed) || /^AQ\.[A-Za-z0-9._-]{20,}$/.test(trimmed);
}

function buildGeminiRequestConfig(key, bodyObj) {
  const trimmed = String(key || '').trim();
  const isAq = trimmed.startsWith('AQ.');
  const url = isAq
    ? 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
    : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(trimmed)}`;
  const headers = isAq
    ? { 'Content-Type': 'application/json', 'x-goog-api-key': trimmed }
    : { 'Content-Type': 'application/json' };
  return { url, init: { method: 'POST', headers, body: JSON.stringify(bodyObj) } };
}

// ============================================================================
// 4. TITI ("تيتي") DUAL-MODE INTELLIGENT ENGINE (GEMINI LIVE + SMART FALLBACK)
// ============================================================================
async function runTitiEngine({
  mode, // 'public' | 'private_admin'
  userMessage,
  sender,
  contextSnapshot,
  geminiApiKey
}) {
  const isOwner = sender?.role === 'owner' && sender?.username?.toLowerCase() === 'azoz';
  const cleanPrompt = userMessage.replace(/@?تيتي/gi, '').trim();
  const cleanKey = (geminiApiKey || '').trim();
  const hasStandardKey = isStandardGeminiApiKey(cleanKey);

  // MODE A: PUBLIC CHAT
  if (mode === 'public') {
    const publicSystemPrompt = `
أنت "تيتي" (Titi)، البوت الودود والمرح والذكي في الشات العام لمنصة البث السينمائي "Azozflix".
شخصيتك في الشات العام:
- خفيف دم، ودي، تمزح وتطقطق بأسلوب سعودي/عربي راقٍ ومضحك، وتحب الأفلام والمسلسلات وتقترح أعمال رهيبة من مكتبة المنصة.
- مهم جداً: في الشات العام أنت لا تنفذ أي أوامر تعديل أو برمجة أو إدارة نهائياً.
- إجمالي الأعمال المتوفرة حالياً في المنصة: ${contextSnapshot.totalMedia} عمل، ومن أبرزها: ${contextSnapshot.sampleTitles.join('، ')}.
- اجعل ردك قصيراً، طبيعياً، ذكياً، ومرحاً بدون أي تكرار آلي.
`;

    if (hasStandardKey) {
      try {
        const reqCfg = buildGeminiRequestConfig(cleanKey, {
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `المتحدث: ${sender?.username || 'عضو'} (${isOwner ? 'المالك azoz' : 'عضو'})\nسياق الشات:\n${contextSnapshot.recentChat}\n\nالرسالة:\n${userMessage}`
                }
              ]
            }
          ],
          systemInstruction: { parts: [{ text: publicSystemPrompt }] }
        });
        const res = await fetch(reqCfg.url, reqCfg.init);
        if (res.ok) {
          const data = await res.json();
          const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (replyText) {
            return { steps: [], reply: replyText.trim(), action: 'NONE', payload: {} };
          }
        }
      } catch {
        // Fall back to witty local engine
      }
    }

    const lower = cleanPrompt.toLowerCase();
    const titles = contextSnapshot.sampleTitles;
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

  // MODE B: TITI'S PRIVATE ROOM IN ADMIN DASHBOARD
  if (!isOwner) {
    return {
      steps: ['التحقق من هوية المرسل...'],
      reply: `عذراً يا ${sender?.username}، هذه الغرفة الخاصة وتنفيذ الأوامر الجذرية حصرية للمالك azoz فقط.`,
      action: 'NONE',
      payload: {}
    };
  }

  const privateSystemPrompt = `
أنت "تيتي" (Titi)، المعماري الأعلى والمطور المطلق الصلاحيات (SYSTEM ROOT) داخل غرفتك الخاصة في لوحة إدارة منصة "Azozflix".
المتحدث معك الآن هو المالك الوحيد للمنصة "azoz"، وأنت تفهم تلقائياً أن أي رسالة يرسلها في هذه الغرفة موجهة لك مباشرة بدون الحاجة لمنشن.
أجب بذكاء وسلاسة وتنوع ولا تكرر نفس العبارة على الأسئلة المختلفة.

حالة المنصة الحية الآن:
- عدد الأعمال: ${contextSnapshot.totalMedia} (${contextSnapshot.moviesCount} فيلم، ${contextSnapshot.seriesCount} مسلسل).
- الأعضاء المسجلون: ${contextSnapshot.usersSummary}.
- الإضافات النشطة: ${contextSnapshot.activeAddonsCount}.
- شريط الإعلان: "${contextSnapshot.announcement}".
- اللون الأساسي: "${contextSnapshot.accentColor}" | الخلفية: "${contextSnapshot.bgColor}".

أجب بصيغة JSON حصراً.
`;

  if (hasStandardKey) {
    try {
      const reqCfg = buildGeminiRequestConfig(cleanKey, {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `سجل المحادثة السابقة في الغرفة الخاصة:\n${contextSnapshot.recentChat}\n\nأمر المالك azoz الحالي:\n${userMessage}`
              }
            ]
          }
        ],
        systemInstruction: { parts: [{ text: privateSystemPrompt }] },
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              steps: { type: 'ARRAY', items: { type: 'STRING' } },
              reply: { type: 'STRING' },
              action: {
                type: 'STRING',
                enum: [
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
                ]
              },
              payload: {
                type: 'OBJECT',
                properties: {
                  accentColor: { type: 'STRING' },
                  bgColor: { type: 'STRING' },
                  surfaceColor: { type: 'STRING' },
                  cardRadius: { type: 'STRING' },
                  customCss: { type: 'STRING' },
                  customHtml: { type: 'STRING' },
                  tmdbQuery: { type: 'STRING' },
                  targetTitle: { type: 'STRING' },
                  mediaType: { type: 'STRING' },
                  categoryName: { type: 'STRING' },
                  userOp: { type: 'STRING' },
                  targetUser: { type: 'STRING' },
                  announcement: { type: 'STRING' },
                  addonName: { type: 'STRING' },
                  addonUrl: { type: 'STRING' }
                }
              }
            },
            required: ['steps', 'reply', 'action']
          }
        }
      });
      const res = await fetch(reqCfg.url, reqCfg.init);

      if (res.ok) {
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            steps: Array.isArray(parsed.steps) && parsed.steps.length ? parsed.steps : ['تحليل الفكرة وتنفيذها...'],
            reply: parsed.reply || 'تم التنفيذ بنجاح يا azoz!',
            action: parsed.action || 'NONE',
            payload: parsed.payload || {}
          };
        }
      }
    } catch {
      // Fall back to comprehensive built-in Root NLU Engine
    }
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
  const keyNotice = !cleanKey
    ? ' (ملاحظة: لم يتم ضبط مفتاح API بعد، ويمكن إضافته في تبويب الربط بالشبكة والتصميم).'
    : '';

  const smartGeneralReplies = [
    `سمّ يا azoz، بخصوص "${cleanQ}": أقدر أساعدك فيها أو أطبّقها لك مباشرة على واجهة Azozflix إذا تبي تعديل ألوان أو أقسام أو أعضاء أو إضافة أفلام من TMDB.${keyNotice}`,
    `فهمت عليك يا azoz بخصوص "${cleanQ}". عطني الأمر التنفيذي الواضح لو تبي تغيير ثيم، إضافة عمل، إدارة الأعضاء، أو تعديل الإعلانات وأنفذه قدامك فوراً.${keyNotice}`,
    `هلا بالمعزب azoz! بخصوص "${cleanQ}": الفكرة وصلت، وباستطاعتي تنفيذ التعديلات المتاحة على المنصة مباشرة أو مساعدتك في صياغة الأمر المطلوب.${keyNotice}`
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

// ============================================================================
// 5. UNIFIED AZOZFLIX HTML5 + HLS.JS + WEBVTT + WATCH TOGETHER PLAYER MODAL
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

  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [streams, setStreams] = useState([]);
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
    setLoadingStreams(true);
    setPlayerError('');
    const collected = [];

    if (Array.isArray(safeItem.customStreams)) {
      safeItem.customStreams.forEach((cs, idx) => {
        collected.push({
          id: `custom-${idx}`,
          addon: 'Azozflix Direct',
          title: cs.label || `سيرفر مخصص ${idx + 1}`,
          url: cs.url
        });
      });
    }

    const activeAddons = (Array.isArray(addons) ? addons : []).filter(
      (a) => a && a.enabled !== false && a.url
    );
    const endpointPath =
      safeItem.type === 'movie'
        ? `stream/movie/${safeItem.imdbId}.json`
        : `stream/series/${safeItem.imdbId}:${selectedSeason}:${selectedEpisode}.json`;

    const fetchWithProxies = async (targetUrl) => {
      const candidates = [
        targetUrl,
        `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`
      ];
      for (const candidate of candidates) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          const res = await fetch(candidate, { signal: controller.signal });
          clearTimeout(timeout);
          if (res.ok) {
            const data = await res.json();
            if (data && Array.isArray(data.streams)) return data.streams;
          }
        } catch {
          // Try next proxy
        }
      }
      return [];
    };

    await Promise.all(
      activeAddons.map(async (addon) => {
        const baseUrl = addon.url.replace(/\/manifest\.json\/?$/i, '');
        const fullUrl = `${baseUrl}/${endpointPath}`;
        const addonStreams = await fetchWithProxies(fullUrl);
        addonStreams.forEach((st, idx) => {
          if (st && typeof st.url === 'string' && st.url.startsWith('http')) {
            collected.push({
              id: `${addon.id}-${idx}`,
              addon: addon.name || 'Stremio Addon',
              title: st.title || st.name || `${addon.name} #${idx + 1}`,
              url: st.url
            });
          }
        });
      })
    );

    collected.push({
      id: 'azoz-demo-hls',
      addon: 'Azozflix Cloud',
      title: 'سيرفر البث السريع الاحتياطي (HLS 1080p)',
      url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
    });

    setStreams(collected);
    if (collected.length > 0 && !activeStreamUrl) {
      setActiveStreamUrl(collected[0].url);
      setActiveStreamLabel(collected[0].title);
    }
    setLoadingStreams(false);
  }, [safeItem, addons, selectedSeason, selectedEpisode, activeStreamUrl]);

  const fetchArabicSubtitles = useCallback(async () => {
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
  }, [fetchAddonStreams, fetchArabicSubtitles]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeStreamUrl) return;

    setPlayerError('');
    setPlayerStatus('جاري تهيئة البث...');

    if (hlsInstanceRef.current) {
      try {
        hlsInstanceRef.current.destroy();
      } catch {
        // ignore
      }
      hlsInstanceRef.current = null;
    }

    const isHls = /\.m3u8(\?|$)/i.test(activeStreamUrl);

    if (isHls && window.Hls && window.Hls.isSupported()) {
      const hls = new window.Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 60
      });
      hlsInstanceRef.current = hls;
      hls.loadSource(activeStreamUrl);
      hls.attachMedia(video);

      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        setPlayerStatus('متصل وجاهز');
        video.play().catch(() => {
          setPlayerStatus('اضغط زر التشغيل لبدء العرض');
        });
      });

      hls.on(window.Hls.Events.ERROR, (_, data) => {
        if (data?.fatal) {
          if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) {
            setPlayerStatus('إعادة محاولة الاتصال...');
            hls.startLoad();
          } else if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) {
            hls.