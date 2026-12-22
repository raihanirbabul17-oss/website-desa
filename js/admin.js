const SUPABASE_URL = 'https://' + 'hxhydkaqiyrikzxrgrqp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4aHlka2FxaXlyaWt6eHJncnFwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3OTQ0NjgsImV4cCI6MjExMzM3MDQ2OH0._hEEVko4x1SeK1ihjd0jdjuaLEbTTtuwa6lirmR717Q'.trim();
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function pindahMenu(idPanel, tombol) {
  document.querySelectorAll('.panel-menu').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.getElementById(idPanel).classList.remove('hidden');
  tombol.classList.add('active');
}

async function cekSesi() {
  const { data: { session } } = await db.auth.getSession();
  const loginBox = document.getElementById('login-section');
  const dashBox = document.getElementById('dashboard-section');
  if (session) {
    loginBox.classList.add('hidden');
    dashBox.classList.remove('hidden');
    muatLayanan();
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

// Layanan Surat
async function muatLayanan() {
  const { data } = await db.from('layanan_warga').select('*').order('id', { ascending: false });
  const tbody = document.getElementById('tabel-layanan');
  tbody.innerHTML = '';
  if (!data || data.length === 0) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 5;
    c.textContent = 'Belum ada permohonan masuk.';
    return;
  }
  data.forEach(item => {
    const r = tbody.insertRow();
    r.insertCell().innerHTML = '<strong>' + item.nama_pemohon + '</strong><br><small>NIK: ' + item.nik + '</small>';
    r.insertCell().textContent = item.jenis_layanan;
    r.insertCell().textContent = item.keterangan || '-';

    const cStatus = r.insertCell();
    const span = document.createElement('span');
    span.className = 'badge ' + (item.status === 'Selesai' ? 'badge-done' : 'badge-wait');
    span.textContent = item.status;
    cStatus.appendChild(span);

    const cAksi = r.insertCell();
    const btnDone = document.createElement('button');
    btnDone.className = 'btn-sm btn-blue';
    btnDone.textContent = 'Selesai';
    btnDone.onclick = () => ubahStatus(item.id, 'Selesai');
    cAksi.appendChild(btnDone);

    const waNum = (item.no_wa || '').replace(/^0/, '62').replace(/[^0-9]/g, '');
    const pesan = encodeURIComponent('Halo ' + item.nama_pemohon + ', permohonan ' + item.jenis_layanan + ' Anda telah diproses Pemerintah Desa.');
    const linkWa = document.createElement('a');
    linkWa.className = 'btn-wa';
    linkWa.href = 'https://' + 'wa.me/' + waNum + '?text=' + pesan;
    linkWa.target = '_blank';
    linkWa.textContent = 'Hubungi WA';
    cAksi.appendChild(linkWa);
  });
}

async function ubahStatus(id, statusBaru) {
  await db.from('layanan_warga').update({ status: statusBaru }).eq('id', id);
  muatLayanan();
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
    harga: parseInt(document.getElementById('harga_umkm').value, 10),
    no_wa: document.getElementById('wa_umkm').value,
    foto_url: document.getElementById('foto_umkm').value || null
  }]);
  if (error) alert('Gagal: ' + error.message);
  else { alert('Produk UMKM berhasil ditambahkan!'); e.target.reset(); muatDaftarUMKM(); }
});

async function muatDaftarUMKM() {
  const { data } = await db.from('umkm').select('id, nama_produk, harga').order('id', { ascending: false });
  const tbody = document.getElementById('tabel-umkm');
  tbody.innerHTML = '';
  if (!data || data.length === 0) {
    const c = tbody.insertRow().insertCell();
    c.colSpan = 3;
    c.textContent = 'Belum ada produk.';
    return;
  }
  data.forEach(u => {
    const r = tbody.insertRow();
    r.insertCell().textContent = u.nama_produk;
    r.insertCell().textContent = 'Rp ' + u.harga;
    const btn = document.createElement('button');
    btn.className = 'btn-sm btn-red';
    btn.textContent = 'Hapus';
    btn.onclick = () => hapusData('umkm', u.id);
    r.insertCell().appendChild(btn);
  });
}

async function hapusData(tabel, id) {
  if (!confirm('Yakin ingin menghapus data ini?')) return;
  await db.from(tabel).delete().eq('id', id);
  if (tabel === 'berita') muatDaftarBerita();
  if (tabel === 'umkm') muatDaftarUMKM();
}

cekSesi();
