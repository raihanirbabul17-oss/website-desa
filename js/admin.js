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
  let bersih = no.replace(/[^0-9]/g, '');
  if (bersih.startsWith('0')) bersih = '62' + bersih.slice(1);
  return bersih;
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

// Muat dan Simpan Pengaturan Teks Website
async function muatPengaturan() {
  const { data } = await db.from('pengaturan_desa').select('*');
  if (!data) return;
  const mapData = {};
  data.forEach(row => { mapData[row.kunci] = row.nilai; });
  document.querySelectorAll('[data-kunci]').forEach(input => {
    const k = input.getAttribute('data-kunci');
    if (mapData[k] !== undefined) input.value = mapData[k];
  });
}

document.querySelectorAll('.form-pengaturan').forEach(form => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const updates = [];
    form.querySelectorAll('[data-kunci]').forEach(input => {
      updates.push({ kunci: input.getAttribute('data-kunci'), nilai: input.value });
    });
    const { error } = await db.from('pengaturan_desa').upsert(updates);
    if (error) alert('Gagal menyimpan: ' + error.message);
    else alert('Perubahan berhasil disimpan ke website!');
  });
});

// 1. Layanan Surat & Pengaduan Masuk (layanan_warga)
async function muatLayanan() {
  const { data, error } = await db.from('layanan_warga').select('*').order('id', { ascending: false });
  const tbody = document.getElementById('tabel-layanan');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (error) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 5;
    c.textContent = 'Gagal memuat data: ' + error.message;
    return;
  }

  if (!data || data.length === 0) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 5;
    c.textContent = 'Belum ada permohonan masuk.';
    return;
  }

  data.forEach(item => {
    const r = tbody.insertRow();
    r.insertCell().innerHTML = '<strong>' + item.nama_pemohon + '</strong><br><small style="color:#64748b;">NIK: ' + item.nik + '</small>';
    r.insertCell().textContent = item.jenis_layanan;
    r.insertCell().textContent = item.keterangan || '-';
    r.insertCell().textContent = item.no_wa || '-';

    const cAksi = r.insertCell();
    const isPengaduan = item.jenis_layanan === 'Pengaduan Warga';
    const waNum = formatNomorWA(item.no_wa);

    if (!isPengaduan) {
      const btnPdf = document.createElement('button');
      btnPdf.type = 'button';
      btnPdf.className = 'btn-sm btn-blue';
      btnPdf.textContent = 'Setujui & Buat PDF';
      btnPdf.onclick = () => prosesTerbitkanSurat(item);
      cAksi.appendChild(btnPdf);
    } else if (waNum) {
      const pesan = encodeURIComponent('Halo ' + item.nama_pemohon + ', terima kasih atas pengaduan/aspirasi Anda kepada Pemerintah Desa.');
      const linkWa = document.createElement('a');
      linkWa.className = 'btn-wa';
      linkWa.href = 'https://' + 'wa.me/' + waNum + '?text=' + pesan;
      linkWa.target = '_blank';
      linkWa.textContent = 'Balas WA';
      cAksi.appendChild(linkWa);
    }

    const btnHapus = document.createElement('button');
    btnHapus.type = 'button';
    btnHapus.className = 'btn-sm btn-red';
    btnHapus.textContent = isPengaduan ? 'Selesai' : 'Hapus';
    btnHapus.onclick = () => hapusPermohonan(item.id);
    cAksi.appendChild(btnHapus);
  });
}

// Proses Setujui & Pindahkan ke surat_keterangan (status: pending -> Apps Script buat PDF)
async function prosesTerbitkanSurat(item) {
  const tahun = new Date().getFullYear();
  const noDefault = '470/' + String(item.id).padStart(3, '0') + '/DS/' + tahun;
  const noSurat = prompt('Konfirmasi Nomor Surat Resmi:', noDefault);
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

  if (error) {
    alert('Gagal menerbitkan surat: ' + error.message);
    return;
  }

  await db.from('layanan_warga').delete().eq('id', item.id);
  alert('Berhasil! Surat masuk antrean cetak PDF otomatis. Tunggu ±1 menit lalu klik Refresh.');
  muatLayanan();
  muatArsipSurat();
}

