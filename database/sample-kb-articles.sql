-- Örnek Bilgi Bankası Makaleleri
-- Troy Ticket Sistemi için hazır KB içerikleri

-- NOT: Bu script'i çalıştırmadan önce kategoriler ve en az bir IT kullanıcısı (author_id için) olmalı

-- 1. E-posta İmzası Nasıl Eklenir?
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'Outlook E-posta İmzası Nasıl Eklenir?',
  'outlook-eposta-imzasi-ekleme',
  NULL, -- category_id sonra güncellenecek
  E'# Outlook E-posta İmzası Ekleme

## Adım 1: İmza Ayarlarını Açın
1. Outlook''u açın
2. Sol üst köşeden **Dosya** > **Seçenekler**''e tıklayın
3. Sol menüden **Posta**''yı seçin
4. **İmzalar...** butonuna tıklayın

## Adım 2: Yeni İmza Oluşturun
1. **Yeni** butonuna tıklayın
2. İmzanıza bir isim verin (örn: "Troy İmzam")
3. Metin kutusuna imza bilgilerinizi yazın:
   - Adınız Soyadınız
   - Pozisyonunuz
   - Troy AVM
   - Telefon: +90 XXX XXX XX XX
   - E-posta: adiniz@troy.com.tr

## Adım 3: Otomatik Ekleme Ayarları
- **Yeni iletiler** için imzanızı seçin
- **Yanıtlar/iletmeler** için imzanızı seçin (opsiyonel)

## Adım 4: Kaydedin
**Tamam** > **Tamam** butonlarına tıklayarak kaydedin.

✅ Artık gönderdiğiniz tüm e-postalarda imzanız otomatik eklenecektir!',
  'Outlook e-posta programında kurumsal imza nasıl eklenir? Adım adım rehber.',
  ARRAY['outlook', 'e-posta', 'imza', 'email'],
  TRUE,
  1 -- İlk IT kullanıcısı
);

-- 2. POS Terminal Bağlantı Sorunu
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'POS Terminal Bağlantı Hatası Çözümü',
  'pos-terminal-baglanti-hatasi',
  NULL,
  E'# POS Terminal Bağlantı Hatası Çözümü

## Yaygın Belirtiler
- "Bağlantı kurulamadı" hatası
- Terminal ekranda donuyor
- "Host bulunamadı" mesajı

## Çözüm Adımları

### 1. Fiziksel Bağlantıyı Kontrol Edin
✓ Ethernet kablosunun hem terminale hem de modeme tam takılı olduğundan emin olun
✓ Kablo hasarlı mı kontrol edin
✓ Modem ışıkları yanıyor mu bakın

### 2. Terminali Yeniden Başlatın
1. POS terminalin arkasındaki güç düğmesini **10 saniye** basılı tutun
2. Cihazın tamamen kapanmasını bekleyin
3. 30 saniye bekleyin
4. Tekrar açın ve başlama ekranını bekleyin (1-2 dakika)

### 3. Ağ Ayarlarını Kontrol Edin
Terminalin ekranından:
- **Menü** > **Ayarlar** > **İletişim**
- IP adresi **192.168.x.x** formatında olmalı
- Gateway ayarlanmış olmalı

### 4. Hala Çözülmedi mi?
📞 IT Destek''e talep açın:
- Mağaza adı
- POS terminal seri numarası (cihazın arkasında)
- Hata mesajının fotoğrafı

⚠️ **Acil Durum:** Kasa çalışmıyorsa öncelik: ACIL olarak talep açın!',
  'POS terminal bağlantı hatası nasıl çözülür? Adım adım troubleshooting rehberi.',
  ARRAY['pos', 'terminal', 'bağlantı', 'kasa', 'ödeme'],
  TRUE,
  1
);

-- 3. Şifre Sıfırlama
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'Windows Şifremi Unuttum - Ne Yapmalıyım?',
  'windows-sifre-sifirlama',
  NULL,
  E'# Windows Şifre Sıfırlama

