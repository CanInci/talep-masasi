-- Örnek Hazır Yanıt Şablonları (Canned Responses)
-- Troy Ticket Sistemi için sık kullanılan IT çözümleri

-- NOT: Bu script'i çalıştırmadan önce en az bir IT kullanıcısı (created_by için) olmalı

-- 1. Şifre Sıfırlama
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'Şifre Sıfırlama Talimatı',
  'Hesap/Yetki',
  E'Merhaba,\n\nŞifrenizi sıfırlamak için:\n1. https://portal.troy.com.tr/reset adresine gidin\n2. E-posta adresinizi girin\n3. E-postanıza gelen linke tıklayın\n4. Yeni şifrenizi belirleyin\n\nŞifreniz en az 8 karakter, 1 büyük harf, 1 rakam ve 1 özel karakter içermelidir.\n\nSorun devam ederse lütfen bize bildirin.\n\nİyi çalışmalar,',
  '/sifre',
  1
);

-- 2. VPN Bağlantı Sorunu
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'VPN Bağlantı Hatası Çözümü',
  'Ağ/İnternet',
  E'Merhaba,\n\nVPN bağlantı sorunu için lütfen şunları deneyin:\n\n1. VPN uygulamasını kapatıp tekrar açın\n2. Bilgisayarınızı yeniden başlatın\n3. VPN ayarlarından "Troy Corporate" profilini seçtiğinizden emin olun\n4. Kullanıcı adınız: domain\\kullanici_adiniz şeklinde olmalı\n\nSorun devam ederse:\n- Antivirüs programınızı geçici olarak devre dışı bırakın\n- Windows Güvenlik Duvarı\'nda VPN için izin verildiğinden emin olun\n\nYardımcı olamadıysak size uzaktan bağlanarak çözüm sağlayabiliriz.\n\nİyi çalışmalar,',
  '/vpn',
  1
);

-- 3. E-posta Gelen Kutusu Dolu
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'E-posta Kutusu Kotası Doldu',
  'E-posta',
  E'Merhaba,\n\nE-posta kutunuz limitine ulaşmış. Lütfen aşağıdaki adımları izleyin:\n\n1. Eski ve gereksiz e-postaları silin\n2. "Silinmiş Öğeler" klasörünü boşaltın\n3. Büyük ekleri olan e-postaları temizleyin\n\n💡 İpucu: E-postalarınızı arşivlemek için:\n- Outlook\'ta sağ tık > "Taşı" > "Arşiv" klasörüne taşıyın\n- Yerel bir .pst dosyası oluşturup eski e-postalarınızı aktarın\n\nEk kota artırımı için yöneticinizden onay almanız gerekiyor.\n\nİyi çalışmalar,',
  '/kota',
  1
);

-- 4. Yazıcı Çalışmıyor
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'Yazıcı Bağlantı Sorunu',
  'Donanım',
  E'Merhaba,\n\nYazıcı sorunu için:\n\n✅ Kontrol Listesi:\n1. Yazıcının elektriği takılı ve açık mı?\n2. Kağıt sıkışması var mı?\n3. Bilgisayarınızda "Aygıtlar ve Yazıcılar"da yazıcı görünüyor mu?\n4. Yazıcının IP adresi değişmiş olabilir\n\n🔧 Hızlı Çözüm:\n1. Yazıcıyı yeniden başlatın (elektriğini çekin, 10 sn bekleyin, takın)\n2. Bilgisayarınızda yazıcıyı silin ve tekrar ekleyin\n3. Windows\'ta: Ayarlar > Aygıtlar > Yazıcılar\n\nSorun çözülmediyse mağazanıza teknik destek göndereceğiz.\n\nİyi çalışmalar,',
  '/yazici',
  1
);

-- 5. POS Terminal Dondu
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'POS Terminal Yeniden Başlatma',
  'POS/Kasa',
  E'Merhaba,\n\n⚠️ POS terminaliniz donduğunda:\n\n1. Önce "Yeşil + Sarı" tuşlara aynı anda 3 saniye basın\n2. Çalışmazsa: Terminalin fişini çekin, 15 saniye bekleyin, tekrar takın\n3. Terminal açılınca "Bağlantı Testi" yapın\n\n📌 ÖNEMLİ: Terminal yeniden başlatmadan önce:\n- Bekleyen işlem varsa iptal edin\n- Gün sonu raporu alınmışsa sorun yok\n- Alınmamışsa teknik desteği arayın (dahili: 7777)\n\nTerminal sürekli donuyorsa cihaz değişimi için talep açın.\n\nİyi çalışmalar,',
  '/pos',
  1
);

