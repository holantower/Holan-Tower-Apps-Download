import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  createContext,
  useContext,
  type ChangeEvent,
  type FocusEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import type { AppContent, AppFeature, InstallStep, FaqItem } from '../defaultContent';
import { SiteView } from './SiteView';
import {
  APK_DOWNLOAD_URL,
  SafeImage,
  FEATURE_ICON_OPTIONS,
  isSafeImageSrc,
  isSafeExternalUrl,
  isSafeSupportLink,
  inferImageCategory,
  renderFeatureIcon,
} from '../lib/media';
import { fetchApiJson, formatFriendlyApiError } from '../lib/http';
import {
  Building2,
  Sparkles,
  LayoutGrid,
  Images,
  ListOrdered,
  Smartphone,
  HelpCircle,
  Globe,
  Save,
  CloudUpload,
  LogOut,
  Monitor,
  Tablet,
  Sun,
  Moon,
  Plus,
  Trash2,
  Upload,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Check,
  AlertCircle,
  Loader2,
  Eye,
  SlidersHorizontal,
  Link2,
  X,
  ChevronDown,
  Download,
  Layers,
  Megaphone,
  LayoutList,
  ArrowLeftRight,
} from 'lucide-react';

const StudioThemeContext = createContext<boolean>(false);

interface AdminStudioProps {
  initialContent: AppContent;
  adminToken: string;
  darkMode: boolean;
  onToggleTheme: () => void;
  onSave: (data: AppContent) => Promise<boolean>;
  onMigrateImages: () => Promise<AppContent | null>;
  onLogout: () => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
  toast?: { message: string; type: 'success' | 'error' } | null;
  onDismissToast?: () => void;
}

type StudioTab =
  | 'general'
  | 'links'
  | 'hero'
  | 'floating'
  | 'features'
  | 'screenshots'
  | 'install'
  | 'details'
  | 'faq'
  | 'cta'
  | 'footer';

type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

interface StudioCategory {
  id: StudioTab;
  label: string;
  desc: string;
  icon: ReactNode;
}

const STUDIO_CATEGORIES: StudioCategory[] = [
  {
    id: 'general',
    label: 'সাধারণ ও লোগো',
    desc: 'নাম, লোকেশন, লোগো ও মেনু বাটন',
    icon: <Building2 size={15} />,
  },
  {
    id: 'links',
    label: 'ডাউনলোড ও লিংক',
    desc: 'APK ডাউনলোড, ওয়েব, ফেসবুক ও সাপোর্ট লিংক',
    icon: <Download size={15} />,
  },
  {
    id: 'hero',
    label: 'হিরো সেকশন',
    desc: 'প্রধান শিরোনাম, বিবরণ, বাটন ও ছবি',
    icon: <Sparkles size={15} />,
  },
  {
    id: 'floating',
    label: 'হিরো ভাসমান কার্ড',
    desc: 'ফোন ব্যাজ, নোটিশ ও ডেসকো কার্ড',
    icon: <Layers size={15} />,
  },
  {
    id: 'features',
    label: 'ফিচারসমূহ',
    desc: 'সেকশন শিরোনাম ও সব ফিচার কার্ড',
    icon: <LayoutGrid size={15} />,
  },
  {
    id: 'screenshots',
    label: 'অ্যাপ স্ক্রিনশট',
    desc: 'স্লাইডারের শিরোনাম ও ছবি গ্যালারি',
    icon: <Images size={15} />,
  },
  {
    id: 'install',
    label: 'ইন্সটলেশন গাইড',
    desc: 'অ্যাপ ইন্সটলের ধাপ ও ছবি',
    icon: <ListOrdered size={15} />,
  },
  {
    id: 'details',
    label: 'অ্যাপ তথ্য ও সুবিধা',
    desc: 'ভার্সন, সাইজ, ডেভেলপার ও কেন ব্যবহার করবেন',
    icon: <Smartphone size={15} />,
  },
  {
    id: 'faq',
    label: 'FAQ (প্রশ্নোত্তর)',
    desc: 'সচরাচর জিজ্ঞাসিত প্রশ্ন ও উত্তর',
    icon: <HelpCircle size={15} />,
  },
  {
    id: 'cta',
    label: 'CTA ব্যানার',
    desc: 'নিচের ডাউনলোড ব্যানার ও সাপোর্ট বাটন',
    icon: <Megaphone size={15} />,
  },
  {
    id: 'footer',
    label: 'ফুটার ও যোগাযোগ',
    desc: 'ইমেইল, ফোন, ঠিকানা, ম্যাপ ও কপিরাইট',
    icon: <Globe size={15} />,
  },
];

const SECTION_ANCHORS: Record<StudioTab, string> = {
  general: 'top',
  links: 'hero',
  hero: 'hero',
  floating: 'hero-phone-badge',
  features: 'features',
  screenshots: 'screenshots',
  install: 'install',
  details: 'details',
  faq: 'faq',
  cta: 'download',
  footer: 'contact',
};

const SECTION_TOP_IDS = new Set([
  'top',
  'hero',
  'features',
  'screenshots',
  'install',
  'details',
  'faq',
  'download',
  'contact',
]);

const PREVIEW_SECTION_ORDER: Array<{ anchor: string; tab: StudioTab }> = [
  { anchor: 'hero', tab: 'hero' },
  { anchor: 'features', tab: 'features' },
  { anchor: 'screenshots', tab: 'screenshots' },
  { anchor: 'install', tab: 'install' },
  { anchor: 'details', tab: 'details' },
  { anchor: 'faq', tab: 'faq' },
  { anchor: 'download', tab: 'cta' },
  { anchor: 'contact', tab: 'footer' },
];

const PREVIEW_ANCHOR_TO_TAB: Record<string, StudioTab> = {
  'hero-phone-badge': 'floating',
  'hero-card-1': 'floating',
  'hero-card-2': 'floating',
  hero: 'hero',
  features: 'features',
  screenshots: 'screenshots',
  install: 'install',
  details: 'details',
  'app-details-card': 'details',
  faq: 'faq',
  download: 'cta',
  contact: 'footer',
};

function resolvePreviewIdToTab(id: string): StudioTab | null {
  if (PREVIEW_ANCHOR_TO_TAB[id]) return PREVIEW_ANCHOR_TO_TAB[id];
  if (id.startsWith('feature-item-')) return 'features';
  if (id.startsWith('screenshot-item-')) return 'screenshots';
  if (id.startsWith('install-step-')) return 'install';
  if (id.startsWith('why-item-')) return 'details';
  if (id.startsWith('faq-item-')) return 'faq';
  return null;
}

function detectCurrentPreviewTarget(
  win: Window,
  doc: Document,
  currentTab: StudioTab,
  root?: HTMLElement | null
): { tab: StudioTab; targetId: string } | null {
  const scrollEl = root || doc.getElementById('preview-root');
  const scrollY = Math.max(
    scrollEl?.scrollTop || 0,
    win.scrollY || 0,
    doc.documentElement.scrollTop || 0,
    doc.body?.scrollTop || 0
  );
  const vh =
    scrollEl?.clientHeight ||
    win.innerHeight ||
    doc.documentElement.clientHeight ||
    640;
  const vw =
    scrollEl?.clientWidth ||
    win.innerWidth ||
    doc.documentElement.clientWidth ||
    390;
  const scrollHeight = Math.max(
    scrollEl?.scrollHeight || 0,
    doc.documentElement.scrollHeight || 0,
    doc.body?.scrollHeight || 0
  );
  const maxScroll = Math.max(0, scrollHeight - vh);

  if (maxScroll > 40 && scrollY >= maxScroll - 36) {
    return { tab: 'footer', targetId: 'contact' };
  }

  if (scrollY < 32) {
    if (
      currentTab === 'general' ||
      currentTab === 'links' ||
      currentTab === 'floating'
    ) {
      return null;
    }
    return { tab: 'hero', targetId: 'hero' };
  }

  const focusY = vh * 0.45;
  let activeSection: { anchor: string; tab: StudioTab } | null = null;
  let maxVisible = -1;

  for (const item of PREVIEW_SECTION_ORDER) {
    const el = doc.getElementById(item.anchor);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.top <= focusY && rect.bottom >= focusY) {
      activeSection = item;
      break;
    }
    const visible = Math.max(
      0,
      Math.min(rect.bottom, vh) - Math.max(rect.top, 0)
    );
    if (visible > maxVisible) {
      maxVisible = visible;
      activeSection = item;
    }
  }

  if (!activeSection) {
    activeSection = PREVIEW_SECTION_ORDER[0];
  }

  const findClosestVerticalItem = (
    selector: string,
    tab: StudioTab
  ): { tab: StudioTab; targetId: string } | null => {
    const nodes = Array.from(doc.querySelectorAll<HTMLElement>(selector));
    let bestId: string | null = null;
    let bestDist = Infinity;

    for (const node of nodes) {
      if (!node.id) continue;
      const rect = node.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= vh) continue;
      const center = (rect.top + rect.bottom) / 2;
      const dist = Math.abs(center - focusY);
      if (dist < bestDist) {
        bestDist = dist;
        bestId = node.id;
      }
    }

    return bestId ? { tab, targetId: bestId } : null;
  };

  if (activeSection.tab === 'features') {
    return (
      findClosestVerticalItem('[id^="feature-item-"]', 'features') || {
        tab: 'features',
        targetId: 'features',
      }
    );
  }

  if (activeSection.tab === 'screenshots') {
    const sectionEl = doc.getElementById('screenshots');
    if (sectionEl) {
      const nodes = Array.from(
        sectionEl.querySelectorAll<HTMLElement>('[id^="screenshot-item-"]')
      );
      const centerX = vw / 2;
      let bestId: string | null = null;
      let bestDist = Infinity;

      for (const node of nodes) {
        if (!node.id) continue;
        const rect = node.getBoundingClientRect();
        if (rect.right <= 0 || rect.left >= vw) continue;
        const itemCenterX = (rect.left + rect.right) / 2;
        const dist = Math.abs(itemCenterX - centerX);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = node.id;
        }
      }

      if (bestId) return { tab: 'screenshots', targetId: bestId };
    }
    return { tab: 'screenshots', targetId: 'screenshots' };
  }

  if (activeSection.tab === 'install') {
    return (
      findClosestVerticalItem('[id^="install-step-"]', 'install') || {
        tab: 'install',
        targetId: 'install',
      }
    );
  }

  if (activeSection.tab === 'details') {
    return (
      findClosestVerticalItem(
        '#app-details-card, [id^="why-item-"]',
        'details'
      ) || { tab: 'details', targetId: 'details' }
    );
  }

  if (activeSection.tab === 'faq') {
    return (
      findClosestVerticalItem('[id^="faq-item-"]', 'faq') || {
        tab: 'faq',
        targetId: 'faq',
      }
    );
  }

  return { tab: activeSection.tab, targetId: activeSection.anchor };
}

