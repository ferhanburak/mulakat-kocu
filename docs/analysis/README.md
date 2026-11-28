---
analyzed_commit: 90f6f107086f0ad6d114397d50c153893d0dc185
analyzed_at: 2026-11-28
---

> Otomatik üretildi, kontrol edilmedi.

# Mülakat Koçu: devir paketi

## Genel bakış

Mesleklere göre mülakat simülasyonu, hızlı pratik, günlük soru ve hata defteri sunan Expo (SDK 58) / React Native uygulaması. Arka uç Supabase (Google girişi + `profiles`).

## Lokalde çalıştırma

1. `npm install`
2. Ortam değişkenleri (yalnız adlar): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. `.env.example` örnek verir.
3. `npx expo start`
4. Testler: `npm test`; test-hub sonuç dosyası için `npm run test:hub`. RLS testleri `SUPABASE_DB_URL` ister (yoksa atlanır). Diğer değişkenler: `QUIZ_STATS`, `CATALOG_GAPS` (tanı çıktısı).

## Kod haritası

- `src/app`: Expo Router ekranları
- `src/lib`: iş mantığı (auth, store, cloud, evaluator, quiz, reminders...)
- `src/data`: soru kataloğu (TR/EN), mülakatçılar
- `src/components`: ortak bileşenler
- `supabase`: migration'lar ve e-posta şablonları
- `tests`: RLS, güvenlik ve katalog kartları; birim testler `src/lib/__tests__`
- `assets/voice`, `scripts`: ses klipleri ve üretim betikleri

## Deploy

EAS ile (`eas build`, `eas update`); depoda EAS yapılandırması bu çalışmada incelenmedi (çıkarım). CI: `.github/workflows/test-hub.yml`.

## Belgeler

- [functions.md](functions.md)
- [TEST-REPORT.md](TEST-REPORT.md)
- [SRS.md](SRS.md)
- [SDD.md](SDD.md)
