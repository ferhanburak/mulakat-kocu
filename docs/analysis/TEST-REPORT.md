# Test raporu: mulakat-kocu

> Otomatik üretildi · 2026-11-28 · commit `90f6f10` · [koşu](https://github.com/ferhanburak/mulakat-kocu/actions/runs/46197281230)

## Özet

Bütün çalışan testler geçti.

| Durum | Sayı |
| --- | --- |
| geçti | 15 |
| atlandı | 2 |
| **toplam** | **17** |

## Çözülmesi gerekenler

Yok.

## Testler

### MLK-MOB-001

**Repoda gizli anahtar yok**

- **Durum:** geçti
- **Öncelik:** kritik
- **Ortam:** unit

**Amaç**

Repo public. Supabase service_role ya da gizli anahtarlar, imza anahtarları veya .env dosyaları commit'lenirse herkes görür.

**Adımlar**

1. Git'te izlenen tüm dosyaları tara.
2. `.env` (`.env.example` hariç), imza anahtarı ve servis hesabı dosyası ara.
3. Metin dosyalarında Supabase gizli anahtarı, service_role JWT, özel anahtar ve API token kalıpları ara.

### MLK-MOB-002

**Profil verisi yalnızca sahibine açık (RLS)**

- **Durum:** atlandı
- **Öncelik:** kritik
- **Ortam:** ci-supabase

**Amaç**

Her kullanıcının adı ve ilerlemesi `profiles` tablosunda. Başkası okuyamamalı, değiştirememeli.

**Adımlar**

1. Yerel Supabase'de iki kullanıcı oluştur (kayıt tetikleyicisi profilleri açar).
2. Kullanıcı A olarak profilleri oku, kendi profilini güncelle.
3. A olarak B'nin profilini güncellemeyi, başka id ile profil eklemeyi, profil silmeyi dene.
4. Oturumsuz (anon) olarak okumayı dene.
5. public şemadaki tüm tablolarda RLS açık mı bak.

### MLK-MOB-003

**Hesap silme yalnızca kendi hesabını siliyor**

- **Durum:** atlandı
- **Öncelik:** kritik
- **Ortam:** ci-supabase

**Amaç**

Mağazalar uygulama içi hesap silme istiyor. `delete_my_account` başka birinin hesabını silmemeli, oturumsuz çalışmamalı.

**Adımlar**

1. Oturumsuz olarak `delete_my_account()` çağır.
2. A olarak çağır, ardından A ve B'nin auth kayıtlarına bak.

### MLK-MOB-004

**Cevaplar doğru değerlendiriliyor**

- **Durum:** geçti
- **Öncelik:** yüksek
- **Ortam:** unit

**Amaç**

Koçun asıl işi: verilen cevaptaki kavramları bulup eksikleri söylemek. Türkçe ve İngilizce.

**Adımlar**

1. Tam bir cevap, eksik cevap ve örnek cevaplarla değerlendirmeyi çalıştır.

### MLK-MOB-005

**Soru kataloğu tutarlı**

- **Durum:** geçti
- **Öncelik:** orta
- **Ortam:** unit

**Amaç**

Meslek, seviye ve soru kimlikleri karışırsa ilerleme kaydı bozulur.

**Adımlar**

1. TR ve EN kataloğu tara.

### MLK-MOB-006

**Hızlı alıştırma soruları adil üretiliyor**

- **Durum:** geçti
- **Öncelik:** orta
- **Ortam:** unit

**Amaç**

"Ne eksik?", "Hangisi daha güçlü?" ve eşleştirme soruları tek doğru cevaplı olmalı.

**Adımlar**

1. Tüm katalog için alıştırma türlerini üret (TR ve EN).

### MLK-MOB-007

**Mülakatçı tepkileri ve karakterleri doğru**

- **Durum:** geçti
- **Öncelik:** orta
- **Ortam:** unit

**Amaç**

Mülakatçının cevaba göre tepkisi ve ek soruları deneyimin parçası.

**Adımlar**

1. Farklı kalitede cevaplarla tepki ve ek soru üret (TR ve EN).

### MLK-MOB-008

**Giriş/kayıt girdileri doğrulanıyor ve Supabase hataları anlaşılır mesaja çevriliyor**

- **Durum:** geçti
- **Öncelik:** kritik
- **Fonksiyon:** `src/lib/auth.ts#signUp`
- **Gereksinim:** FR-001
- **Ortam:** unit

**Amaç**

Hesap açma ve giriş kullanıcıya ilk dokunan yer; hatalı doğrulama ya da yanlış hata mesajı girişi bozar.

**Beklenen durum**

- Geçersiz e-posta, 2 karakterden kısa ad ve 6 karakterden kısa şifre Supabase'e gitmeden reddedilir
- E-posta kırpılıp küçük harfe çevrilir
- Oturum yoksa `confirmEmail`, oturum varsa `account` döner
- invalid_credentials, user_already_exists, weak_password, rate limit ve ağ hataları TR/EN mesaja çevrilir
- email_not_confirmed hatası `code` taşır

**Adımlar**

1. Supabase auth mock'lanır
2. signUp/signIn farklı girdi ve hata kodlarıyla çağrılır
3. Mesajlar iki dilde kontrol edilir

### MLK-MOB-009

**Şifre sıfırlama, yeni şifre ve e-posta bağlantısından oturum açma çalışıyor**

- **Durum:** geçti
- **Öncelik:** kritik
- **Fonksiyon:** `src/lib/auth.ts#sessionFromEmailLink`
- **Gereksinim:** FR-002
- **Ortam:** unit

**Amaç**

Bağlantıyla oturum açma (şifre sıfırlama, onay, Google) hesabı ele geçirmeye açık kritik bir akıştır.

**Beklenen durum**

- requestPasswordReset geçersiz e-postayı reddeder, geçerliyse /sifre-yenile yönlendirmesiyle gönderir
- setNewPassword 6 karakterden kısa şifreyi reddeder
- URL parçasındaki access/refresh token ile setSession çağrılır
- PKCE `code` ile exchangeCodeForSession çağrılır; hata varsa false
- Bağlantıda bilgi yoksa kayıtlı oturuma bakılır
- Google girişi iptal edilince null, oturum gelmezse hata, başarıda hesap döner

**Adımlar**

1. Supabase, expo-linking ve expo-web-browser mock'lanır
2. Farklı URL biçimleri verilir

### MLK-MOB-010

**Hesap silme, çıkış ve ad güncelleme doğru çalışıyor**

- **Durum:** geçti
- **Öncelik:** kritik
- **Fonksiyon:** `src/lib/auth.ts#deleteAccount`
- **Gereksinim:** FR-003
- **Ortam:** unit

**Amaç**

Hesap silme mağaza zorunluluğu ve KVKK/GDPR gereği; başarısızlık sessizce yutulmamalı.

**Beklenen durum**

- deleteAccount `delete_my_account` RPC'sini çağırır ve ardından çıkış yapar
- RPC hata verirse AuthError fırlatır ve çıkış yapılmaz
- signOutAccount Supabase signOut çağırır
- updateName adı kırpıp auth ve profiles'a yazar; auth hatasında profiles'a yazmaz

**Adımlar**

1. RPC başarılı ve başarısız senaryolarla çağrılır
2. updateName çağrısı sonrası çağrılar doğrulanır

### MLK-MOB-011

**Bulut ilerleme senkronu (pull/push/bekleyen) doğru**

- **Durum:** geçti
- **Öncelik:** kritik
- **Fonksiyon:** `src/lib/cloud.ts#pushProgress`
- **Gereksinim:** FR-004
- **Ortam:** unit

**Amaç**

Yanlış senkron kullanıcının ilerlemesini silebilir veya eski veriyle ezebilir.

**Beklenen durum**

- pullProgress satır yoksa veya progress boşsa null döner
- pullProgress hata olursa undefined döner (yerel veri korunur)
- pushProgress id, ad, progress ve updated_at ile upsert eder; başarıda bekleyen bayrağı temizler
- pushProgress hatada false döner ve bekleyen bayrağı korur
- Bayrak başlangıçta kapalıdır

**Adımlar**

1. Supabase `from` zinciri mock'lanır
2. AsyncStorage mock'u ile bayrak izlenir

### MLK-MOB-012

**Misafir erişim sınırları uygulanıyor**

- **Durum:** geçti
- **Öncelik:** yüksek
- **Fonksiyon:** `src/lib/access.ts#useAccess`
- **Gereksinim:** FR-005
- **Ortam:** unit

**Amaç**

Misafir kısıtları ürünün kayıt dönüşümünü ve içerik korumasını belirler.

**Beklenen durum**

- Misafir yalnızca her alanın ilk ünitesini açar; bilinmeyen ünite kapalıdır
- Misafir 3 mülakat hakkı kullanır, bitince `interviews` ile engellenir
- Kilitli ünite için neden `unit`'tir
- Misafir günlük soru ve hata defterini kullanamaz
- Kayıtlı kullanıcı sınırsızdır

**Adımlar**

1. useStore mock'lanır
2. Oturum ve istatistik değiştirilerek kurallar çağrılır

### MLK-MOB-013

**Başarım kuralları doğru eşiklerde açılıyor**

- **Durum:** geçti
- **Öncelik:** orta
- **Fonksiyon:** `src/lib/achievements.ts#isDone`
- **Gereksinim:** FR-006
- **Ortam:** unit

**Amaç**

Yanlış eşik rozetlerin erken/geç açılmasına yol açar.

**Beklenen durum**

- ID'ler benzersiz, başlık/açıklama iki dilde dolu
- Boş ilerlemede hiçbir başarım açılmaz
- Eşiklerde (seri, XP, puan) tam hedefte açılır
- `uzman` bir alanın tüm ünitelerinin geçilmesini ister
- Kâşif/çok yönlü farklı meslek ve alan sayar

**Adımlar**

1. Farklı Snapshot'larla isDone çağrılır

### MLK-MOB-014

**XP, seviye ve gün anahtarı yardımcıları doğru**

- **Durum:** geçti
- **Öncelik:** orta
- **Fonksiyon:** `src/lib/store.tsx#levelOf`
- **Gereksinim:** FR-007
- **Ortam:** unit

**Amaç**

Seri ve seviye hesapları oyunlaştırmanın temelidir.

**Beklenen durum**

- dayKey yerel y-m-d anahtarı üretir (sıfır dolgusuz)
- levelOf her 100 XP'de bir seviye artar, 1'den başlar
- quizXp 5 + doğru×3 verir
- Zamanlı mod sabitleri pozitiftir

**Adımlar**

1. Yardımcılar sınır değerlerle çağrılır

### MLK-MOB-015

**Günlük hatırlatıcılar doğru planlanıyor**

- **Durum:** geçti
- **Öncelik:** yüksek
- **Fonksiyon:** `src/lib/reminders.ts#scheduleReminders`
- **Gereksinim:** FR-008
- **Ortam:** unit

**Amaç**

Yanlış planlama gereksiz veya hiç bildirim göndermemeye yol açar.

**Beklenen durum**

- İzin zaten varsa tekrar sorulmaz; izin istenir; hata olursa false
- Eski bildirimler silinir, 7 güne kadar günde bir bildirim planlanır
- Saati geçmiş bugün atlanır
- Bugün pratik yapıldıysa bugün atlanır
- Seri uyarısı yalnızca seri kurtarılabilirken gönderilir (TR/EN)
- cancelReminders hepsini iptal eder

**Adımlar**

1. expo-notifications mock'lanır, sahte saat kullanılır

### MLK-MOB-016

**Mülakat soruları karakter ve üniteye göre doğru seçiliyor**

- **Durum:** geçti
- **Öncelik:** yüksek
- **Fonksiyon:** `src/lib/interview.ts#sessionQuestions`
- **Gereksinim:** FR-009
- **Ortam:** unit

**Amaç**

Mülakat oturumunun temel iş mantığı; boş veya tekrarlı soru listesi oturumu bozar.

**Beklenen durum**

- Bilinmeyen ünite boş liste verir
- Her ünite ve karakter için boş olmayan, tekrarsız ve deterministik liste
- Her karakter ünitenin kendi sorularını içerir

**Adımlar**

1. Tüm üniteler ve üç karakter için sessionQuestions çağrılır

### MLK-MOB-017

**Dil yardımcıları (tt, pick, locale, upper) doğru**

- **Durum:** geçti
- **Öncelik:** orta
- **Fonksiyon:** `src/lib/i18n.ts#setLang`
- **Gereksinim:** FR-010
- **Ortam:** unit

**Amaç**

Arayüz ve içerik dili tek yerden gelir; Türkçe büyük harf kuralları yanlışsa metinler bozulur.

**Beklenen durum**

- setLang getLang, tt, pick ve locale değerlerini değiştirir
- upper Türkçede i→İ, ı→I kuralını uygular

**Adımlar**

1. Dil değiştirilip yardımcılar çağrılır
