const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Uploads klasörünü oluştur
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Dosya depolama ayarları
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    // Güvenli dosya adı: timestamp + random + orijinal uzantı
    const ext = path.extname(file.originalname);
    const randomName = crypto.randomBytes(16).toString('hex');
    const timestamp = Date.now();
    cb(null, `${timestamp}-${randomName}${ext}`);
  }
});

// Dosya filtresi (güvenlik)
const fileFilter = (req, file, cb) => {
  // İzin verilen dosya tipleri
  const allowedMimes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'text/csv',
    'text/plain',
    'application/zip',
    'application/x-rar-compressed'
  ];

  // Tehlikeli uzantıları engelle
  const dangerousExts = ['.exe', '.bat', '.cmd', '.sh', '.ps1', '.msi', '.scr', '.vbs', '.js'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (dangerousExts.includes(ext)) {
    return cb(new Error('Bu dosya türü güvenlik nedeniyle yüklenemez'), false);
  }

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Desteklenmeyen dosya türü. İzin verilen: resim, PDF, Word, Excel, CSV, ZIP'), false);
  }
};

// Multer yapılandırması
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB limit
    files: 5 // Aynı anda en fazla 5 dosya
  }
});

// Dosya silme fonksiyonu
function deleteFile(filename) {
  const filePath = path.join(uploadsDir, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return true;
  }
  return false;
}

// Dosya bilgisi alma
function getFileInfo(filename) {
  const filePath = path.join(uploadsDir, filename);
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    return {
      exists: true,
      size: stats.size,
      path: filePath
    };
  }
  return { exists: false };
}

module.exports = {
  upload,
  deleteFile,
  getFileInfo,
  uploadsDir
};
