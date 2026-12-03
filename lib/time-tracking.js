// Zaman Takibi (Time Tracking) modülü

// Yeni zaman kaydı ekle
async function addTimeEntry(pool, ticketId, userId, minutes, description = null, billable = false) {
  const result = await pool.query(
    `INSERT INTO time_entries (ticket_id, user_id, minutes, description, billable)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [ticketId, userId, minutes, description, billable]
  );

  return result.rows[0];
}

// Talep için zaman kayıtlarını getir
async function getTimeEntriesForTicket(pool, ticketId) {
  const result = await pool.query(
    `SELECT te.*, u.full_name as user_name
     FROM time_entries te
     JOIN users u ON u.id = te.user_id
     WHERE te.ticket_id = $1
     ORDER BY te.created_at DESC`,
    [ticketId]
  );

  return result.rows;
}

// Kullanıcının zaman kayıtlarını getir
async function getTimeEntriesForUser(pool, userId, startDate = null, endDate = null) {
  let query = `SELECT te.*, t.title as ticket_title, t.id as ticket_id
               FROM time_entries te
               JOIN tickets t ON t.id = te.ticket_id
               WHERE te.user_id = $1`;
  const params = [userId];
  let idx = 2;

  if (startDate) {
    params.push(startDate);
    query += ` AND te.created_at >= $${idx}`;
    idx++;
  }

  if (endDate) {
    params.push(endDate);
    query += ` AND te.created_at <= $${idx}`;
    idx++;
  }

  query += ' ORDER BY te.created_at DESC';

  const result = await pool.query(query, params);
  return result.rows;
}

// Zaman kaydı güncelle
async function updateTimeEntry(pool, entryId, userId, data) {
  const updates = [];
  const params = [];
  let idx = 1;

  if (data.minutes !== undefined) {
    updates.push(`minutes = $${idx}`);
    params.push(data.minutes);
    idx++;
  }

  if (data.description !== undefined) {
    updates.push(`description = $${idx}`);
    params.push(data.description);
    idx++;
  }

  if (data.billable !== undefined) {
    updates.push(`billable = $${idx}`);
    params.push(data.billable);
    idx++;
  }

  if (updates.length === 0) {
    throw new Error('Güncellenecek alan belirtilmedi.');
  }

  params.push(entryId, userId);

  const result = await pool.query(
    `UPDATE time_entries SET ${updates.join(', ')}
     WHERE id = $${idx} AND user_id = $${idx + 1}
     RETURNING *`,
    params
  );

  return result.rows[0];
}

// Zaman kaydı sil
async function deleteTimeEntry(pool, entryId, userId) {
  const result = await pool.query(
    'DELETE FROM time_entries WHERE id = $1 AND user_id = $2 RETURNING *',
    [entryId, userId]
  );

  return result.rows[0];
}

// Talep için toplam harcanan zaman
async function getTotalTimeForTicket(pool, ticketId) {
  const result = await pool.query(
    `SELECT
       SUM(minutes) as total_minutes,
       SUM(CASE WHEN billable THEN minutes ELSE 0 END) as billable_minutes,
       COUNT(*) as entry_count
     FROM time_entries
     WHERE ticket_id = $1`,
    [ticketId]
  );

  return result.rows[0];
}

// Kullanıcının toplam harcanan zamanı
async function getTotalTimeForUser(pool, userId, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       SUM(minutes) as total_minutes,
       SUM(CASE WHEN billable THEN minutes ELSE 0 END) as billable_minutes,
       COUNT(DISTINCT ticket_id) as ticket_count,
       COUNT(*) as entry_count
     FROM time_entries
     WHERE user_id = $1
     AND created_at >= $2
     AND created_at <= $3`,
    [userId, startDate, endDate]
  );

  return result.rows[0];
}

// Dakikayı saat:dakika formatına çevir
function formatMinutes(minutes) {
  if (!minutes) return '0 dk';

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) return `${mins} dk`;
  if (mins === 0) return `${hours} sa`;
  return `${hours} sa ${mins} dk`;
}

// Kullanıcıya göre zaman dağılımı (raporlama için)
async function getTimeDistributionByUser(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       u.full_name as user_name,
       u.id as user_id,
       SUM(te.minutes) as total_minutes,
       SUM(CASE WHEN te.billable THEN te.minutes ELSE 0 END) as billable_minutes,
       COUNT(DISTINCT te.ticket_id) as ticket_count
     FROM time_entries te
     JOIN users u ON u.id = te.user_id
     WHERE te.created_at >= $1 AND te.created_at <= $2
     GROUP BY u.id, u.full_name
     ORDER BY total_minutes DESC`,
    [startDate, endDate]
  );

  return result.rows;
}

// Kategoriye göre zaman dağılımı
async function getTimeDistributionByCategory(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       c.name as category_name,
       SUM(te.minutes) as total_minutes,
       COUNT(DISTINCT te.ticket_id) as ticket_count
     FROM time_entries te
     JOIN tickets t ON t.id = te.ticket_id
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE te.created_at >= $1 AND te.created_at <= $2
     GROUP BY c.id, c.name
     ORDER BY total_minutes DESC`,
    [startDate, endDate]
  );

  return result.rows;
}

// Günlük zaman özeti (timesheet)
async function getDailyTimesheet(pool, userId, date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const result = await pool.query(
    `SELECT te.*, t.title as ticket_title, t.id as ticket_id
     FROM time_entries te
     JOIN tickets t ON t.id = te.ticket_id
     WHERE te.user_id = $1
     AND te.created_at >= $2
     AND te.created_at <= $3
     ORDER BY te.created_at`,
    [userId, startOfDay, endOfDay]
  );

  return result.rows;
}

// Haftalık özet
async function getWeeklyTimesheet(pool, userId, weekStart) {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const result = await pool.query(
    `SELECT
       DATE(te.created_at) as day,
       SUM(te.minutes) as total_minutes,
       COUNT(DISTINCT te.ticket_id) as ticket_count
     FROM time_entries te
     WHERE te.user_id = $1
     AND te.created_at >= $2
     AND te.created_at < $3
     GROUP BY DATE(te.created_at)
     ORDER BY day`,
    [userId, weekStart, weekEnd]
  );

  return result.rows;
}

// Zaman kaydı istatistikleri
async function getTimeTrackingStats(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       COUNT(*) as total_entries,
       COUNT(DISTINCT ticket_id) as tickets_tracked,
       COUNT(DISTINCT user_id) as users_tracking,
       SUM(minutes) as total_minutes,
       AVG(minutes) as avg_minutes_per_entry,
       SUM(CASE WHEN billable THEN minutes ELSE 0 END) as billable_minutes
     FROM time_entries
     WHERE created_at >= $1 AND created_at <= $2`,
    [startDate, endDate]
  );

  return result.rows[0];
}

module.exports = {
  addTimeEntry,
  getTimeEntriesForTicket,
  getTimeEntriesForUser,
  updateTimeEntry,
  deleteTimeEntry,
  getTotalTimeForTicket,
  getTotalTimeForUser,
  formatMinutes,
  getTimeDistributionByUser,
  getTimeDistributionByCategory,
  getDailyTimesheet,
  getWeeklyTimesheet,
  getTimeTrackingStats
};
