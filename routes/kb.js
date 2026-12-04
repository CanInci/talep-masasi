// Self-servis Bilgi Bankası sayfaları (sunucu tarafında çizilir)
module.exports = function kbRoutes(app, ctx) {
  const { pool, wrap, requireIT, isAgent, kb, markdown, clean, categoryTree, MESSAGES } = ctx;

  const LIST_SQL = `SELECT kb.id, kb.title, kb.slug, kb.excerpt, kb.view_count, kb.helpful_count, kb.not_helpful_count,
                           kb.is_published, kb.updated_at, c.name AS category_name, u.full_name AS author_name
                    FROM kb_articles kb
                    LEFT JOIN categories c ON c.id = kb.category_id
                    LEFT JOIN users u ON u.id = kb.author_id`;

  app.get('/kb', wrap(async (req, res) => {
    const agent = isAgent(req.user);
    const q = clean(req.query.q, 80);
    const category = /^\d+$/.test(req.query.category || '') ? Number(req.query.category) : null;
    const pub = agent ? 'TRUE' : 'kb.is_published = TRUE';
    let results = null;
    if (q || category) {
      const params = [], where = [pub];
      if (q) {
        params.push('%' + q + '%');
        where.push(`(kb.title ILIKE $${params.length} OR kb.content ILIKE $${params.length} OR COALESCE(kb.excerpt,'') ILIKE $${params.length}
                    OR array_to_string(kb.tags, ' ') ILIKE $${params.length})`);
      }
      if (category) { params.push(category); where.push(`kb.category_id = $${params.length}`); }
      results = (await pool.query(`${LIST_SQL} WHERE ${where.join(' AND ')} ORDER BY kb.view_count DESC LIMIT 50`, params)).rows;
      // Tam ifade bulunamazsa kelime bazlı öneriye düş
      if (q && !results.length) {
        const ids = (await app.locals.suggestArticles(q, 10)).map(a => a.id);
        if (ids.length) results = (await pool.query(`${LIST_SQL} WHERE kb.id = ANY($1::int[])`, [ids])).rows;
      }
    }
    const popular = (await pool.query(`${LIST_SQL} WHERE kb.is_published = TRUE ORDER BY kb.view_count DESC LIMIT 5`)).rows;
    const helpful = (await pool.query(`${LIST_SQL} WHERE kb.is_published = TRUE
      ORDER BY (kb.helpful_count - kb.not_helpful_count) DESC, kb.view_count DESC LIMIT 5`)).rows;
    const recent = (await pool.query(`${LIST_SQL} WHERE ${pub} ORDER BY kb.updated_at DESC LIMIT 5`)).rows;
    const cats = (await pool.query(
      `SELECT c.id, c.name, c.icon, COUNT(kb.id) AS n FROM categories c
       JOIN kb_articles kb ON kb.category_id = c.id AND ${pub}
       WHERE c.parent_id IS NULL GROUP BY c.id ORDER BY c.sort_order, c.name`)).rows;
    const drafts = agent ? (await pool.query(`${LIST_SQL} WHERE kb.is_published = FALSE ORDER BY kb.updated_at DESC`)).rows : [];
    const stats = agent ? await kb.getKBStats(pool) : null;
    res.render('kb-home', {
      q, category, results, popular, helpful, recent, cats, drafts, stats,
      categoryName: category ? ((cats.find(c => c.id === category) || {}).name || '') : '',
      msg: MESSAGES[req.query.ok] || null
    });
  }));

  // Eski bağlantılar
  app.get('/kb/search', (req, res) => res.redirect('/kb?q=' + encodeURIComponent(req.query.q || '')));
  app.get('/kb/category/:id', (req, res) => res.redirect('/kb?category=' + encodeURIComponent(req.params.id)));

  const formData = body => ({
    title: clean(body.title, 200),
    category_id: /^\d+$/.test(body.category_id || '') ? Number(body.category_id) : null,
    excerpt: clean(body.excerpt, 300),
    content: clean(body.content, 50000),
    tags: clean(body.tags, 300).split(',').map(s => s.trim()).filter(Boolean).slice(0, 10),
    is_published: body.is_published === 'on' || body.is_published === 'true'
  });
  const check = d => {
    const e = {};
    if (d.title.length < 5) e.title = 'Başlık en az 5 karakter olmalı.';
    if (d.content.length < 20) e.content = 'İçerik en az 20 karakter olmalı.';
    return e;
  };

  app.get('/kb/new', requireIT, wrap(async (req, res) => {
    res.render('kb-edit', { a: { is_published: true, tags: [] }, errors: {}, cats: await categoryTree() });
  }));

  app.post('/kb', requireIT, wrap(async (req, res) => {
    const d = formData(req.body);
    const errors = check(d);
    if (!Object.keys(errors).length) {
      try {
        const a = await kb.createArticle(pool, { ...d, excerpt: d.excerpt || d.content.replace(/[#*`>-]/g, '').slice(0, 280) }, req.user.id);
        return res.redirect('/kb/' + a.slug + '?ok=kbsaved');
      } catch (e) { errors.title = e.message; }
    }
    res.status(400).render('kb-edit', { a: d, errors, cats: await categoryTree() });
  }));

  const findArticle = async (slug, user) => {
    const r = await pool.query(
      `SELECT kb.*, c.name AS category_name, u.full_name AS author_name FROM kb_articles kb
       LEFT JOIN categories c ON c.id = kb.category_id LEFT JOIN users u ON u.id = kb.author_id
       WHERE kb.slug = $1`, [slug]);
    const a = r.rows[0];
    return a && (a.is_published || isAgent(user)) ? a : null;
  };

  app.get('/kb/:slug', wrap(async (req, res, next) => {
    const a = await findArticle(req.params.slug, req.user);
    if (!a) return next();
    await kb.incrementViewCount(pool, a.id);
    const related = a.category_id ? (await pool.query(
      `SELECT title, slug FROM kb_articles WHERE category_id = $1 AND id <> $2 AND is_published = TRUE
       ORDER BY view_count DESC LIMIT 4`, [a.category_id, a.id])).rows : [];
    res.render('kb-article', { a, html: markdown.render(a.content), related, msg: MESSAGES[req.query.ok] || null,
      voted: req.query.ok === 'voted' });
  }));

  app.post('/kb/:slug/vote', wrap(async (req, res, next) => {
    const a = await findArticle(req.params.slug, req.user);
    if (!a) return next();
    await kb.voteArticle(pool, a.id, req.body.helpful === 'yes');
    res.redirect('/kb/' + a.slug + '?ok=voted');
  }));

  app.get('/kb/:slug/edit', requireIT, wrap(async (req, res, next) => {
    const a = await findArticle(req.params.slug, req.user);
    if (!a) return next();
    res.render('kb-edit', { a, errors: {}, cats: await categoryTree() });
  }));

  app.post('/kb/:slug/edit', requireIT, wrap(async (req, res, next) => {
    const a = await findArticle(req.params.slug, req.user);
    if (!a) return next();
    const d = formData(req.body);
    const errors = check(d);
    if (Object.keys(errors).length) {
      return res.status(400).render('kb-edit', { a: { ...a, ...d }, errors, cats: await categoryTree() });
    }
    await kb.updateArticle(pool, a.id, { ...d, slug: a.slug, excerpt: d.excerpt || d.content.replace(/[#*`>-]/g, '').slice(0, 280) });
    res.redirect('/kb/' + a.slug + '?ok=kbsaved');
  }));

  app.post('/kb/:slug/delete', requireIT, wrap(async (req, res, next) => {
    const a = await findArticle(req.params.slug, req.user);
    if (!a) return next();
    await kb.deleteArticle(pool, a.id);
    res.redirect('/kb?ok=kbdeleted');
  }));
};
