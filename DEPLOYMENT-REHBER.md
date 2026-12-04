# 🚀 Render + Neon Deployment Rehberi

## 📋 Gereksinimler
- ✅ GitHub hesabı (kod zaten push edildi)
- 🆕 Neon hesabı (database için)
- 🆕 Render hesabı (hosting için)

---

## 1️⃣ NEON (Database) Kurulumu

### Adım 1: Neon'a Kayıt Ol
1. https://neon.tech adresine git
2. **Sign Up** → GitHub ile giriş yap (en kolay)
3. Email doğrula

### Adım 2: Yeni Proje Oluştur
1. **Create a project** butonuna tıkla
2. Proje adı: `troy-ticket-sistemi`
3. Region: `AWS / US East (Ohio)` (en yakın)
4. PostgreSQL version: **15** (varsayılan)
5. **Create Project** butonuna tıkla

### Adım 3: Connection String'i Al
1. Proje oluşturulduktan sonra **Dashboard**'a git
2. **Connection Details** bölümünde:
   - **Connection string** seçeneğini bul
   - `postgresql://...` ile başlayan URL'yi **KOPYALA** 📋
   
**Örnek:**
```
postgresql://troy_owner:AbCd1234@ep-cool-forest-123456.us-east-2.aws.neon.tech/troy?sslmode=require
```

⚠️ **ÖNEMLİ:** Bu string'i bir yere not et, Render'da kullanacağız!

---

## 2️⃣ RENDER (Hosting) Kurulumu

### Adım 1: Render'a Kayıt Ol
1. https://render.com adresine git
2. **Get Started** → GitHub ile giriş yap
3. GitHub'daki repolarına erişim izni ver

### Adım 2: Web Service Oluştur
1. **Dashboard** → **New +** → **Web Service**
2. **Connect a repository** bölümünde:
   - `CanInci/ticket-sistemi` reposunu bul ve seç
   - **Connect** butonuna tıkla

### Adım 3: Ayarları Yap

```yaml
Name: troy-ticket-sistemi
Region: Oregon (US West) veya Frankfurt (Europe)
Branch: main
Root Directory: (boş bırak)
Runtime: Node
Build Command: npm install
Start Command: npm start
```

**Instance Type:** Free (başlangıç için yeterli)

### Adım 4: Environment Variables Ekle

**Environment** bölümünde şu değişkenleri ekle:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Neon'dan kopyaladığın connection string |
| `SESSION_SECRET` | `troy-ticket-sistemi-production-secret-$(openssl rand -hex 32)` |
| `PORT` | `3000` |
| `NODE_ENV` | `production` |
| `SHOW_DEMO_ACCOUNTS` | `true` |
| `IT_PASSWORD` | `123456` (değiştir!) |
| `USER_PASSWORD` | `123456` (değiştir!) |

**🔒 ÖNEMLİ:** Production'da şifreleri değiştir!

### Adım 5: Deploy Et!
1. **Create Web Service** butonuna tıkla
2. Render otomatik deploy başlatacak ⏳
3. Build loglarını izle (3-5 dakika sürer)

---

## 3️⃣ Database'i Başlat

Deploy tamamlandıktan sonra:

### Yöntem 1: Render Shell (Önerilen)
1. Render dashboard'da service'ine git
2. **Shell** sekmesine tıkla
3. Terminal açılacak, şu komutları çalıştır:

```bash
npm run init-extended
```

### Yöntem 2: Lokal Bağlantı
```bash
# Neon connection string'i kullanarak lokal çalıştır
DATABASE_URL="postgresql://..." node scripts/init-extended.js
```

---

## 4️⃣ Test Et!

### Render URL'ini Bul
1. Render dashboard'da service'ine git
2. Üstte **URL** göreceksin:
   ```
   https://troy-ticket-sistemi.onrender.com
   ```

### Giriş Yap
```
Kullanıcı: it
Şifre: 123456 (veya değiştirdiysen yeni şifre)
```

### Kontroller
- ✅ Ana sayfa açılıyor mu?
- ✅ Giriş çalışıyor mu?
- ✅ Yeni talep oluşturabiliyor musun?
- ✅ Raporlar sayfası çalışıyor mu?

---

## 🐛 Sorun Giderme

### "Application failed to respond" hatası
- **Sebep:** Database bağlantısı yok
- **Çözüm:** `DATABASE_URL` doğru mu kontrol et

### "502 Bad Gateway" hatası
- **Sebep:** Build başarısız
- **Çözüm:** Render logs'a bak, `npm install` hatası var mı?

### Database tabloları yok
- **Sebep:** `init-extended` çalıştırılmamış
- **Çözüm:** Render Shell'den komutu çalıştır

### Çok yavaş
- **Sebep:** Free tier spin-down (15 dakika idle sonra uyur)
- **Çözüm:** İlk açılışta 30 saniye bekle, sonra normal

---

## 💡 İpuçları

### Free Tier Limitleri
- **Render Free:** 750 saat/ay, 15 dakika idle sonra uyur
- **Neon Free:** 10 GB storage, 100 saat compute/ay

### Production'a Geçiş
1. Render'da **Upgrade to Starter** ($7/ay)
   - 24/7 çalışır
   - Daha hızlı
   
2. Neon'da **Pro** ($19/ay)
   - Unlimited compute
   - Otomatik backups

### Domain Bağlama
1. Render dashboard → **Settings** → **Custom Domains**
2. `talepmasasi.troyestore.com` ekle
3. DNS ayarlarını Render'ın verdiği şekilde yap

---

## ✅ Sonraki Adımlar

1. ✅ Neon database oluştur
2. ✅ Render'a deploy et
3. ✅ Environment variables'ları ayarla
4. ✅ Database'i init et
5. ✅ Test et
6. 🎉 Canlıya al!

---

**Sorular?** 
- Render docs: https://render.com/docs
- Neon docs: https://neon.tech/docs

**İyi şanslar! 🚀**
