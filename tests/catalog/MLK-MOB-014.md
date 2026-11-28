---
id: MLK-MOB-014
title: XP, seviye ve gün anahtarı yardımcıları doğru
project: mulakat-kocu
line: mobile
type: automated
priority: medium
env: unit
status: passed
function: src/lib/store.tsx#levelOf
requirement: FR-007
---

## Amaç

Seri ve seviye hesapları oyunlaştırmanın temelidir.

## Beklenen

- dayKey yerel y-m-d anahtarı üretir (sıfır dolgusuz)
- levelOf her 100 XP'de bir seviye artar, 1'den başlar
- quizXp 5 + doğru×3 verir
- Zamanlı mod sabitleri pozitiftir

## Adımlar

1. Yardımcılar sınır değerlerle çağrılır
