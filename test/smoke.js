// Veritabanı gerektirmeyen duman testi: pg-mem ile bellekte PostgreSQL taklidi
process.env.IT_PASSWORD = 'it-test-parola';
process.env.USER_PASSWORD = 'user-test-parola';
const assert = require('assert');
const { newDb } = require('pg-mem');
const { init } = require('../db');
const { createApp } = require('../app');

(async () => {
  const { Pool } = newDb().adapters.createPg();
  const pool = new Pool();
  await init(pool);
  const server = createApp(pool, { secret: 'test-secret' }).listen(0);
  const base = 'http://localhost:' + server.address().port;
  let n = 0; const ok = m => console.log('✓', ++n, m);

  const client = () => {
    let cookie = '';
    const req = async (method, p, body) => {
      const r = await fetch(base + p, {
        method, redirect: 'manual',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', cookie },
        body: body ? new URLSearchParams(body) : undefined
      });
      const sc = r.headers.get('set-cookie');
      if (sc) cookie = sc.split(';')[0];
      return r;
    };
    return {
      get: p => req('GET', p),
      post: (p, b) => req('POST', p, b || {}),
      login: async (u, pw) => (await req('POST', '/login', { username: u, password: pw }))
    };
  };

  // --- Giriş zorunlu ---
  const anon = client();
  let r = await anon.get('/'); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/login');
  assert.equal((await anon.get('/api/tickets')).status, 401);
  assert.equal((await anon.post('/tickets', { title: 'x' })).status, 401); ok('girişsiz erişim engelli');
  assert.equal((await anon.get('/health')).status, 200); ok('/health açık');

  r = await anon.login('it', 'yanlis'); assert.equal(r.status, 401);
  assert((await r.text()).includes('hatalı')); ok('yanlış parola reddedildi');

  // --- IT hesabı ---
  const it = client();
  r = await it.login('it', 'it-test-parola'); assert.equal(r.status, 302); ok('IT girişi');
  let html = await (await it.get('/')).text();
  assert(html.includes('Tüm talepler') && html.includes('Depo bilgisayarı') && html.includes('VPN') && html.includes('ERP raporlama')); ok('IT tüm talepleri görür');

  r = await it.get('/?status=' + encodeURIComponent('Çözüldü')); html = await r.text();
  assert(html.includes('Yazıcı toner') && !html.includes('Depo bilgisayarı')); ok('durum filtresi');
  html = await (await it.get('/?priority=Acil&sort=priority')).text();
  assert(html.includes('ERP raporlama') && !html.includes('VPN')); ok('öncelik filtresi');
  html = await (await it.get('/?q=vpn')).text(); assert(html.includes('VPN') && !html.includes('Yazıcı')); ok('arama');

  r = await it.post('/tickets', { title: 'ab', category: '', priority: 'Normal', requester: '', description: 'kısa' });
  assert.equal(r.status, 400); assert((await r.text()).includes('en az 5 karakter')); ok('validation hatası');

  r = await it.post('/tickets', { title: 'Toplantı odası projeksiyon', category: 'Donanım', priority: 'Yüksek', requester: 'Test Kullanıcı', description: 'Projeksiyon görüntü vermiyor.' });
  assert.equal(r.status, 302); const id = r.headers.get('location').split('?')[0].split('/').pop(); ok('IT talep oluşturur → ' + id);

  await it.post('/tickets/' + id + '/status', { status: 'İşlemde' });
  await it.post('/tickets/' + id + '/assign', { assignee_id: '2' });
  html = await (await it.get('/tickets/' + id)).text();
  assert(html.includes('Açık → İşlemde') && html.includes('Mehmet Kaya') && html.includes('IT Destek')); ok('IT durum + sorumlu + geçmiş');

  r = await it.post('/tickets/' + id, { title: 'Toplantı odası projeksiyon', category: 'Donanım', priority: 'Acil', requester: 'Test Kullanıcı', description: 'Projeksiyon görüntü vermiyor.' });
  assert.equal(r.status, 302); html = await (await it.get('/tickets/' + id)).text(); assert(html.includes('Yüksek → Acil')); ok('IT düzenler');
  assert.equal((await it.post('/tickets/' + id + '/status', { status: 'Hatalı' })).status, 400); ok('geçersiz durum reddedildi');
  assert.equal((await (await it.get('/api/tickets')).json()).length, 6); ok('IT json api');

  // --- Normal kullanıcı (depo) ---
  const depo = client();
  r = await depo.login('depo', 'user-test-parola'); assert.equal(r.status, 302);
  html = await (await depo.get('/')).text();
  assert(html.includes('Taleplerim') && html.includes('Depo bilgisayarı') && html.includes('Yazıcı toner'));
  assert(!html.includes('VPN') && !html.includes('ERP raporlama') && !html.includes('name="assignee"')); ok('kullanıcı yalnızca kendi taleplerini görür');

  assert.equal((await depo.get('/tickets/2')).status, 404); ok('başkasının talebi 404');
  assert.equal((await depo.post('/tickets/2/comments', { body: 'sızma denemesi' })).status, 404); ok('başkasının talebine not eklenemez');

  html = await (await depo.get('/tickets/1')).text();
  assert(!html.includes('/delete') && !html.includes('/status') && !html.includes('/edit')); ok('kullanıcı detayda yönetim butonu görmez');
  assert.equal((await depo.post('/tickets/1/status', { status: 'Çözüldü' })).status, 403);
  assert.equal((await depo.post('/tickets/1/assign', { assignee_id: '1' })).status, 403);
  assert.equal((await depo.post('/tickets/1/delete')).status, 403);
  assert.equal((await depo.get('/tickets/1/edit')).status, 403);
  assert.equal((await depo.post('/tickets/1', { title: 'hack hack', category: 'Ağ', priority: 'Acil', description: 'deneme deneme' })).status, 403);
  assert.equal((await depo.get('/api/tickets')).status, 403); ok('düzenle/durum/ata/sil/api → 403');

  r = await depo.post('/tickets', { title: 'Etiket yazıcısı bozuk', category: 'Donanım', priority: 'Normal', requester: 'Başkası Adına', description: 'Depodaki etiket yazıcısı basmıyor.' });
  assert.equal(r.status, 302); const id2 = r.headers.get('location').split('?')[0].split('/').pop();
  html = await (await depo.get('/tickets/' + id2)).text();
  assert(html.includes('Depo Birimi') && !html.includes('Başkası Adına')); ok('kullanıcı talep açar, talep sahibi hesap adı olur');

  r = await depo.post('/tickets/' + id2 + '/comments', { body: 'Acil değil ama yardımcı olun.' }); assert.equal(r.status, 302);
  html = await (await depo.get('/tickets/' + id2)).text(); assert(html.includes('Acil değil ama')); ok('kullanıcı kendi talebine not ekler');

  html = await (await it.get('/')).text(); assert(html.includes('Etiket yazıcısı')); ok('IT kullanıcının talebini görür');

  // --- Rol bazlı görünüm ---
  html = await (await it.get('/')).text();
  assert(html.includes('IT Yönetim Paneli') && html.includes('Atanmamış') && !html.includes('class="welcome"')); ok('IT paneli görünümü');
  html = await (await depo.get('/')).text();
  assert(html.includes('Merhaba, Depo Birimi') && html.includes('Destek talebi oluştur') && !html.includes('IT Yönetim Paneli') && !html.includes('Atanmamış')); ok('çalışan karşılama görünümü');
  html = await (await anon.get('/login')).text(); assert(!html.includes('Örnek hesaplar')); ok('demo kutusu varsayılan kapalı');
  const demoSrv = createApp(pool, { secret: 's', demo: [{ username: 'it', label: 'IT Destek', role: 'it', password: 'x' }] }).listen(0);
  html = await (await fetch('http://localhost:' + demoSrv.address().port + '/login')).text();
  assert(html.includes('Örnek hesaplar') && html.includes('data-u="it"')); demoSrv.close(); ok('demo kutusu açılınca görünür');

  // --- Silme ve çıkış ---
  r = await it.post('/tickets/' + id + '/delete'); assert.equal(r.status, 302);
  assert.equal((await it.get('/tickets/' + id)).status, 404); ok('IT siler');
  await depo.post('/logout'); r = await depo.get('/'); 
  assert.equal(r.status, 302); ok('çıkış');
  assert.equal((await it.get('/tickets/abc')).status, 404); ok('404');

  server.close(); console.log('\nTüm testler geçti.');
})().catch(e => { console.error('✗ TEST HATASI:', e); process.exit(1); });
