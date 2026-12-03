// Bilgi Bankası (Knowledge Base) modülü

// Slug oluştur (URL-friendly)
function generateSlug(title) {
  const trMap = {
    'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
    'Ç': 'c', 'Ğ': 'g', 'İ': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u'
  };

  return title
    .split('')
    .map(char => trMap[char] || char)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);
}

// Tüm yayınlanmış makaleleri getir
async function getPublishedArticles(pool, categoryId = null) {
  let query = `SELECT kb.*, u.full_name as author_name, c.name as category_name
               FROM kb_articles kb
               LEFT JOIN users u ON u.id = kb.author_id
               LEFT JOIN categories c ON c.id = kb.category_id
               WHERE kb.is_published = TRUE`;
  const params = [];

  if (categoryId) {
    params.push(categoryId);
    query += ` AND kb.category_id = $${params.length}`;
  }

  query += ' ORDER BY kb.view_count DESC, kb.created_at DESC';

  const result = await pool.query(query, params);
  return result.rows;
}

// Tüm makaleleri getir (IT için - yayınlanmamış dahil)
async function getAllArticles(pool) {
  const result = await pool.query(
    `SELECT kb.*, u.full_name as author_name, c.name as category_name
     FROM kb_articles kb
     LEFT JOIN users u ON u.id = kb.author_id
     LEFT JOIN categories c ON c.id = kb.category_id
     ORDER BY kb.updated_at DESC`
  );
  return result.rows;
}

// Slug ile makale getir
async function getArticleBySlug(pool, slug) {
  const result = await pool.query(
    `SELECT kb.*, u.full_name as author_name, c.name as category_name
     FROM kb_articles kb
     LEFT JOIN users u ON u.id = kb.author_id
     LEFT JOIN categories c ON c.id = kb.category_id
     WHERE kb.slug = $1`,
    [slug]
  );
  return result.rows[0] || null;
}

