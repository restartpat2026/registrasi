// Penerima data. Butuh dua file pendamping di proyek Apps Script: config dan validasi.
// Jalankan siapkanKodeAcara sekali: membuat kode acara dan mencetak link peserta.
const NAMA_SHEET = "Kehadiran";
const NAMA_SHEET_DATABASE = "Database";
const JUDUL_KOLOM = [
  "Waktu server", "Nama", "Desa", "Kelompok",
  "Kategori", "Jam datang", "Jenis kelamin",
];
const BATAS_TUNGGU_KUNCI_MS = 20000;
const ALAMAT_HALAMAN = "https://restartpat2026.github.io/registrasi/";
const PANJANG_KODE = 8;

function siapkanKodeAcara() {
  const properti = PropertiesService.getScriptProperties();
  let kode = properti.getProperty("KODE_ACARA");
  if (!kode) {
    kode = Utilities.getUuid().replace(/-/g, "").slice(0, PANJANG_KODE);
    properti.setProperty("KODE_ACARA", kode);
  }
  console.log("Link peserta: " + ALAMAT_HALAMAN + "#k=" + kode);
}

function doPost(event) {
  try {
    const kiriman = JSON.parse(event.postData.contents);
    if (!kodeBenar(kiriman.kode)) {
      return balas("ditolak", "Kode acara salah. Minta link terbaru dari panitia.");
    }
    if (kiriman.aksi === "daftar") {
      return balas("ok", "", { daftarDesa: ambilDaftarDesa() });
    }
    const hasil = validasiPendaftaran(kiriman.data, ambilDaftarDesa());
    if (!hasil.ok) {
      return balas("ditolak", Object.values(hasil.errors).join(" "));
    }
    return simpan(hasil.data);
  } catch (error) {
    console.error(error);
    return balas("gagal", "Server sedang bermasalah. Coba kirim lagi.");
  }
}

function kodeBenar(kode) {
  const kodeAcara = PropertiesService.getScriptProperties().getProperty("KODE_ACARA");
  return Boolean(kodeAcara) && kode === kodeAcara;
}

// Kunci mencegah dua pendaftar menulis atau lolos cek ganda bersamaan.
function simpan(data) {
  const kunci = LockService.getScriptLock();
  kunci.waitLock(BATAS_TUNGGU_KUNCI_MS);
  try {
    const sheet = ambilSheet();
    if (sudahTercatat(sheet, data)) {
      return balas("duplikat", "Nama ini sudah tercatat hadir.");
    }
    tambahBaris(sheet, data);
    SpreadsheetApp.flush();
    return balas("ok", "Kehadiran tercatat.");
  } finally {
    kunci.releaseLock();
  }
}

// Proyek yang berdiri sendiri tidak punya spreadsheet aktif, jadi ID-nya
// disimpan di properti skrip ID_SPREADSHEET.
function ambilBuku() {
  const id = PropertiesService.getScriptProperties().getProperty("ID_SPREADSHEET");
  const buku = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!buku) throw new Error("Properti skrip ID_SPREADSHEET belum diisi.");
  return buku;
}

// Tab Database: baris 1 nama desa, di bawahnya nama kelompok.
// Selama tab belum ada atau masih kosong, daftar di config yang dipakai.
function ambilDaftarDesa() {
  const sheet = ambilBuku().getSheetByName(NAMA_SHEET_DATABASE);
  if (!sheet) return KONFIGURASI.daftarDesa;
  const [judul, ...isi] = sheet.getDataRange().getValues();
  const daftar = {};
  judul.forEach((desa, kolom) => {
    const nama = String(desa).trim();
    const kelompok = isi.map((baris) => String(baris[kolom]).trim()).filter(Boolean);
    if (nama && kelompok.length) daftar[nama] = kelompok;
  });
  return Object.keys(daftar).length ? daftar : KONFIGURASI.daftarDesa;
}

function ambilSheet() {
  const buku = ambilBuku();
  const sheet = buku.getSheetByName(NAMA_SHEET) || buku.insertSheet(NAMA_SHEET);
  if (sheet.getLastRow() === 0) sheet.appendRow(JUDUL_KOLOM);
  return sheet;
}

function sudahTercatat(sheet, data) {
  const jumlahBaris = sheet.getLastRow() - 1;
  if (jumlahBaris < 1) return false;
  const kunciBaru = kunciDuplikat(data);
  return sheet
    .getRange(2, 2, jumlahBaris, 3)
    .getValues()
    .some(([nama, desa, kelompok]) => kunciDuplikat({ nama, desa, kelompok }) === kunciBaru);
}

function tambahBaris(sheet, data) {
  const teks = [
    data.nama, data.desa, data.kelompok,
    data.kategori, data.jamDatang, data.jenisKelamin,
  ].map(netralkanFormula);
  const nomorBaris = sheet.getLastRow() + 1;
  // Format teks supaya jam "07:05" tidak diubah menjadi tanggal.
  sheet.getRange(nomorBaris, 2, 1, teks.length).setNumberFormat("@");
  sheet.getRange(nomorBaris, 1, 1, teks.length + 1).setValues([[new Date(), ...teks]]);
}

function balas(status, pesan, tambahan) {
  return ContentService.createTextOutput(JSON.stringify({ status, pesan, ...tambahan }))
    .setMimeType(ContentService.MimeType.JSON);
}
