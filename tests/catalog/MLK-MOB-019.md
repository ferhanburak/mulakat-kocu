---
id: MLK-MOB-019
title: Misafir bir yolu ve hızlı pratiği açabiliyor
project: mulakat-kocu
line: mobile
type: automated
priority: medium
env: e2e-emulator
status: passed
last_run: 2026-12-15
---

## Amaç

Bağlantıyla (`mulakatkocu://`) yol ve hızlı pratik ekranlarının açıldığını, misafirin ilk üniteye girebildiğini doğrulamak.

## Beklenen

- `mulakatkocu://track/vaka-mulakati` Vaka Mülakatı yolunu ünitelerle açıyor.
- `mulakatkocu://quiz/vaka-mulakati-1` Pazar Büyüklüğü hızlı pratiğini açıyor, "KONTROL ET" düğmesi görünüyor.

## Adımlar

1. Misafir profilini kur (MLK-MOB-018 ile aynı adımlar).
2. Yol bağlantısını, ardından hızlı pratik bağlantısını aç.

## Not

Akış: `.maestro/MLK-MOB-019-quick-practice.yaml`. Soru cevaplanmaz, hiçbir şey kaydedilmez.
