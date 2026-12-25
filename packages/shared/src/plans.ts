// Paket katmanları ve limitler — taslaktaki "Paketler ve monetizasyon" tablosu.
// Fiyatlar admin panelden değiştirilebilir; buradaki değerler yalnızca varsayılan (seed) değerlerdir.

export const TIERS = ['free', 'premium', 'plus'] as const;
export type Tier = (typeof TIERS)[number];

export const TIER_RANK: Record<Tier, number> = { free: 0, premium: 1, plus: 2 };

export type VideoAccess = 'none' | 'intro' | 'all';

export interface PlanFeatures {
  /** Günlük toplam soru hakkı; null = sınırsız */
  dailyQuestions: number | null;
  /** Aylık deneme sınavı; null = sınırsız */
  mockExamsPerMonth: number | null;
  detailedExamAnalysis: boolean;
  eydsInterfaceMode: boolean;
  ads: boolean;
  offline: boolean;
  videos: VideoAccess;
  aiMessagesPerDay: number;
  liveClassesPerWeek: number;
  customVocabLists: boolean;
}

export const DEFAULT_PLAN_FEATURES: Record<Tier, PlanFeatures> = {
  free: {
    dailyQuestions: 30,
    mockExamsPerMonth: 1,
    detailedExamAnalysis: false,
    eydsInterfaceMode: false,
    ads: true,
    offline: false,
    videos: 'intro',
    aiMessagesPerDay: 0,
    liveClassesPerWeek: 0,
    customVocabLists: false,
  },
  premium: {
    dailyQuestions: null,
    mockExamsPerMonth: null,
    detailedExamAnalysis: false,
    eydsInterfaceMode: true,
    ads: false,
    offline: true,
    // Taslakta Premium için "Yok" yazıyor; Ücretsiz'de olan tanıtım videolarının
    // yükseltince kaybolmaması için 'intro' bırakıldı.
    videos: 'intro',
    aiMessagesPerDay: 5,
    liveClassesPerWeek: 0,
    customVocabLists: true,
  },
  plus: {
    dailyQuestions: null,
    mockExamsPerMonth: null,
    detailedExamAnalysis: true,
    eydsInterfaceMode: true,
    ads: false,
    offline: true,
    videos: 'all',
    aiMessagesPerDay: 50,
    liveClassesPerWeek: 1,
    customVocabLists: true,
  },
};

export const DEFAULT_PRICES_TRY = {
  premium: { monthly: 249, yearly: 1490, trialDays: 7 },
  plus: { monthly: 399, yearly: 2490, trialDays: 3 },
  examPack90Days: 799,
} as const;

/** Ücretsiz katmanda modül bazlı limitler (Öğrenme modülleri tablosu) */
export const FREE_MODULE_LIMITS = {
  vocabCardsPerDay: 20,
  grammarUnits: 3,
  clozePerDay: 10,
  translationPerDay: 10,
  readingTextsPerWeek: 3,
  questionTypeSetPerDay: 5,
} as const;

export const STRIPE_GRACE_PERIOD_DAYS = 3;
export const REFERRAL_REWARD_DAYS = 7;
export const SUPPORT_MAX_GRANT_DAYS = 30;
export const GIFT_EXPIRY_REMINDER_DAYS = 3;
