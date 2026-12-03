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
