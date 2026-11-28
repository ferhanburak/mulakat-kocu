---
id: MLK-MOB-013
title: Başarım kuralları doğru eşiklerde açılıyor
project: mulakat-kocu
line: mobile
type: automated
priority: medium
env: unit
status: passed
function: src/lib/achievements.ts#isDone
requirement: FR-006
---

## Amaç

Yanlış eşik rozetlerin erken/geç açılmasına yol açar.

## Beklenen

- ID'ler benzersiz, başlık/açıklama iki dilde dolu
- Boş ilerlemede hiçbir başarım açılmaz
- Eşiklerde (seri, XP, puan) tam hedefte açılır
- `uzman` bir alanın tüm ünitelerinin geçilmesini ister
- Kâşif/çok yönlü farklı meslek ve alan sayar

## Adımlar

1. Farklı Snapshot'larla isDone çağrılır
