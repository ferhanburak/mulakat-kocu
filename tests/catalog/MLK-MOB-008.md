---
id: MLK-MOB-008
title: Giriş/kayıt girdileri doğrulanıyor ve Supabase hataları anlaşılır mesaja çevriliyor
project: mulakat-kocu
line: mobile
type: automated
priority: critical
env: unit
status: passed
function: src/lib/auth.ts#signUp
requirement: FR-001
---

## Amaç

Hesap açma ve giriş kullanıcıya ilk dokunan yer; hatalı doğrulama ya da yanlış hata mesajı girişi bozar.

## Beklenen

- Geçersiz e-posta, 2 karakterden kısa ad ve 6 karakterden kısa şifre Supabase'e gitmeden reddedilir
- E-posta kırpılıp küçük harfe çevrilir
- Oturum yoksa `confirmEmail`, oturum varsa `account` döner
- invalid_credentials, user_already_exists, weak_password, rate limit ve ağ hataları TR/EN mesaja çevrilir
- email_not_confirmed hatası `code` taşır

## Adımlar

1. Supabase auth mock'lanır
2. signUp/signIn farklı girdi ve hata kodlarıyla çağrılır
3. Mesajlar iki dilde kontrol edilir
