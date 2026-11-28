> Otomatik üretildi, kontrol edilmedi.

# Yazılım Gereksinim Belirtimi (SRS): Mülakat Koçu

ISO/IEC/IEEE 29148'e göre. Gereksinimler kodun bugün yaptığını anlatır; tahminler "(çıkarım)" ile işaretlidir.

## 1. Giriş

- **Amaç:** Mülakat Koçu mobil uygulamasının gereksinimlerini belgelemek.
- **Kapsam:** Expo/React Native uygulaması (iOS, Android, web) ve Supabase arka ucu (auth + `profiles`).
- **Tanımlar:** *Ünite*: bir alandaki soru grubu. *Misafir*: hesapsız deneme. *Karakter*: mülakatçı (İK, Uzman, Yönetici).

## 2. Genel tanım

- **Ürün:** Türkçe/İngilizce mülakat simülasyonu, hızlı pratik, günlük soru ve hata defteri; XP, seri ve rozetlerle oyunlaştırma.
- **Kullanıcı sınıfları:** misafir (kısıtlı), Google ile giriş yapmış kullanıcı. E-posta/şifre girişi kodda kapalı (`EMAIL_AUTH = false`).
- **Kısıtlar:** Cevap değerlendirme cihazda, anahtar kelime tabanlı (sunucu/LLM yok) (çıkarım); misafir sınırları yalnız cihazda.
- **Varsayımlar:** Supabase projesi `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ile yapılandırılır.

## 3. Fonksiyonel gereksinimler

| ID | Açıklama | Kabul ölçütü | Kaynak | Kartlar |
| --- | --- | --- | --- | --- |
| FR-001 | Kayıt ve şifreyle giriş girdileri doğrulanır, hatalar anlaşılır mesajla gösterilir | Geçersiz ad/e-posta/şifre sunucuya gitmeden reddedilir; hata kodları TR/EN mesaja çevrilir | `src/lib/auth.ts` | MLK-MOB-008 |
| FR-002 | Şifre sıfırlama ve e-posta/Google bağlantısıyla oturum açma | Token/kod ile oturum kurulur; başarısızlık false/hata | `src/lib/auth.ts` | MLK-MOB-009 |
| FR-003 | Kullanıcı hesabını kalıcı siler, çıkış yapar, adını günceller | RPC başarılıysa çıkış; hata fırlatılır | `src/lib/auth.ts` | MLK-MOB-010, MLK-MOB-003 |
| FR-004 | İlerleme bulutta saklanır; çevrimdışı değişiklikler sonra yüklenir | pull/push sonuçları ve bekleyen bayrak doğru | `src/lib/cloud.ts`, `store.tsx` | MLK-MOB-011, MLK-MOB-002 |
| FR-005 | Misafir sınırları: ilk ünite, 3 mülakat, günlük/hata defteri yok | `useAccess` kuralları | `src/lib/access.ts` | MLK-MOB-012 |
| FR-006 | Başarımlar hedeflere ulaşınca açılır | Eşikte açılır | `src/lib/achievements.ts` | MLK-MOB-013 |
| FR-007 | XP, seviye (100 XP) ve günlük seri hesaplanır | Formüller doğru | `src/lib/store.tsx` | MLK-MOB-014 |
| FR-008 | Günlük hatırlatıcı bildirimleri planlanır | 7 güne kadar, pratik yapılan gün atlanır | `src/lib/reminders.ts` | MLK-MOB-015 |
| FR-009 | Mülakat soruları karaktere göre seçilir | Boş değil, tekrarsız | `src/lib/interview.ts` | MLK-MOB-016 |
| FR-010 | Arayüz ve içerik TR/EN | Dil değişince metinler değişir | `src/lib/i18n.ts` | MLK-MOB-017 |
| FR-011 | Cevaplar kalite ve kavram kapsamına göre puanlanır | Eksik kavramlar bildirilir | `src/lib/evaluator.ts` | MLK-MOB-004 |
| FR-012 | Soru kataloğu tutarlıdır | Katalog testleri geçer | `src/data` | MLK-MOB-005 |
| FR-013 | Hızlı pratik soruları adil üretilir | Tüm tipler üretilir | `src/lib/quiz.ts` | MLK-MOB-006 |
| FR-014 | Mülakatçı cevaba tepki verir ve ek soru sorar | Tepki kaliteye uyar | `src/lib/reactions.ts` | MLK-MOB-007 |
| FR-015 | Profil verisi yalnızca sahibine açıktır | RLS kendi satırı | `supabase/migrations` | MLK-MOB-002 |
| FR-016 | Hata defteri: <60 puan kayıt, ≥70 bir hata siler | noteMiss/noteHit | `src/lib/store.tsx` | test yok |
| FR-017 | Günlük soru günde bir kez sayılır | `daily.day === bugün` ise yok sayılır | `src/lib/store.tsx` | test yok |
| FR-018 | Sesli mülakatçı, tema ve zamanlı mod | Ayarlar saklanır | `voice.ts`, `theme.ts`, `store.tsx` | test yok |

## 4. Fonksiyonel olmayan gereksinimler

- **NFR-001 Güvenlik:** Repoda gizli anahtar bulunmaz (MLK-MOB-001). Yalnız yayımlanabilir (publishable) anahtar istemcide.
- **NFR-002 Gizlilik:** Hesap silinince `profiles` satırı cascade silinir; gizlilik politikası `docs/legal` altında.
- **NFR-003 Performans:** İlerleme değişikliği 1,5 sn gecikmeyle toplu yüklenir. Başka hedef tanımlı değil (çıkarım).
- **NFR-004 Erişilebilirlik:** Test/ölçüm yok.
- **NFR-005 Yerelleştirme:** TR ve EN; cihaz yerel ayarından seçilir, kalıcıdır.
- **NFR-006 Çevrimdışı:** Yerel durum AsyncStorage'da; bulut hatasında yerel veri korunur.

## 5. Dış arayüzler

- **UI:** Expo Router ekranları (18 route, bkz. `static.md`).
- **API:** Supabase Auth (Google OAuth, e-posta), `profiles` tablosu, `delete_my_account` RPC.
- **Üçüncü taraf:** Google OAuth, expo-notifications, expo-speech/expo-audio (ses klipleri `assets/voice`).

## 6. İzlenebilirlik matrisi

| FR | Kartlar | Durum |
| --- | --- | --- |
| FR-001 | MLK-MOB-008 | geçti |
| FR-002 | MLK-MOB-009 | geçti |
| FR-003 | MLK-MOB-010, MLK-MOB-003 | geçti / atlandı (DB yok) |
| FR-004 | MLK-MOB-011, MLK-MOB-002 | geçti / atlandı |
| FR-005 | MLK-MOB-012 | geçti |
| FR-006 | MLK-MOB-013 | geçti |
| FR-007 | MLK-MOB-014 | geçti |
| FR-008 | MLK-MOB-015 | geçti |
| FR-009 | MLK-MOB-016 | geçti |
| FR-010 | MLK-MOB-017 | geçti |
| FR-011 | MLK-MOB-004 | geçti |
| FR-012 | MLK-MOB-005 | geçti |
| FR-013 | MLK-MOB-006 | geçti |
| FR-014 | MLK-MOB-007 | geçti |
| FR-015 | MLK-MOB-002 | atlandı (DB gerekir) |
| FR-016 | — | **test yok** |
| FR-017 | — | **test yok** |
| FR-018 | — | **test yok** |