async function hapusPermohonan(id) {
  if (!confirm('Hapus data permohonan ini?')) return;
  await db.from('layanan_warga').delete().eq('id', id);
  muatLayanan();
}

// 2. Arsip Surat Diterbitkan & Link PDF (surat_keterangan)
async function muatArsipSurat() {
  const tbody = document.getElementById('tabel-arsip-surat');
  if (!tbody) return;

  const { data, error } = await db.from('surat_keterangan').select('*').order('id', { ascending: false });
  tbody.innerHTML = '';

  if (error) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 5;
    c.textContent = 'Gagal memuat arsip: ' + error.message;
    return;
  }

  if (!data || data.length === 0) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 5;
    c.textContent = 'Belum ada surat yang diterbitkan.';
    return;
  }

  data.forEach(s => {
    const r = tbody.insertRow();
    r.insertCell().innerHTML = '<strong>' + (s.no_surat || '-') + '</strong>';
    r.insertCell().innerHTML = s.nama_pemohon + '<br><small style="color:#64748b;">NIK: ' + s.nik + '</small>';
    r.insertCell().textContent = s.jenis_surat;

    const siap = s.status === 'selesai' && s.file_url;
    const cStatus = r.insertCell();
    const badge = document.createElement('span');
    badge.className = 'badge ' + (siap ? 'badge-done' : 'badge-wait');
    badge.textContent = siap ? 'Selesai (PDF Siap)' : 'Memproses PDF...';
    cStatus.appendChild(badge);

    const cAksi = r.insertCell();
    if (siap) {
      const linkPdf = document.createElement('a');
      linkPdf.className = 'btn-sm btn-blue';
      linkPdf.href = s.file_url;
      linkPdf.target = '_blank';
      linkPdf.textContent = 'Unduh PDF';
      cAksi.appendChild(linkPdf);

      const waNum = formatNomorWA(s.no_wa);
      if (waNum) {
        const teksWA = 'Halo Sdr/i *' + s.nama_pemohon + '*,\n\nPengajuan *' + s.jenis_surat + '* (No: ' + s.no_surat + ') telah selesai diterbitkan oleh Pemerintah Desa.\n\nSilakan unduh file PDF surat Anda melalui tautan berikut:\n' + s.file_url + '\n\nTerima kasih.';
        const linkWa = document.createElement('a');
        linkWa.className = 'btn-wa';
        linkWa.href = 'https://' + 'wa.me/' + waNum + '?text=' + encodeURIComponent(teksWA);
        linkWa.target = '_blank';
        linkWa.textContent = 'Kirim WA';
        cAksi.appendChild(linkWa);
      }
    } else {
      cAksi.innerHTML = '<small style="color:#64748b;">Tunggu ±1 menit</small>';
    }
  });
}

// Berita
document.getElementById('form-berita').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await db.from('berita').insert([{
    judul: document.getElementById('judul_berita').value,
    kategori: document.getElementById('kategori_berita').value,
    isi: document.getElementById('isi_berita').value
  }]);
  if (error) alert('Gagal: ' + error.message);
  else { alert('Berita berhasil diterbitkan!'); e.target.reset(); muatDaftarBerita(); }
});

async function muatDaftarBerita() {
  const { data } = await db.from('berita').select('id, judul').order('id', { ascending: false });
  const tbody = document.getElementById('tabel-berita');
  tbody.innerHTML = '';
  if (!data || data.length === 0) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 2;
    c.textContent = 'Belum ada berita.';
    return;
  }
  data.forEach(b => {
    const r = tbody.insertRow();
    r.insertCell().textContent = b.judul;
    const btn = document.createElement('button');
    btn.className = 'btn-sm btn-red';
    btn.textContent = 'Hapus';
    btn.onclick = () => hapusData('berita', b.id);
    r.insertCell().appendChild(btn);
  });
}

// UMKM
document.getElementById('form-umkm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await db.from('umkm').insert([{
    nama_produk: document.getElementById('nama_produk').value,
    pemilik: document.getElementById('pemilik_umkm').value,
