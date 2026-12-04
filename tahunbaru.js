/* Aksen malam tahun baru untuk panel biru beranda, berdampingan dengan aksen Natal (natal.js).
   Tampil sendiri setiap 23 sampai 31 Desember menurut jam perangkat pengunjung (lihat mulaiOtomatis).
   Lapisan: kembangApi (kanvas di langit foto), konfeti (kanvas, kertas emas dan perak jatuh),
   angka (angka tahun baru berkilau di langit foto), hitung (lencana hitung mundur di bawah judul).
   Kelas di <html> memakai awalan tahunbaru- (tahunbaru-kembangApi, dst.), bukan tb-, supaya tidak bentrok
   dengan nama kelas lapisan.
   Pakai manual: TahunBaru.pasang({ kembangApi: true, hitung: true }).
   Pratinjau: ?tahunbaru=kembangApi,hitung (nama lapisan dipisah koma), ?tahunbaru=0 untuk mematikan.
   Semua lapisan hanya hiasan (aria-hidden, tidak bisa diklik). Bila pengguna memilih kurangi gerakan,
   kanvas digambar diam satu kali dan kilau tidak beranimasi. */
(function () {
  "use strict";
  var diamDiminta = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lapisan = {};
  var WARNA_API = ["#ffd27a", "#ffe9b8", "#ffffff", "#8cc8ff", "#ff9a8b", "#f2b44a"];
  var WARNA_KONFETI = ["#ffd27a", "#f2b44a", "#e8eef4", "#c9d6e2", "#fff3d6"];

  function wadah() { return document.querySelector(".panel-dalam"); }
  function tahunBaru() { var d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); }
  function sisaHari() {
    var d = new Date(), besok = new Date(tahunBaru(), 0, 1);
    var hari = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((besok - hari) / 86400000);
  }

  // Kanvas bersama: ukuran mengikuti panel, berhenti saat panel tak terlihat atau tab disembunyikan.
  function kanvasPanel(w, kelas, langkahFn, ukurFn) {
    var kanvas = document.createElement("canvas");
    kanvas.className = kelas;
    kanvas.setAttribute("aria-hidden", "true");
    var tabir = w.querySelector(".panel-tabir");
    w.insertBefore(kanvas, tabir ? tabir.nextSibling : w.firstChild);
    var ctx = kanvas.getContext("2d"), k = { ctx: ctx, lebar: 0, tinggi: 0 }, jalan = true, rangka = 0, akhir = 0;
    function ukur() {
      var rasio = Math.min(2, window.devicePixelRatio || 1);
      k.lebar = w.clientWidth; k.tinggi = w.clientHeight;
      kanvas.width = Math.round(k.lebar * rasio); kanvas.height = Math.round(k.tinggi * rasio);
      ctx.setTransform(rasio, 0, 0, rasio, 0, 0);
      ukurFn(k);
      if (diamDiminta) langkahFn(k, 0);
    }
    function langkah(t) {
      rangka = 0;
      if (!jalan) return;
      var dt = Math.min(.05, akhir ? (t - akhir) / 1000 : 0); akhir = t;
      langkahFn(k, dt);
      rangka = requestAnimationFrame(langkah);
    }
    function mulai() { if (!diamDiminta && !rangka && jalan) { akhir = 0; rangka = requestAnimationFrame(langkah); } }
    var ro = new ResizeObserver(ukur); ro.observe(w);
    var io = new IntersectionObserver(function (e) { jalan = e[0].isIntersecting && !document.hidden; mulai(); });
    io.observe(w);
    function tab() { jalan = !document.hidden; mulai(); }
    document.addEventListener("visibilitychange", tab);
    ukur(); mulai();
    return function () { jalan = false; cancelAnimationFrame(rangka); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", tab); kanvas.remove(); };
  }

  /* ---------- Kembang api: meluncur dari kota, meledak di langit foto ---------- */
  function pasangKembangApi(w) {
    var roket = [], percik = [], jeda = .6;
    function langit(k) {
      // Bagian atas panel yang navy menjadi langit malam; ledakan dijaga di atas menu kelompok.
      var lebar = k.lebar > 700 && k.tinggi > 500;
      return lebar ? { atas: k.tinggi * .07, bawah: k.tinggi * .4 } : { atas: k.tinggi * .1, bawah: k.tinggi * .5 };
    }
    function luncur(k) {
      var l = langit(k);
      roket.push({ x: k.lebar * (.15 + Math.random() * .7), y: k.tinggi, ty: l.atas + Math.random() * (l.bawah - l.atas),
        v: 340 + Math.random() * 120, w: WARNA_API[(Math.random() * WARNA_API.length) | 0] });
    }
    function ledak(r) {
      var n = 40 + (Math.random() * 24 | 0), cepat = 85 + Math.random() * 70, w2 = Math.random() < .35 ? WARNA_API[(Math.random() * WARNA_API.length) | 0] : r.w;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * 6.283 + Math.random() * .2, v = cepat * (.6 + Math.random() * .4);
        percik.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, umur: 0, maks: 1.1 + Math.random() * .7, w: i % 5 ? r.w : w2 });
      }
    }
    function gambarDiam(k) {
      // Kurangi gerakan: dua ledakan beku di langit.
      var l = langit(k);
      [[.3, .2], [.7, .55]].forEach(function (p, j) {
        var x = k.lebar * p[0], y = l.atas + (l.bawah - l.atas) * p[1];
        for (var i = 0; i < 36; i++) {
          var a = (i / 36) * 6.283, r = 26 + (i % 3) * 6;
          k.ctx.globalAlpha = .75; k.ctx.fillStyle = WARNA_API[j * 2];
          k.ctx.beginPath(); k.ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.4, 0, 6.283); k.ctx.fill();
        }
      });
      k.ctx.globalAlpha = 1;
    }
    return kanvasPanel(w, "tb-kembang-api", function (k, dt) {
      var c = k.ctx;
      c.clearRect(0, 0, k.lebar, k.tinggi);
      if (diamDiminta) { gambarDiam(k); return; }
      jeda -= dt;
      if (jeda <= 0) { luncur(k); jeda = .9 + Math.random() * 1.6; }
      c.globalCompositeOperation = "lighter";
      for (var i = roket.length - 1; i >= 0; i--) {
        var r = roket[i];
        r.y -= r.v * dt;
        c.globalAlpha = .9; c.fillStyle = r.w;
        c.fillRect(r.x - .8, r.y, 1.6, 7);
        if (r.y <= r.ty) { ledak(r); roket.splice(i, 1); }
      }
      for (i = percik.length - 1; i >= 0; i--) {
        var p = percik[i];
        p.umur += dt;
        if (p.umur > p.maks) { percik.splice(i, 1); continue; }
        p.vx *= 1 - 1.6 * dt; p.vy = p.vy * (1 - 1.6 * dt) + 38 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        var sisa = 1 - p.umur / p.maks;
        c.globalAlpha = sisa * (.6 + Math.random() * .4);
        c.fillStyle = p.w;
        c.beginPath(); c.arc(p.x, p.y, 1.1 + sisa * .9, 0, 6.283); c.fill();
      }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    }, function () { roket.length = 0; percik.length = 0; });
  }

  /* ---------- Konfeti emas dan perak ---------- */
  function pasangKonfeti(w) {
    var kertas = [];
    function baru(k, acak) {
      return { x: Math.random() * k.lebar, y: acak ? Math.random() * k.tinggi : -10, w: WARNA_KONFETI[(Math.random() * WARNA_KONFETI.length) | 0],
        p: 6 + Math.random() * 5, l: 3 + Math.random() * 2.5, v: 26 + Math.random() * 30, putar: Math.random() * 6.283, vp: 1.5 + Math.random() * 3,
        fase: Math.random() * 6.283, ayun: 10 + Math.random() * 16 };
    }
    function gambar(k) {
      var c = k.ctx;
      c.clearRect(0, 0, k.lebar, k.tinggi);
      for (var i = 0; i < kertas.length; i++) {
        var q = kertas[i];
        c.save();
        c.translate(q.x + Math.sin(q.fase) * q.ayun, q.y);
        c.rotate(q.putar);
        c.scale(1, Math.cos(q.putar * 1.7));   // kertas berputar, tampak memipih dan melebar
        c.globalAlpha = .85; c.fillStyle = q.w;
        c.fillRect(-q.p / 2, -q.l / 2, q.p, q.l);
        c.restore();
      }
    }
    return kanvasPanel(w, "tb-konfeti", function (k, dt) {
      for (var i = 0; i < kertas.length; i++) {
        var q = kertas[i];
        q.y += q.v * dt; q.fase += dt * 1.1; q.putar += q.vp * dt;
        if (q.y > k.tinggi + 10) kertas[i] = baru(k, false);
      }
      gambar(k);
    }, function (k) {
      var jumlah = Math.min(90, Math.round(k.lebar * k.tinggi / 6000));
      while (kertas.length < jumlah) kertas.push(baru(k, true));
      kertas.length = jumlah;
    });
  }

  /* ---------- Angka tahun baru berkilau di langit foto ---------- */
  function pasangAngka(w) {
    var d = document.createElement("div");
    d.className = "tb-angka";
    d.setAttribute("aria-hidden", "true");
    d.innerHTML = "<span>" + tahunBaru() + "</span>" + Array(9).join("<i></i>");
    var tabir = w.querySelector(".panel-tabir");
    w.insertBefore(d, tabir ? tabir.nextSibling : w.firstChild);
    return function () { d.remove(); };
  }

  /* ---------- Lencana hitung mundur di bawah judul ---------- */
  function pasangHitung(w) {
    var p = document.createElement("p");
    p.className = "tb-hitung";
    p.setAttribute("aria-hidden", "true");
    var n = sisaHari(), t = tahunBaru();
    var teks = n <= 1 ? "Malam ini pergantian tahun " + t : "Menuju " + t + ", " + n + " hari lagi";
    p.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19"/></svg>';
    p.appendChild(document.createTextNode(teks));
    var judul = w.querySelector(".panel-judul");
    if (judul) judul.appendChild(p); else w.appendChild(p);
    return function () { p.remove(); };
  }

  var PEMASANG = { kembangApi: pasangKembangApi, konfeti: pasangKonfeti, angka: pasangAngka, hitung: pasangHitung };

  function pasang(pilihan) {
    var w = wadah(); if (!w) return;
    Object.keys(PEMASANG).forEach(function (k) {
      var mau = !!(pilihan && pilihan[k]);
      document.documentElement.classList.toggle("tahunbaru-" + k, mau);
      if (mau && !lapisan[k]) lapisan[k] = PEMASANG[k](w);
      if (!mau && lapisan[k]) { lapisan[k](); delete lapisan[k]; }
    });
  }

  /* Musim tahun baru: 23 sampai 31 Desember menurut jam perangkat pengunjung. */
  function musimTahunBaru(d) { return d.getMonth() === 11 && d.getDate() >= 23; }
  var BAWAAN = { kembangApi: true, hitung: true };
  function mulaiOtomatis() {
    var paksa = /[?&]tahunbaru=([^&#]*)/.exec(location.search), pilihan = null;
    if (paksa) {
      var nilai = decodeURIComponent(paksa[1]);
      if (nilai === "1") pilihan = BAWAAN;
      else if (nilai !== "0") { pilihan = {}; nilai.split(",").forEach(function (n) { if (PEMASANG[n]) pilihan[n] = true; }); }
    } else if (musimTahunBaru(new Date())) pilihan = BAWAAN;
    if (pilihan) pasang(pilihan);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulaiOtomatis); else mulaiOtomatis();

  window.TahunBaru = { pasang: pasang, musimTahunBaru: musimTahunBaru };
})();
