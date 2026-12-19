import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import type { AppContent } from '../defaultContent';
import {
  APK_DOWNLOAD_URL,
  DEFAULT_MAP_EMBED_URL,
  AnimatedDownloadIcon,
  SafeImage,
  isSafeExternalUrl,
  isSafeSupportLink,
  isSafeMapEmbedUrl,
  renderFeatureIcon,
} from '../lib/media';
import {
  Download,
  Moon,
  Sun,
  Shield,
  Zap,
  Globe,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  HelpCircle,
  Menu,
  X,
  Facebook,
  Mail,
  Building2,
  Bell,
  Phone,
  MapPin,
  Lock,
  Smartphone,
} from 'lucide-react';

export const PREVIEW_ITEM_SELECTOR =
  '[id^="feature-item-"], [id^="screenshot-item-"], [id^="install-step-"], [id^="why-item-"], [id^="faq-item-"], #hero-phone-badge, #hero-card-1, #hero-card-2, #app-details-card, #hero, #features, #screenshots, #install, #details, #faq, #download, #contact';

interface SiteViewProps {
  content: AppContent;
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAdmin: () => void;
  isPreview?: boolean;
  onPreviewSelect?: (targetId: string) => void;
}

export function SiteView({
  content,
  darkMode,
  onToggleTheme,
  onOpenAdmin,
  isPreview = false,
  onPreviewSelect,
}: SiteViewProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showBtn, setShowBtn] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();
  const showFloatingBtn = useTransform(scrollYProgress, [0, 0.2], [false, true]);

  useEffect(() => {
    if (isPreview) return;
    const unsubscribe = showFloatingBtn.on('change', (latest) => {
      setShowBtn(latest);
    });
    return () => unsubscribe();
  }, [showFloatingBtn, isPreview]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo =
        direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  const safeDownloadUrl = isSafeExternalUrl(content.downloadUrl || '')
    ? String(content.downloadUrl)
    : APK_DOWNLOAD_URL;
  const safeSupportLink = isSafeSupportLink(content.supportLink || '')
    ? String(content.supportLink)
    : '';
  const safeFbLink = isSafeExternalUrl(content.fbLink)
    ? content.fbLink
    : 'https://www.facebook.com/holantower';
  const safeWebLink = isSafeExternalUrl(content.webLink)
    ? content.webLink
    : 'https://holantower.vercel.app/';
  const safeMapEmbedUrl = isSafeMapEmbedUrl(content.mapEmbedUrl)
    ? content.mapEmbedUrl
    : DEFAULT_MAP_EMBED_URL;

  const whyFeaturesList =
    content.whyFeatures && content.whyFeatures.length > 0
      ? content.whyFeatures
      : [
          'সময় বাঁচান এবং ঝামেলা মুক্ত থাকুন',
          'দ্রুত এবং নিরাপদ বিল পরিশোধ ব্যবস্থা',
          'রিয়েল-টাইম নোটিশ এবং আপডেট',
          'সিকিউরড কমিউনিকেশন চ্যানেল',
          'সম্পূর্ণ ডিজিটাল ম্যানেজমেন্ট সিস্টেম',
        ];

  return (
    <div
      onClickCapture={(e) => {
        if (!isPreview || !onPreviewSelect) return;
        const rawTarget = e.target as Node | null;
        const target =
          rawTarget instanceof Element
            ? rawTarget
            : rawTarget?.parentElement || null;
        if (!target) return;
        if (target.closest('a, header button, nav button, #screenshots button')) {
          return;
        }
        const matched = target.closest(PREVIEW_ITEM_SELECTOR);
        if (matched?.id) {
          onPreviewSelect(matched.id);
        }
      }}
      className={`min-h-screen font-sans transition-colors duration-300 md:overflow-x-clip ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Navigation */}
      <nav
        className={`${isPreview ? 'sticky top-0' : 'fixed'} w-full z-50 transition-all duration-300 ${
          darkMode
            ? 'bg-slate-900/80 border-b border-slate-800'
            : 'bg-white/80 border-b border-slate-200'
        } backdrop-blur-xl`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8">
          <div className="flex justify-between items-center h-14 md:h-16">
            <div className="flex items-center gap-3 shrink-0">
              <SafeImage
                src={content.logoUrl}
                alt="Logo"
                className="w-12 h-12 object-contain"
              />
              <div className="whitespace-nowrap">
                <span className="font-bold text-lg tracking-tight block leading-none">
                  {content.buildingName}
                </span>
                <div
                  className={`flex items-center gap-0.5 text-[10px] leading-tight mt-0.5 font-medium ${
                    darkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  <MapPin size={9} className="shrink-0" />
                  <span>{content.location}</span>
                </div>
              </div>
            </div>

            {/* Desktop Menu */}
            <div className="hidden lg:flex items-center lg:space-x-5 xl:space-x-8 shrink-0">
              <a
                href="#features"
                className="hover:text-emerald-500 transition-colors font-medium whitespace-nowrap"
              >
                সুবিধাসমূহ
              </a>
              <a
                href="#screenshots"
                className="hover:text-emerald-500 transition-colors font-medium whitespace-nowrap"
              >
                স্ক্রিনশট
              </a>
              <a
                href="#install"
                className="hover:text-emerald-500 transition-colors font-medium whitespace-nowrap"
              >
                ইন্সটল গাইড
              </a>
              <a
                href="#faq"
                className="hover:text-emerald-500 transition-colors font-medium whitespace-nowrap"
              >
                FAQ
              </a>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-emerald-500 transition-colors font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Lock size={16} />
                এডমিন প্যানেল
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                className={`p-2.5 rounded-full transition-all shrink-0 ${
                  darkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-yellow-400'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <a
                href={safeDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white font-medium transition-all shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/40 hover:-translate-y-0.5 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Download size={18} />
                {content.navDownloadText || 'ডাউনলোড'}
              </a>
            </div>

            {/* Mobile & Tablet Menu Button */}
            <div className="lg:hidden flex items-center gap-4">
              <button
                type="button"
                onClick={onToggleTheme}
                className={`p-2 rounded-full transition-colors ${
                  darkMode
                    ? 'bg-slate-800 text-yellow-400'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button
                type="button"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2"
              >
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
              className={`lg:hidden border-t ${
                darkMode
                  ? 'border-slate-800 bg-slate-900'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="px-4 md:px-8 py-6 space-y-4 flex flex-col">
                <a
                  href="#features"
                  onClick={() => setIsMenuOpen(false)}
                  className={`font-medium py-2 border-b ${
                    darkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  সুবিধাসমূহ
                </a>
                <a
                  href="#screenshots"
                  onClick={() => setIsMenuOpen(false)}
                  className={`font-medium py-2 border-b ${
                    darkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  স্ক্রিনশট
                </a>
                <a
                  href="#install"
                  onClick={() => setIsMenuOpen(false)}
                  className={`font-medium py-2 border-b ${
                    darkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  ইন্সটল গাইড
                </a>
                <a
                  href="#faq"
                  onClick={() => setIsMenuOpen(false)}
                  className={`font-medium py-2 border-b ${
                    darkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  FAQ
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenAdmin();
                  }}
                  className={`font-medium py-2 border-b text-left flex items-center gap-2 ${
                    darkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <Lock size={16} />
                  এডমিন প্যানেল
                </button>
                <a
                  href={safeDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMenuOpen(false)}
                  className="text-center px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-blue-600 text-white font-medium shadow-lg flex items-center justify-center gap-2"
                >
                  <Download size={20} />
                  {content.ctaDownloadText || 'ডাউনলোড করুন'}
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section
        id="hero"
        className="scroll-mt-14 md:scroll-mt-16 relative pt-32 pb-20 md:pt-32 md:pb-24 lg:pt-36 lg:pb-28 xl:pt-44 xl:pb-32 overflow-hidden"
      >
        {/* Background Elements */}
        <div
          className={`absolute inset-0 -z-10 ${
            darkMode ? 'bg-slate-950' : 'bg-slate-50'
          }`}
        >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-emerald-500/10 rounded-full blur-[120px] opacity-60"></div>
          <div className="absolute bottom-0 right-0 w-[800px] h-[600px] bg-blue-500/10 rounded-full blur-[100px] opacity-40"></div>
          {/* Grid Pattern */}
          <div
            className={`absolute inset-0 opacity-[0.04] bg-[radial-gradient(#64748b_1px,transparent_1px)] [background-size:22px_22px] ${
              darkMode ? 'invert' : ''
            }`}
          ></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-2 gap-16 md:gap-14 lg:gap-10 xl:gap-16 items-center">
            <motion.div
              initial={isPreview ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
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
                  <h1
                    className={`text-4xl lg:text-6xl font-extrabold leading-tight mb-6 tracking-tight ${
                      darkMode
                        ? 'text-white drop-shadow-[0_2px_14px_rgba(2,6,23,0.95)]'
                        : 'text-slate-950 drop-shadow-[0_2px_10px_rgba(255,255,255,0.98)]'
                    }`}
                  >
                    <span>{content.heroTitle1}</span> <br />
                    <span
                      className={`text-transparent bg-clip-text bg-gradient-to-r ${
                        darkMode
                          ? 'from-emerald-300 via-teal-300 to-blue-400'
                          : 'from-emerald-600 via-teal-600 to-blue-700'
                      }`}
                    >
                      <span>{content.heroTitle2}</span>
                    </span>
                  </h1>

                  <p
                    className={`text-lg lg:text-xl font-semibold leading-relaxed ${
                      darkMode
                        ? 'text-slate-100 drop-shadow-[0_2px_10px_rgba(2,6,23,0.95)]'
                        : 'text-slate-900 drop-shadow-[0_1px_10px_rgba(255,255,255,0.98)]'
                    }`}
                  >
                    {content.heroSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-5 justify-center lg:justify-start">
                <motion.a
                  href={safeDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  animate={{ scale: [1, 1.02, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="group relative flex items-center justify-center gap-3 bg-red-600 text-white px-8 py-4 rounded-2xl hover:bg-red-700 transition-all shadow-xl shadow-red-500/20 hover:shadow-2xl hover:-translate-y-1 overflow-hidden md:whitespace-nowrap"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <AnimatedDownloadIcon size={24} />
                  <span className="font-bold text-lg">
                    {content.heroDownloadBtnText || 'এখনই ডাউনলোড করুন'}
                  </span>
                </motion.a>
                <a
                  href={safeWebLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-semibold transition-all bg-blue-600 text-white hover:bg-blue-700 shadow-xl shadow-blue-500/20 hover:shadow-2xl hover:-translate-y-1 md:whitespace-nowrap"
                >
                  <Globe size={20} />
                  <span>{content.heroWebBtnText || 'ওয়েব ভার্সন'}</span>
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={isPreview ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
              className="relative mx-auto lg:mx-auto xl:mr-10"
            >
              {/* Phone Mockup */}
              <div className="relative w-[300px] h-[600px] md:w-[310px] md:h-[620px] xl:w-[320px] xl:h-[640px] bg-slate-950 rounded-2xl border-[6px] border-slate-800 shadow-2xl overflow-hidden mx-auto z-10">
                {/* Punch-hole Camera on Right */}
                <div className="absolute top-4 right-6 w-3 h-3 bg-slate-900 border border-slate-700 rounded-full z-20"></div>
                <div className="w-full h-full bg-slate-800 relative group">
                  <SafeImage
                    src={content.heroImageUrl}
                    alt="App Interface"
                    className="w-full h-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
                  />
                  {/* Glass Overlay UI */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-transparent to-transparent flex flex-col justify-end p-6">
                    <div
                      id="hero-phone-badge"
                      className="scroll-mt-20 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 mb-4 shadow-lg"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white">
                          <CheckCircle2 size={20} />
                        </div>
                        <div>
                          <p className="text-white text-sm font-medium">
                            {content.heroPhoneBadgeTitle || 'সার্ভিস চার্জ'}
                          </p>
                          <p className="text-emerald-300 text-xs">
                            {content.heroPhoneBadgeSubtitle || 'পরিশোধ সফল হয়েছে'}
                          </p>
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
                id="hero-card-1"
                animate={{ y: [0, -15, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className={`scroll-mt-20 absolute top-32 -left-8 md:-left-20 lg:-left-12 xl:-left-16 p-5 rounded-2xl shadow-xl ${
                  darkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-white/80 border-white'
                } backdrop-blur-md border z-20 max-w-[200px]`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <Bell size={20} />
                  </div>
                  <p className="text-xs font-bold text-slate-500 uppercase">
                    {content.heroCard1Label || 'নোটিশ'}
                  </p>
                </div>
                <p
                  className={`text-sm font-semibold ${
                    darkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {content.heroCard1Text || 'আগামীকাল লিফট মেইনটেন্যান্স চলবে'}
                </p>
              </motion.div>

              <motion.div
                id="hero-card-2"
                animate={{ y: [0, 20, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                className={`scroll-mt-20 absolute bottom-40 -right-8 md:-right-20 lg:-right-6 xl:-right-12 md:max-w-[240px] lg:max-w-[220px] xl:max-w-[250px] p-5 rounded-2xl shadow-xl ${
                  darkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-white/80 border-white'
                } backdrop-blur-md border z-20`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                    <Zap size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase">
                      {content.heroCard2Label || 'ডেসকো ব্যালেন্স'}
                    </p>
                    <p
                      className={`font-bold ${
                        darkMode ? 'text-slate-200' : 'text-slate-800'
                      }`}
                    >
                      {content.heroCard2Text || 'লাইভ ডেসকো ব্যালেন্স এখানেই'}
                    </p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className={`scroll-mt-14 md:scroll-mt-16 py-24 md:py-20 lg:py-24 ${
          darkMode ? 'bg-slate-900/50' : 'bg-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-20 md:mb-16 lg:mb-20">
            <span className="bg-red-600 text-white px-6 py-2 rounded-xl font-bold tracking-wider uppercase text-sm inline-block shadow-lg shadow-red-500/20">
              {content.featuresBadge || 'ফিচারসমূহ'}
            </span>
            <h2 className="text-3xl md:text-4xl font-bold mt-3 mb-6">
              {content.featuresTitle || 'বিল্ডিং ম্যানেজমেন্ট এখন আরও সহজ'}
            </h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              {content.featuresSubtitle ||
                'হলান টাওয়ার অ্যাপের মাধ্যমে আপনার দৈনন্দিন জীবনের সকল কাজ এখন এক ক্লিকেই সম্ভব।'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {content.features.map((feature, idx) => (
              <motion.div
                key={idx}
                id={`feature-item-${idx}`}
                initial={isPreview ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                animate={isPreview ? { opacity: 1, y: 0 } : undefined}
                whileInView={isPreview ? undefined : { opacity: 1, y: 0 }}
                viewport={isPreview ? undefined : { once: true }}
                transition={{ delay: isPreview ? 0 : idx * 0.1 }}
                whileHover={{ y: -8 }}
                className={`scroll-mt-20 p-8 md:p-7 xl:p-8 h-full flex flex-col rounded-3xl border transition-all duration-300 relative ${
                  darkMode
                    ? 'bg-slate-800/40 border-slate-700 hover:bg-slate-800 hover:border-emerald-500/50'
                    : 'bg-slate-50 border-slate-100 hover:bg-white hover:border-emerald-200 hover:shadow-xl'
                } group`}
              >
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-colors ${
                    darkMode
                      ? 'bg-slate-700 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white'
                      : 'bg-white text-emerald-600 shadow-sm group-hover:bg-emerald-500 group-hover:text-white'
                  }`}
                >
                  {renderFeatureIcon(feature.icon)}
                </div>
                <h3
                  className={`text-xl font-bold mb-3 transition-colors ${
                    darkMode
                      ? 'group-hover:text-emerald-400'
                      : 'group-hover:text-emerald-600'
                  }`}
                >
                  {feature.title}
                </h3>
                <p
                  className={`text-sm leading-relaxed ${
                    darkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {feature.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Screenshots Slider */}
      <section
        id="screenshots"
        className="scroll-mt-14 md:scroll-mt-16 py-24 overflow-hidden relative"
      >
        <div
          className={`absolute inset-0 ${darkMode ? 'bg-slate-950' : 'bg-slate-50/50'}`}
        ></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              {content.interfaceTitle}
            </h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              {content.interfaceSubtitle}
            </p>
          </div>

          <div className="relative group">
            <div
              ref={scrollRef}
              className="flex overflow-x-auto pt-10 pb-12 hide-scrollbar gap-8 md:gap-6 xl:gap-8 snap-x snap-mandatory px-4 md:px-14 lg:px-12 xl:px-4 md:justify-start xl:justify-center scroll-smooth"
            >
              {content.interfaceImages.map((img, idx) => (
                <div
                  key={idx}
                  id={`screenshot-item-${idx}`}
                  className="scroll-mt-20 snap-center shrink-0"
                >
                  <div className="w-[280px] h-[580px] md:w-[260px] md:h-[540px] xl:w-[280px] xl:h-[580px] bg-slate-950 rounded-2xl border-[6px] border-slate-800 shadow-2xl overflow-hidden relative group/item transition-transform hover:-translate-y-4 duration-500">
                    {/* Punch-hole Camera on Right */}
                    <div className="absolute top-4 right-6 w-2.5 h-2.5 bg-slate-900 border border-slate-700 rounded-full z-20"></div>
                    <SafeImage
                      src={img}
                      className="w-full h-full object-cover transition-opacity"
                      alt={`Screen ${idx + 1}`}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Navigation Arrows */}
            <button
              type="button"
              onClick={() => scroll('left')}
              className={`absolute left-4 md:left-2 lg:left-2 2xl:-left-14 top-1/2 -translate-y-1/2 z-20 p-4 rounded-full border shadow-2xl backdrop-blur-md transition-all ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700 text-white hover:bg-emerald-600 hover:border-emerald-500'
                  : 'bg-white/80 border-slate-100 text-slate-900 hover:bg-emerald-600 hover:text-white hover:border-emerald-500'
              } hidden md:flex active:scale-95`}
            >
              <ChevronLeft size={28} />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className={`absolute right-4 md:right-2 lg:right-2 2xl:-right-14 top-1/2 -translate-y-1/2 z-20 p-4 rounded-full border shadow-2xl backdrop-blur-md transition-all ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700 text-white hover:bg-emerald-600 hover:border-emerald-500'
                  : 'bg-white/80 border-slate-100 text-slate-900 hover:bg-emerald-600 hover:text-white hover:border-emerald-500'
              } hidden md:flex active:scale-95`}
            >
              <ChevronRight size={28} />
            </button>

            {/* Mobile Navigation Arrows */}
            <div className="flex justify-center gap-6 mt-6 md:hidden">
              <button
                type="button"
                onClick={() => scroll('left')}
                className={`p-4 rounded-2xl border shadow-lg active:scale-90 transition-transform ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-white border-slate-100 text-slate-900'
                }`}
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                className={`p-4 rounded-2xl border shadow-lg active:scale-90 transition-transform ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-white border-slate-100 text-slate-900'
                }`}
              >
                <ChevronRight size={24} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Installation Guide */}
      <section
        id="install"
        className={`scroll-mt-14 md:scroll-mt-16 py-24 ${darkMode ? 'bg-slate-900/50' : 'bg-white'}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              {content.installTitle}
            </h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              {content.installSubtitle}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-x-6 md:gap-y-10 lg:gap-x-8 lg:gap-y-12">
            {content.installSteps.map((item, idx) => (
              <motion.div
                key={idx}
                id={`install-step-${idx}`}
                initial={isPreview ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
                animate={isPreview ? { opacity: 1, y: 0 } : undefined}
                whileInView={isPreview ? undefined : { opacity: 1, y: 0 }}
                viewport={isPreview ? undefined : { once: true }}
                transition={{ delay: isPreview ? 0 : idx * 0.2 }}
                className="scroll-mt-20 relative group"
              >
                <div
                  className={`p-8 md:p-7 lg:p-8 rounded-3xl h-full flex flex-col border transition-all relative ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 hover:border-emerald-500/50'
                      : 'bg-slate-50 border-slate-100 hover:shadow-xl hover:bg-white'
                  }`}
                >
                  <div className="absolute -top-6 left-8 w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                    {item.step}
                  </div>
                  <div className="mt-6 flex flex-col flex-1">
                    <h3 className="text-xl font-bold mb-4 h-14 flex items-center">
                      {item.title}
                    </h3>
                    <p
                      className={`text-sm mb-6 flex-1 ${
                        darkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {item.desc}
                    </p>
                    <div
                      className={`w-full h-32 md:h-40 lg:h-44 rounded-xl overflow-hidden border-2 flex items-center justify-center ${
                        darkMode
                          ? 'bg-slate-900 border-slate-700'
                          : 'bg-slate-200 border-slate-300'
                      }`}
                    >
                      {item.imageUrl ? (
                        <SafeImage
                          src={item.imageUrl}
                          className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                          alt={item.title || `Step ${idx + 1}`}
                        />
                      ) : (
                        <Smartphone
                          size={32}
                          className={darkMode ? 'text-slate-600' : 'text-slate-400'}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* App Details & Why Choose Us */}
      <section
        id="details"
        className="scroll-mt-14 md:scroll-mt-16 py-24 md:py-20 lg:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 md:gap-12 xl:gap-16 items-start lg:items-center md:max-w-2xl md:mx-auto lg:max-w-none lg:mx-0">
            {/* Why Choose Us */}
            <div>
              <span className="text-blue-500 font-bold tracking-wider uppercase text-sm">
                {content.whyTitle || 'কেন ব্যবহার করবেন?'}
              </span>
              <h2 className="text-3xl md:text-4xl font-bold mt-3 mb-8">
                {content.whySubtitle || 'ডিজিটাল জীবনযাত্রার সুবিধা'}
              </h2>
              <div className="space-y-6">
                {whyFeaturesList.map((item, idx) => (
                  <motion.div
                    key={idx}
                    id={`why-item-${idx}`}
                    initial={isPreview ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
                    animate={isPreview ? { opacity: 1, x: 0 } : undefined}
                    whileInView={isPreview ? undefined : { opacity: 1, x: 0 }}
                    viewport={isPreview ? undefined : { once: true }}
                    transition={{ delay: isPreview ? 0 : idx * 0.1 }}
                    className={`scroll-mt-20 flex items-center gap-5 p-5 rounded-2xl border transition-all ${
                      darkMode
                        ? 'bg-slate-800/30 border-slate-700 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-md'
                    }`}
                  >
                    <div className="shrink-0 w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 size={20} />
                    </div>
                    <span className="font-semibold text-lg">{item}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* App Details Card */}
            <div id="app-details-card" className="scroll-mt-20 relative">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-blue-600 rounded-[2.5rem] blur-2xl opacity-20"></div>
              <div
                className={`relative p-10 rounded-[2.5rem] border ${
                  darkMode
                    ? 'bg-slate-900 border-slate-700'
                    : 'bg-white border-slate-100 shadow-2xl'
                }`}
              >
                <div className="flex items-center gap-4 mb-8">
                  <div
                    className={`w-16 h-16 rounded-2xl overflow-hidden shadow-lg border ${
                      darkMode ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    <SafeImage
                      src={content.logoUrl}
                      alt="Logo"
                      className="w-full h-full object-contain p-2 bg-white"
                    />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">
                      {content.appCardTitle || 'হলান টাওয়ার অ্যাপ'}
                    </h3>
                    <p className="text-emerald-500 font-medium">
                      {content.appCardSubtitle || 'অফিসিয়াল ভার্সন'}
                    </p>
                  </div>
                </div>

                <div className="space-y-5">
                  <div
                    className={`flex justify-between py-3 border-b ${
                      darkMode ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                      বর্তমান ভার্সন
                    </span>
                    <span className="font-bold font-mono">{content.appDetails.version}</span>
                  </div>
                  <div
                    className={`flex justify-between py-3 border-b ${
                      darkMode ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                      অ্যাপ সাইজ
                    </span>
                    <span className="font-bold font-mono">{content.appDetails.size}</span>
                  </div>
                  <div
                    className={`flex justify-between py-3 border-b ${
                      darkMode ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                      ডেভেলপার
                    </span>
                    <span className="font-bold">{content.appDetails.developer}</span>
                  </div>
                  <div
                    className={`flex justify-between py-3 border-b ${
                      darkMode ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                      আপডেট তারিখ
                    </span>
                    <span className="font-bold font-mono">
                      {content.appDetails.updateDate}
                    </span>
                  </div>
                  <div
                    className={`flex justify-between py-3 border-b ${
                      darkMode ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                      রিকোয়ারমেন্ট
                    </span>
                    <span className="font-bold">{content.appDetails.requirement}</span>
                  </div>
                </div>

                <div className="mt-10">
                  <motion.a
                    href={safeDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    animate={{ scale: [1, 1.02, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-full py-4 rounded-2xl bg-red-600 text-white font-bold text-lg transition-all hover:bg-red-700 hover:scale-[1.05] active:scale-[0.98] shadow-xl shadow-red-500/20 flex items-center justify-center gap-3"
                  >
                    <AnimatedDownloadIcon size={22} />
                    {content.appCardDownloadText || 'সরাসরি ডাউনলোড করুন'}
                  </motion.a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section
        id="faq"
        className={`scroll-mt-14 md:scroll-mt-16 py-24 md:py-20 lg:py-24 ${
          darkMode ? 'bg-slate-900/50' : 'bg-slate-50'
        }`}
      >
        <div className="max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              {content.faqTitle || 'সচরাচর জিজ্ঞাসিত প্রশ্ন'}
            </h2>
            <p className={`text-lg ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              {content.faqSubtitle || 'আপনার মনে হতে পারে এমন কিছু প্রশ্নের উত্তর'}
            </p>
          </div>

          <div className="space-y-4">
            {content.faqs.map((item, idx) => (
              <details
                key={idx}
                id={`faq-item-${idx}`}
                className={`scroll-mt-20 group rounded-2xl border overflow-hidden transition-all duration-300 relative ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 open:bg-slate-800'
                    : 'bg-white border-slate-200 open:shadow-lg'
                }`}
              >
                <summary className="flex items-center justify-between p-6 cursor-pointer list-none">
                  <span className="font-bold text-lg pr-4">{item.q}</span>
                  <span
                    className={`transition-transform duration-300 group-open:rotate-180 p-2 rounded-full ${
                      darkMode ? 'bg-slate-700' : 'bg-slate-100'
                    }`}
                  >
                    <ChevronRight size={20} />
                  </span>
                </summary>
                <div
                  className={`px-6 pb-6 pt-0 leading-relaxed ${
                    darkMode ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section
        id="download"
        className="scroll-mt-14 md:scroll-mt-16 py-24 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 to-blue-700"></div>
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] opacity-15"></div>

        {/* Animated Circles */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2"></div>

        <div className="max-w-4xl md:max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center text-white">
          <h2 className="text-4xl md:text-4xl lg:text-5xl font-bold mb-8 leading-tight">
            {content.ctaTitle || 'আজই যুক্ত হোন আমাদের ডিজিটাল কমিউনিটিতে'}
          </h2>
          <p className="text-xl text-emerald-100 mb-12 max-w-2xl mx-auto">
            {content.ctaSubtitle ||
              'আপনার জীবনযাত্রাকে আরও সহজ, নিরাপদ এবং আধুনিক করতে হলান টাওয়ার অ্যাপটি আজই ডাউনলোড করুন।'}
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <a
              href={safeDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative group bg-white text-emerald-700 px-10 py-5 rounded-2xl font-bold text-xl hover:bg-emerald-50 transition-all shadow-2xl hover:shadow-white/20 hover:-translate-y-1 flex items-center justify-center gap-3 w-full sm:w-auto overflow-hidden md:whitespace-nowrap"
            >
              <span className="absolute w-full h-full bg-emerald-100/50 scale-0 group-hover:scale-150 transition-transform duration-500 rounded-full"></span>
              <AnimatedDownloadIcon size={24} className="relative z-10" />
              <span className="relative z-10">
                {content.ctaDownloadText || 'ডাউনলোড করুন'}
              </span>
            </a>
            {safeSupportLink ? (
              <a
                href={safeSupportLink}
                target={safeSupportLink.startsWith('http') ? '_blank' : undefined}
                rel={safeSupportLink.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="bg-transparent border-2 border-white/30 text-white px-10 py-5 rounded-2xl font-bold text-xl hover:bg-white/10 transition-all flex items-center justify-center gap-3 w-full sm:w-auto backdrop-blur-sm md:whitespace-nowrap"
              >
                <HelpCircle size={24} />
                <span>{content.ctaSupportText || 'সাপোর্ট'}</span>
              </a>
            ) : (
              <a
                href="#contact"
                className="bg-transparent border-2 border-white/30 text-white px-10 py-5 rounded-2xl font-bold text-xl hover:bg-white/10 transition-all flex items-center justify-center gap-3 w-full sm:w-auto backdrop-blur-sm md:whitespace-nowrap"
              >
                <HelpCircle size={24} />
                <span>{content.ctaSupportText || 'সাপোর্ট'}</span>
              </a>
            )}
          </div>

          <div className="mt-10 flex items-center justify-center gap-2 text-emerald-200 text-sm">
            <Shield size={16} />
            <span>{content.ctaTrustText || '১০০% নিরাপদ ও সুরক্ষিত ডাউনলোড'}</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        id="contact"
        className={`scroll-mt-14 md:scroll-mt-16 pt-20 pb-10 ${
          darkMode ? 'bg-slate-950 text-slate-400' : 'bg-slate-900 text-slate-400'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 md:gap-10 xl:gap-12 mb-16">
            <div className="col-span-1 md:col-span-2 lg:col-span-2">
              <div className="flex items-center gap-3 mb-6 text-white">
                <SafeImage
                  src={content.logoUrl}
                  alt="Logo"
                  className="w-12 h-12 object-contain"
                />
                <span className="font-bold text-2xl tracking-tight">
                  {content.buildingName}
                </span>
              </div>
              <p className="mb-8 max-w-sm md:max-w-md leading-relaxed">
                {content.footerDesc}
              </p>
              <div className="flex gap-4">
                <a
                  href={safeFbLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all group"
                  title="Facebook"
                >
                  <Facebook size={20} />
                </a>
                <a
                  href={safeWebLink}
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
                <li>
                  <a href="#" className="hover:text-emerald-400 transition-colors">
                    হোম
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-emerald-400 transition-colors">
                    ফিচারস
                  </a>
                </li>
                <li>
                  <a href="#install" className="hover:text-emerald-400 transition-colors">
                    ইন্সটল গাইড
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-emerald-400 transition-colors">
                    প্রশ্নাবলী
                  </a>
                </li>
              </ul>
            </div>

            <div className="min-w-0">
              <h4 className="text-white font-bold text-lg mb-6">যোগাযোগ</h4>
              <ul className="space-y-4">
                <li className="flex items-center gap-3 min-w-0">
                  <Mail size={18} className="text-emerald-500 shrink-0" />
                  <span className="min-w-0 break-words">
                    {content.contactEmail || 'holantower@gmail.com'}
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone size={18} className="text-emerald-500 shrink-0" />
                  <span>{content.contactPhone || '+8801577-601441'}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Building2 size={18} className="text-emerald-500 mt-1 shrink-0" />
                  <span className="max-w-[200px] md:max-w-none">
                    {content.contactAddress ||
                      'বাড়ি : #৭৫৫, হলান টাওয়ার, হলান, দক্ষিনখান ঢাকা - ১২৩০'}
                  </span>
                </li>
              </ul>

              {/* Map Embed */}
              <div className="mt-8 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl group relative">
                <iframe
                  src={safeMapEmbedUrl}
                  width="100%"
                  height="160"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Holan Tower Map"
                  className="border-0 grayscale-[0.2] group-hover:grayscale-0 transition-all duration-500"
                ></iframe>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
            <p>
              {content.footerCopyright || '© ২০২৬ হলান টাওয়ার। সর্বস্বত্ব সংরক্ষিত।'}
            </p>
            <div className="flex gap-8 text-sm">
              <span className="font-bold">
                {content.footerCredit || 'Design By A.H.M. RIFAT HASAN'}
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Download Button */}
      {!isPreview && (
        <AnimatePresence>
          {showBtn && (
            <motion.a
              href={safeDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ y: 100, opacity: 0, scale: 0.5 }}
              animate={{
                y: 0,
                opacity: 1,
                scale: [1, 1.1, 1],
              }}
              exit={{ y: 100, opacity: 0, scale: 0.5 }}
              transition={{
                y: { type: 'spring', stiffness: 260, damping: 20 },
                opacity: { duration: 0.2 },
                scale: {
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
              }}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
              className="fixed bottom-8 right-8 z-40 bg-red-600 text-white p-4 rounded-full shadow-[0_0_20px_rgba(220,38,38,0.4)] hover:bg-red-700 transition-colors"
            >
              <AnimatedDownloadIcon size={24} />
            </motion.a>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
