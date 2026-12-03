-- Talep Masası veritabanı şeması (PostgreSQL)
-- Uygulama bu tabloları ilk açılışta otomatik oluşturur (db.js); bu dosya inceleme ve elle kurulum içindir.

CREATE TABLE IF NOT EXISTS agents (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(40) NOT NULL UNIQUE,
  full_name VARCHAR(80) NOT NULL,
  role VARCHAR(10) NOT NULL DEFAULT 'user',   -- 'it' veya 'user'
  password_hash VARCHAR(200) NOT NULL         -- scrypt (salt:hash)
);

CREATE TABLE IF NOT EXISTS tickets (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  category VARCHAR(30) NOT NULL,
  priority VARCHAR(10) NOT NULL DEFAULT 'Normal',   -- Düşük, Normal, Yüksek, Acil
  status VARCHAR(15) NOT NULL DEFAULT 'Açık',       -- Açık, İşlemde, Çözüldü
  description TEXT NOT NULL,
  requester VARCHAR(80) NOT NULL,
  assignee_id INTEGER REFERENCES agents(id) ON DELETE SET NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author VARCHAR(80) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
