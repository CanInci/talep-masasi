// E-posta entegrasyonu modülü
// Not: Gerçek e-posta gönderimi için nodemailer veya benzer bir kütüphane gereklidir

const crypto = require('crypto');

// E-posta için benzersiz message ID oluştur
function generateMessageId(ticketId) {
  const domain = process.env.EMAIL_DOMAIN || 'talepmasasi.local';
  const random = crypto.randomBytes(8).toString('hex');
  return `<ticket-${ticketId}-${random}@${domain}>`;
}

// Thread ID oluştur (aynı talep için tüm e-postalar)
function generateThreadId(ticketId) {
  const domain = process.env.EMAIL_DOMAIN || 'talepmasasi.local';
  return `<thread-${ticketId}@${domain}>`;
}

// E-posta şablonu - Yeni talep bildirimi (IT ekibine)
function getNewTicketEmailTemplate(ticket, ticketCode) {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';

  return {
    subject: `[${ticketCode}] Yeni Talep: ${ticket.title}`,
    text: `
Yeni bir destek talebi oluşturuldu.

Talep No: ${ticketCode}
Konu: ${ticket.title}
Öncelik: ${ticket.priority}
Kategori: ${ticket.category || 'Belirtilmemiş'}
Talep Sahibi: ${ticket.requester}

Açıklama:
${ticket.description}

Talebi görüntülemek için: ${appUrl}/tickets/${ticket.id}
    `.trim(),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <h2 style="color: #0066cc;">Yeni Destek Talebi</h2>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Talep No:</strong> ${ticketCode}</p>
          <p><strong>Konu:</strong> ${ticket.title}</p>
          <p><strong>Öncelik:</strong> <span style="color: ${ticket.priority === 'Acil' ? '#dc3545' : '#6c757d'}">${ticket.priority}</span></p>
          <p><strong>Kategori:</strong> ${ticket.category || 'Belirtilmemiş'}</p>
          <p><strong>Talep Sahibi:</strong> ${ticket.requester}</p>
        </div>
        <div style="margin: 20px 0;">
          <h4>Açıklama:</h4>
          <p style="white-space: pre-line;">${ticket.description}</p>
        </div>
        <div style="margin-top: 30px;">
          <a href="${appUrl}/tickets/${ticket.id}" style="background: #0066cc; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Talebi Görüntüle</a>
        </div>
        <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
        <p style="color: #666; font-size: 12px;">Bu e-posta Ticket Sistemi sistemi tarafından otomatik olarak gönderilmiştir.</p>
      </div>
    `
  };
}

// E-posta şablonu - Durum değişikliği (talep sahibine)
function getStatusChangeEmailTemplate(ticket, ticketCode, oldStatus, newStatus) {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';

  return {
    subject: `[${ticketCode}] Talep Durumu Güncellendi: ${newStatus}`,
    text: `
Talep durumu güncellendi.

Talep No: ${ticketCode}
Konu: ${ticket.title}
Önceki Durum: ${oldStatus}
Yeni Durum: ${newStatus}

Talebi görüntülemek için: ${appUrl}/tickets/${ticket.id}
    `.trim(),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <h2 style="color: #0066cc;">Talep Durumu Güncellendi</h2>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Talep No:</strong> ${ticketCode}</p>
          <p><strong>Konu:</strong> ${ticket.title}</p>
          <p><strong>Önceki Durum:</strong> ${oldStatus}</p>
          <p><strong>Yeni Durum:</strong> <span style="color: #28a745; font-weight: bold;">${newStatus}</span></p>
        </div>
        <div style="margin-top: 30px;">
          <a href="${appUrl}/tickets/${ticket.id}" style="background: #0066cc; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Talebi Görüntüle</a>
        </div>
        <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
        <p style="color: #666; font-size: 12px;">Bu e-posta Ticket Sistemi sistemi tarafından otomatik olarak gönderilmiştir.</p>
      </div>
    `
  };
}

