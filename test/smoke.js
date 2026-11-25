// Veritabanı gerektirmeyen duman testi: pg-mem ile bellekte PostgreSQL taklidi
const assert = require('assert');
const { newDb } = require('pg-mem');
const { init } = require('../db');
const { createApp } = require('../app');

(async () => {
  const { Pool } = newDb().adapters.createPg();
  const pool = new Pool();
  await init(pool);
  const server = createApp(pool).listen(0);
  const base = 'http://localhost:' + server.address().port;
  const post = (p, body) => fetch(base + p, { method: 'POST', redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
  const get = p => fetch(base + p);
  let n = 0; const ok = (m) => console.log('✓', m, ++n);

  let r = await get('/'); assert.equal(r.status, 200);
  let html = await r.text(); assert(html.includes('Depo bilgisayarı')); ok('liste + seed');

  r = await get('/?status=' + encodeURIComponent('Çözüldü')); html = await r.text();
  assert(html.includes('Yazıcı toner') && !html.includes('Depo bilgisayarı')); ok('durum filtresi');

  r = await get('/?priority=Acil&sort=priority'); html = await r.text();
  assert(html.includes('ERP raporlama') && !html.includes('VPN')); ok('öncelik filtresi + sıralama');

  r = await get('/?q=vpn'); html = await r.text();
  assert(html.includes('VPN') && !html.includes('Yazıcı')); ok('arama');

  r = await post('/tickets', { title: 'ab', category: '', priority: 'Normal', requester: '', description: 'kısa' });
  assert.equal(r.status, 400); html = await r.text();
  assert(html.includes('en az 5 karakter')); ok('validation hatası');

  r = await post('/tickets', { title: 'Toplantı odası projeksiyon', category: 'Donanım', priority: 'Yüksek', requester: 'Test Kullanıcı', description: 'Projeksiyon görüntü vermiyor.' });
  assert.equal(r.status, 302); const loc = r.headers.get('location'); assert(loc.includes('/tickets/')); ok('oluşturma → ' + loc);
  const id = loc.split('?')[0].split('/').pop();

  r = await get('/tickets/' + id); assert.equal(r.status, 200); ok('detay');

  r = await post('/tickets/' + id + '/status', { status: 'İşlemde' }); assert.equal(r.status, 302);
  r = await post('/tickets/' + id + '/assign', { assignee_id: '2' }); assert.equal(r.status, 302);
  html = await (await get('/tickets/' + id)).text();
  assert(html.includes('Açık → İşlemde') && html.includes('Mehmet Kaya')); ok('durum + sorumlu güncelleme ve geçmiş');

  r = await post('/tickets/' + id, { title: 'Toplantı odası projeksiyon', category: 'Donanım', priority: 'Acil', requester: 'Test Kullanıcı', description: 'Projeksiyon görüntü vermiyor.' });
  assert.equal(r.status, 302);
  html = await (await get('/tickets/' + id)).text(); assert(html.includes('Yüksek → Acil')); ok('düzenleme');

  r = await post('/tickets/' + id + '/comments', { author: 'Can', body: 'Kablo değiştirildi.' }); assert.equal(r.status, 302);
  html = await (await get('/tickets/' + id)).text(); assert(html.includes('Kablo değiştirildi')); ok('not ekleme');

  r = await post('/tickets/' + id + '/status', { status: 'Hatalı' }); assert.equal(r.status, 400); ok('geçersiz durum reddedildi');

  html = await (await get('/tickets/' + id + '/edit')).text(); assert(html.includes('Değişiklikleri kaydet')); ok('düzenleme formu');

  r = await post('/tickets/' + id + '/delete', {}); assert.equal(r.status, 302);
  assert.equal((await get('/tickets/' + id)).status, 404); ok('silme');

  r = await get('/api/tickets'); const j = await r.json(); assert(Array.isArray(j) && j.length === 5); ok('json api');
  assert.equal((await get('/tickets/abc')).status, 404); ok('404');

  server.close(); console.log('\nTüm testler geçti.');
})().catch(e => { console.error('✗ TEST HATASI:', e); process.exit(1); });
