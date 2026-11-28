---
id: MLK-MOB-009
title: Şifre sıfırlama, yeni şifre ve e-posta bağlantısından oturum açma çalışıyor
project: mulakat-kocu
line: mobile
type: automated
priority: critical
env: unit
status: passed
function: src/lib/auth.ts#sessionFromEmailLink
requirement: FR-002
---

## Amaç

Bağlantıyla oturum açma (şifre sıfırlama, onay, Google) hesabı ele geçirmeye açık kritik bir akıştır.

## Beklenen

- requestPasswordReset geçersiz e-postayı reddeder, geçerliyse /sifre-yenile yönlendirmesiyle gönderir
- setNewPassword 6 karakterden kısa şifreyi reddeder
- URL parçasındaki access/refresh token ile setSession çağrılır
- PKCE `code` ile exchangeCodeForSession çağrılır; hata varsa false
- Bağlantıda bilgi yoksa kayıtlı oturuma bakılır
- Google girişi iptal edilince null, oturum gelmezse hata, başarıda hesap döner

## Adımlar

1. Supabase, expo-linking ve expo-web-browser mock'lanır
2. Farklı URL biçimleri verilir
