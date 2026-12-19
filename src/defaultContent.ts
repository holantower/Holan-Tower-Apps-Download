export interface AppFeature {
  icon: string;
  title: string;
  desc: string;
}

export interface InstallStep {
  step: string;
  title: string;
  desc: string;
  imageUrl: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface AppDetails {
  version: string;
  size: string;
  developer: string;
  updateDate: string;
  requirement: string;
}

export interface AppContent {
  buildingName: string;
  location: string;
  logoUrl: string;
  navDownloadText?: string;
  downloadUrl?: string;
  supportLink?: string;
  heroTitle1: string;
  heroTitle2: string;
  heroSubtitle: string;
  heroDownloadBtnText?: string;
  heroWebBtnText?: string;
  heroImageUrl: string;
  heroBgImageUrl?: string;
  heroPhoneBadgeTitle?: string;
  heroPhoneBadgeSubtitle?: string;
  heroCard1Label?: string;
  heroCard1Text?: string;
  heroCard2Label?: string;
  heroCard2Text?: string;
  featuresBadge?: string;
  featuresTitle?: string;
  featuresSubtitle?: string;
  features: AppFeature[];
  installSteps: InstallStep[];
  installTitle: string;
  installSubtitle: string;
  interfaceTitle: string;
  interfaceSubtitle: string;
  interfaceImages: string[];
  faqTitle?: string;
  faqSubtitle?: string;
  faqs: FaqItem[];
  appCardTitle?: string;
  appCardSubtitle?: string;
  appCardDownloadText?: string;
  appDetails: AppDetails;
  whyTitle: string;
  whySubtitle: string;
  whyFeatures: string[];
  ctaTitle?: string;
  ctaSubtitle?: string;
  ctaDownloadText?: string;
  ctaSupportText?: string;
  ctaTrustText?: string;
  footerDesc: string;
  footerCopyright?: string;
  footerCredit?: string;
  fbLink: string;
  webLink: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  mapEmbedUrl: string;
}

export const defaultContent: AppContent = {
  buildingName: "হলান টাওয়ার",
  location: "হলান, দক্ষিণখান",
  logoUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Logo/holan-logo_BxxGU2n8Q.png",
  navDownloadText: "ডাউনলোড",
  downloadUrl: "https://localapkbuilder.vercel.app/api/builds/rifat/HolanTower-Official.apk/download",
  supportLink: "tel:+8801577601441",
  heroTitle1: "আপনার বিল্ডিং ব্যবস্থাপনা",
  heroTitle2: "এখন হাতের মুঠোয়",
  heroSubtitle: "হলান টাওয়ার অ্যাপের মাধ্যমে সার্ভিস চার্জ, ডেসকো লাইভ ব্যালেন্স, ডেসকো রিচার্জ, নোটিশ দেখা এবং মেইনটেন্যান্স আপডেট পাওয়া এখন আরও সহজ ও নিরাপদ।",
  heroDownloadBtnText: "এখনই ডাউনলোড করুন",
  heroWebBtnText: "ওয়েব ভার্সন",
  heroImageUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Hero/holan-hero_CA3d0cl_x.jpg",
  heroBgImageUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Hero/holan-hero-bg_m-0dP7G7O.webp",
  heroPhoneBadgeTitle: "সার্ভিস চার্জ",
  heroPhoneBadgeSubtitle: "পরিশোধ সফল হয়েছে",
  heroCard1Label: "নোটিশ",
  heroCard1Text: "আগামীকাল লিফট মেইনটেন্যান্স চলবে",
  heroCard2Label: "ডেসকো ব্যালেন্স",
  heroCard2Text: "লাইভ ডেসকো ব্যালেন্স এখানেই",
  featuresBadge: "ফিচারসমূহ",
  featuresTitle: "বিল্ডিং ম্যানেজমেন্ট এখন আরও সহজ",
  featuresSubtitle: "হলান টাওয়ার অ্যাপের মাধ্যমে আপনার দৈনন্দিন জীবনের সকল কাজ এখন এক ক্লিকেই সম্ভব।",
  features: [
    {
      icon: "CreditCard",
      title: "সার্ভিস চার্জ পরিশোধ",
      desc: "বর্তমানে তত্ত্বাবধানে থাকা ব্যক্তির কাছে সার্ভিস চার্জ পরিশোধ করা হচ্ছে। বিকাশ বা নগদের মাধ্যমে খুব শীঘ্রই মাসিক সার্ভিস চার্জ পরিশোধ করার প্রক্রিয়া চালু হবে।"
    },
    {
      icon: "Gauge",
      title: "ডেসকো আপডেট",
      desc: "এখান থেকে বিল্ডিং এর সকল মিটারের ডেসকো সেবা নিতে পারবেন। ডেসকো ব্যালেন্স দেখা, ডেসকো ব্যালেন্স রিচার্জ, রিচার্জ হিস্টরি সহ সকল আপডেট পাবেন।"
    },
    {
      icon: "Zap",
      title: "ডেসকো মিটার রিচার্জ",
      desc: "আমাদের অ্যাপের মাধ্যমে ডেসকো প্রিপেইড মিটার রিচার্জ করুন ঘরে বসেই Ekpay মাধ্যমে, কোনো ঝামেলা ছাড়াই। (পেমেন্ট অপশন: বিকাশ, নগদ, উপায়, রকেট ও ব্যাংকের মাধ্যমে)"
    },
    {
      icon: "Calculator",
      title: "আয় ব্যয় হিসাব",
      desc: "বিল্ডিংয়ের সকল আয়-ব্যয়ের হিসাব স্বচ্ছভাবে সংরক্ষণ ও প্রদর্শন করা হয়।"
    },
    {
      icon: "MessageSquare",
      title: "মতামত ও জরিপ",
      desc: "এখনে বিল্ডিং এর বিভিন্ন কাজের মতামত ও জরিপ চালানো হয়। এর ফলে ফ্ল্যাট মালিক অথবা ভাড়াটিয়া অংশগ্রহণ করতে পারে।"
    },
    {
      icon: "Phone",
      title: "জরুরি নম্বর তালিকা",
      desc: "বিল্ডিং সম্পর্কিত সকলের জরুরি নাম্বার হাতের কাছেই।"
    },
    {
      icon: "Bell",
      title: "বিল্ডিং নোটিশ বোর্ড",
      desc: "বিল্ডিংয়ের যেকোনো জরুরি নোটিশ বা ঘোষণা সাথে সাথে জানুন।"
    },
    {
      icon: "ArrowUp",
      title: "লিফট নির্দেশনা",
      desc: "লিফট মেইনটেন্যান্স বা সমস্যার আপডেট রিয়েল-টাইমে দেখুন।"
    },
    {
      icon: "Wrench",
      title: "মেইনটেন্যান্স আপডেট",
      desc: "পানির পাম্প বা যে কোনো ইলেকট্রিক মেরামতের খবর আগে থেকেই জানুন।"
    },
    {
      icon: "Shield",
      title: "নিরাপত্তা তথ্য",
      desc: "নিরাপত্তার জন্য সর্বক্ষণিক গার্ডের ব্যবস্থা।"
    },
    {
      icon: "Calendar",
      title: "ইভেন্ট ঘোষণা",
      desc: "কমিউনিটি ইভেন্ট বা মিটিংয়ের সময়সূচি জেনে নিন।"
    }
  ],
  installSteps: [
    {
      step: "০১",
      title: "ডাউনলোড বাটনে ক্লিক করুন",
      desc: "আমাদের ওয়েবসাইটে থেকে নিচের ডাউনলোড বাটনে ক্লিক করে অ্যাপটি ডাউনলোড শুরু করুন",
      imageUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Install-Guide/install-step-1_iprYoHhxx.png"
    },
    {
      step: "০২",
      title: "ফাইল ডাউনলড করতে..",
      desc: "ডাউনলোড করতে Download anyway তে ক্লিক করুন",
      imageUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Install-Guide/install-step-2__sEzAWv6-.png"
    },
    {
      step: "০৩",
      title: "উপরে ৩ ডট এ ক্লিক করুন",
      desc: "ডাউনলোড ফাইল এ যেতে উপরের ৩ ডট অপশন এ ক্লিক করুন।",
      imageUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Install-Guide/install-step-3_lODA6VSmZ.png"
    },
    {
      step: "০৪",
      title: "ডাউনলোড অপশনে যেতে",
      desc: "ডাউনলোড ফাইল গুলো দেখতে Downloads অপটিন ক্লিক করুন ",
      imageUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Install-Guide/install-step-4_ypVzEqT5V.png"
    },
    {
      step: "০৫",
      title: "আমাদের অ্যাপস",
      desc: "ডাউনলোড অ্যাপ থেকে আমাদের apk ফাইল টি তে ক্লিক করুন",
      imageUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Install-Guide/install-step-5_1i_hEcfL0.png"
    },
    {
      step: "০৫",
      title: "ইনস্টল করতে",
      desc: "ইনস্টল করতে Package Installer (আইকনসহ) অপশনে ক্লিক করুন।",
      imageUrl: "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Install-Guide/install-step-6_rmYRAETk8.png"
    }
  ],
  installTitle: "ইন্সটলেশন গাইড",
  installSubtitle: "মাত্র ৪টি সহজ ধাপে অ্যাপটি আপনার ফোনে সেটআপ করুন",
  interfaceTitle: "অ্যাপ ইন্টারফেস",
  interfaceSubtitle: "সহজ এবং ইউজার ফ্রেন্ডলি ডিজাইন",
  interfaceImages: [
    "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Screenshots/screenshot-1_ozdKK340u.jpg",
    "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Screenshots/screenshot-2_xjNzQMxzC.jpg",
    "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Screenshots/screenshot-3_6a_jHOebE.jpg",
    "https://ik.imagekit.io/holantower/Holan_Tower-Download_APPS/Screenshots/screenshot-4_vHXJfX5Zv.jpg"
  ],
  faqTitle: "সচরাচর জিজ্ঞাসিত প্রশ্ন",
  faqSubtitle: "আপনার মনে হতে পারে এমন কিছু প্রশ্নের উত্তর",
  faqs: [
    {
      q: "অ্যাপ কিভাবে ডাউনলোড করবো?",
      a: "আমাদের ওয়েবসাইটের 'ডাউনলোড' বাটনে ক্লিক করলেই অ্যাপটি ডাউনলোড শুরু হবে।"
    },
    {
      q: "লগইন সমস্যা হলে কি করবো?",
      a: "আমাদের অ্যাপ এখন পর্যন্ত লগইন করার প্রয়োজন নেই। ভবিষ্যতে লগইন অপশন চালু হবে।"
    },
    {
      q: "আপডেট কিভাবে পাবো?",
      a: "অ্যাপের মধ্যেই আপডেটের নোটিফিকেশন পাবেন। সেখান থেকে এক ক্লিকেই আপডেট করা যাবে।"
    },
    {
      q: "আইফোনে কি ব্যবহার করা যাবে?",
      a: "বর্তমানে এটি শুধুমাত্র অ্যান্ড্রয়েড ব্যবহারকারীদের জন্য। আইওএস ভার্সন শীঘ্রই আসছে।"
    }
  ],
  appCardTitle: "হলান টাওয়ার অ্যাপ",
  appCardSubtitle: "অফিসিয়াল ভার্সন",
  appCardDownloadText: "সরাসরি ডাউনলোড করুন",
  appDetails: {
    version: "5.0",
    size: "১৯ মেগাবাইট",
    developer: "রিফাত হাসান",
    updateDate: "২ মে ২০২৬",
    requirement: "Android 8.0+"
  },
  whyTitle: "কেন ব্যবহার করবেন?",
  whySubtitle: "ডিজিটাল জীবনযাত্রার সুবিধা",
  whyFeatures: [
    "সময় বাঁচান এবং ঝামেলা মুক্ত থাকুন",
    "দ্রুত এবং নিরাপদ বিল পরিশোধ ব্যবস্থা",
    "রিয়েল-টাইম নোটিশ এবং আপডেট",
    "সিকিউরড কমিউনিকেশন চ্যানেল",
    "সম্পূর্ণ ডিজিটাল ম্যানেজমেন্ট সিস্টেম"
  ],
  ctaTitle: "আজই যুক্ত হোন আমাদের ডিজিটাল কমিউনিটিতে",
  ctaSubtitle: "আপনার জীবনযাত্রাকে আরও সহজ, নিরাপদ এবং আধুনিক করতে হলান টাওয়ার অ্যাপটি আজই ডাউনলোড করুন।",
  ctaDownloadText: "ডাউনলোড করুন",
  ctaSupportText: "সাপোর্ট",
  ctaTrustText: "১০০% নিরাপদ ও সুরক্ষিত ডাউনলোড",
  footerDesc: "আধুনিক আবাসন ব্যবস্থাপনার এক অনন্য উদাহরণ। আমরা নিশ্চিত করি সর্বোচ্চ নিরাপত্তা এবং নাগরিক সুবিধা।",
  footerCopyright: "© ২০২৬ হলান টাওয়ার। সর্বস্বত্ব সংরক্ষিত।",
  footerCredit: "Design By A.H.M. RIFAT HASAN",
  fbLink: "https://www.facebook.com/holantower",
  webLink: "https://holantower.vercel.app/",
  contactEmail: "holantower@gmail.com",
  contactPhone: "+8801577-601441",
  contactAddress: "বাড়ি : #৭৫৫, হলান টাওয়ার, হলান, দক্ষিনখান ঢাকা - ১২৩০",
  mapEmbedUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d912.112!2d90.4152!3d23.8735!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3755c5d0f1a8c5b1%3A0x4a4a4a4a4a4a4a4a!2sHolan%20Tower!5e1!3m2!1sen!2sbd!4v1712880000000!5m2!1sen!2sbd"
};
