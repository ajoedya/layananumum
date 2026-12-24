/* ============================================================
   Umumin 2027, inti beranda. Dipakai beranda (index.html di akar) dan Perjadin.
   Membaca isi beranda (simpanan peramban, lalu KONTEN_BAWAAN, lalu isi terbaru dari Apps Script yang disimpan
   untuk kunjungan berikutnya), lalu mengisi wadah yang ditandai atribut data-*:
     data-isi="judul|subjudul|deskripsi|label|keteranganAtas|keteranganBawah|kaki"  teks umum
     data-tanggal        tanggal hari ini
     data-gerbang        tombol Gerbang Internal
     data-banner         elemen berlatar foto banner (siang atau malam mengikuti mode)
     data-info           daftar pengumuman; data-info-bagian disembunyikan bila kosong
     data-layanan        semua kelompok dan layanannya
     data-arsip          kelompok arsip, dilipat dalam <details> (bila wadah ini tidak ada, arsip ikut di data-layanan)
     data-cari, data-status, data-kosong   pencarian
   Gaya dari tab Tampilan admin (ukuran, ketebalan, warna teks, huruf, kepekatan kaca) dipasang bila <body data-gaya>.
   Statistik kunjungan dan klik hanya dikirim bila <body data-statistik> (beranda tayang), dan pop up bersama
   dipakai bila popup.js dimuat.
   Halaman turunan di subfolder (perjadin/, realisasi/) memasang <body data-akar="../" data-halaman="perjadin">:
   data-akar adalah jalur ke akar situs untuk foto banner dan tombol pop up, data-halaman nama halaman untuk pop up.
   ============================================================ */
