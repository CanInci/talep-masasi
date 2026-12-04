// Silme onayı ve sorumlu seçiminde otomatik gönderim
document.querySelectorAll('form[data-confirm]').forEach(function (f) {
  f.addEventListener('submit', function (e) {
    if (!confirm(f.dataset.confirm)) e.preventDefault();
  });
});
document.querySelectorAll('select[data-autosubmit]').forEach(function (s) {
  s.addEventListener('change', function () { s.form.submit(); });
});

// Örnek hesap düğmeleri: kullanıcı adı ve parolayı doldurup giriş yapar
document.querySelectorAll('.demo-acc').forEach(function (b) {
  b.addEventListener('click', function () {
    var f = document.querySelector('.login-form');
    f.username.value = b.dataset.u;
    f.password.value = b.dataset.p;
    f.submit();
  });
});

// ---- Çalışma saati göstergesi (dakikada bir yenilenir) ----
(function () {
  var box = document.querySelector('[data-hours] .hours') || document.querySelector('[data-hours]');
  if (!box) return;
  function update() {
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    var g = function (t) { return parts.filter(function (p) { return p.type === t; })[0].value; };
    var weekend = g('weekday') === 'Sat' || g('weekday') === 'Sun';
    var mins = (Number(g('hour')) % 24) * 60 + Number(g('minute'));
    var open = !weekend && mins >= 540 && mins < 1080;
    box.className = 'hours ' + (open ? 'on' : 'off');
    box.querySelector('[data-hours-state] span').textContent = document.documentElement.lang === 'en' ? (open ? 'Open now' : (weekend ? 'Closed on weekends' : 'Closed now')) : (open ? 'Şu an açık' : (weekend ? 'Hafta sonu kapalı' : 'Şu an kapalı'));
  }
  update();
  setInterval(update, 60000);
})();

// ---- Bildirim zili ----
(function () {
  var bell = document.getElementById('bell');
  if (!bell) return;
  var badge = document.getElementById('bell-count'), panel = document.getElementById('bell-panel'), list = document.getElementById('bell-list');
  function setCount(n) { badge.textContent = n > 9 ? '9+' : n; badge.hidden = !n; }
  function refreshCount() {
    if (document.hidden) return;
    fetch('/notifications/count').then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) setCount(d.count); }).catch(function () {});
  }
  function load() {
    fetch('/notifications/list').then(function (r) { return r.json(); }).then(function (d) {
      list.textContent = '';
      if (!d.items.length) { var p = document.createElement('p'); p.className = 'bp-empty'; p.textContent = 'Henüz bildirim yok.'; list.appendChild(p); return; }
      d.items.forEach(function (n) {
        var a = document.createElement('a'); a.href = '/notifications/' + n.id + '/open';
        a.className = 'n-item' + (n.read ? '' : ' unread');
        var t = document.createElement('span'); t.textContent = n.text;
        var tm = document.createElement('time'); tm.textContent = n.time;
        a.appendChild(t); a.appendChild(tm); list.appendChild(a);
      });
    }).catch(function () { list.textContent = 'Bildirimler yüklenemedi.'; });
  }
  bell.addEventListener('click', function (e) { e.stopPropagation(); panel.hidden = !panel.hidden; if (!panel.hidden) load(); });
  document.addEventListener('click', function (e) { if (!panel.contains(e.target)) panel.hidden = true; });
  document.getElementById('bell-readall').addEventListener('click', function () {
    fetch('/notifications/read-all', { method: 'POST' }).then(function () { setCount(0); load(); });
  });
  setInterval(refreshCount, 8000);
  document.addEventListener('visibilitychange', refreshCount);
})();