## Şifrenizi Mi Unuttunuz?
Endişelenmeyin! IT ekibimiz 15 dakika içinde şifrenizi sıfırlayabilir.

## Hemen Yapmanız Gerekenler

### 1. Talep Açın
Bu sayfadan **Yeni Talep** oluşturun:
- Kategori: **Yazılım** > **Şifre/Hesap Yönetimi**
- Öncelik: **Yüksek** (çalışamıyorsanız)
- Açıklama: "Windows giriş şifremi unuttum"

### 2. Kimlik Doğrulama
Güvenlik nedeniyle şifre sıfırlama için:
✓ Yöneticinizin onayı gerekir, veya
✓ Kimlik doğrulama soruları sorulabilir

### 3. Yeni Şifrenizi Alın
IT ekibi size:
- Geçici bir şifre verir
- İlk girişte değiştirmeniz gerekir
- Güçlü şifre kurallarına uymalısınız:
  - En az 8 karakter
  - Büyük/küçük harf
  - Rakam ve özel karakter

## Şifrenizi Unutmamak İçin İpuçları
💡 Şifre yöneticisi kullanın (Chrome/Edge kayıtlı şifreler)
💡 Şifrenizi kimseyle paylaşmayın
💡 Basit şifreler kullanmayın (123456, doğum tarihi vb.)

⏱️ **Ortalama Çözüm Süresi:** 15 dakika',
  'Windows giriş şifrenizi mi unuttunuz? Nasıl sıfırlayabilirsiniz?',
  ARRAY['şifre', 'windows', 'login', 'hesap', 'güvenlik'],
  TRUE,
  1
);

-- 4. T-Soft Ürün Aktarımı
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'T-Soft''a Ürün Nasıl Aktarılır? (CSV)',
  'tsoft-urun-aktarimi-csv',
  NULL,
  E'# T-Soft''a Ürün Aktarımı (CSV)

## Gerekli Dosya Formatı

### Excel Sütun Başlıkları (Zorunlu)
```
Barkod | Ürün Adı | Fiyat | Stok | Kategori | KDV
```

### Örnek Satır
```
8690000123456 | Erkek Tişört | 199.90 | 25 | Giyim | 20
```

## Adım Adım Aktarım

### 1. Excel Dosyasını Hazırlayın
✓ Tüm sütunlar dolu olmalı
✓ Fiyat formatı: **199.90** (noktalı, virgül yok)
✓ Barkod 13 haneli olmalı
✓ KDV sadece rakam: 1, 10, 20

### 2. CSV Olarak Kaydedin
1. **Dosya** > **Farklı Kaydet**
2. Dosya türü: **CSV (Virgülle Ayrılmış) (*.csv)**
3. Kaydet

⚠️ **UYARI:** Excel UTF-8 uyarısı verirse **Evet**''e tıklayın

### 3. T-Soft''a Yükleyin
1. T-Soft''u yönetici olarak açın
2. **Ürün Yönetimi** > **Toplu Aktarım**
3. CSV dosyanızı seçin
4. **Önizleme** yapın - hatalı satırlar kırmızı görünür
5. **Aktar** butonuna tıklayın

## Sık Karşılaşılan Hatalar

### "Barkod formatı hatalı"
→ Barkod 13 haneli sayı olmalı (EAN-13 standardı)

### "Fiyat formatı yanlış"
→ Virgül yerine nokta kullanın: 199.90

### "Kategori bulunamadı"
→ Kategori adı T-Soft''taki ile birebir aynı olmalı

## Yardıma mı İhtiyacınız Var?
📎 Hatalı CSV dosyanızı talebe ekleyin, düzeltelim!',
  'T-Soft e-ticaret programına CSV ile toplu ürün aktarımı nasıl yapılır?',
  ARRAY['t-soft', 'ürün', 'csv', 'aktarım', 'e-ticaret'],
  TRUE,
  1
);