// ID ile makale getir
async function getArticleById(pool, id) {
  const result = await pool.query(
    `SELECT kb.*, u.full_name as author_name, c.name as category_name
     FROM kb_articles kb
     LEFT JOIN users u ON u.id = kb.author_id
     LEFT JOIN categories c ON c.id = kb.category_id
     WHERE kb.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

// Yeni makale oluştur
async function createArticle(pool, data, userId) {
  const slug = data.slug || generateSlug(data.title);

  // Slug benzersizliğini kontrol et
  const existing = await pool.query('SELECT id FROM kb_articles WHERE slug = $1', [slug]);
  if (existing.rows.length > 0) {
    throw new Error('Bu başlıkla bir makale zaten var. Farklı bir başlık deneyin.');
  }

  const result = await pool.query(
    `INSERT INTO kb_articles (title, slug, category_id, content, excerpt, tags, is_published, author_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [
      data.title,
      slug,
      data.category_id || null,
      data.content,
      data.excerpt || data.content.substring(0, 300),
      data.tags || [],
      data.is_published || false,
      userId
    ]
  );

  return result.rows[0];
}

// Makale güncelle
async function updateArticle(pool, id, data) {
  const updates = [];
  const params = [];
  let idx = 1;

  if (data.title !== undefined) {
    updates.push(`title = $${idx}`);
    params.push(data.title);
    idx++;

    // Başlık değiştiyse slug'ı da güncelle
    if (data.slug === undefined) {
      updates.push(`slug = $${idx}`);
      params.push(generateSlug(data.title));
      idx++;
    }
  }

  if (data.slug !== undefined) {
    updates.push(`slug = $${idx}`);
    params.push(data.slug);
    idx++;
  }

  if (data.category_id !== undefined) {
    updates.push(`category_id = $${idx}`);
    params.push(data.category_id);
    idx++;
  }

  if (data.content !== undefined) {
    updates.push(`content = $${idx}`);
    params.push(data.content);
    idx++;
  }

  if (data.excerpt !== undefined) {
    updates.push(`excerpt = $${idx}`);
    params.push(data.excerpt);
    idx++;
  }

  if (data.tags !== undefined) {
    updates.push(`tags = $${idx}`);
    params.push(data.tags);
    idx++;
  }

  if (data.is_published !== undefined) {
    updates.push(`is_published = $${idx}`);
    params.push(data.is_published);
    idx++;
  }

  if (updates.length === 0) {
    throw new Error('Güncellenecek alan belirtilmedi.');
  }

  updates.push(`updated_at = NOW()`);
  params.push(id);

  const result = await pool.query(
    `UPDATE kb_articles SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
    params
  );

  return result.rows[0];
}

// Makale sil
async function deleteArticle(pool, id) {
  await pool.query('DELETE FROM kb_articles WHERE id = $1', [id]);
  return true;
}

// Görüntülenme sayısını artır
async function incrementViewCount(pool, id) {
  await pool.query(
    'UPDATE kb_articles SET view_count = view_count + 1 WHERE id = $1',
    [id]
  );
}

// Faydalı/faydasız oy ver
async function voteArticle(pool, id, isHelpful) {
  const field = isHelpful ? 'helpful_count' : 'not_helpful_count';
  await pool.query(
    `UPDATE kb_articles SET ${field} = ${field} + 1 WHERE id = $1`,
    [id]
  );
}

// Makale arama (başlık, içerik, etiketler)
async function searchArticles(pool, query) {
  const result = await pool.query(
    `SELECT kb.*, u.full_name as author_name, c.name as category_name
     FROM kb_articles kb
     LEFT JOIN users u ON u.id = kb.author_id
     LEFT JOIN categories c ON c.id = kb.category_id
     WHERE kb.is_published = TRUE
     AND (
       kb.title ILIKE $1 OR
       kb.content ILIKE $1 OR
       kb.excerpt ILIKE $1 OR
       $2 = ANY(kb.tags)
     )
     ORDER BY kb.view_count DESC
     LIMIT 20`,
    [`%${query}%`, query]
  );
  return result.rows;
}

// En popüler makaleler
async function getPopularArticles(pool, limit = 10) {
  const result = await pool.query(
    `SELECT kb.*, u.full_name as author_name, c.name as category_name
     FROM kb_articles kb
     LEFT JOIN users u ON u.id = kb.author_id
     LEFT JOIN categories c ON c.id = kb.category_id
     WHERE kb.is_published = TRUE
     ORDER BY kb.view_count DESC
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

// En çok beğenilen makaleler
async function getMostHelpfulArticles(pool, limit = 10) {
  const result = await pool.query(
    `SELECT kb.*, u.full_name as author_name, c.name as category_name,
            (kb.helpful_count - kb.not_helpful_count) as score
     FROM kb_articles kb
     LEFT JOIN users u ON u.id = kb.author_id
     LEFT JOIN categories c ON c.id = kb.category_id
     WHERE kb.is_published = TRUE
     ORDER BY score DESC, kb.view_count DESC
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

// Makale ile talep ilişkilendir
async function linkArticleToTicket(pool, articleId, ticketId) {
  try {
    await pool.query(
      `INSERT INTO kb_ticket_relations (kb_article_id, ticket_id)
       VALUES ($1, $2)
       ON CONFLICT (kb_article_id, ticket_id) DO NOTHING`,
      [articleId, ticketId]
    );
    return true;
  } catch (err) {
    return false;
  }
}

// Talep için önerilen makaleler (benzer sorunlar)
async function getSuggestedArticles(pool, ticketTitle, ticketDescription) {
  const searchText = `${ticketTitle} ${ticketDescription}`;
  const words = searchText
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 3)
    .slice(0, 5);

  if (words.length === 0) return [];

  const conditions = words.map((_, i) => `kb.content ILIKE $${i + 1}`).join(' OR ');
  const params = words.map(w => `%${w}%`);

  const result = await pool.query(
    `SELECT kb.*, c.name as category_name,
            (kb.helpful_count - kb.not_helpful_count) as score
     FROM kb_articles kb
     LEFT JOIN categories c ON c.id = kb.category_id
     WHERE kb.is_published = TRUE AND (${conditions})
     ORDER BY score DESC, kb.view_count DESC
     LIMIT 5`,
    params
  );

  return result.rows;
}

// İstatistikler
async function getKBStats(pool) {
  const result = await pool.query(
    `SELECT
       COUNT(*) as total_articles,
       COUNT(CASE WHEN is_published THEN 1 END) as published_articles,
       SUM(view_count) as total_views,
       SUM(helpful_count) as total_helpful,
       SUM(not_helpful_count) as total_not_helpful
     FROM kb_articles`
  );
  return result.rows[0];
}

module.exports = {
  generateSlug,
  getPublishedArticles,
  getAllArticles,
  getArticleBySlug,
  getArticleById,
  createArticle,
  updateArticle,
  deleteArticle,
  incrementViewCount,
  voteArticle,
  searchArticles,
  getPopularArticles,
  getMostHelpfulArticles,
  linkArticleToTicket,
  getSuggestedArticles,
  getKBStats
};
