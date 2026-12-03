// Denetim Kaydı (Audit Log) modülü

// Audit log kaydı oluştur
async function createAuditLog(pool, data, req = null) {
  const ipAddress = req ? (req.ip || req.connection.remoteAddress) : null;
  const userAgent = req ? req.headers['user-agent'] : null;

  await pool.query(
    `INSERT INTO audit_logs (ticket_id, user_id, action, entity_type, entity_id, old_value, new_value, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      data.ticket_id || null,
      data.user_id || null,
      data.action,
      data.entity_type,
      data.entity_id || null,
      data.old_value || null,
      data.new_value || null,
      ipAddress,
      userAgent
    ]
  );
}

// Talep için audit loglarını getir
async function getTicketAuditLogs(pool, ticketId) {
  const result = await pool.query(
    `SELECT al.*, u.full_name as user_name
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.user_id
     WHERE al.ticket_id = $1
     ORDER BY al.created_at DESC`,
    [ticketId]
  );
  return result.rows;
}

// Kullanıcı için audit loglarını getir
async function getUserAuditLogs(pool, userId, limit = 50) {
  const result = await pool.query(
    `SELECT al.* FROM audit_logs al
     WHERE al.user_id = $1
     ORDER BY al.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

// Tüm audit logları (filtreleme ile)
async function getAuditLogs(pool, filters = {}, limit = 100, offset = 0) {
  let query = `SELECT al.*, u.full_name as user_name
               FROM audit_logs al
               LEFT JOIN users u ON u.id = al.user_id
               WHERE 1=1`;
  const params = [];
  let idx = 1;

  if (filters.user_id) {
    params.push(filters.user_id);
    query += ` AND al.user_id = $${idx}`;
    idx++;
  }

  if (filters.action) {
    params.push(filters.action);
    query += ` AND al.action = $${idx}`;
    idx++;
  }

  if (filters.entity_type) {
    params.push(filters.entity_type);
    query += ` AND al.entity_type = $${idx}`;
    idx++;
  }

  if (filters.start_date) {
    params.push(filters.start_date);
    query += ` AND al.created_at >= $${idx}`;
    idx++;
  }

  if (filters.end_date) {
    params.push(filters.end_date);
    query += ` AND al.created_at <= $${idx}`;
    idx++;
  }

  query += ` ORDER BY al.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`;
  params.push(limit, offset);

  const result = await pool.query(query, params);
  return result.rows;
}

// Audit log istatistikleri
async function getAuditStats(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       action,
       entity_type,
       COUNT(*) as count
     FROM audit_logs
     WHERE created_at >= $1 AND created_at <= $2
     GROUP BY action, entity_type
     ORDER BY count DESC`,
    [startDate, endDate]
  );
  return result.rows;
}

// En aktif kullanıcılar
async function getMostActiveUsers(pool, startDate, endDate, limit = 10) {
  const result = await pool.query(
    `SELECT u.full_name, u.username, COUNT(al.id) as action_count
     FROM audit_logs al
     JOIN users u ON u.id = al.user_id
     WHERE al.created_at >= $1 AND al.created_at <= $2
     GROUP BY u.id, u.full_name, u.username
     ORDER BY action_count DESC
     LIMIT $3`,
    [startDate, endDate, limit]
  );
  return result.rows;
}

module.exports = {
  createAuditLog,
  getTicketAuditLogs,
  getUserAuditLogs,
  getAuditLogs,
  getAuditStats,
  getMostActiveUsers
};
