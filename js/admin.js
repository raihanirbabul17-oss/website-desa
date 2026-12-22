const SUPABASE_URL = 'https://' + 'hxhydkaqiyrikzxrgrqp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4aHlka2FxaXlyaWt6eHJncnFwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3OTQ0NjgsImV4cCI6MjExMzM3MDQ2OH0._hEEVko4x1SeK1ihjd0jdjuaLEbTTtuwa6lirmR717Q'.trim();
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function pindahMenu(idPanel, tombol) {
  document.querySelectorAll('.panel-menu').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.getElementById(idPanel).classList.remove('hidden');
  tombol.classList.add('active');
}

function formatNomorWA(no) {
  if (!no) return '';
  let b = no.replace(/[^0-9]/g, '');
  return b.startsWith('0') ? '62' + b.slice(1) : b;
}

async function cekSesi() {
  const { data: { session } } = await db.auth.getSession();
  const loginBox = document.getElementById('login-section');
  const dashBox = document.getElementById('dashboard-section');
  if (session) {
    loginBox.classList.add('hidden');
    dashBox.classList.remove('hidden');
    muatLayanan();
    muatArsipSurat();
    muatDaftarBerita();
    muatDaftarUMKM();
    muatPengaturan();
  } else {
    loginBox.classList.remove('hidden');
    dashBox.classList.add('hidden');
  }
}

document.getElementById('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('btn-login');
  btn.textContent = 'Memproses...';
  btn.disabled = true;

  const { error } = await db.auth.signInWithPassword({
    email: document.getElementById('email').value.trim(),
    password: document.getElementById('password').value
  });

  btn.textContent = 'Masuk Dashboard';
  btn.disabled = false;
  if (error) alert('Login gagal: ' + error.message);
  else cekSesi();
});

document.getElementById('btn-logout').addEventListener('click', async () => {
  await db.auth.signOut();
  cekSesi();
});

async function muatPengaturan() {
  const { data } = await db.from('pengaturan_desa').select('*');
  if (!data) return;
  const map = {};
  data.forEach(r => { map[r.kunci] = r.nilai; });
  document.querySelectorAll('[data-kunci]').forEach(el => {
    const k = el.getAttribute('data-kunci');
    if (map[k] !== undefined) el.value = map[k];
  });
}

document.querySelectorAll('.form-pengaturan').forEach(form => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const updates = [];
    form.querySelectorAll('[data-kunci]').forEach(el => {
      updates.push({ kunci: el.getAttribute('data-kunci'), nilai: el.value });
    });
    const { error } = await db.from('pengaturan_desa').upsert(updates);
    alert(error ? 'Gagal: ' + error.message : 'Perubahan berhasil disimpan!');
  });
});

async function muatLayanan() {
  const { data, error } = await db.from('layanan_warga').select('*').order('id', { ascending: false });
  const tbody = document.getElementById('tabel-layanan');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (error || !data || data.length === 0) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 5;
    c.textContent = error ? 'Error: ' + error.message : 'Belum ada permohonan masuk.';
    return;
  }

  data.forEach(item => {
    const r = tbody.insertRow();
    r.insertCell().innerHTML = '<strong>' + item.nama_pemohon + '</strong><br><small>NIK: ' + item.nik + '</small>';
    r.insertCell().textContent = item.jenis_layanan;
    r.insertCell().textContent = item.keterangan || '-';
    r.insertCell().textContent = item.no_wa || '-';

    const cAksi = r.insertCell();
    const isAduan = item.jenis_layanan === 'Pengaduan Warga';
    const wa = formatNomorWA(item.no_wa);

    if (!isAduan) {
      const bPdf = document.createElement('button');
      bPdf.type = 'button';
      bPdf.className = 'btn-sm btn-blue';
      bPdf.textContent = 'Setujui & Buat PDF';
      bPdf.onclick = () => prosesTerbitkanSurat(item);
      cAksi.appendChild(bPdf);
    } else if (wa) {
      const aWa = document.createElement('a');
      aWa.className = 'btn-wa';
      aWa.href = 'https://' + 'wa.me/' + wa + '?text=' + encodeURIComponent('Halo ' + item.nama_pemohon + ', terima kasih atas laporan Anda.');
      aWa.target = '_blank';
      aWa.textContent = 'Balas WA';
      cAksi.appendChild(aWa);
    }

    const bDel = document.createElement('button');
    bDel.type = 'button';
    bDel.className = 'btn-sm btn-red';
    bDel.textContent = isAduan ? 'Selesai' : 'Hapus';
    bDel.onclick = () => hapusPermohonan(item.id);
    cAksi.appendChild(bDel);
  });
}

async function prosesTerbitkanSurat(item) {
  const noDefault = '470/' + String(item.id).padStart(3, '0') + '/DS/' + new Date().getFullYear();
  const noSurat = prompt('Konfirmasi Nomor Surat:', noDefault);
  if (!noSurat) return;

  const { error } = await db.from('surat_keterangan').insert([{
    no_surat: noSurat,
    nik: item.nik,
    nama_pemohon: item.nama_pemohon,
    jenis_surat: item.jenis_layanan,
    keperluan: item.keterangan,
    no_wa: item.no_wa || '',
    status: 'pending'
  }]);

  if (error) { alert('Gagal: ' + error.message); return; }
  await db.from('layanan_warga').delete().eq('id', item.id);
  alert('Surat masuk antrean PDF! Tunggu 1 menit lalu klik Refresh.');
  muatLayanan();
  muatArsipSurat();
}

