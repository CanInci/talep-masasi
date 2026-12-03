const { createPool, init } = require('./db');
const { createApp } = require('./app');

(async () => {
  if (!process.env.SESSION_SECRET) console.warn('UYARI: SESSION_SECRET tanımlı değil; yeniden başlatmada oturumlar kapanır.');
  const pool = createPool();
  await init(pool);
  const port = process.env.PORT || 3000;
  createApp(pool).listen(port, () => console.log(`Talep Masası çalışıyor: http://localhost:${port}`));
})().catch(err => { console.error(err); process.exit(1); });
