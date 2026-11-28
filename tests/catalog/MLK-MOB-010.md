---
id: MLK-MOB-010
title: Hesap silme, çıkış ve ad güncelleme doğru çalışıyor
project: mulakat-kocu
line: mobile
type: automated
priority: critical
env: unit
status: passed
function: src/lib/auth.ts#deleteAccount
requirement: FR-003
---

## Amaç

Hesap silme mağaza zorunluluğu ve KVKK/GDPR gereği; başarısızlık sessizce yutulmamalı.

## Beklenen

- deleteAccount `delete_my_account` RPC'sini çağırır ve ardından çıkış yapar
- RPC hata verirse AuthError fırlatır ve çıkış yapılmaz
- signOutAccount Supabase signOut çağırır
- updateName adı kırpıp auth ve profiles'a yazar; auth hatasında profiles'a yazmaz

## Adımlar

1. RPC başarılı ve başarısız senaryolarla çağrılır
2. updateName çağrısı sonrası çağrılar doğrulanır
