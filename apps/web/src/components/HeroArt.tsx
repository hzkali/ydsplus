import { Clock } from 'lucide-react';

/** Tanıtım sayfası illüstrasyonu: hedef tahtası + ok, "+20 dk" kartı, kontrol listesi. Resim dosyası yok, saf SVG/CSS. */
export function HeroArt() {
  return (
    <div className="@container relative mx-auto aspect-[1.25] w-full max-w-[560px] select-none" aria-hidden="true">
      {/* Yumuşak arka plan lekesi */}
      <div className="absolute inset-[8%_0_4%_10%] rounded-full bg-gradient-to-br from-primary-200/70 via-primary-50 to-transparent blur-2xl" />

      {/* Yukarı ok */}
      <svg viewBox="0 0 120 160" className="absolute right-[4%] top-[6%] w-[19%] animate-float-slow">
        <defs>
          <linearGradient id="up" x1="0" y1="1" x2="0.4" y2="0">
            <stop offset="0" stopColor="#C3DBFB" stopOpacity="0.2" />
            <stop offset="1" stopColor="#87B6F6" />
          </linearGradient>
        </defs>
        <path d="M18 150 Q40 95 62 62 L44 54 L98 8 L100 78 L84 66 Q66 100 52 150 Z" fill="url(#up)" />
      </svg>

      {/* Hedef tahtası */}
      <svg viewBox="0 0 400 400" className="absolute left-[24%] top-[4%] w-[60%] drop-shadow-[0_30px_40px_rgba(17,110,238,0.25)]">
        <defs>
          <radialGradient id="ring-blue" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#418BF1" />
            <stop offset="1" stopColor="#0E4FB0" />
          </radialGradient>
          <radialGradient id="ring-white" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#D9E7FB" />
          </radialGradient>
          <linearGradient id="side" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0E58BE" />
            <stop offset="1" stopColor="#0A3D85" />
          </linearGradient>
        </defs>
        {/* Kalınlık (3B etkisi) */}
        <circle cx="214" cy="212" r="176" fill="url(#side)" />
        <circle cx="200" cy="200" r="176" fill="url(#ring-blue)" />
        <circle cx="200" cy="200" r="140" fill="url(#ring-white)" />
        <circle cx="200" cy="200" r="106" fill="url(#ring-blue)" />
        <circle cx="200" cy="200" r="72" fill="url(#ring-white)" />
        <circle cx="200" cy="200" r="40" fill="url(#ring-blue)" />
        <circle cx="200" cy="200" r="16" fill="#0A3D85" />
        {/* Ok */}
        <g>
          <line x1="204" y1="196" x2="352" y2="48" stroke="#0E58BE" strokeWidth="11" strokeLinecap="round" />
          <path d="M334 40 L372 6 L380 26 L362 34 Z" fill="#116EEE" />
          <path d="M360 66 L394 28 L374 20 L366 38 Z" fill="#418BF1" />
          <path d="M344 34 L372 6 L394 28 L366 56 Z" fill="#116EEE" opacity="0.9" />
        </g>
      </svg>

      {/* +20 dk kartı */}
      <div className="absolute left-[0%] top-[22%] w-[29%] -rotate-[10deg] animate-float rounded-[22px] bg-white/95 p-[4%] shadow-[0_20px_40px_-12px_rgba(17,110,238,0.35)] ring-1 ring-primary-200/60">
        <Clock className="h-[22%] w-[22%] min-h-6 min-w-6 text-primary-600" strokeWidth={2.5} />
        <div className="mt-2 font-heading text-[6.2cqw] whitespace-nowrap font-extrabold italic leading-none text-primary-600">
          +20 dk
        </div>
      </div>

      {/* Kontrol listesi kartı */}
      <div className="absolute bottom-[2%] right-[2%] w-[34%] rotate-[8deg] animate-float-delayed rounded-[22px] bg-white/95 p-[4.5%] shadow-[0_24px_44px_-12px_rgba(17,110,238,0.35)] ring-1 ring-primary-200/60">
        {[0.9, 0.75, 0.85].map((w, i) => (
          <div key={i} className="flex items-center gap-[8%] py-[6%]">
            <span className="grid aspect-square w-[20%] shrink-0 place-items-center rounded-md bg-primary-600 text-white">
              <svg viewBox="0 0 16 16" className="w-[70%]">
                <path d="M3 8.5 L6.5 12 L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="h-[6px] rounded-full bg-primary-200" style={{ width: `${w * 70}%` }} />
          </div>
        ))}
      </div>

      {/* Süs noktaları */}
      <span className="absolute left-[18%] top-[8%] h-[3.5%] w-[3.5%] rounded-full bg-primary-500/70" />
      <span className="absolute right-[0%] top-[0%] h-[7%] w-[7%] rounded-full bg-primary-300/60" />
      <svg viewBox="0 0 24 24" className="absolute bottom-[26%] left-[16%] w-[5%] text-primary-300">
        <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill="currentColor" />
      </svg>
    </div>
  );
}
