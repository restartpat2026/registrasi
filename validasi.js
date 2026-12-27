// Logika murni, dipakai halaman web, Apps Script, dan test.
const PILIHAN_KATEGORI = ["Remaja", "Pra-remaja"];
const PILIHAN_JENIS_KELAMIN = ["Laki-laki", "Perempuan"];
const PANJANG_NAMA = { min: 3, maks: 80 };
const POLA_JAM = /^([01]\d|2[0-3]):[0-5]\d$/;
const POLA_AWAL_FORMULA = /^[=+\-@]/;

function rapikanTeks(nilai) {
  return typeof nilai === "string" ? nilai.trim().replace(/\s+/g, " ") : "";
}

function validasiPendaftaran(input, daftarDesa) {
  const sumber = input || {};
  const data = {
    nama: rapikanTeks(sumber.nama),
    desa: rapikanTeks(sumber.desa),
    kelompok: rapikanTeks(sumber.kelompok),
    kategori: rapikanTeks(sumber.kategori),
    jamDatang: rapikanTeks(sumber.jamDatang),
    jenisKelamin: rapikanTeks(sumber.jenisKelamin),
  };
  const errors = {};
  const desaDikenal = Object.prototype.hasOwnProperty.call(daftarDesa, data.desa);

  if (data.nama.length < PANJANG_NAMA.min || data.nama.length > PANJANG_NAMA.maks) {
    errors.nama = `Nama ${PANJANG_NAMA.min}–${PANJANG_NAMA.maks} huruf.`;
  }
  if (!desaDikenal) errors.desa = "Pilih desa.";
  if (!desaDikenal || !daftarDesa[data.desa].includes(data.kelompok)) {
    errors.kelompok = "Pilih kelompok.";
  }
  if (!PILIHAN_KATEGORI.includes(data.kategori)) {
    errors.kategori = "Pilih remaja atau pra-remaja.";
  }
  if (!POLA_JAM.test(data.jamDatang)) errors.jamDatang = "Isi jam datang.";
  if (!PILIHAN_JENIS_KELAMIN.includes(data.jenisKelamin)) {
    errors.jenisKelamin = "Pilih laki-laki atau perempuan.";
  }

  return { ok: Object.keys(errors).length === 0, data, errors };
}

function netralkanFormula(teks) {
  return POLA_AWAL_FORMULA.test(teks) ? `'${teks}` : teks;
}

function kunciDuplikat({ nama, desa, kelompok }) {
  return [nama, desa, kelompok]
    .map((nilai) => rapikanTeks(String(nilai)).toLowerCase())
    .join("|");
}

if (typeof module !== "undefined") {
  module.exports = { validasiPendaftaran, netralkanFormula, kunciDuplikat };
}
