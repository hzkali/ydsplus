import Link from 'next/link';
import {
  ArrowRight,
  ChartColumn,
  ChartLine,
  Check,
  Crown,
  FileText,
  Flame,
  Gem,
  GraduationCap,
  Play,
  Rocket,
  SearchCheck,
  Send,
  Star,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { DEFAULT_PRICES_TRY } from '@ydsplus/shared';
import { HeroArt } from '@/components/HeroArt';

const SIGNUP = '/giris?mod=kayit';

const FEATURES: { icon: LucideIcon; tone: string; title: string; text: string }[] = [
  {
    icon: Target,
    tone: 'from-rose-100 to-rose-50 text-rose-500',
    title: 'Kişisel plan',
    text: '20 soruluk seviye testiyle tahmini puanını öğren; sınav tarihine göre günlük 15–30 dakikalık planını al.',
  },
  {
    icon: FileText,
    tone: 'from-emerald-100 to-teal-50 text-emerald-500',
    title: 'ÖSYM formatı',
    text: 'Kelime, gramer, cümle tamamlama, çeviri, paragraf — gerçek soru tipleri ve açıklamalı çözümler.',
  },
  {
    icon: ChartColumn,
    tone: 'from-violet-100 to-violet-50 text-violet-500',
    title: 'Gerçek deneme',
    text: '80 soru, 180 dakika. e-YDS bilgisayar arayüzünü birebir taklit eden sınav modu.',
  },
  {
    icon: ChartLine,
    tone: 'from-primary-200 to-primary-50 text-primary-600',
    title: 'Akıllı tekrar',
    text: 'Yanlış yaptığın sorular ve kelimeler, unutmadan hemen önce tekrar karşına çıkar.',
  },
  {
    icon: SearchCheck,
    tone: 'from-emerald-100 to-emerald-50 text-emerald-600',
    title: 'Zayıflık analizi',
    text: 'Soru tipi bazında başarı oranını ve puanını en çok yükseltecek konuyu gör.',
  },
  {
    icon: Flame,
    tone: 'from-orange-100 to-amber-50 text-orange-500',
    title: 'Her gün biraz',
    text: 'Seri, XP, haftalık lig ve rozetlerle motivasyonun düşmesin.',
  },
];

const PLANS: {
  name: string;
  price: string;
  icon: LucideIcon;
  tone: string;
  points: string[];
  popular?: boolean;
}[] = [
  { name: 'Ücretsiz', price: '0 TL', icon: Send, tone: 'from-primary-200 to-primary-50 text-primary-600', points: ['Günde 30 soru', 'Ayda 1 deneme sınavı', 'Reklamlı'] },
  {
    name: 'Premium',
    price: `${DEFAULT_PRICES_TRY.premium.monthly} TL`,
    icon: Crown,
    tone: 'from-primary-200 to-primary-50 text-primary-600',
    points: ['Sınırsız soru ve deneme', 'Reklamsız, çevrimdışı', 'e-YDS arayüz modu', `${DEFAULT_PRICES_TRY.premium.trialDays} gün ücretsiz`],
    popular: true,
  },
  {
    name: 'Premium Plus',
    price: `${DEFAULT_PRICES_TRY.plus.monthly} TL`,
    icon: Gem,
    tone: 'from-violet-200 to-violet-50 text-violet-600',
    points: ['Premium’daki her şey', 'Tüm video dersler', 'AI asistan (günde 50 mesaj)', 'Haftalık canlı ders'],
  },
];

export default function Landing() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#EEF4FF] via-white to-[#F3F7FF]">
      <Backdrop />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-5">
          <Link href="/giris" className="whitespace-nowrap px-1 text-sm font-semibold text-ink hover:text-primary-600 sm:px-2 sm:text-base">
            Giriş Yap
          </Link>
          <Link href={SIGNUP} className="btn-pill whitespace-nowrap px-4 py-2.5 text-sm sm:px-5">
            Ücretsiz Başla <ArrowRight className="hidden h-4 w-4 sm:block" />
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 lg:grid-cols-[1.2fr_1fr] lg:pb-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-teal/25 px-4 py-1.5 text-sm font-semibold text-[#0b6b58]">
            <span className="h-2 w-2 rounded-full bg-success" /> YDS · e-YDS · YÖKDİL
          </span>
          <h1 className="mt-6 text-[2.4rem] font-black leading-[1.08] tracking-tight text-[#0F1B3D] sm:text-[3.4rem] xl:text-[3.75rem]">
            Hedef puanına
            <br />
            <span className="sm:whitespace-nowrap">
            her gün{' '}
            <span className="relative whitespace-nowrap text-primary-600">
              20 dakika
              <svg viewBox="0 0 220 20" className="absolute -bottom-3 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 14 Q60 2 120 9 T216 6" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>{' '}
            ile ulaş
            </span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink/70">
            Seviyeni ölç, sınav tarihine göre kişisel planını al ve her gün ölçülebilir ilerleme gör. Mobilde ve web’de aynı
            hesapla.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link href={SIGNUP} className="btn-pill px-7 py-4 text-base">
              <Rocket className="h-5 w-5" /> Seviye Testine Başla <ArrowRight className="h-5 w-5" />
            </Link>
            <a
              href="#paketler"
              className="inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-4 font-semibold text-ink shadow-[0_10px_30px_-12px_rgba(17,110,238,0.35)] ring-1 ring-primary-200/70 transition hover:-translate-y-0.5 hover:ring-primary-300"
            >
              <Play className="h-4 w-4 fill-primary-600 text-primary-600" /> Paketleri Gör
            </a>
          </div>
        </div>
        <HeroArt />
      </section>

      {/* Neden YDSPlus */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-20">
        <SectionTitle icon={<Star className="h-5 w-5 fill-primary-600 text-primary-600" />} title="Neden YDSPlus?">
          Sınav yolculuğunu daha verimli, daha planlı ve daha kolay hale getir.
        </SectionTitle>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Link
              key={f.title}
              href={SIGNUP}
              className="group flex items-center gap-4 rounded-3xl bg-white/90 p-5 shadow-[0_14px_40px_-18px_rgba(17,110,238,0.35)] ring-1 ring-primary-200/50 transition hover:-translate-y-1 hover:shadow-[0_20px_44px_-16px_rgba(17,110,238,0.45)]"
            >
              <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br ${f.tone}`}>
                <f.icon className="h-7 w-7" strokeWidth={2.2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-lg font-extrabold text-[#0F1B3D]">{f.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-ink/65">{f.text}</span>
              </span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600 transition group-hover:bg-primary-600 group-hover:text-white">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Paketler */}
      <section id="paketler" className="relative z-10 mx-auto max-w-6xl scroll-mt-6 px-5 pb-20">
        <SectionTitle icon={<Crown className="h-5 w-5 fill-amber-400 text-amber-500" />} title="Paketler">
          Hedefine en uygun paketi seç, başarıya bir adım daha yaklaş.
        </SectionTitle>
        <div className="mx-auto mt-12 grid max-w-5xl items-start gap-6 md:grid-cols-3">
          {PLANS.map((p) => (
            <div
              key={p.name}
              className={`relative flex flex-col rounded-3xl bg-white/95 p-7 shadow-[0_18px_44px_-18px_rgba(17,110,238,0.4)] ${
                p.popular ? 'ring-2 ring-primary-600 md:-mt-3 md:pb-9' : 'ring-1 ring-primary-200/60'
              }`}
            >
              {p.popular && (
                <>
                  <span className="absolute -top-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-primary-600 to-[#0B4FE0] px-4 py-1.5 text-sm font-bold text-white shadow-lg shadow-primary-600/30">
                    <Star className="h-3.5 w-3.5 fill-white" /> En Popüler
                  </span>
                  <svg viewBox="0 0 40 40" className="absolute -right-3 -top-9 w-10 text-primary-600" aria-hidden="true">
                    <path d="M8 30 L4 18 M18 26 L22 12 M26 32 L36 26" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </>
              )}
              <div className="flex items-center gap-3">
                <span className={`grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br ${p.tone}`}>
                  <p.icon className="h-6 w-6" strokeWidth={2.2} />
                </span>
                <h3 className="text-xl font-extrabold text-[#0F1B3D]">{p.name}</h3>
              </div>
              <div className="mt-5 font-heading text-[#0F1B3D]">
                <span className="text-4xl font-black">{p.price}</span>
                {p.price !== '0 TL' && <span className="text-2xl font-extrabold">/ay</span>}
              </div>
              <ul className="mt-5 flex-1 space-y-2.5">
                {p.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-[15px] text-ink/80">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" strokeWidth={3} />
                    {pt}
                  </li>
                ))}
              </ul>
              {p.popular ? (
                <Link href={SIGNUP} className="btn-pill mt-7 w-full py-3.5">
                  Başla <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  href={SIGNUP}
                  className="mt-7 inline-flex w-full items-center justify-center rounded-full py-3.5 font-semibold text-primary-700 ring-1 ring-primary-300 transition hover:bg-primary-50"
                >
                  Başla
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      <footer className="relative z-10 mx-auto flex max-w-3xl items-center gap-4 px-5 pb-10 text-sm text-ink/55">
        <span className="h-px flex-1 bg-primary-200" />
        <span>© YDS Plus · Daha yüksek bir puan için</span>
        <span className="h-px flex-1 bg-primary-200" />
      </footer>
    </div>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-heading text-xl font-black sm:text-2xl">
      <GraduationCap className="h-8 w-8 sm:h-9 sm:w-9 fill-primary-600/15 text-primary-600" strokeWidth={2.2} />
      <span className="text-primary-600">
        YDS<span className="text-[#0F1B3D]">Plus</span>
      </span>
    </Link>
  );
}

function SectionTitle({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-3">
        <span className="h-0.5 w-16 rounded bg-gradient-to-l from-primary-600 to-transparent" />
        {icon}
        <span className="h-0.5 w-16 rounded bg-gradient-to-r from-primary-600 to-transparent" />
      </div>
      <h2 className="mt-2 text-3xl font-black text-[#0F1B3D] sm:text-4xl">{title}</h2>
      <p className="mt-2 text-ink/65">{children}</p>
    </div>
  );
}

/** Arka plandaki yumuşak dalgalar ve ışık lekeleri */
function Backdrop() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full bg-primary-200/50 blur-3xl" />
      <div className="absolute -left-40 top-[38%] h-[420px] w-[420px] rounded-full bg-primary-50 blur-3xl" />
      <div className="absolute inset-x-0 top-[560px] h-[260px] bg-gradient-to-b from-transparent via-white/70 to-transparent" />
      <div className="absolute bottom-[-120px] left-1/2 h-[360px] w-[1100px] -translate-x-1/2 rounded-full bg-primary-200/40 blur-3xl" />
    </div>
  );
}
