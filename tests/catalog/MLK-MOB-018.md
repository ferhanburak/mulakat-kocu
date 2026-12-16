---
id: MLK-MOB-018
title: Misafir profilini kurup ana sayfaya ulaşıyor
project: mulakat-kocu
line: mobile
type: automated
priority: high
env: e2e-emulator
status: passed
last_run: 2026-12-15
---

## Amaç

Uygulamanın Android'de açıldığını ve yeni bir kullanıcının misafir olarak profil kurulumunu bitirip ana sayfaya ulaştığını doğrulamak.

## Beklenen

- Temiz kurulumda karşılama ekranı açılıyor.
- "Misafir olarak dene" ile meslek, rol, kariyer aşaması ve günlük hedef seçilebiliyor.
- "BAŞLAYALIM" sonrası ana sayfada haftalık şerit ve seçilen meslek görünüyor.

## Adımlar

1. Uygulamayı verisi silinmiş olarak aç; telefon İngilizceyse dili Türkçeye çevir.
2. Misafir olarak devam et; Danışmanlık, Vaka Mülakatı, Junior, Rahat seç.
3. Ana sayfayı kontrol et.

## Not

Akış: `.maestro/MLK-MOB-018-guest-setup.yaml`. Hesap açmaz, Supabase'e yazmaz. test-hub'ın haftalık emülatör işinde çalışır.
