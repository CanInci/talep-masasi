# Talep Masası — Ticket Yönetim Sistemi

BİLP2135 Web ve İnternet Programcılığı II dönem projesi. Şirket içi IT / Operasyon ve destek ekipleri için destek talebi (ticket) takip sistemi.

**Teknoloji:** Node.js, Express, EJS, PostgreSQL (`pg`)

## Özellikler
- Talep oluşturma (konu, kategori, öncelik, talep sahibi, açıklama) ve sunucu tarafı doğrulama
- Listeleme; durum, öncelik, kategori, sorumlu filtresi; arama; önceliğe göre sıralama
- Durum güncelleme (Açık → İşlemde → Çözüldü), sorumlu atama, talep düzenleme
- Notlar ve otomatik değişiklik geçmişi (durum/öncelik/sorumlu değişimleri)
- Hatalı/test kayıtlarını onayla silme
- Üstte özet sayaçlar, JSON uç noktası: `GET /api/tickets`
- Mobil uyumlu (dar ekranda tablo kartlara dönüşür)

## Yerelde çalıştırma
```bash
npm install
cp .env.example .env        # DATABASE_URL değerini kendi PostgreSQL bilginle doldur
npm run dev
```
Tablolar ve örnek veriler ilk açılışta otomatik oluşur. Test: `npm test` (veritabanı gerektirmez).

## Canlıya alma (ücretsiz)
1. **Veritabanı:** [neon.tech](https://neon.tech) → yeni proje → *Connection string* kopyala.
2. **GitHub:** projeyi yeni bir repoya gönder (`.env` zaten `.gitignore` içinde, parola repoda görünmez).
3. **Render:** [render.com](https://render.com) → New → Web Service → GitHub reposunu seç.
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment → `DATABASE_URL` = Neon bağlantı adresi
4. Yayın adresi (`https://....onrender.com`) teslim edilecek canlı URL'dir. `/health` açılıyorsa uygulama ayakta demektir.

> Render ücretsiz planda uygulama boştayken uyur; ilk istek ~30–60 sn sürebilir. Sunumdan önce siteyi bir kez açın.

## Logo
Troy logosunu `public/` klasörüne `logo.png` (veya `logo.svg`, `logo.webp`, `logo.jpg`) adıyla koy. Sol üstte ve sekme ikonunda otomatik görünür. Dosya yoksa "TROY" yazısı gösterilir.
