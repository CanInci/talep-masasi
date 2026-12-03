# Talep Masası — Ticket Yönetim Sistemi

BİLP2135 Web ve İnternet Programcılığı II dönem projesi. Şirket içi IT / Operasyon ve destek ekipleri için destek talebi (ticket) takip sistemi.

**Teknoloji:** Node.js, Express, EJS, PostgreSQL (`pg`)

## Bağlantılar
- **Canlı web sitesi:** CANLI_SITE_LINKI_BURAYA
- **GitHub repository:** GITHUB_REPO_LINKI_BURAYA
- **Müşteri brief'i ve onay kanıtı:** [`docs/musteri-briefi.md`](docs/musteri-briefi.md)
- **Veritabanı şeması:** [`database/schema.sql`](database/schema.sql) (örnek veri: [`database/sample-data.sql`](database/sample-data.sql))

Öğrenci: Can İnci — BİLP2135 Web ve İnternet Programcılığı II

## Hesaplar ve yetkiler
Giriş zorunludur. İlk açılışta şu hesaplar oluşur (parolalar ortam değişkenlerinden gelir, repoda yoktur):

| Kullanıcı adı | Rol | Parola değişkeni | Yetkiler |
|---|---|---|---|
| `it` | IT | `IT_PASSWORD` | Tüm talepleri görür; talebi düzenler, durum değiştirir, sorumlu atar, siler; not ekler |
| `depo`, `muhasebe`, `ik` | Kullanıcı | `USER_PASSWORD` | Talep açar; yalnızca kendi taleplerini görür ve not ekler |

`SHOW_DEMO_ACCOUNTS=true` verilirse giriş ekranında örnek hesaplar görünür ve tek tıkla giriş yapılır (yalnızca sunum içindir; parolalar ortam değişkenlerinden okunur, repoda yoktur). IT hesabı "IT Yönetim Paneli" görünümünü (atanmamış talep sayacı, yönetim butonları), çalışan hesapları ise sade karşılama ekranını görür.

`SESSION_SECRET`: oturum çerezlerini imzalayan uzun rastgele metin. Parolalar veritabanında scrypt ile özetlenmiş saklanır. Hesaplar yalnızca `users` tablosu boşken oluşturulur; parola değişkenlerini sonradan değiştirmek mevcut hesapları etkilemez.

## Özellikler
- Talep oluşturma (konu, kategori, öncelik, talep sahibi, açıklama) ve sunucu tarafı doğrulama
- Listeleme; durum, öncelik, kategori, sorumlu filtresi; arama; önceliğe göre sıralama
- Durum güncelleme (Açık → İşlemde → Çözüldü), sorumlu atama, talep düzenleme, onaylı silme
- **Talep içi canlı sohbet:** çalışan ve IT aynı talep sayfasında yazışır; sayfa yenilemeden 3 saniyede bir güncellenir. Durum/öncelik/sorumlu değişimleri sohbette sistem notu olarak görünür
- **Bildirimler:** üstte zil; yeni talep, yeni mesaj, durum değişimi ve sorumlu atamasında ilgili kişiye bildirim gider
- **IT paneli (`/dashboard`):** durum dağılımı, son 7 gün grafiği, kategori/öncelik/sorumlu dağılımı, ortalama çözüm süresi
- **Çalışma saatleri:** üst çubukta hafta içi 09.00 – 18.00 ve anlık açık/kapalı durumu; mesai dışında çalışana bilgi notu çıkar
- Üstte özet sayaçlar, JSON uç noktası (`GET /api/tickets`, yalnızca IT)
- Mobil uyumlu (dar ekranda tablo kartlara dönüşür)

## Yerelde çalıştırma
Gereksinimler: Node.js 20+ (LTS) ve bir PostgreSQL veritabanı (yerel veya [Neon](https://neon.tech)).
```bash
npm install
cp .env.example .env        # DATABASE_URL, SESSION_SECRET ve parolaları doldur
npm run dev
```
Tablolar ve örnek veriler ilk açılışta otomatik oluşur. Test: `npm test` (veritabanı gerektirmez).

## Canlıya alma (ücretsiz)
1. **Veritabanı:** [neon.tech](https://neon.tech) → yeni proje → *Connection string* kopyala.
2. **GitHub:** projeyi yeni bir repoya gönder (`.env` zaten `.gitignore` içinde, parola repoda görünmez).
3. **Render:** [render.com](https://render.com) → New → Web Service → GitHub reposunu seç.
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment → `DATABASE_URL` = Neon bağlantı adresi; ayrıca `SESSION_SECRET`, `IT_PASSWORD`, `USER_PASSWORD` değişkenlerini ekle
4. Yayın adresi (`https://....onrender.com`) teslim edilecek canlı URL'dir. `/health` açılıyorsa uygulama ayakta demektir.

> Render ücretsiz planda uygulama boştayken uyur; ilk istek ~30–60 sn sürebilir. Sunumdan önce siteyi bir kez açın.

## Logo
Troy logosunu `public/` klasörüne `logo.png` (veya `logo.svg`, `logo.webp`, `logo.jpg`) adıyla koy. Sol üstte ve sekme ikonunda otomatik görünür. Dosya yoksa "TROY" yazısı gösterilir.
