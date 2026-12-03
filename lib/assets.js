// Varlık Yönetimi (Asset Management) modülü

// Tüm varlıkları getir
async function getAllAssets(pool, filters = {}) {
  let query = `SELECT a.*, u.full_name as assigned_to_name
               FROM assets a
               LEFT JOIN users u ON u.id = a.assigned_to
               WHERE 1=1`;
  const params = [];
  let idx = 1;

  if (filters.type) {
    params.push(filters.type);
    query += ` AND a.type = $${idx}`;
    idx++;
  }

  if (filters.status) {
    params.push(filters.status);
    query += ` AND a.status = $${idx}`;
    idx++;
  }

  if (filters.location) {
    params.push(filters.location);
    query += ` AND a.location = $${idx}`;
    idx++;
  }

  if (filters.department) {
    params.push(filters.department);
    query += ` AND a.department = $${idx}`;
    idx++;
  }

  if (filters.assigned_to) {
    params.push(filters.assigned_to);
    query += ` AND a.assigned_to = $${idx}`;
    idx++;
  }

  query += ' ORDER BY a.created_at DESC';

  const result = await pool.query(query, params);
  return result.rows;
}

// ID ile varlık getir
async function getAssetById(pool, id) {
  const result = await pool.query(
    `SELECT a.*, u.full_name as assigned_to_name
     FROM assets a
     LEFT JOIN users u ON u.id = a.assigned_to
     WHERE a.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

// Asset tag ile varlık getir
async function getAssetByTag(pool, assetTag) {
  const result = await pool.query(
    `SELECT a.*, u.full_name as assigned_to_name
     FROM assets a
     LEFT JOIN users u ON u.id = a.assigned_to
     WHERE a.asset_tag = $1`,
    [assetTag]
  );
  return result.rows[0] || null;
}

// Yeni varlık oluştur
async function createAsset(pool, data) {
  const result = await pool.query(
    `INSERT INTO assets (asset_tag, name, type, brand, model, serial_number, purchase_date, warranty_expiry, status, assigned_to, location, department, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
    [
      data.asset_tag,
      data.name,
      data.type,
      data.brand || null,
      data.model || null,
      data.serial_number || null,
      data.purchase_date || null,
      data.warranty_expiry || null,
      data.status || 'Aktif',
      data.assigned_to || null,
      data.location || null,
      data.department || null,
      data.notes || null
    ]
  );
  return result.rows[0];
}

// Varlık güncelle
async function updateAsset(pool, id, data) {
  const updates = [];
  const params = [];
  let idx = 1;

  const fields = ['name', 'type', 'brand', 'model', 'serial_number', 'purchase_date',
                  'warranty_expiry', 'status', 'assigned_to', 'location', 'department', 'notes'];

  fields.forEach(field => {
    if (data[field] !== undefined) {
      updates.push(`${field} = $${idx}`);
      params.push(data[field]);
      idx++;
    }
  });

  if (updates.length === 0) {
    throw new Error('Güncellenecek alan belirtilmedi.');
  }

  updates.push(`updated_at = NOW()`);
  params.push(id);

  const result = await pool.query(
    `UPDATE assets SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
    params
  );

  return result.rows[0];
}

// Varlık sil
async function deleteAsset(pool, id) {
  await pool.query('DELETE FROM assets WHERE id = $1', [id]);
  return true;
}

// Kullanıcıya atanmış varlıklar
async function getAssetsByUser(pool, userId) {
  const result = await pool.query(
    `SELECT a.* FROM assets a WHERE a.assigned_to = $1 ORDER BY a.type, a.name`,
    [userId]
  );
  return result.rows;
}

// Varlık ile talep ilişkilendir
async function linkAssetToTicket(pool, assetId, ticketId) {
  try {
    await pool.query(
      `INSERT INTO asset_tickets (asset_id, ticket_id) VALUES ($1, $2)`,
      [assetId, ticketId]
    );
    return true;
  } catch (err) {
    return false;
  }
}

// Varlığın talep geçmişi
async function getAssetTicketHistory(pool, assetId) {
  const result = await pool.query(
    `SELECT t.*, at.created_at as linked_at
     FROM tickets t
     JOIN asset_tickets at ON at.ticket_id = t.id
     WHERE at.asset_id = $1
     ORDER BY t.created_at DESC`,
    [assetId]
  );
  return result.rows;
}

// Garantisi yakında dolacak varlıklar
async function getAssetsWithExpiringWarranty(pool, daysThreshold = 30) {
  const result = await pool.query(
    `SELECT a.*, u.full_name as assigned_to_name
     FROM assets a
     LEFT JOIN users u ON u.id = a.assigned_to
     WHERE a.warranty_expiry IS NOT NULL
     AND a.warranty_expiry BETWEEN NOW() AND NOW() + INTERVAL '${daysThreshold} days'
     ORDER BY a.warranty_expiry`,
    []
  );
  return result.rows;
}

// Varlık tipleri ve sayıları
async function getAssetTypeStats(pool) {
  const result = await pool.query(
    `SELECT type, COUNT(*) as count,
            COUNT(CASE WHEN status = 'Aktif' THEN 1 END) as active_count
     FROM assets
     GROUP BY type
     ORDER BY count DESC`
  );
  return result.rows;
}

// Varlık durumuna göre sayılar
async function getAssetStatusStats(pool) {
  const result = await pool.query(
    `SELECT status, COUNT(*) as count
     FROM assets
     GROUP BY status
     ORDER BY count DESC`
  );
  return result.rows;
}

// Varlık arama
async function searchAssets(pool, query) {
  const result = await pool.query(
    `SELECT a.*, u.full_name as assigned_to_name
     FROM assets a
     LEFT JOIN users u ON u.id = a.assigned_to
     WHERE a.asset_tag ILIKE $1 OR
           a.name ILIKE $1 OR
           a.serial_number ILIKE $1 OR
           a.brand ILIKE $1 OR
           a.model ILIKE $1
     ORDER BY a.created_at DESC
     LIMIT 20`,
    [`%${query}%`]
  );
  return result.rows;
}

module.exports = {
  getAllAssets,
  getAssetById,
  getAssetByTag,
  createAsset,
  updateAsset,
  deleteAsset,
  getAssetsByUser,
  linkAssetToTicket,
  getAssetTicketHistory,
  getAssetsWithExpiringWarranty,
  getAssetTypeStats,
  getAssetStatusStats,
  searchAssets
};
