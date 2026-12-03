// Gelişmiş Arama ve Toplu İşlemler modülü

// Gelişmiş arama (full-text search)
async function advancedSearch(pool, query, filters = {}) {
  const searchTerms = query.trim().toLowerCase();

  let sql = `
    SELECT DISTINCT t.*,
           a.name as assignee_name,
           c.name as category_name,
           u.full_name as creator_name,
           ts_rank(
             to_tsvector('turkish', t.title || ' ' || t.description),
             plainto_tsquery('turkish', $1)
           ) as relevance
    FROM tickets t
    LEFT JOIN agents a ON a.id = t.assignee_id
    LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN users u ON u.id = t.created_by
    WHERE t.is_deleted = FALSE
  `;

  const params = [searchTerms];
  let idx = 2;

  // Metin araması
  if (searchTerms) {
    sql += ` AND (
      to_tsvector('turkish', t.title || ' ' || t.description) @@ plainto_tsquery('turkish', $1)
      OR t.title ILIKE $${idx}
      OR t.description ILIKE $${idx}
      OR t.requester ILIKE $${idx}
    )`;
    params.push(`%${searchTerms}%`);
    idx++;
  }

  // Filtreler
  if (filters.status && filters.status.length > 0) {
    sql += ` AND t.status = ANY($${idx})`;
    params.push(filters.status);
    idx++;
  }

  if (filters.priority && filters.priority.length > 0) {
    sql += ` AND t.priority = ANY($${idx})`;
    params.push(filters.priority);
    idx++;
  }

  if (filters.category_id) {
    sql += ` AND t.category_id = $${idx}`;
    params.push(filters.category_id);
    idx++;
  }

  if (filters.assignee_id) {
    if (filters.assignee_id === 'unassigned') {
      sql += ' AND t.assignee_id IS NULL';
    } else {
      sql += ` AND t.assignee_id = $${idx}`;
      params.push(filters.assignee_id);
      idx++;
    }
  }

  if (filters.created_by) {
    sql += ` AND t.created_by = $${idx}`;
    params.push(filters.created_by);
    idx++;
  }

  if (filters.department) {
    sql += ` AND t.department = $${idx}`;
    params.push(filters.department);
    idx++;
  }

  if (filters.location) {
    sql += ` AND t.location = $${idx}`;
    params.push(filters.location);
    idx++;
  }

  if (filters.tags && filters.tags.length > 0) {
    sql += ` AND t.tags && $${idx}`;
    params.push(filters.tags);
    idx++;
  }

  if (filters.date_from) {
    sql += ` AND t.created_at >= $${idx}`;
    params.push(filters.date_from);
    idx++;
  }

  if (filters.date_to) {
    sql += ` AND t.created_at <= $${idx}`;
    params.push(filters.date_to);
    idx++;
  }

  if (filters.sla_breached === true) {
    sql += ' AND t.due_date IS NOT NULL AND (t.resolved_at > t.due_date OR (t.resolved_at IS NULL AND NOW() > t.due_date))';
  } else if (filters.sla_breached === false) {
    sql += ' AND (t.due_date IS NULL OR t.resolved_at <= t.due_date)';
  }

  // Sıralama
  const orderBy = filters.sort_by || 'relevance';
  const orderDir = filters.order_dir === 'asc' ? 'ASC' : 'DESC';

  const orderMap = {
    relevance: 'relevance DESC, t.created_at DESC',
    created: `t.created_at ${orderDir}`,
    updated: `t.updated_at ${orderDir}`,
    priority: `CASE t.priority WHEN 'Acil' THEN 1 WHEN 'Yüksek' THEN 2 WHEN 'Normal' THEN 3 ELSE 4 END ${orderDir}`,
    title: `t.title ${orderDir}`
  };

  sql += ` ORDER BY ${orderMap[orderBy] || orderMap.relevance}`;

  // Sayfalama
  const limit = filters.limit || 50;
  const offset = filters.offset || 0;
  sql += ` LIMIT $${idx} OFFSET $${idx + 1}`;
  params.push(limit, offset);

  const result = await pool.query(sql, params);
  return result.rows;
}