(function () {
  "use strict";
  var K = window.Konten;
  function baca(kunci) { try { var t = localStorage.getItem(kunci); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function tulis(kunci, nilai) { try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch (e) { /* abaikan */ } }
  // ?pratinjau=1 dipakai tab Tampilan dan Pratinjau di dasbor admin: isi yang belum diterbitkan dibaca dari simpanan pratinjau.
  var pratinjau = /[?&]pratinjau=1\b/.test(location.search);
  var konten = K.rapikan((pratinjau && baca("layanan-pratinjau")) || baca("layanan-konten") || window.KONTEN_BAWAAN);

  var AKAR = document.body.getAttribute("data-akar") || "";
  var HALAMAN = document.body.getAttribute("data-halaman") || "beranda";
  // Alamat dalam situs dihitung dari akar situs; alamat luar dan data: dipakai apa adanya.
  function dariAkar(a) { return a && !K.luar(a) && !/^(\/|data:)/.test(a) ? AKAR + a : a; }
  function $(s) { return document.querySelector(s); }
  function semua(s, akar) { return Array.prototype.slice.call((akar || document).querySelectorAll(s)); }
  function el(tag, kelas, teks) { var n = document.createElement(tag); if (kelas) n.className = kelas; if (teks != null) n.textContent = teks; return n; }
  function svg(isi) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + isi + "</svg>"; }

  var IKON = {
    kanan: svg('<path d="M9 6l6 6-6 6"/>'),
    semat: svg('<path d="M9 4h6l-1 6 4 3H6l4-3zM12 13v7"/>'),
    // Segitiga tanda seru, sama dengan ikon status "Perlu tindakan" di Monitoring E-Perjadin.
    peringatan: svg('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
    luar: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>')
  };
  // Ikon kelompok dipilih di tab Kelompok admin; daftarnya ada di Konten.IKON_KELOMPOK.
  function ikonKelompok(k) { return svg(K.ikonKelompok(k)); }

  // Tujuan tautan disebut terang-terangan, supaya pegawai tahu apa yang akan terbuka.
  // Nama dari admin (t.tujuan) menimpa tebakan Konten.namaTujuan.
  function tujuan(t, alamat) { return K.polos(t.tujuan || "") || K.namaTujuan(alamat); }
  function tayang(x) { return x && x.tampil !== false && K.dalamJadwal(x); }
  // Selama masih pratinjau, tautan ke aplikasi di situs ini diarahkan ke prototipe Umumin 2027-nya.

  /* ---------- Teks umum, tanggal, gerbang ---------- */
  function gambarUmum() {
    var u = konten.umum;
    semua("[data-isi]").forEach(function (n) {
      var v = u[n.dataset.isi];
      n.hidden = !v;
      if (v) { if (n.dataset.isi === "label") n.textContent = v; else K.isiTeks(n, v); }
    });
    semua("[data-tanggal]").forEach(function (n) {
      try { n.textContent = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); } catch (e) { /* abaikan */ }
    });
    semua("[data-gerbang]").forEach(function (g) {
      var alamat = K.alamatAman(u.gerbang.alamat);
      g.hidden = !(u.gerbang.tampil && alamat && u.gerbang.teks);
      g.href = alamat || "#";
      g.innerHTML = "";
      g.appendChild(document.createTextNode(u.gerbang.teks));
      var i = el("span", "ikon-kecil"); i.innerHTML = IKON.luar; g.appendChild(i);
      g.appendChild(el("span", "sr-only", " (membuka tab baru)"));
    });
  }

  /* ---------- Pengumuman ---------- */
  function gambarInfo() {
    var tayangan = konten.info.filter(function (x) { return tayang(x) && (x.judul || x.isi); });
    // Yang disematkan naik ke atas; urutan lain tetap seperti di admin.
    var daftar = tayangan.filter(function (x) { return x.sematkan; }).concat(tayangan.filter(function (x) { return !x.sematkan; }));
    var batas = Math.min(6, Math.max(1, Math.round(Number(konten.umum.infoPanel)) || 3));
    semua("[data-info-bagian]").forEach(function (b) { b.hidden = !daftar.length; });
    semua("[data-info]").forEach(function (w) {
      w.textContent = "";
      var lipat = null;
      daftar.forEach(function (x, i) {
        var a = el("article", "info" + (x.sematkan ? " disemat" : ""));
        if (K.punyaGaya(x)) a.classList.add("gx-i" + konten.info.indexOf(x));
        var topik = K.polos(x.label || "").replace(/^\[|\]$/g, "");
        // Ikon segitiga tanda seru di kanan kop (hiasan).
        var ikon = el("span", "info-ikon"); ikon.innerHTML = IKON.peringatan; a.appendChild(ikon);
        // Kop dan judul selalu tampil; rincian (isi) terlipat dan dibuka dengan mengeklik kartu.
        var rinci = x.isi ? el("details", "info-rinci") : null;
        var kepala = rinci ? el("summary", "info-ringkas") : a;
        if (topik || x.sematkan) {
          var t = el("span", "info-topik");
          if (x.sematkan) { var sm = el("span", "info-semat"); sm.innerHTML = IKON.semat; sm.appendChild(document.createTextNode("Disematkan")); t.appendChild(sm); }
          if (topik) t.appendChild(el("span", "", topik));
          kepala.appendChild(t);
        }
        if (x.judul) {
          var j = K.isiTeks(el("span", "info-judul"), x.judul);
          j.setAttribute("role", "heading"); j.setAttribute("aria-level", "3");
          kepala.appendChild(j);
        }
        if (rinci) {
          rinci.appendChild(kepala);
          rinci.appendChild(K.isiTeks(el("p", "info-isi"), x.isi));
          a.appendChild(rinci);
        }
        // Lewat dari batas, pengumuman masuk lipatan supaya panel tidak memanjang.
        if (i >= batas) {
          if (!lipat) {
            lipat = el("details", "info-lain");
            lipat.appendChild(el("summary", "", "Pengumuman lain (" + (daftar.length - batas) + ")"));
            lipat._isi = el("div", "info-lain-isi"); lipat.appendChild(lipat._isi);
            w.appendChild(lipat);
          }
          lipat._isi.appendChild(a);
        } else w.appendChild(a);
      });
    });
  }

  /* ---------- Kelompok dan layanan ---------- */
  function daftarKelompok() {
    var tautan = konten.tautan.filter(function (t) { return tayang(t) && K.alamatAman(t.alamat); });
    return konten.kelompok.filter(function (k) { return k.tampil !== false; }).map(function (k) {
      return { k: k, isi: tautan.filter(function (t) { return t.kelompok === k.id; }) };
    }).filter(function (g) { return g.isi.length; });
  }
  function gambarLayanan() {
    var data = daftarKelompok();
    var wadahArsip = $("[data-arsip]");
    if (wadahArsip) wadahArsip.textContent = "";
    semua("[data-layanan]").forEach(function (wadah) {
      wadah.textContent = "";
      data.forEach(function (g, urut) {
        var k = g.k, lipat = k.arsip && wadahArsip, s = el("section", "kelompok" + (k.arsip ? " arsip" : "") + " w" + (urut % 3));
        // Kode kelompok jadi alamat lompatan (misalnya umumin.id/#perjadin), sama dengan beranda lama.
        var bentrok = document.getElementById(k.id);
        s.id = bentrok && bentrok.closest && !bentrok.closest("[data-layanan], [data-arsip]") ? "k-" + k.id : k.id; s.dataset.kelompok = k.id; s.setAttribute("aria-labelledby", "j-" + k.id);
        var h = el(lipat ? "summary" : "h2", "kelompok-judul"); h.id = "j-" + k.id;
        var ik = el("span", "kelompok-ikon"); ik.innerHTML = ikonKelompok(k); h.appendChild(ik);
        h.appendChild(el("span", "kelompok-nama", K.polos(k.judulBagian || k.nama)));
        h.appendChild(el("span", "kelompok-jumlah", g.isi.length + " layanan"));
        // Arsip dilipat: tidak setara dengan layanan aktif, tetapi tetap bisa dibuka dan ikut pencarian.
        if (lipat) { var d = el("details", "arsip-lipat"); d.appendChild(h); s.appendChild(d); s._lipat = d; }
        else s.appendChild(h);
        var ul = el("ul", "layanan-daftar");
        g.isi.forEach(function (t) {
          var alamat = K.alamatAman(t.alamat), luar = K.luar(alamat), a = el("a", "layanan");
          a.dataset.id = K.slug(K.polos(t.judul));   // penanda klik untuk tab Statistik, sama dengan beranda lama
          a.href = alamat;
          if (K.punyaGaya(t)) a.classList.add("gx-t" + konten.tautan.indexOf(t));
          if (luar) { a.target = "_blank"; a.rel = "noopener"; }
          var ikb = el("span", "layanan-ikon"); ikb.innerHTML = ikonKelompok(k); a.appendChild(ikb);
          var j = el("span", "layanan-judul"); K.isiTeks(j, t.judul); a.appendChild(j);
          if (luar) j.appendChild(el("span", "sr-only", " (membuka tab baru)"));
          if (t.uraian) a.appendChild(K.isiTeks(el("span", "layanan-uraian"), t.uraian));
          if (t.utama) { a.classList.add("utama"); j.appendChild(el("span", "layanan-utama", "Utama")); }
          var tj = el("span", "layanan-tujuan"); tj.appendChild(el("span", "layanan-tujuan-nama", tujuan(t, alamat)));
          var ip = el("span", "layanan-panah"); ip.innerHTML = luar ? IKON.luar : IKON.kanan; tj.appendChild(ip);
          a.appendChild(tj);
          a.appendChild(el("span", "layanan-kelompok", K.polos(k.nama)));
          var li = el("li");
          li.dataset.cari = [k.nama, t.judul, t.uraian, t.kunci].map(function (x) { return K.polos(x || ""); }).join(" ").toLowerCase();
          li.appendChild(a); ul.appendChild(li);
        });
        (lipat ? s._lipat : s).appendChild(ul);
        (lipat ? wadahArsip : wadah).appendChild(s);
      });
    });
  }

  /* ---------- Pencarian ---------- */
  var input = $("[data-cari]");
  function cari() {
    if (!input) return;
    var q = input.value.trim().toLowerCase(), kata = q.split(/\s+/).filter(Boolean), cocok = 0, total = 0;
    semua("[data-layanan] li, [data-arsip] li").forEach(function (li) {
      total++;
      var ya = kata.every(function (k) { return li.dataset.cari.indexOf(k) >= 0; });
      li.hidden = !ya; if (ya) cocok++;
    });
    semua("[data-layanan] .kelompok, [data-arsip] .kelompok").forEach(function (s) { s.hidden = !s.querySelector("li:not([hidden])"); });
    // Lipatan arsip terbuka sendiri bila ada layanan arsip yang cocok, dan tertutup lagi saat pencarian dikosongkan.
    semua("[data-arsip] details").forEach(function (d) { if (q) d.open = !!d.querySelector("li:not([hidden])"); else if (d.dataset.dibukaCari) d.open = false; d.dataset.dibukaCari = q && d.open ? "1" : ""; });
    semua("[data-status]").forEach(function (n) { n.textContent = !q ? total + " layanan tersedia" : cocok ? cocok + " dari " + total + " layanan cocok" : "Tidak ada yang cocok"; });
    semua("[data-kosong]").forEach(function (n) { n.hidden = cocok > 0; if (!cocok) n.textContent = "Tidak ada layanan yang cocok dengan “" + input.value.trim() + "”. Coba kata lain, misalnya SPD, rekening, atau PDF."; });
    document.body.classList.toggle("sedang-cari", !!q);
  }
  if (input) {
    input.addEventListener("input", cari);
    input.addEventListener("keydown", function (e) { if (e.key === "Escape" && input.value) { input.value = ""; cari(); } });
    if (input.form) input.form.addEventListener("submit", function (e) { e.preventDefault(); cari(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
    });
  }

  /* ---------- Banner: siang di mode terang, malam di mode gelap, berganti mengikuti jam ---------- */
  function pasangBanner() {
    var b = konten.banner, gelap = document.documentElement.getAttribute("data-mode") === "gelap";
    var pilih = function (d) { return (d || []).filter(function (x) { return x.tampil !== false && K.alamatAman(x.berkas); }); };
    var d = pilih(gelap ? b.malam : b.siang);
    if (!d.length) d = pilih(gelap ? b.siang : b.malam);
    // Tinggi foto dari tab Banner admin; layar sempit tetap memakai tinggi kop di umumin.css.
    document.documentElement.style.setProperty("--foto-panel", K.tinggiFoto(b.tinggi2027));
    var x = null;
    if (d.length) {
      var jeda = Math.max(1, Number(b.menit) || 360) * 60000, kini = new Date();
      x = d[Math.floor((kini.getTime() - kini.getTimezoneOffset() * 60000) / jeda) % d.length];
    }
    // Nama adegan banner (tepian, balang, kampung) di <body data-adegan>, dipakai siluet kaki beranda supaya
    // gambarnya sama dengan foto yang tampil. Banner lain yang dipasang dari admin tidak bernama (siluet umum).
    var adegan = x && /(?:^|\/)banner-([a-z]+)-(?:pagi|malam)\.(?:jpg|webp)$/.exec(String(x.berkas));
    document.body.setAttribute("data-adegan", adegan ? adegan[1] : "");
    semua("[data-banner]").forEach(function (n) {
      if (!x) { n.style.backgroundImage = "none"; return; }
      n.style.backgroundImage = 'url("' + K.bannerRingan(dariAkar(K.alamatAman(x.berkas))).replace(/"/g, "%22") + '")';
      n.style.backgroundPosition = (Number(x.posisi) || 50) + "% center";
      n.setAttribute("role", "img");
      n.setAttribute("aria-label", x.uraian || "");
    });
  }
  document.addEventListener("modeberubah", pasangBanner);

  /* ---------- Gaya dari tab Tampilan admin ----------
     Dibangun Konten.cssGaya dengan peta elemen Umumin 2027 (ELEMEN_2027). Warna tema tidak dipakai: navy dan emas dikunci.
     Huruf selain bawaan dimuat dari Google Fonts (CSP halaman yang memakai data-gaya mengizinkannya). */
  var gayaEl = null, hurufEl = null;
  function pasangGaya() {
    // Halaman turunan (tanpa data-gaya) hanya ikut kepekatan kaca, supaya panelnya sama dengan beranda.
    // Ukuran dan huruf tidak dipasang di sana karena selektor ELEMEN_2027 milik beranda.
    if (!document.body.hasAttribute("data-gaya")) {
      var pekat = konten.gaya && konten.gaya.kaca === "pekat";
      document.documentElement.style.setProperty("--kaca-a", pekat ? "rgba(27, 77, 117, .86)" : "");
      document.documentElement.style.setProperty("--kaca-b", pekat ? "rgba(10, 35, 56, .94)" : "");
      return;
    }
    if (!gayaEl) { gayaEl = document.createElement("style"); gayaEl.id = "gayaDinamis"; document.head.appendChild(gayaEl); }
    gayaEl.textContent = K.cssGaya(konten.gaya, konten, { desain: "2027" });
    var alamat = K.alamatHuruf(konten.gaya);
    if (alamat && !hurufEl) { hurufEl = document.createElement("link"); hurufEl.rel = "stylesheet"; document.head.appendChild(hurufEl); }
    if (hurufEl && hurufEl.getAttribute("href") !== alamat) { if (alamat) hurufEl.href = alamat; else hurufEl.removeAttribute("href"); }
  }

  function gambar() {
    pasangGaya(); gambarUmum(); gambarInfo(); gambarLayanan(); pasangBanner(); cari();
    if (window.Popup) Popup.perbarui(konten);
  }
  // Halaman ini mengelola isinya sendiri (cache: false) dan mengirimnya ke Popup tiap kali digambar.
  if (window.Popup) Popup.mulai({ halaman: HALAMAN, akar: AKAR, cache: false, pratinjau: pratinjau });
  gambar();
  // Lompatan alamat (#perjadin) dijalankan lagi setelah kartu tergambar.
  if (location.hash.length > 1) {
    var tuju = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (tuju) tuju.scrollIntoView();
  }

  // Pratinjau ikut berubah selama dasbor admin terbuka di tab atau bingkai lain.
  if (pratinjau) {
    window.addEventListener("storage", function (e) {
      if (e.key !== "layanan-pratinjau") return;
      var p = baca("layanan-pratinjau");
      if (p) { konten = K.rapikan(p); gambar(); }
    });
  }

  // Isi terbaru dari Apps Script, disimpan untuk kunjungan berikutnya. Tidak dipakai saat pratinjau.
  if (!pratinjau && window.ALAMAT_SKRIP && window.fetch) {
    fetch(window.ALAMAT_SKRIP + "?aksi=baca", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (h) {
        if (!h || !h.ok || !h.konten) return;
        var baru = K.rapikan(h.konten);
        tulis("layanan-konten", baru);
        if (JSON.stringify(baru) === JSON.stringify(konten)) return;
        konten = baru; gambar();
      })
      .catch(function () { /* tetap memakai isi yang sudah tampil */ });
  }

  /* ---------- Statistik kunjungan dan klik ----------
     Hanya hitungan harian yang dikirim ke Apps Script (tanpa alamat IP, identitas, atau kuki). Kunjungan dihitung sekali per
     tab peramban. Pratinjau dari dasbor admin tidak dihitung. Kegagalan mengirim diabaikan. */
  if (document.body.hasAttribute("data-statistik") && !pratinjau && window.ALAMAT_SKRIP && window.fetch) {
    var catat = function (jenis, id) {
      try {
        fetch(window.ALAMAT_SKRIP, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ aksi: "catat", jenis: jenis, id: id }) }).catch(function () { /* abaikan */ });
      } catch (e) { /* abaikan */ }
    };
    var sudah = false;
    try { sudah = !!sessionStorage.getItem("layanan-dihitung"); sessionStorage.setItem("layanan-dihitung", "1"); } catch (e) { /* abaikan */ }
    if (!sudah) catat("kunjungan", "beranda");
    ["click", "auxclick"].forEach(function (nama) {
      document.addEventListener(nama, function (e) {
        if (nama === "auxclick" && e.button !== 1) return;
        var a = e.target.closest && e.target.closest("a.layanan");
        if (a && a.dataset.id) catat("klik", a.dataset.id);
      });
    });
  }
})();
