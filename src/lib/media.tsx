import { useState, useEffect, type ReactNode } from 'react';
import { motion } from 'motion/react';
import {
  CreditCard,
  Gauge,
  Zap,
  Calculator,
  MessageSquare,
  Phone,
  Bell,
  ArrowUp,
  Wrench,
  Shield,
  Calendar,
  Smartphone,
  Users,
} from 'lucide-react';

export const APK_DOWNLOAD_URL =
  'https://localapkbuilder.vercel.app/api/builds/rifat/HolanTower-Official.apk/download';

export const DEFAULT_MAP_EMBED_URL =
  'https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d912.260769595932!2d90.4321598!3d23.852604!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3755c70057ad5d4f%3A0xe6299bcc3a3ae506!2z4Ka54Kay4Ka-4KaoIOCmn-CmvuCmk-Cmr-CmvOCmvuCmsCAtIOCmueCmsuCmvuCmqCDgpp_gpr7gppPgpq_gprzgpr7gprA!5e1!3m2!1sbn!2sbd!4v1752594822521!5m2!1sbn!2sbd';

export function isSafeImageSrc(src: string): boolean {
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

export function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeSupportLink(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'tel:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

export function isSafeMapEmbedUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.google.com' ||
        parsed.hostname === 'google.com' ||
        parsed.hostname === 'maps.google.com')
    );
  } catch {
    return false;
  }
}

export function resolveDisplayImageUrl(rawUrl: string): string {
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

export function inferImageCategory(path: string): string {
  if (path === 'logoUrl') return 'logo';
  if (path === 'heroImageUrl' || path === 'heroBgImageUrl') return 'hero';
  if (path.startsWith('interfaceImages')) return 'screenshots';
  if (path.startsWith('installSteps')) return 'install-guide';
  return 'general';
}

export const AnimatedDownloadIcon = ({
  size = 24,
  className = '',
}: {
  size?: number;
  className?: string;
}) => (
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
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
    >
      <polyline points="7 7 12 12 17 7" />
      <line x1="12" y1="12" x2="12" y2="2" />
    </motion.g>
  </svg>
);

export const SafeImage = ({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) => {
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

export interface FeatureIconOption {
  key: string;
  label: string;
}

export const FEATURE_ICON_OPTIONS: FeatureIconOption[] = [
  { key: 'CreditCard', label: 'পেমেন্ট' },
  { key: 'Gauge', label: 'মিটার' },
  { key: 'Zap', label: 'ডেসকো' },
  { key: 'Calculator', label: 'হিসাব' },
  { key: 'MessageSquare', label: 'মতামত' },
  { key: 'Phone', label: 'ফোন' },
  { key: 'Bell', label: 'নোটিশ' },
  { key: 'ArrowUp', label: 'লিফট' },
  { key: 'Wrench', label: 'মেরামত' },
  { key: 'Shield', label: 'নিরাপত্তা' },
  { key: 'Calendar', label: 'ইভেন্ট' },
  { key: 'Smartphone', label: 'অ্যাপ' },
  { key: 'Users', label: 'কমিউনিটি' },
];

export function renderFeatureIcon(iconKey: string, className = 'w-6 h-6'): ReactNode {
  switch (iconKey) {
    case 'CreditCard':
      return <CreditCard className={className} />;
    case 'Gauge':
      return <Gauge className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    case 'Calculator':
      return <Calculator className={className} />;
    case 'MessageSquare':
      return <MessageSquare className={className} />;
    case 'Phone':
      return <Phone className={className} />;
    case 'Bell':
      return <Bell className={className} />;
    case 'ArrowUp':
      return <ArrowUp className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    case 'Shield':
      return <Shield className={className} />;
    case 'Calendar':
      return <Calendar className={className} />;
    case 'Users':
      return <Users className={className} />;
    case 'Smartphone':
    default:
      return <Smartphone className={className} />;
  }
}
