---
id: MLK-MOB-011
title: Bulut ilerleme senkronu (pull/push/bekleyen) doğru
project: mulakat-kocu
line: mobile
type: automated
priority: critical
env: unit
status: passed
function: src/lib/cloud.ts#pushProgress
requirement: FR-004
---

## Amaç

Yanlış senkron kullanıcının ilerlemesini silebilir veya eski veriyle ezebilir.

## Beklenen

- pullProgress satır yoksa veya progress boşsa null döner
- pullProgress hata olursa undefined döner (yerel veri korunur)
- pushProgress id, ad, progress ve updated_at ile upsert eder; başarıda bekleyen bayrağı temizler
- pushProgress hatada false döner ve bekleyen bayrağı korur
- Bayrak başlangıçta kapalıdır
- Girişte bulutta ilerleme varsa cihazdakinin yerine geçer, yükleme yapılmaz
- Girişte bulut boşsa (yeni hesap) cihazdaki ilerleme yüklenir
- Girişte buluta ulaşılamazsa cihazdaki ilerleme ekranda kalır ama buluta yazılmaz; bulut yanıt verene kadar yeniden denenir

## Adımlar

1. Supabase `from` zinciri mock'lanır
2. AsyncStorage mock'u ile bayrak izlenir
