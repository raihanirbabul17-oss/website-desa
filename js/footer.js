document.addEventListener("DOMContentLoaded", function () {
  const footerHTML = `
    <footer style="background-color: #064e3b; color: #a7f3d0; padding: 40px 24px 24px; margin-top: 40px; font-size: 14px;">
      <div style="max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 24px; padding-bottom: 24px; border-bottom: 1px solid rgba(167, 243, 208, 0.2);">
        <div>
          <h3 style="color: #ffffff; font-size: 17px; margin-bottom: 8px;">PEMERINTAH DESA</h3>
          <p style="font-size: 13px; line-height: 1.6;">Portal resmi informasi publik, transparansi anggaran, dan pelayanan administrasi kependudukan berbasis digital.</p>
        </div>
        <div>
          <h4 style="color: #fcd34d; font-size: 14px; margin-bottom: 8px;">Tautan Cepat</h4>
          <ul style="list-style: none; padding: 0; font-size: 13px; line-height: 2;">
            <li><a href="profil.html" style="color: #d1fae5; text-decoration: none;">Profil & Perangkat Desa</a></li>
            <li><a href="transparansi.html" style="color: #d1fae5; text-decoration: none;">Statistik & APBDes</a></li>
            <li><a href="umkm.html" style="color: #d1fae5; text-decoration: none;">Lapak UMKM Warga</a></li>
            <li><a href="layanan.html" style="color: #d1fae5; text-decoration: none;">Layanan Surat Online</a></li>
          </ul>
        </div>
        <div>
          <h4 style="color: #fcd34d; font-size: 14px; margin-bottom: 8px;">Kontak Kantor Desa</h4>
          <p style="font-size: 13px; line-height: 1.7;">
            Jl. Raya Utama Desa No. 01<br>
            Senin – Jumat: 08.00 – 15.00 WIB<br>
            Email: pemdes@desa.id
          </p>
        </div>
      </div>
      <div style="text-align: center; padding-top: 18px; font-size: 12px; color: #6ee7b7;">
        &copy; 2026 Pemerintah Desa. Hak Cipta Dilindungi.
      </div>
    </footer>
  `;

  const wadahFooter = document.getElementById("footer-desa");
  if (wadahFooter) {
    wadahFooter.innerHTML = footerHTML;
  }
});