-- 5. Yazıcı Sorunları
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'Yazıcı Yazdırmıyor - İlk Kontroller',
  'yazici-yazdirmiyor-cozum',
  NULL,
  E'# Yazıcı Yazdırmıyor - Hızlı Çözümler

## 1. Fiziksel Kontroller (30 saniye)

✅ **Güç kablosu takılı mı?**
✅ **Kağıt var mı?** Kağıt tepsisini kontrol edin
✅ **Kağıt sıkışması var mı?** Ön/arka kapakları açıp bakın
✅ **Mürekkep/Toner dolumu?** Seviyeyi kontrol edin
✅ **USB/Ağ kablosu bağlı mı?**

## 2. Bilgisayar Tarafı Kontroller

### Yazıcı Çevrimiçi Mi?
1. Windows: **Ayarlar** > **Cihazlar** > **Yazıcılar**
2. Yazıcınızı bulun
3. "Çevrimdışı" yazıyorsa: Sağ tık > **Yazıcıyı Çevrimiçi Kullan**

### Varsayılan Yazıcı Mı?
- Yazıcıya sağ tık > **Varsayılan Yazıcı Olarak Ayarla**

### Yazdırma Kuyruğunu Temizleyin
1. Yazıcıya çift tık
2. Bekleyen işleri seçin
3. **Belge** > **İptal**

## 3. Yeniden Başlatma
Genellikle en etkili çözüm:
1. Yazıcıyı kapatın, fişten çekin
2. 30 saniye bekleyin
3. Tekrar açın ve hazır olmasını bekleyin (1-2 dk)
4. Bilgisayardan test yazdırması yapın

## 4. Test Sayfası Yazdırın
1. **Ayarlar** > **Yazıcılar**
2. Yazıcıya sağ tık > **Özellikler**
3. **Test Sayfası Yazdır** butonuna tıklayın

✅ Test sayfası çıktıysa: Sorun yazılım tarafında
❌ Çıkmadıysa: Yazıcı donanım sorunu olabilir

## 5. Hala Çalışmıyor mu?
📞 **IT Destek** talep açın:
- Yazıcı modeli ve seri numarası
- Hata mesajı (varsa) fotoğrafı
- Hangi adımları denediğinizi belirtin',
  'Yazıcınız yazdırmıyor mu? İlk yapmanız gereken kontroller ve hızlı çözümler.',
  ARRAY['yazıcı', 'yazdırma', 'printer', 'donanım'],
  TRUE,
  1
);

-- 6. VPN Bağlantısı
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'Uzaktan Çalışma: VPN Kurulumu ve Kullanımı',
  'vpn-kurulum-kullanim',
  NULL,
  E'# VPN Kurulumu ve Kullanımı

## VPN Nedir?
VPN (Sanal Özel Ağ), evden veya dışarıdan ofis ağına güvenli bağlanmanızı sağlar.

## İlk Kurulum (Sadece Bir Kez)

### 1. VPN Yazılımını İndirin
- IT''den size gönderilen linki kullanın
- Veya IT Destek''ten talep açın

### 2. Kullanıcı Bilgilerinizi Alın
IT ekibi size verecek:
- VPN kullanıcı adı (genellikle e-postanız)
- VPN şifresi (Windows şifrenizden farklı)

### 3. Bağlantıyı Kurun
1. VPN programını açın
2. **Sunucu adresi:** vpn.troy.com.tr
3. Kullanıcı adı ve şifrenizi girin
4. **Bağlan** butonuna tıklayın

## Her Gün Kullanım

### Bağlanma
1. VPN uygulamasını açın
2. Şifrenizi girin
3. Bağlanana kadar bekleyin (10-30 saniye)
4. ✅ Yeşil onay işareti görünce hazırsınız

### Şimdi Neler Yapabilirsiniz?
- Şirket dosyalarına erişebilirsiniz (Z:\ sürücüsü)
- ERP''ye bağlanabilirsiniz
- Dahili sistemleri kullanabilirsiniz

