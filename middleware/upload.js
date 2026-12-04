// Dosya yükleme: dosyalar bellekte alınır ve veritabanına (attachments.data) yazılır.
// Render'ın diski geçicidir (her deploy/yeniden başlatmada silinir); Neon kalıcıdır.
const multer = require('multer');
const path = require('path');

const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE) || 15 * 1024 * 1024; // 15 MB (kısa ekran kaydı sığsın)
const MAX_FILES = 5;

const ALLOWED_MIMES = [
  'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif',
  'application/pdf',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv', 'text/plain', 'application/csv',
  'application/zip', 'application/x-zip-compressed', 'application/x-rar-compressed', 'application/vnd.rar',
  'application/octet-stream', // bazı tarayıcılar .log / .csv dosyalarını böyle gönderir
  // Sesli mesaj ve ekran kaydı
  'audio/webm', 'video/webm', 'audio/mp4', 'video/mp4', 'audio/ogg', 'audio/mpeg', 'audio/x-m4a', 'audio/aac', 'video/quicktime'
];
const ALLOWED_EXTS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic', '.heif', '.pdf', '.doc', '.docx',
  '.xls', '.xlsx', '.csv', '.txt', '.log', '.zip', '.rar', '.webm', '.mp4', '.m4a', '.ogg', '.mp3', '.mov'];

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTS.includes(ext) || !ALLOWED_MIMES.includes(file.mimetype)) {
    return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', `${file.originalname}: desteklenmeyen dosya türü`));
  }
  cb(null, true);
}

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES }
});

// Multer hatalarını kullanıcı dostu Türkçe mesaja çevir
function uploadError(err) {
  if (!err) return null;
  if (err.code === 'LIMIT_FILE_SIZE') return `Dosya çok büyük (en fazla ${MAX_FILE_SIZE / 1024 / 1024} MB).`;
  if (err.code === 'LIMIT_FILE_COUNT') return `En fazla ${MAX_FILES} dosya yüklenebilir.`;
  if (err.code === 'LIMIT_UNEXPECTED_FILE') return err.field && err.field.includes(':') ? err.field : 'Desteklenmeyen dosya türü.';
  return 'Dosya yüklenemedi.';
}

// Hata durumunda isteği düşürmeden req.uploadError alanına yazar
function acceptFiles(field = 'attachments') {
  const mw = upload.array(field, MAX_FILES);
  return (req, res, next) => mw(req, res, err => {
    req.uploadError = uploadError(err);
    if (!req.files) req.files = [];
    next();
  });
}

// Türkçe dosya adlarını düzgün çöz (multer latin1 olarak okur)
function originalName(file) {
  try { return Buffer.from(file.originalname, 'latin1').toString('utf8'); } catch (e) { return file.originalname; }
}

async function saveFiles(pool, files, { ticketId, commentId = null, userId }) {
  const saved = [];
  for (const f of files || []) {
    const name = originalName(f).slice(0, 250);
    const r = await pool.query(
      `INSERT INTO attachments (ticket_id, comment_id, filename, original_name, mime_type, file_size, storage_path, data, uploaded_by)
       VALUES ($1,$2,$3,$4,$5,$6,'db',$7,$8)
       RETURNING id, ticket_id, comment_id, original_name, mime_type, file_size, created_at`,
      [ticketId, commentId, name, name, f.mimetype, f.size, f.buffer, userId]);
    saved.push(r.rows[0]);
  }
  return saved;
}

module.exports = { upload, acceptFiles, saveFiles, uploadError, MAX_FILE_SIZE, MAX_FILES };