// Kayıtlı aramalar
async function saveSearch(pool, userId, searchData) {
  // Kullanıcının kayıtlı aramalarını favorites tablosunda saklayabiliriz
  // Şimdilik basit bir JSON yapısı kullanıyoruz
  const result = await pool.query(
    `INSERT INTO saved_reports (name, description, type, filters, created_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [
      searchData.name,
      searchData.description || 'Kayıtlı arama',
      'search',
      JSON.stringify(searchData.filters),
      userId
    ]
  );
  return result.rows[0];
}

// Toplu durum değişikliği
async function bulkUpdateStatus(pool, ticketIds, newStatus, userId) {
  const result = await pool.query(
    `UPDATE tickets
     SET status = $1,
         updated_at = NOW(),
         resolved_at = CASE WHEN $1 = 'Çözüldü' THEN NOW() ELSE NULL END
     WHERE id = ANY($2) AND is_deleted = FALSE
     RETURNING id, title, status`,
    [newStatus, ticketIds]
  );

  // Audit log kaydet
  for (const ticket of result.rows) {
    await pool.query(
      `INSERT INTO audit_logs (ticket_id, user_id, action, entity_type, entity_id, new_value)
       VALUES ($1, $2, 'bulk_status_change', 'ticket', $1, $3)`,
      [ticket.id, userId, newStatus]
    );
  }

  return result.rows;
}

// Toplu atama
async function bulkAssign(pool, ticketIds, assigneeId, userId) {
  const result = await pool.query(
    `UPDATE tickets
     SET assignee_id = $1, updated_at = NOW()
     WHERE id = ANY($2) AND is_deleted = FALSE
     RETURNING id, title`,
    [assigneeId === 'unassign' ? null : assigneeId, ticketIds]
  );

  // Audit log kaydet
  for (const ticket of result.rows) {
    await pool.query(
      `INSERT INTO audit_logs (ticket_id, user_id, action, entity_type, entity_id, new_value)
       VALUES ($1, $2, 'bulk_assign', 'ticket', $1, $3)`,
      [ticket.id, userId, assigneeId]
    );
  }

  return result.rows;
}

// Toplu öncelik değişikliği
async function bulkUpdatePriority(pool, ticketIds, newPriority, userId) {
  const result = await pool.query(
    `UPDATE tickets
     SET priority = $1, updated_at = NOW()
     WHERE id = ANY($2) AND is_deleted = FALSE
     RETURNING id, title, priority`,
    [newPriority, ticketIds]
  );

  // Audit log kaydet
  for (const ticket of result.rows) {
    await pool.query(
      `INSERT INTO audit_logs (ticket_id, user_id, action, entity_type, entity_id, new_value)
       VALUES ($1, $2, 'bulk_priority_change', 'ticket', $1, $3)`,
      [ticket.id, userId, newPriority]
    );
  }

  return result.rows;
}

// Toplu kategori değişikliği
async function bulkUpdateCategory(pool, ticketIds, categoryId, userId) {
  const result = await pool.query(
    `UPDATE tickets
     SET category_id = $1, updated_at = NOW()
     WHERE id = ANY($2) AND is_deleted = FALSE
     RETURNING id, title`,
    [categoryId, ticketIds]
  );

  // Audit log kaydet
  for (const ticket of result.rows) {
    await pool.query(
      `INSERT INTO audit_logs (ticket_id, user_id, action, entity_type, entity_id, new_value)
       VALUES ($1, $2, 'bulk_category_change', 'ticket', $1, $3)`,
      [ticket.id, userId, categoryId]
    );
  }

  return result.rows;
}

// Toplu etiket ekleme
async function bulkAddTags(pool, ticketIds, tags, userId) {
  const result = await pool.query(
    `UPDATE tickets
     SET tags = array_cat(COALESCE(tags, ARRAY[]::text[]), $1::text[]),
         updated_at = NOW()
     WHERE id = ANY($2) AND is_deleted = FALSE
     RETURNING id, title, tags`,
    [tags, ticketIds]
  );

  // Audit log kaydet
  for (const ticket of result.rows) {
    await pool.query(
      `INSERT INTO audit_logs (ticket_id, user_id, action, entity_type, entity_id, new_value)
       VALUES ($1, $2, 'bulk_add_tags', 'ticket', $1, $3)`,
      [ticket.id, userId, tags.join(', ')]
    );
  }

  return result.rows;
}

// Toplu silme (soft delete)
async function bulkDelete(pool, ticketIds, userId) {
  const result = await pool.query(
    `UPDATE tickets
     SET is_deleted = TRUE,
         deleted_at = NOW(),
         deleted_by = $1
     WHERE id = ANY($2) AND is_deleted = FALSE
     RETURNING id, title`,
    [userId, ticketIds]
  );

  // Audit log kaydet
  for (const ticket of result.rows) {
    await pool.query(
      `INSERT INTO audit_logs (ticket_id, user_id, action, entity_type, entity_id)
       VALUES ($1, $2, 'bulk_delete', 'ticket', $1)`,
      [ticket.id, userId]
    );
  }

  return result.rows;
}

// Toplu geri yükleme (undelete)
async function bulkRestore(pool, ticketIds, userId) {
  const result = await pool.query(
    `UPDATE tickets
     SET is_deleted = FALSE,
         deleted_at = NULL,
         deleted_by = NULL
     WHERE id = ANY($1) AND is_deleted = TRUE
     RETURNING id, title`,
    [ticketIds]
  );

  // Audit log kaydet
  for (const ticket of result.rows) {
    await pool.query(
      `INSERT INTO audit_logs (ticket_id, user_id, action, entity_type, entity_id)
       VALUES ($1, $2, 'bulk_restore', 'ticket', $1)`,
      [ticket.id, userId]
    );
  }

  return result.rows;
}

// Toplu export (CSV/Excel)
async function bulkExport(pool, ticketIds, format = 'csv') {
  const result = await pool.query(
    `SELECT
       t.id,
       t.title,
       t.description,
       t.status,
       t.priority,
       c.name as category,
       t.requester,
       t.department,
       t.location,
       a.name as assignee,
       u.full_name as created_by,
       t.created_at,
       t.updated_at,
       t.resolved_at
     FROM tickets t
     LEFT JOIN categories c ON c.id = t.category_id
     LEFT JOIN agents a ON a.id = t.assignee_id
     LEFT JOIN users u ON u.id = t.created_by
     WHERE t.id = ANY($1)
     ORDER BY t.created_at DESC`,
    [ticketIds]
  );

  return result.rows;
}

// Benzer talepleri bul
async function findSimilarTickets(pool, ticketId, limit = 5) {
  const ticket = await pool.query('SELECT * FROM tickets WHERE id = $1', [ticketId]);
  if (!ticket.rows[0]) return [];

  const t = ticket.rows[0];
  const searchText = `${t.title} ${t.description}`;

  const result = await pool.query(
    `SELECT t.*,
            ts_rank(
              to_tsvector('turkish', t.title || ' ' || t.description),
              to_tsvector('turkish', $1)
            ) as similarity
     FROM tickets t
     WHERE t.id != $2
     AND t.is_deleted = FALSE
     AND to_tsvector('turkish', t.title || ' ' || t.description) @@ to_tsvector('turkish', $1)
     ORDER BY similarity DESC
     LIMIT $3`,
    [searchText, ticketId, limit]
  );

  return result.rows;
}

// Yinelenen talepleri tespit et
async function detectDuplicates(pool, threshold = 0.7) {
  const result = await pool.query(
    `SELECT t1.id as ticket1_id, t1.title as ticket1_title,
            t2.id as ticket2_id, t2.title as ticket2_title,
            similarity(t1.title, t2.title) as title_similarity
     FROM tickets t1
     CROSS JOIN tickets t2
     WHERE t1.id < t2.id
     AND t1.is_deleted = FALSE
     AND t2.is_deleted = FALSE
     AND similarity(t1.title, t2.title) > $1
     ORDER BY title_similarity DESC
     LIMIT 50`,
    [threshold]
  );

  return result.rows;
}

// Hızlı filtreler (sık kullanılan)
const quickFilters = {
  my_open: (userId) => ({
    created_by: userId,
    status: ['Açık', 'İşlemde']
  }),
  my_all: (userId) => ({
    created_by: userId
  }),
  unassigned: () => ({
    assignee_id: 'unassigned',
    status: ['Açık', 'İşlemde']
  }),
  urgent: () => ({
    priority: ['Acil'],
    status: ['Açık', 'İşlemde']
  }),
  overdue: () => ({
    sla_breached: true,
    status: ['Açık', 'İşlemde']
  }),
  recent: () => ({
    date_from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  })
};

module.exports = {
  advancedSearch,
  saveSearch,
  bulkUpdateStatus,
  bulkAssign,
  bulkUpdatePriority,
  bulkUpdateCategory,
  bulkAddTags,
  bulkDelete,
  bulkRestore,
  bulkExport,
  findSimilarTickets,
  detectDuplicates,
  quickFilters
};
