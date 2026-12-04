// Webhook ve Entegrasyonlar modülü

const https = require('https');
const http = require('http');

// Webhook gönder
async function sendWebhook(url, payload, headers = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const protocol = urlObj.protocol === 'https:' ? https : http;

    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'TicketSistemi/1.0',
        ...headers
      }
    };

    const req = protocol.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ status: res.statusCode, data });
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
        }
      });
    });

    req.setTimeout(8000, () => req.destroy(new Error('Zaman aşımı')));
    req.on('error', (err) => reject(err));
    req.write(JSON.stringify(payload));
    req.end();
  });
}

// Microsoft Teams webhook
async function sendTeamsNotification(webhookUrl, ticket, event) {
  const colorMap = {
    'Acil': 'FF0000',
    'Yüksek': 'FF6600',
    'Orta': '0078D4',
    'Düşük': '5C5C5C'
  };

  const eventTitles = {
    'ticket_created': '🎫 Yeni Talep Oluşturuldu',
    'ticket_updated': '📝 Talep Güncellendi',
    'status_changed': '🔄 Durum Değişti',
    'assigned': '👤 Sorumlu Atandı',
    'comment_added': '💬 Yeni Yorum Eklendi',
    'sla_warning': '⚠️ SLA Uyarısı',
    'sla_breach': '🚨 SLA İhlali'
  };

  const card = {
    '@type': 'MessageCard',
    '@context': 'https://schema.org/extensions',
    summary: `${eventTitles[event] || 'Talep Bildirimi'} - TM-${String(ticket.id).padStart(4, '0')}`,
    themeColor: colorMap[ticket.priority] || '0078D4',
    sections: [
      {
        activityTitle: eventTitles[event] || 'Talep Bildirimi',
        activitySubtitle: `TM-${String(ticket.id).padStart(4, '0')}`,
        facts: [
          { name: 'Konu', value: ticket.title },
          { name: 'Durum', value: ticket.status },
          { name: 'Öncelik', value: ticket.priority },
          { name: 'Kategori', value: ticket.category || 'Belirtilmemiş' },
          { name: 'Talep Sahibi', value: ticket.requester }
        ],
        text: ticket.description ? ticket.description.substring(0, 200) + '...' : ''
      }
    ],
    potentialAction: [
      {
        '@type': 'OpenUri',
        name: 'Talebi Görüntüle',
        targets: [
          {
            os: 'default',
            uri: `${process.env.APP_URL || 'http://localhost:3000'}/tickets/${ticket.id}`
          }
        ]
      }
    ]
  };

  return sendWebhook(webhookUrl, card);
}

// Slack webhook
async function sendSlackNotification(webhookUrl, ticket, event) {
  const emojiMap = {
    'ticket_created': ':ticket:',
    'ticket_updated': ':memo:',
    'status_changed': ':arrows_counterclockwise:',
    'assigned': ':bust_in_silhouette:',
    'comment_added': ':speech_balloon:',
    'sla_warning': ':warning:',
    'sla_breach': ':rotating_light:'
  };

  const colorMap = {
    'Acil': 'danger',
    'Yüksek': 'warning',
    'Orta': 'good',
    'Düşük': '#5C5C5C'
  };

  const payload = {
    text: `${emojiMap[event] || ':bell:'} Talep TM-${String(ticket.id).padStart(4, '0')}`,
    attachments: [
      {
        color: colorMap[ticket.priority] || 'good',
        title: ticket.title,
        title_link: `${process.env.APP_URL || 'http://localhost:3000'}/tickets/${ticket.id}`,
        fields: [
          { title: 'Durum', value: ticket.status, short: true },
          { title: 'Öncelik', value: ticket.priority, short: true },
          { title: 'Kategori', value: ticket.category || 'Belirtilmemiş', short: true },
          { title: 'Talep Sahibi', value: ticket.requester, short: true }
        ],
        text: ticket.description ? ticket.description.substring(0, 200) + '...' : '',
        footer: 'Ticket Sistemi',
        ts: Math.floor(new Date(ticket.created_at).getTime() / 1000)
      }
    ]
  };

  return sendWebhook(webhookUrl, payload);
}

// Genel webhook (özelleştirilebilir)
async function sendGenericWebhook(webhookUrl, ticket, event, customHeaders = {}) {
  const payload = {
    event,
    timestamp: new Date().toISOString(),
    ticket: {
      id: ticket.id,
      code: `TM-${String(ticket.id).padStart(4, '0')}`,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      category: ticket.category,
      requester: ticket.requester,
      assignee: ticket.assignee_name || null,
      created_at: ticket.created_at,
      updated_at: ticket.updated_at,
      url: `${process.env.APP_URL || 'http://localhost:3000'}/tickets/${ticket.id}`
    }
  };

  return sendWebhook(webhookUrl, payload, customHeaders);
}

// Entegrasyon kaydet/güncelle
async function saveIntegration(pool, data) {
  const result = await pool.query(
    `INSERT INTO integrations (name, type, config, events, is_active)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (name) DO UPDATE SET
       type = EXCLUDED.type,
       config = EXCLUDED.config,
       events = EXCLUDED.events,
       is_active = EXCLUDED.is_active
     RETURNING *`,
    [
      data.name,
      data.type,
      JSON.stringify(data.config),
      data.events || [],
      data.is_active !== false
    ]
  );

  return result.rows[0];
}

// Aktif entegrasyonları getir
async function getActiveIntegrations(pool, event = null) {
  let query = 'SELECT * FROM integrations WHERE is_active = TRUE';
  const params = [];

  if (event) {
    params.push(event);
    query += ` AND $1 = ANY(events)`;
  }

  const result = await pool.query(query, params);
  return result.rows;
}

