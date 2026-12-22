document.addEventListener("DOMContentLoaded", async function () {
  if (typeof window.supabase === "undefined") return;

  const url = 'https://' + 'hxhydkaqiyrikzxrgrqp.supabase.co';
  const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4aHlka2FxaXlyaWt6eHJncnFwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3OTQ0NjgsImV4cCI6MjExMzM3MDQ2OH0._hEEVko4x1SeK1ihjd0jdjuaLEbTTtuwa6lirmR717Q'.trim();
  const client = window.supabase.createClient(url, key);

  const { data } = await client.from('pengaturan_desa').select('*');
  if (!data || data.length === 0) return;

  const cfg = {};
  data.forEach(item => { cfg[item.kunci] = item.nilai; });

  // 1. Perbarui Nama Desa di Navigasi & Footer
  document.querySelectorAll('.brand, footer h3').forEach(el => {
    if (cfg.nama_desa) el.textContent = cfg.nama_desa;
  });

  // 2. Perbarui Kontak di Footer
  const footerCols = document.querySelectorAll('footer p');
  if (footerCols.length >= 2 && cfg.alamat_kantor) {
    footerCols[1].innerHTML = `${cfg.alamat_kantor}<br>${cfg.jam_layanan || ''}<br>Email: ${cfg.email_desa || ''}`;
  }

  // 3. Perbarui Hero Beranda (index.html)
  const heroH1 = document.querySelector('header h1');
  const heroP = document.querySelector('header p');
  if (heroH1 && cfg.slogan_hero) heroH1.textContent = cfg.slogan_hero;
  if (heroP && cfg.deskripsi_hero) heroP.textContent = cfg.deskripsi_hero;

  // 4. Perbarui Halaman Profil (profil.html)
  if (window.location.pathname.includes('profil.html')) {
    const cards = document.querySelectorAll('.two-col .card');
    if (cards.length >= 2) {
      const pTentang = cards[0].querySelector('p');
      if (pTentang && cfg.tentang_desa) pTentang.textContent = cfg.tentang_desa;

      const ulBatas = cards[0].querySelector('ul');
      if (ulBatas && cfg.batas_utara) {
        ulBatas.innerHTML = `
          <li><strong>Sebelah Utara:</strong> ${cfg.batas_utara}</li>
          <li><strong>Sebelah Selatan:</strong> ${cfg.batas_selatan}</li>
          <li><strong>Sebelah Timur:</strong> ${cfg.batas_timur}</li>
          <li><strong>Sebelah Barat:</strong> ${cfg.batas_barat}</li>
        `;
      }

      const pAlamat = cards[0].querySelectorAll('p')[2];
      if (pAlamat && cfg.alamat_kantor) {
        pAlamat.innerHTML = `<strong>Alamat Kantor Balai Desa:</strong><br>${cfg.alamat_kantor} | ${cfg.jam_layanan}`;
      }

      const pVisi = cards[1].querySelector('p');
      if (pVisi && cfg.visi_desa) pVisi.textContent = `"${cfg.visi_desa}"`;

      const ulMisi = cards[1].querySelector('ul');
      if (ulMisi && cfg.misi_desa) {
        ulMisi.innerHTML = cfg.misi_desa.split('\n').filter(m => m.trim() !== '').map(m => `<li>${m}</li>`).join('');
      }
    }

    const staffNames = document.querySelectorAll('.staff-name');
    const keysStaff = ['kades', 'sekdes', 'kaur_keuangan', 'kaur_umum', 'kasi_pemerintahan', 'kasi_pelayanan'];
    staffNames.forEach((el, i) => {
      if (cfg[keysStaff[i]]) el.textContent = cfg[keysStaff[i]];
    });
  }

  // 5. Perbarui Halaman Statistik & APBDes (transparansi.html)
  if (window.location.pathname.includes('transparansi.html')) {
    const statNums = document.querySelectorAll('.stat-num');
    const keysStat = ['total_jiwa', 'total_kk', 'total_laki', 'total_perempuan'];
    statNums.forEach((el, i) => {
      if (cfg[keysStat[i]]) el.textContent = cfg[keysStat[i]];
    });

    const apbHeads = document.querySelectorAll('.apb-head');
    const keysApb = ['apb_pemerintahan', 'apb_pembangunan', 'apb_pembinaan', 'apb_pemberdayaan'];
    apbHeads.forEach((el, i) => {
      const spans = el.querySelectorAll('span');
      if (spans.length >= 2 && cfg[keysApb[i]]) {
        spans[1].textContent = cfg[keysApb[i]];
      }
    });
  }
});
