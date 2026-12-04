/* ============================================================
   Alat bantu bersama. Dimuat semua halaman sebelum skrip masing-masing.
   ============================================================ */
(function () {
  "use strict";

  const HALAMAN = [
    { berkas: "index",       nama: "Beranda" },
    { berkas: "gabung-pecah", nama: "Gabung/Pecah" },
    { berkas: "koreksi",     nama: "Edit Konten PDF" },
    { berkas: "tanda-air",   nama: "Watermark" },
    { berkas: "gambar",      nama: "PDF dan Gambar" },
    { berkas: "word",        nama: "PDF ke Word" },
    { berkas: "penanda",     nama: "Penanda TTE" },
    { berkas: "pengubah-uk", nama: "Ubah Ukuran Kertas" },
    { berkas: "kompres",     nama: "Kompres PDF" },
    { berkas: "kunci",       nama: "Kunci PDF" },
    { berkas: "rapikan-ocr", nama: "Rapikan & OCR PDF" },
    { berkas: "pdf-excel",  nama: "PDF ke Excel" },
    { berkas: "metadata",   nama: "Pembersih Metadata" }
  ];

  // Memasang favicon secara otomatis jika belum ada di tag <head>
  function pasangFavicon() {
    if (!document.querySelector("link[rel*='icon']")) {
      // Urutannya: .ico untuk peramban lama, .svg dan .png untuk peramban baru,
      // lalu ikon layar utama untuk ponsel. Akhiran ?v= dinaikkan tiap kali
      // gambarnya diganti, supaya peramban tidak memakai ikon lama dari tembolok.
      [
        { rel: "icon", type: "image/x-icon", href: "favicon.ico?v=5" },
        { rel: "icon", type: "image/svg+xml", href: "favicon.svg?v=5" },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "favicon-32.png?v=5" },
        { rel: "icon", type: "image/png", sizes: "16x16", href: "favicon-16.png?v=5" },
        { rel: "icon", type: "image/png", sizes: "192x192", href: "favicon-192.png?v=5" },
        { rel: "apple-touch-icon", href: "favicon-180.png?v=5" }
      ].forEach((ikon) => {
        const link = document.createElement("link");
        Object.keys(ikon).forEach((k) => link.setAttribute(k, ikon[k]));
        document.head.appendChild(link);
      });
    }
  }

  // Nama halaman yang sedang dibuka tanpa akhiran, misalnya "pecah".
  // Beranda, baik dibuka sebagai / maupun /index.html, menjadi "index".
  function namaHalaman() {
    const akhir = decodeURIComponent(location.pathname.split("/").pop() || "").toLowerCase();
    return akhir.replace(/\.html?$/, "") || "index";
  }

  // Alamat yang masih berakhiran .html, misalnya dari markah buku lama,
  // dirapikan di bilah alamat tanpa memuat ulang halaman. GitHub Pages
  // melayani /pecah sebagai pecah.html, jadi alamat pendek itu tetap bisa
  // dibuka ulang dan dibagikan. Server lokal untuk pratinjau dilewati, sebab
  // umumnya tidak mengenal alamat tanpa .html.
  function rapikanAlamat() {
    if (!/^https?:$/.test(location.protocol) || !window.history || !history.replaceState) return;
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
    const p = location.pathname;
    let baru = null;
    if (/\/index\.html?$/i.test(p)) baru = p.replace(/index\.html?$/i, "");
    else if (/\.html?$/i.test(p)) baru = p.replace(/\.html?$/i, "");
    if (baru !== null) history.replaceState(history.state, "", baru + location.search + location.hash);
  }
  rapikanAlamat();

  function pasangMenu() {
    // Beranda Olah PDF sudah memuat panel dan saklar tema sendiri.
    if (document.body.classList.contains("rk-beranda")) return;
    // Halaman alat memakai rangka panel navy (dasar.css).
    if (document.body.classList.contains("halaman-alat")) { pasangRangkaAlat(); return; }
    // Alamat halaman dibandingkan tanpa akhiran .html, sebab situs memakai
    // alamat pendek seperti /pecah, dan beranda bisa berupa / atau /index.
    const kini = namaHalaman();
    const bar = document.createElement("nav");
    bar.className = "menu";
    bar.setAttribute("aria-label", "Navigasi utama");

    const isi = document.createElement("div");
    isi.className = "menu-isi";

    // Tautan kembali ke beranda Layanan Subbagian Umum, sama dengan Dashboard Anggaran.
    const kembali = document.createElement("a");
    kembali.className = "menu-kembali";
    kembali.href = "../";
    kembali.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 18l-6-6 6-6"/></svg><span>Layanan Umum</span>';
    const pemisah = document.createElement("span");
    pemisah.className = "menu-pemisah";
    pemisah.setAttribute("aria-hidden", "true");
    isi.append(kembali, pemisah);

    const merek = document.createElement("a");
    merek.className = "menu-nama";
    merek.href = "./";
    merek.innerHTML = "Olah PDF<small>KPKNL BALIKPAPAN</small>";
    isi.appendChild(merek);

    const beranda = document.createElement("a");
    beranda.className = "menu-beranda";
    beranda.href = "./";
    beranda.textContent = "Beranda";
    if (kini === "index") beranda.setAttribute("aria-current", "page");
    // Merek sudah menuju beranda Olah PDF, jadi tautan "Beranda" tidak dipasang lagi.

    const container = document.createElement("div");
    container.className = "menu-dropdown-wrapper";

    const tombol = document.createElement("button");
    tombol.className = "menu-dropdown-btn";
    tombol.type = "button";
    tombol.textContent = "Daftar Perkakas";
    tombol.setAttribute("aria-expanded", "false");
    tombol.setAttribute("aria-controls", "menu-perkakas");
    tombol.setAttribute("aria-haspopup", "true");

    const menuKonten = document.createElement("div");
    menuKonten.className = "menu-dropdown-content";
    menuKonten.id = "menu-perkakas";

    HALAMAN.forEach((item) => {
      if (item.berkas === "index") return;
      const a = document.createElement("a");
      a.href = item.berkas;
      a.textContent = item.nama;
      if (kini === item.berkas.toLowerCase()) {
        a.classList.add("aktif");
        a.setAttribute("aria-current", "page");
      }
      menuKonten.appendChild(a);
    });

    container.append(tombol, menuKonten);
    isi.appendChild(container);
    pasangBukaTutup(container, tombol);

    // Tombol mode terang/gelap: ikon saja, di ujung kanan menu.
    // Ikon bulan tampil di mode terang, ikon matahari di mode gelap (lihat gaya.css).
    if (window.Tema && window.Tema.alihMode) {
      const mode = document.createElement("button");
      mode.type = "button";
      mode.className = "menu-mode";
      mode.setAttribute("data-tombol-mode", "");
      mode.innerHTML =
        '<svg class="ikon-bulan" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>' +
        '<svg class="ikon-matahari" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<circle cx="12" cy="12" r="4"/>' +
          '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
      mode.addEventListener("click", function () { window.Tema.alihMode(); });
      isi.appendChild(mode);
    }

    bar.appendChild(isi);
    // Pada beranda, tautan "Lewati navigasi" harus menjadi elemen fokus pertama.
    const lewati = document.querySelector(".lewati-konten");
    if (lewati) {
      lewati.insertAdjacentElement("afterend", bar);
    } else {
      document.body.insertBefore(bar, document.body.firstChild);
    }
  }

  // Rangka halaman alat: tautan kembali di panel, urutan langkah dari tiap
  // bagian berlabel "Langkah", serta bilah daftar perkakas dan saklar tema
  // di atas kolom isi (wadah .rk-alat-atas sudah ada di HTML supaya isi tidak bergeser).
  function pasangRangkaAlat() {
    const kini = namaHalaman();
    const kopIsi = document.querySelector(".kop .kop-isi");
    // Tautan kembali, label, langkah, dan kotak keterangan sudah ditulis di HTML tiap perkakas supaya tampilan tidak bergeser
    // saat halaman dibuka. Kode di bawah hanya melengkapi halaman yang belum memuatnya.
    if (kopIsi && !kopIsi.querySelector(".rk-kembali")) {
      const kembali = document.createElement("a");
      kembali.className = "rk-kembali";
      kembali.href = "./";
      kembali.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 18l-6-6 6-6"/></svg>Olah PDF';
      kopIsi.insertBefore(kembali, kopIsi.firstChild);
      // Label "Olah PDF / 08" menjadi "Perkakas 08", karena tautan kembali sudah menyebut Olah PDF.
      const label = kopIsi.querySelector(".kop-label");
      const urut = label && label.textContent.match(/(\d+)\s*$/);
      if (urut) label.textContent = "Perkakas " + urut[1];
    }
    if (kopIsi) pasangLangkah(kopIsi);

    let atas = document.querySelector(".rk-alat-atas");
    if (!atas) {
      atas = document.createElement("div");
      atas.className = "rk-alat-atas";
      const kop = document.querySelector(".kop");
      if (kop) kop.insertAdjacentElement("afterend", atas); else document.body.insertBefore(atas, document.body.firstChild);
    }
    atas.setAttribute("role", "navigation");
    atas.setAttribute("aria-label", "Navigasi perkakas");

    // Keterangan perkakas pindah dari panel ke kotak tersendiri di kolom isi, tepat di atas bagian unggah berkas,
    // supaya panel hanya berisi judul dan langkah.
    const bungkus = document.querySelector(".bungkus");
    if (kopIsi && bungkus) {
      const paragraf = Array.from(kopIsi.children).filter((n) => n.tagName === "P" && !n.classList.contains("kop-label"));
      if (paragraf.length) {
        const ket = document.createElement("div");
        ket.className = "rk-keterangan";
        ket.setAttribute("role", "note");
        const label = document.createElement("p");
        label.className = "rk-keterangan-label";
        label.textContent = "Tentang perkakas ini";
        ket.appendChild(label);
        paragraf.forEach((p) => ket.appendChild(p));
        bungkus.insertBefore(ket, bungkus.firstChild);
      }
    }

    const container = document.createElement("div");
    container.className = "menu-dropdown-wrapper";
    const tombol = document.createElement("button");
    tombol.className = "menu-dropdown-btn";
    tombol.type = "button";
    tombol.innerHTML = 'Daftar perkakas <span class="panah" aria-hidden="true">▾</span>';
    tombol.setAttribute("aria-expanded", "false");
    tombol.setAttribute("aria-controls", "menu-perkakas");
    tombol.setAttribute("aria-haspopup", "true");
    const menuKonten = document.createElement("div");
    menuKonten.className = "menu-dropdown-content";
    menuKonten.id = "menu-perkakas";
    HALAMAN.forEach((item) => {
      const a = document.createElement("a");
      a.href = item.berkas === "index" ? "./" : item.berkas;
      a.textContent = item.berkas === "index" ? "Semua perkakas" : item.nama;
      if (kini === item.berkas.toLowerCase()) { a.classList.add("aktif"); a.setAttribute("aria-current", "page"); }
      menuKonten.appendChild(a);
    });
    container.append(tombol, menuKonten);
    atas.appendChild(container);
    pasangBukaTutup(container, tombol);

    if (window.Tema && window.Tema.alihMode) {
      const mode = document.createElement("button");
      mode.type = "button";
      mode.className = "menu-mode";
      mode.setAttribute("data-tombol-mode", "");
      mode.setAttribute("aria-label", "Ganti tampilan terang atau gelap");
      mode.title = "Ganti tampilan";
      mode.innerHTML =
        '<svg class="ikon-bulan" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>' +
        '<svg class="ikon-matahari" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<circle cx="12" cy="12" r="4"/>' +
          '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
      mode.addEventListener("click", function () { window.Tema.alihMode(); });
      atas.appendChild(mode);
      if (window.Tema.segarkan) window.Tema.segarkan();
    }
  }

  // Urutan langkah di panel. Langkah yang bagiannya masih tersembunyi
  // ditandai belum tersedia; langkah terakhir yang tampil menjadi langkah aktif.
  function pasangLangkah(kopIsi) {
    const bagian = Array.from(document.querySelectorAll(".bungkus .nomor"))
      .filter((n) => /langkah/i.test(n.textContent))
      .map((n) => ({ wadah: n.closest("section") || n.parentElement, judul: n.parentElement.querySelector("h2") }))
      .filter((b) => b.wadah && b.judul);
    if (bagian.length < 2) return;
    const daftar = document.createElement("ol");
    daftar.className = "rk-langkah";
    daftar.setAttribute("aria-label", "Langkah pengerjaan");
    const tombol = bagian.map((b) => {
      const li = document.createElement("li");
      const t = document.createElement("button");
      t.type = "button";
      t.textContent = b.judul.textContent.trim();
      t.addEventListener("click", () => {
        if (t.getAttribute("aria-disabled") === "true") return;
        b.wadah.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      li.appendChild(t);
      daftar.appendChild(li);
      return t;
    });
    function tersembunyi(el) {
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        if (n.classList.contains("sembunyi") || n.hidden) return true;
      }
      return false;
    }
    function segarkan() {
      let aktif = 0;
      bagian.forEach((b, i) => {
        const tutup = tersembunyi(b.wadah);
        tombol[i].setAttribute("aria-disabled", String(tutup));
        if (!tutup) aktif = i;
        tombol[i].removeAttribute("aria-current");
      });
      tombol[aktif].setAttribute("aria-current", "step");
    }
    segarkan();
    new MutationObserver(segarkan).observe(document.querySelector(".bungkus"), { attributes: true, attributeFilter: ["class", "hidden"], subtree: true });
    // Daftar langkah yang sudah ada di HTML diganti di tempat (ukurannya sama), supaya tombolnya hidup tanpa menggeser tampilan.
    const lama = kopIsi.querySelector(".rk-langkah");
    if (lama) lama.replaceWith(daftar); else kopIsi.appendChild(daftar);
  }

  // Perilaku buka-tutup yang sama untuk semua menu tarik-turun di bilah atas:
  // klik tombol, klik di luar, tombol Escape, dan fokus yang berpindah keluar.
  function pasangBukaTutup(container, tombol) {
    function aturTerbuka(terbuka) {
      container.classList.toggle("terbuka", terbuka);
      tombol.setAttribute("aria-expanded", String(terbuka));
    }
    tombol.addEventListener("click", (e) => {
      e.stopPropagation();
      aturTerbuka(!container.classList.contains("terbuka"));
    });
    document.addEventListener("click", (e) => {
      if (!container.contains(e.target)) aturTerbuka(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && container.classList.contains("terbuka")) {
        aturTerbuka(false);
        tombol.focus();
      }
    });
    container.addEventListener("focusout", (e) => {
      if (!container.contains(e.relatedTarget)) aturTerbuka(false);
    });
    return aturTerbuka;
  }

  // ============================================================
  // Objek Bersama: Pustaka Utama Penanganan Berkas & Utilities
  // ============================================================
  /* ---------- Statistik pemakaian ----------
     Hanya nama perkakas yang dikirim ke Apps Script yang sama dengan statistik beranda: "dibuka" (sekali per tab) dan
     "dipakai" (sekali per halaman saat berkas pertama diterima). Isi, nama, dan ukuran berkas tidak pernah dikirim.
     Server lokal untuk pratinjau tidak dihitung. */
  const LOKAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  function catat(jenis, id) {
    if (LOKAL || !window.ALAMAT_SKRIP || !window.fetch) return;
    try {
      fetch(window.ALAMAT_SKRIP, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ aksi: "catat", jenis: jenis, id: id }) }).catch(() => {});
    } catch (e) { /* abaikan */ }
  }
  const idPerkakas = () => "pdf-" + (namaHalaman() === "index" ? "beranda" : namaHalaman());
  function catatBuka() {
    let sudah = false;
    const kunci = "olahpdf-dibuka-" + namaHalaman();
    try { sudah = !!sessionStorage.getItem(kunci); sessionStorage.setItem(kunci, "1"); } catch (e) { /* abaikan */ }
    if (!sudah) catat("kunjungan", idPerkakas());
  }
  let sudahPakai = false;
  function catatPakai() {
    // Perkakas yang dipakai juga disimpan sebagai "Terakhir dipakai" di beranda (hanya di peramban ini).
    try {
      const kini = namaHalaman(), lama = JSON.parse(localStorage.getItem("olahpdf-terakhir") || "[]");
      localStorage.setItem("olahpdf-terakhir", JSON.stringify([kini].concat(lama.filter((x) => x !== kini)).slice(0, 4)));
    } catch (e) { /* abaikan */ }
    if (sudahPakai) return;
    sudahPakai = true;
    catat("klik", idPerkakas());
  }

  /* ---------- Berkas titipan ----------
     PDF yang dilepas di beranda disimpan sebentar di IndexedDB peramban ini (tidak ke server), lalu diambil
     sekali oleh halaman perkakas yang dipilih. Titipan lebih tua dari 5 menit dibuang. */
  const titipan = { diambil: false };
  function bukaDb() {
    return new Promise((selesai, gagal) => {
      if (!window.indexedDB) { gagal(new Error("IndexedDB tidak tersedia")); return; }
      const r = indexedDB.open("olahpdf", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("titipan");
      r.onsuccess = () => selesai(r.result);
      r.onerror = () => gagal(r.error);
    });
  }
  function titipkan(berkas) {
    return bukaDb().then((db) => new Promise((selesai, gagal) => {
      const tx = db.transaction("titipan", "readwrite");
      tx.objectStore("titipan").put({ berkas: berkas, waktu: Date.now() }, "berkas");
      tx.oncomplete = () => { db.close(); selesai(); };
      tx.onerror = () => { db.close(); gagal(tx.error); };
    }));
  }
  function ambilTitipan() {
    return bukaDb().then((db) => new Promise((selesai) => {
      const tx = db.transaction("titipan", "readwrite"), toko = tx.objectStore("titipan");
      const r = toko.get("berkas");
      r.onsuccess = () => {
        const isi = r.result;
        toko.delete("berkas");
        tx.oncomplete = () => { db.close(); selesai(isi && Date.now() - isi.waktu < 5 * 60000 ? isi.berkas || [] : []); };
      };
      r.onerror = () => { db.close(); selesai([]); };
    })).catch(() => []);
  }

  // Tabel CRC-32 untuk Bersama.zip, dibuat sekali saja.
  const TABEL_CRC = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) { let c = i; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; }
    return t;
  })();
  function crc32(data) {
    let c = 0xffffffff;
    for (let i = 0; i < data.length; i++) c = TABEL_CRC[(c ^ data[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  /* ---------- Aplikasi offline ----------
     Service worker (sw.js) menyimpan halaman dan pustaka di peramban, jadi Olah PDF tetap terbuka tanpa internet
     dan bisa dipasang seperti aplikasi lewat manifest. */
  function pasangAplikasi() {
    if (!document.querySelector('link[rel="manifest"]')) {
      const m = document.createElement("link");
      m.rel = "manifest"; m.href = "manifest.webmanifest";
      document.head.appendChild(m);
    }
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register(new URL("sw.js", location.href.replace(/\/beta\/.*$/, "/")).href).catch(() => {});
      });
    }
  }

  window.Bersama = {
    // Dipakai beranda untuk meneruskan PDF ke perkakas pilihan.
    titipkan: titipkan,
    // Memasang penanganan klik & drag-and-drop unggah berkas
    pasangJatuhan: function (area, input, callback) {
      if (!area || !input) return;

      // Hentikan penjalaran event dari input file agar tidak balik memicu area
      input.addEventListener("click", (e) => {
        e.stopPropagation();
      });

      // 1. Aksi Klik pada Kotak Unggah
      area.addEventListener("click", () => {
        input.click();
      });

      // 2. Aksi Aksesibilitas Keyboard (Enter / Spasi)
      area.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          input.click();
        }
      });

      // 3. Efek Hover saat Berkas Diseret di Atas Kotak
      ["dragenter", "dragover"].forEach((namaEvent) => {
        area.addEventListener(namaEvent, (e) => {
          e.preventDefault();
          e.stopPropagation();
          area.classList.add("aktif");
        });
      });

      ["dragleave", "drop"].forEach((namaEvent) => {
        area.addEventListener(namaEvent, (e) => {
          e.preventDefault();
          e.stopPropagation();
          area.classList.remove("aktif");
        });
      });

      // Setiap berkas yang diterima dihitung sekali sebagai "perkakas dipakai" (hanya nama perkakas yang dicatat).
      const terima = (berkas) => {
        if (!berkas.length || typeof callback !== "function") return;
        catatPakai();
        callback(berkas);
      };

      // 4. Menerima Berkas dari Drag & Drop
      area.addEventListener("drop", (e) => {
        terima(Array.from(e.dataTransfer.files || []));
      });

      // 5. Menerima Berkas dari Dialog Pilih Berkas (Klik)
      input.addEventListener("change", () => {
        terima(Array.from(input.files || []));
        input.value = ""; // Reset pilihan
      });

      // 6. Berkas titipan dari beranda: PDF yang dilepas di beranda diteruskan ke kotak unggah pertama yang menerima PDF.
      if (/pdf/i.test(input.accept || "") && !titipan.diambil) {
        titipan.diambil = true;
        ambilTitipan().then((berkas) => { if (berkas.length) setTimeout(() => terima(berkas), 0); });
      }
    },

    // Penyaring berkas PDF
    pdfSaja: function (daftar) {
      return daftar.filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    },

    // Penyaring berkas Gambar (JPG, PNG, WebP)
    gambarSaja: function (daftar) {
      return daftar.filter((f) => /image\/(jpeg|png|webp)/i.test(f.type) || /\.(jpg|jpeg|png|webp)$/i.test(f.name));
    },

    // Menampilkan pesan status/kabar
    pesan: function (id, teks, jenis) {
      const el = document.getElementById(id);
      if (!el) return;
      el.className = "kabar" + (jenis ? " " + jenis : "");
      el.innerHTML = teks;
    },

    // Membaca PDF melalui pdf.js
    bacaPdf: async function (file) {
      const bytes = await file.arrayBuffer();
      const dok = await pdfjsLib.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
      return { bytes, dok, nama: file.name };
    },

    // Render halaman PDF ke Kanvas
    halamanKeKanvas: async function (dok, nomorHalaman, targetLebar) {
      const hal = await dok.getPage(nomorHalaman);
      const vpAsli = hal.getViewport({ scale: 1 });
      const skala = targetLebar / vpAsli.width;
      const vp = hal.getViewport({ scale: skala });

      const kanvas = document.createElement("canvas");
      const ctx = kanvas.getContext("2d");
      kanvas.width = vp.width;
      kanvas.height = vp.height;

      await hal.render({ canvasContext: ctx, viewport: vp }).promise;
      return kanvas;
    },

    // Fungsi Pengunduhan Berkas
    unduh: function (dataBytes, namaBerkas) {
      const blob = new Blob([dataBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = namaBerkas;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    },

    // Mengunduh Blob apa pun (JPG, ZIP, XLSX) dengan nama berkas tertentu.
    unduhBlob: function (blob, namaBerkas) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = namaBerkas;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    },

    // Menyusun ZIP standar tanpa pemampatan (metode store) dari daftar [nama, isi].
    // Isi boleh berupa teks atau Uint8Array. Dipakai untuk unduhan banyak berkas sekaligus
    // dan untuk XLSX, supaya tidak perlu pustaka ZIP dari luar.
    zip: function (entri, jenis) {
      const te = new TextEncoder();
      const potongan = [], pusat = [];
      let geser = 0;
      for (const [nama, isi] of entri) {
        const fn = te.encode(nama), badan = typeof isi === "string" ? te.encode(isi) : isi;
        const crc = crc32(badan);
        const h = new Uint8Array(30), d = new DataView(h.buffer);
        d.setUint32(0, 0x04034b50, true); d.setUint16(4, 20, true); d.setUint16(6, 0x800, true);
        d.setUint32(14, crc, true); d.setUint32(18, badan.length, true); d.setUint32(22, badan.length, true);
        d.setUint16(26, fn.length, true);
        potongan.push(h, fn, badan);
        const c = new Uint8Array(46), cd = new DataView(c.buffer);
        cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x800, true);
        cd.setUint32(16, crc, true); cd.setUint32(20, badan.length, true); cd.setUint32(24, badan.length, true);
        cd.setUint16(28, fn.length, true); cd.setUint32(42, geser, true);
        pusat.push(c, fn);
        geser += h.length + fn.length + badan.length;
      }
      const panjangPusat = pusat.reduce((s, a) => s + a.length, 0);
      const akhir = new Uint8Array(22), ed = new DataView(akhir.buffer);
      ed.setUint32(0, 0x06054b50, true); ed.setUint16(8, entri.length, true); ed.setUint16(10, entri.length, true);
      ed.setUint32(12, panjangPusat, true); ed.setUint32(16, geser, true);
      return new Blob(potongan.concat(pusat, [akhir]), { type: jenis || "application/zip" });
    },

    // Pembantu string & ukuran berkas
    tanpaAkhiran: function (nama) {
      return nama.replace(/\.pdf$/i, "");
    },

    lolos: function (str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    },

    ukuran: function (bytes) {
      if (bytes < 1024) return bytes + " B";
      if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
      return (bytes / 1048576).toFixed(1) + " MB";
    },

    bacaRentang: function (teks, totalHalaman) {
      const hasil = new Set();
      const bagian = teks.split(",");
      for (let item of bagian) {
        item = item.trim();
        if (!item) continue;
        if (item.includes("-")) {
          const [awal, akhir] = item.split("-").map((n) => parseInt(n.trim(), 10));
          if (!isNaN(awal) && !isNaN(akhir)) {
            const min = Math.max(1, Math.min(awal, akhir));
            const max = Math.min(totalHalaman, Math.max(awal, akhir));
            for (let i = min; i <= max; i++) hasil.add(i);
          }
        } else {
          const n = parseInt(item, 10);
          if (!isNaN(n) && n >= 1 && n <= totalHalaman) {
            hasil.add(n);
          }
        }
      }
      return Array.from(hasil).sort((a, b) => a - b);
    }
  };

  // Pop up pemberitahuan dari dasbor admin (popup.js di akar situs), sama dengan beranda.
  // Tanpa `ambil`: CSP halaman Olah PDF sengaja menutup sambungan keluar supaya berkas tidak mungkin terkirim ke mana pun,
  // jadi pop up hanya memakai isi yang sudah disimpan peramban dari beranda, Perjadin, atau Realisasi.
  function pasangPopup() {
    if (!window.Konten || window.Popup) return;
    const gaya = document.createElement("link");
    gaya.rel = "stylesheet"; gaya.href = "../popup.css";
    document.head.appendChild(gaya);
    const skrip = document.createElement("script");
    skrip.src = "../popup.js";
    skrip.onload = function () { if (window.Popup) window.Popup.mulai({ halaman: "olahpdf", akar: "../" }); };
    document.head.appendChild(skrip);
  }

  // Inisialisasi favicon dan menu saat DOM siap
  pasangAplikasi();
  catatBuka();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      pasangFavicon();
      pasangMenu();
      pasangPopup();
      if (window.Tema) window.Tema.segarkan();
    });
  } else {
    pasangFavicon();
    pasangMenu();
    pasangPopup();
    if (window.Tema) window.Tema.segarkan();
  }
})();