// Entegrasyonu tetikle
async function triggerIntegrations(pool, ticket, event) {
  const integrations = await getActiveIntegrations(pool, event);

  const results = [];
  for (const integration of integrations) {
    try {
      const config = typeof integration.config === 'string'
        ? JSON.parse(integration.config)
        : integration.config;

      let result;
      switch (integration.type) {
        case 'teams':
          result = await sendTeamsNotification(config.webhook_url, ticket, event);
          break;
        case 'slack':
          result = await sendSlackNotification(config.webhook_url, ticket, event);
          break;
        case 'webhook':
          result = await sendGenericWebhook(
            config.webhook_url,
            ticket,
            event,
            config.headers || {}
          );
          break;
        default:
          throw new Error(`Bilinmeyen entegrasyon tipi: ${integration.type}`);
      }

      // Başarılı tetikleme
      await pool.query(
        'UPDATE integrations SET last_triggered_at = NOW(), error_count = 0 WHERE id = $1',
        [integration.id]
      );

      results.push({ integration: integration.name, success: true });
    } catch (err) {
      // Hata kaydı
      await pool.query(
        'UPDATE integrations SET error_count = error_count + 1 WHERE id = $1',
        [integration.id]
      );

      results.push({ integration: integration.name, success: false, error: err.message });
    }
  }

  return results;
}

// Günlük özet (Teams / Slack / webhook) — 'daily_digest' olayını seçen entegrasyonlara
async function sendDigest(pool, d, text) {
  const list = await getActiveIntegrations(pool, 'daily_digest');
  const url = process.env.APP_URL || 'http://localhost:3000';
  const lateLines = d.late.map(t => `TM-${String(t.id).padStart(4, '0')} · ${t.priority} · ${t.title}`);
  for (const i of list) {
    const cfg = typeof i.config === 'string' ? JSON.parse(i.config) : i.config;
    try {
      if (i.type === 'teams') {
        await sendWebhook(cfg.webhook_url, {
          '@type': 'MessageCard', '@context': 'https://schema.org/extensions', summary: 'Günlük talep özeti', themeColor: '046EDA',
          sections: [{ activityTitle: '☀️ Günlük talep özeti', facts: [
            { name: 'Dün açılan', value: String(d.yesterday) }, { name: 'Açık', value: String(d.open) },
            { name: 'Acil', value: String(d.urgent) }, { name: 'Atanmamış', value: String(d.unassigned) }],
          text: lateLines.length ? '**SLA süresi dolmak üzere:**<br>' + lateLines.join('<br>') : 'SLA riski olan talep yok.' }],
          potentialAction: [{ '@type': 'OpenUri', name: 'Panoyu aç', targets: [{ os: 'default', uri: url + '/dashboard' }] }]
        });
      } else if (i.type === 'slack') {
        await sendWebhook(cfg.webhook_url, { text: text + (lateLines.length ? '\n' + lateLines.map(l => '• ' + l).join('\n') : '') });
      } else {
        await sendWebhook(cfg.webhook_url, { event: 'daily_digest', timestamp: new Date().toISOString(), digest: d }, cfg.headers || {});
      }
      await pool.query('UPDATE integrations SET last_triggered_at = NOW(), error_count = 0 WHERE id = $1', [i.id]);
    } catch (e) {
      await pool.query('UPDATE integrations SET error_count = error_count + 1 WHERE id = $1', [i.id]);
    }
  }
}

// Entegrasyon sil
async function deleteIntegration(pool, integrationId) {
  await pool.query('DELETE FROM integrations WHERE id = $1', [integrationId]);
  return true;
}

// Kaydetmeden önce URL'i test et
async function testUrl(type, webhookUrl) {
  if (!/^https?:\/\//i.test(webhookUrl || '')) throw new Error('Geçerli bir URL girin');
  const testTicket = {
    id: 0, title: 'Test Bildirimi', description: 'Ticket Sistemi test bildirimi.', status: 'Açık',
    priority: 'Orta', category: 'Test', requester: 'Ticket Sistemi', created_at: new Date()
  };
  if (type === 'teams') return sendTeamsNotification(webhookUrl, testTicket, 'ticket_created');
  if (type === 'slack') return sendSlackNotification(webhookUrl, testTicket, 'ticket_created');
  if (type === 'webhook') return sendGenericWebhook(webhookUrl, testTicket, 'ticket_created');
  throw new Error('Bilinmeyen entegrasyon tipi');
}

// Entegrasyonları test et
async function testIntegration(pool, integrationId) {
  const result = await pool.query('SELECT * FROM integrations WHERE id = $1', [integrationId]);
  if (!result.rows[0]) throw new Error('Entegrasyon bulunamadı');

  const integration = result.rows[0];
  const config = typeof integration.config === 'string'
    ? JSON.parse(integration.config)
    : integration.config;

  const testTicket = {
    id: 1,
    title: 'Test Bildirimi',
    description: 'Bu bir test bildirimidir.',
    status: 'Açık',
    priority: 'Orta',
    category: 'Test',
    requester: 'Test Kullanıcı',
    created_at: new Date()
  };

  switch (integration.type) {
    case 'teams':
      return sendTeamsNotification(config.webhook_url, testTicket, 'ticket_created');
    case 'slack':
      return sendSlackNotification(config.webhook_url, testTicket, 'ticket_created');
    case 'webhook':
      return sendGenericWebhook(config.webhook_url, testTicket, 'ticket_created', config.headers || {});
    default:
      throw new Error('Bilinmeyen entegrasyon tipi');
  }
}

module.exports = {
  sendWebhook,
  sendTeamsNotification,
  sendSlackNotification,
  sendGenericWebhook,
  saveIntegration,
  getActiveIntegrations,
  triggerIntegrations,
  deleteIntegration,
  testIntegration,
  testUrl,
  sendDigest
};
