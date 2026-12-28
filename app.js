// Alur halaman dan pengiriman. Aturan validasi ada di validasi.js, komponen di ui.js.
(() => {
  const BATAS_TUNGGU_MS = 30000;
  const elemen = (id) => document.getElementById(id);
  const form = elemen("form");
  const tombolKirim = elemen("kirim");
  const kotakStatus = elemen("status");
  const stempel = elemen("stempel");
  const panelSelesai = elemen("selesai");
  const kodeAcara = new URLSearchParams(location.hash.slice(1)).get("k");

  const dropdownKelompok = buatDropdown(document.querySelector('[data-dropdown="kelompok"]'));
  const dropdownDesa = buatDropdown(
    document.querySelector('[data-dropdown="desa"]'),
    perbaruiKelompok,
  );

  // Awalnya dari config.js, lalu diganti isi tab Database begitu server menjawab.
  let daftarDesa = KONFIGURASI.daftarDesa;
  let rodaJam = null;
  let rodaMenit = null;

  function catatWaktu() {
    if (rodaJam && rodaMenit) {
      form.elements.jamDatang.value = `${rodaJam.teks()}:${rodaMenit.teks()}`;
    }
  }

  function aturWaktuSekarang() {
    const sekarang = new Date();
    rodaJam.tetapkan(sekarang.getHours());
    rodaMenit.tetapkan(sekarang.getMinutes());
    catatWaktu();
  }

  function perbaruiKelompok(desa) {
    const daftar = daftarDesa[desa] || [];
    dropdownKelompok.isi(daftar, "Pilih...");
  }

  function isiPilihanDesa() {
    dropdownDesa.isi(Object.keys(daftarDesa), "Pilih...");
    perbaruiKelompok("");
  }

  async function muatDaftarDesa() {
    try {
      const balasan = await panggilServer({ aksi: "daftar" });
      if (!balasan.daftarDesa) return;
      if (JSON.stringify(balasan.daftarDesa) === JSON.stringify(daftarDesa)) return;
      daftarDesa = balasan.daftarDesa;
      isiPilihanDesa();
    } catch (error) {
      console.error(error); // tetap pakai daftar cadangan dari config.js
    }
  }

  function tampilkanStatus(pesan, adalahError = false) {
    kotakStatus.textContent = pesan;
    kotakStatus.classList.toggle("error", adalahError);
    kotakStatus.hidden = !pesan;
  }

  function tampilkanError(errors) {
    for (const tempat of form.querySelectorAll("[data-error]")) {
      tempat.textContent = errors[tempat.dataset.error] || "";
    }
  }

  function tampilkanForm() {
    stempel.hidden = true;
    panelSelesai.hidden = true;
    form.hidden = false;
    form.reset();
    isiPilihanDesa();
    tampilkanError({});
    tampilkanStatus("");
    // Roda baru bisa digulir setelah form terlihat.
    aturWaktuSekarang();
  }

  function tampilkanSelesai(status) {
    const sudahAda = status === "duplikat";
    elemen("stempel-teks").textContent = sudahAda ? "Sudah terdaftar" : "Terdaftar";
    stempel.classList.toggle("panjang", sudahAda);
    form.hidden = true;
    stempel.hidden = false;
    panelSelesai.hidden = false;
    window.scrollTo(0, 0);
    elemen("lagi").focus({ preventScroll: true });
  }

  async function panggilServer(isi) {
    // text/plain + tanpa cookie: tidak kena preflight CORS dan tidak terpengaruh
    // akun Google yang sedang login di HP peserta.
    const respons = await fetch(KONFIGURASI.urlApi, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ kode: kodeAcara, ...isi }),
      credentials: "omit",
      signal: AbortSignal.timeout(BATAS_TUNGGU_MS),
    });
    if (!respons.ok) throw new Error(`HTTP ${respons.status}`);
    return respons.json();
  }

  function tandaiSedangMengirim(sedang) {
    tombolKirim.disabled = sedang;
    elemen("kirim-teks").textContent = sedang ? "Mengirim..." : "Daftar Sekarang";
  }

  async function saatDikirim(event) {
    event.preventDefault();
    const isian = Object.fromEntries(new FormData(form));
    const hasil = validasiPendaftaran(isian, daftarDesa);
    tampilkanError(hasil.errors);
    if (!hasil.ok) return tampilkanStatus("Lengkapi isian yang ditandai.", true);

    tandaiSedangMengirim(true);
    tampilkanStatus("");
    try {
      const balasan = await panggilServer({ data: hasil.data });
      if (balasan.status === "ok" || balasan.status === "duplikat") {
        tampilkanSelesai(balasan.status);
      } else {
        tampilkanStatus(balasan.pesan, true);
      }
    } catch (error) {
      console.error(error);
      tampilkanStatus("Belum terkirim. Periksa sinyal, lalu tekan tombol lagi.", true);
    } finally {
      tandaiSedangMengirim(false);
    }
  }

  function mulai() {
    elemen("judul").textContent = KONFIGURASI.judulAcara;
    elemen("keterangan").textContent = KONFIGURASI.keteranganAcara;
    if (!kodeAcara) return tampilkanStatus("Minta link registrasi dari panitia.", true);
    if (!KONFIGURASI.urlApi) return tampilkanStatus("Halaman belum disambungkan ke spreadsheet.", true);

    rodaJam = buatRoda(elemen("roda-jam"), 24, catatWaktu);
    rodaMenit = buatRoda(elemen("roda-menit"), 60, catatWaktu);
    tampilkanForm();
    muatDaftarDesa();
  }

  buatKetikPop(elemen("nama"));
  elemen("jam-sekarang").addEventListener("click", aturWaktuSekarang);
  elemen("lagi").addEventListener("click", tampilkanForm);
  form.addEventListener("submit", saatDikirim);
  // Ganti fragmen link tidak memuat ulang halaman dengan sendirinya.
  window.addEventListener("hashchange", () => location.reload());
  mulai();
})();
