const test = require("node:test");
const assert = require("node:assert/strict");
const { validasiPendaftaran, netralkanFormula, kunciDuplikat } = require("../validasi.js");

const DAFTAR_DESA = { Rawamangun: ["Kelompok A"], "Pasar Rumput": ["Kelompok B"] };
const VALID = {
  nama: "Ahmad Fauzi",
  desa: "Rawamangun",
  kelompok: "Kelompok A",
  kategori: "Remaja",
  jamDatang: "19:05",
  jenisKelamin: "Laki-laki",
};
const periksa = (ubahan) => validasiPendaftaran({ ...VALID, ...ubahan }, DAFTAR_DESA);

test("data lengkap diterima dan spasi dirapikan", () => {
  const hasil = periksa({ nama: "  Ahmad   Fauzi " });
  assert.equal(hasil.ok, true);
  assert.equal(hasil.data.nama, "Ahmad Fauzi");
});

test("setiap isian yang salah ditolak pada kolomnya", () => {
  const kasus = {
    nama: "Al",
    desa: "Desa Lain",
    kelompok: "Kelompok B",
    kategori: "Dewasa",
    jamDatang: "24:00",
    jenisKelamin: "",
  };
  for (const [kolom, nilai] of Object.entries(kasus)) {
    const hasil = periksa({ [kolom]: nilai });
    assert.equal(hasil.ok, false, kolom);
    assert.ok(hasil.errors[kolom], kolom);
  }
});

test("input bukan objek atau bukan teks ditolak tanpa crash", () => {
  assert.equal(validasiPendaftaran(null, DAFTAR_DESA).ok, false);
  assert.equal(periksa({ nama: 12345 }).ok, false);
  assert.equal(periksa({ desa: "constructor" }).ok, false);
});

test("nilai yang bisa dibaca sebagai formula dinetralkan", () => {
  assert.equal(netralkanFormula("=1+1"), "'=1+1");
  assert.equal(netralkanFormula("@cmd"), "'@cmd");
  assert.equal(netralkanFormula("Budi"), "Budi");
});

test("kunci duplikat mengabaikan huruf besar dan spasi", () => {
  assert.equal(
    kunciDuplikat({ ...VALID, nama: "AHMAD  FAUZI " }),
    kunciDuplikat(VALID),
  );
});
