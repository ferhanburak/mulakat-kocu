# Gizlilik Politikası ve KVKK Aydınlatma Metni

> **Taslak.** Yayından önce bir hukukçuya kontrol ettirilmeli. Köşeli parantez içindeki alanlar `[...]` doldurulmalı. Uygulama adı kesinleşince "Mülakat Koçu" ifadesi güncellenmeli.

Son güncelleme: 05.12.2026

Bu metin, **Mülakat Koçu** mobil uygulamasını ("Uygulama") kullandığında hangi kişisel verilerinin işlendiğini, neden işlendiğini ve haklarını anlatır. 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") ve uygulanabildiği ölçüde Avrupa Birliği Genel Veri Koruma Tüzüğü ("GDPR") kapsamında hazırlanmıştır.

## 1. Veri sorumlusu

Ferhan Burak Özkan (Iniuria Apps)
Adres: Yenimahalle, Ankara
E-posta: ferhanburak@gmail.com

## 2. Hangi verileri işliyoruz?

| Veri | Ne zaman | Nerede saklanır |
|---|---|---|
| Ad soyad, e-posta adresi | Hesap oluşturduğunda | Sunucuda (Supabase) |
| Şifre | Hesap oluşturduğunda | Sunucuda, yalnızca geri döndürülemez şekilde şifrelenmiş (hash) hâliyle; biz şifreni göremeyiz |
| Hedef meslek, alan, kariyer aşaması, günlük hedef | Profil kurulumunda | Sunucuda (hesabın varsa), aksi hâlde yalnızca cihazında |
| Mülakat cevapların, puanların, raporların, XP, seri, başarımlar, hata defteri | Uygulamayı kullandıkça | Sunucuda (hesabın varsa), aksi hâlde yalnızca cihazında |
| Uygulama dili, tema, hatırlatıcı saati, sesli okuma tercihi | Ayarları değiştirdiğinde | Yalnızca cihazında |

**İşlemediklerimiz:** Konum, rehber, fotoğraf, mikrofon kaydı ve reklam kimliği gibi verilere erişmiyoruz. Uygulamada reklam, analitik veya izleme aracı yoktur. Hatırlatıcı bildirimleri cihazında kurulur, bunun için sunucuya veri gönderilmez.

**Misafir modu:** Hesap açmadan kullanırsan verilerin yalnızca cihazında tutulur ve bize iletilmez.

## 3. Neden işliyoruz? (amaç ve hukuki sebep)

- **Hesabını oluşturmak, giriş yapmanı ve şifreni sıfırlamanı sağlamak:** Sözleşmenin kurulması ve ifası (KVKK m.5/2-c; GDPR m.6/1-b).
- **İlerlemeni saklamak ve cihazlar arasında eşitlemek, cevaplarını değerlendirip rapor üretmek:** Sözleşmenin ifası (KVKK m.5/2-c; GDPR m.6/1-b).
- **Güvenlik, kötüye kullanımın önlenmesi, yasal yükümlülükler:** Meşru menfaat ve hukuki yükümlülük (KVKK m.5/2-ç, f; GDPR m.6/1-c, f).

Cevapların önce cihazında, kural tabanlı bir sistemle değerlendirilir. **Yapay zekâ değerlendirmesi** isteğe bağlıdır: yalnızca hesabın varsa ve raporda ya da Profil'de açarsan, mülakat cevapların, soruları ve örnek cevaplarla birlikte puanlanmak için yapay zekâ hizmetine gönderilir (açık rıza, KVKK m.5/1 ve m.9; GDPR m.6/1-a). Adın, e-postan veya hesap kimliğin bu hizmete gönderilmez. Bu ayarı istediğin zaman Profil'den kapatabilirsin. Cevaplarına ad, telefon gibi kişisel bilgi yazmamanı öneririz.

## 4. Verileri kimlerle paylaşıyoruz?

Verilerini satmıyor ve reklam amacıyla paylaşmıyoruz. Yalnızca hizmeti sunmak için çalıştığımız altyapı sağlayıcısına aktarılır:

- **Supabase Inc.:** Kimlik doğrulama ve veritabanı hizmeti. Veriler Avrupa Birliği'nde (Almanya, Frankfurt) bulunan sunucularda saklanır.
- **Cloudflare, Inc. (Workers AI):** Yalnızca yapay zekâ değerlendirmesini açtıysan, cevapların puanlanması için. Cloudflare bu içeriği saklamadığını ve model eğitiminde kullanmadığını belirtir.
- **Google LLC (Gemini API):** Yalnızca yapay zekâ değerlendirmesini açtıysan ve Cloudflare o an hizmet veremiyorsa. Google, ücretsiz kullanımda gönderilen içeriği hizmetlerini geliştirmek için kullanabilir ve insanlar tarafından incelenebilir. *(Bu sağlayıcı kullanılacaksa hukukçu kontrolü gerekir.)*

Bu sağlayıcılar yurt dışında bulunduğundan veri aktarımı KVKK m.9 kapsamında [açık rızan / Kurul'a bildirilmiş standart sözleşme] ile yapılır. *(Hukukçu kontrolü gereken madde.)*

Yasal bir zorunluluk olduğunda yetkili kamu kurumlarıyla paylaşabiliriz.

## 5. Ne kadar süre saklıyoruz?

Hesabın açık olduğu sürece saklarız. Hesabını sildiğinde ad, e-posta ve ilerleme verilerin sunucudan kalıcı olarak silinir. Yasal saklama yükümlülükleri bunun istisnasıdır.

## 6. Hesabını ve verilerini silme

Uygulamada **Profil → Hesap → Hesabımı sil** yolunu izleyerek hesabını ve sunucudaki tüm verilerini kalıcı olarak silebilirsin. Uygulamaya erişemiyorsan ferhanburak@gmail.com adresine, hesabında kayıtlı e-postadan yazabilirsin.

## 7. Hakların

KVKK m.11 ve GDPR kapsamında şu haklara sahipsin:

- Verilerinin işlenip işlenmediğini öğrenmek ve bilgi istemek
- İşleme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenmek
- Aktarıldığı üçüncü kişileri bilmek
- Eksik veya yanlış verilerin düzeltilmesini istemek
- Verilerinin silinmesini veya yok edilmesini istemek
- Otomatik sistemlerle analiz sonucu aleyhine bir sonuç çıkmasına itiraz etmek
- Kanuna aykırı işleme nedeniyle zarara uğrarsan zararın giderilmesini istemek

Başvurularını ferhanburak@gmail.com adresine iletebilirsin. En geç 30 gün içinde yanıtlarız.

## 8. Güvenlik

Veriler şifreli bağlantı (HTTPS) üzerinden iletilir. Sunucudaki veriye her kullanıcı yalnızca kendi hesabıyla erişebilir (satır düzeyinde güvenlik). Şifreler geri döndürülemez şekilde saklanır.

## 9. Çocuklar

Uygulama 18 yaş altındaki kişilere yönelik değildir. 18 yaş altında olduğunu fark ettiğimiz hesapları sileriz.

## 10. Değişiklikler

Bu metni güncelleyebiliriz. Önemli değişiklikleri uygulama içinde duyururuz. Güncel sürüm her zaman bu sayfadadır.

## 11. İletişim

ferhanburak@gmail.com
