---
id: MLK-MOB-016
title: Mülakat soruları karakter ve üniteye göre doğru seçiliyor
project: mulakat-kocu
line: mobile
type: automated
priority: high
env: unit
status: passed
function: src/lib/interview.ts#sessionQuestions
requirement: FR-009
---

## Amaç

Mülakat oturumunun temel iş mantığı; boş veya tekrarlı soru listesi oturumu bozar.

## Beklenen

- Bilinmeyen ünite boş liste verir
- Her ünite ve karakter için boş olmayan, tekrarsız ve deterministik liste
- Her karakter ünitenin kendi sorularını içerir

## Adımlar

1. Tüm üniteler ve üç karakter için sessionQuestions çağrılır
