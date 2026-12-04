// Örnek kişisel hesaplar (birim hesapları yerine). Her hesap bir kişidir;
// departman, mağaza/lokasyon ve unvan kişinin özelliğidir. Zimmetler de kişiye yapılır.
// legacy: eski birim hesabının kullanıcı adı (varsa bu kişiye dönüştürülür)
// pw: 'it' → IT_PASSWORD, 'user' → USER_PASSWORD
const PEOPLE = [
  { username: 'can.inci', legacy: 'admin', full_name: 'Can İnci', role: 'admin', title: 'Sistem Yöneticisi', department: 'IT Destek', location: 'Merkez', pw: 'it' },
  { username: 'ayse.demir', legacy: 'it', full_name: 'Ayşe Demir', role: 'it', title: 'IT Destek Uzmanı', department: 'IT Destek', location: 'Merkez', pw: 'it', agent: 'Ayşe Demir' },
  { username: 'mehmet.kaya', full_name: 'Mehmet Kaya', role: 'it', title: 'Ağ ve Sistem Uzmanı', department: 'IT Destek', location: 'Merkez', pw: 'it', agent: 'Mehmet Kaya' },
  { username: 'zeynep.aydin', full_name: 'Zeynep Aydın', role: 'it', title: 'Yazılım Destek Uzmanı', department: 'IT Destek', location: 'Merkez', pw: 'it', agent: 'Zeynep Aydın' },
  { username: 'burak.sahin', legacy: 'yonetici', full_name: 'Burak Şahin', role: 'manager', title: 'Mağaza Operasyon Müdürü', department: 'Mağaza Operasyonları', location: 'Merkez', pw: 'user' },
  { username: 'elif.arslan', legacy: 'magaza', full_name: 'Elif Arslan', role: 'user', title: 'Mağaza Müdürü', department: 'Mağaza Operasyonları', location: 'Kanyon', pw: 'user' },
  { username: 'murat.celik', legacy: 'depo', full_name: 'Murat Çelik', role: 'user', title: 'Depo Sorumlusu', department: 'Depo', location: 'Lojistik', pw: 'user' },
  { username: 'selin.yildiz', legacy: 'muhasebe', full_name: 'Selin Yıldız', role: 'user', title: 'Muhasebe Uzmanı', department: 'Muhasebe', location: 'Merkez', pw: 'user' },
  { username: 'deniz.koc', legacy: 'ik', full_name: 'Deniz Koç', role: 'user', title: 'İK Uzmanı', department: 'İnsan Kaynakları', location: 'Merkez', pw: 'user' }
];

module.exports = { PEOPLE };
