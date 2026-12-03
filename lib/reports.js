// Raporlama ve Analitik modülü

// Temel istatistikler (dashboard için)
async function getBasicStats(pool, startDate, endDate, filters = {}) {
  let whereClause = 'WHERE t.created_at >= $1 AND t.created_at <= $2';
  const params = [startDate, endDate];
  let idx = 3;

  if (filters.department) {
    params.push(filters.department);
    whereClause += ` AND t.department = $${idx}`;
    idx++;
  }

  if (filters.location) {
    params.push(filters.location);
    whereClause += ` AND t.location = $${idx}`;
    idx++;
  }

  const result = await pool.query(
    `SELECT
       COUNT(*) as total_tickets,
       COUNT(CASE WHEN t.status = 'Açık' THEN 1 END) as open_tickets,
       COUNT(CASE WHEN t.status = 'İşlemde' THEN 1 END) as in_progress_tickets,
       COUNT(CASE WHEN t.status = 'Çözüldü' THEN 1 END) as resolved_tickets,
       COUNT(CASE WHEN t.priority = 'Acil' THEN 1 END) as urgent_tickets,
       COUNT(CASE WHEN t.assignee_id IS NULL THEN 1 END) as unassigned_tickets,
       AVG(CASE
         WHEN t.resolved_at IS NOT NULL
         THEN EXTRACT(EPOCH FROM (t.resolved_at - t.created_at)) / 60
       END) as avg_resolution_minutes
     FROM tickets t
     ${whereClause}`,
    params
  );

  return result.rows[0];
}

// Kategori bazlı istatistikler
async function getStatsByCategory(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       c.name as category,
       COUNT(t.id) as ticket_count,
       COUNT(CASE WHEN t.status = 'Çözüldü' THEN 1 END) as resolved_count,
       AVG(CASE
         WHEN t.resolved_at IS NOT NULL
         THEN EXTRACT(EPOCH FROM (t.resolved_at - t.created_at)) / 60
       END) as avg_resolution_minutes
     FROM tickets t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.created_at >= $1 AND t.created_at <= $2
     GROUP BY c.id, c.name
     ORDER BY ticket_count DESC`,
    [startDate, endDate]
  );

  return result.rows;
}

// Agent performans raporu
async function getAgentPerformance(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       a.name as agent_name,
       COUNT(t.id) as assigned_tickets,
       COUNT(CASE WHEN t.status = 'Çözüldü' THEN 1 END) as resolved_tickets,
       COUNT(CASE WHEN t.status = 'Çözüldü' AND t.resolved_at <= t.due_date THEN 1 END) as within_sla,
       AVG(CASE
         WHEN t.resolved_at IS NOT NULL
         THEN EXTRACT(EPOCH FROM (t.resolved_at - t.created_at)) / 60
       END) as avg_resolution_minutes,
       COUNT(CASE WHEN t.first_response_at IS NOT NULL THEN 1 END) as responded_tickets,
       AVG(CASE
         WHEN t.first_response_at IS NOT NULL
         THEN EXTRACT(EPOCH FROM (t.first_response_at - t.created_at)) / 60
       END) as avg_first_response_minutes
     FROM agents a
     LEFT JOIN tickets t ON t.assignee_id = a.id
       AND t.created_at >= $1 AND t.created_at <= $2
     WHERE a.is_active = TRUE
     GROUP BY a.id, a.name
     ORDER BY assigned_tickets DESC`,
    [startDate, endDate]
  );

  return result.rows;
}

// Öncelik bazlı dağılım
async function getStatsByPriority(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       priority,
       COUNT(*) as count,
       COUNT(CASE WHEN status = 'Çözüldü' THEN 1 END) as resolved_count,
       AVG(CASE
         WHEN resolved_at IS NOT NULL
         THEN EXTRACT(EPOCH FROM (resolved_at - created_at)) / 60
       END) as avg_resolution_minutes
     FROM tickets
     WHERE created_at >= $1 AND created_at <= $2
     GROUP BY priority
     ORDER BY
       CASE priority
         WHEN 'Acil' THEN 1
         WHEN 'Yüksek' THEN 2
         WHEN 'Normal' THEN 3
         WHEN 'Düşük' THEN 4
       END`,
    [startDate, endDate]
  );

  return result.rows;
}

// Günlük/haftalık/aylık trend
async function getTicketTrend(pool, startDate, endDate, groupBy = 'day') {
  const dateFormat = {
    day: 'YYYY-MM-DD',
    week: 'IYYY-IW',
    month: 'YYYY-MM'
  }[groupBy] || 'YYYY-MM-DD';

  const result = await pool.query(
    `SELECT
       TO_CHAR(created_at, '${dateFormat}') as period,
       COUNT(*) as created_count,
       COUNT(CASE WHEN status = 'Çözüldü' THEN 1 END) as resolved_count
     FROM tickets
     WHERE created_at >= $1 AND created_at <= $2
     GROUP BY period
     ORDER BY period`,
    [startDate, endDate]
  );

  return result.rows;
}

// Departman bazlı istatistikler
async function getStatsByDepartment(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       department,
       COUNT(*) as ticket_count,
       COUNT(CASE WHEN status = 'Çözüldü' THEN 1 END) as resolved_count,
       AVG(CASE
         WHEN resolved_at IS NOT NULL
         THEN EXTRACT(EPOCH FROM (resolved_at - created_at)) / 60
       END) as avg_resolution_minutes
     FROM tickets
     WHERE created_at >= $1 AND created_at <= $2
     AND department IS NOT NULL
     GROUP BY department
     ORDER BY ticket_count DESC`,
    [startDate, endDate]
  );

  return result.rows;
}

