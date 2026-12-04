// Uygulama açılışında veritabanını hazırlar:
// temel şema + genişletilmiş şema + tek seferlik geçişler + örnek veriler.
// Tüm adımlar tekrar çalıştırılabilir (idempotent); her açılışta güvenle çalışır.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { init } = require('../db');
const { initExtended, seedExtendedData } = require('../db-extended');
const { hashPassword, verifyPassword } = require('../auth');
const sla = require('./sla');
const { PEOPLE } = require('./people');

const q = (pool, sql, params) => pool.query(sql, params);
const tryq = async (pool, sql, params) => { try { await pool.query(sql, params); } catch (e) { /* zaten uygulanmış */ } };

// Bir kez çalışması gereken geçişler için işaret tablosu
async function once(pool, name, fn) {
  const done = await q(pool, 'SELECT 1 FROM app_migrations WHERE name = $1', [name]);
  if (done.rows.length) return;
  await fn();
  await q(pool, 'INSERT INTO app_migrations (name) VALUES ($1) ON CONFLICT DO NOTHING', [name]);
}

async function schemaUpgrades(pool) {
  await q(pool, `CREATE TABLE IF NOT EXISTS app_migrations (
    name VARCHAR(100) PRIMARY KEY, applied_at TIMESTAMP NOT NULL DEFAULT NOW())`);
  // Dosyalar Render'ın geçici diski yerine veritabanında tutulur
  await tryq(pool, 'ALTER TABLE attachments ADD COLUMN IF NOT EXISTS data BYTEA');
  await tryq(pool, 'ALTER TABLE attachments ALTER COLUMN storage_path DROP NOT NULL');
  // Talebi çözen ekip (IT Destek, Mağaza Operasyon, İş Geliştirme, E-Ticaret)
  await tryq(pool, `ALTER TABLE tickets ADD COLUMN IF NOT EXISTS team VARCHAR(50) NOT NULL DEFAULT 'IT Destek'`);
  await tryq(pool, 'ALTER TABLE tickets ADD COLUMN IF NOT EXISTS first_response_due TIMESTAMP');
  await tryq(pool, `ALTER TABLE tickets ALTER COLUMN priority SET DEFAULT 'Orta'`);
  // Uzman ↔ kullanıcı hesabı eşleşmesi ("Üzerime al" için)
  await tryq(pool, 'ALTER TABLE users ADD COLUMN IF NOT EXISTS title VARCHAR(80)');
  await tryq(pool, 'ALTER TABLE agents ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
  await q(pool, `CREATE TABLE IF NOT EXISTS saved_searches (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL,
    params TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW())`);
  await tryq(pool, 'ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(30)');
  await tryq(pool, 'ALTER TABLE tickets ADD COLUMN IF NOT EXISTS parent_ticket_id INTEGER REFERENCES tickets(id) ON DELETE SET NULL');
  await tryq(pool, `ALTER TABLE tickets ADD COLUMN IF NOT EXISTS source VARCHAR(20) NOT NULL DEFAULT 'web'`);
  await tryq(pool, 'ALTER TABLE attachments ALTER COLUMN uploaded_by DROP NOT NULL');
  await q(pool, `CREATE TABLE IF NOT EXISTS announcements (
    id SERIAL PRIMARY KEY,
    message VARCHAR(300) NOT NULL,
    level VARCHAR(10) NOT NULL DEFAULT 'info',
    starts_at TIMESTAMP NOT NULL DEFAULT NOW(),
    ends_at TIMESTAMP,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW())`);
  await q(pool, `CREATE TABLE IF NOT EXISTS asset_history (
    id SERIAL PRIMARY KEY,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    from_user INTEGER REFERENCES users(id) ON DELETE SET NULL,
    to_user INTEGER REFERENCES users(id) ON DELETE SET NULL,
    changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    note VARCHAR(300),
    created_at TIMESTAMP NOT NULL DEFAULT NOW())`);
  await q(pool, `CREATE TABLE IF NOT EXISTS app_state (key VARCHAR(60) PRIMARY KEY, value TEXT)`);
  await tryq(pool, 'CREATE INDEX IF NOT EXISTS idx_tickets_parent ON tickets(parent_ticket_id)');
  await tryq(pool, 'CREATE INDEX IF NOT EXISTS idx_sla_breaches_ticket ON sla_breaches(ticket_id, breach_type)');
  await tryq(pool, 'CREATE INDEX IF NOT EXISTS idx_attachments_comment ON attachments(comment_id)');
}

// Kişisel hesaplar: eski birim hesapları (it, depo, muhasebe, ik, magaza, yonetici, admin)
// aynı kayıt korunarak kişiye dönüştürülür; talepler, mesajlar ve zimmetler kişide kalır.
async function seedUsers(pool) {
  const gen = () => crypto.randomBytes(6).toString('base64url');
  const pwFor = p => (p.pw === 'it' ? process.env.IT_PASSWORD : process.env.USER_PASSWORD);
  const syncPw = process.env.SHOW_DEMO_ACCOUNTS === 'true' || process.env.RESET_DEMO_PASSWORDS === 'true';
  for (const p of PEOPLE) {
    let u = (await q(pool, 'SELECT * FROM users WHERE username = $1', [p.username])).rows[0];
    if (!u && p.legacy) {
      const old = (await q(pool, 'SELECT * FROM users WHERE username = $1', [p.legacy])).rows[0];
      if (old) {
        await q(pool, `UPDATE users SET username = $1, full_name = $2, role = $3, title = $4, department = $5, location = $6 WHERE id = $7`,
          [p.username, p.full_name, p.role, p.title, p.department, p.location, old.id]);
        // Eski birim adıyla açılmış talepler ve mesajlar kişinin adına geçer
        await q(pool, 'UPDATE tickets SET requester = $1, department = COALESCE(department, $2), location = COALESCE(location, $5) WHERE created_by = $3 AND requester = $4',
          [p.full_name, p.department, old.id, old.full_name, p.location]);
        await q(pool, 'UPDATE comments SET author = $1 WHERE user_id = $2', [p.full_name, old.id]);
        console.log(`  ${old.username} (${old.full_name}) → ${p.username} (${p.full_name})`);
        u = (await q(pool, 'SELECT * FROM users WHERE id = $1', [old.id])).rows[0];
      }
    }
    if (!u) {
      const pass = pwFor(p) || gen();
      u = (await q(pool, `INSERT INTO users (username, full_name, role, title, department, location, password_hash)
        VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [p.username, p.full_name, p.role, p.title, p.department, p.location, hashPassword(pass)])).rows[0];
      if (!pwFor(p)) console.log(`  ${p.username} -> ${pass} (geçici parola)`);
    } else if (syncPw && pwFor(p) && !verifyPassword(pwFor(p), u.password_hash)) {
      // Demo modunda parola ortam değişkeniyle eşitlenir (giriş ekranındaki butonlar hep çalışsın)
      await q(pool, 'UPDATE users SET password_hash = $1, is_active = TRUE WHERE id = $2', [hashPassword(pwFor(p)), u.id]);
      console.log(`  ${p.username}: parola ortam değişkeniyle eşitlendi`);
    }
    if (!u.title) await q(pool, 'UPDATE users SET title = $1 WHERE id = $2', [p.title, u.id]);
    if (!u.email) await tryq(pool, 'UPDATE users SET email = $1 WHERE id = $2 AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = $1)', [p.username + '@troy.com.tr', u.id]);
    // Destek uzmanları atama listesinde kendi adlarıyla görünür ve bildirim alır
    if (p.agent) await linkAgent(pool, u.id, p.agent);
  }
  if (!process.env.IT_PASSWORD || !process.env.USER_PASSWORD) {
    console.warn('⚠️  IT_PASSWORD / USER_PASSWORD tanımlı değil: yeni hesaplara geçici parola verildi (yukarıdaki satırlara bakın).');
  }
}

// Kullanıcıyı kendi adını taşıyan uzman kaydına bağlar. Eski sürümde "Üzerime al" ile
// birim adıyla (örn. "IT Destek") oluşmuş kayıt varsa talepleri kişiye taşınır ve pasifleşir.
async function linkAgent(pool, userId, name) {
  const mine = (await q(pool, 'SELECT id, name FROM agents WHERE user_id = $1', [userId])).rows;
  let target = mine.find(a => a.name === name);
  if (!target) {
    const byName = (await q(pool, 'SELECT id, name FROM agents WHERE name = $1', [name])).rows[0];
    target = byName || (await q(pool, 'INSERT INTO agents (name) VALUES ($1) RETURNING id, name', [name])).rows[0];
    await q(pool, 'UPDATE agents SET user_id = $1, is_active = TRUE WHERE id = $2', [userId, target.id]);
  }
  for (const old of mine.filter(a => a.id !== target.id)) {
    await q(pool, 'UPDATE tickets SET assignee_id = $1 WHERE assignee_id = $2', [target.id, old.id]);
    await q(pool, 'UPDATE agents SET user_id = NULL, is_active = FALSE WHERE id = $1', [old.id]);
  }
}

async function seedKB(pool) {
  const file = path.join(__dirname, '..', 'database', 'sample-kb-articles.sql');
  if (!fs.existsSync(file)) return;
  const author = await q(pool, `SELECT id FROM users WHERE role IN ('admin','it') ORDER BY id LIMIT 1`);
  if (!author.rows[0]) return;
  const before = Number((await q(pool, 'SELECT COUNT(*) AS n FROM kb_articles')).rows[0].n);
  const body = fs.readFileSync(file, 'utf8').split('-- Makale istatistiklerini')[0];
  // Eski sürümdeki boşluklu slug'ı düzelt (aynı makale iki kez eklenmesin)
  await tryq(pool, `UPDATE kb_articles SET slug = 'yazici-yazdirmiyor-cozum' WHERE slug = 'yazici-yazdir miyor-cozum'`);
  const blocks = body.split(/\n(?=-- \d+\.)/).filter(b => b.includes('INSERT INTO kb_articles'));
  for (const b of blocks) {
    const sql = b.replace(/,\s*\n\s*1(\s*--[^\n]*)?\s*\n\);\s*$/, `,\n  ${author.rows[0].id}\n) ON CONFLICT (slug) DO NOTHING;`);
    try { await q(pool, sql); } catch (e) { console.warn('KB örnek makalesi atlandı:', e.message); }
  }
  const map = {
    'outlook-eposta-imzasi-ekleme': 'Yazılım', 'pos-terminal-baglanti-hatasi': 'Donanım',
    'windows-sifre-sifirlama': 'Hesap/Yetki', 'tsoft-urun-aktarimi-csv': 'E-Ticaret',
    'yazici-yazdirmiyor-cozum': 'Donanım', 'vpn-kurulum-kullanim': 'Ağ/İnternet',
    'faturaturka-entegrasyon': 'Yazılım', 'internet-baglanti-sorunu': 'Ağ/İnternet',
    'excel-csv-format-hatalari': 'Yazılım', 'siber-guvenlik-ipuclari': 'Hesap/Yetki'
  };
  for (const [slug, cat] of Object.entries(map)) {
    await q(pool, `UPDATE kb_articles SET category_id = (SELECT id FROM categories WHERE name = $2 AND parent_id IS NULL LIMIT 1)
      WHERE slug = $1 AND category_id IS NULL`, [slug, cat]);
  }
  if (before === 0) {
    await q(pool, `UPDATE kb_articles SET view_count = floor(random() * 90 + 10)::int,
      helpful_count = floor(random() * 20 + 1)::int, not_helpful_count = floor(random() * 3)::int`);
  }
}

// Sonradan eklenen dokümanlar (her açılışta eksikse eklenir)
const EXTRA_DOCS = [
  { slug: 'anydesk-kurulum-ve-kod-paylasma', file: 'doc-anydesk.md', category: 'Yazılım',
    title: 'AnyDesk Nasıl Kurulur ve Kod Nasıl Paylaşılır?',
    excerpt: 'Uzaktan destek için AnyDesk indirme, kurulum, AnyDesk kodunu IT ile güvenle paylaşma ve bağlantıyı kabul etme.',
    tags: ['anydesk', 'uzaktan bağlantı', 'uzaktan destek', 'kod', 'kurulum'] }
];
async function seedExtraDocs(pool) {
  const author = await q(pool, `SELECT id FROM users WHERE role IN ('admin','it') ORDER BY id LIMIT 1`);
  for (const d of EXTRA_DOCS) {
    const file = path.join(__dirname, '..', 'database', d.file);
    if (!fs.existsSync(file)) continue;
    await q(pool, `INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
      VALUES ($1, $2, (SELECT id FROM categories WHERE name = $3 AND parent_id IS NULL LIMIT 1), $4, $5, $6, TRUE, $7)
      ON CONFLICT (slug) DO NOTHING`,
      [d.title, d.slug, d.category, fs.readFileSync(file, 'utf8'), d.excerpt, d.tags, author.rows[0] ? author.rows[0].id : null]);
  }
}

async function seedCanned(pool) {
  const file = path.join(__dirname, '..', 'database', 'sample-canned-responses.sql');
  if (!fs.existsSync(file)) return;
  const has = await q(pool, `SELECT 1 FROM canned_responses WHERE title = 'Şifre Sıfırlama Talimatı'`);
  if (has.rows.length) return;
  const author = await q(pool, `SELECT id FROM users WHERE role IN ('admin','it') ORDER BY id LIMIT 1`);
  if (!author.rows[0]) return;
  const body = fs.readFileSync(file, 'utf8').split('-- Kullanım istatistiklerini')[0]
    .replace(/,\s*\n\s*1\s*\n\);/g, `,\n  ${author.rows[0].id}\n);`);
  try { await q(pool, body); } catch (e) { console.warn('Hazır yanıt örnekleri yüklenemedi:', e.message); }
}

async function seedAssets(pool) {
  const n = Number((await q(pool, 'SELECT COUNT(*) AS n FROM assets')).rows[0].n);
  if (n > 0) return;
  const uid = async u => ((await q(pool, 'SELECT id FROM users WHERE username = $1', [u])).rows[0] || {}).id || null;
  const rows = [
    ['TROY-MAC-001', 'MacBook Pro 14" M3', 'Laptop', 'Apple', 'MacBook Pro 14 M3', 'C02ZL7UXMD6R', 'active', 'Merkez', 'IT Destek', await uid('ayse.demir'), '2024-01-15', '2027-01-15'],
    ['TROY-MAC-002', 'MacBook Air 13" M2', 'Laptop', 'Apple', 'MacBook Air 13 M2', 'C02ZK8BXJG5H', 'active', 'Merkez', 'Muhasebe', await uid('selin.yildiz'), '2024-02-10', '2027-02-10'],
    ['TROY-POS-001', 'POS Terminali', 'POS', 'Ingenico', 'Move/5000', 'ING5K-778812', 'active', 'Kanyon', 'Mağaza Operasyonları', await uid('elif.arslan'), '2024-03-20', '2026-03-20'],
    ['TROY-BAR-001', 'Barkod Okuyucu', 'Barkod Okuyucu', 'Zebra', 'DS2208', 'ZB-22080091', 'active', 'Kanyon', 'Mağaza Operasyonları', await uid('elif.arslan'), '2024-03-20', '2026-03-20'],
    ['TROY-PRN-001', 'Fiş Yazıcısı', 'Printer', 'Epson', 'TM-T20III', 'EPT20-55120', 'active', 'Kanyon', 'Mağaza Operasyonları', await uid('elif.arslan'), '2023-08-15', '2025-08-15'],
    ['TROY-MAC-003', 'iMac 24" M3', 'Desktop', 'Apple', 'iMac 24 M3', 'C02YM9BXJH6K', 'active', 'Lojistik', 'Depo', await uid('murat.celik'), '2023-06-20', '2026-06-20'],
    ['TROY-BAR-002', 'El Terminali', 'Barkod Okuyucu', 'Zebra', 'TC21', 'ZB-TC21-3301', 'maintenance', 'Lojistik', 'Depo', await uid('murat.celik'), '2023-06-20', '2025-06-20'],
    ['TROY-MAC-004', 'MacBook Air 13" M3', 'Laptop', 'Apple', 'MacBook Air 13 M3', 'C02ZQ1MXJG7A', 'active', 'Merkez', 'İnsan Kaynakları', await uid('deniz.koc'), '2024-05-10', '2027-05-10'],
    ['TROY-NET-001', 'Ağ Anahtarı', 'Network', 'Cisco', 'Catalyst 2960-X', 'FCW2143L0QZ', 'active', 'Merkez', 'IT Destek', null, '2023-01-10', '2028-01-10']
  ];
  for (const r of rows) {
    await q(pool, `INSERT INTO assets (asset_tag, name, type, brand, model, serial_number, status, location, department, assigned_to, purchase_date, warranty_expiry)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT DO NOTHING`, r);
  }
  await q(pool, `INSERT INTO asset_history (asset_id, to_user, note, created_at)
    SELECT a.id, a.assigned_to, 'İlk zimmet kaydı', COALESCE(a.purchase_date::timestamp, a.created_at) FROM assets a
    WHERE a.assigned_to IS NOT NULL AND NOT EXISTS (SELECT 1 FROM asset_history h WHERE h.asset_id = a.id)`);
}

async function oneTimeMigrations(pool) {
  // Mevcut zimmetler için başlangıç kaydı (devir geçmişi buradan başlar)
  await once(pool, '2026-12-asset-history-init', async () => {
    await q(pool, `INSERT INTO asset_history (asset_id, to_user, note, created_at)
      SELECT id, assigned_to, 'İlk zimmet kaydı', COALESCE(purchase_date::timestamp, created_at) FROM assets WHERE assigned_to IS NOT NULL`);
  });
  // Öncelik adı: Normal → Orta
  await once(pool, '2026-12-priority-orta', async () => {
    await q(pool, `UPDATE tickets SET priority = 'Orta' WHERE priority = 'Normal'`);
    await q(pool, `UPDATE sla_policies SET priority = 'Orta', name = 'Orta Öncelik' WHERE priority = 'Normal'`);
  });
  // Acil talepler (kasa/POS) mağaza saatlerinde de çalışır: mesai saati sınırı yok
  await once(pool, '2026-12-sla-acil-7x24', async () => {
    await q(pool, `UPDATE sla_policies SET work_hours_only = FALSE WHERE priority = 'Acil'`);
  });
  // Talep sahibinin departmanını talebe yaz (departman bazlı rapor için)
  await once(pool, '2026-12-ticket-department', async () => {
    await q(pool, `UPDATE tickets t SET department = u.department, location = COALESCE(t.location, u.location)
      FROM users u WHERE t.created_by = u.id AND t.department IS NULL`);
    await q(pool, `UPDATE tickets SET category = 'Ağ/İnternet' WHERE category = 'Ağ'`);
    await q(pool, `UPDATE tickets t SET category_id = c.id FROM categories c
      WHERE t.category_id IS NULL AND c.parent_id IS NULL AND (c.name = t.category OR (t.category = 'Ağ' AND c.name = 'Ağ/İnternet'))`);
  });
  // Açık taleplere SLA hedefi ata
  await once(pool, '2026-12-sla-backfill', async () => {
    const open = await q(pool, `SELECT id FROM tickets WHERE status <> 'Çözüldü' AND due_date IS NULL`);
    for (const r of open.rows) await sla.setSLATargets(pool, r.id);
  });
}

async function bootstrap(pool, { samples = true } = {}) {
  await init(pool);
  await initExtended(pool);
  await seedExtendedData(pool);
  await schemaUpgrades(pool);
  await seedUsers(pool);
  await oneTimeMigrations(pool);
  if (samples) {
    await seedKB(pool);
    await seedExtraDocs(pool);
    await seedCanned(pool);
    await seedAssets(pool);
  }
}

module.exports = { bootstrap };
