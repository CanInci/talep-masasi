// API Routes for Extended Features
const express = require('express');

function createAPIRoutes(pool) {
  const router = express.Router();

  // Load modules
  const categories = require('../lib/categories');
  const fileUpload = require('../lib/file-upload');
  const cannedResponses = require('../lib/canned-responses');
  const kb = require('../lib/knowledge-base');
  const sla = require('../lib/sla');
  const assets = require('../lib/assets');
  const reports = require('../lib/reports');
  const timeTracking = require('../lib/time-tracking');
  const audit = require('../lib/audit');
  const advancedSearch = require('../lib/advanced-search');
  const webhooks = require('../lib/webhooks');
  const { upload } = require('../middleware/upload');

  // Middleware: IT only
  const requireIT = (req, res, next) => {
    if (req.user && req.user.role === 'it') return next();
    return res.status(403).json({ error: 'Bu işlem için IT yetkisi gerekli' });
  };

  // ============================================
  // CATEGORIES API
  // ============================================
  router.get('/categories', async (req, res) => {
    try {
      const tree = await categories.getCategoryTree(pool);
      res.json(tree);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Kategoriler yüklenemedi' });
    }
  });

  router.get('/categories/:id/fields', async (req, res) => {
    try {
      const fields = await categories.getCategoryFields(pool, req.params.id);
      res.json(fields);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Kategori alanları yüklenemedi' });
    }
  });

  router.post('/categories', requireIT, async (req, res) => {
    try {
      const category = await categories.createCategory(pool, req.body);
      res.json(category);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Kategori oluşturulamadı' });
    }
  });

  // ============================================
  // FILE UPLOAD API
  // ============================================
  router.post('/tickets/:id/attachments', upload.array('files', 5), async (req, res) => {
    try {
      const ticketId = parseInt(req.params.id);
      const userId = req.user.id;
      const attachments = [];

      for (const file of req.files) {
        const fileData = {
          filename: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          fileSize: file.size,
          storagePath: file.filename
        };

        const attachment = await fileUpload.saveAttachment(pool, ticketId, null, fileData, userId);
        attachments.push(attachment);
      }

      res.json({ success: true, attachments });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Dosya yüklenemedi' });
    }
  });

  router.get('/tickets/:id/attachments', async (req, res) => {
    try {
      const attachments = await fileUpload.getTicketAttachments(pool, req.params.id);
      res.json(attachments);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Dosyalar yüklenemedi' });
    }
  });

  router.delete('/attachments/:id', async (req, res) => {
    try {
      const isIT = req.user.role === 'it';
      await fileUpload.deleteAttachment(pool, req.params.id, req.user.id, isIT);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(403).json({ error: err.message });
    }
  });

  // ============================================
  // CANNED RESPONSES API
  // ============================================
  router.get('/canned-responses', requireIT, async (req, res) => {
    try {
      const responses = await cannedResponses.getAllCannedResponses(pool, req.query.category);
      res.json(responses);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Hazır yanıtlar yüklenemedi' });
    }
  });

  router.get('/canned-responses/search', requireIT, async (req, res) => {
    try {
      const responses = await cannedResponses.searchCannedResponses(pool, req.query.q);
      res.json(responses);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Arama başarısız' });
    }
  });

  router.post('/canned-responses', requireIT, async (req, res) => {
    try {
      const response = await cannedResponses.createCannedResponse(pool, req.body, req.user.id);
      res.json(response);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Hazır yanıt oluşturulamadı' });
    }
  });

  router.put('/canned-responses/:id', requireIT, async (req, res) => {
    try {
      const response = await cannedResponses.updateCannedResponse(pool, req.params.id, req.body);
      res.json(response);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Güncelleme başarısız' });
    }
  });

  router.delete('/canned-responses/:id', requireIT, async (req, res) => {
    try {
      await cannedResponses.deleteCannedResponse(pool, req.params.id);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Silme başarısız' });
    }
  });

  // ============================================
  // KNOWLEDGE BASE API
  // ============================================
  router.get('/kb/articles', async (req, res) => {
    try {
      const articles = req.user.role === 'it'
        ? await kb.getAllArticles(pool)
        : await kb.getPublishedArticles(pool, req.query.category_id);
      res.json(articles);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Makaleler yüklenemedi' });
    }
  });

  router.get('/kb/articles/search', async (req, res) => {
    try {
      const articles = await kb.searchArticles(pool, req.query.q);
      res.json(articles);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Arama başarısız' });
    }
  });

  router.get('/kb/articles/:slug', async (req, res) => {
    try {
      const article = await kb.getArticleBySlug(pool, req.params.slug);
      if (!article) return res.status(404).json({ error: 'Makale bulunamadı' });

      // Görüntülenme sayısını artır
      await kb.incrementViewCount(pool, article.id);
      res.json(article);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Makale yüklenemedi' });
    }
  });

  router.post('/kb/articles', requireIT, async (req, res) => {
    try {
      const article = await kb.createArticle(pool, req.body, req.user.id);
      res.json(article);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  router.put('/kb/articles/:id', requireIT, async (req, res) => {
    try {
      const article = await kb.updateArticle(pool, req.params.id, req.body);
      res.json(article);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/kb/articles/:id/vote', async (req, res) => {
    try {
      await kb.voteArticle(pool, req.params.id, req.body.helpful === true);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Oy kaydedilemedi' });
    }
  });

  // ============================================
  // ASSETS API
  // ============================================
  router.get('/assets', requireIT, async (req, res) => {
    try {
      const assets_list = await assets.getAllAssets(pool, req.query);
      res.json(assets_list);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Varlıklar yüklenemedi' });
    }
  });

  router.get('/assets/search', requireIT, async (req, res) => {
    try {
      const results = await assets.searchAssets(pool, req.query.q);
      res.json(results);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Arama başarısız' });
    }
  });

  router.get('/assets/:id', requireIT, async (req, res) => {
    try {
      const asset = await assets.getAssetById(pool, req.params.id);
      if (!asset) return res.status(404).json({ error: 'Varlık bulunamadı' });
      res.json(asset);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Varlık yüklenemedi' });
    }
  });

  router.post('/assets', requireIT, async (req, res) => {
    try {
      const asset = await assets.createAsset(pool, req.body);
      res.json(asset);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Varlık oluşturulamadı' });
    }
  });

  router.put('/assets/:id', requireIT, async (req, res) => {
    try {
      const asset = await assets.updateAsset(pool, req.params.id, req.body);
      res.json(asset);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Güncelleme başarısız' });
    }
  });

  // ============================================
  // TIME TRACKING API
  // ============================================
  router.get('/tickets/:id/time', async (req, res) => {
    try {
      const entries = await timeTracking.getTimeEntriesForTicket(pool, req.params.id);
      const total = await timeTracking.getTotalTimeForTicket(pool, req.params.id);
      res.json({ entries, total });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Zaman kayıtları yüklenemedi' });
    }
  });

  router.post('/tickets/:id/time', async (req, res) => {
    try {
      const entry = await timeTracking.addTimeEntry(
        pool,
        req.params.id,
        req.user.id,
        req.body.minutes,
        req.body.description,
        req.body.billable || false
      );
      res.json(entry);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Zaman kaydı eklenemedi' });
    }
  });

  // ============================================
  // REPORTS API
  // ============================================
  router.get('/reports/dashboard', requireIT, async (req, res) => {
    try {
      const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = req.query.end_date || new Date();

      const stats = await reports.getBasicStats(pool, startDate, endDate);
      const byCategory = await reports.getStatsByCategory(pool, startDate, endDate);
      const byPriority = await reports.getStatsByPriority(pool, startDate, endDate);
      const agentPerformance = await reports.getAgentPerformance(pool, startDate, endDate);
      const slaCompliance = await reports.getSLAComplianceReport(pool, startDate, endDate);

      res.json({
        stats,
        byCategory,
        byPriority,
        agentPerformance,
        slaCompliance
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Rapor oluşturulamadı' });
    }
  });

  // Basic stats endpoint
  router.get('/reports/basic-stats', requireIT, async (req, res) => {
    try {
      const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = req.query.end_date || new Date();
      const filters = {
        department: req.query.department,
        location_id: req.query.location_id,
        category_id: req.query.category_id
      };
      const stats = await reports.getBasicStats(pool, startDate, endDate, filters);
      res.json(stats);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'İstatistikler alınamadı' });
    }
  });

  // Agent performance endpoint
  router.get('/reports/agent-performance', requireIT, async (req, res) => {
    try {
      const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = req.query.end_date || new Date();
      const data = await reports.getAgentPerformance(pool, startDate, endDate);
      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Agent performansı alınamadı' });
    }
  });

  // SLA compliance endpoint
  router.get('/reports/sla-compliance', requireIT, async (req, res) => {
    try {
      const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = req.query.end_date || new Date();
      const data = await reports.getSLAComplianceReport(pool, startDate, endDate);
      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'SLA raporu alınamadı' });
    }
  });

  // Satisfaction endpoint
  router.get('/reports/satisfaction', requireIT, async (req, res) => {
    try {
      const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = req.query.end_date || new Date();
      const data = await reports.getSatisfactionReport(pool, startDate, endDate);
      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Memnuniyet raporu alınamadı' });
    }
  });

  // Time tracking endpoint
  router.get('/reports/time-tracking', requireIT, async (req, res) => {
    try {
      const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = req.query.end_date || new Date();
      const data = await reports.getTimeTrackingReport(pool, startDate, endDate);
      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Zaman takibi raporu alınamadı' });
    }
  });

  // Save report endpoint
  router.post('/reports/save', requireIT, async (req, res) => {
    try {
      const saved = await reports.saveReport(pool, req.body, req.user.id);
      res.json(saved);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Rapor kaydedilemedi' });
    }
  });

  // Get saved reports endpoint
  router.get('/reports/saved', requireIT, async (req, res) => {
    try {
      const savedReports = await reports.getSavedReports(pool, req.user.id);
      res.json(savedReports);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Kayıtlı raporlar alınamadı' });
    }
  });

  // Get saved report by ID endpoint
  router.get('/reports/saved/:id', requireIT, async (req, res) => {
    try {
      const result = await pool.query('SELECT * FROM saved_reports WHERE id = $1 AND created_by = $2', [req.params.id, req.user.id]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Rapor bulunamadı' });
      }
      res.json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Rapor alınamadı' });
    }
  });

  router.get('/reports/trend', requireIT, async (req, res) => {
    try {
      const startDate = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = req.query.end_date || new Date();
      const groupBy = req.query.group_by || 'day';

      const trend = await reports.getTicketTrend(pool, startDate, endDate, groupBy);
      res.json(trend);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Trend verisi alınamadı' });
    }
  });

  // ============================================
  // ADVANCED SEARCH API
  // ============================================
  router.post('/search', async (req, res) => {
    try {
      const results = await advancedSearch.advancedSearch(pool, req.body.query || '', req.body.filters || {});
      res.json(results);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Arama başarısız' });
    }
  });

  router.post('/tickets/bulk/status', requireIT, async (req, res) => {
    try {
      const results = await advancedSearch.bulkUpdateStatus(
        pool,
        req.body.ticket_ids,
        req.body.status,
        req.user.id
      );
      res.json({ success: true, updated: results.length });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Toplu güncelleme başarısız' });
    }
  });

  router.post('/tickets/bulk/assign', requireIT, async (req, res) => {
    try {
      const results = await advancedSearch.bulkAssign(
        pool,
        req.body.ticket_ids,
        req.body.assignee_id,
        req.user.id
      );
      res.json({ success: true, updated: results.length });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Toplu atama başarısız' });
    }
  });

  // ============================================
  // WEBHOOKS/INTEGRATIONS API
  // ============================================
  router.get('/integrations', requireIT, async (req, res) => {
    try {
      const integrations = await webhooks.getActiveIntegrations(pool);
      res.json(integrations);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Entegrasyonlar yüklenemedi' });
    }
  });

  router.post('/integrations', requireIT, async (req, res) => {
    try {
      const integration = await webhooks.saveIntegration(pool, req.body);
      res.json(integration);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Entegrasyon kaydedilemedi' });
    }
  });

  router.post('/integrations/:id/test', requireIT, async (req, res) => {
    try {
      await webhooks.testIntegration(pool, req.params.id);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================
  // AUDIT LOGS API
  // ============================================
  router.get('/tickets/:id/audit', requireIT, async (req, res) => {
    try {
      const logs = await audit.getTicketAuditLogs(pool, req.params.id);
      res.json(logs);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Audit logları yüklenemedi' });
    }
  });

  // ============================================
  // REPORTS API
  // ============================================
  router.get('/reports/basic-stats', requireIT, async (req, res) => {
    try {
      const stats = await reports.getBasicStats(pool, req.query);
      res.json(stats);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'İstatistikler yüklenemedi' });
    }
  });

  router.get('/reports/agent-performance', requireIT, async (req, res) => {
    try {
      const performance = await reports.getAgentPerformance(pool, req.query);
      res.json(performance);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Agent performansı yüklenemedi' });
    }
  });

  router.get('/reports/sla-compliance', requireIT, async (req, res) => {
    try {
      const compliance = await reports.getSLACompliance(pool, req.query);
      res.json(compliance);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'SLA verileri yüklenemedi' });
    }
  });

  router.get('/reports/satisfaction', requireIT, async (req, res) => {
    try {
      const satisfaction = await reports.getSatisfactionReport(pool, req.query);
      res.json(satisfaction);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Memnuniyet verileri yüklenemedi' });
    }
  });

  router.get('/reports/time-tracking', requireIT, async (req, res) => {
    try {
      const timeData = await reports.getTimeTrackingReport(pool, req.query);
      res.json(timeData);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Zaman takibi verileri yüklenemedi' });
    }
  });

  router.post('/reports/save', requireIT, async (req, res) => {
    try {
      const saved = await reports.saveReport(pool, req.user.id, req.body);
      res.json(saved);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Rapor kaydedilemedi' });
    }
  });

  router.get('/reports/saved', requireIT, async (req, res) => {
    try {
      const savedReports = await reports.getSavedReports(pool, req.user.id);
      res.json(savedReports);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Kayıtlı raporlar yüklenemedi' });
    }
  });

  router.get('/reports/saved/:id', requireIT, async (req, res) => {
    try {
      const report = await reports.getSavedReport(pool, req.params.id, req.user.id);
      res.json(report);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Rapor yüklenemedi' });
    }
  });

  return router;
}

module.exports = { createAPIRoutes };
