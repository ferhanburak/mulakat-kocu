# Statik analiz: mulakat-kocu

> Otomatik üretildi. Bu bölüm dosyalardan okunan kesin bilgilerdir; yorum içermez.

Dosya sayısı (git'te izlenen): 1875

## Paketler

### `package.json` (mulakat-kocu)

Bağımlılık: 27 · geliştirme: 9

- Expo ~58.0.25
- Expo Router ~58.0.31
- React Native 0.88.1
- React 19.3.0
- Supabase JS ^2.119.0
- Jest ~30.5.2

Betikler:

- `start`: `expo start`
- `android`: `expo start --android`
- `ios`: `expo start --ios`
- `web`: `expo start --web`
- `lint`: `expo lint`
- `test`: `jest`
- `test:hub`: `node -e "require('fs').mkdirSync('test-results',{recursive:true})" && jest --ci --json --outputFile=test-results/test-hub-unit.json`

## Yapılandırma dosyaları

- `app.json`
- `supabase/config.toml`
- `tsconfig.json`
- `.env.example`

## Workflow'lar

- `.github/workflows/test-hub-analyze.yml`
- `.github/workflows/test-hub.yml`

## Supabase tabloları (2 migration)

| Tablo | RLS | Politika |
| --- | --- | --- |
| profiles | açık | 3 |

## Route ve ekranlar

| Route | Tür | Dosya |
| --- | --- | --- |
| `/` | screen | `src/app/index.tsx` |
| `/giris` | screen | `src/app/giris.tsx` |
| `/giris-tamam` | screen | `src/app/giris-tamam.tsx` |
| `/gunluk` | screen | `src/app/gunluk.tsx` |
| `/hatalar` | screen | `src/app/hatalar.tsx` |
| `/hosgeldin` | screen | `src/app/hosgeldin.tsx` |
| `/ilerleme` | screen | `src/app/ilerleme.tsx` |
| `/kayit` | screen | `src/app/kayit.tsx` |
| `/meslekler` | screen | `src/app/meslekler.tsx` |
| `/profession/[id]` | screen | `src/app/profession/[id].tsx` |
| `/profil` | screen | `src/app/profil.tsx` |
| `/profil-kurulum` | screen | `src/app/profil-kurulum.tsx` |
| `/quiz/[unitId]` | screen | `src/app/quiz/[unitId].tsx` |
| `/report/[id]` | screen | `src/app/report/[id].tsx` |
| `/session/[unitId]` | screen | `src/app/session/[unitId].tsx` |
| `/sifre-sifirla` | screen | `src/app/sifre-sifirla.tsx` |
| `/sifre-yenile` | screen | `src/app/sifre-yenile.tsx` |
| `/track/[id]` | screen | `src/app/track/[id].tsx` |

## Ortam değişkenleri (yalnızca adlar)

- `CATALOG_GAPS`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `EXPO_PUBLIC_SUPABASE_URL`
- `QUIZ_STATS`
- `SUPABASE_DB_URL`

## Testler

- Test dosyası: 7
- Maestro akışı: 0
- Katalog kartı (`tests/catalog`): 7
- Testlerde geçen kart ID'si: MLK-MOB-001, MLK-MOB-002, MLK-MOB-003, MLK-MOB-004, MLK-MOB-005, MLK-MOB-006, MLK-MOB-007

## Klasörler

| Klasör | Dosya |
| --- | --- |
| `.github` | 2 |
| `.github/workflows` | 2 |
| `assets` | 1758 |
| `assets/voice` | 1752 |
| `docs` | 7 |
| `docs/legal` | 4 |
| `scripts` | 2 |
| `src` | 80 |
| `src/app` | 19 |
| `src/components` | 5 |
| `src/data` | 25 |
| `src/lib` | 31 |
| `supabase` | 6 |
| `supabase/migrations` | 2 |
| `supabase/templates` | 2 |
| `tests` | 10 |
| `tests/catalog` | 7 |
| `tests/rls` | 2 |
| `tests/security` | 1 |