### Bağlantıyı Kesme
İşiniz bitince:
- VPN simgesine sağ tık
- **Bağlantıyı Kes**

## Sık Sorunlar

### "Bağlantı kurulamadı"
✓ İnternet bağlantınızı kontrol edin
✓ VPN şifrenizi doğru girdiğinizden emin olun
✓ Şirket ağı dışındaysanız VPN gereklidir

### "Kimlik doğrulama hatası"
→ Şifreniz yanlış veya değişmiş olabilir
→ IT''den şifre sıfırlama isteyin

### Çok yavaş bağlanıyor
- VPN üzerinden tüm internet trafiğiniz geçiyordur
- Sadece iş dosyalarınıza eriştiğinizden emin olun

🔒 **Güvenlik:** VPN şifrenizi kimseyle paylaşmayın!',
  'Evden çalışırken ofis ağına VPN ile nasıl bağlanılır? Kurulum ve kullanım rehberi.',
  ARRAY['vpn', 'uzaktan', 'remote', 'bağlantı', 'güvenlik'],
  TRUE,
  1
);

-- 7. FaturaTurka Entegrasyonu
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'FaturaTurka E-Fatura Entegrasyonu Nasıl Yapılır?',
  'faturaturka-entegrasyon',
  NULL,
  E'# FaturaTurka E-Fatura Entegrasyonu

## Gerekli Bilgiler
Başlamadan önce hazır olmalı:
✓ FaturaTurka hesabı (eğer yoksa IT açacak)
✓ Şirket vergi numarası
✓ Mali Mühür şifresi

## Entegrasyon Adımları

### 1. ERP''de FaturaTurka Modülünü Aktifleştirin
1. ERP > **Ayarlar** > **Modüller**
2. **E-Fatura Entegrasyonu** yanındaki kutuyu işaretleyin
3. Kaydet ve ERP''yi yeniden başlatın

### 2. FaturaTurka Ayarlarını Yapın
1. **E-Fatura** > **Entegrasyon Ayarları**
2. **Provider:** FaturaTurka seçin
3. **Kullanıcı Adı:** IT''den alacağınız bilgi
4. **Şifre:** Mali mühür şifreniz
5. **Test modu** kutucuğunu işaretleyin (ilk deneme için)

### 3. Test Faturası Gönderin
1. ERP''de yeni bir fatura oluşturun
2. Müşteri: Kendi şirketiniz (test için)
3. **E-Fatura Gönder** butonuna tıklayın
4. 2-3 dakika içinde durum: "Gönderildi" olmalı

✅ **Başarılı:** Test modunu kapatabilirsiniz
❌ **Hata aldıysanız:** IT Destek''e log dosyasını gönderin

### 4. Canlıya Alın
- Test modu kutucuğunu kaldırın
- Kaydedin
- Artık gerçek faturalarınızı gönderebilirsiniz!

## Fatura Durumları

| Durum | Açıklama |
|-------|----------|
| Beklemede | Henüz gönderilmedi |
| Gönderildi | FaturaTurka''ya ulaştı |
| Teslim Edildi | Alıcı aldı |
| Reddedildi | Alıcı reddetti (not ekleyip tekrar gönderin) |
| Hata | Entegrasyon sorunu - IT ile iletişime geçin |

## Sık Hatalar

### "Mali mühür şifresi hatalı"
→ IT''den şifreyi doğrulatın

### "Vergi numarası kayıtlı değil"
→ Müşteri vergi numarasını kontrol edin
→ Müşteri e-fatura mükellef i mi kontrol edin (GİB sorgulaması)

### "SOAP hatası"
→ İnternet bağlantınızı kontrol edin
→ FaturaTurka servisleri çalışıyor mu? (status.faturaturka.com.tr)

📞 **Destek:** Entegrasyon sorunlarında hata logunu talebe ekleyin!',
  'FaturaTurka e-fatura entegrasyonu nasıl kurulur? ERP bağlantı rehberi.',
  ARRAY['faturaturka', 'e-fatura', 'entegrasyon', 'erp', 'muhasebe'],
  TRUE,
  1
);

