// Hazır yanıtlar (Canned Responses) modülü

// Tüm hazır yanıtları getir
async function getAllCannedResponses(pool, category = null) {
  let query = 'SELECT * FROM canned_responses';
  const params = [];

  if (category) {
    query += ' WHERE category = $1';
    params.push(category);
  }

  query += ' ORDER BY usage_count DESC, title';

  const result = await pool.query(query, params);
  return result.rows;
}

// Shortcut ile hazır yanıt bul
async function getCannedResponseByShortcut(pool, shortcut) {
  const result = await pool.query(
    'SELECT * FROM canned_responses WHERE shortcut = $1',
    [shortcut.toLowerCase()]
  );
  return result.rows[0] || null;
}

// ID ile hazır yanıt getir
async function getCannedResponseById(pool, id) {
  const result = await pool.query(
    'SELECT * FROM canned_responses WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

// Yeni hazır yanıt oluştur
async function createCannedResponse(pool, data, userId) {
  const result = await pool.query(
    `INSERT INTO canned_responses (title, category, body, shortcut, created_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [data.title, data.category || null, data.body, data.shortcut || null, userId]
  );
  return result.rows[0];
}

// Hazır yanıt güncelle
async function updateCannedResponse(pool, id, data) {
  const result = await pool.query(
    `UPDATE canned_responses
     SET title = COALESCE($1, title),
         category = COALESCE($2, category),
         body = COALESCE($3, body),
         shortcut = COALESCE($4, shortcut),
         updated_at = NOW()
     WHERE id = $5 RETURNING *`,
    [data.title, data.category, data.body, data.shortcut, id]
  );
  return result.rows[0];
}

// Hazır yanıtı sil
async function deleteCannedResponse(pool, id) {
  await pool.query('DELETE FROM canned_responses WHERE id = $1', [id]);
  return true;
}

// Kullanım sayısını artır
async function incrementUsageCount(pool, id) {
  await pool.query(
    'UPDATE canned_responses SET usage_count = usage_count + 1 WHERE id = $1',
    [id]
  );
}

// Kategorilere göre grupla
async function getCannedResponsesByCategory(pool) {
  const result = await pool.query(
    `SELECT category, COUNT(*) as count
     FROM canned_responses
     GROUP BY category
     ORDER BY category`
  );
  return result.rows;
}

// Arama (başlık veya body içinde)
async function searchCannedResponses(pool, query) {
  const result = await pool.query(
    `SELECT * FROM canned_responses
     WHERE title ILIKE $1 OR body ILIKE $1 OR shortcut ILIKE $1
     ORDER BY usage_count DESC
     LIMIT 10`,
    [`%${query}%`]
  );
  return result.rows;
}

module.exports = {
  getAllCannedResponses,
  getCannedResponseByShortcut,
  getCannedResponseById,
  createCannedResponse,
  updateCannedResponse,
  deleteCannedResponse,
  incrementUsageCount,
  getCannedResponsesByCategory,
  searchCannedResponses
};
