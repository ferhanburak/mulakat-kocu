---
id: MLK-MOB-012
title: Misafir erişim sınırları uygulanıyor
project: mulakat-kocu
line: mobile
type: automated
priority: high
env: unit
status: passed
function: src/lib/access.ts#useAccess
requirement: FR-005
---

## Amaç

Misafir kısıtları ürünün kayıt dönüşümünü ve içerik korumasını belirler.

## Beklenen

- Misafir yalnızca her alanın ilk ünitesini açar; bilinmeyen ünite kapalıdır
- Misafir 3 mülakat hakkı kullanır, bitince `interviews` ile engellenir
- Kilitli ünite için neden `unit`'tir
- Misafir günlük soru ve hata defterini kullanamaz
- Kayıtlı kullanıcı sınırsızdır

## Adımlar

1. useStore mock'lanır
2. Oturum ve istatistik değiştirilerek kurallar çağrılır
