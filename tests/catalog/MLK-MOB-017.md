---
id: MLK-MOB-017
title: Dil yardımcıları (tt, pick, locale, upper) doğru
project: mulakat-kocu
line: mobile
type: automated
priority: medium
env: unit
status: passed
function: src/lib/i18n.ts#setLang
requirement: FR-010
---

## Amaç

Arayüz ve içerik dili tek yerden gelir; Türkçe büyük harf kuralları yanlışsa metinler bozulur.

## Beklenen

- setLang getLang, tt, pick ve locale değerlerini değiştirir
- upper Türkçede i→İ, ı→I kuralını uygular

## Adımlar

1. Dil değiştirilip yardımcılar çağrılır
