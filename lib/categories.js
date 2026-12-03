// Kategori yönetimi modülü

// Tüm ana kategorileri getir
async function getMainCategories(pool) {
  const result = await pool.query(
    `SELECT * FROM categories
     WHERE parent_id IS NULL AND is_active = TRUE
     ORDER BY sort_order, name`
  );
  return result.rows;
}

// Belirli bir kategorinin alt kategorilerini getir
async function getSubcategories(pool, parentId) {
  const result = await pool.query(
    `SELECT * FROM categories
     WHERE parent_id = $1 AND is_active = TRUE
     ORDER BY sort_order, name`,
    [parentId]
  );
  return result.rows;
}

// Kategori ID'den kategori bilgisi
async function getCategoryById(pool, categoryId) {
  const result = await pool.query(
    'SELECT * FROM categories WHERE id = $1',
    [categoryId]
  );
  return result.rows[0] || null;
}

// Hiyerarşik kategori ağacı (ana + altlar)
async function getCategoryTree(pool) {
  const mainCategories = await getMainCategories(pool);

  const tree = await Promise.all(mainCategories.map(async (main) => {
    const subcategories = await getSubcategories(pool, main.id);
    return {
      ...main,
      subcategories
    };
  }));

  return tree;
}

// Kategori özel alanlarını getir
async function getCategoryFields(pool, categoryId) {
  const result = await pool.query(
    `SELECT * FROM category_fields
     WHERE category_id = $1
     ORDER BY sort_order, field_name`,
    [categoryId]
  );
  return result.rows;
}

// Kategori ve üst kategorisinin tam yolunu getir
async function getCategoryPath(pool, categoryId) {
  const category = await getCategoryById(pool, categoryId);
  if (!category) return null;

  if (!category.parent_id) {
    return category.name;
  }

  const parent = await getCategoryById(pool, category.parent_id);
  return parent ? `${parent.name} > ${category.name}` : category.name;
}

// Yeni kategori oluştur (IT yetkisi gerekir)
async function createCategory(pool, data) {
  const result = await pool.query(
    `INSERT INTO categories (name, parent_id, description, icon, sort_order)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [data.name, data.parent_id || null, data.description || null, data.icon || null, data.sort_order || 0]
  );
  return result.rows[0];
}

// Kategori güncelle
async function updateCategory(pool, categoryId, data) {
  const result = await pool.query(
    `UPDATE categories
     SET name = COALESCE($1, name),
         description = COALESCE($2, description),
         icon = COALESCE($3, icon),
         sort_order = COALESCE($4, sort_order),
         is_active = COALESCE($5, is_active)
     WHERE id = $6 RETURNING *`,
    [data.name, data.description, data.icon, data.sort_order, data.is_active, categoryId]
  );
  return result.rows[0];
}

// Kategori sil (soft delete)
async function deleteCategory(pool, categoryId) {
  const result = await pool.query(
    'UPDATE categories SET is_active = FALSE WHERE id = $1 RETURNING *',
    [categoryId]
  );
  return result.rows[0];
}

// Özel alan ekle
async function addCategoryField(pool, categoryId, fieldData) {
  const result = await pool.query(
    `INSERT INTO category_fields (category_id, field_name, field_label, field_type, field_options, is_required, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [categoryId, fieldData.field_name, fieldData.field_label, fieldData.field_type,
     fieldData.field_options || null, fieldData.is_required || false, fieldData.sort_order || 0]
  );
  return result.rows[0];
}

// Özel alanı sil
async function deleteCategoryField(pool, fieldId) {
  await pool.query('DELETE FROM category_fields WHERE id = $1', [fieldId]);
  return true;
}

module.exports = {
  getMainCategories,
  getSubcategories,
  getCategoryById,
  getCategoryTree,
  getCategoryFields,
  getCategoryPath,
  createCategory,
  updateCategory,
  deleteCategory,
  addCategoryField,
  deleteCategoryField
};
