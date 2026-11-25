const { Pool } = require('pg');

function createPool() {
  const cs = process.env.DATABASE_URL;
  if (!cs) throw new Error('DATABASE_URL tanımlı değil (.env.example dosyasına bak).');
  const local = /localhost|127\.0\.0\.1/.test(cs);
  return new Pool({ connectionString: cs, ssl: local ? false : { rejectUnauthorized: false } });
}

async function init(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS agents (
    id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS tickets (
    id SERIAL PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    category VARCHAR(30) NOT NULL,
    priority VARCHAR(10) NOT NULL DEFAULT 'Normal',
    status VARCHAR(15) NOT NULL DEFAULT 'Açık',
    description TEXT NOT NULL,
    requester VARCHAR(80) NOT NULL,
    assignee_id INTEGER REFERENCES agents(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS comments (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author VARCHAR(80) NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`);

  const agents = await pool.query('SELECT COUNT(*) AS n FROM agents');
  if (Number(agents.rows[0].n) === 0) {
    for (const n of ['Ayşe Demir', 'Mehmet Kaya', 'Zeynep Aydın']) {
      await pool.query('INSERT INTO agents (name) VALUES ($1)', [n]);
    }
  }
  const tickets = await pool.query('SELECT COUNT(*) AS n FROM tickets');
  if (Number(tickets.rows[0].n) === 0) {
    const seed = [
      ['Depo bilgisayarı açılmıyor', 'Donanım', 'Yüksek', 'Açık', 'Depo girişindeki bilgisayar güç düğmesine basılınca hiçbir tepki vermiyor. Sevkiyat kayıtları girilemiyor.', 'Ahmet Yıldız', 1],
      ['VPN bağlantısı sürekli kopuyor', 'Ağ', 'Normal', 'İşlemde', 'Evden çalışırken VPN yaklaşık 10 dakikada bir bağlantıyı kaybediyor.', 'Selin Arslan', 2],
      ['Yeni personel için e-posta hesabı', 'Hesap/Yetki', 'Normal', 'Açık', 'Pazartesi başlayacak muhasebe personeli için e-posta ve ERP erişimi açılması gerekiyor.', 'İK Birimi', null],
      ['Yazıcı toner uyarısı', 'Donanım', 'Düşük', 'Çözüldü', '2. kat ortak yazıcı toner değişimi istiyor.', 'Burak Şen', 3],
      ['ERP raporlama ekranı hata veriyor', 'Yazılım', 'Acil', 'İşlemde', 'Aylık satış raporu alınırken "zaman aşımı" hatası çıkıyor. Ay sonu kapanışı etkileniyor.', 'Elif Kara', 1]
    ];
    for (const s of seed) {
      await pool.query(
        `INSERT INTO tickets (title, category, priority, status, description, requester, assignee_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`, s);
    }
  }
}

module.exports = { createPool, init };
