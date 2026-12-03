-- İsteğe bağlı örnek veri. Uygulama ilk açılışta bunları (ve giriş hesaplarını) kendisi ekler.
-- Not: Kullanıcı hesapları parola özeti gerektirdiği için uygulama tarafından oluşturulur (.env.example'a bakın).

INSERT INTO agents (name) VALUES ('Ayşe Demir'), ('Mehmet Kaya'), ('Zeynep Aydın');

INSERT INTO tickets (title, category, priority, status, description, requester, assignee_id) VALUES
 ('Depo bilgisayarı açılmıyor', 'Donanım', 'Yüksek', 'Açık', 'Depo girişindeki bilgisayar güç düğmesine basılınca hiçbir tepki vermiyor.', 'Depo Birimi', 1),
 ('VPN bağlantısı sürekli kopuyor', 'Ağ', 'Normal', 'İşlemde', 'Evden çalışırken VPN yaklaşık 10 dakikada bir bağlantıyı kaybediyor.', 'Muhasebe Birimi', 2),
 ('Yeni personel için e-posta hesabı', 'Hesap/Yetki', 'Normal', 'Açık', 'Pazartesi başlayacak personel için e-posta ve ERP erişimi açılması gerekiyor.', 'İK Birimi', NULL),
 ('Yazıcı toner uyarısı', 'Donanım', 'Düşük', 'Çözüldü', '2. kat ortak yazıcı toner değişimi istiyor.', 'Depo Birimi', 3),
 ('ERP raporlama ekranı hata veriyor', 'Yazılım', 'Acil', 'İşlemde', 'Aylık satış raporu alınırken zaman aşımı hatası çıkıyor.', 'Muhasebe Birimi', 1);
