// Tampilan dan pengiriman. Aturan validasi ada di validasi.js.
(() => {
  const BATAS_TUNGGU_MS = 30000;
  const form = document.getElementById("form");
  const tombolKirim = document.getElementById("kirim");
  const tombolLagi = document.getElementById("lagi");
  const kotakStatus = document.getElementById("status");
  const pilihDesa = document.getElementById("desa");
  const pilihKelompok = document.getElementById("kelompok");
  const kodeAcara = new URLSearchParams(location.hash.slice(1)).get("k");

  function tampilkanStatus(pesan, adalahError = false) {
    kotakStatus.textContent = pesan;
    kotakStatus.classList.toggle("error", adalahError);
    kotakStatus.hidden = !pesan;
  }

  function isiPilihan(select, daftar, teksAwal) {
    select.replaceChildren(new Option(teksAwal, ""), ...daftar.map((item) => new Option(item)));
  }

  function perbaruiKelompok() {
    const daftar = KONFIGURASI.daftarDesa[pilihDesa.value] || [];
    isiPilihan(pilihKelompok, daftar, daftar.length ? "Pilih kelompok" : "Pilih desa dulu");
    pilihKelompok.disabled = daftar.length === 0;
  }

  function jamSekarang() {
    return new Date().toTimeString().slice(0, 5);
  }

  function kosongkanForm() {
    form.reset();
    perbaruiKelompok();
    form.elements.jamDatang.value = jamSekarang();
    tampilkanError({});
  }

  function tampilkanError(errors) {
    for (const elemen of form.querySelectorAll("[data-error]")) {
      elemen.textContent = errors[elemen.dataset.error] || "";
    }
  }

  async function kirim(data) {
    // text/plain + tanpa cookie: tidak kena preflight CORS dan tidak terpengaruh
    // akun Google yang sedang login di HP peserta.
    const respons = await fetch(KONFIGURASI.urlApi, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ kode: kodeAcara, data }),
      credentials: "omit",
      signal: AbortSignal.timeout(BATAS_TUNGGU_MS),
    });
    if (!respons.ok) throw new Error(`HTTP ${respons.status}`);
    return respons.json();
  }

  function tampilkanSelesai(pesan, data) {
    form.hidden = true;
    tombolLagi.hidden = false;
    tampilkanStatus(`${pesan} ${data.nama}, ${data.kelompok}, pukul ${data.jamDatang}.`);
  }

  async function saatDikirim(event) {
    event.preventDefault();
    const isian = Object.fromEntries(new FormData(form));
    const hasil = validasiPendaftaran(isian, KONFIGURASI.daftarDesa);
    tampilkanError(hasil.errors);
    if (!hasil.ok) return tampilkanStatus("Lengkapi isian yang ditandai.", true);

    tombolKirim.disabled = true;
    tombolKirim.textContent = "Mengirim...";
    tampilkanStatus("");
    try {
      const balasan = await kirim(hasil.data);
      if (balasan.status === "ok" || balasan.status === "duplikat") {
        tampilkanSelesai(balasan.pesan, hasil.data);
      } else {
        tampilkanStatus(balasan.pesan, true);
      }
    } catch (error) {
      console.error(error);
      tampilkanStatus("Belum terkirim. Periksa sinyal, lalu tekan tombol lagi.", true);
    } finally {
      tombolKirim.disabled = false;
      tombolKirim.textContent = "Catat kehadiran";
    }
  }

  function mulai() {
    document.getElementById("judul").textContent = KONFIGURASI.judulAcara;
    document.getElementById("keterangan").textContent = KONFIGURASI.keteranganAcara;
    if (!kodeAcara) return tampilkanStatus("Minta link registrasi dari panitia.", true);
    if (!KONFIGURASI.urlApi) return tampilkanStatus("Halaman belum disambungkan ke spreadsheet.", true);

    isiPilihan(pilihDesa, Object.keys(KONFIGURASI.daftarDesa), "Pilih desa");
    kosongkanForm();
    form.hidden = false;
  }

  pilihDesa.addEventListener("change", perbaruiKelompok);
  form.addEventListener("submit", saatDikirim);
  tombolLagi.addEventListener("click", () => {
    tombolLagi.hidden = true;
    tampilkanStatus("");
    kosongkanForm();
    form.hidden = false;
  });
  // Ganti fragmen link tidak memuat ulang halaman dengan sendirinya.
  window.addEventListener("hashchange", () => location.reload());
  mulai();
})();
