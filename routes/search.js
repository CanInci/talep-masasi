// Gelişmiş filtreleme / arama + toplu işlemler + kayıtlı aramalar
module.exports = function searchRoutes(app, ctx) {
  const { pool, wrap, requireIT, isAgent, scope, clean, asArray, categoryTree, agentsList,
    STATUSES, PRIORITIES, TEAMS, MESSAGES, note, log, notify, fire } = ctx;

  const LOCATIONS_SQL = `SELECT DISTINCT location FROM tickets WHERE location IS NOT NULL AND location <> '' ORDER BY location`;

  function parse(qs) {
    const d = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '');
    return {
      q: clean(qs.q, 100),
      status: asArray(qs.status).filter(s => STATUSES.includes(s)),
      priority: asArray(qs.priority).filter(s => PRIORITIES.includes(s)),
      category_id: /^\d+$/.test(qs.category_id || '') ? Number(qs.category_id) : '',
      assignee: /^(\d+|none)$/.test(qs.assignee || '') ? qs.assignee : '',
      team: TEAMS.includes(qs.team) ? qs.team : '',
      department: clean(qs.department, 100),
      location: clean(qs.location, 100),
      requester: clean(qs.requester, 80),
      from: d(qs.from), to: d(qs.to),
      sla: ['breached', 'risk', 'ok'].includes(qs.sla) ? qs.sla : '',
      files: qs.files === '1' ? '1' : '',
      sort: ['newest', 'oldest', 'priority', 'updated'].includes(qs.sort) ? qs.sort : 'newest'
    };
  }

  async function run(user, f) {
    const where = [], params = [];
    const add = (sql, v) => { params.push(v); where.push(sql.split('?').join('$' + params.length)); };
    const s = scope(user, params);
    if (s) where.push(s);
    if (f.q) {
      const num = f.q.match(/^(?:tm-?)?0*(\d+)$/i);
      params.push('%' + f.q + '%');
      const p = '$' + params.length;
      where.push(`(t.title ILIKE ${p} OR t.description ILIKE ${p} OR t.requester ILIKE ${p}${num ? ' OR t.id = ' + Number(num[1]) : ''})`);
    }
    if (f.status.length) add('t.status = ANY(?::text[])', f.status);
    if (f.priority.length) add('t.priority = ANY(?::text[])', f.priority);
    if (f.category_id) add('(t.category_id = ? OR t.subcategory_id = ?)', f.category_id);
    if (f.assignee === 'none') where.push('t.assignee_id IS NULL');
    else if (f.assignee) add('t.assignee_id = ?', Number(f.assignee));
    if (f.team) add('t.team = ?', f.team);
    if (f.department) add('t.department = ?', f.department);
    if (f.location) add('t.location = ?', f.location);
    if (f.requester) add('t.requester ILIKE ?', '%' + f.requester + '%');
    if (f.from) add(`t.created_at >= ?::date`, f.from);
    if (f.to) add(`t.created_at < (?::date + INTERVAL '1 day')`, f.to);
    if (f.sla === 'breached') where.push(`((t.status <> 'Çözüldü' AND t.due_date < NOW()) OR (t.resolved_at > t.due_date))`);
    if (f.sla === 'risk') where.push(`(t.status <> 'Çözüldü' AND t.due_date >= NOW() AND
      EXTRACT(EPOCH FROM (NOW() - t.created_at)) >= 0.8 * EXTRACT(EPOCH FROM (t.due_date - t.created_at)))`);
    if (f.sla === 'ok') where.push(`(t.due_date IS NULL OR (t.status = 'Çözüldü' AND t.resolved_at <= t.due_date) OR (t.status <> 'Çözüldü' AND t.due_date >= NOW()))`);
    if (f.files) where.push('EXISTS (SELECT 1 FROM attachments x WHERE x.ticket_id = t.id)');
    const order = { newest: 't.created_at DESC', oldest: 't.created_at ASC', updated: 't.updated_at DESC',
      priority: `CASE t.priority WHEN 'Acil' THEN 1 WHEN 'Yüksek' THEN 2 WHEN 'Orta' THEN 3 ELSE 4 END, t.created_at DESC` }[f.sort];
    const r = await pool.query(
      `SELECT t.*, a.name AS assignee_name, sc.name AS subcategory_name,
              (t.status <> 'Çözüldü' AND t.due_date < NOW()) OR (t.resolved_at > t.due_date) AS sla_breached
       FROM tickets t LEFT JOIN agents a ON a.id = t.assignee_id LEFT JOIN categories sc ON sc.id = t.subcategory_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order} LIMIT 300`, params);
    return r.rows;
  }

  app.get('/search', wrap(async (req, res) => {
    const f = parse(req.query);
    const searched = Object.keys(req.query).some(k => k !== 'ok');
    const tickets = searched ? await run(req.user, f) : [];
    const qs = new URLSearchParams(req.query); qs.delete('ok');
    res.render('search', {
      f, tickets, searched, qs: qs.toString(),
      cats: await categoryTree(),
      agents: isAgent(req.user) ? await agentsList() : [],
      departments: (await pool.query('SELECT name FROM departments ORDER BY name')).rows.map(r => r.name),
      locations: (await pool.query(LOCATIONS_SQL)).rows.map(r => r.location),
      saved: (await pool.query('SELECT id, name, params FROM saved_searches WHERE user_id = $1 ORDER BY name', [req.user.id])).rows,
      msg: MESSAGES[req.query.ok] || null
    });
  }));

  // CSV dışa aktarım (Excel uyumlu, UTF-8 BOM'lu)
  app.get('/search/export.csv', wrap(async (req, res) => {
    const rows = await run(req.user, parse(req.query));
    const cell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const head = ['No', 'Konu', 'Kategori', 'Alt kategori', 'Öncelik', 'Durum', 'Ekip', 'Sorumlu', 'Talep sahibi', 'Departman', 'Lokasyon', 'Açılış', 'Çözüm'];
    const lines = rows.map(t => [app.locals.code(t.id), t.title, t.category, t.subcategory_name, t.priority, t.status, t.team,
      t.assignee_name, t.requester, t.department, t.location, app.locals.fmtDate(t.created_at), t.resolved_at ? app.locals.fmtDate(t.resolved_at) : '']
      .map(cell).join(';'));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="talepler.csv"');
    res.send('﻿' + [head.map(cell).join(';'), ...lines].join('\r\n'));
  }));

  app.post('/search/save', wrap(async (req, res) => {
    const name = clean(req.body.name, 80);
    const params = clean(req.body.params, 1000);
    if (name) await pool.query('INSERT INTO saved_searches (user_id, name, params) VALUES ($1,$2,$3)', [req.user.id, name, params]);
    res.redirect('/search?' + (params ? params + '&' : '') + 'ok=saved');
  }));

  app.post('/search/saved/:id/delete', wrap(async (req, res) => {
    if (/^\d+$/.test(req.params.id)) await pool.query('DELETE FROM saved_searches WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    res.redirect('/search');
  }));

  // Toplu işlem: durum / öncelik / sorumlu / ekip / silme
  app.post('/search/bulk', requireIT, wrap(async (req, res) => {
    const ids = asArray(req.body.ids).filter(x => /^\d+$/.test(x)).map(Number).slice(0, 300);
    const action = req.body.action;
    const back = '/search?' + clean(req.body.back, 1000);
    if (!ids.length) return res.redirect(back);
    const rows = (await pool.query(
      `SELECT t.*, a.name AS assignee_name FROM tickets t LEFT JOIN agents a ON a.id = t.assignee_id WHERE t.id = ANY($1::int[])`, [ids])).rows;
    if (action === 'delete') {
      await pool.query('DELETE FROM tickets WHERE id = ANY($1::int[])', [ids]);
      return res.redirect(back + '&ok=bulk');
    }
    let agent = null;
    if (action === 'assign' && /^\d+$/.test(req.body.assignee_id || '')) {
      agent = (await pool.query('SELECT id, name, user_id FROM agents WHERE id = $1', [req.body.assignee_id])).rows[0] || null;
    }
    for (const t of rows) {
      if (action === 'status' && STATUSES.includes(req.body.status) && req.body.status !== t.status) {
        const st = req.body.status;
        await pool.query(`UPDATE tickets SET status = $1, updated_at = NOW(), resolved_at = ${st === 'Çözüldü' ? 'NOW()' : 'NULL'} WHERE id = $2`, [st, t.id]);
        await note(t.id, `Durum: ${t.status} → ${st} (toplu)`, req.user);
        log(req, t.id, 'Durum değişti', t.status, st);
        await notify([t.created_by], t.id, `${app.locals.code(t.id)} durumu: ${t.status} → ${st}`, req.user.id);
        fire({ ...t, status: st }, 'status_changed');
      } else if (action === 'priority' && PRIORITIES.includes(req.body.priority) && req.body.priority !== t.priority) {
        await pool.query('UPDATE tickets SET priority = $1, updated_at = NOW() WHERE id = $2', [req.body.priority, t.id]);
        await note(t.id, `Öncelik: ${t.priority} → ${req.body.priority} (toplu)`, req.user);
        log(req, t.id, 'Öncelik değişti', t.priority, req.body.priority);
        await require('../lib/sla').setSLATargets(pool, t.id);
      } else if (action === 'assign' && (agent || req.body.assignee_id === '') && (agent ? agent.id : null) !== t.assignee_id) {
        await pool.query('UPDATE tickets SET assignee_id = $1, updated_at = NOW() WHERE id = $2', [agent ? agent.id : null, t.id]);
        await note(t.id, `Sorumlu: ${t.assignee_name || 'Atanmadı'} → ${agent ? agent.name : 'Atanmadı'} (toplu)`, req.user);
        log(req, t.id, 'Sorumlu değişti', t.assignee_name || 'Atanmadı', agent ? agent.name : 'Atanmadı');
        if (agent && agent.user_id) await notify([agent.user_id], t.id, `Size bir talep atandı: ${app.locals.code(t.id)}`, req.user.id);
        if (agent) fire({ ...t, assignee_name: agent.name }, 'assigned');
      } else if (action === 'team' && TEAMS.includes(req.body.team) && req.body.team !== t.team) {
        await pool.query('UPDATE tickets SET team = $1, updated_at = NOW() WHERE id = $2', [req.body.team, t.id]);
        await note(t.id, `Ekip: ${t.team} → ${req.body.team} (toplu)`, req.user);
        log(req, t.id, 'Ekip değişti', t.team, req.body.team);
      }
    }
    res.redirect(back + '&ok=bulk');
  }));
};
