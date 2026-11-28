> Otomatik üretildi, kontrol edilmedi.

# Fonksiyon envanteri: mulakat-kocu

Risk sırasına göre: kimlik doğrulama → veri yazma/RLS → iş mantığı → yardımcılar. `test yok` = bu çalışmada kapsanmadı; sonraki çalışma buradan devam eder.

## 1. Kimlik doğrulama ve yetki

| Dosya / fonksiyon | Ne yapar | Beklenen davranış | Kartlar |
| --- | --- | --- | --- |
| `src/lib/auth.ts` signUp | E-posta+şifre ile kayıt | Ad ≥2, e-posta geçerli, şifre ≥6 yoksa AuthError; e-posta kırpılır/küçük harf; oturum yoksa `confirmEmail`, varsa `account` | MLK-MOB-008 |
| `auth.ts` signIn | Şifreyle giriş | Geçersiz e-posta reddedilir; Supabase hataları TR/EN mesaja çevrilir; `email_not_confirmed` kod taşır | MLK-MOB-008 |
| `auth.ts` isValidEmail, toAccount | Doğrulama, kullanıcı eşleme | Boşluklu/eksik uzantılı adres geçersiz; eksik alanlar boş string | MLK-MOB-008 |
| `auth.ts` requestPasswordReset, setNewPassword | Şifre sıfırlama | Geçersiz e-posta/kısa şifre reddedilir | MLK-MOB-009 |
| `auth.ts` sessionFromEmailLink | Bağlantıdan oturum | Fragment token → setSession; `code` → PKCE; yoksa kayıtlı oturum | MLK-MOB-009 |
| `auth.ts` signInWithGoogle | Google OAuth | Web'de yönlenir (null); uygulamada iptal → null; oturum gelmezse hata | MLK-MOB-009 |
| `auth.ts` deleteAccount | Hesabı kalıcı siler | `delete_my_account` RPC; hata → AuthError, çıkış yok | MLK-MOB-010, MLK-MOB-003 (RLS) |
| `auth.ts` signOutAccount, updateName | Çıkış, ad güncelleme | Ad kırpılır; auth hatasında profiles'a yazılmaz (hata kullanıcıya bildirilmez) | MLK-MOB-010 |
| `auth.ts` resendConfirmation, currentAccount, syncLang | Onay maili, oturum okuma, e-posta dili | — | test yok |
| `src/lib/access.ts` useAccess | Misafir sınırları | Misafir yalnız ilk ünite, 3 mülakat; günlük/hata defteri yok; kullanıcı sınırsız. Yalnız cihazda uygulanır | MLK-MOB-012 |
| `src/lib/supabase.ts` | İstemci kurulumu, oturum yenileme | Yalnız ön planda yenileme | test yok |

## 2. Veri yazma ve güvenlik kuralları

| Dosya / fonksiyon | Ne yapar | Beklenen davranış | Kartlar |
| --- | --- | --- | --- |
| `supabase/migrations/*_profiles.sql` (RLS) | profiles tablosu | Kullanıcı yalnız kendi satırını okur/ekler/günceller; anon erişemez; silme politikası yok | MLK-MOB-002 (DB gerekir) |
| `supabase/migrations/*_delete_account.sql` | delete_my_account | Yalnız oturum açmış kendi hesabını siler; anon çağıramaz | MLK-MOB-003 (DB gerekir) |
| `src/lib/cloud.ts` pullProgress | Bulut kopyasını okur | Satır yok → null; hata → undefined | MLK-MOB-011 |
| `cloud.ts` pushProgress, markPending, hasPendingPush | Yükleme + bekleyen bayrağı | Başarıda bayrak silinir, hatada kalır | MLK-MOB-011 |
| `src/lib/store.tsx` StoreProvider (signedIn, signOut, senkron efektleri) | Oturum + bulut senkronu | Bekleyen yerel değişiklik bulutu ezer; sunucuya ulaşılamazsa bulut ezilmemeli | test yok (bkz. SDD risk R1) |
| `tests/security/secrets.test.ts` | Repo gizli anahtar taraması | Gizli anahtar yok | MLK-MOB-001 |

## 3. Bildirimler

| Dosya / fonksiyon | Ne yapar | Beklenen davranış | Kartlar |
| --- | --- | --- | --- |
| `src/lib/reminders.ts` enableReminders | İzin ister | Verilmişse sormaz; hata → false | MLK-MOB-015 |
| `reminders.ts` scheduleReminders / cancelReminders | 7 güne günlük bildirim | Geçmiş saat ve pratik yapılmış bugün atlanır; seri uyarısı yalnız kurtarılabilirken | MLK-MOB-015 |

## 4. İş mantığı

| Dosya / fonksiyon | Ne yapar | Beklenen davranış | Kartlar |
| --- | --- | --- | --- |
| `src/lib/evaluator.ts` evaluateSession, answerSignals, mentions, blankOut | Cevap puanlama | Kaliteye göre puan, eksik kavramlar | MLK-MOB-004 |
| `src/lib/quiz.ts` generateQuiz, generateReviewQuiz, canComplete | Hızlı pratik soruları | Adil seçenekler, tüm tipler üretilir | MLK-MOB-006 |
| `src/lib/reactions.ts` reactionTo, probeKind, followUpFor | Mülakatçı tepkisi | Cevap kalitesine uyar | MLK-MOB-007 |
| `src/lib/interview.ts` sessionQuestions | Karaktere göre soru listesi | Boş değil, tekrarsız, deterministik | MLK-MOB-016 |
| `src/data/*` katalog | Soru kataloğu | Tutarlı | MLK-MOB-005 |
| `store.tsx` noteMiss/noteHit/applyAnswers/logActivity (dışa açık değil) | Hata defteri, seri, XP | <60 hata defterine; ≥70 bir hata siler; seri ardışık günle artar | test yok (dışa açık değil) |
| `store.tsx` addReport, addQuizResult, addDailyResult, addReviewResult | İlerleme kaydı | Günde bir günlük soru; rapor listesi 50 ile sınırlı | test yok |
| `src/lib/achievements.ts` isDone, ACHIEVEMENTS | Rozetler | Hedefte açılır | MLK-MOB-013 |
| `store.tsx` dayKey, levelOf, quizXp | Yardımcılar | 100 XP = 1 seviye | MLK-MOB-014 |
| `src/lib/voice.ts` speak, stopSpeaking | Sesli okuma | — | test yok |

## 5. Yardımcılar

| Dosya / fonksiyon | Ne yapar | Kartlar |
| --- | --- | --- |
| `src/lib/i18n.ts` setLang, tt, pick, locale, upper, loadLang | Dil | MLK-MOB-017 (loadLang/hook'lar test yok) |
| `src/lib/theme.ts` | Tema tercihi | test yok |
| `src/lib/profileOptions.ts` stageLabel, goalLabel | Etiketler | test yok |
| `src/app/*`, `src/components/*` | Ekranlar | Ekran testi yok (e2e-device yok) |