async function uploadImageToServer(
  file: File,
  token: string,
  category: string,
  targetPath: string
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
    reader.readAsDataURL(file);
  });

  const { response, data: payload, rawText } = await fetchApiJson<{
    url?: string;
    error?: string;
  }>('/api/images/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      dataUrl,
      fileName: file.name,
      category,
      targetPath,
    }),
  });

  if (!response.ok || !payload?.url) {
    throw new Error(
      formatFriendlyApiError(
        response.status,
        payload?.error,
        rawText,
        'ImageKit আপলোড ব্যর্থ হয়েছে'
      )
    );
  }
  return String(payload.url);
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  error?: string;
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  rows = 3,
  hint,
  error,
}: TextFieldProps) {
  const isDark = useContext(StudioThemeContext);
  const inputBase = isDark
    ? 'bg-slate-950/75 text-slate-100 placeholder:text-slate-500'
    : 'bg-white text-slate-900 placeholder:text-slate-400';
  const borderClass = error
    ? 'border-amber-500/70 focus:border-amber-500 focus:ring-amber-500/20'
    : isDark
      ? 'border-slate-700/80 focus:border-emerald-500 focus:ring-emerald-500/20'
      : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/15';

  return (
    <div className="space-y-1">
      <label
        className={`block text-xs font-semibold tracking-wide ${
          isDark ? 'text-slate-300' : 'text-slate-700'
        }`}
      >
        {label}
      </label>
      {multiline ? (
        <textarea
          value={value}
          rows={rows}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 transition-all resize-y ${inputBase} ${borderClass}`}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 transition-all ${inputBase} ${borderClass}`}
        />
      )}
      {error && (
        <p
          className={`text-[11px] flex items-center gap-1 ${
            isDark ? 'text-amber-400' : 'text-amber-600'
          }`}
        >
          <AlertCircle size={12} /> {error}
        </p>
      )}
      {hint && !error && (
        <p className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface ImageFieldProps {
  label: string;
  value: string;
  targetPath: string;
  adminToken: string;
  onChange: (url: string) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
  aspectClass?: string;
  allowClear?: boolean;
  hint?: string;
}

function ImageField({
  label,
  value,
  targetPath,
  adminToken,
  onChange,
  onToast,
  aspectClass = 'h-32',
  allowClear = true,
  hint,
}: ImageFieldProps) {
  const isDark = useContext(StudioThemeContext);
  const fileRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const hasValidUrl = Boolean(value.trim()) && isSafeImageSrc(value);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const url = await uploadImageToServer(
        file,
        adminToken,
        inferImageCategory(targetPath),
        targetPath
      );
      onChange(url);
      onToast('ছবি সফলভাবে ImageKit-এ আপলোড হয়েছে! সেভ করতে "সেভ করুন" ক্লিক করুন।');
    } catch (err: any) {
      onToast('আপলোড ব্যর্থ হয়েছে: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className={`space-y-2 rounded-2xl border p-2.5 ${
        isDark
          ? 'bg-slate-950/50 border-slate-800'
          : 'bg-slate-50/90 border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-xs font-semibold ${
            isDark ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-all disabled:opacity-60"
          >
            {isUploading ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Upload size={12} />
            )}
            {isUploading ? 'আপলোড...' : 'আপলোড'}
          </button>
          {allowClear && value.trim() && (
            <button
              type="button"
              onClick={() => onChange('')}
              className={`inline-flex items-center justify-center p-1.5 rounded-lg transition-all ${
                isDark
                  ? 'bg-slate-800 hover:bg-red-600/90 text-slate-300 hover:text-white'
                  : 'bg-slate-200 hover:bg-red-500 text-slate-600 hover:text-white'
              }`}
              title="ছবি সরান"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUpload}
      />

      <div
        className={`relative w-full ${aspectClass} rounded-xl overflow-hidden border flex items-center justify-center ${
          isDark
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-200'
        }`}
      >
        {hasValidUrl ? (
          <SafeImage
            src={value}
            alt={label}
            className={`w-full h-full object-contain p-1 ${isUploading ? 'opacity-40' : ''}`}
          />
        ) : (
          <div
            className={`text-center text-xs px-4 ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            কোনো ছবি যুক্ত করা হয়নি
          </div>
        )}
        {isUploading && (
          <div
            className={`absolute inset-0 flex items-center justify-center ${
              isDark ? 'bg-slate-950/50' : 'bg-white/60'
            }`}
          >
            <Loader2 size={24} className="animate-spin text-emerald-500" />
          </div>
        )}
      </div>

      <div className="relative">
        <Link2
          size={13}
          className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
            isDark ? 'text-slate-500' : 'text-slate-400'
          }`}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://ik.imagekit.io/..."
          className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs outline-none focus:border-emerald-500 transition-all ${
            isDark
              ? 'bg-slate-900 border-slate-700/80 text-slate-200 placeholder:text-slate-600'
              : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-400'
          }`}
        />
      </div>
      {value.trim() && !isSafeImageSrc(value) && (
        <p
          className={`text-[11px] flex items-center gap-1 ${
            isDark ? 'text-amber-400' : 'text-amber-600'
          }`}
        >
          <AlertCircle size={12} /> সঠিক http/https ইমেজ URL দিন।
        </p>
      )}
      {hint && (
        <p className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface PreviewFrameProps {
  children: ReactNode;
  className?: string;
  frameRef: RefObject<HTMLIFrameElement | null>;
  onMountReady?: (doc: Document, root: HTMLElement) => void;
}

function PreviewFrame({
  children,
  className,
  frameRef,
  onMountReady,
}: PreviewFrameProps) {
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);
  const onMountReadyRef = useRef(onMountReady);

  useEffect(() => {
    onMountReadyRef.current = onMountReady;
  }, [onMountReady]);

  useEffect(() => {
    const iframe = frameRef.current;
    if (!iframe) return;

    const syncHeadAndMount = () => {
      const doc = iframe.contentDocument;
      if (!doc) return;

      doc.documentElement.lang = 'bn';
      doc.head.innerHTML = '';

      const base = doc.createElement('base');
      base.href = window.location.origin + '/';
      doc.head.appendChild(base);

      const styleNodes = document.head.querySelectorAll(
        'style, link[rel="stylesheet"], link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]'
      );
      styleNodes.forEach((node) => {
        doc.head.appendChild(node.cloneNode(true));
      });

      const scrollFix = doc.createElement('style');
      scrollFix.textContent = `
        html, body {
          margin: 0;
          padding: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
          overscroll-behavior: none;
        }
        #preview-root {
          width: 100%;
          height: 100%;
          overflow-y: auto;
          overflow-x: hidden;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          scroll-behavior: smooth;
        }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .studio-highlight-target {
          outline: 2.5px solid #10b981 !important;
          outline-offset: 4px !important;
          border-radius: 1.25rem !important;
          box-shadow: 0 0 0 6px rgba(16, 185, 129, 0.22), 0 14px 28px -8px rgba(16, 185, 129, 0.28) !important;
          transition: outline-color 0.2s ease, box-shadow 0.25s ease !important;
          position: relative;
          z-index: 6;
        }
        body.studio-sync-active [id^="feature-item-"],
        body.studio-sync-active [id^="screenshot-item-"],
        body.studio-sync-active [id^="install-step-"],
        body.studio-sync-active [id^="why-item-"],
        body.studio-sync-active [id^="faq-item-"],
        body.studio-sync-active #hero-phone-badge,
        body.studio-sync-active #hero-card-1,
        body.studio-sync-active #hero-card-2,
        body.studio-sync-active #app-details-card {
          cursor: pointer;
        }
        body.studio-sync-active [id^="feature-item-"]:not(.studio-highlight-target):hover,
        body.studio-sync-active [id^="screenshot-item-"]:not(.studio-highlight-target):hover,
        body.studio-sync-active [id^="install-step-"]:not(.studio-highlight-target):hover,
        body.studio-sync-active [id^="why-item-"]:not(.studio-highlight-target):hover,
        body.studio-sync-active [id^="faq-item-"]:not(.studio-highlight-target):hover,
        body.studio-sync-active #hero-phone-badge:not(.studio-highlight-target):hover,
        body.studio-sync-active #hero-card-1:not(.studio-highlight-target):hover,
        body.studio-sync-active #hero-card-2:not(.studio-highlight-target):hover,
        body.studio-sync-active #app-details-card:not(.studio-highlight-target):hover {
          outline: 1.5px dashed rgba(16, 185, 129, 0.65);
          outline-offset: 3px;
          border-radius: 1.25rem;
        }
      `;
      doc.head.appendChild(scrollFix);

      let root = doc.getElementById('preview-root');
      if (!root) {
        doc.body.innerHTML = '';
        root = doc.createElement('div');
        root.id = 'preview-root';
        doc.body.appendChild(root);
      }
      setMountNode(root);
      onMountReadyRef.current?.(doc, root);
    };

    const handleLoad = () => syncHeadAndMount();
    iframe.addEventListener('load', handleLoad);

    if (iframe.contentDocument?.readyState === 'complete') {
      syncHeadAndMount();
    }

    const seenHrefs = new Set<string>();
    const observer = new MutationObserver((mutations) => {
      const doc = iframe.contentDocument;
      if (!doc) return;
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (
            node instanceof HTMLElement &&
            (node.tagName === 'STYLE' ||
              (node.tagName === 'LINK' &&
                node.getAttribute('rel') === 'stylesheet'))
          ) {
            const href = node.getAttribute('href');
            if (href) {
              if (seenHrefs.has(href)) return;
              seenHrefs.add(href);
            }
            doc.head.appendChild(node.cloneNode(true));
          }
        });
      });
    });
    observer.observe(document.head, { childList: true });

    return () => {
      iframe.removeEventListener('load', handleLoad);
      observer.disconnect();
    };
  }, [frameRef]);

  return (
    <iframe
      ref={frameRef}
      srcDoc="<!doctype html><html lang='bn'><head></head><body></body></html>"
      title="লাইভ ওয়েবসাইট প্রিভিউ"
      className={className}
    >
      {mountNode ? createPortal(children, mountNode) : null}
    </iframe>
  );
}

export function AdminStudio({
  initialContent,
  adminToken,
  darkMode,
  onToggleTheme,
  onSave,
  onMigrateImages,
  onLogout,
  onToast,
  toast,
  onDismissToast,
}: AdminStudioProps) {
  const [draft, setDraft] = useState<AppContent>(initialContent);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(initialContent)
  );
  const [activeTab, setActiveTab] = useState<StudioTab>('general');
  const [categoryViewMode, setCategoryViewMode] = useState<'all' | 'single'>('all');
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [isSaving, setIsSaving] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [isAddingScreenshot, setIsAddingScreenshot] = useState(false);
  const [showUnsavedPrompt, setShowUnsavedPrompt] = useState(false);
  const [openIconPickerIdx, setOpenIconPickerIdx] = useState<number | null>(null);
  const [isPreviewSyncEnabled, setIsPreviewSyncEnabled] = useState(true);
  const [previewReadyTick, setPreviewReadyTick] = useState(0);
  const [activeHighlightTarget, setActiveHighlightTarget] = useState<string | null>(
    null
  );

  const newScreenshotInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const editorScrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Partial<Record<StudioTab, HTMLElement | null>>>({});
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const previewDocRef = useRef<Document | null>(null);
  const previewRootRef = useRef<HTMLElement | null>(null);
  const previewScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticScrollUntilRef = useRef<number>(0);
  const previewProgrammaticScrollUntilRef = useRef<number>(0);
  const lastPreviewTargetRef = useRef<string>('top');
  const pendingEditorSyncRef = useRef<{ tab: StudioTab; targetId: string } | null>(
    null
  );
  const pinnedSelectionRef = useRef<{
    tab: StudioTab;
    targetId: string;
    scrollY: number;
    pinnedAt: number;
  } | null>(null);
  const isPreviewSyncEnabledRef = useRef(isPreviewSyncEnabled);
  const activeTabRef = useRef(activeTab);
  const categoryViewModeRef = useRef(categoryViewMode);
  const mobilePaneRef = useRef(mobilePane);

  const isDark = darkMode;

  useEffect(() => {
    isPreviewSyncEnabledRef.current = isPreviewSyncEnabled;
  }, [isPreviewSyncEnabled]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    categoryViewModeRef.current = categoryViewMode;
  }, [categoryViewMode]);

  useEffect(() => {
    mobilePaneRef.current = mobilePane;
  }, [mobilePane]);

  const handlePreviewMountReady = useCallback((doc: Document, root: HTMLElement) => {
    previewDocRef.current = doc;
    previewRootRef.current = root;
    setPreviewReadyTick((t) => t + 1);
  }, []);

  const getPreviewScrollTop = useCallback(() => {
    const doc = previewDocRef.current || previewIframeRef.current?.contentDocument;
    const win = doc?.defaultView || previewIframeRef.current?.contentWindow;
    const root = previewRootRef.current || doc?.getElementById('preview-root');
    return Math.max(
      root?.scrollTop || 0,
      win?.scrollY || 0,
      doc?.documentElement?.scrollTop || 0,
      doc?.body?.scrollTop || 0
    );
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevHtmlHeight = html.style.height;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevBodyHeight = body.style.height;
    const prevBodyPosition = body.style.position;
    const prevBodyWidth = body.style.width;
    const prevBodyInset = body.style.inset;

    window.scrollTo(0, 0);
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    html.style.height = '100%';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    body.style.height = '100%';
    body.style.position = 'fixed';
    body.style.inset = '0';
    body.style.width = '100%';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      html.style.height = prevHtmlHeight;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
      body.style.height = prevBodyHeight;
      body.style.position = prevBodyPosition;
      body.style.inset = prevBodyInset;
      body.style.width = prevBodyWidth;
      if (previewScrollTimerRef.current) clearTimeout(previewScrollTimerRef.current);
      if (editorSyncTimerRef.current) clearTimeout(editorSyncTimerRef.current);
    };
  }, []);

  const applyPreviewHighlight = useCallback(
    (targetId: string | null) => {
      const doc = previewDocRef.current || previewIframeRef.current?.contentDocument;
      if (!doc) return;

      doc.body?.classList.toggle(
        'studio-sync-active',
        isPreviewSyncEnabledRef.current
      );

      doc.querySelectorAll('.studio-highlight-target').forEach((el) => {
        el.classList.remove('studio-highlight-target');
      });

      if (!targetId || targetId === 'top') {
        return;
      }

      const el = doc.getElementById(targetId);
      if (el) {
        el.classList.add('studio-highlight-target');
      }
    },
    []
  );

  // Keep preview highlight in sync when target, toggle state, iframe mount, or draft items update
  useEffect(() => {
    const id = setTimeout(() => {
      applyPreviewHighlight(activeHighlightTarget);
    }, 30);
    return () => clearTimeout(id);
  }, [
    activeHighlightTarget,
    isPreviewSyncEnabled,
    previewReadyTick,
    draft,
    applyPreviewHighlight,
  ]);

  const scrollEditorDomToTarget = useCallback(
    (tabId: StudioTab, targetId: string) => {
      programmaticScrollUntilRef.current = Date.now() + 1800;
      const isItem = !SECTION_TOP_IDS.has(targetId);

      const performScroll = (behavior: ScrollBehavior, allowFallback: boolean) => {
        const container = editorScrollRef.current;
        if (!container) return false;
        const containerRect = container.getBoundingClientRect();
        if (containerRect.height === 0) return false;

        const targetEl = isItem
          ? itemRefs.current[targetId]
          : sectionRefs.current[tabId];
        if (!targetEl) {
          if (!allowFallback) return false;
          if (categoryViewModeRef.current === 'single') {
            container.scrollTo({ top: 0, behavior });
            return true;
          }
          const fallbackEl = sectionRefs.current[tabId];
          if (!fallbackEl) return false;
          const fbTop =
            fallbackEl.getBoundingClientRect().top -
            containerRect.top +
            container.scrollTop;
          container.scrollTo({ top: Math.max(0, fbTop - 12), behavior });
          return true;
        }

        const targetRect = targetEl.getBoundingClientRect();
        const rawTop = targetRect.top - containerRect.top + container.scrollTop;
        const desiredTop = isItem
          ? Math.max(
              0,
              rawTop -
                Math.max(16, (container.clientHeight - targetRect.height) / 2)
            )
          : Math.max(0, rawTop - 12);

        container.scrollTo({ top: desiredTop, behavior });
        return true;
      };

      setActiveHighlightTarget(targetId);

      let attempts = 0;
      const tryScroll = () => {
        attempts += 1;
        const isLastTry = attempts >= 5;
        const done = performScroll(
          attempts === 1 ? 'smooth' : 'auto',
          isLastTry
        );
        if (!done && !isLastTry) {
          setTimeout(tryScroll, 85);
        }
      };

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          tryScroll();
        });
      });
      // Re-center once after layout/images settle so exact step lands dead-center
      setTimeout(() => {
        if (lastPreviewTargetRef.current === targetId) {
          performScroll('smooth', true);
        }
      }, 320);
    },
    []
  );

  const syncEditorToTarget = useCallback(
    (tabId: StudioTab, targetId: string, pin = false) => {
      programmaticScrollUntilRef.current = Date.now() + 1800;
      activeTabRef.current = tabId;
      lastPreviewTargetRef.current = targetId;
      setActiveTab(tabId);
      setActiveHighlightTarget(targetId);
      applyPreviewHighlight(targetId);
      setOpenIconPickerIdx(null);

      if (pin) {
        previewProgrammaticScrollUntilRef.current = Date.now() + 700;
        if (editorSyncTimerRef.current) {
          clearTimeout(editorSyncTimerRef.current);
          editorSyncTimerRef.current = null;
        }
        pinnedSelectionRef.current = {
          tab: tabId,
          targetId,
          scrollY: getPreviewScrollTop(),
          pinnedAt: Date.now(),
        };
      }

      const isDesktop =
        typeof window !== 'undefined' && window.innerWidth >= 1024;
      if (!isDesktop && mobilePaneRef.current !== 'editor') {
        pendingEditorSyncRef.current = { tab: tabId, targetId };
        return;
      }

      pendingEditorSyncRef.current = null;
      setTimeout(() => {
        scrollEditorDomToTarget(tabId, targetId);
      }, 60);
    },
    [scrollEditorDomToTarget, applyPreviewHighlight, getPreviewScrollTop]
  );

  const handlePreviewSelectTarget = useCallback(
    (targetId: string) => {
      if (!isPreviewSyncEnabledRef.current) return;
      const mappedTab = resolvePreviewIdToTab(targetId);
      if (!mappedTab) return;
      if (editorSyncTimerRef.current) {
        clearTimeout(editorSyncTimerRef.current);
        editorSyncTimerRef.current = null;
      }
      syncEditorToTarget(mappedTab, targetId, true);
    },
    [syncEditorToTarget]
  );

  useEffect(() => {
    const doc = previewDocRef.current || previewIframeRef.current?.contentDocument;
    const win = doc?.defaultView || previewIframeRef.current?.contentWindow;
    const root = previewRootRef.current || doc?.getElementById('preview-root');
    if (!win || !doc) return;

    const handlePreviewScroll = () => {
      if (!isPreviewSyncEnabledRef.current) return;
      if (Date.now() < previewProgrammaticScrollUntilRef.current) return;

      if (editorSyncTimerRef.current) clearTimeout(editorSyncTimerRef.current);
      editorSyncTimerRef.current = setTimeout(() => {
        if (!isPreviewSyncEnabledRef.current) return;
        if (Date.now() < previewProgrammaticScrollUntilRef.current) return;

        // If the user explicitly clicked a step/card to highlight it, keep it pinned until they scroll well away
        const pinned = pinnedSelectionRef.current;
        if (pinned) {
          const currentScrollY = getPreviewScrollTop();
          if (
            Date.now() - pinned.pinnedAt < 800 ||
            Math.abs(currentScrollY - pinned.scrollY) < 240
          ) {
            return;
          }
          pinnedSelectionRef.current = null;
        }

        const detected = detectCurrentPreviewTarget(
          win,
          doc,
          activeTabRef.current,
          root
        );
        if (!detected) return;

        if (
          detected.tab !== activeTabRef.current ||
          detected.targetId !== lastPreviewTargetRef.current
        ) {
          syncEditorToTarget(detected.tab, detected.targetId, false);
        }
      }, 95);
    };

    root?.addEventListener('scroll', handlePreviewScroll, { passive: true });
    win.addEventListener('scroll', handlePreviewScroll, { passive: true });
    doc.addEventListener('scroll', handlePreviewScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      root?.removeEventListener('scroll', handlePreviewScroll);
      win.removeEventListener('scroll', handlePreviewScroll);
      doc.removeEventListener('scroll', handlePreviewScroll, true);
    };
  }, [previewReadyTick, syncEditorToTarget, getPreviewScrollTop]);

  const handleTogglePreviewSync = () => {
    const next = !isPreviewSyncEnabled;
    if (!next) {
      pendingEditorSyncRef.current = null;
      pinnedSelectionRef.current = null;
      if (editorSyncTimerRef.current) {
        clearTimeout(editorSyncTimerRef.current);
      }
    } else if (previewScrollTimerRef.current) {
      clearTimeout(previewScrollTimerRef.current);
    }
    setIsPreviewSyncEnabled(next);
    onToast(
      next
        ? 'সিঙ্ক অন — প্রিভিউ থেকে এডিটরে যাবে (এডিটরে নিচে গেলেও প্রিভিউ নড়বে না)।'
        : 'সিঙ্ক অফ — এডিটরে যে অংশে যাবেন প্রিভিউ সেই অংশেই যাবে।'
    );
  };

  const setItemRef = (id: string) => (el: HTMLElement | null) => {
    itemRefs.current[id] = el;
  };

  const itemHighlightClass = (id: string) =>
    activeHighlightTarget === id
      ? isDark
        ? 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-950/35 shadow-lg shadow-emerald-500/20 transition-all duration-200'
        : 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/80 shadow-lg shadow-emerald-500/20 transition-all duration-200'
      : '';

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== savedSnapshot,
    [draft, savedSnapshot]
  );

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsCategoryMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsCategoryMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const activeCategory =
    STUDIO_CATEGORIES.find((cat) => cat.id === activeTab) || STUDIO_CATEGORIES[0];

  const getCategoryCount = (id: StudioTab): number | null => {
    switch (id) {
      case 'features':
        return draft.features.length;
      case 'screenshots':
        return draft.interfaceImages.length;
      case 'install':
        return draft.installSteps.length;
      case 'faq':
        return draft.faqs.length;
      case 'details':
        return (draft.whyFeatures || []).length;
      default:
        return null;
    }
  };

  const scrollPreviewToTarget = (
    targetId: string,
    delayMs = 50,
    force = false
  ) => {
    // When Live Preview Sync is ON, only Preview controls Editor — never let Editor scroll Preview
    if (isPreviewSyncEnabledRef.current) return;

    if (!force && lastPreviewTargetRef.current === targetId) return;
    lastPreviewTargetRef.current = targetId;

    if (previewScrollTimerRef.current) clearTimeout(previewScrollTimerRef.current);
    previewScrollTimerRef.current = setTimeout(() => {
      if (isPreviewSyncEnabledRef.current) return;
      const doc = previewDocRef.current || previewIframeRef.current?.contentDocument;
      const win = doc?.defaultView || previewIframeRef.current?.contentWindow;
      const root = previewRootRef.current || doc?.getElementById('preview-root');
      if (!win || !doc) return;

      previewProgrammaticScrollUntilRef.current = Date.now() + 750;
      if (targetId === 'top') {
        root?.scrollTo({ top: 0, behavior: 'smooth' });
        win.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const target = doc.getElementById(targetId);
      if (target) {
        const isSectionAnchor = SECTION_TOP_IDS.has(targetId);
        target.scrollIntoView({
          behavior: 'smooth',
          block: isSectionAnchor ? 'start' : 'center',
          inline: 'center',
        });
      }
    }, delayMs);
  };

  const scrollPreviewToSection = (tabId: StudioTab, delayMs = 60, force = false) => {
    scrollPreviewToTarget(SECTION_ANCHORS[tabId], delayMs, force);
  };

  const handleItemFocus = (
    e: FocusEvent,
    tabId: StudioTab,
    targetId: string
  ) => {
    e.stopPropagation();
    pinnedSelectionRef.current = null;
    if (activeTab !== tabId) {
      setActiveTab(tabId);
    }
    setActiveHighlightTarget(targetId);
    applyPreviewHighlight(targetId);
    if (!isPreviewSyncEnabledRef.current) {
      scrollPreviewToTarget(targetId, 40, false);
    }
  };

  const handleSectionFocus = (tabId: StudioTab) => {
    pinnedSelectionRef.current = null;
    const anchor = SECTION_ANCHORS[tabId];
    setActiveHighlightTarget(anchor);
    applyPreviewHighlight(anchor);
    if (activeTab !== tabId || lastPreviewTargetRef.current !== anchor) {
      setActiveTab(tabId);
      if (!isPreviewSyncEnabledRef.current) {
        scrollPreviewToTarget(anchor, 40, false);
      }
    }
  };

  const handleSelectAllCategories = () => {
    const alreadyAll = categoryViewMode === 'all';
    setCategoryViewMode('all');
    setIsCategoryMenuOpen(false);
    setOpenIconPickerIdx(null);
    if (alreadyAll) {
      programmaticScrollUntilRef.current = Date.now() + 650;
      setActiveTab('general');
      editorScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      scrollPreviewToSection('general', 40, true);
      return;
    }
    programmaticScrollUntilRef.current = Date.now() + 650;
    setTimeout(() => {
      const target = sectionRefs.current[activeTab];
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        editorScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
      scrollPreviewToSection(activeTab, 40, true);
    }, 50);
  };

  const handleSelectCategory = (tabId: StudioTab) => {
    setActiveTab(tabId);
    setCategoryViewMode('single');
    setIsCategoryMenuOpen(false);
    setOpenIconPickerIdx(null);
    programmaticScrollUntilRef.current = Date.now() + 450;
    editorScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    scrollPreviewToSection(tabId, 40, true);
  };

  const handleEditorScroll = () => {
    if (categoryViewMode !== 'all') return;
    if (Date.now() < programmaticScrollUntilRef.current) return;
    const container = editorScrollRef.current;
    if (!container) return;

    const containerTop = container.getBoundingClientRect().top;
    const probeY = containerTop + 110;
    let detected: StudioTab = STUDIO_CATEGORIES[0].id;

    for (const cat of STUDIO_CATEGORIES) {
      const el = sectionRefs.current[cat.id];
      if (!el) continue;
      if (el.getBoundingClientRect().top <= probeY) {
        detected = cat.id;
      } else {
        break;
      }
    }

    if (detected !== activeTab) {
      setActiveTab(detected);
      scrollPreviewToSection(detected, 70, true);
    }
  };

  const showSection = (id: StudioTab) =>
    categoryViewMode === 'all' || activeTab === id;

  const sectionCardClass = (id: StudioTab) => {
    const anchor = SECTION_ANCHORS[id];
    const hasSpecificChildHighlighted = Boolean(
      activeHighlightTarget &&
        !SECTION_TOP_IDS.has(activeHighlightTarget) &&
        resolvePreviewIdToTab(activeHighlightTarget) === id
    );
    const isHighlighted =
      !hasSpecificChildHighlighted && activeHighlightTarget === anchor;

    if (categoryViewMode !== 'all') {
      return `space-y-3.5 rounded-2xl ${
        isHighlighted ? 'ring-2 ring-emerald-500/70 p-2 -m-2 transition-all' : ''
      }`;
    }
    const isActive =
      !hasSpecificChildHighlighted && (activeTab === id || isHighlighted);
    if (isDark) {
      return `scroll-mt-3 rounded-2xl border p-3.5 transition-all ${
        isHighlighted
          ? 'bg-slate-950/75 border-emerald-500 ring-2 ring-emerald-500/80 shadow-lg shadow-emerald-500/15'
          : isActive
            ? 'bg-slate-950/65 border-emerald-500/45 shadow-lg shadow-emerald-950/20'
            : 'bg-slate-950/35 border-slate-800/80'
      }`;
    }
    return `scroll-mt-3 rounded-2xl border p-3.5 transition-all ${
      isHighlighted
        ? 'bg-white border-emerald-500 ring-2 ring-emerald-500/80 shadow-lg shadow-emerald-500/15'
        : isActive
          ? 'bg-white border-emerald-500/50 shadow-md shadow-emerald-500/10'
          : 'bg-white/80 border-slate-200'
    }`;
  };

  const subCardClass = isDark
    ? 'scroll-mt-3 rounded-2xl bg-slate-950/60 border border-slate-800 p-3 space-y-2.5'
    : 'scroll-mt-3 rounded-2xl bg-slate-50/90 border border-slate-200 p-3 space-y-2.5';

  const getSubCardClass = (id: string) => {
    if (activeHighlightTarget === id) {
      return isDark
        ? 'scroll-mt-3 rounded-2xl bg-emerald-950/40 border-2 border-emerald-500 ring-2 ring-emerald-500/40 shadow-lg shadow-emerald-500/20 p-3 space-y-2.5 transition-all duration-200'
        : 'scroll-mt-3 rounded-2xl bg-emerald-50/90 border-2 border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg shadow-emerald-500/15 p-3 space-y-2.5 transition-all duration-200';
    }
    return subCardClass;
  };

  const sectionHeaderBorder = isDark
    ? 'pb-2 border-b border-slate-800'
    : 'pb-2 border-b border-slate-200';

  const sectionHeadingText = isDark
    ? 'text-sm sm:text-base font-bold text-white'
    : 'text-sm sm:text-base font-bold text-slate-900';

  const sectionSubText = isDark
    ? 'text-[11px] sm:text-xs text-slate-400 mt-0.5'
    : 'text-[11px] sm:text-xs text-slate-500 mt-0.5';

  const iconBtnClass = isDark
    ? 'p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 transition-colors'
    : 'p-1.5 rounded-lg bg-slate-200/80 hover:bg-slate-300/80 text-slate-600 disabled:opacity-30 transition-colors';

  const deleteBtnClass = isDark
    ? 'p-1.5 rounded-lg bg-slate-800 hover:bg-red-600/90 text-slate-300 hover:text-white transition-colors'
    : 'p-1.5 rounded-lg bg-slate-200/80 hover:bg-red-500 text-slate-600 hover:text-white transition-colors';

  const secondaryBtnClass = isDark
    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200';

  const updateField = <K extends keyof AppContent>(key: K, value: AppContent[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateFeature = (idx: number, patch: Partial<AppFeature>) => {
    setDraft((prev) => {
      const next = [...prev.features];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, features: next };
    });
  };

  const updateInstallStep = (idx: number, patch: Partial<InstallStep>) => {
    setDraft((prev) => {
      const next = [...prev.installSteps];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, installSteps: next };
    });
  };

  const updateFaq = (idx: number, patch: Partial<FaqItem>) => {
    setDraft((prev) => {
      const next = [...prev.faqs];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, faqs: next };
    });
  };

  const handleSave = async (): Promise<boolean> => {
    setIsSaving(true);
    try {
      const ok = await onSave(draft);
      if (ok) {
        setSavedSnapshot(JSON.stringify(draft));
      }
      return ok;
    } finally {
      setIsSaving(false);
    }
  };

  const handleMigrate = async () => {
    setIsMigrating(true);
    try {
      const updated = await onMigrateImages();
      if (updated) {
        setDraft(updated);
        setSavedSnapshot(JSON.stringify(updated));
      }
    } finally {
      setIsMigrating(false);
    }
  };

  const handleReset = () => {
    try {
      setDraft(JSON.parse(savedSnapshot) as AppContent);
      onToast('অসংরক্ষিত পরিবর্তন বাতিল করা হয়েছে।');
    } catch {
      setDraft(initialContent);
    }
  };

  const handleExitRequest = () => {
    if (isDirty) {
      setShowUnsavedPrompt(true);
    } else {
      onLogout();
    }
  };

  const handleQuickAddScreenshotUpload = async (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsAddingScreenshot(true);
    try {
      const nextIdx = draft.interfaceImages.length;
      const url = await uploadImageToServer(
        file,
        adminToken,
        'screenshots',
        `interfaceImages.${nextIdx}`
      );
      setDraft((prev) => ({
        ...prev,
        interfaceImages: [...prev.interfaceImages, url],
      }));
      scrollPreviewToTarget(`screenshot-item-${nextIdx}`, 120, true);
      onToast('নতুন স্ক্রিনশট আপলোড ও যুক্ত হয়েছে! সেভ করতে "সেভ করুন" চাপুন।');
    } catch (err: any) {
      onToast('স্ক্রিনশট আপলোড ব্যর্থ: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      setIsAddingScreenshot(false);
      e.target.value = '';
    }
  };

  const viewportWidthClass =
    viewport === 'mobile'
      ? `w-[390px] max-w-full rounded-[2rem] border-[6px] shadow-2xl ${
          isDark ? 'border-slate-700' : 'border-slate-300'
        }`
      : viewport === 'tablet'
        ? `w-[768px] max-w-full rounded-2xl border-4 shadow-2xl ${
            isDark ? 'border-slate-700' : 'border-slate-300'
          }`
        : `w-full rounded-xl border shadow-xl ${
            isDark ? 'border-slate-800' : 'border-slate-200'
          }`;

  const whyList = draft.whyFeatures || [];
  const downloadLinkVal = draft.downloadUrl ?? APK_DOWNLOAD_URL;
  const supportLinkVal = draft.supportLink ?? 'tel:+8801577601441';

  return (
    <StudioThemeContext.Provider value={isDark}>
      <div
        className={`fixed inset-0 w-full overflow-hidden overscroll-none flex flex-col font-admin tabular-nums transition-colors duration-200 ${
          isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}
      >
        {/* Slim Studio Top Bar */}
        <header
          className={`shrink-0 h-12 px-2.5 sm:px-4 border-b flex items-center justify-between gap-2 backdrop-blur-xl z-40 transition-colors ${
            isDark
              ? 'bg-slate-900/95 border-slate-800'
              : 'bg-white/95 border-slate-200 shadow-sm shadow-slate-200/50'
          }`}
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl border p-1 flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-slate-800 border-slate-700'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <SafeImage
                src={draft.logoUrl}
                alt="Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-sm tracking-tight truncate">
                  এডমিন প্যানেল
                </h1>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                    isDirty
                      ? isDark
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                      : isDark
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isDirty ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                  {isDirty ? 'অসংরক্ষিত' : 'সংরক্ষিত'}
                </span>
              </div>
              <p
                className={`text-[10px] truncate hidden sm:block ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {draft.buildingName} • লাইভ এডিটর ও প্রিভিউ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? 'লাইট মোডে যান' : 'ডার্ক মোডে যান'}
              aria-label={isDark ? 'লাইট মোড' : 'ডার্ক মোড'}
              className={`inline-flex items-center justify-center p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-semibold transition-all ${secondaryBtnClass}`}
            >
              {isDark ? (
                <Sun size={14} className="text-yellow-400" />
              ) : (
                <Moon size={14} className="text-slate-600" />
              )}
              <span className="hidden xl:inline ml-1.5">
                {isDark ? 'লাইট' : 'ডার্ক'}
              </span>
            </button>
            {isDirty && (
              <button
                type="button"
                onClick={handleReset}
                title="পরিবর্তন বাতিল"
                className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${secondaryBtnClass}`}
              >
                <RotateCcw size={13} />
                রিসেট
              </button>
            )}
            <button
              type="button"
              disabled={isMigrating}
              onClick={handleMigrate}
              title="ImageKit-এ সব ছবি সিঙ্ক করুন"
              className={`inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all disabled:opacity-60 ${
                isDark
                  ? 'bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border-blue-500/30'
                  : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
              }`}
            >
              {isMigrating ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <CloudUpload size={13} />
              )}
              <span className="hidden xl:inline">
                {isMigrating ? 'সিঙ্ক হচ্ছে...' : 'ImageKit সিঙ্ক'}
              </span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-emerald-500/20 transition-all disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : isDirty ? (
                <Save size={14} />
              ) : (
                <Check size={14} />
              )}
              <span>{isSaving ? 'সেভ...' : 'সেভ করুন'}</span>
            </button>
            <button
              type="button"
              onClick={handleExitRequest}
              className={`inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                isDark
                  ? 'bg-slate-800 hover:bg-red-600/20 hover:text-red-300 hover:border-red-500/30 text-slate-200 border border-slate-700'
                  : 'bg-slate-100 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-700 border border-slate-200'
              }`}
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">সাইট দেখুন</span>
            </button>
          </div>
        </header>

        {/* Inline unsaved warning bar (no window.confirm) */}
        {showUnsavedPrompt && (
          <div
            className={`shrink-0 px-3 sm:px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs z-30 ${
              isDark
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-200'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle size={15} className="shrink-0" />
              <span>আপনার কিছু পরিবর্তন এখনো সেভ করা হয়নি। বের হওয়ার আগে কী করতে চান?</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={async () => {
                  const ok = await handleSave();
                  if (ok) {
                    setShowUnsavedPrompt(false);
                    onLogout();
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
              >
                সেভ করে বের হন
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedPrompt(false);
                  onLogout();
                }}
                className="px-2.5 py-1 rounded-lg bg-red-600/90 hover:bg-red-600 text-white font-semibold"
              >
                সেভ না করে বের হন
              </button>
              <button
                type="button"
                onClick={() => setShowUnsavedPrompt(false)}
                className={`px-2.5 py-1 rounded-lg font-semibold ${secondaryBtnClass}`}
              >
                ফিরে যান
              </button>
            </div>
          </div>
        )}

        {/* Main Split Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left Pane: Admin Editor */}
          <aside
            className={`${
              mobilePane === 'editor' ? 'flex' : 'hidden'
            } lg:flex flex-col w-full lg:w-[440px] xl:w-[500px] shrink-0 border-r min-h-0 transition-colors ${
              isDark
                ? 'bg-slate-900 border-slate-800'
                : 'bg-slate-50/80 border-slate-200'
            }`}
          >
            {/* Slim Dual Category Bar Directly Under Header */}
            <div
              ref={dropdownRef}
              className={`relative shrink-0 px-2 py-1.5 sm:px-3 border-b z-20 ${
                isDark
                  ? 'border-slate-800 bg-slate-900/95'
                  : 'border-slate-200 bg-white/95'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {/* Option 1: All Categories stacked vertically */}
                <button
                  type="button"
                  onClick={handleSelectAllCategories}
                  className={`shrink-0 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border transition-all text-xs font-bold whitespace-nowrap ${
                    categoryViewMode === 'all'
                      ? isDark
                        ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-400 text-emerald-700 shadow-sm'
                      : isDark
                        ? 'bg-slate-950/75 border-slate-700/80 text-slate-300 hover:border-emerald-500/40 hover:bg-slate-800/70'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400/60 hover:bg-slate-50'
                  }`}
                >
                  <LayoutList size={14} />
                  <span>সকল ক্যাটাগরি</span>
                </button>

                {/* Option 2: Category List dropdown (shows live active category name) */}
                <button
                  type="button"
                  onClick={() => setIsCategoryMenuOpen((open) => !open)}
                  className={`flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition-all text-left ${
                    isCategoryMenuOpen || categoryViewMode === 'single'
                      ? isDark
                        ? 'bg-slate-800 border-emerald-500/60 ring-1 ring-emerald-500/20'
                        : 'bg-emerald-50/70 border-emerald-400 ring-1 ring-emerald-500/15'
                      : isDark
                        ? 'bg-slate-950/75 border-slate-700/80 hover:border-emerald-500/40 hover:bg-slate-800/70'
                        : 'bg-white border-slate-200 hover:border-emerald-400/60 hover:bg-slate-50'
                  }`}
                  aria-expanded={isCategoryMenuOpen}
                  aria-label="ক্যাটাগরি লিস্ট"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                        isDark
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                      }`}
                    >
                      {activeCategory.icon}
                    </span>
                    <span
                      className={`text-xs font-bold truncate ${
                        isDark ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {activeCategory.label}
                    </span>
                    {getCategoryCount(activeCategory.id) !== null && (
                      <span
                        className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 leading-none rounded border ${
                          isDark
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-emerald-100/80 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {getCategoryCount(activeCategory.id)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`hidden sm:inline text-[10px] font-semibold ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      লিস্ট
                    </span>
                    <ChevronDown
                      size={15}
                      className={`transition-transform duration-200 ${
                        isCategoryMenuOpen
                          ? 'rotate-180 text-emerald-500'
                          : isDark
                            ? 'text-slate-400'
                            : 'text-slate-500'
                      }`}
                    />
                  </div>
                </button>
              </div>

              <AnimatePresence>
                {isCategoryMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className={`absolute left-2 right-2 sm:left-3 sm:right-3 top-full mt-1.5 rounded-2xl border shadow-2xl overflow-hidden z-50 ${
                      isDark
                        ? 'bg-slate-900 border-slate-700/90 shadow-black/50'
                        : 'bg-white border-slate-200 shadow-slate-300/60'
                    }`}
                  >
                    <div className="max-h-[58vh] overflow-y-auto overscroll-contain p-1.5 space-y-0.5">
                      {STUDIO_CATEGORIES.map((cat) => {
                        const isActive = cat.id === activeTab;
                        const count = getCategoryCount(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => handleSelectCategory(cat.id)}
                            className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all border ${
                              isActive
                                ? isDark
                                  ? 'bg-emerald-600/20 border-emerald-500/40 text-white'
                                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                : isDark
                                  ? 'bg-transparent border-transparent hover:bg-slate-800/80 text-slate-300'
                                  : 'bg-transparent border-transparent hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                                  isActive
                                    ? isDark
                                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                      : 'bg-emerald-100 border-emerald-300 text-emerald-700'
                                    : isDark
                                      ? 'bg-slate-950/70 border-slate-800 text-slate-400'
                                      : 'bg-slate-50 border-slate-200 text-slate-500'
                                }`}
                              >
                                {cat.icon}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-semibold truncate">
                                  {cat.label}
                                </p>
                                <p
                                  className={`text-[10px] truncate ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                  }`}
                                >
                                  {cat.desc}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {count !== null && (
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                                    isActive
                                      ? isDark
                                        ? 'bg-emerald-500/25 text-emerald-200'
                                        : 'bg-emerald-200/80 text-emerald-800'
                                      : isDark
                                        ? 'bg-slate-800 text-slate-400'
                                        : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {count}
                                </span>
                              )}
                              {isActive && (
                                <Check size={15} className="text-emerald-500" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Active Editor Form */}
            <div className="relative flex-1 min-h-0 flex flex-col">
              {/* Compact Notification Banner Directly Under Category Bar */}
              <AnimatePresence>
                {toast && (
                  <div className="absolute top-2 inset-x-3 z-30 flex justify-center pointer-events-none">
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className={`pointer-events-auto max-w-full px-3 py-1.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
                        toast.type === 'error'
                          ? 'bg-red-600 text-white border-red-500'
                          : 'bg-emerald-600 text-white border-emerald-500'
                      }`}
                    >
                      <span className="truncate">{toast.message}</span>
                      {onDismissToast && (
                        <button
                          type="button"
                          onClick={onDismissToast}
                          className="opacity-80 hover:opacity-100 shrink-0"
                          aria-label="বন্ধ করুন"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              <div
                ref={editorScrollRef}
                onScroll={handleEditorScroll}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-4"
              >
              {showSection('general') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.general = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('general')}
                  className={sectionCardClass('general')}
                >
                  <div className="space-y-3.5">
                    <div className={sectionHeaderBorder}>
                      <h2 className={sectionHeadingText}>সাধারণ তথ্য ও লোগো</h2>
                      <p className={sectionSubText}>
                        বিল্ডিংয়ের নাম, ঠিকানা, লোগো ও মেনুর ডাউনলোড বাটন।
                      </p>
                    </div>
                    <TextField
                      label="বিল্ডিংয়ের নাম"
                      value={draft.buildingName}
                      onChange={(v) => updateField('buildingName', v)}
                      placeholder="হলান টাওয়ার"
                    />
                    <TextField
                      label="লোকেশন"
                      value={draft.location}
                      onChange={(v) => updateField('location', v)}
                      placeholder="হলান, দক্ষিণখান"
                    />
                    <TextField
                      label="উপরের মেনু ডাউনলোড বাটন লেখা"
                      value={draft.navDownloadText ?? 'ডাউনলোড'}
                      onChange={(v) => updateField('navDownloadText', v)}
                      placeholder="ডাউনলোড"
                    />
                    <ImageField
                      label="অ্যাপ / বিল্ডিং লোগো"
                      value={draft.logoUrl}
                      targetPath="logoUrl"
                      adminToken={adminToken}
                      onChange={(v) => updateField('logoUrl', v)}
                      onToast={onToast}
                      aspectClass="h-32"
                      allowClear={false}
                    />
                  </div>
                </div>
              )}

              {showSection('links') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.links = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('links')}
                  className={sectionCardClass('links')}
                >
                  <div className="space-y-3.5">
                    <div className={sectionHeaderBorder}>
                      <h2 className={sectionHeadingText}>ডাউনলোড ও গুরুত্বপূর্ণ লিংক</h2>
                      <p className={sectionSubText}>
                        এখান থেকে APK ডাউনলোড লিংক বদলালে পুরো ওয়েবসাইটের সব ডাউনলোড বাটন সাথে সাথে আপডেট হবে।
                      </p>
                    </div>
                    <TextField
                      label="অ্যাপ APK ডাউনলোড লিংক"
                      value={downloadLinkVal}
                      onChange={(v) => updateField('downloadUrl', v)}
                      placeholder="https://..."
                      error={
                        downloadLinkVal.trim() && !isSafeExternalUrl(downloadLinkVal)
                          ? 'সঠিক http:// বা https:// লিংক দিন।'
                          : undefined
                      }
                      hint="নেভবার, হিরো, অ্যাপ কার্ড, CTA ব্যানার ও ফ্লোটিং বাটনে এই লিংক ব্যবহৃত হবে।"
                    />
                    <TextField
                      label="ওয়েব ভার্সন লিংক"
                      value={draft.webLink}
                      onChange={(v) => updateField('webLink', v)}
                      placeholder="https://holantower.vercel.app/"
                      error={
                        draft.webLink.trim() && !isSafeExternalUrl(draft.webLink)
                          ? 'সঠিক http:// বা https:// লিংক দিন।'
                          : undefined
                      }
                    />
                    <TextField
                      label="ফেসবুক পেজ লিংক"
                      value={draft.fbLink}
                      onChange={(v) => updateField('fbLink', v)}
                      placeholder="https://www.facebook.com/holantower"
                      error={
                        draft.fbLink.trim() && !isSafeExternalUrl(draft.fbLink)
                          ? 'সঠিক http:// বা https:// লিংক দিন।'
                          : undefined
                      }
                    />
                    <TextField
                      label="সাপোর্ট বাটন লিংক"
                      value={supportLinkVal}
                      onChange={(v) => updateField('supportLink', v)}
                      placeholder="tel:+8801577601441 অথবা https://wa.me/..."
                      error={
                        supportLinkVal.trim() && !isSafeSupportLink(supportLinkVal)
                          ? 'http://, https://, tel: বা mailto: লিংক ব্যবহার করুন।'
                          : undefined
                      }
                      hint="খালি রাখলে সাপোর্ট বাটন ফুটারের যোগাযোগ অংশে নিয়ে যাবে।"
                    />
                  </div>
                </div>
              )}

              {showSection('hero') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.hero = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('hero')}
                  className={sectionCardClass('hero')}
                >
                  <div className="space-y-3.5">
                    <div className={sectionHeaderBorder}>
                      <h2 className={sectionHeadingText}>হিরো সেকশন</h2>
                      <p className={sectionSubText}>
                        উপরের শিরোনাম, বিবরণ, বাটন লেখা, মোবাইল স্ক্রিন ও ব্যাকগ্রাউন্ড ছবি।
                      </p>
                    </div>
                    <TextField
                      label="প্রধান শিরোনাম (লাইন ১)"
                      value={draft.heroTitle1}
                      onChange={(v) => updateField('heroTitle1', v)}
                    />
                    <TextField
                      label="রঙিন শিরোনাম (লাইন ২)"
                      value={draft.heroTitle2}
                      onChange={(v) => updateField('heroTitle2', v)}
                    />
                    <TextField
                      label="সাবটাইটেল / বিবরণ"
                      value={draft.heroSubtitle}
                      onChange={(v) => updateField('heroSubtitle', v)}
                      multiline
                      rows={3}
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <TextField
                        label="ডাউনলোড বাটন লেখা"
                        value={draft.heroDownloadBtnText ?? 'এখনই ডাউনলোড করুন'}
                        onChange={(v) => updateField('heroDownloadBtnText', v)}
                      />
                      <TextField
                        label="ওয়েব বাটন লেখা"
                        value={draft.heroWebBtnText ?? 'ওয়েব ভার্সন'}
                        onChange={(v) => updateField('heroWebBtnText', v)}
                      />
                    </div>
                    <ImageField
                      label="ফোন মকআপের ভেতরের ছবি"
                      value={draft.heroImageUrl}
                      targetPath="heroImageUrl"
                      adminToken={adminToken}
                      onChange={(v) => updateField('heroImageUrl', v)}
                      onToast={onToast}
                      aspectClass="h-40"
                    />
                    <ImageField
                      label="হিরো ব্যাকগ্রাউন্ড ছবি"
                      value={draft.heroBgImageUrl || ''}
                      targetPath="heroBgImageUrl"
                      adminToken={adminToken}
                      onChange={(v) => updateField('heroBgImageUrl', v)}
                      onToast={onToast}
                      aspectClass="h-32"
                      hint="শিরোনামের পেছনে নরমভাবে মিশে থাকা ব্যাকগ্রাউন্ড ছবি। খালি রাখলে ব্যাকগ্রাউন্ড ছবি দেখাবে না।"
                    />
                  </div>
                </div>
              )}

              {showSection('floating') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.floating = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('floating')}
                  className={sectionCardClass('floating')}
                >
                  <div className="space-y-3.5">
                    <div className={sectionHeaderBorder}>
                      <h2 className={sectionHeadingText}>হিরো ভাসমান কার্ড</h2>
                      <p className={sectionSubText}>
                        ফোন মকআপের ভেতরের ব্যাজ ও দুই পাশের ভাসমান কার্ডগুলোর লেখা পরিবর্তন করুন।
                      </p>
                    </div>

                    <div
                      ref={setItemRef('hero-phone-badge')}
                      onFocusCapture={(e) =>
                        handleItemFocus(e, 'floating', 'hero-phone-badge')
                      }
                      className={getSubCardClass('hero-phone-badge')}
                    >
                      <p
                        className={`text-xs font-bold ${
                          isDark ? 'text-emerald-400' : 'text-emerald-600'
                        }`}
                      >
                        ফোনের ভেতরের কার্ড
                      </p>
                      <TextField
                        label="শিরোনাম"
                        value={draft.heroPhoneBadgeTitle ?? 'সার্ভিস চার্জ'}
                        onChange={(v) => updateField('heroPhoneBadgeTitle', v)}
                      />
                      <TextField
                        label="ছোট লেখা"
                        value={draft.heroPhoneBadgeSubtitle ?? 'পরিশোধ সফল হয়েছে'}
                        onChange={(v) => updateField('heroPhoneBadgeSubtitle', v)}
                      />
                    </div>

                    <div
                      ref={setItemRef('hero-card-1')}
                      onFocusCapture={(e) =>
                        handleItemFocus(e, 'floating', 'hero-card-1')
                      }
                      className={getSubCardClass('hero-card-1')}
                    >
                      <p
                        className={`text-xs font-bold ${
                          isDark ? 'text-blue-400' : 'text-blue-600'
                        }`}
                      >
                        বাম পাশের নোটিশ কার্ড
                      </p>
                      <TextField
                        label="লেবেল"
                        value={draft.heroCard1Label ?? 'নোটিশ'}
                        onChange={(v) => updateField('heroCard1Label', v)}
                      />
                      <TextField
                        label="বার্তা"
                        value={draft.heroCard1Text ?? 'আগামীকাল লিফট মেইনটেন্যান্স চলবে'}
                        onChange={(v) => updateField('heroCard1Text', v)}
                        multiline
                        rows={2}
                      />
                    </div>

                    <div
                      ref={setItemRef('hero-card-2')}
                      onFocusCapture={(e) =>
                        handleItemFocus(e, 'floating', 'hero-card-2')
                      }
                      className={getSubCardClass('hero-card-2')}
                    >
                      <p
                        className={`text-xs font-bold ${
                          isDark ? 'text-emerald-400' : 'text-emerald-600'
                        }`}
                      >
                        ডান পাশের ডেসকো কার্ড
                      </p>
                      <TextField
                        label="লেবেল"
                        value={draft.heroCard2Label ?? 'ডেসকো ব্যালেন্স'}
                        onChange={(v) => updateField('heroCard2Label', v)}
                      />
                      <TextField
                        label="বার্তা"
                        value={draft.heroCard2Text ?? 'লাইভ ডেসকো ব্যালেন্স এখানেই'}
                        onChange={(v) => updateField('heroCard2Text', v)}
                        multiline
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              )}

              {showSection('features') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.features = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('features')}
                  className={sectionCardClass('features')}
                >
                  <div className="space-y-3.5">
                    <div className={`flex items-center justify-between gap-2 ${sectionHeaderBorder}`}>
                      <div>
                        <h2 className={sectionHeadingText}>
                          ফিচারসমূহ ({draft.features.length})
                        </h2>
                        <p className={sectionSubText}>
                          সেকশন শিরোনাম, ফিচার যোগ, আইকন বদল ও সাজানো।
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = draft.features.length;
                          setDraft((prev) => ({
                            ...prev,
                            features: [
                              ...prev.features,
                              {
                                icon: 'Smartphone',
                                title: 'নতুন ফিচার',
                                desc: 'ফিচারের বিস্তারিত এখানে লিখুন।',
                              },
                            ],
                          }));
                          setOpenIconPickerIdx(nextIdx);
                          scrollPreviewToTarget(`feature-item-${nextIdx}`, 100, true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow shrink-0"
                      >
                        <Plus size={14} />
                        যোগ করুন
                      </button>
                    </div>

                    <div className={subCardClass}>
                      <TextField
                        label="লাল ব্যাজ লেখা"
                        value={draft.featuresBadge ?? 'ফিচারসমূহ'}
                        onChange={(v) => updateField('featuresBadge', v)}
                      />
                      <TextField
                        label="সেকশন শিরোনাম"
                        value={draft.featuresTitle ?? 'বিল্ডিং ম্যানেজমেন্ট এখন আরও সহজ'}
                        onChange={(v) => updateField('featuresTitle', v)}
                      />
                      <TextField
                        label="সাবটাইটেল"
                        value={
                          draft.featuresSubtitle ??
                          'হলান টাওয়ার অ্যাপের মাধ্যমে আপনার দৈনন্দিন জীবনের সকল কাজ এখন এক ক্লিকেই সম্ভব।'
                        }
                        onChange={(v) => updateField('featuresSubtitle', v)}
                        multiline
                        rows={2}
                      />
                    </div>

                    <div className="space-y-2.5">
                      {draft.features.map((feat, idx) => (
                        <div
                          key={idx}
                          ref={setItemRef(`feature-item-${idx}`)}
                          onFocusCapture={(e) =>
                            handleItemFocus(e, 'features', `feature-item-${idx}`)
                          }
                          className={getSubCardClass(`feature-item-${idx}`)}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenIconPickerIdx((cur) => (cur === idx ? null : idx));
                                scrollPreviewToTarget(`feature-item-${idx}`, 40, false);
                              }}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-semibold transition-all ${
                                isDark
                                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-emerald-400'
                                  : 'bg-white hover:bg-slate-100 border-slate-200 text-emerald-600'
                              }`}
                            >
                              {renderFeatureIcon(feat.icon, 'w-3.5 h-3.5')}
                              <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>
                                ফিচার #{idx + 1} • আইকন
                              </span>
                            </button>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    features: moveItem(prev.features, idx, idx - 1),
                                  }));
                                  scrollPreviewToTarget(`feature-item-${idx - 1}`, 80, true);
                                }}
                                className={iconBtnClass}
                                title="উপরে নিন"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.features.length - 1}
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    features: moveItem(prev.features, idx, idx + 1),
                                  }));
                                  scrollPreviewToTarget(`feature-item-${idx + 1}`, 80, true);
                                }}
                                className={iconBtnClass}
                                title="নিচে নিন"
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    features: prev.features.filter((_, i) => i !== idx),
                                  }));
                                  if (openIconPickerIdx === idx) setOpenIconPickerIdx(null);
                                }}
                                className={deleteBtnClass}
                                title="মুছে ফেলুন"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>

                          {openIconPickerIdx === idx && (
                            <div
                              className={`p-2 rounded-xl border space-y-1.5 ${
                                isDark
                                  ? 'bg-slate-900 border-slate-700'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <div
                                className={`flex items-center justify-between text-[11px] ${
                                  isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                <span>একটি আইকন নির্বাচন করুন</span>
                                <button
                                  type="button"
                                  onClick={() => setOpenIconPickerIdx(null)}
                                  className={isDark ? 'hover:text-white' : 'hover:text-slate-900'}
                                >
                                  <X size={13} />
                                </button>
                              </div>
                              <div className="grid grid-cols-4 gap-1.5">
                                {FEATURE_ICON_OPTIONS.map((opt) => {
                                  const selected = feat.icon === opt.key;
                                  return (
                                    <button
                                      key={opt.key}
                                      type="button"
                                      onClick={() => {
                                        updateFeature(idx, { icon: opt.key });
                                        setOpenIconPickerIdx(null);
                                        scrollPreviewToTarget(`feature-item-${idx}`, 40, false);
                                      }}
                                      className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border text-[10px] font-medium transition-all ${
                                        selected
                                          ? isDark
                                            ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                                            : 'bg-emerald-50 border-emerald-500 text-emerald-700'
                                          : isDark
                                            ? 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                                      }`}
                                    >
                                      {renderFeatureIcon(opt.key, 'w-4 h-4')}
                                      <span className="truncate max-w-full">{opt.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <TextField
                            label="শিরোনাম"
                            value={feat.title}
                            onChange={(v) => updateFeature(idx, { title: v })}
                          />
                          <TextField
                            label="বিবরণ"
                            value={feat.desc}
                            onChange={(v) => updateFeature(idx, { desc: v })}
                            multiline
                            rows={2}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {showSection('screenshots') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.screenshots = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('screenshots')}
                  className={sectionCardClass('screenshots')}
                >
                  <div className="space-y-3.5">
                    <div className={sectionHeaderBorder}>
                      <h2 className={sectionHeadingText}>
                        অ্যাপ স্ক্রিনশট ({draft.interfaceImages.length})
                      </h2>
                      <p className={sectionSubText}>
                        স্লাইডারের শিরোনাম ও ছবিগুলো এখানে পরিচালনা করুন।
                      </p>
                    </div>
                    <TextField
                      label="সেকশন শিরোনাম"
                      value={draft.interfaceTitle}
                      onChange={(v) => updateField('interfaceTitle', v)}
                    />
                    <TextField
                      label="সাবটাইটেল"
                      value={draft.interfaceSubtitle}
                      onChange={(v) => updateField('interfaceSubtitle', v)}
                    />

                    <input
                      ref={newScreenshotInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleQuickAddScreenshotUpload}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isAddingScreenshot}
                        onClick={() => newScreenshotInputRef.current?.click()}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow disabled:opacity-60"
                      >
                        {isAddingScreenshot ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Upload size={13} />
                        )}
                        {isAddingScreenshot ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড করে যোগ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = draft.interfaceImages.length;
                          setDraft((prev) => ({
                            ...prev,
                            interfaceImages: [...prev.interfaceImages, ''],
                          }));
                          scrollPreviewToTarget(`screenshot-item-${nextIdx}`, 100, true);
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold ${secondaryBtnClass}`}
                      >
                        <Plus size={13} />
                        URL দিয়ে যোগ করুন
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {draft.interfaceImages.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          ref={setItemRef(`screenshot-item-${idx}`)}
                          onFocusCapture={(e) =>
                            handleItemFocus(e, 'screenshots', `screenshot-item-${idx}`)
                          }
                          className={getSubCardClass(`screenshot-item-${idx}`)}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-bold ${
                                isDark ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              স্ক্রিনশট #{idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    interfaceImages: moveItem(
                                      prev.interfaceImages,
                                      idx,
                                      idx - 1
                                    ),
                                  }));
                                  scrollPreviewToTarget(
                                    `screenshot-item-${idx - 1}`,
                                    80,
                                    true
                                  );
                                }}
                                className={iconBtnClass}
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.interfaceImages.length - 1}
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    interfaceImages: moveItem(
                                      prev.interfaceImages,
                                      idx,
                                      idx + 1
                                    ),
                                  }));
                                  scrollPreviewToTarget(
                                    `screenshot-item-${idx + 1}`,
                                    80,
                                    true
                                  );
                                }}
                                className={iconBtnClass}
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    interfaceImages: prev.interfaceImages.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }))
                                }
                                className={deleteBtnClass}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                          <ImageField
                            label="ছবি"
                            value={imgUrl}
                            targetPath={`interfaceImages.${idx}`}
                            adminToken={adminToken}
                            onChange={(v) =>
                              setDraft((prev) => {
                                const next = [...prev.interfaceImages];
                                next[idx] = v;
                                return { ...prev, interfaceImages: next };
                              })
                            }
                            onToast={onToast}
                            aspectClass="h-40"
                            allowClear={false}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {showSection('install') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.install = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('install')}
                  className={sectionCardClass('install')}
                >
                  <div className="space-y-3.5">
                    <div className={`flex items-center justify-between gap-2 ${sectionHeaderBorder}`}>
                      <div>
                        <h2 className={sectionHeadingText}>
                          ইন্সটলেশন গাইড ({draft.installSteps.length})
                        </h2>
                        <p className={sectionSubText}>
                          প্রতিটি ধাপের শিরোনাম, বিবরণ ও ছবি এডিট করুন।
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = draft.installSteps.length;
                          setDraft((prev) => ({
                            ...prev,
                            installSteps: [
                              ...prev.installSteps,
                              {
                                step: String(prev.installSteps.length + 1).padStart(2, '0'),
                                title: 'নতুন ধাপ',
                                desc: 'ধাপের বিবরণ এখানে লিখুন।',
                                imageUrl: '',
                              },
                            ],
                          }));
                          scrollPreviewToTarget(`install-step-${nextIdx}`, 100, true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow shrink-0"
                      >
                        <Plus size={14} />
                        ধাপ যোগ
                      </button>
                    </div>

                    <TextField
                      label="সেকশন শিরোনাম"
                      value={draft.installTitle}
                      onChange={(v) => updateField('installTitle', v)}
                    />
                    <TextField
                      label="সাবটাইটেল"
                      value={draft.installSubtitle}
                      onChange={(v) => updateField('installSubtitle', v)}
                    />

                    <div className="space-y-2.5">
                      {draft.installSteps.map((stepItem, idx) => (
                        <div
                          key={idx}
                          ref={setItemRef(`install-step-${idx}`)}
                          onFocusCapture={(e) =>
                            handleItemFocus(e, 'install', `install-step-${idx}`)
                          }
                          className={getSubCardClass(`install-step-${idx}`)}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-bold ${
                                isDark ? 'text-emerald-400' : 'text-emerald-600'
                              }`}
                            >
                              ধাপ #{idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    installSteps: moveItem(prev.installSteps, idx, idx - 1),
                                  }));
                                  scrollPreviewToTarget(`install-step-${idx - 1}`, 80, true);
                                }}
                                className={iconBtnClass}
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.installSteps.length - 1}
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    installSteps: moveItem(prev.installSteps, idx, idx + 1),
                                  }));
                                  scrollPreviewToTarget(`install-step-${idx + 1}`, 80, true);
                                }}
                                className={iconBtnClass}
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    installSteps: prev.installSteps.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }))
                                }
                                className={deleteBtnClass}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-[76px_1fr] gap-2">
                            <TextField
                              label="ব্যাজ"
                              value={stepItem.step}
                              onChange={(v) => updateInstallStep(idx, { step: v })}
                            />
                            <TextField
                              label="শিরোনাম"
                              value={stepItem.title}
                              onChange={(v) => updateInstallStep(idx, { title: v })}
                            />
                          </div>
                          <TextField
                            label="বিবরণ"
                            value={stepItem.desc}
                            onChange={(v) => updateInstallStep(idx, { desc: v })}
                            multiline
                            rows={2}
                          />
                          <ImageField
                            label="ধাপের ছবি"
                            value={stepItem.imageUrl}
                            targetPath={`installSteps.${idx}.imageUrl`}
                            adminToken={adminToken}
                            onChange={(v) => updateInstallStep(idx, { imageUrl: v })}
                            onToast={onToast}
                            aspectClass="h-28"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {showSection('details') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.details = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('details')}
                  className={sectionCardClass('details')}
                >
                  <div className="space-y-4">
                    <div
                      ref={setItemRef('app-details-card')}
                      onFocusCapture={(e) =>
                        handleItemFocus(e, 'details', 'app-details-card')
                      }
                      className={`scroll-mt-3 space-y-3 rounded-2xl ${itemHighlightClass('app-details-card')}`}
                    >
                      <div className={sectionHeaderBorder}>
                        <h2 className={sectionHeadingText}>অ্যাপের বিস্তারিত তথ্য</h2>
                        <p className={sectionSubText}>
                          কার্ডের শিরোনাম, ভার্সন, সাইজ, ডেভেলপার ও আপডেট তারিখ।
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <TextField
                          label="কার্ডের শিরোনাম"
                          value={draft.appCardTitle ?? 'হলান টাওয়ার অ্যাপ'}
                          onChange={(v) => updateField('appCardTitle', v)}
                        />
                        <TextField
                          label="কার্ড সাবটাইটেল"
                          value={draft.appCardSubtitle ?? 'অফিসিয়াল ভার্সন'}
                          onChange={(v) => updateField('appCardSubtitle', v)}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <TextField
                          label="বর্তমান ভার্সন"
                          value={draft.appDetails.version}
                          onChange={(v) =>
                            updateField('appDetails', { ...draft.appDetails, version: v })
                          }
                        />
                        <TextField
                          label="অ্যাপ সাইজ"
                          value={draft.appDetails.size}
                          onChange={(v) =>
                            updateField('appDetails', { ...draft.appDetails, size: v })
                          }
                        />
                      </div>
                      <TextField
                        label="ডেভেলপার"
                        value={draft.appDetails.developer}
                        onChange={(v) =>
                          updateField('appDetails', { ...draft.appDetails, developer: v })
                        }
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <TextField
                          label="আপডেট তারিখ"
                          value={draft.appDetails.updateDate}
                          onChange={(v) =>
                            updateField('appDetails', {
                              ...draft.appDetails,
                              updateDate: v,
                            })
                          }
                        />
                        <TextField
                          label="রিকোয়ারমেন্ট"
                          value={draft.appDetails.requirement}
                          onChange={(v) =>
                            updateField('appDetails', {
                              ...draft.appDetails,
                              requirement: v,
                            })
                          }
                        />
                      </div>
                      <TextField
                        label="ডাউনলোড বাটনের লেখা"
                        value={draft.appCardDownloadText ?? 'সরাসরি ডাউনলোড করুন'}
                        onChange={(v) => updateField('appCardDownloadText', v)}
                      />
                    </div>

                    <div
                      className={`space-y-2.5 pt-3 border-t ${
                        isDark ? 'border-slate-800' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <h3 className={sectionHeadingText}>
                          কেন ব্যবহার করবেন? ({whyList.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            const nextIdx = whyList.length;
                            updateField('whyFeatures', [...whyList, 'নতুন সুবিধা']);
                            scrollPreviewToTarget(`why-item-${nextIdx}`, 100, true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                        >
                          <Plus size={12} />
                          যোগ করুন
                        </button>
                      </div>
                      <TextField
                        label="লেবেল"
                        value={draft.whyTitle}
                        onChange={(v) => updateField('whyTitle', v)}
                      />
                      <TextField
                        label="শিরোনাম"
                        value={draft.whySubtitle}
                        onChange={(v) => updateField('whySubtitle', v)}
                      />
                      <div className="space-y-2">
                        {whyList.map((point, idx) => (
                          <div
                            key={idx}
                            ref={setItemRef(`why-item-${idx}`)}
                            onFocusCapture={(e) =>
                              handleItemFocus(e, 'details', `why-item-${idx}`)
                            }
                            className={`scroll-mt-3 flex items-center gap-1.5 rounded-xl ${itemHighlightClass(`why-item-${idx}`)}`}
                          >
                            <input
                              type="text"
                              value={point}
                              onChange={(e) => {
                                const next = [...whyList];
                                next[idx] = e.target.value;
                                updateField('whyFeatures', next);
                              }}
                              className={`flex-1 px-3 py-1.5 rounded-xl border text-xs outline-none focus:border-emerald-500 transition-all ${
                                isDark
                                  ? 'bg-slate-950/75 border-slate-700/80 text-slate-100'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            />
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                updateField('whyFeatures', moveItem(whyList, idx, idx - 1));
                                scrollPreviewToTarget(`why-item-${idx - 1}`, 80, true);
                              }}
                              className={iconBtnClass}
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={idx === whyList.length - 1}
                              onClick={() => {
                                updateField('whyFeatures', moveItem(whyList, idx, idx + 1));
                                scrollPreviewToTarget(`why-item-${idx + 1}`, 80, true);
                              }}
                              className={iconBtnClass}
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateField(
                                  'whyFeatures',
                                  whyList.filter((_, i) => i !== idx)
                                )
                              }
                              className={deleteBtnClass}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {showSection('faq') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.faq = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('faq')}
                  className={sectionCardClass('faq')}
                >
                  <div className="space-y-3.5">
                    <div className={`flex items-center justify-between gap-2 ${sectionHeaderBorder}`}>
                      <div>
                        <h2 className={sectionHeadingText}>
                          সচরাচর জিজ্ঞাসিত প্রশ্ন ({draft.faqs.length})
                        </h2>
                        <p className={sectionSubText}>
                          শিরোনাম ও প্রশ্ন-উত্তর যোগ, পরিবর্তন বা মুছে ফেলুন।
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = draft.faqs.length;
                          setDraft((prev) => ({
                            ...prev,
                            faqs: [
                              ...prev.faqs,
                              { q: 'নতুন প্রশ্ন', a: 'উত্তর এখানে লিখুন।' },
                            ],
                          }));
                          scrollPreviewToTarget(`faq-item-${nextIdx}`, 100, true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow shrink-0"
                      >
                        <Plus size={14} />
                        যোগ করুন
                      </button>
                    </div>

                    <div className={subCardClass}>
                      <TextField
                        label="সেকশন শিরোনাম"
                        value={draft.faqTitle ?? 'সচরাচর জিজ্ঞাসিত প্রশ্ন'}
                        onChange={(v) => updateField('faqTitle', v)}
                      />
                      <TextField
                        label="সাবটাইটেল"
                        value={
                          draft.faqSubtitle ?? 'আপনার মনে হতে পারে এমন কিছু প্রশ্নের উত্তর'
                        }
                        onChange={(v) => updateField('faqSubtitle', v)}
                      />
                    </div>

                    <div className="space-y-2.5">
                      {draft.faqs.map((faq, idx) => (
                        <div
                          key={idx}
                          ref={setItemRef(`faq-item-${idx}`)}
                          onFocusCapture={(e) =>
                            handleItemFocus(e, 'faq', `faq-item-${idx}`)
                          }
                          className={getSubCardClass(`faq-item-${idx}`)}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-bold ${
                                isDark ? 'text-blue-400' : 'text-blue-600'
                              }`}
                            >
                              প্রশ্ন #{idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    faqs: moveItem(prev.faqs, idx, idx - 1),
                                  }));
                                  scrollPreviewToTarget(`faq-item-${idx - 1}`, 80, true);
                                }}
                                className={iconBtnClass}
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.faqs.length - 1}
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    faqs: moveItem(prev.faqs, idx, idx + 1),
                                  }));
                                  scrollPreviewToTarget(`faq-item-${idx + 1}`, 80, true);
                                }}
                                className={iconBtnClass}
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    faqs: prev.faqs.filter((_, i) => i !== idx),
                                  }))
                                }
                                className={deleteBtnClass}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                          <TextField
                            label="প্রশ্ন"
                            value={faq.q}
                            onChange={(v) => updateFaq(idx, { q: v })}
                          />
                          <TextField
                            label="উত্তর"
                            value={faq.a}
                            onChange={(v) => updateFaq(idx, { a: v })}
                            multiline
                            rows={2}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {showSection('cta') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.cta = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('cta')}
                  className={sectionCardClass('cta')}
                >
                  <div className="space-y-3.5">
                    <div className={sectionHeaderBorder}>
                      <h2 className={sectionHeadingText}>CTA ডাউনলোড ব্যানার</h2>
                      <p className={sectionSubText}>
                        ফুটারের উপরের রঙিন ডাউনলোড ব্যানারের সব লেখা ও বাটন।
                      </p>
                    </div>
                    <TextField
                      label="প্রধান শিরোনাম"
                      value={draft.ctaTitle ?? 'আজই যুক্ত হোন আমাদের ডিজিটাল কমিউনিটিতে'}
                      onChange={(v) => updateField('ctaTitle', v)}
                      multiline
                      rows={2}
                    />
                    <TextField
                      label="বিবরণ"
                      value={
                        draft.ctaSubtitle ??
                        'আপনার জীবনযাত্রাকে আরও সহজ, নিরাপদ এবং আধুনিক করতে হলান টাওয়ার অ্যাপটি আজই ডাউনলোড করুন।'
                      }
                      onChange={(v) => updateField('ctaSubtitle', v)}
                      multiline
                      rows={3}
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <TextField
                        label="ডাউনলোড বাটন"
                        value={draft.ctaDownloadText ?? 'ডাউনলোড করুন'}
                        onChange={(v) => updateField('ctaDownloadText', v)}
                      />
                      <TextField
                        label="সাপোর্ট বাটন"
                        value={draft.ctaSupportText ?? 'সাপোর্ট'}
                        onChange={(v) => updateField('ctaSupportText', v)}
                      />
                    </div>
                    <TextField
                      label="নিরাপত্তা বার্তা"
                      value={draft.ctaTrustText ?? '১০০% নিরাপদ ও সুরক্ষিত ডাউনলোড'}
                      onChange={(v) => updateField('ctaTrustText', v)}
                    />
                  </div>
                </div>
              )}

              {showSection('footer') && (
                <div
                  ref={(el) => {
                    sectionRefs.current.footer = el;
                  }}
                  onFocusCapture={() => handleSectionFocus('footer')}
                  className={sectionCardClass('footer')}
                >
                  <div className="space-y-3.5">
                    <div className={sectionHeaderBorder}>
                      <h2 className={sectionHeadingText}>ফুটার ও যোগাযোগ</h2>
                      <p className={sectionSubText}>
                        যোগাযোগের তথ্য, গুগল ম্যাপ, কপিরাইট ও ডিজাইনার ক্রেডিট।
                      </p>
                    </div>
                    <TextField
                      label="ফুটার বিবরণ"
                      value={draft.footerDesc}
                      onChange={(v) => updateField('footerDesc', v)}
                      multiline
                      rows={3}
                    />
                    <TextField
                      label="ইমেইল"
                      value={draft.contactEmail}
                      onChange={(v) => updateField('contactEmail', v)}
                    />
                    <TextField
                      label="ফোন নম্বর"
                      value={draft.contactPhone}
                      onChange={(v) => updateField('contactPhone', v)}
                    />
                    <TextField
                      label="ঠিকানা"
                      value={draft.contactAddress}
                      onChange={(v) => updateField('contactAddress', v)}
                      multiline
                      rows={2}
                    />
                    <TextField
                      label="গুগল ম্যাপ Embed URL"
                      value={draft.mapEmbedUrl}
                      onChange={(v) => updateField('mapEmbedUrl', v)}
                      multiline
                      rows={3}
                      hint="শুধুমাত্র Google Maps https://www.google.com/maps/embed?... লিংক কাজ করবে।"
                    />
                    <TextField
                      label="কপিরাইট লেখা"
                      value={
                        draft.footerCopyright ??
                        '© ২০২৬ হলান টাওয়ার। সর্বস্বত্ব সংরক্ষিত।'
                      }
                      onChange={(v) => updateField('footerCopyright', v)}
                    />
                    <TextField
                      label="ডিজাইনার ক্রেডিট"
                      value={draft.footerCredit ?? 'Design By A.H.M. RIFAT HASAN'}
                      onChange={(v) => updateField('footerCredit', v)}
                    />
                  </div>
                </div>
              )}
              </div>
            </div>
          </aside>

          {/* Right Pane: Live Preview */}
          <main
            className={`${
              mobilePane === 'preview' ? 'flex' : 'hidden'
            } lg:flex flex-1 flex-col min-w-0 min-h-0 transition-colors ${
              isDark ? 'bg-slate-950' : 'bg-slate-100'
            }`}
          >
            {/* Slim Preview Toolbar */}
            <div
              className={`shrink-0 h-10 px-2.5 sm:px-4 border-b flex items-center justify-between gap-2 ${
                isDark
                  ? 'bg-slate-900/70 border-slate-800'
                  : 'bg-white/90 border-slate-200'
              }`}
            >
              <div
                className={`flex items-center gap-1.5 text-xs font-semibold shrink-0 ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>লাইভ প্রিভিউ</span>
              </div>

              <div
                className={`flex items-center gap-0.5 p-0.5 rounded-lg border ${
                  isDark
                    ? 'bg-slate-950 border-slate-800'
                    : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    viewport === 'desktop'
                      ? isDark
                        ? 'bg-slate-800 text-white shadow'
                        : 'bg-white text-slate-900 shadow-sm'
                      : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="ডেক্সটপ"
                >
                  <Monitor size={12} />
                  <span className="hidden sm:inline">ডেক্সটপ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    viewport === 'tablet'
                      ? isDark
                        ? 'bg-slate-800 text-white shadow'
                        : 'bg-white text-slate-900 shadow-sm'
                      : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="ট্যাবলেট"
                >
                  <Tablet size={12} />
                  <span className="hidden sm:inline">ট্যাবলেট</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    viewport === 'mobile'
                      ? isDark
                        ? 'bg-slate-800 text-white shadow'
                        : 'bg-white text-slate-900 shadow-sm'
                      : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="মোবাইল"
                >
                  <Smartphone size={12} />
                  <span className="hidden sm:inline">মোবাইল</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleTogglePreviewSync}
                aria-pressed={isPreviewSyncEnabled}
                title={
                  isPreviewSyncEnabled
                    ? 'সিঙ্ক অন: প্রিভিউ → এডিটর (এডিটর স্ক্রল করলে প্রিভিউ নড়বে না)'
                    : 'সিঙ্ক অফ: এডিটর → প্রিভিউ (এডিটর স্ক্রল করলে প্রিভিউ সেই অংশে যাবে)'
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold transition-all shrink-0 ${
                  isPreviewSyncEnabled
                    ? isDark
                      ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30'
                      : 'bg-emerald-50 border-emerald-400 text-emerald-700 hover:bg-emerald-100/80'
                    : isDark
                      ? 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
                      : 'bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-800'
                }`}
              >
                <ArrowLeftRight size={11} />
                <span className="hidden sm:inline">সিঙ্ক</span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    isPreviewSyncEnabled
                      ? isDark
                        ? 'text-emerald-300'
                        : 'text-emerald-700'
                      : isDark
                        ? 'text-slate-400'
                        : 'text-slate-500'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isPreviewSyncEnabled ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  {isPreviewSyncEnabled ? 'অন' : 'অফ'}
                </span>
              </button>
            </div>

            {/* Preview Stage */}
            <div className="relative flex-1 min-h-0 flex flex-col">
              {/* Compact Notification Banner on Mobile/Tablet Preview Tab */}
              <AnimatePresence>
                {toast && mobilePane === 'preview' && (
                  <div className="lg:hidden absolute top-2 inset-x-3 z-30 flex justify-center pointer-events-none">
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className={`pointer-events-auto max-w-full px-3 py-1.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
                        toast.type === 'error'
                          ? 'bg-red-600 text-white border-red-500'
                          : 'bg-emerald-600 text-white border-emerald-500'
                      }`}
                    >
                      <span className="truncate">{toast.message}</span>
                      {onDismissToast && (
                        <button
                          type="button"
                          onClick={onDismissToast}
                          className="opacity-80 hover:opacity-100 shrink-0"
                          aria-label="বন্ধ করুন"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              <div
                className={`flex-1 min-h-0 overflow-hidden p-2 sm:p-4 flex justify-center [background-size:20px_20px] ${
                  isDark
                    ? 'bg-[radial-gradient(#1e293b_1px,transparent_1px)]'
                    : 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)]'
                }`}
              >
              <div
                className={`${viewportWidthClass} h-full min-h-0 overflow-hidden transition-all duration-300 ${
                  isDark ? 'bg-slate-900' : 'bg-white'
                }`}
              >
                <PreviewFrame
                  frameRef={previewIframeRef}
                  onMountReady={handlePreviewMountReady}
                  className={`w-full h-full border-0 ${
                    isDark ? 'bg-slate-950' : 'bg-white'
                  }`}
                >
                  <SiteView
                    content={draft}
                    darkMode={isDark}
                    onToggleTheme={onToggleTheme}
                    onOpenAdmin={() => {}}
                    isPreview
                    onPreviewSelect={handlePreviewSelectTarget}
                  />
                </PreviewFrame>
                </div>
              </div>
            </div>
          </main>
        </div>

        {/* Slim Bottom Dock: Editor / Live Preview Switcher (Mobile & Tablet) */}
        <nav
          aria-label="এডিটর ও প্রিভিউ পরিবর্তন"
          className={`lg:hidden shrink-0 px-2.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] border-t backdrop-blur-xl z-40 transition-colors ${
            isDark
              ? 'bg-slate-900/95 border-slate-800'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div
            className={`grid grid-cols-2 gap-1 p-0.5 rounded-xl border max-w-md mx-auto ${
              isDark
                ? 'bg-slate-950 border-slate-800'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setMobilePane('editor');
                if (!isPreviewSyncEnabledRef.current) return;

                // Prioritize an explicitly clicked/highlighted item in Live Preview
                const pinned = pinnedSelectionRef.current;
                let syncTarget: { tab: StudioTab; targetId: string } | null =
                  pinned
                    ? { tab: pinned.tab, targetId: pinned.targetId }
                    : pendingEditorSyncRef.current;

                if (!syncTarget) {
                  const doc =
                    previewDocRef.current ||
                    previewIframeRef.current?.contentDocument;
                  const win =
                    doc?.defaultView || previewIframeRef.current?.contentWindow;
                  const root =
                    previewRootRef.current || doc?.getElementById('preview-root');
                  if (win && doc) {
                    const live = detectCurrentPreviewTarget(
                      win,
                      doc,
                      activeTabRef.current,
                      root
                    );
                    if (live) {
                      syncTarget = live;
                    }
                  }
                }
                pendingEditorSyncRef.current = null;

                if (syncTarget) {
                  programmaticScrollUntilRef.current = Date.now() + 1800;
                  activeTabRef.current = syncTarget.tab;
                  lastPreviewTargetRef.current = syncTarget.targetId;
                  setActiveTab(syncTarget.tab);
                  setActiveHighlightTarget(syncTarget.targetId);
                  setOpenIconPickerIdx(null);
                  const chosen = syncTarget;
                  setTimeout(() => {
                    scrollEditorDomToTarget(chosen.tab, chosen.targetId);
                  }, 120);
                }
              }}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mobilePane === 'editor'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal size={13} />
              এডিটর
            </button>
            <button
              type="button"
              onClick={() => {
                setMobilePane('preview');
                const targetToShow =
                  activeHighlightTarget ||
                  lastPreviewTargetRef.current ||
                  SECTION_ANCHORS[activeTab];
                if (!isPreviewSyncEnabledRef.current) {
                  scrollPreviewToTarget(targetToShow, 90, true);
                  setTimeout(() => applyPreviewHighlight(targetToShow), 110);
                }
              }}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mobilePane === 'preview'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                  : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye size={13} />
              লাইভ প্রিভিউ
            </button>
          </div>
        </nav>
      </div>
    </StudioThemeContext.Provider>
  );
}
