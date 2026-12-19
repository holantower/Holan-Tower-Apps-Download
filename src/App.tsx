import { useState, useEffect, useRef, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, X, Eye, EyeOff, Loader2 } from 'lucide-react';
import { defaultContent, type AppContent } from './defaultContent';
import { SiteView } from './components/SiteView';
import { AdminStudio } from './components/AdminStudio';
import { fetchApiJson, formatFriendlyApiError } from './lib/http';
import { normalizePinDigits, verifyFixedPinDirect } from './lib/pin';

const AUTO_SUBMIT_PIN_LENGTH = 4;

let initialContentPromise: Promise<AppContent | null> | null = null;

function fetchInitialContentOnce(): Promise<AppContent | null> {
  if (!initialContentPromise) {
    initialContentPromise = fetchApiJson<{ data?: AppContent }>('/api/content', {
      cache: 'no-store',
    })
      .then(({ response, data }) => (response.ok && data?.data ? data.data : null))
      .catch((e) => {
        console.error('Content load error:', e);
        return null;
      });
  }
  return initialContentPromise;
}

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [content, setContent] = useState<AppContent>(defaultContent);
  const [isLoading, setIsLoading] = useState(true);

  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const adminTokenRef = useRef<string | null>(adminToken);
  const verifiedPinRef = useRef<string>('');
  const pinInputRef = useRef<HTMLInputElement>(null);
  const authSubmittingRef = useRef(false);

  useEffect(() => {
    adminTokenRef.current = adminToken;
  }, [adminToken]);

  useEffect(() => {
    if (isAdminModalOpen && !isAdminUnlocked) {
      const timer = setTimeout(() => pinInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [isAdminModalOpen, isAdminUnlocked]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    async function loadContent() {
      try {
        const loaded = await fetchInitialContentOnce();
        if (active && loaded) {
          setContent(loaded);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadContent();
    return () => {
      active = false;
    };
  }, []);

  const handleCloseModal = () => {
    setIsAdminModalOpen(false);
    setPin('');
    setLoginError('');
    setShowPin(false);
  };

  const obtainServerToken = async (verifiedPin: string): Promise<string | null> => {
    if (!verifiedPin) return null;
    try {
      const { response, data: payload } = await fetchApiJson<{
        token?: string;
      }>('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: verifiedPin }),
      });
      if (response.ok && payload?.token) {
        const nextToken = String(payload.token);
        adminTokenRef.current = nextToken;
        setAdminToken(nextToken);
        return nextToken;
      }
    } catch (err) {
      console.warn('Background admin session sync deferred:', err);
    }
    return null;
  };

  const submitPin = async (rawPin: string) => {
    const cleaned = normalizePinDigits(rawPin).trim();
    if (!cleaned) {
      setLoginError('অনুগ্রহ করে পিন দিন।');
      return;
    }
    if (authSubmittingRef.current) return;

    authSubmittingRef.current = true;
    setLoginError('');
    setIsAuthSubmitting(true);
    try {
      const isValid = await verifyFixedPinDirect(cleaned);
      if (!isValid) {
        setLoginError('ভুল পিন! আবার চেষ্টা করুন।');
        setPin('');
        setTimeout(() => pinInputRef.current?.focus(), 40);
        return;
      }

      verifiedPinRef.current = cleaned;
      setIsAdminUnlocked(true);
      handleCloseModal();
      showToast('এডমিন প্যানেলে স্বাগতম!');
      void obtainServerToken(cleaned);
    } finally {
      authSubmittingRef.current = false;
      setIsAuthSubmitting(false);
    }
  };

  const handlePinUpdate = (nextRaw: string) => {
    const digitsOnly = normalizePinDigits(nextRaw).slice(0, 12);
    setPin(digitsOnly);
    if (loginError) setLoginError('');
    if (digitsOnly.length === AUTO_SUBMIT_PIN_LENGTH) {
      void submitPin(digitsOnly);
    }
  };

  const handleAdminSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPin(pin);
  };

  const ensureServerToken = async (): Promise<string | null> => {
    if (adminTokenRef.current) return adminTokenRef.current;
    if (verifiedPinRef.current) {
      return obtainServerToken(verifiedPinRef.current);
    }
    return null;
  };

  const handleSaveContent = async (dataToSave: AppContent): Promise<boolean> => {
    const token = await ensureServerToken();
    if (!token) {
      showToast('সার্ভারে সেভ করা যায়নি। সার্ভার সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।', 'error');
      return false;
    }

    try {
      const { response, data: payload, rawText } = await fetchApiJson<{
        data?: AppContent;
        error?: string;
      }>('/api/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ data: dataToSave }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          adminTokenRef.current = null;
          setAdminToken(null);
        }
        throw new Error(
          formatFriendlyApiError(
            response.status,
            payload?.error,
            rawText,
            'সার্ভারে সেভ করা যায়নি'
          )
        );
      }

      if (payload?.data) {
        setContent(payload.data);
      } else {
        setContent(dataToSave);
      }
      showToast('সকল পরিবর্তন সফলভাবে সার্ভারে সেভ করা হয়েছে!');
      return true;
    } catch (error: any) {
      console.error('Save error:', error);
      showToast(
        'সেভ করতে সমস্যা হয়েছে: ' + (error.message || 'Unknown error'),
        'error'
      );
      return false;
    }
  };

  const handleMigrateImages = async (): Promise<AppContent | null> => {
    const token = await ensureServerToken();
    if (!token) {
      showToast('সার্ভার সংযোগ পাওয়া যায়নি। আবার চেষ্টা করুন।', 'error');
      return null;
    }

    try {
      const { response, data: payload, rawText } = await fetchApiJson<{
        content?: AppContent;
        migratedCount?: number;
        skippedCount?: number;
        error?: string;
      }>('/api/images/migrate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        if (response.status === 401) {
          setAdminToken(null);
        }
        throw new Error(
          formatFriendlyApiError(
            response.status,
            payload?.error,
            rawText,
            'ImageKit-এ ছবি স্থানান্তর ব্যর্থ হয়েছে'
          )
        );
      }
      if (payload?.content) {
        setContent(payload.content);
      }
      showToast(
        `ImageKit সিঙ্ক সম্পন্ন: ${payload?.migratedCount ?? 0}টি আপলোড, ${payload?.skippedCount ?? 0}টি ইতোমধ্যে সিঙ্ক করা আছে।`
      );
      return payload?.content || null;
    } catch (error: any) {
      showToast(error.message || 'ImageKit সিঙ্ক ব্যর্থ হয়েছে', 'error');
      return null;
    }
  };

  const handleLogout = () => {
    verifiedPinRef.current = '';
    adminTokenRef.current = null;
    setAdminToken(null);
    setIsAdminUnlocked(false);
    showToast('এডমিন প্যানেল থেকে বের হয়েছেন।');
  };

  if (isLoading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          darkMode ? 'bg-slate-950' : 'bg-slate-50'
        }`}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className={`font-medium ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            লোড হচ্ছে...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {isAdminUnlocked ? (
        <AdminStudio
          initialContent={content}
          adminToken={adminToken || ''}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((prev) => !prev)}
          onSave={handleSaveContent}
          onMigrateImages={handleMigrateImages}
          onLogout={handleLogout}
          onToast={showToast}
          toast={toast}
          onDismissToast={() => setToast(null)}
        />
      ) : (
        <SiteView
          content={content}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((prev) => !prev)}
          onOpenAdmin={() => setIsAdminModalOpen(true)}
        />
      )}

      {/* Top Center Toast Feedback (Public site & after logout) */}
      <AnimatePresence>
        {toast && !isAdminUnlocked && (
          <div className="fixed top-4 inset-x-3 z-[120] flex justify-center pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={`pointer-events-auto max-w-sm px-3.5 py-2 rounded-xl shadow-xl border font-semibold text-xs sm:text-sm flex items-center gap-2 ${
                toast.type === 'error'
                  ? 'bg-red-600 text-white border-red-500'
                  : 'bg-emerald-600 text-white border-emerald-500'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="opacity-80 hover:opacity-100 shrink-0"
                aria-label="বন্ধ করুন"
              >
                <X size={14} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PIN-Only Admin Login Modal */}
      <AnimatePresence>
        {isAdminModalOpen && !isAdminUnlocked && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseModal}
              className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              className={`relative w-full max-w-sm p-7 rounded-[2rem] border shadow-2xl font-admin tabular-nums ${
                darkMode
                  ? 'bg-slate-900 border-slate-800 text-slate-100'
                  : 'bg-white border-slate-100 text-slate-900'
              }`}
            >
              <button
                type="button"
                onClick={handleCloseModal}
                className={`absolute top-5 right-5 p-2 rounded-full transition-colors ${
                  darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <X size={20} />
              </button>

              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-blue-500/20 text-emerald-500 flex items-center justify-center mx-auto mb-3 border border-emerald-500/20">
                  <Lock size={28} />
                </div>
                <h3 className="text-2xl font-bold">এডমিন প্যানেল</h3>
                <p
                  className={`mt-1.5 text-sm ${
                    darkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  পিন লিখলেই সাথে সাথে প্যানেল খুলে যাবে
                </p>
              </div>

              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div className="relative">
                  <input
                    ref={pinInputRef}
                    type={showPin ? 'tel' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    autoFocus
                    disabled={isAuthSubmitting}
                    value={pin}
                    onChange={(e) => handlePinUpdate(e.target.value)}
                    placeholder="••••"
                    className={`w-full px-12 py-3.5 text-center text-2xl font-bold tracking-[0.45em] rounded-2xl border outline-none transition-all disabled:opacity-60 ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 focus:border-emerald-500 text-white placeholder:text-slate-600'
                        : 'bg-slate-50 border-slate-200 focus:border-emerald-500 text-slate-900 placeholder:text-slate-400'
                    }`}
                    aria-label="এডমিন পিন"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((s) => !s)}
                    className={`absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors ${
                      darkMode
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-700'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'
                    }`}
                    title={showPin ? 'পিন লুকান' : 'পিন দেখুন'}
                  >
                    {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {loginError && (
                  <p className="text-red-500 text-sm font-semibold text-center">
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isAuthSubmitting || !pin.trim()}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white font-bold text-base shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isAuthSubmitting && <Loader2 size={18} className="animate-spin" />}
                  {isAuthSubmitting ? 'যাচাই হচ্ছে...' : 'প্রবেশ করুন'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
