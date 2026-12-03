const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const auth = require('./auth');

const STATUSES = ['Açık', 'İşlemde', 'Çözüldü'];
const PRIORITIES = ['Düşük', 'Normal', 'Yüksek', 'Acil'];
const CATEGORIES = ['Donanım', 'Yazılım', 'Ağ', 'Hesap/Yetki', 'Diğer'];
const SESSION_HOURS = 8;

const MESSAGES = {
  created: 'Talep oluşturuldu.',
  updated: 'Talep güncellendi.',
  status: 'Durum güncellendi.',
  assigned: 'Sorumlu güncellendi.',
  commented: 'Not eklendi.',
  deleted: 'Talep silindi.'
};

function clean(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max);
}

// IT dışındaki kullanıcılar için talep sahibi, giriş yapan hesabın adıdır
function validate(body, user) {
  const isIT = user.role === 'it';
  const data = {
    title: clean(body.title, 120),
    category: clean(body.category, 30),
    priority: clean(body.priority, 10),
    description: clean(body.description, 2000),
    requester: isIT ? clean(body.requester, 80) : user.full_name
  };
  const errors = {};
  if (data.title.length < 5) errors.title = 'Konu en az 5 karakter olmalı.';
  if (!CATEGORIES.includes(data.category)) errors.category = 'Bir kategori seçin.';
  if (!PRIORITIES.includes(data.priority)) errors.priority = 'Bir öncelik seçin.';
  if (data.requester.length < 2) errors.requester = 'Talep sahibinin adını yazın.';
  if (data.description.length < 10) errors.description = 'Açıklama en az 10 karakter olmalı.';
  return { data, errors };
}

// Sunum için: SHOW_DEMO_ACCOUNTS=true ise giriş ekranında örnek hesaplar gösterilir.
// Parolalar ortam değişkenlerinden okunur, kodda/repoda yer almaz.
function buildDemo() {
  const out = [];
  const itPw = process.env.IT_PASSWORD, userPw = process.env.USER_PASSWORD;
  if (itPw) out.push({ username: 'it', label: 'IT Destek', role: 'it', password: itPw });
  if (userPw) {
    [['depo', 'Depo Birimi'], ['muhasebe', 'Muhasebe Birimi'], ['ik', 'İK Birimi']]
      .forEach(([u, l]) => out.push({ username: u, label: l, role: 'user', password: userPw }));
  }
  return out;
}

