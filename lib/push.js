// Telefon / masaüstü anlık bildirimleri (Web Push). VAPID anahtarları yoksa sessizce devre dışı kalır.
// Anahtar üretmek için: npx web-push generate-vapid-keys
let webpush = null;
const enabled = () => Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
function client() {
  if (!enabled()) return null;
  if (!webpush) {
    webpush = require('web-push');
    webpush.setVapidDetails(`mailto:${process.env.VAPID_SUBJECT || 'it@troy.com.tr'}`, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  }
  return webpush;
}

async function sendToUsers(pool, userIds, { title, body, url }) {
  const wp = client();
  const ids = [...new Set((userIds || []).filter(Boolean))];
  if (!wp || !ids.length) return 0;
  const subs = (await pool.query('SELECT * FROM push_subscriptions WHERE user_id = ANY($1::int[])', [ids])).rows;
  let sent = 0;
  await Promise.all(subs.map(async s => {
    try {
      await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title: title || 'Ticket Sistemi', body, url: url || '/' }), { TTL: 3600 });
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await pool.query('DELETE FROM push_subscriptions WHERE id = $1', [s.id]);
    }
  }));
  return sent;
}

module.exports = { enabled, sendToUsers, publicKey: () => process.env.VAPID_PUBLIC_KEY || null };
