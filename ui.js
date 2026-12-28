// Komponen tampilan: dropdown bertema, roda pemilih waktu, dan animasi ketik. Tanpa logika bisnis.
const LAMA_TUTUP_MS = 180;
const BUNYI_TIK = { frekuensi: 1700, volume: 0.12, lamaDetik: 0.035 };

let konteksSuara = null;

// Browser HP hanya mengizinkan suara setelah layar disentuh.
function siapkanSuara() {
  const Konteks = window.AudioContext || window.webkitAudioContext;
  if (!Konteks) return;
  konteksSuara = konteksSuara || new Konteks();
  if (konteksSuara.state === "suspended") konteksSuara.resume();
}
["pointerdown", "pointerup", "touchend", "keydown"].forEach((jenis) => {
  document.addEventListener(jenis, siapkanSuara, { passive: true });
});

function bunyikanTik() {
  if (!konteksSuara || konteksSuara.state !== "running") return;
  const mulai = konteksSuara.currentTime;
  const nada = konteksSuara.createOscillator();
  const volume = konteksSuara.createGain();
  nada.type = "triangle";
  nada.frequency.value = BUNYI_TIK.frekuensi;
  volume.gain.setValueAtTime(BUNYI_TIK.volume, mulai);
  volume.gain.exponentialRampToValueAtTime(0.001, mulai + BUNYI_TIK.lamaDetik);
  nada.connect(volume).connect(konteksSuara.destination);
  nada.start(mulai);
  nada.stop(mulai + BUNYI_TIK.lamaDetik);
}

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
    if (terlihat === nilai) return;
    catat(terlihat);
    bunyikanTik();
  });
  elemen.addEventListener("keydown", (event) => {
    const langkah = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!langkah) return;
    event.preventDefault();
    tetapkan((nilai + langkah + jumlah) % jumlah);
    bunyikanTik();
  });
  elemen.addEventListener("click", (event) => {
    const indeks = [...elemen.children].indexOf(event.target);
    if (indeks < 0) return;
    // Ketuk angka tetangga untuk memilihnya; ketuk angka terpilih untuk maju satu.
    tetapkan(indeks === nilai ? (nilai + 1) % jumlah : indeks);
    bunyikanTik();
  });

  return { tetapkan, teks: () => duaDigit(nilai) };
}

// Teks asli input dibuat transparan; lapisan di atasnya menggambar ulang tiap huruf
// sehingga huruf yang baru diketik bisa muncul dengan efek pop.
function buatKetikPop(input) {
  const bungkus = document.createElement("div");
  const lapisan = document.createElement("div");
  const baris = document.createElement("span");
  bungkus.className = "ketik";
  lapisan.className = "ketik-lapisan";
  lapisan.setAttribute("aria-hidden", "true");
  lapisan.append(baris);
  input.before(bungkus);
  bungkus.append(input, lapisan);

  let sebelumnya = [];

  function gambar() {
    const huruf = Array.from(input.value);
    let awal = 0;
    while (awal < huruf.length && huruf[awal] === sebelumnya[awal]) awal += 1;
    let akhir = 0;
    const sisa = Math.min(huruf.length, sebelumnya.length) - awal;
    while (akhir < sisa && huruf.at(-1 - akhir) === sebelumnya.at(-1 - akhir)) akhir += 1;

    const baru = huruf.slice(awal, huruf.length - akhir).map((karakter) => {
      const span = document.createElement("span");
      span.className = "huruf";
      span.textContent = karakter;
      return span;
    });
    const lama = [...baris.children].slice(awal, sebelumnya.length - akhir);
    lama.forEach((span) => span.remove());
    const penerus = baris.children[awal] || null;
    baru.forEach((span) => baris.insertBefore(span, penerus));
    sebelumnya = huruf;
    geser();
  }

  function geser() {
    baris.style.transform = `translateX(${-input.scrollLeft}px)`;
  }

  input.addEventListener("input", gambar);
  ["scroll", "keyup", "click", "blur"].forEach((jenis) => input.addEventListener(jenis, geser));
  // Nilai baru dikosongkan setelah event reset selesai.
  input.form.addEventListener("reset", () => setTimeout(gambar));
}