function createApp(pool, opts = {}) {
  const secret = opts.secret || process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });

  app.locals.demo = opts.demo !== undefined ? opts.demo : (process.env.SHOW_DEMO_ACCOUNTS === 'true' ? buildDemo() : []);
  app.locals.STATUSES = STATUSES;
  app.locals.PRIORITIES = PRIORITIES;
  app.locals.CATEGORIES = CATEGORIES;
  app.locals.fmtDate = d => new Date(d).toLocaleString('tr-TR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul'
  });
  const logo = ['logo.svg', 'logo.png', 'logo.webp', 'logo.jpg', 'logo.jpeg']
    .find(f => fs.existsSync(path.join(__dirname, 'public', f)));
  app.locals.logoFile = logo || null;
  app.locals.initials = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2)
    .map(w => w[0]).join('').toLocaleUpperCase('tr-TR');
  app.locals.code = id => 'TM-' + String(id).padStart(4, '0');
  app.locals.slug = s => ({ 'Açık': 'acik', 'İşlemde': 'islemde', 'Çözüldü': 'cozuldu',
    'Düşük': 'dusuk', 'Normal': 'normal', 'Yüksek': 'yuksek', 'Acil': 'acil' }[s] || 'x');

  const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);

  // ---- Oturum: imzalı çerezden kullanıcıyı yükle ----
  app.use(wrap(async (req, res, next) => {
    req.user = null;
    const payload = auth.unsign(auth.parseCookies(req.headers.cookie).sid, secret);
    if (payload) {
      const r = await pool.query('SELECT id, username, full_name, role FROM users WHERE id = $1', [payload.uid]);
      req.user = r.rows[0] || null;
    }
    res.locals.user = req.user;
    res.locals.isIT = Boolean(req.user && req.user.role === 'it');
    next();
  }));

  // ---- Giriş / çıkış (herkese açık) ----
  const attempts = new Map(); // ip -> { n, first }
  const blocked = ip => {
    const a = attempts.get(ip);
    if (!a) return false;
    if (Date.now() - a.first > 10 * 60 * 1000) { attempts.delete(ip); return false; }
    return a.n >= 8;
  };

  app.get('/login', (req, res) => {
    if (req.user) return res.redirect('/');
    res.render('login', { error: null, username: '' });
  });

  app.post('/login', wrap(async (req, res) => {
    if (blocked(req.ip)) {
      return res.status(429).render('login', { error: 'Çok fazla hatalı deneme. 10 dakika sonra tekrar deneyin.', username: '' });
    }
    const username = clean(req.body.username, 40).toLowerCase();
    const r = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    const u = r.rows[0];
    if (!u || !auth.verifyPassword(req.body.password, u.password_hash)) {
      const a = attempts.get(req.ip) || { n: 0, first: Date.now() };
      a.n += 1; attempts.set(req.ip, a);
      return res.status(401).render('login', { error: 'Kullanıcı adı veya parola hatalı.', username });
    }
    attempts.delete(req.ip);
    const token = auth.sign({ uid: u.id, exp: Date.now() + SESSION_HOURS * 3600 * 1000 }, secret);
    res.cookie('sid', token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: SESSION_HOURS * 3600 * 1000, path: '/' });
    res.redirect('/');
  }));

  app.post('/logout', (req, res) => {
    res.clearCookie('sid', { path: '/' });
    res.redirect('/login');
  });

  app.get('/health', (req, res) => res.json({ ok: true }));

  // ---- Bundan sonrası giriş gerektirir ----
  app.use((req, res, next) => {
    if (req.user) return next();
    if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Giriş gerekli' });
    if (req.method === 'GET') return res.redirect('/login');
    return res.status(401).send('Giriş gerekli');
  });

  const requireIT = (req, res, next) =>
    req.user.role === 'it' ? next() : res.status(403).render('403');

  const agentsList = async () => (await pool.query('SELECT id, name FROM agents ORDER BY name')).rows;

  // IT her talebi, diğer kullanıcılar yalnızca kendi açtıklarını görür
  const getTicket = async (id, user) => {
    if (!/^\d+$/.test(id)) return null;
    const own = user.role === 'it' ? '' : ' AND t.created_by = $2';
    const params = user.role === 'it' ? [id] : [id, user.id];
    const r = await pool.query(
      `SELECT t.*, a.name AS assignee_name FROM tickets t
       LEFT JOIN agents a ON a.id = t.assignee_id WHERE t.id = $1${own}`, params);
    return r.rows[0] || null;
  };
  const note = (ticketId, body, actor) =>
    pool.query(`INSERT INTO comments (ticket_id, author, body) VALUES ($1,'Sistem',$2)`,
      [ticketId, `${body} · ${actor.full_name}`]);
  const touch = id => pool.query('UPDATE tickets SET updated_at = NOW() WHERE id = $1', [id]);

  // ---- Liste + filtre + özet ----
  app.get('/', wrap(async (req, res) => {
    const isIT = req.user.role === 'it';
    const f = {
      status: STATUSES.includes(req.query.status) ? req.query.status : '',
      priority: PRIORITIES.includes(req.query.priority) ? req.query.priority : '',
      category: CATEGORIES.includes(req.query.category) ? req.query.category : '',
      assignee: isIT && /^(\d+|none)$/.test(req.query.assignee || '') ? req.query.assignee : '',
      q: clean(req.query.q, 80),
      sort: req.query.sort === 'priority' ? 'priority' : 'newest'
    };
    const where = [], params = [];
    const add = (sql, v) => { params.push(v); where.push(sql.replace('?', '$' + params.length)); };
    if (!isIT) add('t.created_by = ?', req.user.id);
    if (f.status) add('t.status = ?', f.status);
    if (f.priority) add('t.priority = ?', f.priority);
    if (f.category) add('t.category = ?', f.category);
    if (f.assignee === 'none') where.push('t.assignee_id IS NULL');
    else if (f.assignee) add('t.assignee_id = ?', Number(f.assignee));
    if (f.q) {
      params.push('%' + f.q + '%');
      const p = '$' + params.length;
      where.push(`(t.title ILIKE ${p} OR t.description ILIKE ${p} OR t.requester ILIKE ${p})`);
    }
    const order = f.sort === 'priority'
      ? `CASE t.priority WHEN 'Acil' THEN 1 WHEN 'Yüksek' THEN 2 WHEN 'Normal' THEN 3 ELSE 4 END, t.created_at DESC`
      : 't.created_at DESC, t.id DESC';
    const list = await pool.query(
      `SELECT t.*, a.name AS assignee_name FROM tickets t
       LEFT JOIN agents a ON a.id = t.assignee_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order}`, params);

    const scope = isIT ? '' : ' WHERE created_by = $1';
    const sp = isIT ? [] : [req.user.id];
    const st = await pool.query(`SELECT status, COUNT(*) AS n FROM tickets${scope} GROUP BY status`, sp);
    const stats = { 'Açık': 0, 'İşlemde': 0, 'Çözüldü': 0 };
    st.rows.forEach(r => { stats[r.status] = Number(r.n); });
    const urgent = await pool.query(
      `SELECT COUNT(*) AS n FROM tickets WHERE priority = 'Acil' AND status <> 'Çözüldü'${isIT ? '' : ' AND created_by = $1'}`, sp);
    let unassigned = 0;
    if (isIT) {
      const un = await pool.query(`SELECT COUNT(*) AS n FROM tickets WHERE assignee_id IS NULL AND status <> 'Çözüldü'`);
      unassigned = Number(un.rows[0].n);
    }
    res.render('index', {
      tickets: list.rows, stats, urgent: Number(urgent.rows[0].n), unassigned, f,
      agents: isIT ? await agentsList() : [], msg: MESSAGES[req.query.ok] || null,
      filtered: Boolean(f.status || f.priority || f.category || f.assignee || f.q)
    });
  }));

  // ---- Oluştur (tüm giriş yapmış kullanıcılar) ----
  app.get('/tickets/new', (req, res) => {
    res.render('form', { mode: 'new', t: { priority: 'Normal' }, errors: {} });
  });

  app.post('/tickets', wrap(async (req, res) => {
    const { data, errors } = validate(req.body, req.user);
    if (Object.keys(errors).length) {
      return res.status(400).render('form', { mode: 'new', t: data, errors });
    }
    const r = await pool.query(
      `INSERT INTO tickets (title, category, priority, description, requester, created_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [data.title, data.category, data.priority, data.description, data.requester, req.user.id]);
    res.redirect('/tickets/' + r.rows[0].id + '?ok=created');
  }));

  // ---- Detay ----
  app.get('/tickets/:id', wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id, req.user);
    if (!t) return next();
    const comments = await pool.query('SELECT * FROM comments WHERE ticket_id = $1 ORDER BY created_at DESC, id DESC', [t.id]);
    res.render('detail', {
      t, comments: comments.rows,
      agents: req.user.role === 'it' ? await agentsList() : [],
      msg: MESSAGES[req.query.ok] || null
    });
  }));

  // ---- Düzenle (yalnızca IT) ----
  app.get('/tickets/:id/edit', requireIT, wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id, req.user);
    if (!t) return next();
    res.render('form', { mode: 'edit', t, errors: {} });
  }));

  app.post('/tickets/:id', requireIT, wrap(async (req, res, next) => {
    const old = await getTicket(req.params.id, req.user);
    if (!old) return next();
    const { data, errors } = validate(req.body, req.user);
    if (Object.keys(errors).length) {
      return res.status(400).render('form', { mode: 'edit', t: { ...old, ...data }, errors });
    }
    await pool.query(
      `UPDATE tickets SET title=$1, category=$2, priority=$3, description=$4, requester=$5, updated_at=NOW() WHERE id=$6`,
      [data.title, data.category, data.priority, data.description, data.requester, old.id]);
    if (old.priority !== data.priority) await note(old.id, `Öncelik: ${old.priority} → ${data.priority}`, req.user);
    res.redirect('/tickets/' + old.id + '?ok=updated');
  }));

  // ---- Durum / sorumlu (yalnızca IT) ----
  app.post('/tickets/:id/status', requireIT, wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id, req.user);
    if (!t) return next();
    const status = clean(req.body.status, 15);
    if (!STATUSES.includes(status)) return res.status(400).send('Geçersiz durum.');
    if (status !== t.status) {
      await pool.query('UPDATE tickets SET status = $1, updated_at = NOW() WHERE id = $2', [status, t.id]);
      await note(t.id, `Durum: ${t.status} → ${status}`, req.user);
    }
    res.redirect('/tickets/' + t.id + '?ok=status');
  }));

  app.post('/tickets/:id/assign', requireIT, wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id, req.user);
    if (!t) return next();
    let agentId = null, agentName = 'Atanmadı';
    if (/^\d+$/.test(req.body.assignee_id || '')) {
      const a = await pool.query('SELECT id, name FROM agents WHERE id = $1', [req.body.assignee_id]);
      if (!a.rows[0]) return res.status(400).send('Geçersiz sorumlu.');
      agentId = a.rows[0].id; agentName = a.rows[0].name;
    }
    if (agentId !== t.assignee_id) {
      await pool.query('UPDATE tickets SET assignee_id = $1, updated_at = NOW() WHERE id = $2', [agentId, t.id]);
      await note(t.id, `Sorumlu: ${t.assignee_name || 'Atanmadı'} → ${agentName}`, req.user);
    }
    res.redirect('/tickets/' + t.id + '?ok=assigned');
  }));

  // ---- Not ekle (talebi görebilen herkes) ----
  app.post('/tickets/:id/comments', wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id, req.user);
    if (!t) return next();
    const body = clean(req.body.body, 1000);
    if (body.length < 2) return res.redirect('/tickets/' + t.id);
    await pool.query('INSERT INTO comments (ticket_id, author, body) VALUES ($1,$2,$3)', [t.id, req.user.full_name, body]);
    await touch(t.id);
    res.redirect('/tickets/' + t.id + '?ok=commented');
  }));

  // ---- Sil (yalnızca IT) ----
  app.post('/tickets/:id/delete', requireIT, wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id, req.user);
    if (!t) return next();
    await pool.query('DELETE FROM tickets WHERE id = $1', [t.id]);
    res.redirect('/?ok=deleted');
  }));

  // ---- JSON API (yalnızca IT) ----
  app.get('/api/tickets', (req, res, next) => {
    if (req.user.role !== 'it') return res.status(403).json({ error: 'Yetki yok' });
    next();
  }, wrap(async (req, res) => {
    const r = await pool.query(
      `SELECT t.id, t.title, t.category, t.priority, t.status, t.requester, a.name AS assignee, t.created_at
       FROM tickets t LEFT JOIN agents a ON a.id = t.assignee_id ORDER BY t.id DESC`);
    res.json(r.rows);
  }));

  app.use((req, res) => res.status(404).render('404'));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).render('error');
  });
  return app;
}

module.exports = { createApp };
