# Registrasi Kedatangan Pengajian

Halaman statis (GitHub Pages) yang mengirim data ke Google Sheets lewat Apps Script.

## Pasang
1. Isi judul acara di `config.js`. Nama kelompok diisi di tab `Database` pada sheet: baris 1 nama desa, di bawahnya nama kelompok (`config.js` hanya cadangan).
2. Buat Google Sheet baru (jangan dibagikan publik), buka **Extensions > Apps Script**.
3. Buat tiga file dan salin isinya: `Code` (dari `apps-script/Code.gs`), `config` (`config.js`), `validasi` (`validasi.js`).
   Jika proyek skrip dibuat terpisah (bukan lewat menu Extensions di sheet), tambahkan properti skrip `ID_SPREADSHEET` (ID dari URL sheet) di **Project Settings**.
4. Di editor, pilih fungsi `siapkanKodeAcara` lalu **Run**. Izinkan akses; log mencetak link peserta. Kode tersimpan di Script Properties, jangan ditulis di repo.
5. **Deploy > New deployment > Web app**: Execute as **Me**, Who has access **Anyone**.
6. Tempel URL `/exec` ke `urlApi` di `config.js`.
7. Unggah ke GitHub, aktifkan **Settings > Pages** (branch `main`, folder root).
8. Link peserta: `https://<user>.github.io/<repo>/#k=<KODE_ACARA>`.

Mengubah `config.js` atau `validasi.js` setelah deploy: salin ulang ke Apps Script, lalu **Manage deployments > Edit > New version**.

## Test
    node --test tests/validasi.test.js

## Cek sebelum hari acara
- Buka link di HP yang login banyak akun Google, kirim, pastikan baris masuk.
- Kirim nama yang sama dua kali: harus "sudah tercatat".
- Ubah kode di link: harus ditolak.
- Minta 5 orang mengirim bersamaan: semua baris masuk.
- Hapus baris percobaan.