// E-posta şablonu - Yeni yorum (ilgili taraflara)
function getNewCommentEmailTemplate(ticket, ticketCode, comment, commenterName) {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';

  return {
    subject: `[${ticketCode}] Yeni Yorum: ${ticket.title}`,
    text: `
${commenterName} bir yorum ekledi.

Talep No: ${ticketCode}
Konu: ${ticket.title}

Yorum:
${comment}

Talebi görüntülemek için: ${appUrl}/tickets/${ticket.id}
    `.trim(),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <h2 style="color: #0066cc;">Yeni Yorum Eklendi</h2>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Talep No:</strong> ${ticketCode}</p>
          <p><strong>Konu:</strong> ${ticket.title}</p>
          <p><strong>Yorum Ekleyen:</strong> ${commenterName}</p>
        </div>
        <div style="background: #fff; border-left: 4px solid #0066cc; padding: 15px; margin: 20px 0;">
          <p style="white-space: pre-line;">${comment}</p>
        </div>
        <div style="margin-top: 30px;">
          <a href="${appUrl}/tickets/${ticket.id}" style="background: #0066cc; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Talebi Görüntüle</a>
        </div>
        <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
        <p style="color: #666; font-size: 12px;">Bu e-posta Ticket Sistemi sistemi tarafından otomatik olarak gönderilmiştir.</p>
      </div>
    `
  };
}

// E-posta şablonu - Atama bildirimi (atanan kişiye)
function getAssignmentEmailTemplate(ticket, ticketCode, assigneeName) {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';

  return {
    subject: `[${ticketCode}] Size Yeni Talep Atandı: ${ticket.title}`,
    text: `
Size yeni bir talep atandı.

Talep No: ${ticketCode}
Konu: ${ticket.title}
Öncelik: ${ticket.priority}
Talep Sahibi: ${ticket.requester}

Açıklama:
${ticket.description}

Talebi görüntülemek için: ${appUrl}/tickets/${ticket.id}
    `.trim(),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <h2 style="color: #0066cc;">Size Yeni Talep Atandı</h2>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Talep No:</strong> ${ticketCode}</p>
          <p><strong>Konu:</strong> ${ticket.title}</p>
          <p><strong>Öncelik:</strong> <span style="color: ${ticket.priority === 'Acil' ? '#dc3545' : '#6c757d'}">${ticket.priority}</span></p>
          <p><strong>Talep Sahibi:</strong> ${ticket.requester}</p>
        </div>
        <div style="margin: 20px 0;">
          <h4>Açıklama:</h4>
          <p style="white-space: pre-line;">${ticket.description}</p>
        </div>
        <div style="margin-top: 30px;">
          <a href="${appUrl}/tickets/${ticket.id}" style="background: #0066cc; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Talebi Görüntüle</a>
        </div>
        <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
        <p style="color: #666; font-size: 12px;">Bu e-posta Ticket Sistemi sistemi tarafından otomatik olarak gönderilmiştir.</p>
      </div>
    `
  };
}

