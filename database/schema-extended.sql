-- Ticket Sistemi - Genişletilmiş Veritabanı Şeması
-- Tüm enterprise özellikler için gerekli tablolar

-- ============================================
-- TEMEL TABLOLAR (Mevcut)
-- ============================================

CREATE TABLE IF NOT EXISTS agents (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(120),
  department VARCHAR(50),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(40) NOT NULL UNIQUE,
  full_name VARCHAR(80) NOT NULL,
  email VARCHAR(120),
  role VARCHAR(20) NOT NULL DEFAULT 'user',   -- 'admin', 'it', 'manager', 'user'
  department VARCHAR(50),
  location VARCHAR(100),
  password_hash VARCHAR(200) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- KATEGORİ YÖNETİMİ (Ana + Alt Kategori)
-- ============================================

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  parent_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
  description TEXT,
  icon VARCHAR(30),
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Kategori bazlı özel alanlar (dinamik form)
CREATE TABLE IF NOT EXISTS category_fields (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  field_name VARCHAR(50) NOT NULL,
  field_label VARCHAR(100) NOT NULL,
  field_type VARCHAR(20) NOT NULL,  -- 'text', 'textarea', 'select', 'number', 'date'
  field_options TEXT,  -- JSON array for select options
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0
);

-- ============================================
-- TALEPLER (Genişletilmiş)
-- ============================================

CREATE TABLE IF NOT EXISTS tickets (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  subcategory_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  priority VARCHAR(10) NOT NULL DEFAULT 'Normal',
  status VARCHAR(20) NOT NULL DEFAULT 'Açık',
  description TEXT NOT NULL,
  requester VARCHAR(80) NOT NULL,
  requester_email VARCHAR(120),
  requester_phone VARCHAR(20),
  department VARCHAR(50),
  location VARCHAR(100),
  assignee_id INTEGER REFERENCES agents(id) ON DELETE SET NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMP,
  closed_at TIMESTAMP,
  due_date TIMESTAMP,
  sla_breach_at TIMESTAMP,
  first_response_at TIMESTAMP,
  custom_fields JSONB,  -- Kategori özel alanları
  tags TEXT[],  -- Etiketler
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMP,
  deleted_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- YORUM VE MESAJLAŞMA (Genişletilmiş)
-- ============================================

CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author VARCHAR(80) NOT NULL,
  body TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT FALSE,  -- İç not (sadece IT görsün)
  attachments JSONB,  -- Dosya bilgileri
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP,
  is_edited BOOLEAN NOT NULL DEFAULT FALSE
);

-- ============================================
-- DOSYA YÖNETİMİ
-- ============================================

CREATE TABLE IF NOT EXISTS attachments (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER REFERENCES tickets(id) ON DELETE CASCADE,
  comment_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
  filename VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100),
  file_size INTEGER,  -- bytes
  storage_path VARCHAR(500) NOT NULL,
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- BİLDİRİMLER (Genişletilmiş)
-- ============================================

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticket_id INTEGER REFERENCES tickets(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL,  -- 'ticket_created', 'status_changed', 'comment_added', 'sla_warning', etc.
  title VARCHAR(200) NOT NULL,
  text VARCHAR(500),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- HAZIR YANITLAR (Canned Responses)
-- ============================================

CREATE TABLE IF NOT EXISTS canned_responses (
  id SERIAL PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  category VARCHAR(50),
  body TEXT NOT NULL,
  shortcut VARCHAR(20),  -- Hızlı erişim kodu
  usage_count INTEGER DEFAULT 0,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- BİLGİ BANKASI (Knowledge Base)
-- ============================================

CREATE TABLE IF NOT EXISTS kb_articles (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) UNIQUE NOT NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  excerpt VARCHAR(300),
  tags TEXT[],
  view_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- KB Makale - Talep İlişkisi (hangi makaleler hangi sorunları çözmüş)
CREATE TABLE IF NOT EXISTS kb_ticket_relations (
  id SERIAL PRIMARY KEY,
  kb_article_id INTEGER NOT NULL REFERENCES kb_articles(id) ON DELETE CASCADE,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(kb_article_id, ticket_id)
);

-- ============================================
-- SLA (Service Level Agreement) YÖNETİMİ
-- ============================================

CREATE TABLE IF NOT EXISTS sla_policies (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  priority VARCHAR(10),  -- Hangi öncelik için geçerli
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  department VARCHAR(50),
  first_response_minutes INTEGER,  -- İlk yanıt süresi (dakika)
  resolution_minutes INTEGER,  -- Çözüm süresi (dakika)
  work_hours_only BOOLEAN NOT NULL DEFAULT TRUE,  -- Sadece çalışma saatleri sayılsın mı
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- SLA İhlalleri Log
CREATE TABLE IF NOT EXISTS sla_breaches (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  sla_policy_id INTEGER REFERENCES sla_policies(id) ON DELETE SET NULL,
  breach_type VARCHAR(30) NOT NULL,  -- 'first_response', 'resolution'
  expected_at TIMESTAMP NOT NULL,
  actual_at TIMESTAMP,
  breach_minutes INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- VARLIK / ENVANTER YÖNETİMİ
-- ============================================

CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  asset_tag VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,  -- 'Laptop', 'Desktop', 'Printer', 'POS', 'Phone', etc.
  brand VARCHAR(50),
  model VARCHAR(100),
  serial_number VARCHAR(100) UNIQUE,
  purchase_date DATE,
  warranty_expiry DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'Aktif',  -- 'Aktif', 'Bakımda', 'Arızalı', 'Emekli'
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  location VARCHAR(100),
  department VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Varlık - Talep İlişkisi
CREATE TABLE IF NOT EXISTS asset_tickets (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- ZAMAN TAKİBİ
-- ============================================

CREATE TABLE IF NOT EXISTS time_entries (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  minutes INTEGER NOT NULL,
  description TEXT,
  billable BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- AUDIT LOG (Denetim Kaydı)
-- ============================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER REFERENCES tickets(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL,  -- 'created', 'updated', 'status_changed', 'assigned', etc.
  entity_type VARCHAR(30) NOT NULL,  -- 'ticket', 'comment', 'asset', etc.
  entity_id INTEGER,
  old_value TEXT,
  new_value TEXT,
  ip_address VARCHAR(45),
  user_agent VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- WEBHOOK / ENTEGRASYON AYARLARI
-- ============================================

CREATE TABLE IF NOT EXISTS integrations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  type VARCHAR(30) NOT NULL,  -- 'webhook', 'email', 'teams', 'slack'
  config JSONB NOT NULL,  -- URL, token, vb. ayarlar
  events TEXT[],  -- Hangi olaylarda tetikleneceği
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_triggered_at TIMESTAMP,
  error_count INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- E-POSTA ENTEGRASYONU
-- ============================================

CREATE TABLE IF NOT EXISTS email_tickets (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER UNIQUE NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  message_id VARCHAR(255) UNIQUE NOT NULL,
  thread_id VARCHAR(255),
  from_email VARCHAR(120) NOT NULL,
  to_email VARCHAR(120),
  subject VARCHAR(200),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- RAPORLAMA VE ANALİTİK
-- ============================================

CREATE TABLE IF NOT EXISTS saved_reports (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  type VARCHAR(30) NOT NULL,  -- 'tickets', 'sla', 'performance', 'satisfaction'
  filters JSONB,
  schedule VARCHAR(20),  -- 'daily', 'weekly', 'monthly', null
  recipients TEXT[],  -- Email adresleri
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- KULLANICI MEMNUNİYETİ ANKETİ (CSAT)
-- ============================================

CREATE TABLE IF NOT EXISTS satisfaction_surveys (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER UNIQUE NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  feedback TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- ÖZEL ALANLAR VE İŞ AKIŞI
-- ============================================

CREATE TABLE IF NOT EXISTS workflow_rules (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  trigger_event VARCHAR(50) NOT NULL,  -- 'ticket_created', 'status_changed', etc.
  conditions JSONB,  -- Koşullar
  actions JSONB,  -- Yapılacak aksiyonlar
  priority INTEGER DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- ÇOKLU LOKASYON / DEPARTMAN
-- ============================================

CREATE TABLE IF NOT EXISTS locations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(20) UNIQUE,
  type VARCHAR(30),  -- 'Store', 'Warehouse', 'Office', 'Factory'
  address TEXT,
  city VARCHAR(50),
  phone VARCHAR(20),
  manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(20) UNIQUE,
  manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  sla_policy_id INTEGER REFERENCES sla_policies(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ============================================
-- İNDEKSLER (Performans için)
-- ============================================

CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_assignee ON tickets(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tickets_created_by ON tickets(created_by);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_category ON tickets(category_id);
CREATE INDEX IF NOT EXISTS idx_tickets_deleted ON tickets(is_deleted);

CREATE INDEX IF NOT EXISTS idx_comments_ticket ON comments(ticket_id);
CREATE INDEX IF NOT EXISTS idx_comments_internal ON comments(is_internal);

CREATE INDEX IF NOT EXISTS idx_attachments_ticket ON attachments(ticket_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

CREATE INDEX IF NOT EXISTS idx_audit_logs_ticket ON audit_logs(ticket_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_kb_articles_published ON kb_articles(is_published);
CREATE INDEX IF NOT EXISTS idx_kb_articles_slug ON kb_articles(slug);

CREATE INDEX IF NOT EXISTS idx_assets_assigned ON assets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);

CREATE INDEX IF NOT EXISTS idx_time_entries_ticket ON time_entries(ticket_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_user ON time_entries(user_id);