-- 8. Ağ/İnternet Sorunları
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'İnternet Bağlantım Yok - Ne Yapmalıyım?',
  'internet-baglanti-sorunu',
  NULL,
  E'# İnternet Bağlantı Sorunu Çözümü

## Hızlı Teşhis

### Sadece Sizde Mi Sorun Var?
- Yanınızdaki arkadaşınıza sorun: "Senin internet çalışıyor mu?"
- ✅ Sadece sizde: Bilgisayar sorunu
- ❌ Herkeste: Ağ/Modem sorunu

## Bilgisayar Tarafı Çözümler

### 1. Wi-Fi Açık Mı?
- Windows: Sağ alt köşe > WiFi simgesi
- Kapalıysa açın

### 2. Doğru Ağa Bağlı Mısınız?
Şirket ağı: **Troy_Office** (5 GHz tercih edin)
Misafir ağı: **Troy_Guest**

### 3. "Uçak Modu" Kapalı Mı?
- **Ayarlar** > **Ağ ve İnternet**
- Uçak modu: **Kapalı** olmalı

### 4. Ağ Adaptörünü Yeniden Başlatın
```
1. Windows + X tuşlarına basın
2. "Ağ Bağlantıları"nı seçin
3. WiFi simgesine sağ tık > "Devre Dışı Bırak"
4. 10 saniye bekleyin
5. Tekrar sağ tık > "Etkinleştir"
```

### 5. Bilgisayarı Yeniden Başlatın
En basit ama genellikle en etkili çözüm!

## Modem/Ağ Sorunu ise

### Modem Işıkları Normal Mi?
✅ Yeşil/Mavi: Normal
❌ Kırmızı/Yanıp sönen: Sorun var

### Modemi Yeniden Başlatın
1. Modem fişini çekin
2. **60 saniye** bekleyin (önemli!)
3. Fişi takın
4. Tüm ışıklar düzelene kadar bekleyin (3-5 dakika)

## IP Adresi Yenileme (İleri Seviye)

Komut İstemi''ni **yönetici olarak** açın:
```cmd
ipconfig /release
ipconfig /renew
ipconfig /flushdns
```

## Hala Çözülmedi Mi?

### IT''ye Talep Açarken Belirtin:
📋 Sadece sizde mi, yoksa herkeste mi?
📋 WiFi mi, kablo mu kullanıyorsunuz?
📋 Hangi adımları denediniz?
📋 Hata mesajı varsa ekran görüntüsü

🚨 **Acil:** Tüm mağaza internetsizse öncelik ACIL!',
  'İnternet bağlantısı koptuğunda yapmanız gereken ilk kontroller ve çözümler.',
  ARRAY['internet', 'wifi', 'ağ', 'bağlantı', 'modem'],
  TRUE,
  1
);

-- 9. Excel/CSV Format Hataları
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'Excel/CSV Dosyası Yüklerken Format Hataları',
  'excel-csv-format-hatalari',
  NULL,
  E'# Excel/CSV Format Hataları Çözümü

## Yaygın Hatalar ve Çözümleri

### "Dosya formatı desteklenmiyor"

**Sebep:** .xlsx yerine .xls veya başka format
**Çözüm:**
1. Excel''de **Farklı Kaydet**
2. Dosya türü: **Excel Çalışma Kitabı (*.xlsx)**

### "Tarih formatı hatalı"

**Yanlış:** 05.12.2024, 5/12/2024, 2024-12-05
**Doğru:** 05.12.2024 (Excel tarih formatında)

**Çözüm:**
1. Tarih hücresini seçin
2. Sağ tık > **Hücre Biçimi**
3. **Tarih** > **14.03.2012** formatını seçin

### "Fiyat formatı yanlış"

**Yanlış:** 199,90 TL, 199.90TL, 19990
**Doğru:** 199.90 (sadece rakam ve nokta)