// Lokasyon bazlı istatistikler
async function getStatsByLocation(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       location,
       COUNT(*) as ticket_count,
       COUNT(CASE WHEN status = 'Çözüldü' THEN 1 END) as resolved_count,
       AVG(CASE
         WHEN resolved_at IS NOT NULL
         THEN EXTRACT(EPOCH FROM (resolved_at - created_at)) / 60
       END) as avg_resolution_minutes
     FROM tickets
     WHERE created_at >= $1 AND created_at <= $2
     AND location IS NOT NULL
     GROUP BY location
     ORDER BY ticket_count DESC`,
    [startDate, endDate]
  );

  return result.rows;
}

// En sık karşılaşılan sorunlar (başlık/açıklama benzerliği)
async function getTopIssues(pool, startDate, endDate, limit = 10) {
  const result = await pool.query(
    `SELECT
       title,
       category,
       COUNT(*) as occurrence_count,
       COUNT(CASE WHEN status = 'Çözüldü' THEN 1 END) as resolved_count
     FROM tickets
     WHERE created_at >= $1 AND created_at <= $2
     GROUP BY title, category
     HAVING COUNT(*) > 1
     ORDER BY occurrence_count DESC
     LIMIT $3`,
    [startDate, endDate, limit]
  );

  return result.rows;
}

// SLA uyum raporu
async function getSLAComplianceReport(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       COUNT(*) as total_tickets_with_sla,
       COUNT(CASE WHEN resolved_at IS NOT NULL AND resolved_at <= due_date THEN 1 END) as within_sla,
       COUNT(CASE WHEN resolved_at IS NOT NULL AND resolved_at > due_date THEN 1 END) as breached_sla,
       COUNT(CASE WHEN resolved_at IS NULL AND NOW() > due_date THEN 1 END) as currently_breached,
       ROUND(
         COUNT(CASE WHEN resolved_at IS NOT NULL AND resolved_at <= due_date THEN 1 END)::NUMERIC /
         NULLIF(COUNT(CASE WHEN resolved_at IS NOT NULL THEN 1 END), 0) * 100,
         2
       ) as sla_compliance_rate
     FROM tickets
     WHERE created_at >= $1 AND created_at <= $2
     AND due_date IS NOT NULL`,
    [startDate, endDate]
  );

  return result.rows[0];
}

// Kullanıcı memnuniyeti raporu
async function getSatisfactionReport(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       COUNT(*) as total_surveys,
       AVG(rating) as avg_rating,
       COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
       COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
       COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
       COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
       COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
     FROM satisfaction_surveys ss
     JOIN tickets t ON t.id = ss.ticket_id
     WHERE t.resolved_at >= $1 AND t.resolved_at <= $2`,
    [startDate, endDate]
  );

  return result.rows[0];
}

// Zaman takibi raporu
async function getTimeTrackingReport(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       u.full_name as user_name,
       SUM(te.minutes) as total_minutes,
       COUNT(DISTINCT te.ticket_id) as tickets_worked,
       SUM(CASE WHEN te.billable THEN te.minutes ELSE 0 END) as billable_minutes
     FROM time_entries te
     JOIN users u ON u.id = te.user_id
     WHERE te.created_at >= $1 AND te.created_at <= $2
     GROUP BY u.id, u.full_name
     ORDER BY total_minutes DESC`,
    [startDate, endDate]
  );

  return result.rows;
}

// Rapor kaydet
async function saveReport(pool, reportData, userId) {
  const result = await pool.query(
    `INSERT INTO saved_reports (name, description, type, filters, schedule, recipients, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [
      reportData.name,
      reportData.description || null,
      reportData.type,
      JSON.stringify(reportData.filters || {}),
      reportData.schedule || null,
      reportData.recipients || [],
      userId
    ]
  );

  return result.rows[0];
}

// Kayıtlı raporları getir
async function getSavedReports(pool, userId = null) {
  let query = 'SELECT * FROM saved_reports';
  const params = [];

  if (userId) {
    query += ' WHERE created_by = $1';
    params.push(userId);
  }

  query += ' ORDER BY created_at DESC';

  const result = await pool.query(query, params);
  return result.rows;
}

// Rapor çalıştır
async function executeReport(pool, reportId) {
  const report = await pool.query('SELECT * FROM saved_reports WHERE id = $1', [reportId]);
  if (!report.rows[0]) throw new Error('Rapor bulunamadı');

  const r = report.rows[0];
  const filters = typeof r.filters === 'string' ? JSON.parse(r.filters) : r.filters;

  // Rapor tipine göre ilgili fonksiyonu çağır
  switch (r.type) {
    case 'tickets':
      return getBasicStats(pool, filters.startDate, filters.endDate, filters);
    case 'sla':
      return getSLAComplianceReport(pool, filters.startDate, filters.endDate);
    case 'performance':
      return getAgentPerformance(pool, filters.startDate, filters.endDate);
    case 'satisfaction':
      return getSatisfactionReport(pool, filters.startDate, filters.endDate);
    default:
      throw new Error('Bilinmeyen rapor tipi');
  }
}

// CSV export için formatla
function formatReportAsCSV(data, columns) {
  const headers = columns.join(',');
  const rows = data.map(row =>
    columns.map(col => {
      const value = row[col];
      if (value === null || value === undefined) return '';
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }).join(',')
  );

  return [headers, ...rows].join('\n');
}

module.exports = {
  getBasicStats,
  getStatsByCategory,
  getAgentPerformance,
  getStatsByPriority,
  getTicketTrend,
  getStatsByDepartment,
  getStatsByLocation,
  getTopIssues,
  getSLAComplianceReport,
  getSatisfactionReport,
  getTimeTrackingReport,
  saveReport,
  getSavedReports,
  executeReport,
  formatReportAsCSV
};