async function hapusPermohonan(id) {
  if (!confirm('Hapus permohonan ini?')) return;
  await db.from('layanan_warga').delete().eq('id', id);
  muatLayanan();
}

async function muatArsipSurat() {
  const tbody = document.getElementById('tabel-arsip-surat');
  if (!tbody) return;
  const { data, error } = await db.from('surat_keterangan').select('*').order('id', { ascending: false });
  tbody.innerHTML = '';

  if (error || !data || data.length === 0) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 5;
    c.textContent = error ? 'Error: ' + error.message : 'Belum ada surat diterbitkan.';
    return;
  }

  data.forEach(s => {
    const r = tbody.insertRow();
    r.insertCell().innerHTML = '<strong>' + (s.no_surat || '-') + '</strong>';
    r.insertCell().innerHTML = s.nama_pemohon + '<br><small>NIK: ' + s.nik + '</small>';
    r.insertCell().textContent = s.jenis_surat;

    const siap = s.status === 'selesai' && s.file_url;
    const badge = document.createElement('span');
    badge.className = 'badge ' + (siap ? 'badge-done' : 'badge-wait');
    badge.textContent = siap ? 'Selesai' : 'Memproses PDF...';
    r.insertCell().appendChild(badge);

    const cAksi = r.insertCell();
    if (siap) {
      const aPdf = document.createElement('a');
      aPdf.className = 'btn-sm btn-blue';
      aPdf.href = s.file_url;
      aPdf.target = '_blank';
      aPdf.textContent = 'Unduh PDF';
      cAksi.appendChild(aPdf);

      const wa = formatNomorWA(s.no_wa);
      if (wa) {
        const msg = 'Halo ' + s.nama_pemohon + ', surat ' + s.jenis_surat + ' (' + s.no_surat + ') sudah selesai. Unduh PDF: ' + s.file_url;
        const aWa = document.createElement('a');
        aWa.className = 'btn-wa';
        aWa.href = 'https://' + 'wa.me/' + wa + '?text=' + encodeURIComponent(msg);
        aWa.target = '_blank';
        aWa.textContent = 'Kirim WA';
        cAksi.appendChild(aWa);
      }
    } else {
      cAksi.textContent = 'Tunggu ±1 menit';
    }
  });
}

document.getElementById('form-berita').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await db.from('berita').insert([{
    judul: document.getElementById('judul_berita').value,
    kategori: document.getElementById('kategori_berita').value,
    isi: document.getElementById('isi_berita').value
  }]);
  if (error) alert('Gagal: ' + error.message);
  else { alert('Berita diterbitkan!'); e.target.reset(); muatDaftarBerita(); }
});

async function muatDaftarBerita() {
  const { data } = await db.from('berita').select('id, judul').order('id', { ascending: false });
  const tbody = document.getElementById('tabel-berita');
  tbody.innerHTML = '';
  if (!data || data.length === 0) {
    const c = tbody.insertRow().insertCell(); c.colSpan = 2; c.textContent = 'Belum ada berita.'; return;
  }
  data.forEach(b => {
    const r = tbody.insertRow();
    r.insertCell().textContent = b.judul;
    const btn = document.createElement('button');
    btn.className = 'btn-sm btn-red'; btn.textContent = 'Hapus';
    btn.onclick = () => hapusData('berita', b.id);
    r.insertCell().appendChild(btn);
  });
}

document.getElementById('form-umkm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await db.from('umkm').insert([{
    nama_produk: document.getElementById('nama_produk').value,
    pemilik: document.getElementById('pemilik_umkm').value,
    harga: parseInt(document.getElementById('harga_umkm').value, 10),
    no_wa: document.getElementById('wa_umkm').value,
    foto_url: document.getElementById('foto_umkm').value || null
  }]);
  if (error) alert('Gagal: ' + error.message);
  else { alert('Produk ditambahkan!'); e.target.reset(); muatDaftarUMKM(); }
});

async function muatDaftarUMKM() {
  const { data } = await db.from('umkm').select('id, nama_produk, harga').order('id', { ascending: false });
  const tbody = document.getElementById('tabel-umkm');
  tbody.innerHTML = '';
  if (!data || data.length === 0) {
    const c = tbody.insertRow().insertCell(); c.colSpan = 3; c.textContent = 'Belum ada produk.'; return;
  }
  data.forEach(u => {
    const r = tbody.insertRow();
    r.insertCell().textContent = u.nama_produk;
    r.insertCell().textContent = 'Rp ' + u.harga;
    const btn = document.createElement('button');
    btn.className = 'btn-sm btn-red'; btn.textContent = 'Hapus';
    btn.onclick = () => hapusData('umkm', u.id);
    r.insertCell().appendChild(btn);
  });
}

async function hapusData(tabel, id) {
  if (!confirm('Hapus data ini?')) return;
  await db.from(tabel).delete().eq('id', id);
