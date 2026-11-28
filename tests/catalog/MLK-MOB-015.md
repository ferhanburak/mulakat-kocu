---
id: MLK-MOB-015
title: Günlük hatırlatıcılar doğru planlanıyor
project: mulakat-kocu
line: mobile
type: automated
priority: high
env: unit
status: passed
function: src/lib/reminders.ts#scheduleReminders
requirement: FR-008
---

## Amaç

Yanlış planlama gereksiz veya hiç bildirim göndermemeye yol açar.

## Beklenen

- İzin zaten varsa tekrar sorulmaz; izin istenir; hata olursa false
- Eski bildirimler silinir, 7 güne kadar günde bir bildirim planlanır
- Saati geçmiş bugün atlanır
- Bugün pratik yapıldıysa bugün atlanır
- Seri uyarısı yalnızca seri kurtarılabilirken gönderilir (TR/EN)
- cancelReminders hepsini iptal eder

## Adımlar

1. expo-notifications mock'lanır, sahte saat kullanılır
