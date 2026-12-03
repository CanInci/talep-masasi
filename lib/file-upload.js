const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Dosya yükleme ayarları
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain', 'text/csv',
  'application/zip', 'application/x-zip-compressed'
];

// Upload klasörünü oluştur
function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

// Güvenli dosya adı oluştur
function generateSafeFilename(originalName) {
  const ext = path.extname(originalName);
  const timestamp = Date.now();
  const random = crypto.randomBytes(8).toString('hex');
  return `${timestamp}-${random}${ext}`;
}

// MIME type kontrolü
function isAllowedMimeType(mimeType) {
  return ALLOWED_MIME_TYPES.includes(mimeType);
}

// Dosya boyutu kontrolü
function isAllowedSize(size) {
  return size <= MAX_FILE_SIZE;
}

// Dosyayı kaydet
async function saveFile(file, ticketId, userId) {
  ensureUploadDir();

  if (!isAllowedMimeType(file.mimetype)) {
    throw new Error('Bu dosya tipi desteklenmiyor.');
  }

  if (!isAllowedSize(file.size)) {
    throw new Error(`Dosya boyutu çok büyük. Maksimum: ${MAX_FILE_SIZE / 1024 / 1024} MB`);
  }

  const safeFilename = generateSafeFilename(file.originalname);
  const ticketDir = path.join(UPLOAD_DIR, `ticket-${ticketId}`);

  if (!fs.existsSync(ticketDir)) {
    fs.mkdirSync(ticketDir, { recursive: true });
  }

  const filePath = path.join(ticketDir, safeFilename);

  // Dosyayı kaydet (buffer veya stream'den)
  if (file.buffer) {
    fs.writeFileSync(filePath, file.buffer);
  } else if (file.path) {
    fs.copyFileSync(file.path, filePath);
    fs.unlinkSync(file.path); // Temp dosyayı sil
  }

  return {
    filename: safeFilename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    fileSize: file.size,
    storagePath: path.relative(UPLOAD_DIR, filePath)
  };
}

// Dosyayı veritabanına kaydet
async function saveAttachment(pool, ticketId, commentId, fileData, userId) {
  const result = await pool.query(
    `INSERT INTO attachments (ticket_id, comment_id, filename, original_name, mime_type, file_size, storage_path, uploaded_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [ticketId, commentId, fileData.filename, fileData.originalName, fileData.mimeType, fileData.fileSize, fileData.storagePath, userId]
  );
  return result.rows[0];
}

// Talep dosyalarını getir
async function getTicketAttachments(pool, ticketId) {
  const result = await pool.query(
    `SELECT a.*, u.full_name as uploader_name
     FROM attachments a
     LEFT JOIN users u ON u.id = a.uploaded_by
     WHERE a.ticket_id = $1
     ORDER BY a.created_at DESC`,
    [ticketId]
  );
  return result.rows;
}

// Dosyayı getir
function getFilePath(storagePath) {
  return path.join(UPLOAD_DIR, storagePath);
}

// Dosyayı sil
async function deleteAttachment(pool, attachmentId, userId, isIT) {
  const result = await pool.query('SELECT * FROM attachments WHERE id = $1', [attachmentId]);
  if (!result.rows[0]) return false;

  const attachment = result.rows[0];

  // Yetki kontrolü: IT veya yükleyen kullanıcı silebilir
  if (!isIT && attachment.uploaded_by !== userId) {
    throw new Error('Bu dosyayı silme yetkiniz yok.');
  }

  const filePath = getFilePath(attachment.storage_path);

  // Dosyayı diskten sil
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  // Veritabanından sil
  await pool.query('DELETE FROM attachments WHERE id = $1', [attachmentId]);

  return true;
}

// İnsan okunabilir dosya boyutu
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Dosya ikonunu belirle
function getFileIcon(mimeType) {
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType.includes('pdf')) return '📄';
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return '📊';
  if (mimeType.includes('word') || mimeType.includes('document')) return '📝';
  if (mimeType.includes('zip')) return '📦';
  if (mimeType.includes('text')) return '📃';
  return '📎';
}

module.exports = {
  UPLOAD_DIR,
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
  saveFile,
  saveAttachment,
  getTicketAttachments,
  getFilePath,
  deleteAttachment,
  formatFileSize,
  getFileIcon,
  ensureUploadDir
};
