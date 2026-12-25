# YDS Plus

YDS / e-YDS / YÖKDİL hazırlık uygulaması — mobil (iOS, Android), web ve admin paneli.
Ürün taslağı: [YDS Plus – Mobil ve Web Uygulama Taslağı](https://claude.ai/artifact/JsrC89r3pdeMxGvnha4BTT)

## Yapı

```
packages/shared   Ortak kurallar: paketler/limitler, entitlement çözümleme, hediye kodu kuralları, tasarım token'ları
apps/api          NestJS + Prisma (PostgreSQL) API
  prisma/         Veri modeli (schema.prisma) ve seed
  src/auth        Kayıt, giriş, JWT, rol yetkisi, referans ödülü
  src/entitlements  GET /me/entitlement — tüm hak kaynaklarının birleştiği servis
  src/gift-codes  POST /gift-codes/redeem
  src/admin       Hediye tanımlama/uzatma/iptal, kod üretici, denetim kaydı
  src/billing     Stripe checkout + webhook, RevenueCat webhook
apps/web          Next.js 16 + Tailwind 4 — tek dağıtım (port 3001):
                    /          tanıtım, giriş/kayıt, Bugün, Pratik, Premium, Profil
                    /yonetim   admin: kullanıcı arama, hak tanımla/uzat/iptal, hediye kodu üretici
                    /api       apps/api (NestJS) aynı süreçte — src/pages/api/[...path].ts
apps/mobile       Expo SDK 58 + expo-router — Ana sayfa, Dersler, Kelime, Deneme, Profil sekmeleri
```

React tüm uygulamalarda **19.3.0**'a sabitlenmiştir (kök `package.json` → `overrides`). React Native,
`react` sürümünün kendi renderer'ıyla birebir aynı olmasını ister; Expo SDK yükseltilirken bu sürüm de birlikte güncellenmeli.

## Kurulum

Gerekenler: Node 24+ ve bir PostgreSQL veritabanı. Üç seçenek:

- **Kurulumsuz (önerilen, geliştirme için):** `npm run db:dev -w @ydsplus/api` — Prisma'nın yerel
  geliştirme veritabanını arka planda başlatır ve bağlantı adresini yazar; bunu `apps/api/.env` → `DATABASE_URL`'e koy.
  Durdurmak: `npx prisma dev stop ydsplus` (apps/api içinde).
- Docker: `docker compose up -d`
- Kendi PostgreSQL kurulumun

```bash
npm install
cp apps/api/.env.example apps/api/.env      # değerleri doldur (JWT_SECRET'i uzun ve rastgele yap)
npm run prisma:migrate -w @ydsplus/api      # tabloları oluşturur
npm run prisma:seed -w @ydsplus/api         # Ücretsiz / Premium / Premium Plus / Sınav paketi
npm run build
npm start -w @ydsplus/api                   # http://localhost:3000/health
```

İstemciler (her biri ayrı terminalde):

```bash
npm run dev:web      # http://localhost:3001 — admin: http://localhost:3001/yonetim
npm run dev:mobile   # Expo Go ile QR kodu okut
```

- Web/admin API adresi: `apps/web/.env.local` → `NEXT_PUBLIC_API_URL` (tanımsızsa aynı sitedeki `/api`)
- Mobil API adresi: `apps/mobile/.env` → `EXPO_PUBLIC_API_URL` (Android emülatöründe `http://10.0.2.2:3000`,
  telefonda bilgisayarın yerel IP'si)
- Admin hesabı: kayıt olduktan sonra veritabanında `users.role` alanını `super_admin` yap
  (`npx prisma studio` ile ya da SQL: `UPDATE users SET role='super_admin' WHERE email='...'`).

Test ve tip denetimi:

```bash
npm test                          # birim testleri (veritabanı gerekmez)
npm run typecheck
npm run smoke -w @ydsplus/api     # uçtan uca: çalışan API + veritabanı üzerinde 29 kontrol
```

`smoke` her çalıştırmada `smoke-…@ornek.com` adresli yeni test kullanıcıları oluşturur; üretim veritabanında çalıştırma.

## Vercel'e yükleme (tek proje)

Web, admin ve API tek Vercel projesi olarak yayınlanır; ayarlar `apps/web/vercel.json` içindedir.

1. Vercel → **Add New → Project** → bu GitHub deposunu seç.
2. **Root Directory** olarak `apps/web` seç. (Build/Install komutlarına dokunma; `vercel.json` belirler.)
3. PostgreSQL ekle: ör. Vercel **Storage → Neon**, bölge **Frankfurt** (fonksiyonlar da `fra1`'de çalışır).
   `prisma dev` adresi yalnızca bu bilgisayarda geçerlidir, Vercel'de kullanılamaz.
4. **Environment Variables**:

   | Değişken | Zorunlu | Açıklama |
   |---|---|---|
   | `DATABASE_URL` | evet | PostgreSQL adresi (havuzlu olan) |
   | `JWT_SECRET` | evet | Uzun, rastgele değer: `openssl rand -base64 48` |
   | `DATABASE_URL_UNPOOLED` | hayır | Migration için havuzsuz adres (Neon kendisi ekler) |
   | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | ödeme için | Webhook: `https://ALANADI/api/webhooks/stripe` |
   | `REVENUECAT_WEBHOOK_AUTH` | mobil ödeme için | Webhook: `https://ALANADI/api/webhooks/revenuecat` |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | hayır | İlk yayında süper admin hesabı açar |
   | `PLUS_USER_EMAIL`, `PLUS_USER_PASSWORD`, `PLUS_USER_NAME` | hayır | İlk yayında 1 yıllık Premium Plus kullanıcı açar |
   | `WEB_URL`, `ADMIN_URL` | hayır | Varsayılan: projenin Vercel adresi |

5. **Deploy.** Production derlemesi bekleyen migration'ları uygular ve paket tablosu boşsa seed çalıştırır.
   Önizleme (preview) dağıtımları şemaya dokunmaz. `main` dalına her push yeniden yayınlar.

`NEXT_PUBLIC_API_URL` Vercel'de tanımlanmamalı. Yayındaki mobil uygulama için `EXPO_PUBLIC_API_URL=https://ALANADI/api`.
Vercel derlemesini yerelde denemek için: `npm run build:vercel`.

## API uçları

Vercel'de tüm uçların başına `/api` gelir (ör. `/api/auth/login`).

| Uç | Kim | Açıklama |
|---|---|---|
| `POST /auth/register`, `POST /auth/login` | herkes | `referralCode` ile kayıtta iki tarafa 7 gün Premium |
| `GET /me/entitlement` | kullanıcı | `{ tier, ends_at, source, ads_enabled }` |
| `GET /me/entitlements` | kullanıcı | Paket geçmişi (profil ekranı) |
| `POST /gift-codes/redeem` | kullanıcı | Saatte 5 hatalı deneme sınırı |
| `POST /billing/stripe/checkout` | kullanıcı | `{ priceId }` → Stripe Checkout URL |
| `POST /webhooks/stripe` | Stripe | İmza doğrulamalı, tekrar gelen olaylar yok sayılır |
| `POST /webhooks/revenuecat` | RevenueCat | `Authorization` başlığı doğrulanır |
| `GET /admin/users?q=` | destek | Kullanıcı arama |
| `GET /admin/users/:id/grants` | destek | Etkin hak + tüm haklar |
| `POST /admin/users/:id/grants` | destek (≤30 gün), süper admin | Manuel hediye paket |
| `POST /admin/grants/:id/extend` · `/revoke` | destek, süper admin | Uzat / iptal et |
| `POST /admin/gift-codes/batch` | pazarlama | Kod üretici (1–1000 adet) |
| `GET /admin/gift-codes` · `POST /admin/gift-codes/:id/disable` | pazarlama | Rapor / devre dışı bırak |

Tüm admin işlemleri `audit_logs` tablosuna yazılır.

## Entitlement kuralları

- Geçerli haklardan **en yüksek katman** kazanır (plus > premium > free); eşitlikte bitişi en geç olan.
- Ödeme dışı haklar (admin, hediye kodu, kurum, referans) **aktif ücretli aboneliğin bitişinden sonra** başlar.
- Stripe'ta başarısız ödeme → **3 gün ek süre** (`grace`), sonraki webhook'lar süreyi uzatmaz.
- Dönem sonunda iptal edilen abonelik (`cancelled`) dönem sonuna kadar geçerli.
- Stripe olay sırası garanti olmadığından abonelik her olayda Stripe'tan yeniden okunur.
- Mobil uygulama RevenueCat'te `appUserID` olarak API'deki `user.id`'yi kullanmalı.

## Bilinen eksikler

İstemciler:

- Pratik ekranı `packages/shared/src/modules.ts` içindeki 5 modül (modül başına 106 soru, 11 set) ve 5 soruluk karışık setle
  çalışıyor; soru metinleri `packages/shared/src/questions/` altında; günlük ilerleme
  web'de tarayıcıda, mobilde bellekte tutuluyor (pratik API'si gelince sunucuya taşınacak)
- Mobilde uygulama içi satın alma (RevenueCat paywall) ve gerçek AdMob reklamları yok — ikisi de native modül
  olduğundan Expo Go'da değil, geliştirme derlemesinde (`npx expo run:android` / EAS) eklenecek
- Web'de AdSense birimi yerine yer tutucu var; reklam yalnızca `ads_enabled=true` iken gösteriliyor
- Web ve admin token'ı `localStorage`'da tutuyor; yayından önce httpOnly cookie'ye geçilmeli
- Admin: toplu CSV atama, içerik (CMS), finans ve denetim kaydı ekranları "yakında" olarak duruyor

API:

- Google / Apple ile giriş, e-posta doğrulama, şifre sıfırlama
- Toplu CSV atama (kayıtlı olmayanlara davet) — bekleyen hak tablosu gerekiyor
- Hediye bildirimleri (push + e-posta) ve bitişten 3 gün önce hatırlatma
- Hatalı hediye kodu denemesi sayacı bellekte; Vercel'de örnek başına sayılır, kesin sınır için Redis'e taşınmalı
  (entitlement önbelleği Vercel'de kapalıdır)
- Askıya alınmış kullanıcının mevcut token'ı süresi dolana kadar çalışır
- Soru bankası, pratik, deneme, SRS uçları (şema hazır, servisler yazılmadı)
