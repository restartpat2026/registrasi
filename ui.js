// Komponen tampilan: dropdown bertema dan roda pemilih waktu. Tanpa logika bisnis.
const LAMA_TUTUP_MS = 180;

function buatDropdown(akar, saatBerubah) {
  const nilai = akar.querySelector("input[type=hidden]");
  const pemicu = akar.querySelector(".pemicu");
  const teks = akar.querySelector(".nilai");
  const daftar = akar.querySelector(".daftar");
  let teksAwal = "Pilih...";
  let indeksAktif = -1;
  let pewaktuTutup = null;

  const opsi = () => [...daftar.children];
  const terbuka = () => akar.classList.contains("buka");

  function sorot(indeks) {
    const semua = opsi();
    if (!semua.length) return;
    indeksAktif = (indeks + semua.length) % semua.length;
    semua.forEach((li, i) => li.classList.toggle("aktif", i === indeksAktif));
    daftar.setAttribute("aria-activedescendant", semua[indeksAktif].id);
    semua[indeksAktif].scrollIntoView({ block: "nearest" });
  }

  function buka() {
    clearTimeout(pewaktuTutup);
    daftar.hidden = false;
    daftar.offsetHeight; // paksa hitung ulang supaya transisi buka berjalan
    akar.classList.add("buka");
    pemicu.setAttribute("aria-expanded", "true");
    sorot(Math.max(0, opsi().findIndex((li) => li.dataset.nilai === nilai.value)));
    daftar.focus({ preventScroll: true });
  }

  function tutup(kembalikanFokus) {
    if (!terbuka()) return;
    akar.classList.remove("buka");
    pemicu.setAttribute("aria-expanded", "false");
    pewaktuTutup = setTimeout(() => { daftar.hidden = true; }, LAMA_TUTUP_MS);
    if (kembalikanFokus) pemicu.focus({ preventScroll: true });
  }

  function tetapkan(baru) {
    nilai.value = baru;
    teks.textContent = baru || teksAwal;
    opsi().forEach((li) => li.setAttribute("aria-selected", String(li.dataset.nilai === baru)));
  }

  function pilih(li) {
    tetapkan(li.dataset.nilai);
    tutup(true);
    if (saatBerubah) saatBerubah(nilai.value);
  }

  function isi(pilihan, teksKosong) {
    teksAwal = teksKosong;
    daftar.replaceChildren(...pilihan.map((item, i) => {
      const li = document.createElement("li");
      li.id = `opsi-${akar.dataset.dropdown}-${i}`;
      li.setAttribute("role", "option");
      li.dataset.nilai = item;
      li.textContent = item;
      return li;
    }));
    pemicu.disabled = pilihan.length === 0;
    tetapkan("");
  }

  pemicu.addEventListener("click", () => (terbuka() ? tutup(true) : buka()));
  pemicu.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    buka();
  });
  daftar.addEventListener("click", (event) => {
    const li = event.target.closest("li");
    if (li) pilih(li);
  });
  daftar.addEventListener("keydown", (event) => {
    const aksi = {
      ArrowDown: () => sorot(indeksAktif + 1),
      ArrowUp: () => sorot(indeksAktif - 1),
      Home: () => sorot(0),
      End: () => sorot(-1),
      Enter: () => pilih(opsi()[indeksAktif]),
      " ": () => pilih(opsi()[indeksAktif]),
      Escape: () => tutup(true),
    }[event.key];
    if (aksi) {
      event.preventDefault();
      aksi();
    } else if (event.key === "Tab") {
      tutup(false);
    }
  });
  document.addEventListener("click", (event) => {
    if (!akar.contains(event.target)) tutup(false);
  });

  return { isi };
}

// Nilai disimpan di sini, bukan dibaca dari posisi gulir, supaya tetap benar
// walaupun halaman belum digambar atau animasi gulir belum selesai.
function buatRoda(elemen, jumlah, saatBerubah) {
  const tinggi = () => elemen.firstElementChild.offsetHeight;
  const duaDigit = (angka) => String(angka).padStart(2, "0");
  let nilai = 0;

  elemen.replaceChildren(...Array.from({ length: jumlah }, (_, i) => {
    const angka = document.createElement("div");
    angka.textContent = duaDigit(i);
    return angka;
  }));
  elemen.setAttribute("aria-valuemin", "0");
  elemen.setAttribute("aria-valuemax", String(jumlah - 1));

  function catat(baru) {
    nilai = Math.min(jumlah - 1, Math.max(0, baru));
    elemen.setAttribute("aria-valuenow", String(nilai));
    elemen.setAttribute("aria-valuetext", duaDigit(nilai));
    saatBerubah();
  }

  function tetapkan(baru) {
    catat(baru);
    elemen.scrollTop = nilai * tinggi();
  }

  elemen.addEventListener("scroll", () => {
    const terlihat = Math.round(elemen.scrollTop / tinggi());
    if (terlihat !== nilai) catat(terlihat);
  });
  elemen.addEventListener("keydown", (event) => {
    const langkah = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!langkah) return;
    event.preventDefault();
    tetapkan((nilai + langkah + jumlah) % jumlah);
  });
  elemen.addEventListener("click", (event) => {
    if (event.target !== elemen) tetapkan((nilai + 1) % jumlah);
  });

  return { tetapkan, teks: () => duaDigit(nilai) };
}
