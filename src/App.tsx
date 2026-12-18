import { useState, useEffect, useRef, type FormEvent, type ReactNode, type ChangeEvent } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { defaultContent, type AppContent } from './defaultContent';
import { 
  Download, 
  Moon, 
  Sun, 
  Smartphone, 
  Shield, 
  Zap, 
  Globe, 
  ChevronRight, 
  ChevronLeft, 
  Star, 
  CheckCircle2, 
  HelpCircle,
  Menu,
  X,
  Facebook,
  Twitter,
  Instagram,
  Mail,
  Building2,
  Users,
  Bell,
  CreditCard,
  Phone,
  Wrench,
  Calendar,
  ArrowUp,
  MapPin,
  Calculator,
  Lock,
  Plus,
  Trash2,
  ImagePlus,
  Save,
  Upload,
  Gauge,
  MessageSquare,
  CloudUpload
} from 'lucide-react';

const AnimatedDownloadIcon = ({ size = 24, className = "" }: { size?: number, className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <motion.g
      animate={{ y: [0, 2, 0] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
    >
      <polyline points="7 7 12 12 17 7" />
      <line x1="12" y1="12" x2="12" y2="2" />
    </motion.g>
  </svg>
);

const APK_DOWNLOAD_URL = 'https://localapkbuilder.vercel.app/api/builds/rifat/HolanTower-Official.apk/download';

function isSafeImageSrc(src: string): boolean {
  const trimmed = (src || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function resolveDisplayImageUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || !isSafeImageSrc(trimmed)) return '';
  if (
    trimmed.startsWith('https://i.imghippo.com/') ||
    trimmed.startsWith('https://vbhplybsodeyxnwksucw.supabase.co/')
  ) {
    return `/api/image-proxy?url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}

function inferImageCategory(path: string): string {
  if (path === 'logoUrl') return 'logo';
  if (path === 'heroImageUrl' || path === 'heroBgImageUrl') return 'hero';
  if (path.startsWith('interfaceImages')) return 'screenshots';
  if (path.startsWith('installSteps')) return 'install-guide';
  return 'general';
}

const SafeImage = ({ src, alt, className }: { src: string; alt: string; className?: string }) => {
  const [fallbackMode, setFallbackMode] = useState<'none' | 'direct' | 'proxy'>('none');

  useEffect(() => {
    setFallbackMode('none');
  }, [src]);

  const initialSrc = resolveDisplayImageUrl(src);
  if (!initialSrc) return null;

  let effectiveSrc = initialSrc;
  if (fallbackMode === 'direct' && isSafeImageSrc(src)) {
    effectiveSrc = src;
  } else if (fallbackMode === 'proxy' && src.startsWith('http')) {
    effectiveSrc = `/api/image-proxy?url=${encodeURIComponent(src)}`;
  }

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      onError={() => {
        if (fallbackMode !== 'none') return;
        if (initialSrc.startsWith('/api/image-proxy') && isSafeImageSrc(src)) {
          setFallbackMode('direct');
        } else if (src.startsWith('http') && !initialSrc.startsWith('/api/image-proxy')) {
          setFallbackMode('proxy');
        }
      }}
    />
  );
};

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  const [isMigratingImages, setIsMigratingImages] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const { scrollYProgress } = useScroll();
  const showFloatingBtn = useTransform(scrollYProgress, [0, 0.2], [false, true]);
  const [showBtn, setShowBtn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo = direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  // Content State
  const [content, setContent] = useState<AppContent>(defaultContent);

  const contentRef = useRef(content);
  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  const adminTokenRef = useRef<string | null>(adminToken);
  useEffect(() => {
    adminTokenRef.current = adminToken;
  }, [adminToken]);

  useEffect(() => {
    async function loadContent() {
      try {
        const res = await fetch('/api/content', { cache: 'no-store' });
        if (res.ok) {
          const payload = await res.json();
          if (payload?.data) {
            setContent(payload.data);
          }
        }
      } catch (e) {
        console.error('Content load error:', e);
      } finally {
        setIsLoading(false);
      }
    }

    async function checkAuthStatus() {
      try {
        const res = await fetch('/api/auth/status', { cache: 'no-store' });
        if (res.ok) {
          const status = await res.json();
          setNeedsAdminSetup(Boolean(status.needsSetup));
        }
      } catch {
        // ignore auth status probe failures during load
      }
    }

    loadContent();
    checkAuthStatus();
  }, []);

  const iconMap: Record<string, ReactNode> = {
    CreditCard: <CreditCard className="w-6 h-6" />,
    Gauge: <Gauge className="w-6 h-6" />,
    Zap: <Zap className="w-6 h-6" />,
    Calculator: <Calculator className="w-6 h-6" />,
    MessageSquare: <MessageSquare className="w-6 h-6" />,
    Phone: <Phone className="w-6 h-6" />,
    Bell: <Bell className="w-6 h-6" />,
    ArrowUp: <ArrowUp className="w-6 h-6" />,
    Wrench: <Wrench className="w-6 h-6" />,
    Shield: <Shield className="w-6 h-6" />,
    Calendar: <Calendar className="w-6 h-6" />,
    Smartphone: <Smartphone className="w-6 h-6" />,
    Users: <Users className="w-6 h-6" />
  };

  const updateContent = (path: string, value: any, autoSave = false) => {
    const keys = path.split('.');
    setContent(prev => {
      const updateRecursive = (current: any, remainingKeys: string[]): any => {
        const [first, ...rest] = remainingKeys;
        if (remainingKeys.length === 1) {
          if (Array.isArray(current)) {
            const newArr = [...current];
            newArr[parseInt(first, 10)] = value;
            return newArr;
          }
          return { ...current, [first]: value };
        }
        if (Array.isArray(current)) {
          const newArr = [...current];
          newArr[parseInt(first, 10)] = updateRecursive(current[parseInt(first, 10)], rest);
          return newArr;
        }
        return {
          ...current,
          [first]: updateRecursive(current[first], rest)
        };
      };
      
      const newContent = updateRecursive(prev, keys);
      if (autoSave) {
        handleSaveToServer(true, newContent);
      }
      return newContent;
    });
  };

  useEffect(() => {
    const unsubscribe = showFloatingBtn.on("change", (latest) => {
      setShowBtn(latest);
    });
    return () => unsubscribe();
  }, [showFloatingBtn]);

  // Toggle Dark Mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(!darkMode);

  const handleSaveToServer = async (silent = false, dataToSave = contentRef.current) => {
    const token = adminTokenRef.current;
    if (!token) {
      if (!silent) showToast('সেভ করার জন্য অনুগ্রহ করে এডমিন লগইন করুন।', 'error');
      return false;
    }

    try {
      const response = await fetch('/api/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ data: dataToSave }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401) {
          setIsAdminLoggedIn(false);
          setAdminToken(null);
        }
        throw new Error(payload.error || 'সার্ভারে সেভ করা যায়নি');
      }

      if (payload?.data) {
        setContent(payload.data);
      }
      if (!silent) showToast('সকল পরিবর্তন সফলভাবে সার্ভারে সেভ করা হয়েছে!');
      return true;
    } catch (error: any) {
      console.error('Save error:', error);
      if (!silent) showToast('সেভ করতে সমস্যা হয়েছে: ' + (error.message || 'Unknown error'), 'error');
      return false;
    }
  };

  const handleMigrateToImageKit = async () => {
    const token = adminTokenRef.current;
    if (!token) {
      showToast('প্রথমে এডমিন লগইন করুন।', 'error');
      return;
    }

    setIsMigratingImages(true);
    try {
      const response = await fetch('/api/images/migrate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'ImageKit-এ ছবি স্থানান্তর ব্যর্থ হয়েছে');
      }
      if (payload?.content) {
        setContent(payload.content);
      }
      showToast(
        `ImageKit স্থানান্তর সম্পন্ন: ${payload.migratedCount ?? 0}টি আপলোড, ${payload.skippedCount ?? 0}টি ইতোমধ্যে ImageKit-এ আছে।`
      );
    } catch (error: any) {
      showToast(error.message || 'ImageKit স্থানান্তর ব্যর্থ হয়েছে', 'error');
    } finally {
      setIsMigratingImages(false);
    }
  };

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsAuthSubmitting(true);
    try {
      const endpoint = needsAdminSetup ? '/api/auth/setup' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.token) {
        throw new Error(payload.error || 'লগইন ব্যর্থ হয়েছে!');
      }

      setAdminToken(payload.token);
      setIsAdminLoggedIn(true);
      setNeedsAdminSetup(false);
      setIsAdminModalOpen(false);
      setPassword('');
      showToast('এডমিন প্যানেলে স্বাগতম!');
    } catch (error: any) {
      setLoginError(error.message || 'লগইন ব্যর্থ হয়েছে!');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const EditableText = ({ path, value, className, multiline = false }: { path: string, value: string, className?: string, multiline?: boolean }) => {
    if (!isAdminLoggedIn) return <span className={className}>{value}</span>;
    
    return (
      <span 
        contentEditable 
        suppressContentEditableWarning
        onBlur={(e) => {
          const newValue = e.currentTarget.textContent || "";
          updateContent(path, newValue, true);
        }}
        className={`${className} outline-none focus:ring-2 focus:ring-emerald-500 rounded px-1 transition-all bg-emerald-500/5 min-w-[20px] inline-block`}
      >
        {value}
      </span>
    );
  };

  const EditableImage = ({ path, src, alt, className }: { path: string, src: string, alt: string, className?: string }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isUrlInputOpen, setIsUrlInputOpen] = useState(false);
    const [urlDraft, setUrlDraft] = useState(src);

    useEffect(() => {
      setUrlDraft(src);
    }, [src]);

    if (!isAdminLoggedIn) return <SafeImage src={src} alt={alt} className={className} />;

    const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const token = adminTokenRef.current;
      if (!token) {
        showToast('ছবি আপলোড করতে অনুগ্রহ করে লগইন করুন।', 'error');
        return;
      }

      setIsUploading(true);
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
          reader.readAsDataURL(file);
        });

        const response = await fetch('/api/images/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            dataUrl,
            fileName: file.name,
            category: inferImageCategory(path),
            targetPath: path,
          }),
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !payload.url) {
          throw new Error(payload.error || 'ImageKit আপলোড ব্যর্থ হয়েছে');
        }

        updateContent(path, payload.url, true);
        showToast('ছবি সফলভাবে ImageKit-এ আপলোড হয়েছে!');
      } catch (err: any) {
        showToast('আপলোড ব্যর্থ হয়েছে: ' + (err.message || 'Unknown error'), 'error');
      } finally {
        setIsUploading(false);
        e.target.value = '';
      }
    };

    const handleUrlApply = () => {
      const trimmed = urlDraft.trim();
      if (!trimmed || !isSafeImageSrc(trimmed)) {
        showToast('সঠিক http/https ইমেজ URL দিন।', 'error');
        return;
      }
      updateContent(path, trimmed, true);
      setIsUrlInputOpen(false);
      showToast('ছবির URL আপডেট করা হয়েছে!');
    };

    return (
      <div className={`relative group/img ${className?.includes('w-full') ? 'w-full' : 'inline-block'} ${className?.includes('h-full') ? 'h-full' : ''}`}>
        <SafeImage src={src} alt={alt} className={`${className} ${isUploading ? 'opacity-50' : ''}`} />
        {isUploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-lg">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*" 
          onChange={handleFileUpload} 
        />
        {isUrlInputOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-12 right-2 z-50 w-64 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-2"
          >
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://..."
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setIsUrlInputOpen(false)}
                className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleUrlApply}
                className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-emerald-600 text-white"
              >
                সেভ
              </button>
            </div>
          </div>
        )}
        <div className="absolute bottom-2 right-2 flex flex-col gap-2 z-40">
          <button 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsUrlInputOpen((prev) => !prev);
            }}
            className="bg-slate-700 text-white p-2 rounded-xl shadow-2xl hover:bg-slate-800 transition-all flex items-center gap-1.5 text-[10px] font-bold border-2 border-white dark:border-slate-900 hover:scale-110 active:scale-95"
            title="URL পরিবর্তন করুন"
          >
            <ImagePlus size={14} />
            <span>URL</span>
          </button>
          <button 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="bg-emerald-500 text-white p-2 rounded-xl shadow-2xl hover:bg-emerald-600 transition-all flex items-center gap-1.5 text-[10px] font-bold border-2 border-white dark:border-slate-900 hover:scale-110 active:scale-95"
            title="ছবি আপলোড করুন"
          >
            <Upload size={14} />
            <span>UPLOAD</span>
          </button>
          <button 
            onClick={async (e) => {
              e.preventDefault();
              e.stopPropagation();
              await handleSaveToServer();
            }}
            className="bg-blue-600 text-white p-2 rounded-xl shadow-2xl hover:bg-blue-700 transition-all flex items-center gap-1.5 text-[10px] font-bold border-2 border-white dark:border-slate-900 hover:scale-110 active:scale-95"
            title="সার্ভারে সেভ করুন"
          >
            <Save size={14} />
            <span>SAVE</span>
          </button>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-slate-950' : 'bg-slate-50'}`}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className={`font-medium ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 md:overflow-x-clip ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Navigation */}
      <nav className={`fixed w-full z-50 transition-all duration-300 ${darkMode ? 'bg-slate-900/80 border-b border-slate-800' : 'bg-white/80 border-b border-slate-200'} backdrop-blur-xl`}>
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8">
          <div className="flex justify-between items-center h-14 md:h-16">
            <div className="flex items-center gap-3 shrink-0">
              <EditableImage path="logoUrl" src={content.logoUrl} alt="Logo" className="w-12 h-12 object-contain" />
              <div className="whitespace-nowrap">
                <EditableText path="buildingName" value={content.buildingName} className="font-bold text-lg tracking-tight block leading-none" />
                <div className={`flex items-center gap-1 text-xs font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  <MapPin size={12} />
                  <EditableText path="location" value={content.location} />
                </div>
              </div>
            </div>

            {/* Desktop Menu */}
            <div className="hidden lg:flex items-center lg:space-x-5 xl:space-x-8 shrink-0">
              <a href="#features" className="hover:text-emerald-500 transition-colors font-medium whitespace-nowrap">সুবিধাসমূহ</a>
              <a href="#screenshots" className="hover:text-emerald-500 transition-colors font-medium whitespace-nowrap">স্ক্রিনশট</a>
              <a href="#install" className="hover:text-emerald-500 transition-colors font-medium whitespace-nowrap">ইন্সটল গাইড</a>
              <a href="#faq" className="hover:text-emerald-500 transition-colors font-medium whitespace-nowrap">FAQ</a>
              {isAdminLoggedIn ? (
                <button 
                  onClick={() => {
                    handleSaveToServer().then(success => {
                      if (success) {
                        setIsAdminLoggedIn(false);
                        setAdminToken(null);
                      }
                    });
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-medium flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20 whitespace-nowrap"
                >
                  <Save size={16} />
                  সেভ করুন
                </button>
              ) : (
                <button 
                  onClick={() => setIsAdminModalOpen(true)}
                  className="hover:text-emerald-500 transition-colors font-medium flex items-center gap-1 whitespace-nowrap"
                >
                  <Lock size={16} />
                  এডমিন প্যানেল
                </button>
              )}
              <button 
                onClick={toggleTheme} 
                className={`p-2.5 rounded-full transition-all shrink-0 ${darkMode ? 'bg-slate-800 hover:bg-slate-700 text-yellow-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <a 
                href={APK_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white font-medium transition-all shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/40 hover:-translate-y-0.5 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Download size={18} />
                ডাউনলোড
              </a>
            </div>

            {/* Mobile & Tablet Menu Button */}
            <div className="lg:hidden flex items-center gap-4">
              <button 
                onClick={toggleTheme} 
                className={`p-2 rounded-full transition-colors ${darkMode ? 'bg-slate-800 text-yellow-400' : 'bg-slate-100 text-slate-600'}`}
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2">
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={`lg:hidden border-t ${darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}
            >
              <div className="px-4 md:px-8 py-6 space-y-4 flex flex-col">
                <a href="#features" onClick={() => setIsMenuOpen(false)} className="font-medium py-2 border-b border-slate-100 dark:border-slate-800">সুবিধাসমূহ</a>
                <a href="#screenshots" onClick={() => setIsMenuOpen(false)} className="font-medium py-2 border-b border-slate-100 dark:border-slate-800">স্ক্রিনশট</a>
                <a href="#install" onClick={() => setIsMenuOpen(false)} className="font-medium py-2 border-b border-slate-100 dark:border-slate-800">ইন্সটল গাইড</a>
                <a href="#faq" onClick={() => setIsMenuOpen(false)} className="font-medium py-2 border-b border-slate-100 dark:border-slate-800">FAQ</a>
                {isAdminLoggedIn ? (
                  <button 
                    onClick={() => {
                      setIsMenuOpen(false);
                      handleSaveToServer().then(success => {
                        if (success) {
                          setIsAdminLoggedIn(false);
                          setAdminToken(null);
                        }
                      });
                    }}
                    className="font-medium py-3 px-4 rounded-xl bg-emerald-600 text-white flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Save size={18} />
                    সেভ করুন
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                      setIsMenuOpen(false);
                      setIsAdminModalOpen(true);
                    }} 
                    className="font-medium py-2 border-b border-slate-100 dark:border-slate-800 text-left flex items-center gap-2"
                  >
                    <Lock size={16} />
                    এডমিন প্যানেল
                  </button>
                )}
                <a href={APK_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" onClick={() => setIsMenuOpen(false)} className="text-center px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-blue-600 text-white font-medium shadow-lg flex items-center justify-center gap-2">
                  <Download size={20} />
                  ডাউনলোড করুন
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:pt-32 md:pb-24 lg:pt-36 lg:pb-28 xl:pt-44 xl:pb-32 overflow-hidden">
        {/* Background Elements */}
        <div className={`absolute inset-0 -z-10 ${darkMode ? 'bg-slate-950' : 'bg-slate-50'}`}>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-emerald-500/10 rounded-full blur-[120px] opacity-60"></div>
          <div className="absolute bottom-0 right-0 w-[800px] h-[600px] bg-blue-500/10 rounded-full blur-[100px] opacity-40"></div>
          {/* Grid Pattern */}
          <div className={`absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] ${darkMode ? 'invert' : ''}`}></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-2 gap-16 md:gap-14 lg:gap-10 xl:gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="text-center lg:text-left md:max-w-2xl md:mx-auto lg:max-w-none lg:mx-0"
            >
              <div className="relative pb-10">
                {content.heroBgImageUrl && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute -top-[4.5rem] sm:-top-20 md:-top-24 lg:-top-28 bottom-0 -inset-x-4 sm:-inset-x-6 lg:-left-16 lg:-right-12 overflow-hidden z-0 [mask-image:linear-gradient(to_bottom,transparent_0%,black_12%,black_52%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,black_12%,black_52%,transparent_100%)]"
                  >
                    <SafeImage
                      src={content.heroBgImageUrl}
                      alt=""
                      className={`w-full h-full object-cover object-[center_14%] lg:object-[center_16%] transition-all duration-300 ${
                        darkMode
                          ? 'opacity-[0.34] saturate-[0.9] brightness-[0.82]'
                          : 'opacity-[0.36] saturate-[0.95] contrast-[0.96]'
                      }`}
                    />
                    <div
                      className={`absolute inset-0 ${
                        darkMode
                          ? 'bg-[radial-gradient(ellipse_82%_70%_at_50%_46%,rgba(2,6,23,0.78)_0%,rgba(2,6,23,0.34)_60%,rgba(2,6,23,0)_100%)]'
                          : 'bg-[radial-gradient(ellipse_82%_70%_at_50%_46%,rgba(255,255,255,0.84)_0%,rgba(248,250,252,0.38)_60%,rgba(248,250,252,0)_100%)]'
                      }`}
                    />
                    <div
                      className={`hidden sm:block absolute inset-y-0 left-0 w-20 bg-gradient-to-r ${
                        darkMode ? 'from-slate-950 to-transparent' : 'from-slate-50 to-transparent'
                      }`}
                    />
                    <div
                      className={`hidden lg:block absolute inset-y-0 right-0 w-28 bg-gradient-to-l ${
                        darkMode ? 'from-slate-950 to-transparent' : 'from-slate-50 to-transparent'
                      }`}
                    />
                  </div>
                )}

                <div className="relative z-10">
                  <h1 className={`text-4xl lg:text-6xl font-extrabold leading-tight mb-6 tracking-tight ${
                    darkMode
                      ? 'text-white drop-shadow-[0_2px_14px_rgba(2,6,23,0.95)]'
                      : 'text-slate-950 drop-shadow-[0_2px_10px_rgba(255,255,255,0.98)]'
                  }`}>
                    <EditableText path="heroTitle1" value={content.heroTitle1} /> <br/>
                    <span className={`text-transparent bg-clip-text bg-gradient-to-r ${
                      darkMode
                        ? 'from-emerald-300 via-teal-300 to-blue-400'
                        : 'from-emerald-600 via-teal-600 to-blue-700'
                    }`}>
                      <EditableText path="heroTitle2" value={content.heroTitle2} />
                    </span>
                  </h1>
                  
                  <p className={`text-lg lg:text-xl font-semibold leading-relaxed ${
                    darkMode
                      ? 'text-slate-100 drop-shadow-[0_2px_10px_rgba(2,6,23,0.95)]'
                      : 'text-slate-900 drop-shadow-[0_1px_10px_rgba(255,255,255,0.98)]'
                  }`}>
                    <EditableText path="heroSubtitle" value={content.heroSubtitle} />
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-5 justify-center lg:justify-start">
                <motion.a 
                  href={APK_DOWNLOAD_URL} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  animate={{ scale: [1, 1.02, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="group relative flex items-center justify-center gap-3 bg-red-600 text-white px-8 py-4 rounded-2xl hover:bg-red-700 transition-all shadow-xl shadow-red-500/20 hover:shadow-2xl hover:-translate-y-1 overflow-hidden md:whitespace-nowrap"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <AnimatedDownloadIcon size={24} />
                  <span className="font-bold text-lg">এখনই ডাউনলোড করুন</span>
                </motion.a>
                <a href="https://holantower.vercel.app/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-semibold transition-all bg-blue-600 text-white hover:bg-blue-700 shadow-xl shadow-blue-500/20 hover:shadow-2xl hover:-translate-y-1 md:whitespace-nowrap">
                  <Globe size={20} />
                  <span>ওয়েব ভার্সন</span>
                </a>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
              className="relative mx-auto lg:mx-auto xl:mr-10"
            >
              {/* Phone Mockup */}
              <div className="relative w-[300px] h-[600px] md:w-[310px] md:h-[620px] xl:w-[320px] xl:h-[640px] bg-slate-950 rounded-2xl border-[6px] border-slate-800 shadow-2xl overflow-hidden mx-auto z-10">
                {/* Punch-hole Camera on Right */}
                <div className="absolute top-4 right-6 w-3 h-3 bg-slate-900 border border-slate-700 rounded-full z-20"></div>
                <div className="w-full h-full bg-slate-800 relative group">
                  <EditableImage 
                    path="heroImageUrl"
                    src={content.heroImageUrl} 
                    alt="App Interface" 
                    className="w-full h-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
                  />
                  {/* Glass Overlay UI */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-transparent to-transparent flex flex-col justify-end p-6">
                    <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 mb-4 shadow-lg">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white">
                          <CheckCircle2 size={20} />
                        </div>
                        <div>
                          <p className="text-white text-sm font-medium">সার্ভিস চার্জ</p>
                          <p className="text-emerald-300 text-xs">পরিশোধ সফল হয়েছে</p>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full w-full bg-emerald-500"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Floating Cards */}
              <motion.div 
                animate={{ y: [0, -15, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className={`absolute top-32 -left-8 md:-left-20 lg:-left-12 xl:-left-16 p-5 rounded-2xl shadow-xl ${darkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-white/80 border-white'} backdrop-blur-md border z-20 max-w-[200px]`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <Bell size={20} />
                  </div>
                  <p className="text-xs font-bold text-slate-500 uppercase">নোটিশ</p>
                </div>
                <p className={`text-sm font-semibold ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>আগামীকাল লিফট মেইনটেন্যান্স চলবে</p>
              </motion.div>

              <motion.div 
                animate={{ y: [0, 20, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className={`absolute bottom-40 -right-8 md:-right-20 lg:-right-6 xl:-right-12 md:max-w-[240px] lg:max-w-[220px] xl:max-w-[250px] p-5 rounded-2xl shadow-xl ${darkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-white/80 border-white'} backdrop-blur-md border z-20`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                    <Zap size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">ডেসকো ব্যালেন্স</p>
                    <p className={`font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>লাইভ ডেসকো ব্যালেন্স এখানেই</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className={`py-24 md:py-20 lg:py-24 ${darkMode ? 'bg-slate-900/50' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-20 md:mb-16 lg:mb-20">
            <span className="bg-red-600 text-white px-6 py-2 rounded-xl font-bold tracking-wider uppercase text-sm inline-block shadow-lg shadow-red-500/20">ফিচারসমূহ</span>
            <h2 className="text-3xl md:text-4xl font-bold mt-3 mb-6">বিল্ডিং ম্যানেজমেন্ট এখন আরও সহজ</h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              হলান টাওয়ার অ্যাপের মাধ্যমে আপনার দৈনন্দিন জীবনের সকল কাজ এখন এক ক্লিকেই সম্ভব।
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {content.features.map((feature, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                whileHover={{ y: -8 }}
                className={`p-8 md:p-7 xl:p-8 h-full flex flex-col rounded-3xl border transition-all duration-300 relative ${darkMode ? 'bg-slate-800/40 border-slate-700 hover:bg-slate-800 hover:border-emerald-500/50' : 'bg-slate-50 border-slate-100 hover:bg-white hover:border-emerald-200 hover:shadow-xl'} group`}
              >
                {isAdminLoggedIn && (
                  <button 
                    onClick={() => {
                      const newFeatures = [...content.features];
                      newFeatures.splice(idx, 1);
                      updateContent('features', newFeatures, true);
                    }}
                    className="absolute top-4 right-4 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-colors ${darkMode ? 'bg-slate-700 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white' : 'bg-white text-emerald-600 shadow-sm group-hover:bg-emerald-500 group-hover:text-white'}`}>
                  {iconMap[feature.icon] || <Smartphone />}
                </div>
                <h3 className="text-xl font-bold mb-3 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  <EditableText path={`features.${idx}.title`} value={feature.title} />
                </h3>
                <p className={`text-sm leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  <EditableText path={`features.${idx}.desc`} value={feature.desc} />
                </p>
              </motion.div>
            ))}
            {isAdminLoggedIn && (
              <button 
                onClick={() => {
                  updateContent('features', [...content.features, { icon: "Smartphone", title: "নতুন ফিচার", desc: "ফিচারের বর্ণনা এখানে লিখুন" }], true);
                }}
                className={`p-8 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-4 transition-all ${darkMode ? 'border-slate-700 hover:border-emerald-500 text-slate-500 hover:text-emerald-500' : 'border-slate-200 hover:border-emerald-500 text-slate-400 hover:text-emerald-500'}`}
              >
                <Plus size={32} />
                <span className="font-bold">ফিচার যোগ করুন</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Screenshots Slider */}
      <section id="screenshots" className="py-24 overflow-hidden relative">
        <div className={`absolute inset-0 ${darkMode ? 'bg-slate-950' : 'bg-slate-50/50'}`}></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              <EditableText path="interfaceTitle" value={content.interfaceTitle} />
            </h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              <EditableText path="interfaceSubtitle" value={content.interfaceSubtitle} />
            </p>
          </div>

          <div className="relative group">
            <div 
              ref={scrollRef}
              className="flex overflow-x-auto pt-10 pb-12 hide-scrollbar gap-8 md:gap-6 xl:gap-8 snap-x snap-mandatory px-4 md:px-14 lg:px-12 xl:px-4 md:justify-start xl:justify-center scroll-smooth"
            >
               {content.interfaceImages.map((img, idx) => (
                 <div key={idx} className="snap-center shrink-0">
                   <div className="w-[280px] h-[580px] md:w-[260px] md:h-[540px] xl:w-[280px] xl:h-[580px] bg-slate-950 rounded-2xl border-[6px] border-slate-800 shadow-2xl overflow-hidden relative group/item transition-transform hover:-translate-y-4 duration-500">
                     {/* Punch-hole Camera on Right */}
                     <div className="absolute top-4 right-6 w-2.5 h-2.5 bg-slate-900 border border-slate-700 rounded-full z-20"></div>
                      {isAdminLoggedIn && (
                        <button 
                          onClick={() => {
                            const newImgs = [...content.interfaceImages];
                            newImgs.splice(idx, 1);
                            updateContent('interfaceImages', newImgs, true);
                          }}
                          className="absolute top-6 right-6 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover/item:opacity-100 transition-opacity z-50 shadow-lg"
                        >
                          <Trash2 size={20} />
                        </button>
                      )}
                      <EditableImage 
                        path={`interfaceImages.${idx}`} 
                        src={img} 
                        className="w-full h-full object-cover transition-opacity" 
                        alt={`Screen ${idx + 1}`} 
                      />
                   </div>
                 </div>
               ))}
               {isAdminLoggedIn && (
                 <div className="snap-center shrink-0">
                   <button 
                     onClick={() => {
                       updateContent('interfaceImages', [...content.interfaceImages, "https://picsum.photos/seed/newui/560/1120"], true);
                     }}
                     className={`w-[280px] h-[580px] md:w-[260px] md:h-[540px] xl:w-[280px] xl:h-[580px] rounded-2xl border-4 border-dashed flex flex-col items-center justify-center gap-4 transition-all ${darkMode ? 'border-slate-800 hover:border-emerald-500 text-slate-700 hover:text-emerald-500' : 'border-slate-200 hover:border-emerald-500 text-slate-300 hover:text-emerald-500'}`}
                   >
                     <Plus size={48} />
                     <span className="font-bold text-xl">স্ক্রিনশট যোগ করুন</span>
                   </button>
                 </div>
               )}
            </div>

            {/* Navigation Arrows */}
            <button 
              onClick={() => scroll('left')}
              className={`absolute left-4 md:left-2 lg:left-2 2xl:-left-14 top-1/2 -translate-y-1/2 z-20 p-4 rounded-full border shadow-2xl backdrop-blur-md transition-all ${darkMode ? 'bg-slate-800/80 border-slate-700 text-white hover:bg-emerald-600 hover:border-emerald-500' : 'bg-white/80 border-slate-100 text-slate-900 hover:bg-emerald-600 hover:text-white hover:border-emerald-500'} hidden md:flex active:scale-95`}
            >
              <ChevronLeft size={28} />
            </button>
            <button 
              onClick={() => scroll('right')}
              className={`absolute right-4 md:right-2 lg:right-2 2xl:-right-14 top-1/2 -translate-y-1/2 z-20 p-4 rounded-full border shadow-2xl backdrop-blur-md transition-all ${darkMode ? 'bg-slate-800/80 border-slate-700 text-white hover:bg-emerald-600 hover:border-emerald-500' : 'bg-white/80 border-slate-100 text-slate-900 hover:bg-emerald-600 hover:text-white hover:border-emerald-500'} hidden md:flex active:scale-95`}
            >
              <ChevronRight size={28} />
            </button>

            {/* Mobile Navigation Arrows */}
            <div className="flex justify-center gap-6 mt-6 md:hidden">
              <button 
                onClick={() => scroll('left')}
                className={`p-4 rounded-2xl border shadow-lg active:scale-90 transition-transform ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-900'}`}
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={() => scroll('right')}
                className={`p-4 rounded-2xl border shadow-lg active:scale-90 transition-transform ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-900'}`}
              >
                <ChevronRight size={24} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Installation Guide */}
      <section id="install" className={`py-24 ${darkMode ? 'bg-slate-900/50' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              <EditableText path="installTitle" value={content.installTitle} />
            </h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              <EditableText path="installSubtitle" value={content.installSubtitle} />
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-x-6 md:gap-y-10 lg:gap-x-8 lg:gap-y-12">
            {content.installSteps.map((item, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.2 }}
                className="relative group"
              >
                <div className={`p-8 md:p-7 lg:p-8 rounded-3xl h-full flex flex-col border transition-all relative ${darkMode ? 'bg-slate-800 border-slate-700 hover:border-emerald-500/50' : 'bg-slate-50 border-slate-100 hover:shadow-xl hover:bg-white'}`}>
                  {isAdminLoggedIn && (
                    <button 
                      onClick={() => {
                        const newSteps = [...content.installSteps];
                        newSteps.splice(idx, 1);
                        updateContent('installSteps', newSteps, true);
                      }}
                      className="absolute top-4 right-4 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                  <div className="absolute -top-6 left-8 w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                    <EditableText path={`installSteps.${idx}.step`} value={item.step} />
                  </div>
                  <div className="mt-6 flex flex-col flex-1">
                    <h3 className="text-xl font-bold mb-4 h-14 flex items-center">
                      <EditableText path={`installSteps.${idx}.title`} value={item.title} />
                    </h3>
                    <p className={`text-sm mb-6 flex-1 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      <EditableText path={`installSteps.${idx}.desc`} value={item.desc} />
                    </p>
                    <div className={`w-full h-32 md:h-40 lg:h-44 rounded-xl overflow-hidden border-2 ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-200 border-slate-300'}`}>
                       <EditableImage 
                         path={`installSteps.${idx}.imageUrl`} 
                         src={item.imageUrl || `https://picsum.photos/seed/step${idx}/400/300`} 
                         className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" 
                         alt="Step" 
                       />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
            {isAdminLoggedIn && (
              <button 
                onClick={() => {
                  updateContent('installSteps', [...content.installSteps, { step: "০৫", title: "নতুন ধাপ", desc: "ধাপের বর্ণনা এখানে লিখুন", imageUrl: "https://picsum.photos/seed/newstep/400/300" }], true);
                }}
                className={`p-8 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-4 transition-all min-h-[300px] ${darkMode ? 'border-slate-700 hover:border-emerald-500 text-slate-500 hover:text-emerald-500' : 'border-slate-200 hover:border-emerald-500 text-slate-400 hover:text-emerald-500'}`}
              >
                <Plus size={32} />
                <span className="font-bold">ধাপ যোগ করুন</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* App Details & Why Choose Us */}
      <section className="py-24 md:py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 md:gap-12 xl:gap-16 items-start lg:items-center md:max-w-2xl md:mx-auto lg:max-w-none lg:mx-0">
            {/* Why Choose Us */}
            <div>
              <span className="text-blue-500 font-bold tracking-wider uppercase text-sm">
                <EditableText path="whyTitle" value={content.whyTitle || "কেন ব্যবহার করবেন?"} />
              </span>
              <h2 className="text-3xl md:text-4xl font-bold mt-3 mb-8">
                <EditableText path="whySubtitle" value={content.whySubtitle || "ডিজিটাল জীবনযাত্রার সুবিধা"} />
              </h2>
              <div className="space-y-6">
                {(content.whyFeatures || [
                  "সময় বাঁচান এবং ঝামেলা মুক্ত থাকুন",
                  "দ্রুত এবং নিরাপদ বিল পরিশোধ ব্যবস্থা",
                  "রিয়েল-টাইম নোটিশ এবং আপডেট",
                  "সিকিউরড কমিউনিকেশন চ্যানেল",
                  "সম্পূর্ণ ডিজিটাল ম্যানেজমেন্ট সিস্টেম"
                ]).map((item, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.1 }}
                    className={`flex items-center gap-5 p-5 rounded-2xl border transition-all ${darkMode ? 'bg-slate-800/30 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-md'}`}
                  >
                    <div className="shrink-0 w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 size={20} />
                    </div>
                    <EditableText 
                      path={`whyFeatures.${idx}`} 
                      value={item} 
                      className="font-semibold text-lg" 
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            {/* App Details Card */}
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-blue-600 rounded-[2.5rem] blur-2xl opacity-20"></div>
              <div className={`relative p-10 rounded-[2.5rem] border ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-100 shadow-2xl'}`}>
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg border border-slate-100 dark:border-slate-800">
                    <SafeImage 
                      src={content.logoUrl} 
                      alt="Logo" 
                      className="w-full h-full object-contain p-2 bg-white"
                    />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">হলান টাওয়ার অ্যাপ</h3>
                    <p className="text-emerald-500 font-medium">অফিসিয়াল ভার্সন</p>
                  </div>
                </div>
                
                <div className="space-y-5">
                  <div className={`flex justify-between py-3 border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className={`${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>বর্তমান ভার্সন</span>
                    <span className="font-bold font-mono">
                      <EditableText path="appDetails.version" value={content.appDetails.version} />
                    </span>
                  </div>
                  <div className={`flex justify-between py-3 border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className={`${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>অ্যাপ সাইজ</span>
                    <span className="font-bold font-mono">
                      <EditableText path="appDetails.size" value={content.appDetails.size} />
                    </span>
                  </div>
                  <div className={`flex justify-between py-3 border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className={`${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>ডেভেলপার</span>
                    <span className="font-bold">
                      <EditableText path="appDetails.developer" value={content.appDetails.developer} />
                    </span>
                  </div>
                  <div className={`flex justify-between py-3 border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className={`${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>আপডেট তারিখ</span>
                    <span className="font-bold font-mono">
                      <EditableText path="appDetails.updateDate" value={content.appDetails.updateDate} />
                    </span>
                  </div>
                  <div className={`flex justify-between py-3 border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className={`${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>রিকোয়ারমেন্ট</span>
                    <span className="font-bold">
                      <EditableText path="appDetails.requirement" value={content.appDetails.requirement} />
                    </span>
                  </div>
                </div>

                <div className="mt-10">
                  <motion.a 
                    href={APK_DOWNLOAD_URL} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    animate={{ scale: [1, 1.02, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="w-full py-4 rounded-2xl bg-red-600 text-white font-bold text-lg transition-all hover:bg-red-700 hover:scale-[1.05] active:scale-[0.98] shadow-xl shadow-red-500/20 flex items-center justify-center gap-3"
                  >
                    <AnimatedDownloadIcon size={22} />
                    সরাসরি ডাউনলোড করুন
                  </motion.a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className={`py-24 md:py-20 lg:py-24 ${darkMode ? 'bg-slate-900/50' : 'bg-slate-50'}`}>
        <div className="max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">সচরাচর জিজ্ঞাসিত প্রশ্ন</h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              আপনার মনে হতে পারে এমন কিছু প্রশ্নের উত্তর
            </p>
          </div>

          <div className="space-y-4">
            {content.faqs.map((item, idx) => (
              <details key={idx} className={`group rounded-2xl border overflow-hidden transition-all duration-300 relative ${darkMode ? 'bg-slate-800 border-slate-700 open:bg-slate-800' : 'bg-white border-slate-200 open:shadow-lg'}`}>
                {isAdminLoggedIn && (
                  <button 
                    onClick={() => {
                      const newFaqs = [...content.faqs];
                      newFaqs.splice(idx, 1);
                      updateContent('faqs', newFaqs, true);
                    }}
                    className="absolute top-6 right-16 p-2 bg-red-500 text-white rounded-full z-10"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <summary className="flex items-center justify-between p-6 cursor-pointer list-none">
                  <span className="font-bold text-lg pr-4">
                    <EditableText path={`faqs.${idx}.q`} value={item.q} />
                  </span>
                  <span className={`transition-transform duration-300 group-open:rotate-180 p-2 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-slate-100'}`}>
                    <ChevronRight size={20} />
                  </span>
                </summary>
                <div className={`px-6 pb-6 pt-0 leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  <EditableText path={`faqs.${idx}.a`} value={item.a} />
                </div>
              </details>
            ))}
            {isAdminLoggedIn && (
              <button 
                onClick={() => {
                  updateContent('faqs', [...content.faqs, { q: "নতুন প্রশ্ন", a: "উত্তর এখানে লিখুন" }], true);
                }}
                className={`w-full p-6 rounded-2xl border-2 border-dashed flex items-center justify-center gap-4 transition-all ${darkMode ? 'border-slate-700 hover:border-emerald-500 text-slate-500 hover:text-emerald-500' : 'border-slate-200 hover:border-emerald-500 text-slate-400 hover:text-emerald-500'}`}
              >
                <Plus size={24} />
                <span className="font-bold">প্রশ্ন যোগ করুন</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="download" className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 to-blue-700"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        
        {/* Animated Circles */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2"></div>

        <div className="max-w-4xl md:max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center text-white">
          <h2 className="text-4xl md:text-4xl lg:text-5xl font-bold mb-8 leading-tight">আজই যুক্ত হোন আমাদের ডিজিটাল কমিউনিটিতে</h2>
          <p className="text-xl text-emerald-100 mb-12 max-w-2xl mx-auto">
            আপনার জীবনযাত্রাকে আরও সহজ, নিরাপদ এবং আধুনিক করতে হলান টাওয়ার অ্যাপটি আজই ডাউনলোড করুন।
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <a href={APK_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" className="relative group bg-white text-emerald-700 px-10 py-5 rounded-2xl font-bold text-xl hover:bg-emerald-50 transition-all shadow-2xl hover:shadow-white/20 hover:-translate-y-1 flex items-center justify-center gap-3 w-full sm:w-auto overflow-hidden md:whitespace-nowrap">
              <span className="absolute w-full h-full bg-emerald-100/50 scale-0 group-hover:scale-150 transition-transform duration-500 rounded-full"></span>
              <AnimatedDownloadIcon size={24} className="relative z-10" />
              <span className="relative z-10">ডাউনলোড করুন</span>
            </a>
            <button className="bg-transparent border-2 border-white/30 text-white px-10 py-5 rounded-2xl font-bold text-xl hover:bg-white/10 transition-all flex items-center justify-center gap-3 w-full sm:w-auto backdrop-blur-sm md:whitespace-nowrap">
              <HelpCircle size={24} />
              <span>সাপোর্ট</span>
            </button>
          </div>
          
          <div className="mt-10 flex items-center justify-center gap-2 text-emerald-200 text-sm">
            <Shield size={16} />
            <span>১০০% নিরাপদ ও সুরক্ষিত ডাউনলোড</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={`pt-20 pb-10 ${darkMode ? 'bg-slate-950 text-slate-400' : 'bg-slate-900 text-slate-400'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 md:gap-10 xl:gap-12 mb-16">
            <div className="col-span-1 md:col-span-2 lg:col-span-2">
              <div className="flex items-center gap-3 mb-6 text-white">
                <EditableImage path="logoUrl" src={content.logoUrl} alt="Logo" className="w-12 h-12 object-contain" />
                <span className="font-bold text-2xl tracking-tight">
                  <EditableText path="buildingName" value={content.buildingName} />
                </span>
              </div>
              <p className="mb-8 max-w-sm md:max-w-md leading-relaxed">
                <EditableText path="footerDesc" value={content.footerDesc} />
              </p>
              <div className="flex gap-4">
                <a 
                  href={content.fbLink || "https://www.facebook.com/holantower"} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all group"
                  title="Facebook"
                >
                  <Facebook size={20} />
                </a>
                <a 
                  href={content.webLink || "https://holantower.vercel.app/"} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all group"
                  title="Website"
                >
                  <Globe size={20} />
                </a>
              </div>
            </div>

            <div>
              <h4 className="text-white font-bold text-lg mb-6">কুইক লিঙ্কস</h4>
              <ul className="space-y-4">
                <li><a href="#" className="hover:text-emerald-400 transition-colors">হোম</a></li>
                <li><a href="#features" className="hover:text-emerald-400 transition-colors">ফিচারস</a></li>
                <li><a href="#install" className="hover:text-emerald-400 transition-colors">ইন্সটল গাইড</a></li>
                <li><a href="#faq" className="hover:text-emerald-400 transition-colors">প্রশ্নাবলী</a></li>
              </ul>
            </div>

            <div className="min-w-0">
              <h4 className="text-white font-bold text-lg mb-6">যোগাযোগ</h4>
              <ul className="space-y-4">
                <li className="flex items-center gap-3 min-w-0">
                  <Mail size={18} className="text-emerald-500 shrink-0" />
                  <span className="min-w-0 break-words">
                    <EditableText path="contactEmail" value={content.contactEmail || "holantower@gmail.com"} />
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone size={18} className="text-emerald-500 shrink-0" />
                  <span>
                    <EditableText path="contactPhone" value={content.contactPhone || "+8801577-601441"} />
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Building2 size={18} className="text-emerald-500 mt-1 shrink-0" />
                  <span className="max-w-[200px] md:max-w-none">
                    <EditableText path="contactAddress" value={content.contactAddress || "বাড়ি : #৭৫৫, হলান টাওয়ার, হলান, দক্ষিনখান ঢাকা - ১২৩০"} />
                  </span>
                </li>
              </ul>
              
              {/* Map Embed */}
              <div className="mt-8 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl group relative">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d912.260769595932!2d90.4321598!3d23.852604!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3755c70057ad5d4f%3A0xe6299bcc3a3ae506!2z4Ka54Kay4Ka-4KaoIOCmn-CmvuCmk-Cmr-CmvOCmvuCmsCAtIOCmueCmsuCmvuCmqCDgpp_gpr7gppPgpq_gprzgpr7gprA!5e1!3m2!1sbn!2sbd!4v1752594822521!5m2!1sbn!2sbd"
                  width="100%"
                  height="160"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="grayscale-[0.2] group-hover:grayscale-0 transition-all duration-500"
                ></iframe>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
            <p>© ২০২৬ হলান টাওয়ার। সর্বস্বত্ব সংরক্ষিত।</p>
            <div className="flex gap-8 text-sm">
              <span className="font-bold">Design By A.H.M. RIFAT HASAN</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Admin Action Buttons */}
      <AnimatePresence>
        {isAdminLoggedIn && (
          <>
            <motion.button
              initial={{ scale: 0, opacity: 0, y: 100 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0, opacity: 0, y: 100 }}
              disabled={isMigratingImages}
              onClick={handleMigrateToImageKit}
              className="fixed bottom-40 right-8 z-[60] bg-blue-600 text-white p-4 rounded-full shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:bg-blue-700 transition-all flex items-center gap-2 group overflow-hidden disabled:opacity-60"
            >
              <CloudUpload size={24} />
              <span className="max-w-0 group-hover:max-w-[240px] transition-all duration-500 overflow-hidden whitespace-nowrap font-bold">
                {isMigratingImages ? 'আপলোড হচ্ছে...' : 'ছবিগুলো ImageKit-এ পাঠান'}
              </span>
            </motion.button>

            <motion.button
              initial={{ scale: 0, opacity: 0, y: 100 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0, opacity: 0, y: 100 }}
              onClick={() => handleSaveToServer()}
              className="fixed bottom-24 right-8 z-[60] bg-emerald-600 text-white p-4 rounded-full shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:bg-emerald-700 transition-all flex items-center gap-2 group overflow-hidden"
            >
              <Save size={24} />
              <span className="max-w-0 group-hover:max-w-[200px] transition-all duration-500 overflow-hidden whitespace-nowrap font-bold">
                পরিবর্তনগুলো সেভ করুন
              </span>
            </motion.button>
          </>
        )}
      </AnimatePresence>

      {/* Floating Download Button */}
      <AnimatePresence>
        {showBtn && (
          <motion.a
            href={APK_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ y: 100, opacity: 0, scale: 0.5 }}
            animate={{ 
              y: 0, 
              opacity: 1, 
              scale: [1, 1.1, 1] 
            }}
            exit={{ y: 100, opacity: 0, scale: 0.5 }}
            transition={{
              y: { type: "spring", stiffness: 260, damping: 20 },
              opacity: { duration: 0.2 },
              scale: {
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }
            }}
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.9 }}
            className="fixed bottom-8 right-8 z-40 bg-red-600 text-white p-4 rounded-full shadow-[0_0_20px_rgba(220,38,38,0.4)] hover:bg-red-700 transition-colors"
          >
            <AnimatedDownloadIcon size={24} />
          </motion.a>
        )}
      </AnimatePresence>

      {/* Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={`fixed bottom-8 left-6 z-[110] max-w-sm px-5 py-3.5 rounded-2xl shadow-2xl border font-medium text-sm flex items-center gap-3 ${
              toast.type === 'error'
                ? 'bg-red-600 text-white border-red-500'
                : 'bg-emerald-600 text-white border-emerald-500'
            }`}
          >
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} className="opacity-80 hover:opacity-100">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Admin Login Modal */}
      <AnimatePresence>
        {isAdminModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdminModalOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className={`relative w-full max-w-md p-8 rounded-[2rem] border shadow-2xl ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}
            >
              <button 
                onClick={() => setIsAdminModalOpen(false)}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X size={20} />
              </button>

              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                  <Lock size={32} />
                </div>
                <h3 className="text-2xl font-bold">
                  {needsAdminSetup ? 'এডমিন পাসওয়ার্ড সেটআপ' : 'এডমিন লগইন'}
                </h3>
                <p className={`mt-2 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  {needsAdminSetup
                    ? 'প্রথমবার ব্যবহারের জন্য এডমিন ইউজারনেম ও পাসওয়ার্ড সেট করুন'
                    : 'প্যানেল অ্যাক্সেস করতে লগইন করুন'}
                </p>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium mb-2">ইউজারনেম</label>
                  <input 
                    type="text" 
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className={`w-full px-5 py-3 rounded-xl border outline-none transition-all ${darkMode ? 'bg-slate-800 border-slate-700 focus:border-emerald-500' : 'bg-slate-50 border-slate-200 focus:border-emerald-500'}`}
                    placeholder="ইউজারনেম দিন"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">পাসওয়ার্ড</label>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full px-5 py-3 rounded-xl border outline-none transition-all ${darkMode ? 'bg-slate-800 border-slate-700 focus:border-emerald-500' : 'bg-slate-50 border-slate-200 focus:border-emerald-500'}`}
                    placeholder="পাসওয়ার্ড দিন"
                    required
                  />
                </div>
                
                {loginError && (
                  <p className="text-red-500 text-sm font-medium text-center">{loginError}</p>
                )}

                <button 
                  type="submit"
                  disabled={isAuthSubmitting}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-blue-600 text-white font-bold text-lg shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60"
                >
                  {isAuthSubmitting
                    ? 'অপেক্ষা করুন...'
                    : needsAdminSetup
                      ? 'সেটআপ সম্পন্ন করুন'
                      : 'লগইন করুন'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