// E-posta şablonu - SLA uyarısı
function getSLAWarningEmailTemplate(ticket, ticketCode, minutesRemaining) {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  const hours = Math.floor(minutesRemaining / 60);
  const mins = minutesRemaining % 60;
  const timeStr = hours > 0 ? `${hours} saat ${mins} dakika` : `${mins} dakika`;

  return {
    subject: `[${ticketCode}] ⚠️ SLA Uyarısı: ${ticket.title}`,
    text: `
SLA süresi dolmak üzere!

Talep No: ${ticketCode}
Konu: ${ticket.title}
Öncelik: ${ticket.priority}
Kalan Süre: ${timeStr}

Lütfen talebi önceliklendiriniz.

Talebi görüntülemek için: ${appUrl}/tickets/${ticket.id}
    `.trim(),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <h2 style="color: #ff9800;">⚠️ SLA Uyarısı</h2>
        <div style="background: #fff3cd; border-left: 4px solid #ff9800; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Talep No:</strong> ${ticketCode}</p>
          <p><strong>Konu:</strong> ${ticket.title}</p>
          <p><strong>Öncelik:</strong> ${ticket.priority}</p>
          <p><strong>Kalan Süre:</strong> <span style="color: #ff9800; font-weight: bold;">${timeStr}</span></p>
        </div>
        <p style="margin: 20px 0;">Bu talep için belirlenen SLA süresi dolmak üzere. Lütfen önceliklendiriniz.</p>
        <div style="margin-top: 30px;">
          <a href="${appUrl}/tickets/${ticket.id}" style="background: #ff9800; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Talebi Görüntüle</a>
        </div>
        <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
        <p style="color: #666; font-size: 12px;">Bu e-posta Ticket Sistemi sistemi tarafından otomatik olarak gönderilmiştir.</p>
      </div>
    `
  };
}

// E-posta şablonu - Memnuniyet anketi
function getSatisfactionSurveyEmailTemplate(ticket, ticketCode) {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';

  return {
    subject: `[${ticketCode}] Destek Memnuniyet Anketi`,
    text: `
Merhaba,

Talebiniz çözüldü. Hizmetimizden memnun kalıp kalmadığınızı öğrenmek isteriz.

Talep No: ${ticketCode}
Konu: ${ticket.title}

Lütfen aşağıdaki bağlantıyı kullanarak değerlendirmenizi yapın:
${appUrl}/tickets/${ticket.id}/survey

Görüşleriniz bizim için önemlidir.
    `.trim(),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <h2 style="color: #0066cc;">Destek Memnuniyet Anketi</h2>
        <p>Merhaba,</p>
        <p>Talebiniz çözüldü. Hizmetimizden memnun kalıp kalmadığınızı öğrenmek isteriz.</p>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Talep No:</strong> ${ticketCode}</p>
          <p><strong>Konu:</strong> ${ticket.title}</p>
        </div>
        <p>Lütfen destek hizmetimizi değerlendirin:</p>
        <div style="text-align: center; margin: 30px 0;">
          <div style="font-size: 40px; letter-spacing: 10px;">
            ⭐⭐⭐⭐⭐
          </div>
        </div>
        <div style="margin-top: 30px; text-align: center;">
          <a href="${appUrl}/tickets/${ticket.id}/survey" style="background: #0066cc; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Anketi Doldur</a>
        </div>
        <p style="margin-top: 30px; color: #666;">Görüşleriniz bizim için önemlidir ve hizmet kalitemizi artırmamıza yardımcı olur.</p>
        <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
        <p style="color: #666; font-size: 12px;">Bu e-posta Ticket Sistemi sistemi tarafından otomatik olarak gönderilmiştir.</p>
      </div>
    `
  };
}

// E-posta kaydı veritabanına kaydet
async function saveEmailRecord(pool, ticketId, messageId, fromEmail, toEmail, subject) {
  const threadId = generateThreadId(ticketId);

  await pool.query(
    `INSERT INTO email_tickets (ticket_id, message_id, thread_id, from_email, to_email, subject)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (ticket_id) DO UPDATE SET
       message_id = EXCLUDED.message_id`,
    [ticketId, messageId, threadId, fromEmail, toEmail, subject]
  );
}

// Gelen e-postadan talep oluştur (e-posta sunucusu entegrasyonu için)
async function createTicketFromEmail(pool, emailData) {
  // E-posta başlıktan talep bilgilerini çıkar
  const title = emailData.subject.replace(/^(re:|fwd?:)\s*/i, '').trim();
  const description = emailData.body || emailData.text || '';

  const result = await pool.query(
    `INSERT INTO tickets (title, description, category, priority, requester, requester_email, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [
      title,
      description,
      'E-posta', // Varsayılan kategori
      'Normal',
      emailData.from.name || emailData.from.address,
      emailData.from.address,
      null // E-posta üzerinden oluşturuldu, kullanıcı yok
    ]
  );

  const ticket = result.rows[0];

  // E-posta kaydını sakla
  await saveEmailRecord(
    pool,
    ticket.id,
    emailData.messageId,
    emailData.from.address,
    emailData.to[0].address,
    title
  );

  return ticket;
}

module.exports = {
  generateMessageId,
  generateThreadId,
  getNewTicketEmailTemplate,
  getStatusChangeEmailTemplate,
  getNewCommentEmailTemplate,
  getAssignmentEmailTemplate,
  getSLAWarningEmailTemplate,
  getSatisfactionSurveyEmailTemplate,
  saveEmailRecord,
  createTicketFromEmail
};
