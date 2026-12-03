// SLA (Service Level Agreement) yönetimi

// Çalışma saatleri kontrolü (Hafta içi 09:00-18:00 Türkiye saati)
const WORK_START_HOUR = 9;
const WORK_END_HOUR = 18;

function isWorkingHours(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);

  const get = t => parts.find(p => p.type === t).value;
  const weekend = ['Sat', 'Sun'].includes(get('weekday'));
  const hour = Number(get('hour')) % 24;

  if (weekend) return false;
  return hour >= WORK_START_HOUR && hour < WORK_END_HOUR;
}

// Çalışma dakikası hesapla (sadece çalışma saatleri sayılır)
function calculateWorkingMinutes(startDate, endDate) {
  let current = new Date(startDate);
  const end = new Date(endDate);
  let minutes = 0;

  // Her 15 dakikalık dilimleri kontrol et
  while (current < end) {
    if (isWorkingHours(current)) {
      minutes += 15;
    }
    current = new Date(current.getTime() + 15 * 60 * 1000);
  }

  return Math.floor(minutes);
}

// Belirli bir süre sonrası hedef tarihi hesapla (çalışma saatlerine göre)
function calculateDueDate(startDate, minutes, workHoursOnly = true) {
  if (!workHoursOnly) {
    return new Date(startDate.getTime() + minutes * 60 * 1000);
  }

  let current = new Date(startDate);
  let remainingMinutes = minutes;

  // İlk çalışma saatine ilerle
  while (!isWorkingHours(current) && remainingMinutes > 0) {
    current = new Date(current.getTime() + 15 * 60 * 1000);
  }

  // Çalışma dakikalarını say
  while (remainingMinutes > 0) {
    if (isWorkingHours(current)) {
      remainingMinutes -= 15;
    }
    current = new Date(current.getTime() + 15 * 60 * 1000);
  }

  return current;
}

// Talep için uygun SLA politikasını bul
async function findSLAPolicy(pool, ticket) {
  // Önce öncelik ve kategori eşleşmesine bak
  let result = await pool.query(
    `SELECT * FROM sla_policies
     WHERE priority = $1 AND (category_id = $2 OR category_id IS NULL)
     AND is_active = TRUE
     ORDER BY category_id DESC NULLS LAST
     LIMIT 1`,
    [ticket.priority, ticket.category_id]
  );

  if (result.rows[0]) return result.rows[0];

  // Sadece öncelik eşleşmesi
  result = await pool.query(
    `SELECT * FROM sla_policies
     WHERE priority = $1 AND category_id IS NULL
     AND is_active = TRUE
     LIMIT 1`,
    [ticket.priority]
  );

  if (result.rows[0]) return result.rows[0];

  // Genel SLA
  result = await pool.query(
    `SELECT * FROM sla_policies
     WHERE priority IS NULL AND category_id IS NULL
     AND is_active = TRUE
     LIMIT 1`
  );

  return result.rows[0] || null;
}

// Yeni talep için SLA hedeflerini ayarla
async function setSLATargets(pool, ticketId) {
  const ticketResult = await pool.query('SELECT * FROM tickets WHERE id = $1', [ticketId]);
  const ticket = ticketResult.rows[0];
  if (!ticket) return;

  const policy = await findSLAPolicy(pool, ticket);
  if (!policy) return;

  const createdAt = new Date(ticket.created_at);

  // İlk yanıt hedefi
  if (policy.first_response_minutes) {
    const firstResponseDue = calculateDueDate(
      createdAt,
      policy.first_response_minutes,
      policy.work_hours_only
    );

    // İlk yanıt SLA breach kontrolü için kayıt
    // (Gerçek zamanlı ihlal kontrolü bir background job'da çalışır)
  }

  // Çözüm hedefi
  if (policy.resolution_minutes) {
    const resolutionDue = calculateDueDate(
      createdAt,
      policy.resolution_minutes,
      policy.work_hours_only
    );

    await pool.query(
      'UPDATE tickets SET due_date = $1, sla_breach_at = $2 WHERE id = $3',
      [resolutionDue, resolutionDue, ticketId]
    );
  }
}