**Çözüm:**
1. Fiyat sütununu seçin
2. Sağ tık > **Hücre Biçimi**
3. **Sayı** > Ondalık: 2

### "Sütun başlıkları eksik/yanlış"

Her sistemin beklediği başlıklar farklıdır!

**T-Soft için:**
```
Barkod | Ürün Adı | Fiyat | Stok | Kategori | KDV
```

**ERP için:**
```
StokKodu | Tanim | BirimFiyat | Miktar | Depo
```

⚠️ Başlıklar **tam olarak** bu şekilde yazılmalı (büyük/küçük harf önemli)

### "UTF-8 karakter hatası (Türkçe karakterler bozuk)"

**Sorun:** Ş, Ğ, İ gibi karakterler ? veya garip simgeler olarak görünüyor

**CSV için çözüm:**
1. Excel''de **Farklı Kaydet**
2. Dosya türü: **CSV UTF-8 (Virgülle Ayrılmış) (*.csv)**
3. Bu seçenek yoksa:
   - Normal CSV kaydedin
   - Notepad++ ile açın
   - **Kodlama** > **UTF-8** seçin
   - Kaydedin

## CSV Kaydetme - Doğru Yöntem

### Adım Adım:
1. **Dosya** > **Farklı Kaydet**
2. **Dosya türü:** CSV UTF-8 (Virgülle Ayrılmış) (*.csv)
3. **Kaydet** > **Evet** (uyarıları onayla)

⚠️ Excel kapatırken tekrar "Kaydetmek istiyor musunuz?" sorarsa **Hayır** deyin!

## Boş Hücre/Satır Sorunları

### Boş satırları temizleyin:
1. Veri sütununun son hücresine gidin
2. **Ctrl + Shift + End** tuşlarına basın
3. Boş satırlar seçildi > Sağ tık > **Satırı Sil**

### Boş sütunları temizleyin:
Benzer şekilde boş sütunları silin - sistem "boş kolon" hatas ı verebilir

## Yardım İçin

Sorun devam ediyorsa:
📎 **Hatalı dosyanızı talebe ekleyin**
📋 **Hangi sisteme yüklemek istediğinizi belirtin** (T-Soft, ERP, vb.)
📋 **Aldığınız hata mesajının ekran görüntüsünü ekleyin**

➡️ IT ekibi dosyanızı düzeltip size geri gönderecektir!',
  'Excel veya CSV dosyası yüklerken format hataları alıyorsanız, çözümler burada.',
  ARRAY['excel', 'csv', 'format', 'hata', 'dosya'],
  TRUE,
  1
);

