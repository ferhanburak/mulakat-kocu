> Otomatik üretildi, kontrol edilmedi.

# Yazılım Tasarım Belirtimi (SDD): Mülakat Koçu

IEEE 1016'ya göre.

## 1. Giriş

Expo Router tabanlı React Native uygulaması; durum cihazda (AsyncStorage), hesaplar ve bulut kopyası Supabase'de.

## 2. Mimari

Kaynak: `package.json`, `src/lib/supabase.ts`. Güvenilirlik: **kesin**.

```mermaid
flowchart LR
  U[Kullanıcı] --> A[Mülakat Koçu uygulaması]
  A --> S[(Supabase Auth + Postgres)]
  A --> G[Google OAuth]
  A --> N[Yerel bildirimler]
```

Kaynak: klasör yapısı. Güvenilirlik: **çıkarım**.

```mermaid
flowchart TB
  subgraph App[Expo uygulaması]
    R[src/app: ekranlar] --> L[src/lib: iş mantığı]
    L --> D[src/data: katalog]
    R --> C[src/components]
    L --> ST[(AsyncStorage)]
  end
  L --> SB[(Supabase)]
```

## 3. Bileşenler

| Modül | Sorumluluk | Bağımlılık |
| --- | --- | --- |
| `store.tsx` | Tüm ilerleme durumu, bulut senkronu, başarım/bildirim tetikleme | auth, cloud, reminders, achievements |
| `auth.ts` | Supabase Auth sarmalayıcı | supabase, i18n |
| `cloud.ts` | profiles pull/push | supabase, AsyncStorage |
| `access.ts` | Misafir kuralları | store, data |
| `evaluator.ts`, `reactions.ts`, `interview.ts`, `quiz.ts` | Mülakat/pratik mantığı | data |
| `reminders.ts` | Yerel bildirim planı | expo-notifications |
| `i18n.ts`, `theme.ts`, `voice.ts` | Dil, tema, ses | — |

Kaynak: import grafiği. Güvenilirlik: **çıkarım**.

```mermaid
classDiagram
  class StoreProvider
  class Auth
  class Cloud
  class Access
  class Reminders
  class Evaluator
  StoreProvider --> Auth
  StoreProvider --> Cloud
  StoreProvider --> Reminders
  Access --> StoreProvider
  StoreProvider --> Evaluator
```

## 4. Veri tasarımı

Kaynak: `supabase/migrations`. Güvenilirlik: **kesin**.

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : "id (cascade)"
  PROFILES {
    uuid id PK
    text name
    jsonb progress
    timestamptz updated_at
  }
```

RLS açık; `select/insert/update` yalnız `auth.uid() = id` (authenticated). anon yetkisi geri alınmış. **Silme politikası yok**: doğrudan DELETE satır silmez, hesap silme `delete_my_account` (security definer) ile yapılır. `handle_new_user` tetikleyicisi kayıtta satır açar.

## 5. Arayüz tasarımı

Rotalar: `/`, `/giris`, `/giris-tamam`, `/kayit`, `/hosgeldin`, `/profil`, `/profil-kurulum`, `/meslekler`, `/profession/[id]`, `/track/[id]`, `/session/[unitId]`, `/quiz/[unitId]`, `/report/[id]`, `/gunluk`, `/hatalar`, `/ilerleme`, `/sifre-sifirla`, `/sifre-yenile`. API: Supabase `profiles` (select/upsert/update), RPC `delete_my_account`.

## 6. Dinamik görünüm

Kaynak: `store.tsx`, `cloud.ts`. Güvenilirlik: **çıkarım**.

```mermaid
sequenceDiagram
  participant U as Kullanıcı
  participant S as Store
  participant A as Auth
  participant C as Cloud
  U->>A: Google ile giriş
  A-->>S: Account
  S->>C: pullProgress
  C-->>S: progress / null / undefined
  S->>S: bulut varsa uygula, yoksa yerel yüklenecek
  U->>S: pratik bitir
  S->>C: pushProgress (1,5 sn gecikmeli)
```

```mermaid
sequenceDiagram
  participant U as Kullanıcı
  participant S as Store
  participant E as Evaluator
  U->>S: mülakat cevapları
  S->>E: evaluateSession
  E-->>S: Report
  S->>S: XP, seri, hata defteri, rozet
```

## 7. Güvenlik tasarımı

- Satır düzeyinde güvenlik: kullanıcı yalnız kendi `profiles` satırına erişir.
- İstemcide yalnız publishable anahtar; gizli anahtar taraması (MLK-MOB-001).
- Misafir kısıtları yalnız istemcide; atlatılabilir (kabul edilmiş, ürün kararı).
- Oturum jetonları AsyncStorage'da (şifrelenmemiş) (çıkarım).

## 8. Kararlar, riskler ve teknik borç

- **R1 (yüksek, çıkarım):** `store.tsx` `signedIn` içinde `pullProgress` hatası (`undefined`) "bulutta yok" gibi ele alınır (`cloud` falsy → yerel ilerleme yüklenir). Sunucuya ulaşılamadığında giriş yapan kullanıcının yerel/misafir ilerlemesi buluttaki gerçek ilerlemeyi ezebilir. Başlangıç akışı (`undefined` ayrımı) doğru ele alıyor; `signedIn` almıyor. Kod değiştirilmedi; React render aracı olmadığı için test yazılamadı.
- **R2 (orta):** `updateName` hatayı sessizce yutar.
- **R3 (düşük):** RLS ve hesap silme testleri yalnız Supabase veritabanı olan CI'da çalışır; yerelde atlanır.
- **R4:** Ekran ve bileşenler için test yok.
- **Karar:** E-posta girişi kapalı (`EMAIL_AUTH=false`), yalnız Google + misafir.