// ---- Talep içi canlı sohbet (3 saniyede bir yeni mesaj sorgulanır) ----
(function () {
  var chat = document.getElementById('chat');
  if (!chat) return;
  var tid = chat.dataset.ticket, list = chat.querySelector('.chat-list'), form = chat.querySelector('.chat-form');
  var box = form.querySelector('textarea'), last = Number(chat.dataset.last || 0), seen = {};
  list.querySelectorAll('.msg').forEach(function (m) { seen[m.dataset.id] = 1; });
  list.scrollTop = list.scrollHeight;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function render(m) {
    var row = el('div', 'msg ' + (m.system ? 'sys' : (m.mine ? 'mine' : 'other'))); row.dataset.id = m.id;
    if (m.system) { row.appendChild(el('span', '', m.body + ' · ' + m.time)); return row; }
    var b = el('div', 'bub');
    b.appendChild(el('b', 'who', m.mine ? 'Siz' : m.author));
    b.appendChild(el('p', '', m.body));
    (m.files || []).forEach(function (f) {
      var mime = f.mime || '';
      if (/^audio\//.test(mime) || /^video\//.test(mime)) {
        var media = document.createElement(/^audio/.test(mime) ? 'audio' : 'video');
        media.controls = true; media.preload = 'metadata'; media.className = 'msg-media'; media.src = '/attachments/' + f.id;
        b.appendChild(media);
      } else {
        var a = el('a', 'msg-file', '📎 ' + f.name); a.href = '/attachments/' + f.id; a.target = '_blank'; a.rel = 'noopener';
        b.appendChild(a);
      }
    });
    b.appendChild(el('time', '', m.time));
    row.appendChild(b); return row;
  }
  function add(ms) {
    if (!ms.length) return;
    var stick = list.scrollHeight - list.scrollTop - list.clientHeight < 90;
    var empty = list.querySelector('.chat-empty'); if (empty) empty.remove();
    ms.forEach(function (m) {
      if (seen[m.id]) return;
      seen[m.id] = 1; last = Math.max(last, m.id); list.appendChild(render(m));
    });
    if (stick) list.scrollTop = list.scrollHeight;
  }
  function poll() {
    if (document.hidden) return;
    fetch('/tickets/' + tid + '/messages?after=' + last, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        add(d.messages);
        var st = document.getElementById('live-status');
        if (st) { st.className = 'tag st-' + d.status_slug; document.getElementById('live-status-text').textContent = d.status; }
        var as = document.getElementById('live-assignee');
        if (as) as.textContent = d.assignee || 'Henüz atanmadı';
      }).catch(function () {});
  }
  setInterval(poll, 3000);
  document.addEventListener('visibilitychange', poll);

  var sending = false;
  var fileInput = document.getElementById('chatFiles'), fileList = document.getElementById('chatFileList');
  function showFiles() {
    if (!fileList) return;
    fileList.textContent = '';
    Array.prototype.forEach.call(fileInput.files, function (f) { fileList.appendChild(el('span', 'chip', '📎 ' + f.name)); });
  }
  if (fileInput) fileInput.addEventListener('change', showFiles);
  function send() {
    var body = box.value.trim();
    var hasFiles = fileInput && fileInput.files.length > 0;
    if ((!body && !hasFiles) || sending) return;
    sending = true;
    var opts;
    if (hasFiles) {
      var fd = new FormData();
      fd.append('body', body);
      Array.prototype.forEach.call(fileInput.files, function (f) { fd.append('files', f, f.name); });
      opts = { method: 'POST', body: fd };
    } else {
      opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: body }) };
    }
    fetch('/tickets/' + tid + '/messages', opts)
      .then(function (r) { return r.json().then(function (d) { return r.ok ? d : Promise.reject(d); }); })
      .then(function (d) {
        box.value = ''; box.style.height = '';
        if (fileInput) { fileInput.value = ''; showFiles(); }
        add([d.message]); list.scrollTop = list.scrollHeight;
      })
      .catch(function (d) { alert((d && d.error) || 'Mesaj gönderilemedi, tekrar deneyin.'); })
      .then(function () { sending = false; box.focus(); });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
})();

// ---- PWA: uygulama gibi yüklenebilir, çevrimdışı sayfa, anlık bildirim ----
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
}