-- 10. Güvenlik İpuçları
INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
VALUES (
  'Siber Güvenlik: Kendinizi Nasıl Korursunuz?',
  'siber-guvenlik-ipuclari',
  NULL,
  E'# Siber Güvenlik İpuçları

## Şüpheli E-postalar

### Phishing (Oltalama) E-postaları Nasıl Anlaşılır?

🚩 **Şüpheli İşaretler:**
- Gönderen adresi garip (örn: troy-destek@gmail.com ❌)
- "Acil!", "Hemen tıklayın!", "Hesabınız kapatılacak!" gibi panik veren ifadeler
- Türkçe dilbilgisi hataları
- Dosya ekleri (.exe, .zip, .scr uzantılı)
- Tanımadığınız linkler

### Yapmanız Gerekenler:

✅ **Göndereni kontrol edin**
- Troy e-postaları: **@troy.com.tr** ile biter
- Resmi olmayan adresler şüphelidir

✅ **Linke tıklamadan önce**
- Fare ile linkin üzerine gelin (tıklamayın!)
- Sol altta gerçek adres görünür
- Şüpheliyse tıklamayın

✅ **Eki açmayın**
- Beklemediğiniz ekler açmayın
- Özellikle .exe, .zip, .rar dosyaları tehlikelidir

✅ **Şüphelendiğinizde**
- E-postayı IT''ye iletin
- Silmeden önce screenshot alın

## Güçlü Şifre Oluşturma

### Kötü Şifre Örnekleri ❌
- 123456
- password
- Adınız + doğum yılı
- troy2024

### İyi Şifre Nasıl Olmalı? ✅
- **En az 12 karakter**
- Büyük harf (A-Z)
- Küçük harf (a-z)
- Rakam (0-9)
- Özel karakter (!@#$%^&*)

**Örnek İyi Şifre:** `Tr0y!Ma9aza#2024`

### Şifre İpuçları:

💡 **Şifre cümlesi kullanın:**
"Ben Troy AVM''de 5 yıldır çalışıyorum!"
→ `BtA5yç!` (baş harfler + sayı + özel karakter)

💡 **Her sistem için farklı şifre**
- E-posta şifresi ≠ Windows şifresi
- VPN şifresi ≠ ERP şifresi

💡 **Şifre yöneticisi kullanın**
- Chrome/Edge şifre kaydetme özelliği
- Veya LastPass, 1Password gibi uygulamalar

## Güvenli İnternet Kullanımı

### ✅ Yapılması Gerekenler:
- Şirket bilgisayarında sadece iş amaçlı siteler
- HTTPS ile başlayan sitelere güvenin (yeşil kilit)
- Dosya indirmeden önce kaynak kontrol edin
- USB bellek takmadan önce IT''ye danışın

### ❌ Yapılmaması Gerekenler:
- Kişisel e-posta hesaplarından dosya indirme
- Bilinmeyen kaynaklardan program yükleme
- Torrent, crack, bedava program siteleri
- Şirket verilerini kişisel buluta (Dropbox, GDrive) yükleme

## Veri Koruma

### Hassas Bilgiler:
🔐 **Şifrelenmeli:**
- Müşteri verileri
- Kişisel bilgiler
- Finansal raporlar
- İç dokümanlar

📧 **E-posta ile gönderirken:**
- Hassas Excel dosyalarına şifre koyun
- Şifreyi ayrı bir kanaldan (telefon/WhatsApp) gönderin

💾 **Yedekleme:**
- Önemli dosyalarınız şirket sunucusunda olmalı (Z:\ sürücüsü)
- Sadece kendi bilgisayarınızda dosya tehlikelidir

## Şüpheli Durum Fark Ettiyseniz

### 🚨 Hemen IT''yi Arayın Eğer:
- Bilgisayarınız aniden yavaşladı
- Dosyalarınız şifrelenmiş (açılmıyor)
- Tanımadığınız programlar açılıyor
- Şifrenizin çalındığını düşünüyorsanız
- Yanlışlıkla şüpheli bir linke tıkladıysanız

**Erken müdahale çok önemli!** 🏥

## Güvenlik Kuralları Özeti

1. 🔒 Güçlü şifre kullanın, paylaşmayın
2. 📧 Şüpheli e-postalara dikkat edin
3. 🔗 Bilinmeyen linklere tıklamayın
4. 💾 Verilerinizi şirket sunucusunda saklayın
5. 🔄 Windows güncellemelerini ertilemeyin
6. 📞 Şüphelendiğinizde IT''ye bildirin

🛡️ **Unutmayın:** Siber güvenlik hepimizin sorumluluğu!',
  'Siber tehditlerden nasıl korunursunuz? Şifre güvenliği, phishing ve güvenli internet kullanımı.',
  ARRAY['güvenlik', 'şifre', 'phishing', 'siber', 'koruma'],
  TRUE,
  1
);

-- Makale istatistiklerini sıfırla (opsiyonel, gerçek kullanımda bunlar otomatik artacak)
-- Bu sadece örnek veriler için
UPDATE kb_articles SET view_count = floor(random() * 100 + 10)::INTEGER WHERE is_published = TRUE;
UPDATE kb_articles SET helpful_count = floor(random() * 20 + 1)::INTEGER WHERE is_published = TRUE;
UPDATE kb_articles SET not_helpful_count = floor(random() * 3)::INTEGER WHERE is_published = TRUE;