-- 6. Fatura Turka Problemi
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'FaturaTurka Gönderim Hatası',
  'Yazılım/Entegrasyon',
  E'Merhaba,\n\nFaturaTurka gönderim hatası için:\n\n1️⃣ Java sürümünüzü kontrol edin:\n   - Java versiyon 8 veya üstü olmalı\n   - Kontrol: Başlat > cmd > "java -version"\n\n2️⃣ FaturaTurka uygulamasını yeniden başlatın:\n   - Görev Yöneticisi\'nden "FaturaTurka.exe" işlemini sonlandırın\n   - Uygulamayı yeniden açın\n\n3️⃣ Sertifika sorunuysa:\n   - FaturaTurka > Ayarlar > E-İmza\n   - Sertifika geçerlilik tarihini kontrol edin\n   - Süresi dolmuşsa yeni sertifika talep edin\n\nSorun devam ederse sistem loglarını bizimle paylaşın.\n\nİyi çalışmalar,',
  '/ft',
  1
);

-- 7. Bilgisayar Yavaş
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'Bilgisayar Performans Sorunu',
  'Donanım',
  E'Merhaba,\n\nBilgisayarınızın yavaşlaması için:\n\n🚀 Hızlı Çözümler:\n1. Gereksiz programları kapatın (Görev Yöneticisi > Ctrl+Shift+Esc)\n2. Bilgisayarı yeniden başlatın\n3. Disk alanı doluysa gereksiz dosyaları silin\n\n🔍 Kontrol Edilecekler:\n- Disk kullanımı %100\'e yaklaşmış olabilir\n- RAM kullanımı yüksek olabilir\n- Arka planda Windows güncellemesi çalışıyor olabilir\n\n⚙️ Kalıcı çözüm için:\n- Disk temizliği yapılacak\n- Gereksiz başlangıç programları kaldırılacak\n- Gerekirse donanım yükseltmesi yapılacak\n\nTalebinizi öncelikli olarak değerlendireceğiz.\n\nİyi çalışmalar,',
  '/yavas',
  1
);

-- 8. Bilgi İsteği
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'Ek Bilgi Talebi',
  'Genel',
  E'Merhaba,\n\nSorununuzu daha hızlı çözebilmemiz için lütfen aşağıdaki bilgileri paylaşır mısınız?\n\n📋 İhtiyacımız Olan Bilgiler:\n- Hata mesajının ekran görüntüsü\n- Sorunun ne zaman başladığı\n- Bilgisayar/cihaz modeli\n- İşletim sistemi versiyonu\n- Sorunu yeniden oluşturma adımları\n\nBu bilgilerle size daha hızlı destek sağlayabiliriz.\n\nTeşekkürler,',
  '/bilgi',
  1
);

-- 9. Uzaktan Bağlantı
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'Uzaktan Destek Talebi',
  'Genel',
  E'Merhaba,\n\nSorununuzu çözmek için uzaktan bağlantı kurmak istiyoruz.\n\n💻 Lütfen şu adımları izleyin:\n\n1. https://remote.troy.com.tr adresine gidin\n2. "Destek Al" butonuna tıklayın\n3. Karşınıza çıkan 6 haneli kodu bana iletin\n4. "İzin Ver" butonuna tıklayın\n\n⏰ Bağlantı kodu 15 dakika geçerlidir.\n🔒 Güvenli bağlantı: Sadece ekranınızı görebiliriz, dosyalarınıza erişemeyiz.\n\nKodu aldıktan sonra sorununuzu çözeceğim.\n\nTeşekkürler,',
  '/uzak',
  1
);

-- 10. Talep Kapatma
INSERT INTO canned_responses (title, category, body, shortcut, created_by)
VALUES (
  'Talep Çözüldü - Kapatma',
  'Genel',
  E'Merhaba,\n\n✅ Sorununuz başarıyla çözüldü.\n\nTalebi kapatıyorum. Tekrar sorun yaşarsanız aynı talepten yazabilir veya yeni talep açabilirsiniz.\n\nMemnuniyetiniz bizim için önemli. Lütfen hizmetimizi değerlendirin:\n⭐⭐⭐⭐⭐\n\nDestek için teşekkürler!\n\nİyi çalışmalar,',
  '/kapat',
  1
);

-- Kullanım istatistiklerini simüle et
UPDATE canned_responses SET usage_count = floor(random() * 50 + 5)::INTEGER;
UPDATE canned_responses SET created_at = NOW() - (random() * 30 || ' days')::INTERVAL;
