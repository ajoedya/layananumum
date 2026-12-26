/* Hiasan Natal untuk panel navy beranda (aside.panel): bintang besar bergaris emas yang berpendar di
   pojok kanan atas, bintang kecil berkelip, salju, dan sesekali siluet Sinterklas naik kereta rusa
   yang melintas sekilas di langit panel.
   Tampil sendiri 1 Desember sampai 6 Januari menurut jam pengunjung. ?natal=1 untuk mencoba di luar
   musim, ?natal=0 untuk mematikan. Natal.santa() memanggil kereta sekarang juga (untuk pratinjau).
   Semua lapisan hanya hiasan (aria-hidden, tidak bisa diklik). Bila pengguna memilih kurangi gerakan,
   salju digambar diam, bintang tidak berkelip, dan kereta tidak muncul.
   Kelas di <html>: natal-aktif. Jangan dipakai sebagai nama kelas elemen. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var diamDiminta = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KERAPATAN_SALJU = 5500;           // makin kecil makin lebat (piksel persegi per butir)
  var JEDA_SANTA = [28000, 55000];      // jeda acak antara dua lintasan kereta (ms)
  var lepas = [], panggilSanta = null;

  function svg(tag, atr) { var n = document.createElementNS(NS, tag); for (var k in atr) n.setAttribute(k, atr[k]); return n; }
  function sisip(w, n) { var t = w.querySelector(".panel-tabir"); w.insertBefore(n, t ? t.nextSibling : w.firstChild); }

  /* ---------- Salju: kanvas seukuran isi panel, di atas foto dan di bawah teks ---------- */
  function salju(w) {
    var kanvas = document.createElement("canvas");
    kanvas.className = "natal-salju"; kanvas.setAttribute("aria-hidden", "true");
    sisip(w, kanvas);
    var ctx = kanvas.getContext("2d"), butir = [], L = 0, T = 0, jalan = true, rangka = 0, akhir = 0;
    function baru(acak) {
      var r = .7 + Math.pow(Math.random(), 2) * 2.2;
      return { x: Math.random() * L, y: acak ? Math.random() * T : -6, r: r, v: 12 + r * 10 + Math.random() * 8,
        fase: Math.random() * 6.28, ayun: 6 + Math.random() * 12, a: .4 + r / 6 };
    }
    function ukur() {
      var rasio = Math.min(2, window.devicePixelRatio || 1);
      kanvas.style.height = "0";   // tinggi lama jangan ikut terukur, supaya foto panel tidak tergeser
      L = w.clientWidth; T = Math.max(w.clientHeight, w.scrollHeight);
      kanvas.style.height = T + "px";
      kanvas.width = Math.round(L * rasio); kanvas.height = Math.round(T * rasio);
      ctx.setTransform(rasio, 0, 0, rasio, 0, 0);
      var n = Math.min(260, Math.round(L * T / KERAPATAN_SALJU));
      while (butir.length < n) butir.push(baru(true));
      butir.length = n;
      if (diamDiminta) gambar();
    }
    function gambar() {
      ctx.clearRect(0, 0, L, T); ctx.fillStyle = "#fff";
      for (var i = 0; i < butir.length; i++) {
        var b = butir[i]; ctx.globalAlpha = b.a;
        ctx.beginPath(); ctx.arc(b.x + Math.sin(b.fase) * b.ayun, b.y, b.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function langkah(t) {
      rangka = 0; if (!jalan) return;
      var dt = Math.min(.05, akhir ? (t - akhir) / 1000 : 0); akhir = t;
      for (var i = 0; i < butir.length; i++) {
        var b = butir[i]; b.y += b.v * dt; b.fase += dt * .9;
        if (b.y > T + 6) butir[i] = baru(false);
      }
      gambar(); rangka = requestAnimationFrame(langkah);
    }
    function mulai() { if (!diamDiminta && !rangka && jalan) { akhir = 0; rangka = requestAnimationFrame(langkah); } }
    var ro = new ResizeObserver(ukur); ro.observe(w);
    var io = new IntersectionObserver(function (e) { jalan = e[0].isIntersecting && !document.hidden; mulai(); }); io.observe(w);
    function tab() { jalan = !document.hidden; mulai(); }
    document.addEventListener("visibilitychange", tab);
    ukur(); mulai();
    return function () { jalan = false; cancelAnimationFrame(rangka); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", tab); kanvas.remove(); };
  }

  /* ---------- Bintang emas ---------- */
  function bintang(w) {
    var d = document.createElement("div");
    d.className = "natal-bintang"; d.setAttribute("aria-hidden", "true");
    var s = svg("svg", { viewBox: "-50 -50 100 100", focusable: "false", "class": "besar" });
    var p = "";
    for (var i = 0; i < 16; i++) {
      var r = i % 2 ? 11 : (i % 4 === 0 ? 46 : 26), a = i * Math.PI / 8 - Math.PI / 2;
      p += (i ? "L" : "M") + (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r).toFixed(1);
    }
    s.appendChild(svg("path", { d: p + "Z", fill: "rgba(255,210,122,.12)", stroke: "#ffd27a", "stroke-width": 1.6, "stroke-linejoin": "round" }));
    s.appendChild(svg("circle", { r: 3.2, fill: "#fff3d6" }));
    d.appendChild(s);
    [[8, 30], [22, 12], [34, 46], [52, 22], [64, 58], [12, 64], [44, 8], [72, 36]].forEach(function (k, j) {
      var b = document.createElement("i");
      b.style.left = k[0] + "%"; b.style.top = k[1] + "%"; b.style.animationDelay = (-j * .37).toFixed(2) + "s";
      d.appendChild(b);
    });
    w.appendChild(d);
    return function () { d.remove(); };
  }

  /* ---------- Siluet Sinterklas dan kereta rusa yang melintas ---------- */
  // Digambar menghadap ke kanan (rusa di depan): dua rusa, tali kekang, kereta, dan Sinterklas.
  var GAMBAR_SANTA =
    '<svg viewBox="0 0 120 40" focusable="false">' +
    '<g fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
    // Rusa depan
    '<ellipse cx="104" cy="17" rx="7" ry="3.4" stroke="none"/><path d="M110 15l4-4 2 1-3 4z" stroke="none"/>' +
    '<path d="M113 11l-1-5M113 9l3-3M112 8l-3-3" fill="none" stroke-width="1"/>' +
    '<path d="M99 19l-3 6M102 20l-1 6M106 20l2 6M109 19l4 5" fill="none" stroke-width="1.2"/>' +
    // Rusa belakang
    '<ellipse cx="84" cy="21" rx="7" ry="3.4" stroke="none"/><path d="M90 19l4-4 2 1-3 4z" stroke="none"/>' +
    '<path d="M93 15l-1-5M93 13l3-3M92 12l-3-3" fill="none" stroke-width="1"/>' +
    '<path d="M79 23l-3 6M82 24l-1 6M86 24l2 6M89 23l4 5" fill="none" stroke-width="1.2"/>' +
    // Tali kekang
    '<path d="M50 22Q70 26 84 21Q96 18 104 17" fill="none" stroke-width=".8"/>' +
    // Kereta dan lunasnya
    '<path d="M22 22h28l-3 9H27z" stroke="none"/><path d="M18 34h34q4 0 6-4" fill="none" stroke-width="1.6"/>' +
    '<path d="M26 31v3M46 31v3" fill="none" stroke-width="1.2"/>' +
    // Karung hadiah dan Sinterklas
    '<circle cx="27" cy="19" r="5" stroke="none"/>' +
    '<path d="M36 22v-7q0-3 3-3h3q3 0 3 3v7z" stroke="none"/><circle cx="41" cy="9.5" r="2.8" stroke="none"/>' +
    '<path d="M38.5 8l3-5 3 4z" stroke="none"/><circle cx="44.5" cy="2.8" r="1.1" stroke="none"/>' +
    '<path d="M45 16l5 4" fill="none" stroke-width="1.2"/>' +
    '</g></svg>';

  function santa(w) {
    if (diamDiminta || !Element.prototype.animate) return function () {};
    // Kereta berjalan dari luar tepi kiri ke luar tepi kanan panel. Lapisan langit memotongnya di tepi
    // panel, supaya kereta yang sedang masuk atau keluar tidak memunculkan bilah gulir.
    var langit = document.createElement("div");
    langit.className = "natal-langit"; langit.setAttribute("aria-hidden", "true");
    var d = document.createElement("div");
    d.className = "natal-santa"; d.innerHTML = GAMBAR_SANTA;
    langit.appendChild(d);
    sisip(w, langit);
    var waktu = null, anim = null;
    function lintas() {
      clearTimeout(waktu);
      if (document.hidden) { jadwal(); return; }
      var L = w.clientWidth, lebar = L < 500 ? 72 : 96, kanan = Math.random() < .5;
      var y = (L < 500 ? 46 : 70) + Math.random() * (L < 500 ? 40 : 90);
      d.style.width = lebar + "px"; d.style.top = y.toFixed(0) + "px";
      var dari = kanan ? -lebar - 10 : L + 10, ke = kanan ? L + 10 : -lebar - 10, balik = kanan ? 1 : -1;
      var langkah = [];
      for (var i = 0; i <= 10; i++) {
        var t = i / 10, x = dari + (ke - dari) * t, naik = -Math.sin(t * Math.PI) * 26 + Math.sin(t * Math.PI * 4) * 3;
        langkah.push({ transform: "translate(" + x.toFixed(1) + "px," + naik.toFixed(1) + "px) scaleX(" + balik + ")",
          opacity: t < .08 || t > .92 ? 0 : .85 });
      }
      anim = d.animate(langkah, { duration: 7000 + Math.random() * 2000, easing: "linear" });
      anim.onfinish = jadwal;
    }
    function jadwal() { waktu = setTimeout(lintas, JEDA_SANTA[0] + Math.random() * (JEDA_SANTA[1] - JEDA_SANTA[0])); }
    waktu = setTimeout(lintas, 6000 + Math.random() * 6000);
    panggilSanta = lintas;
    return function () { clearTimeout(waktu); if (anim) anim.cancel(); langit.remove(); panggilSanta = null; };
  }

  function pasang(aktif) {
    while (lepas.length) lepas.pop()();
    document.documentElement.classList.toggle("natal-aktif", !!aktif);
    var w = document.querySelector("aside.panel");
    if (!aktif || !w) return;
    lepas.push(salju(w), bintang(w), santa(w));
  }

  /* Musim Natal: 1 Desember sampai 6 Januari menurut jam perangkat pengunjung. */
  function musimNatal(d) { var b = d.getMonth(); return b === 11 || (b === 0 && d.getDate() <= 6); }
  function mulaiOtomatis() {
    var paksa = /[?&]natal=([01])/.exec(location.search);
    // Tema acara menentukan apakah hari ini giliran Natal (misalnya bukan saat Isra Mikraj atau Tahun Baru).
    var acara = window.TemaAcara && TemaAcara.kini();
    pasang(paksa ? paksa[1] === "1" : window.TemaAcara ? !!acara && acara.tema === "natal" : musimNatal(new Date()));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulaiOtomatis); else mulaiOtomatis();

  window.Natal = { pasang: pasang, musimNatal: musimNatal, santa: function () { if (panggilSanta) panggilSanta(); } };
})();
