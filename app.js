const path = require('path');
const fs = require('fs');
const express = require('express');

const STATUSES = ['Açık', 'İşlemde', 'Çözüldü'];
const PRIORITIES = ['Düşük', 'Normal', 'Yüksek', 'Acil'];
const CATEGORIES = ['Donanım', 'Yazılım', 'Ağ', 'Hesap/Yetki', 'Diğer'];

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

function validate(body) {
  const data = {
    title: clean(body.title, 120),
    category: clean(body.category, 30),
    priority: clean(body.priority, 10),
    description: clean(body.description, 2000),
    requester: clean(body.requester, 80)
  };
  const errors = {};
  if (data.title.length < 5) errors.title = 'Konu en az 5 karakter olmalı.';
  if (!CATEGORIES.includes(data.category)) errors.category = 'Bir kategori seçin.';
  if (!PRIORITIES.includes(data.priority)) errors.priority = 'Bir öncelik seçin.';
  if (data.requester.length < 2) errors.requester = 'Talep sahibinin adını yazın.';
  if (data.description.length < 10) errors.description = 'Açıklama en az 10 karakter olmalı.';
  return { data, errors };
}

function createApp(pool) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.disable('x-powered-by');
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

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
  const agentsList = async () => (await pool.query('SELECT id, name FROM agents ORDER BY name')).rows;
  const getTicket = async id => {
    if (!/^\d+$/.test(id)) return null;
    const r = await pool.query(
      `SELECT t.*, a.name AS assignee_name FROM tickets t
       LEFT JOIN agents a ON a.id = t.assignee_id WHERE t.id = $1`, [id]);
    return r.rows[0] || null;
  };
  const note = (ticketId, body) =>
    pool.query(`INSERT INTO comments (ticket_id, author, body) VALUES ($1,'Sistem',$2)`, [ticketId, body]);
  const touch = id => pool.query('UPDATE tickets SET updated_at = NOW() WHERE id = $1', [id]);

  // ---- Liste + filtre + özet ----
  app.get('/', wrap(async (req, res) => {
    const f = {
      status: STATUSES.includes(req.query.status) ? req.query.status : '',
      priority: PRIORITIES.includes(req.query.priority) ? req.query.priority : '',
      category: CATEGORIES.includes(req.query.category) ? req.query.category : '',
      assignee: /^(\d+|none)$/.test(req.query.assignee || '') ? req.query.assignee : '',
      q: clean(req.query.q, 80),
      sort: req.query.sort === 'priority' ? 'priority' : 'newest'
    };
    const where = [], params = [];
    const add = (sql, v) => { params.push(v); where.push(sql.replace('?', '$' + params.length)); };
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
    const st = await pool.query('SELECT status, COUNT(*) AS n FROM tickets GROUP BY status');
    const stats = { 'Açık': 0, 'İşlemde': 0, 'Çözüldü': 0 };
    st.rows.forEach(r => { stats[r.status] = Number(r.n); });
    const urgent = await pool.query(`SELECT COUNT(*) AS n FROM tickets WHERE priority = 'Acil' AND status <> 'Çözüldü'`);
    res.render('index', {
      tickets: list.rows, stats, urgent: Number(urgent.rows[0].n), f,
      agents: await agentsList(), msg: MESSAGES[req.query.ok] || null,
      filtered: Boolean(f.status || f.priority || f.category || f.assignee || f.q)
    });
  }));

  // ---- Oluştur ----
  app.get('/tickets/new', wrap(async (req, res) => {
    res.render('form', { mode: 'new', t: { priority: 'Normal' }, errors: {}, agents: await agentsList() });
  }));

  app.post('/tickets', wrap(async (req, res) => {
    const { data, errors } = validate(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).render('form', { mode: 'new', t: data, errors, agents: await agentsList() });
    }
    const r = await pool.query(
      `INSERT INTO tickets (title, category, priority, description, requester)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [data.title, data.category, data.priority, data.description, data.requester]);
    res.redirect('/tickets/' + r.rows[0].id + '?ok=created');
  }));

  // ---- Detay ----
  app.get('/tickets/:id', wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id);
    if (!t) return next();
    const comments = await pool.query('SELECT * FROM comments WHERE ticket_id = $1 ORDER BY created_at DESC, id DESC', [t.id]);
    res.render('detail', { t, comments: comments.rows, agents: await agentsList(), msg: MESSAGES[req.query.ok] || null });
  }));

  // ---- Düzenle ----
  app.get('/tickets/:id/edit', wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id);
    if (!t) return next();
    res.render('form', { mode: 'edit', t, errors: {}, agents: await agentsList() });
  }));

  app.post('/tickets/:id', wrap(async (req, res, next) => {
    const old = await getTicket(req.params.id);
    if (!old) return next();
    const { data, errors } = validate(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).render('form', { mode: 'edit', t: { ...old, ...data }, errors, agents: await agentsList() });
    }
    await pool.query(
      `UPDATE tickets SET title=$1, category=$2, priority=$3, description=$4, requester=$5, updated_at=NOW() WHERE id=$6`,
      [data.title, data.category, data.priority, data.description, data.requester, old.id]);
    if (old.priority !== data.priority) await note(old.id, `Öncelik: ${old.priority} → ${data.priority}`);
    res.redirect('/tickets/' + old.id + '?ok=updated');
  }));

  // ---- Durum / sorumlu ----
  app.post('/tickets/:id/status', wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id);
    if (!t) return next();
    const status = clean(req.body.status, 15);
    if (!STATUSES.includes(status)) return res.status(400).send('Geçersiz durum.');
    if (status !== t.status) {
      await pool.query('UPDATE tickets SET status = $1, updated_at = NOW() WHERE id = $2', [status, t.id]);
      await note(t.id, `Durum: ${t.status} → ${status}`);
    }
    res.redirect('/tickets/' + t.id + '?ok=status');
  }));

  app.post('/tickets/:id/assign', wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id);
    if (!t) return next();
    let agentId = null, agentName = 'Atanmadı';
    if (/^\d+$/.test(req.body.assignee_id || '')) {
      const a = await pool.query('SELECT id, name FROM agents WHERE id = $1', [req.body.assignee_id]);
      if (!a.rows[0]) return res.status(400).send('Geçersiz sorumlu.');
      agentId = a.rows[0].id; agentName = a.rows[0].name;
    }
    if (agentId !== t.assignee_id) {
      await pool.query('UPDATE tickets SET assignee_id = $1, updated_at = NOW() WHERE id = $2', [agentId, t.id]);
      await note(t.id, `Sorumlu: ${t.assignee_name || 'Atanmadı'} → ${agentName}`);
    }
    res.redirect('/tickets/' + t.id + '?ok=assigned');
  }));

  // ---- Not ekle ----
  app.post('/tickets/:id/comments', wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id);
    if (!t) return next();
    const body = clean(req.body.body, 1000);
    const author = clean(req.body.author, 80) || 'Ekip';
    if (body.length < 2) return res.redirect('/tickets/' + t.id);
    await pool.query('INSERT INTO comments (ticket_id, author, body) VALUES ($1,$2,$3)', [t.id, author, body]);
    await touch(t.id);
    res.redirect('/tickets/' + t.id + '?ok=commented');
  }));

  // ---- Sil ----
  app.post('/tickets/:id/delete', wrap(async (req, res, next) => {
    const t = await getTicket(req.params.id);
    if (!t) return next();
    await pool.query('DELETE FROM tickets WHERE id = $1', [t.id]);
    res.redirect('/?ok=deleted');
  }));

  // ---- Basit JSON API (isteğe bağlı değer katma) ----
  app.get('/api/tickets', wrap(async (req, res) => {
    const r = await pool.query(
      `SELECT t.id, t.title, t.category, t.priority, t.status, t.requester, a.name AS assignee, t.created_at
       FROM tickets t LEFT JOIN agents a ON a.id = t.assignee_id ORDER BY t.id DESC`);
    res.json(r.rows);
  }));

  app.get('/health', (req, res) => res.json({ ok: true }));

  app.use((req, res) => res.status(404).render('404'));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).render('error');
  });
  return app;
}

module.exports = { createApp };