// SLA ihlalini kaydet
async function recordSLABreach(pool, ticketId, breachType, expectedAt, actualAt) {
  const breachMinutes = actualAt
    ? Math.floor((new Date(actualAt) - new Date(expectedAt)) / 60000)
    : null;

  const policyResult = await pool.query(
    `SELECT sp.id FROM tickets t
     JOIN sla_policies sp ON (sp.priority = t.priority OR sp.priority IS NULL)
     WHERE t.id = $1 AND sp.is_active = TRUE
     ORDER BY sp.priority DESC NULLS LAST
     LIMIT 1`,
    [ticketId]
  );

  const policyId = policyResult.rows[0]?.id || null;

  await pool.query(
    `INSERT INTO sla_breaches (ticket_id, sla_policy_id, breach_type, expected_at, actual_at, breach_minutes)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [ticketId, policyId, breachType, expectedAt, actualAt, breachMinutes]
  );
}

// İlk yanıt kaydı (SLA için)
async function recordFirstResponse(pool, ticketId) {
  const result = await pool.query(
    'UPDATE tickets SET first_response_at = NOW() WHERE id = $1 AND first_response_at IS NULL RETURNING *',
    [ticketId]
  );

  return result.rows[0] || null;
}

// SLA durumu kontrolü
async function checkSLAStatus(pool, ticketId) {
  const ticket = await pool.query('SELECT * FROM tickets WHERE id = $1', [ticketId]);
  if (!ticket.rows[0]) return null;

  const t = ticket.rows[0];
  const now = new Date();

  const status = {
    is_breached: false,
    breach_in_minutes: null,
    due_date: t.due_date,
    is_at_risk: false // Hedefin %80'ine ulaşıldı mı
  };

  if (t.status === 'Çözüldü') {
    status.is_breached = t.resolved_at && t.due_date && new Date(t.resolved_at) > new Date(t.due_date);
    return status;
  }

  if (t.due_date) {
    const dueDate = new Date(t.due_date);
    if (now > dueDate) {
      status.is_breached = true;
      status.breach_in_minutes = Math.floor((now - dueDate) / 60000);
    } else {
      const remaining = dueDate - now;
      const total = dueDate - new Date(t.created_at);
      if (remaining / total < 0.2) {
        status.is_at_risk = true;
      }
    }
  }

  return status;
}

// Tüm SLA politikalarını getir
async function getAllSLAPolicies(pool) {
  const result = await pool.query(
    `SELECT sp.*, c.name as category_name
     FROM sla_policies sp
     LEFT JOIN categories c ON c.id = sp.category_id
     WHERE sp.is_active = TRUE
     ORDER BY sp.priority DESC, sp.name`
  );
  return result.rows;
}

// SLA istatistikleri
async function getSLAStats(pool, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       COUNT(*) as total_tickets,
       COUNT(CASE WHEN resolved_at IS NOT NULL AND resolved_at <= due_date THEN 1 END) as within_sla,
       COUNT(CASE WHEN resolved_at IS NOT NULL AND resolved_at > due_date THEN 1 END) as breached_sla,
       COUNT(CASE WHEN resolved_at IS NULL AND NOW() > due_date THEN 1 END) as currently_breached
     FROM tickets
     WHERE created_at >= $1 AND created_at <= $2
     AND due_date IS NOT NULL`,
    [startDate, endDate]
  );

  return result.rows[0];
}

module.exports = {
  isWorkingHours,
  calculateWorkingMinutes,
  calculateDueDate,
  findSLAPolicy,
  setSLATargets,
  recordSLABreach,
  recordFirstResponse,
  checkSLAStatus,
  getAllSLAPolicies,
  getSLAStats
};
