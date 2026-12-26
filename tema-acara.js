/* Tema acara untuk panel navy beranda (aside.panel): hiasan di langit panel dan satu baris sapaan di bawah judul,
   berganti sendiri mengikuti kalender-acara.js. Palet tetap navy dan emas; warna lain hanya pada ornamennya.
   Tema "natal" digambar natal.js; di sini hanya sapaannya.
   Untuk mencoba: ?tanggal=2027-08-17 (tampilan pada tanggal itu), ?acara=ramadan (id acara di kalender-acara.js),
   ?acara=0 untuk mematikan. Semua lapisan hanya hiasan (aria-hidden, tidak bisa diklik). Bila pengguna memilih
   kurangi gerakan, ornamen diam dan butiran digambar sekali saja. */
(function () {
  "use strict";
  var diam = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EMAS = "#ffd27a", MERAH = "#d8352f", PUTIH = "#fdfbf6";
  var lepas = [], nomor = 0;

  /* ---------- Ornamen (SVG) ----------
     Tiap fungsi mengembalikan SVG berikut ukurannya. Gradien memakai id unik supaya tidak bertabrakan. */
  function svg(vb, isi, l, t) { return '<svg viewBox="' + vb + '" width="' + l + '" height="' + t + '" focusable="false">' + isi + "</svg>"; }
  function grad(warna, atr) {
    var id = "ta" + (++nomor);
    return { url: "url(#" + id + ")", def: "<defs><linearGradient id='" + id + "' " + (atr || "x1='0' y1='0' x2='0' y2='1'") + ">" +
      warna.map(function (w, i) { return "<stop offset='" + (i / (warna.length - 1)) + "' stop-color='" + w + "'/>"; }).join("") + "</linearGradient></defs>" };
  }
  function bintangKecil(x, y, r, w) {
    return "<path d='M" + x + " " + (y - r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "Q" + x + " " + y + " " + x + " " + (y + r) +
      "Q" + x + " " + y + " " + (x - r) + " " + y + "Q" + x + " " + y + " " + x + " " + (y - r) + "Z' fill='" + (w || EMAS) + "'/>";
  }
  var ORNAMEN = {
    bulan: function () {
      var g = grad(["#fff0c4", EMAS, "#e0a040"], "x1='0' y1='0' x2='1' y2='1'");
      return svg("-40 -40 80 80", g.def + "<path d='M30.5 15A34 34 0 1 1 6.3-33.4A28 28 0 1 0 30.5 15Z' fill='" + g.url + "'/>" + bintangKecil(17, -9, 9, "#fff0c4"), 72, 72);
    },
    lentera: function () {
      var k = grad(["#fff3cf", "#ffcf6e", "#f0a040"]), e = grad(["#ffe3a3", "#c98a2e"]);
      return svg("0 0 40 78", k.def + e.def + "<circle cx='20' cy='4' r='3' fill='none' stroke='" + EMAS + "' stroke-width='1.6'/>" +
        "<path d='M8 21Q10 9 20 7Q30 9 32 21Z' fill='" + e.url + "'/><rect x='6' y='21' width='28' height='4' rx='1.5' fill='#ffe3a3'/>" +
        "<path d='M8 25L4 41L9 59H31L36 41L32 25Z' fill='" + k.url + "'/>" +
        "<path d='M8 25L4 41L9 59H31L36 41L32 25ZM15 25L12.5 41L15.5 59M25 25L27.5 41L24.5 59M4 41H36' fill='none' stroke='#a86a1c' stroke-width='1.3' stroke-linejoin='round'/>" +
        "<rect x='7' y='59' width='26' height='4' rx='1.5' fill='#ffe3a3'/><path d='M11 63H29L24 70H16Z' fill='" + e.url + "'/><path d='M20 70V77' stroke='" + EMAS + "' stroke-width='1.8' stroke-linecap='round'/>", 38, 74);
    },
    ketupat: function () {
      var a = grad(["#e9eda6", "#bccb62"], "x1='0' y1='0' x2='1' y2='1'"), b = grad(["#a9bd4e", "#7d9638"], "x1='0' y1='0' x2='1' y2='1'"), s = "";
      for (var i = 0; i < 5; i++) for (var j = 0; j < 5; j++) s += "<rect x='" + (-20 + i * 8) + "' y='" + (-20 + j * 8) + "' width='8' height='8' fill='" + ((i + j) % 2 ? b.url : a.url) + "'/>" +
        ((i + j) % 2 ? "<path d='M" + (-20 + i * 8) + " " + (-16 + j * 8) + "h8' stroke='#5f7627' stroke-width='.7'/>" : "<path d='M" + (-16 + i * 8) + " " + (-20 + j * 8) + "v8' stroke='#8fa342' stroke-width='.7'/>");
      return svg("0 0 64 92", a.def + b.def + "<path d='M32 0V8' stroke='#e9eda6' stroke-width='2'/>" +
        "<path d='M30 60Q22 72 26 90Q33 78 34 62ZM34 60Q44 70 42 86Q34 76 31 62Z' fill='" + a.url + "' stroke='#7d9638' stroke-width='.7'/>" +
        "<g transform='translate(32 35) rotate(45)'>" + s + "<rect x='-20' y='-20' width='40' height='40' rx='2' fill='none' stroke='#6b842d' stroke-width='1.2'/></g>", 54, 78);
    },
    lampion: function () {
      var m = grad(["#f2584a", "#d8352f", "#a81f22"]), e = grad(["#ffe3a3", "#d9983a"]);
      return svg("0 0 56 88", m.def + e.def + "<path d='M28 0V6' stroke='" + EMAS + "' stroke-width='1.6'/><rect x='17' y='6' width='22' height='6' rx='2' fill='" + e.url + "'/>" +
        "<ellipse cx='28' cy='32' rx='26' ry='21' fill='" + m.url + "'/><g fill='none' stroke='#ffb27a' stroke-opacity='.55' stroke-width='1.1'><ellipse cx='28' cy='32' rx='17' ry='21'/><ellipse cx='28' cy='32' rx='7' ry='21'/></g>" +
        "<circle cx='28' cy='32' r='8.5' fill='none' stroke='" + EMAS + "' stroke-width='1.5'/><path d='M28 26.5V37.5M23.5 29.5H32.5M23.5 34.5H32.5' stroke='" + EMAS + "' stroke-width='1.5' stroke-linecap='round'/>" +
        "<rect x='17' y='52' width='22' height='6' rx='2' fill='" + e.url + "'/><path d='M22 58V80M28 58V87M34 58V80M25 58V84M31 58V84' stroke='#e2473d' stroke-width='1.6' stroke-linecap='round'/>", 52, 82);
    },
    koin: function () {
      var g = grad(["#fff0c4", "#f3bb55", "#b87a24"], "x1='0' y1='0' x2='1' y2='1'"), t = "";
      for (var i = 0; i < 28; i++) { var a = i * Math.PI / 14; t += "<circle cx='" + (Math.cos(a) * 31).toFixed(1) + "' cy='" + (Math.sin(a) * 31).toFixed(1) + "' r='1.1'/>"; }
      return svg("-38 -38 76 76", g.def + "<circle r='36' fill='" + g.url + "'/><g fill='#8a5208'>" + t + "</g><circle r='26' fill='none' stroke='#8a5208' stroke-width='1.4'/>" +
        "<text y='5' text-anchor='middle' font-family='Public Sans, sans-serif' font-weight='800' font-size='17' fill='#7a4606'>ORI</text><text y='16' text-anchor='middle' font-family='Public Sans, sans-serif' font-weight='700' font-size='8' fill='#7a4606'>1946</text>" +
        "<path d='M-9-12Q0-20 9-12' fill='none' stroke='#7a4606' stroke-width='1.5' stroke-linecap='round'/>", 70, 70);
    },
    palu: function () {
      var g = grad(["#ffe3a3", "#e0a040", "#a86a1c"]), k = grad(["#c98a3e", "#7c4a16"]);
      return svg("0 0 100 84", g.def + k.def + "<g class='ta-ketuk'><g transform='rotate(-28 44 34)'><rect x='46' y='30' width='52' height='7' rx='3.5' fill='" + k.url + "'/>" +
        "<rect x='30' y='14' width='20' height='40' rx='3' fill='" + k.url + "'/><rect x='27' y='10' width='26' height='8' rx='3' fill='" + g.url + "'/><rect x='27' y='50' width='26' height='8' rx='3' fill='" + g.url + "'/></g></g>" +
        "<rect x='12' y='70' width='48' height='7' rx='3' fill='" + g.url + "'/><rect x='6' y='77' width='60' height='6' rx='2.5' fill='" + k.url + "'/>", 88, 74);
    },
    teratai: function () {
      var a = grad(["#fff", "#f7c9d6", "#dd7f9e"]), b = grad(["#fbe3ea", "#e698b1"]);
      function k(r, w, h) { return "<path transform='rotate(" + r + " 50 62)' d='M50 62C" + (50 - w) + " " + (62 - h * .45) + " " + (50 - w * .5) + " " + (62 - h * .85) + " 50 " + (62 - h) + "C" + (50 + w * .5) + " " + (62 - h * .85) + " " + (50 + w) + " " + (62 - h * .45) + " 50 62Z' fill='" + (Math.abs(r) % 40 ? b.url : a.url) + "' stroke='#c9688a' stroke-width='.8'/>"; }
      return svg("0 0 100 76", a.def + b.def + k(-80, 11, 44) + k(80, 11, 44) + k(-60, 13, 48) + k(60, 13, 48) + k(-40, 14, 50) + k(40, 14, 50) + k(-20, 14, 52) + k(20, 14, 52) + k(0, 14, 54) +
        "<path d='M8 64Q50 78 92 64Q78 74 50 75Q22 74 8 64Z' fill='#6fa36b' opacity='.85'/>", 96, 73);
    },
    buku: function () {
      var g = grad(["#fff6de", "#f0d9a4"]);
      return svg("0 0 100 82", g.def + bintangKecil(50, 14, 11, EMAS) + bintangKecil(28, 24, 6, "#fff0c4") + bintangKecil(72, 22, 6, "#fff0c4") +
        "<path d='M50 44C38 34 20 34 8 38V74C20 70 38 70 50 79C62 70 80 70 92 74V38C80 34 62 34 50 44Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.6' stroke-linejoin='round'/>" +
        "<path d='M50 44V79M16 46Q30 43 42 50M16 54Q30 51 42 58M16 62Q30 59 42 66M84 46Q70 43 58 50M84 54Q70 51 58 58M84 62Q70 59 58 66' fill='none' stroke='#c98a2e' stroke-width='1.3' stroke-linecap='round'/>", 92, 75);
    },
    merpati: function () {
      return svg("0 0 96 74", "<g fill='" + PUTIH + "' stroke='#cfdbe4' stroke-width='.9' stroke-linejoin='round'><path d='M12 46C24 46 30 40 38 36C36 22 44 10 60 4C56 14 60 20 58 32C64 28 72 28 77 33L86 36L78 40C74 52 60 60 44 58C34 62 22 62 12 56C18 54 20 52 22 50C18 50 14 48 12 46Z'/>" +
        "<path d='M40 37C46 26 58 20 74 6C76 20 70 34 57 43C50 47 42 44 40 37Z'/></g><circle cx='76' cy='35' r='1.2' fill='#0f3554'/><path d='M85 36.5q5 3 7 8M88 40l5-1M90 43l4 2' stroke='#7da56a' stroke-width='1.4' fill='none' stroke-linecap='round'/>", 86, 66);
    }
  };

  /* ---------- Butiran di kanvas seukuran isi panel ----------
     naik: titik cahaya yang melayang ke atas; gugur: kelopak atau kertas warna yang jatuh; kembang: kembang api. */
  function butiran(o) {
    return function (w) {
      var c = document.createElement("canvas"); c.className = "ta-butiran"; c.setAttribute("aria-hidden", "true"); sisip(w, c);
      var x = c.getContext("2d"), b = [], L = 0, T = 0, jalan = true, rangka = 0, akhir = 0, jeda = 0;
      function acak(a, z) { return a + Math.random() * (z - a); }
      function warna() { return o.warna[Math.floor(Math.random() * o.warna.length)]; }
      function baru(awal) {
        return o.jenis === "naik" ? { x: acak(0, L), y: awal ? acak(0, T) : T + 6, r: acak(.8, 2.2), v: -acak(6, 18), f: acak(0, 6.28), a: acak(.35, .9), w: warna() }
          : { x: acak(0, L), y: awal ? acak(0, T) : -10, r: acak(o.ukuran[0], o.ukuran[1]), v: acak(16, 34), f: acak(0, 6.28), p: acak(-1.6, 1.6), s: acak(0, 6.28), a: acak(.55, .95), w: warna() };
      }
      function ledak(px, py) { var n = 60, k = warna(), v = acak(46, 84); for (var i = 0; i < n; i++) { var a = i / n * 6.283; var z = v * Math.sqrt(acak(.08, 1)); b.push({ x: px, y: py, vx: Math.cos(a) * z, vy: Math.sin(a) * z, u: 0, m: acak(1.3, 2), w: Math.random() < .25 ? "#fff" : k }); } }
      function gambar() {
        x.clearRect(0, 0, L, T);
        b.forEach(function (q) {
          x.fillStyle = q.w;
          if (o.jenis === "naik") { x.globalAlpha = q.a * (.55 + .45 * Math.sin(q.f * 2)); x.shadowColor = q.w; x.shadowBlur = 6; x.beginPath(); x.arc(q.x + Math.sin(q.f) * 8, q.y, q.r, 0, 6.283); x.fill(); x.shadowBlur = 0; }
          else if (o.jenis === "gugur") { x.save(); x.globalAlpha = q.a; x.translate(q.x + Math.sin(q.f) * 14, q.y); x.rotate(q.s); x.scale(1, .35 + .65 * Math.abs(Math.cos(q.f * 1.3)));
            if (o.bentuk === "kertas") x.fillRect(-q.r, -q.r * .55, q.r * 2, q.r * 1.1); else { x.beginPath(); x.ellipse(0, 0, q.r, q.r * .55, 0, 0, 6.283); x.fill(); } x.restore(); }
          else { x.globalAlpha = Math.max(0, 1 - q.u / q.m); x.beginPath(); x.arc(q.x, q.y, 1.5, 0, 6.283); x.fill(); }
        });
        x.globalAlpha = 1;
      }
      function ukur() {
        var ra = Math.min(2, window.devicePixelRatio || 1); L = w.clientWidth;
        c.style.height = "0";   // tinggi lama jangan ikut terukur, supaya kanvas bisa mengecil lagi
        T = Math.max(w.clientHeight, w.scrollHeight);
        c.style.height = T + "px"; c.width = Math.round(L * ra); c.height = Math.round(T * ra); x.setTransform(ra, 0, 0, ra, 0, 0);
        if (o.jenis === "kembang") { if (diam) { b = []; ledak(L * .74, 70); ledak(L * .5, 40); b.forEach(function (q) { q.x += q.vx * .5; q.y += q.vy * .5; q.u = .4; }); } }
        else { var n = Math.min(o.batas || 70, Math.round(L * T / o.luas)); while (b.length < n) b.push(baru(true)); b.length = n; }
        if (diam) gambar();
      }
      function langkah(t) {
        rangka = 0; if (!jalan) return;
        var dt = Math.min(.05, akhir ? (t - akhir) / 1000 : 0); akhir = t;
        if (o.jenis === "kembang") {
          jeda -= dt; if (jeda <= 0) { ledak(acak(L * .5, L * .92), acak(30, Math.min(230, T * .4))); jeda = acak(.8, 2.2); }
          b = b.filter(function (q) { q.u += dt; q.vx *= 1 - 1.1 * dt; q.vy = q.vy * (1 - 1.1 * dt) + 26 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.u < q.m; });
        } else for (var i = 0; i < b.length; i++) { var q = b[i]; q.y += q.v * dt; q.f += dt * .9; if (q.p) q.s += q.p * dt; if (q.y < -12 || q.y > T + 12) b[i] = baru(false); }
        gambar(); rangka = requestAnimationFrame(langkah);
      }
      function mulai() { if (!diam && !rangka && jalan) { akhir = 0; rangka = requestAnimationFrame(langkah); } }
      var ro = new ResizeObserver(ukur); ro.observe(w);
      var io = new IntersectionObserver(function (e) { jalan = e[0].isIntersecting && !document.hidden; mulai(); }); io.observe(w);
      function tab() { jalan = !document.hidden; mulai(); }
      document.addEventListener("visibilitychange", tab); ukur(); mulai();
      return function () { jalan = false; cancelAnimationFrame(rangka); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", tab); c.remove(); };
    };
  }

  /* ---------- Penyusun lapisan ---------- */
  function sisip(w, n) { var t = w.querySelector(".panel-tabir"); w.insertBefore(n, t ? t.nextSibling : w.firstChild); }
  function lapisan(kelas, isi) {
    return function (w) {
      var d = document.createElement("div"); d.className = "ta-lapis " + (kelas || ""); d.setAttribute("aria-hidden", "true"); d.innerHTML = isi();
      sisip(w, d); return function () { d.remove(); };
    };
  }
  // Ornamen berdiri di pojok kanan atas.
  function pojok(nama, gerak) { return lapisan("", function () { return "<div class='ta-pojok " + (gerak || "") + "'>" + ORNAMEN[nama]() + "</div>"; }); }
  // Deret ornamen bergantung dari tepi atas: [nama, jarak dari kanan, panjang tali, skala].
  function gantung(daftar) {
    return lapisan("ta-gantung", function () {
      return daftar.map(function (g, i) { return "<div class='ta-ayun' style='right:" + g[1] + "px;--tali:" + g[2] + "px;--skala:" + (g[3] || 1) + ";animation-delay:" + -i * 1.1 + "s'><i></i>" + ORNAMEN[g[0]]() + "</div>"; }).join("");
    });
  }
  var LANGIT = [[8, 18], [22, 8], [38, 30], [55, 14], [70, 44], [12, 60], [46, 5], [84, 62], [94, 30], [31, 74], [64, 80]];
  var langit = lapisan("ta-langit", function () { return LANGIT.map(function (k, j) { return "<b style='left:" + k[0] + "%;top:" + k[1] + "%;animation-delay:" + (-j * .41).toFixed(2) + "s'></b>"; }).join(""); });
  var kain = lapisan("ta-kain", function () { return ""; });
  var kunang = butiran({ jenis: "naik", luas: 7000, batas: 60, warna: ["#ffe3a3", EMAS, "#fff3d6"] });

  /* ---------- Lambang dan adegan khas ----------
     Tiap hari punya lambang sendiri (LAMBANG) dan adegan gambar garis sendiri untuk kaki halaman (ADEGAN).
     Lambang negara Garuda sengaja tidak dipakai karena penggunaannya diatur undang-undang. */
  function kutub(r, a) { return (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r).toFixed(1); }
  function bintang5(r, d) { var p = ""; for (var i = 0; i < 10; i++) p += (i ? "L" : "M") + kutub(i % 2 ? r * (d || .42) : r, i * Math.PI / 5 - Math.PI / 2); return p + "Z"; }
  function sinarGaris(r1, r2, n, a0, a1) { var p = ""; for (var i = 0; i < n; i++) { var a = a0 + (a1 - a0) * i / (n - 1); p += "M" + kutub(r1, a) + "L" + kutub(i % 2 ? r2 * .86 : r2, a); } return p; }
  function orang(x, y, s, isi, ikat) { return "<g transform='translate(" + x + " " + y + ") scale(" + s + ")'><circle cy='-33' r='6.2' fill='" + isi + "'/>" + (ikat ? "<path d='M-6.4-35.5Q0-42 6.4-35.5L6-32.6Q0-35.6-6-32.6Z' fill='" + ikat + "'/>" : "") +
    "<path d='M-8-24Q0-28 8-24L6.4 0L8 25H2L0 5L-2 25H-8L-6.4 0Z' fill='" + isi + "'/><path d='M-7-22L-17-39M7-22L17-39' stroke='" + isi + "' stroke-width='4.6' stroke-linecap='round'/></g>"; }
  function sila(i) {   // lima lambang sila, disederhanakan, berpusat di 0,0 dalam lingkaran berjari-jari 13
    return ["<path d='" + bintang5(8.5) + "' fill='#fff0c4'/>",
      "<g fill='none' stroke='#fff0c4' stroke-width='2'><circle cx='-4.6' cy='-2.6' r='3.6'/><rect x='.8' y='-6' width='7' height='7' rx='1'/><rect x='-8' y='1.6' width='7' height='6.4' rx='1'/><circle cx='4.4' cy='4.4' r='3.4'/></g>",
      "<g fill='#fff0c4'><path d='M-9 1C-10-5-5-9 0-9S10-5 9 1C6 3-6 3-9 1Z'/><path d='M-1.6 1h3.2L2.6 9h-5.2Z'/></g>",
      "<path d='M-9-8Q-9-2-4-3Q0-5 4-3Q9-2 9-8Q12 0 5.4 1.4L3.4 8Q0 10-3.4 8L-5.4 1.4Q-12 0-9-8Z' fill='#fff0c4'/>",
      "<g stroke='#fff0c4' stroke-width='1.6' fill='#fff0c4' stroke-linecap='round'><path d='M-3 9Q-10 3-7-8M3 9Q10 3 7-8' fill='none'/><path d='M-7-8l-3 3M-8-3l-3.4 2M-7.4 2l-3 2.4M-7.4-4l3 2M-7 1l3 1.6' /><circle cx='7' cy='-6' r='2.4'/><circle cx='8.4' cy='0' r='2.4'/><circle cx='5.6' cy='4.6' r='2.2'/></g>"][i];
  }
  var LAMBANG = {
    // Kebangkitan Nasional: matahari terbit di balik pegunungan
    harkitnas: function () {
      var g = grad(["#fff0c4", EMAS, "#e58b3a"]);
      return g.def + "<g transform='translate(60 74)'><path d='" + sinarGaris(35, 56, 15, -Math.PI, 0) + "' stroke='" + EMAS + "' stroke-width='3.4' stroke-linecap='round'/><path d='M-28 0A28 28 0 0 1 28 0Z' fill='" + g.url + "'/></g>" +
        "<path d='M4 100L30 70L44 83L62 62L82 84L94 73L116 100Z' fill='#1b4d75' stroke='" + EMAS + "' stroke-width='1.6' stroke-linejoin='round'/><path d='M62 62L54 71.4L60 75L65 71L70 74.6L72 73Z' fill='" + PUTIH + "'/>" +
        "<path d='M8 104H112' stroke='" + MERAH + "' stroke-width='4' stroke-linecap='round'/><path d='M14 110H106' stroke='" + PUTIH + "' stroke-width='4' stroke-linecap='round'/>";
    },
    // Hari Lahir Pancasila: lima sila dalam satu lingkaran
    pancasila: function () {
      var g = grad(["#2a6796", "#0f3554"]), s = "";
      for (var i = 0; i < 5; i++) { var a = i * 2 * Math.PI / 5 - Math.PI / 2; s += "<g transform='translate(" + (60 + Math.cos(a) * 38).toFixed(1) + " " + (61 + Math.sin(a) * 38).toFixed(1) + ")'><circle r='17' fill='" + g.url + "' stroke='" + EMAS + "' stroke-width='2'/>" + sila(i) + "</g>"; }
      return g.def + "<circle cx='60' cy='61' r='38' fill='none' stroke='" + EMAS + "' stroke-width='1.6' stroke-dasharray='1 5' stroke-linecap='round'/>" +
        "<path d='M48 61A12 12 0 0 1 72 61Z' fill='" + MERAH + "'/><path d='M48 61A12 12 0 0 0 72 61Z' fill='" + PUTIH + "'/><circle cx='60' cy='61' r='12' fill='none' stroke='" + EMAS + "' stroke-width='1.6'/>" + s;
    },
    // Hari Kesaktian Pancasila: bintang bercahaya di atas perisai
    kesaktian: function () {
      var g = grad(["#fff0c4", EMAS, "#d9983a"]), p = grad(["#1b4d75", "#0a2338"]);
      return g.def + p.def + "<g transform='translate(60 52)'><path d='" + sinarGaris(42, 54, 24, 0, Math.PI * 23 / 12) + "' stroke='" + EMAS + "' stroke-opacity='.75' stroke-width='2' stroke-linecap='round'/></g>" +
        "<path d='M26 24Q44 26 60 16Q76 26 94 24V58Q94 86 60 104Q26 86 26 58Z' fill='" + p.url + "' stroke='" + EMAS + "' stroke-width='2.6' stroke-linejoin='round'/>" +
        "<path d='M33 68Q34 84 60 96Q86 84 87 68Z' fill='" + PUTIH + "'/><path d='M32.4 60Q32.6 64 33 68H87Q87.4 64 87.6 60Z' fill='" + MERAH + "'/><path transform='translate(60 45)' d='" + bintang5(21) + "' fill='" + g.url + "' stroke='#8a5208' stroke-width='1' stroke-linejoin='round'/>";
    },
    // Hari Sumpah Pemuda: tiga pemuda bergandeng tangan di depan bendera
    "sumpah-pemuda": function () {
      return "<path d='M60 4V60' stroke='#e9d3a0' stroke-width='2.4' stroke-linecap='round'/><g class='ta-kibar'><path d='M61 6C72 1 82 11 94 7C102 4 108 5 114 7V19C108 17 102 16 94 19C82 23 72 13 61 18Z' fill='" + MERAH + "'/><path d='M61 18C72 13 82 23 94 19C102 16 108 17 114 19V31C108 29 102 28 94 31C82 35 72 25 61 30Z' fill='" + PUTIH + "'/></g>" +
        orang(24, 82, .98, "#e0a040", MERAH) + orang(96, 82, .98, "#e0a040", MERAH) + orang(60, 80, 1.1, "#ffe3a3", PUTIH) + "<path d='M6 109H114' stroke='" + EMAS + "' stroke-width='2.4' stroke-linecap='round'/>";
    },
    // Hari Pahlawan: Tugu Pahlawan dalam lingkaran daun
    pahlawan: function () {
      var g = grad(["#fffdf6", "#e6d3a4"], "x1='0' y1='0' x2='1' y2='0'"), d = "";
      for (var i = 0; i < 9; i++) for (var k = -1; k < 2; k += 2) { var a = Math.PI / 2 + k * (.35 + i * .27), x = 60 + Math.cos(a) * 46, y = 58 + Math.sin(a) * 46;
        d += "<ellipse transform='translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + (a * 180 / Math.PI + (k > 0 ? 62 : 118)).toFixed(0) + ")' rx='9.5' ry='4' fill='" + (i % 2 ? "#e0a040" : EMAS) + "'/>"; }
      return g.def + d + "<path d='M60 6L64 16L69 88H51L56 16Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.2' stroke-linejoin='round'/><path d='M58.6 20L56.4 86M61.4 20L63.6 86' stroke='#c9ae74' stroke-width='1'/>" +
        "<path d='M42 88H78V93H42ZM36 93H84V99H36Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.2'/><path d='M46 107Q60 101 74 107L70 115L60 111L50 115Z' fill='" + MERAH + "'/>";
    },
    // Kemerdekaan: Monas dengan api emas
    kemerdekaan: function () {
      var g = grad(["#fffdf6", "#dcc692"], "x1='0' y1='0' x2='1' y2='0'"), a = grad(["#fff0c4", EMAS, "#e58b3a"]);
      return g.def + a.def + "<path d='M22 86C26 74 34 80 44 76V84C34 88 26 82 22 94Z' fill='" + MERAH + "'/><path d='M22 94C26 82 34 88 44 84V92C34 96 26 90 22 102Z' fill='" + PUTIH + "'/><path d='M22 82V114M98 82V114' stroke='#e9d3a0' stroke-width='2'/><path d='M98 86C94 74 86 80 76 76V84C86 88 94 82 98 94Z' fill='" + MERAH + "'/><path d='M98 94C94 82 86 88 76 84V92C86 96 94 90 98 102Z' fill='" + PUTIH + "'/>" +
        "<path d='M60 2C70 10 71 17 67 22H53C49 17 52 12 60 2Z' fill='" + a.url + "'/><path d='M50 22H70L68 27H52Z' fill='" + EMAS + "'/><path d='M55 27H65L68 80H52Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.1'/>" +
        "<path d='M30 78Q60 92 90 78L82 92H38Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.3' stroke-linejoin='round'/><path d='M46 92H74V108H46ZM38 108H82V114H38Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.2'/>";
    }
  };
  function lambang(id, sisi) { return svg("0 0 120 118", LAMBANG[id](), sisi, Math.round(sisi * 118 / 120)); }

  /* ---------- Adegan kebangsaan di kaki halaman (1200 x 180, garis air di y = 160) ---------- */
  function benderaGaris(x, y, t, l) { l = l || 34; var h = l * .32; function k(a, w) { return "<path d='M" + x + " " + (y + a) + "q" + l / 4 + " " + -h * .5 + " " + l / 2 + " 0t" + l / 2 + " 0v" + h + "q" + -l / 4 + " " + h * .5 + " " + -l / 2 + " 0t" + -l / 2 + " 0Z' fill='" + w + "' stroke-width='1'/>"; }
    return k(2, MERAH) + k(2 + h, "#fff") + "<path d='M" + x + " " + y + "V" + t + "'/>"; }
  function pohon(x, s) { return "<path transform='translate(" + x + " 160) scale(" + s + ")' d='M0 0V-20M0-10l7-7M-24-22C-32-36-18-50-8-46C-4-58 14-56 16-45C30-46 32-28 22-21C12-15-14-14-24-22Z'/>"; }
  function burung(x, y) { return "<path d='M" + x + " " + y + "q5-6 9 0q4-6 9 0'/>"; }
  function gedung(d) { return "<path d='" + d.map(function (g) { return "M" + g[0] + " 160V" + (160 - g[2]) + "H" + (g[0] + g[1]) + "V160" + (g[2] > 40 ? "M" + (g[0] + 7) + " " + (170 - g[2]) + "V150M" + (g[0] + g[1] - 7) + " " + (170 - g[2]) + "V150" : ""); }).join("") + "' stroke-opacity='.6'/>"; }
  function figur(x, h, tipe) { var s = h / 62;
    return "<g transform='translate(" + x + " 160) scale(" + s + ")'><circle cy='-55' r='6.5'/>" + ["<path d='M-7-57Q0-66 7-57'/>", "<path d='M-6.5-56L0-68L6.5-56Z'/>", "<path d='M-6-52Q-10-44-7-40M6-52Q10-44 7-40'/>", "<path d='M-7-58H7V-62H-7Z'/>"][tipe % 4] +
      (tipe % 4 === 2 ? "<path d='M-7-46Q0-49 7-46L13-6H-13Z'/><path d='M-4-6V0M4-6V0'/>" : "<path d='M-8-46Q0-49 8-46L7-22L8 0H2L0-19L-2 0H-8L-7-22Z'/>") + "</g>"; }
  var ADEGAN = {
    harkitnas: function () { return "<g transform='translate(600 160)'><path d='M-58 0A58 58 0 0 1 58 0'/><path d='" + sinarGaris(72, 138, 21, -Math.PI + .1, -.1) + "'/></g><path d='M60 160L190 92L250 124L340 66L470 160M730 160L860 66L950 124L1010 92L1140 160M318 80L334 92L346 82L362 94M838 80L854 92L866 82L882 94'/>" + burung(420, 40) + burung(456, 58) + burung(762, 44) + burung(724, 62) + pohon(30, .8) + pohon(1172, .8); },
    pancasila: function () { var s = ""; for (var i = 0; i < 5; i++) { var x = 200 + i * 200; s += "<g transform='translate(" + x + " 104) scale(" + (i === 2 ? 3 : 2.5) + ")' stroke-width='.8'><circle r='15' stroke-width='.9'/><g class='ta-garis'>" + sila(i) + "</g></g>"; }
      return s + "<path d='M20 104H156M244 104H352M448 104H552M648 104H752M848 104H956M1044 104H1180' stroke-dasharray='2 7'/>" + pohon(70, 1) + pohon(1130, 1); },
    kesaktian: function () { var s = ""; [90, 200, 310, 420, 780, 890, 1000, 1110].forEach(function (x) { s += benderaGaris(x, 62, 160, 44); });
      return s + "<g transform='translate(600 78)'><path d='" + bintang5(42) + "' stroke-width='2'/><path d='" + sinarGaris(50, 72, 13, -Math.PI * 1.15, Math.PI * .15) + "'/></g><path d='M520 160V148H680V160M540 148V138H660V148'/>"; },
    "sumpah-pemuda": function () { var s = "", n = 15; for (var i = 0; i < n; i++) { var x = 82 + i * 74; s += figur(x, i % 3 === 1 ? 92 : 84, i); if (i < n - 1) s += "<path d='M" + (x + 11) + " 96Q" + (x + 37) + " 136 " + (x + 63) + " 96'/>"; } return s + benderaGaris(119, 22, 112, 50) + benderaGaris(600 - 37, 14, 112, 56) + benderaGaris(1007, 22, 112, 50); },
    pahlawan: function () { return "<path d='M600 8L609 30L620 138H580L591 30ZM597 34L592 136M603 34L608 136M556 138H644V148H556ZM536 148H664V160H536Z'/>" + "<path d='M60 160V96Q60 74 86 74T112 96V160M128 160V96Q128 74 154 74T180 96V160M196 160V96Q196 74 222 74T248 96V160M50 74H258M952 160V96Q952 74 978 74T1004 96V160M1020 160V96Q1020 74 1046 74T1072 96V160M1088 160V96Q1088 74 1114 74T1140 96V160M942 74H1150'/>" +
      pohon(320, 1.1) + pohon(400, .9) + pohon(800, .9) + pohon(880, 1.1) + benderaGaris(484, 58, 160, 42) + benderaGaris(694, 58, 160, 42) + burung(640, 40) + burung(530, 32) + burung(560, 54); },
    kemerdekaan: function () { var s = ""; [300, 370, 440, 510, 660, 730, 800, 870].forEach(function (x, i) { s += benderaGaris(x, 82, 160, 34); });
      return gedung([[30, 34, 60], [70, 26, 88], [102, 40, 52], [150, 30, 74], [188, 44, 44], [960, 40, 50], [1006, 28, 80], [1040, 42, 58], [1090, 30, 92], [1128, 40, 54]]) + s +
        "<path d='M600 4C612 14 612 22 607 28H593C588 22 590 14 600 4ZM589 28H611L608 35H592ZM595 35H605L609 118H591ZM556 116Q600 136 644 116L632 136H568ZM580 136H620V152H580ZM560 152H640V160H560Z'/>"; }
  };
  var GAMBAR_AIR = "<path d='M0 160H1200" + Array.apply(0, Array(17)).map(function (_, i) { return "M" + (10 + i * 70) + " 169h26M" + (45 + i * 70) + " 177h18"; }).join("") + "'/>";
  function kaki(id) {
    return function () {
      var k = document.querySelector("body[data-siluet] .kaki"); if (!k) return function () {};
      var d = document.createElement("div"); d.className = "ta-adegan"; d.setAttribute("aria-hidden", "true");
      d.innerHTML = "<svg viewBox='0 0 1200 180' focusable='false'>" + ADEGAN[id]() + GAMBAR_AIR + "</svg>";
      k.insertBefore(d, k.firstChild); return function () { d.remove(); };
    };
  }

  var BUTIR = {
    kemerdekaan: function () { return butiran({ jenis: "kembang", warna: [EMAS, "#ff6a5e", "#fff", "#ffe3a3"] }); },
    pahlawan: function () { return butiran({ jenis: "gugur", bentuk: "kelopak", luas: 13000, batas: 30, ukuran: [3, 5], warna: [MERAH, PUTIH, "#f4b9b4"] }); }
  };
  /* ---------- Lambang dan adegan hari besar lain (dulu berbagi ornamen yang sama) ---------- */
  function nyiur(x, h, s) { return "<g transform='translate(" + x + " 160)'><path d='M0 0Q" + 6 * (s || 1) + " " + -h * .5 + " 0 " + -h + "'/><g transform='translate(0 " + -h + ")'><path d='M0 0Q-12-14-26-4M0 0Q-16-4-24 10M0 0Q12-14 26-4M0 0Q16-4 24 10M0 0Q-4-16-14-18M0 0Q4-16 14-18'/><circle cx='-3' cy='4' r='2'/><circle cx='4' cy='4' r='2'/></g></g>"; }
  function menara(x, h) { return "<path d='M" + (x - 6) + " 160V" + (160 - h * .62) + "H" + (x + 6) + "V160M" + (x - 10) + " " + (160 - h * .62) + "H" + (x + 10) + "M" + (x - 4) + " " + (160 - h * .62) + "V" + (160 - h * .84) + "H" + (x + 4) + "V" + (160 - h * .62) + "M" + (x - 6) + " " + (160 - h * .84) + "Q" + x + " " + (160 - h * 1.06) + " " + (x + 6) + " " + (160 - h * .84) + "ZM" + x + " " + (160 - h * .95) + "V" + (160 - h * 1.08) + "'/>"; }
  function sabit(x, y, s, r) { return "<path transform='translate(" + x + " " + y + ") rotate(" + (r || 0) + ") scale(" + s + ")' d='M30.5 15A34 34 0 1 1 6.3-33.4A28 28 0 1 0 30.5 15Z' stroke-width='" + 1.6 / s + "'/>"; }
  function titikBintang(d) { return d.map(function (p) { var r = p[2] || 6; return bintangKecil(p[0], p[1], r * 1.25, "var(--emas)").replace("/>", " stroke='none'/>"); }).join(""); }
  function awan(x, y, s) { return "<path transform='translate(" + x + " " + y + ") scale(" + s + ")' stroke-width='" + 1.6 / s + "' d='M-40 10H40C54 10 54-8 38-8C36-24 14-28 6-16C-4-26-24-20-24-8C-46-12-54 10-40 10Z'/>"; }
  function letup(x, y, r) { return "<g transform='translate(" + x + " " + y + ")'><path d='" + sinarGaris(r * .35, r, 16, 0, Math.PI * 15 / 8) + "'/></g>"; }
  function unta(x, s) { return "<g transform='translate(" + x + " 139) scale(" + s + ")' stroke-width='" + 1.6 / s + "'><path d='M-24 0L-26 18M-18 1L-17 18M10 1L9 18M16 0L18 18M-28-10L-31 2M-28-10Q-24-15-16-14Q-12-26-5-26Q2-26 5-14Q14-13 20-8Q27-8 29-20L30-27Q31-32 36-31L43-28L42-25L36-25Q35-6 24-1Q16 4 0 2Q-16 4-24 0Q-29-3-28-10Z'/></g>"; }
  function domba(x) { return "<g transform='translate(" + x + " 148)'><path d='M-14 0Q-19-5-13-9Q-12-16-5-13Q0-18 5-13Q12-16 13-8Q18-3 12 0ZM-8 0V11M-3 0V11M5 0V11M9 0V11M13-9Q20-13 23-7Q23-2 16-3'/></g>"; }
  function kelopak6(x, y, s, w) { var p = ""; for (var i = 0; i < 6; i++) p += "<ellipse transform='rotate(" + i * 60 + ")' cy='-9' rx='4.6' ry='8.4' fill='" + (w || PUTIH) + "' stroke='#d9cfae' stroke-width='.7'/>"; return "<g transform='translate(" + x + " " + y + ") scale(" + s + ")'>" + p + "<circle r='3' fill='" + EMAS + "'/></g>"; }
  function gigi(x, y, r, n, isi) { var p = ""; for (var i = 0; i < n * 4; i++) p += (i ? "L" : "M") + kutub(i % 4 < 2 ? r : r * .82, i * Math.PI / (n * 2)); return "<path transform='translate(" + x + " " + y + ")' fill-rule='evenodd' d='" + p + "ZM" + r * .5 + " 0A" + r * .5 + " " + r * .5 + " 0 1 0 " + -r * .5 + " 0A" + r * .5 + " " + r * .5 + " 0 1 0 " + r * .5 + " 0Z' " + isi + "/>"; }

  // Hari Buruh: helm proyek di depan roda gigi, kunci dan palu bersilang
  LAMBANG.buruh = function () {
    var g = grad(["#ffe9b0", EMAS, "#e0912f"]);
    return g.def + gigi(60, 58, 54, 14, "fill='#1b4d75' stroke='" + EMAS + "' stroke-width='1.8' stroke-linejoin='round'") +
      "<g stroke-linecap='round'><path d='M28 108L86 62' stroke='#c98a3e' stroke-width='7'/><path d='M92 108L36 62' stroke='#cfdbe4' stroke-width='7'/></g><path d='M78 58L88 48L100 62L90 72Z' fill='#cfdbe4' stroke='#7d93a5' stroke-width='1'/><path d='M24 66A13 13 0 0 1 28 48L34 56L41 53L42 45A13 13 0 0 1 44 64Z' fill='#cfdbe4' stroke='#7d93a5' stroke-width='1'/>" +
      "<path d='M26 58C26 34 40 22 60 22S94 34 94 58Z' fill='" + g.url + "' stroke='#a86a1c' stroke-width='1.4'/><path d='M52 23H68V44H52Z' fill='#fff0c4' stroke='#a86a1c' stroke-width='1.2'/><path d='M18 57H102Q104 66 96 66H24Q16 66 18 57Z' fill='#ffe3a3' stroke='#a86a1c' stroke-width='1.4'/>";
  };
  ADEGAN.buruh = function () {
    function derek(x, k) { return "<path d='M" + x + " 160V22M" + (x + 12 * k) + " 160V34M" + x + " 22L" + (x + 12 * k) + " 34H" + (x - 40 * k) + "M" + (x + 12 * k) + " 34H" + (x + 150 * k) + "M" + x + " 22L" + (x + 150 * k) + " 34M" + x + " 22L" + (x - 40 * k) + " 34V48H" + (x - 26 * k) + "V34M" + (x + 118 * k) + " 34V74M" + (x + 106 * k) + " 74H" + (x + 130 * k) + "V84H" + (x + 106 * k) + "ZM" + [0, 1, 2, 3, 4, 5].map(function (i) { return x + " " + (40 + i * 20) + "L" + (x + 12 * k) + " " + (60 + i * 20); }).join("M") + "'/>"; }
    function pekerja(x, h) { var s = h / 62; return "<g transform='translate(" + x + " 160) scale(" + s + ")'><circle cy='-53' r='6'/><path d='M-10-55H10M-7.5-55Q-7-64 0-64T7.5-55M-8-45Q0-48 8-45L7-22L8 0H2L0-19L-2 0H-8L-7-22ZM-8-44L-15-28M8-44L17-52M-7-34H7'/></g>"; }
    return derek(150, 1) + derek(1050, -1) + pekerja(400, 78) + pekerja(470, 84) + pekerja(730, 84) + pekerja(800, 78) +
      gigi(600, 96, 52, 14, "") + "<path d='M548 160L560 140H640L652 160M16 160V96L46 112V96L76 112V96L106 112V160M1094 160V112L1124 96V112L1154 96V112L1184 96V160M28 128H48M62 128H82M1108 128H1128M1144 128H1164'/><path d='M505 160V126H540M660 126H695V160'/>";
  };
  // Korpri: gedung pelayanan berpilar dengan tunas di atasnya
  LAMBANG.korpri = function () {
    var g = grad(["#fffdf6", "#ecd9ab"]), d = grad(["#b8d98a", "#5f9465"]), p = "";
    for (var i = 0; i < 5; i++) p += "<path d='M" + (27 + i * 14.5) + " 66h8v30h-8Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.1'/>";
    return g.def + d.def + "<path d='M60 34V12' stroke='#5f9465' stroke-width='3' stroke-linecap='round'/><path d='M60 22C44 22 38 12 38 4C52 2 60 10 60 22ZM60 26C76 26 84 16 84 8C70 6 60 14 60 26Z' fill='" + d.url + "' stroke='#3f6e48' stroke-width='1'/>" +
      "<path d='M60 32L104 58H16Z' fill='" + EMAS + "' stroke='#a86a1c' stroke-width='1.4' stroke-linejoin='round'/><circle cx='60' cy='48' r='5.5' fill='#1b4d75'/><path d='M18 58H102V66H18Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.2'/>" + p +
      "<path d='M18 96H102V102H18Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.2'/><path d='M12 102H108V106H12Z' fill='" + MERAH + "'/><path d='M12 106H108V110H12Z' fill='" + PUTIH + "'/>";
  };
  ADEGAN.korpri = function () {
    var s = "<path d='M440 74L600 18L760 74ZM446 74H754V86H446ZM430 150H770V160H430ZM440 142H760V150H440Z'/><circle cx='600' cy='54' r='11'/>", i;
    for (i = 0; i < 7; i++) s += "<path d='M" + (456 + i * 46) + " 86V142M" + (468 + i * 46) + " 86V142'/>";
    [70, 130, 190, 250, 310, 890, 950, 1010, 1070, 1130].forEach(function (x, j) { s += figur(x, j % 2 ? 78 : 84, [3, 2][j % 2]); });
    return s + benderaGaris(386, 34, 160, 44) + benderaGaris(806, 34, 160, 44);
  };
  // Hari Kartini: perempuan berkebaya dan bersanggul dalam bingkai lonjong berhias melati
  LAMBANG.kartini = function () {
    var g = grad(["#1b4d75", "#0a2338"]), k = grad(["#e8737f", "#a8324a"]);
    return g.def + k.def + "<ellipse cx='60' cy='58' rx='42' ry='52' fill='" + g.url + "' stroke='" + EMAS + "' stroke-width='3'/><ellipse cx='60' cy='58' rx='37' ry='47' fill='none' stroke='" + EMAS + "' stroke-opacity='.6' stroke-width='1'/>" +
      "<circle cx='74' cy='34' r='11' fill='#2b1a14'/><path d='M44 44C42 22 78 20 76 46C76 58 70 62 60 62S44 56 44 44Z' fill='#2b1a14'/><path d='M48 44C54 42 62 36 66 32C72 36 73 42 72 48C71 58 66 64 60 64S48 56 48 44Z' fill='#f2c79d'/><path d='M55 60V70Q60 75 66 70V60Z' fill='#e8b98c'/>" +
      "<path d='M29 92C32 76 44 73 55 69L60 84L66 69C76 73 88 76 91 92Q78 109 60 110Q42 109 29 92Z' fill='" + k.url + "' stroke='#ffe3a3' stroke-width='1'/><path d='M55 69L60 92L66 69' fill='none' stroke='#ffe3a3' stroke-width='1.6'/><circle cx='60' cy='90' r='2.6' fill='" + EMAS + "'/>" + kelopak6(84, 30, .42) + kelopak6(20, 92, .82) + kelopak6(35, 106, .6) + kelopak6(100, 92, .82) + kelopak6(86, 107, .6);
  };
  ADEGAN.kartini = function () {
    function puan(x, h, buku) { var s = h / 66; return "<g transform='translate(" + x + " 160) scale(" + s + ")' stroke-width='" + 1.6 / s + "'><circle cy='-56' r='6'/><circle cx='6.6' cy='-60' r='4'/><path d='M-9-46Q0-50 9-46L8-28H-8ZM-3-48L0-38L3-48M-8-28L-10 0H10L8-28M-10-4L6-28'/>" + (buku ? "<path d='M-9-44L-14-32L-4-31M9-44L14-32L4-31M-12-37L0-34L12-37V-29L0-26L-12-29ZM0-34V-26'/>" : "<path d='M-9-44L-13-26M9-44L13-26'/>") + "</g>"; }
    function bunga(x, y, r) { var p = ""; for (var i = 0; i < 6; i++) p += "<ellipse transform='rotate(" + i * 60 + ")' cy='" + -r * .6 + "' rx='" + r * .3 + "' ry='" + r * .5 + "'/>"; return "<path d='M" + x + " 160V" + (y + r) + "M" + x + " " + (150) + "q8-10 16-8M" + x + " 144q-8-10-16-8'/><g transform='translate(" + x + " " + y + ")'>" + p + "<circle r='" + r * .2 + "'/></g>"; }
    var s = ""; [[60, 112, 15], [120, 92, 19], [180, 116, 14], [1020, 116, 14], [1080, 92, 19], [1140, 112, 15]].forEach(function (b) { s += bunga(b[0], b[1], b[2]); });
    [270, 360, 450, 750, 840, 930].forEach(function (x, i) { s += puan(x, i % 2 ? 92 : 84, i % 2 === 0); });
    return s + puan(600, 118, true) + "<g transform='translate(600 74)'><path d='" + sinarGaris(48, 66, 15, -Math.PI, 0) + "'/></g>";
  };
  // Hari Pelanggan Nasional: balon percakapan tersenyum dengan lima bintang
  LAMBANG.harpelnas = function () {
    var g = grad(["#fff6de", "#f3cf86"]), s = "";
    for (var i = 0; i < 5; i++) s += "<path transform='translate(" + (20 + i * 20) + " " + (104 - (i % 4 ? 3 : 0)) + ")' d='" + bintang5(9) + "' fill='" + EMAS + "' stroke='#a86a1c' stroke-width='.8'/>";
    return g.def + "<path d='M72 20H100Q112 20 112 32V56Q112 68 102 68V80L90 68H72Z' fill='#1b4d75' stroke='" + EMAS + "' stroke-width='1.8'/><path d='M84 38H102M84 48H98' stroke='#ffe3a3' stroke-width='2.4' stroke-linecap='round'/>" +
      "<path d='M22 6H74Q88 6 88 20V58Q88 72 74 72H44L28 88V72H22Q8 72 8 58V20Q8 6 22 6Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.6' stroke-linejoin='round'/><circle cx='36' cy='32' r='4' fill='#0f3554'/><circle cx='60' cy='32' r='4' fill='#0f3554'/><path d='M30 46Q48 64 66 46' fill='none' stroke='#0f3554' stroke-width='4' stroke-linecap='round'/>" + s;
  };
  ADEGAN.harpelnas = function () {
    function loket(x) { return "<path d='M" + (x - 60) + " 160V118H" + (x + 60) + "V160M" + (x - 68) + " 118H" + (x + 68) + "V111H" + (x - 68) + "ZM" + (x - 66) + " 111V52H" + (x + 66) + "V111M" + (x - 66) + " 66H" + (x + 66) + "M" + (x - 20) + " 59H" + (x + 20) + "'/><g transform='translate(" + x + " 0)'><circle cy='82' r='8'/><path d='M-14 111Q-14 95 0 95T14 111'/></g>"; }
    function balon(x, y, isi) { return "<path d='M" + (x - 26) + " " + (y - 15) + "H" + (x + 26) + "Q" + (x + 32) + " " + (y - 15) + " " + (x + 32) + " " + (y - 9) + "V" + (y + 7) + "Q" + (x + 32) + " " + (y + 13) + " " + (x + 26) + " " + (y + 13) + "H" + (x - 8) + "L" + (x - 16) + " " + (y + 22) + "V" + (y + 13) + "H" + (x - 26) + "Q" + (x - 32) + " " + (y + 13) + " " + (x - 32) + " " + (y + 7) + "V" + (y - 9) + "Q" + (x - 32) + " " + (y - 15) + " " + (x - 26) + " " + (y - 15) + "Z'/>" + isi; }
    var bt = function (x, y) { return [-18, 0, 18].map(function (d) { return "<path transform='translate(" + (x + d) + " " + (y - 1) + ")' d='" + bintang5(7) + "'/>"; }).join(""); };
    return loket(420) + loket(600) + loket(780) + figur(300, 82, 0) + figur(240, 78, 2) + figur(180, 84, 3) + figur(120, 78, 1) + figur(900, 82, 2) + figur(960, 80, 0) + figur(1020, 84, 3) + figur(1080, 78, 2) +
      balon(240, 44, bt(240, 44)) + balon(962, 44, "<path d='M950 40v3M974 40v3M948 48Q962 58 976 48'/>") + pohon(40, .9) + pohon(1160, .9);
  };
  // Wafat Yesus Kristus: salib di bukit saat senja, tanpa butiran bergerak
  LAMBANG.wafat = function () {
    var g = grad(["#ffe3a3", "#c98a3e"]), l = grad(["rgba(255,210,122,.05)", "rgba(229,139,58,.55)"]);
    return g.def + l.def + "<circle cx='60' cy='70' r='46' fill='" + l.url + "'/><path d='M55 10H65V36H86V46H65V94H55V46H34V36H55Z' fill='" + g.url + "' stroke='#8a5208' stroke-width='1.2' stroke-linejoin='round'/><path d='M36 41Q46 56 60 45Q74 56 84 41L86 62Q80 52 76 53Q68 62 60 56Q52 62 44 53Q40 52 34 62Z' fill='" + PUTIH + "' opacity='.92'/>" +
      "<path d='M4 108Q30 80 60 86Q92 80 116 108Z' fill='#0a2338' stroke='" + EMAS + "' stroke-width='1.6'/>";
  };
  ADEGAN.wafat = function () { return "<path d='M0 160Q160 128 330 140Q470 82 600 80Q730 82 870 140Q1040 128 1200 160'/><path d='M596 80V18H604V80M580 34H620V42H580ZM492 98V52H498V98M480 64H510M702 98V52H708V98M690 64H720'/>" + pohon(150, 1) + pohon(250, .8) + pohon(950, .8) + pohon(1050, 1) + awan(260, 50, .9) + awan(940, 46, 1); };
  // Paskah: bunga lili di depan matahari terbit
  LAMBANG.paskah = function () {
    var g = grad(["#fff0c4", EMAS, "#f0a050"]), p = grad(["#ffffff", "#f3ead2"]);
    function lili(x, y, r, s) { return "<g transform='translate(" + x + " " + y + ") rotate(" + r + ") scale(" + s + ")'><path d='M0 26C-4 14-10 6-20-4C-12-6-8-4-5 0C-6-10-4-18 0-24C4-18 6-10 5 0C8-4 12-6 20-4C10 6 4 14 0 26Z' fill='" + p.url + "' stroke='#cdbf94' stroke-width='1.2' stroke-linejoin='round'/><path d='M0 14V-6M0 10L-5-2M0 10L5-2' stroke='#e0a040' stroke-width='1.6' stroke-linecap='round'/></g>"; }
    return g.def + p.def + "<g transform='translate(60 62)'><path d='" + sinarGaris(38, 56, 24, 0, Math.PI * 23 / 12) + "' stroke='" + EMAS + "' stroke-width='2.6' stroke-linecap='round'/><circle r='32' fill='" + g.url + "'/></g>" +
      "<path d='M60 114Q60 90 60 72M60 112Q48 98 36 84M60 112Q72 98 84 84' fill='none' stroke='#4f8a58' stroke-width='3' stroke-linecap='round'/><path d='M60 112Q34 112 22 94Q44 92 60 112ZM60 112Q86 112 98 94Q76 92 60 112Z' fill='#6fa36b' stroke='#3f6e48' stroke-width='1'/>" + lili(60, 48, 0, 1.15) + lili(30, 66, -28, .95) + lili(90, 66, 28, .95);
  };
  ADEGAN.paskah = function () {
    function l(x, h, r) { return "<path d='M" + x + " 160V" + (160 - h) + "M" + x + " 156Q" + (x - 18) + " 150 " + (x - 20) + " 134M" + x + " 150Q" + (x + 18) + " 144 " + (x + 20) + " 128'/><g transform='translate(" + x + " " + (150 - h) + ") rotate(" + (r || 0) + ")'><path d='M0 14C-3 6-8 0-16-6C-9-8-6-6-4-2C-5-10-3-16 0-20C3-16 5-10 4-2C6-6 9-8 16-6C8 0 3 6 0 14Z'/></g>"; }
    var s = ""; [[60, 60], [110, 82, -6], [160, 56, 6], [230, 70], [970, 70], [1040, 56, -6], [1090, 82, 6], [1140, 60]].forEach(function (b) { s += l(b[0], b[1], b[2]); });
    return s + "<path d='M270 160Q430 92 600 96T930 160'/><g transform='translate(600 96)'><path d='M-46 0A46 46 0 0 1 46 0'/><path d='" + sinarGaris(56, 92, 17, -Math.PI + .08, -.08) + "'/></g>" + burung(400, 48) + burung(440, 66) + burung(780, 44) + burung(740, 64);
  };
  // Kenaikan Yesus Kristus: merpati naik menembus awan bercahaya
  LAMBANG.kenaikan = function () {
    var g = grad(["#ffffff", "#d3e2ee"]), c = grad(["rgba(255,240,196,.75)", "rgba(255,210,122,0)"]);
    return g.def + c.def + "<path d='M60 0L20 96H44L58 0ZM60 0L52 96H70L62 0ZM62 0L78 96H102Z' fill='" + c.url + "'/><g transform='translate(21 12) scale(.86)'>" + ORNAMEN.merpati().replace(/<svg[^>]*>|<\/svg>/g, "") + "</g>" +
      "<path d='M16 112C2 112 2 92 18 92C20 78 42 76 48 88C58 78 76 82 76 92C84 84 102 88 100 98C116 98 114 112 102 112Z' fill='" + g.url + "' stroke='#a9c0d2' stroke-width='1.4'/>";
  };
  ADEGAN.kenaikan = function () { return "<path d='M600 4L420 118M600 4L510 112M600 4V100M600 4L690 112M600 4L780 118' stroke-dasharray='10 7'/>" + awan(600, 106, 1.8) + awan(400, 110, 1.3) + awan(800, 110, 1.3) + awan(210, 70, 1.1) + awan(990, 66, 1.1) + awan(80, 112, .9) + awan(1120, 112, .9) + burung(300, 34) + burung(345, 50) + burung(860, 32) + burung(905, 50) + "<path d='M0 160Q200 134 400 150T800 150T1200 156'/>"; };
  // Iduladha: Ka'bah di bawah bulan sabit
  LAMBANG.iduladha = function () {
    var k = grad(["#2b2f36", "#0c0f14"]), g = grad(["#ffe9b0", EMAS, "#c98a2e"]);
    return k.def + g.def + "<g transform='translate(88 24) rotate(-14) scale(.52)'><path d='M30.5 15A34 34 0 1 1 6.3-33.4A28 28 0 1 0 30.5 15Z' fill='" + g.url + "'/></g><path d='M22 44L64 54V108L22 96Z' fill='" + k.url + "' stroke='" + EMAS + "' stroke-width='1.2' stroke-linejoin='round'/><path d='M64 54L100 44V96L64 108Z' fill='#15181e' stroke='" + EMAS + "' stroke-width='1.2' stroke-linejoin='round'/><path d='M22 44L58 36L100 44L64 54Z' fill='#3a3f48' stroke='" + EMAS + "' stroke-width='1.2' stroke-linejoin='round'/>" +
      "<path d='M22 56L64 66V74L22 64ZM64 66L100 56V64L64 74Z' fill='" + g.url + "'/><path d='M76 78L88 75V101L76 104.4Z' fill='" + g.url + "' stroke='#8a5208' stroke-width='.8'/><path d='M8 104L64 116L114 102' fill='none' stroke='" + EMAS + "' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/>";
  };
  ADEGAN.iduladha = function () {
    var s = "<path d='M540 74L604 82V160M540 74V160M604 82L660 74V160M540 74L596 67L660 74M540 90L604 98L660 90M540 100L604 108L660 100M624 160V118L642 115V160'/>", i;
    for (i = 0; i < 5; i++) s += "<path d='M" + (60 + i * 58) + " 160L" + (86 + i * 58) + " 122L" + (112 + i * 58) + " 160M" + (86 + i * 58) + " 122V116M" + (80 + i * 58) + " 160L" + (86 + i * 58) + " 144L" + (92 + i * 58) + " 160'/>";
    return s + menara(450, 130) + menara(750, 130) + "<path d='M462 160V124Q475 108 488 124V160M496 160V124Q509 108 522 124V160M678 160V124Q691 108 704 124V160M712 160V124Q725 108 738 124V160'/>" + nyiur(830, 84) + nyiur(880, 64, -1) + domba(940) + domba(1000) + domba(1058) + nyiur(1130, 78) + sabit(1010, 48, .6, -14) + titikBintang([[940, 40], [1070, 30, 5], [180, 50], [300, 34, 5], [390, 66, 5]]);
  };
  // Maulid Nabi: kubah hijau dan menara, diapit lentera
  LAMBANG.maulid = function () {
    var h = grad(["#8fc79a", "#3f8a5c", "#235c3f"]), g = grad(["#fffdf6", "#e6d3a4"]);
    return h.def + g.def + "<path d='M88 110V44H102V110ZM85 44H105V38H85ZM90 38V22H100V38ZM88 22Q95 4 102 22Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.2' stroke-linejoin='round'/><path d='M95 11V3' stroke='" + EMAS + "' stroke-width='1.6'/>" +
      "<path d='M18 66C10 44 34 38 46 18C58 38 82 44 74 66Z' fill='" + h.url + "' stroke='#1d4a33' stroke-width='1.2'/><path d='M46 18V10' stroke='" + EMAS + "' stroke-width='1.8'/><path d='M50 7A5 5 0 1 1 46.6 0A4 4 0 1 0 50 7Z' fill='" + EMAS + "'/><path d='M16 66H76V74H16ZM12 74H80V110H12Z' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.2'/>" +
      "<path d='M38 110V92Q38 82 46 78Q54 82 54 92V110ZM18 106V92Q18 86 24 83Q30 86 30 92V106ZM62 106V92Q62 86 68 83Q74 86 74 92V106Z' fill='#1b4d75' stroke='#c98a2e' stroke-width='1'/><path d='M6 113H112' stroke='" + EMAS + "' stroke-width='2.4' stroke-linecap='round'/>";
  };
  ADEGAN.maulid = function () {
    var s = "<path d='M548 92C536 62 582 52 600 26C618 52 664 62 652 92ZM600 26V14M544 92H656V102H544ZM420 102H780V110H420ZM430 110V160M770 110V160'/>", i;
    for (i = 0; i < 9; i++) s += "<path d='M" + (442 + i * 36) + " 160V136Q" + (456 + i * 36) + " 116 " + (470 + i * 36) + " 136V160'/>";
    function l(x, y) { return "<path d='M" + x + " 0V" + y + "M" + (x - 7) + " " + (y + 8) + "Q" + x + " " + (y - 6) + " " + (x + 7) + " " + (y + 8) + "L" + (x + 10) + " " + (y + 18) + "L" + (x + 6) + " " + (y + 30) + "H" + (x - 6) + "L" + (x - 10) + " " + (y + 18) + "ZM" + x + " " + (y + 30) + "V" + (y + 37) + "'/>"; }
    return s + menara(396, 146) + menara(804, 146) + nyiur(320, 86) + nyiur(268, 64, -1) + nyiur(880, 86, -1) + nyiur(932, 64) + "<path d='M480 102C474 90 492 84 498 74C504 84 522 90 516 102M684 102C678 90 696 84 702 74C708 84 726 90 720 102'/>" + l(80, 40) + l(140, 74) + l(200, 34) + l(1000, 34) + l(1060, 74) + l(1120, 40);
  };
  // Isra Mikraj: Kubah Sakhrah dengan jejak bintang yang naik ke bulan
  LAMBANG.isra = function () {
    var g = grad(["#fff0c4", EMAS, "#d18a30"]), b = grad(["#3f86b8", "#1b4d75"]);
    return g.def + b.def + "<g transform='translate(94 22) rotate(-12) scale(.5)'><path d='M30.5 15A34 34 0 1 1 6.3-33.4A28 28 0 1 0 30.5 15Z' fill='" + g.url + "'/></g>" + bintangKecil(24, 36, 5, "#fff0c4") + bintangKecil(38, 20, 6.5, "#fff0c4") + bintangKecil(58, 10, 8, "#fff0c4") +
      "<path d='M34 70C32 44 48 38 58 34C68 38 84 44 82 70Z' fill='" + g.url + "' stroke='#a86a1c' stroke-width='1.2'/><path d='M58 34V25' stroke='" + EMAS + "' stroke-width='2'/><path d='M34 70H82V80H34ZM14 84L34 80H82L102 84V110H14Z' fill='" + b.url + "' stroke='" + EMAS + "' stroke-width='1.4' stroke-linejoin='round'/><path d='M34 80V110M82 80V110' stroke='" + EMAS + "' stroke-width='1.2'/>" +
      "<path d='M50 110V98Q50 90 58 88Q66 90 66 98V110ZM20 106V97Q20 92 25 91Q30 93 30 97V106ZM86 106V97Q86 93 91 91Q96 92 96 97V106ZM38 104V97Q41 91 44 97V104ZM72 104V97Q75 91 78 97V104Z' fill='#ffe3a3' stroke='#a86a1c' stroke-width='.9'/><path d='M6 113H110' stroke='" + EMAS + "' stroke-width='2.4' stroke-linecap='round'/>";
  };
  ADEGAN.isra = function () {
    var s = "", i, t; for (i = 2; i <= 12; i++) { t = i / 14; s += titikBintang([[262 + 676 * t, 92 - Math.sin(t * Math.PI) * 74, i % 2 ? 4 : 7]]); }
    return s + "<path d='M170 98L214 104V160M170 98V160M214 104L252 98V160M170 98L208 93L252 98M170 108L214 114L252 108'/>" + menara(120, 104) + menara(302, 104) + "<path d='M132 160V136Q143 122 154 136V160M268 160V136Q279 122 290 136V160'/>" +
      "<path d='M940 104C936 70 966 62 984 54C1002 62 1032 70 1028 104ZM984 54V42M940 104H1028V114H940ZM906 120L940 114H1028L1062 120V160H906ZM940 114V160M1028 114V160M970 160V140Q984 124 998 140V160M916 154V138Q923 130 930 138V154M1038 154V138Q1045 130 1052 138V154'/>" + nyiur(50, 74) + nyiur(1112, 66) + nyiur(1156, 84, -1) +
      sabit(600, 84, .8, -14) + "<path d='M360 160Q480 134 600 142T850 160'/>";
  };
  // Tahun Baru Islam: hijrah, bulan sabit di atas gurun dan jejak langkah
  LAMBANG.muharam = function () {
    var g = grad(["#fff0c4", EMAS, "#e0a040"]), p = grad(["#e9b764", "#a8692a"]), q = grad(["#ffd98f", "#c98a3e"]);
    return g.def + p.def + q.def + "<g transform='translate(66 38) rotate(-16) scale(1.02)'><path d='M30.5 15A34 34 0 1 1 6.3-33.4A28 28 0 1 0 30.5 15Z' fill='" + g.url + "'/></g>" + bintangKecil(80, 28, 9, "#fff0c4") + bintangKecil(18, 22, 5, "#fff0c4") + bintangKecil(108, 56, 5, "#fff0c4") +
      "<path d='M2 100Q28 70 60 82T118 84V112H2Z' fill='" + p.url + "'/><path d='M2 112Q40 86 78 98T118 100V114H2Z' fill='" + q.url + "'/><path d='M20 107h5M31 102.6h5M43 100h5M55 99h5M67 98.4h5' stroke='#8a5208' stroke-width='2.6' stroke-linecap='round'/>" +
      "<g transform='translate(96 84)' stroke='#4f8a58' stroke-width='2.6' fill='none' stroke-linecap='round'><path d='M0 0Q3-12 0-24' stroke='#7c4a16'/><path d='M0-24Q-8-32-16-25M0-24Q-9-26-14-16M0-24Q8-32 16-25M0-24Q9-26 14-16'/></g>";
  };
  ADEGAN.muharam = function () { return "<path d='M0 150Q140 96 300 132T410 134M790 138Q880 100 980 122T1200 108M0 160Q150 134 330 156M860 158Q1020 132 1200 150'/>" + unta(430, 1.15) + unta(520, 1.15) + unta(610, 1.15) + unta(700, 1.15) + "<path d='M466 122Q474 134 486 128M556 122Q564 134 576 128M646 122Q654 134 666 128'/>" + figur(775, 56, 1).replace("160)", "158)") + sabit(960, 52, 1, -16) + titikBintang([[1000, 42, 8], [860, 34, 5], [740, 50, 6], [620, 28, 7], [480, 46, 5], [340, 30, 7], [200, 52, 5], [90, 34, 6], [1110, 60, 6]]) + nyiur(140, 74) + nyiur(186, 54, -1) + nyiur(1090, 70); };
  // Hari Jadi Kaltim: pesut Mahakam melompat di atas riak sungai
  LAMBANG.kaltim = function () {
    var g = grad(["#b9d3e4", "#5f8dab"]), a = grad(["#3f86b8", "#1b4d75"]);
    return g.def + a.def + "<circle cx='62' cy='54' r='46' fill='rgba(255,210,122,.16)' stroke='" + EMAS + "' stroke-width='2'/><path d='M22 84C20 56 40 28 72 28C92 28 104 40 103 52C102 60 95 63 88 61C70 56 52 62 42 86C48 92 48 100 44 106C36 104 32 98 30 94C24 98 16 98 10 94C12 88 16 85 22 84Z' fill='" + g.url + "' stroke='#33607d' stroke-width='1.6' stroke-linejoin='round'/>" +
      "<path d='M54 32Q58 20 68 21Q66 27 68 29Z' fill='#5f8dab' stroke='#33607d' stroke-width='1.2'/><path d='M66 58Q62 74 72 80Q80 72 78 59Z' fill='#7fa8c2' stroke='#33607d' stroke-width='1.2'/><circle cx='88' cy='44' r='2.8' fill='#0f3554'/><path d='M102 54Q95 58 88 54' fill='none' stroke='#33607d' stroke-width='1.6' stroke-linecap='round'/>" +
      "<path d='M4 100Q14 90 24 100T44 100T64 100T84 100T104 100T118 98V114H4Z' fill='" + a.url + "' stroke='" + EMAS + "' stroke-width='1.4'/><path d='M14 108q6-4 12 0t12 0M66 108q6-4 12 0t12 0' fill='none' stroke='#b9d3e4' stroke-width='1.6' stroke-linecap='round'/>";
  };
  ADEGAN.kaltim = function () {
    var s = "<path d='M360 116H840M360 122H840M440 116Q600 -10 760 116M450 122V160M750 122V160M380 122V160M820 122V160'/>", i, x;
    for (i = 1; i < 12; i++) { x = 440 + i * 320 / 12; var t = i / 12; s += "<path d='M" + x.toFixed(0) + " 116V" + (116 - 252 * t * (1 - t)).toFixed(0) + "'/>"; }
    function lamin(x) { return "<path d='M" + (x - 96) + " 108L" + (x - 78) + " 70H" + (x + 78) + "L" + (x + 96) + " 108ZM" + (x - 84) + " 108V138H" + (x + 84) + "V108M" + (x - 78) + " 70Q" + (x - 92) + " 62 " + (x - 90) + " 50Q" + (x - 76) + " 52 " + (x - 70) + " 70M" + (x + 78) + " 70Q" + (x + 92) + " 62 " + (x + 90) + " 50Q" + (x + 76) + " 52 " + (x + 70) + " 70M" + [-72, -40, -8, 24, 56].map(function (d) { return (x + d) + " 138V160M" + (x + d) + " 114h16v14h-16Z"; }).join("M") + "M" + (x + 78) + " 138V160'/>"; }
    function pesut(x, y, k) { return "<g transform='translate(" + x + " " + y + ") scale(" + k + " 1)'><path d='M-34 14C-30-10-8-20 14-14C26-11 30-2 24 3C6-4-14 0-22 18L-16 28L-28 23L-40 28ZM-4-17Q0-26 6-24L6-16'/></g>"; }
    return s + lamin(180) + lamin(1020) + pesut(560, 146, .8) + pesut(660, 148, .8);
  };
  // Hari Jadi Balikpapan: menara bor Sumur Mathilda (1897) di tepi laut dengan kembang api
  LAMBANG.balikpapan = function () {
    var g = grad(["#ffe9b0", EMAS, "#c98a2e"]), a = grad(["#3f86b8", "#1b4d75"]);
    return g.def + a.def + "<g stroke-linecap='round' stroke-width='2.2'><g transform='translate(24 30)'><path d='" + sinarGaris(6, 18, 12, 0, Math.PI * 11 / 6) + "' stroke='#8cc3f0'/></g><g transform='translate(98 24)'><path d='" + sinarGaris(6, 18, 12, 0, Math.PI * 11 / 6) + "' stroke='#ff8a6a'/></g></g>" +
      "<path d='M54 18L34 94M66 18L86 94M54 18H66M51 32H69M47 46H73M43.6 60H76.4M40 74H80M36.6 88H83.4M54 18L69 32M66 18L51 32M51 32L73 46M69 32L47 46M47 46L76.4 60M73 46L43.6 60M43.6 60L80 74M76.4 60L40 74M40 74L83.4 88M80 74L36.6 88' stroke='" + g.url + "' stroke-width='2.4' stroke-linecap='round'/><path d='M52 18V10H68V18Z' fill='" + g.url + "'/><path d='M60 4V10' stroke='" + EMAS + "' stroke-width='2.4'/>" +
      "<path d='M22 92H98V98H22Z' fill='" + g.url + "' stroke='#8a5208' stroke-width='1'/><path d='M2 102Q12 94 22 102T42 102T62 102T82 102T102 102T118 100V115H2Z' fill='" + a.url + "' stroke='" + EMAS + "' stroke-width='1.4'/>";
  };
  ADEGAN.balikpapan = function () {
    var s = "<path d='M584 24L548 160M616 24L652 160M584 24H616M577 50H623M570 76H630M563 102H637M556 128H644M584 24L623 50M616 24L577 50M577 50L630 76M623 50L570 76M570 76L637 102M630 76L563 102M563 102L644 128M637 102L556 128M580 24V14H620V24M600 6V14'/>", i;
    [40, 104, 168].forEach(function (x, j) { var t = 120 - j % 2 * 6; s += "<path d='M" + x + " " + t + "h46v20h-46ZM" + (x - 5) + " " + t + "L" + (x + 23) + " " + (t - 20) + "L" + (x + 51) + " " + t + "M" + (x + 5) + " " + (t + 20) + "V160M" + (x + 41) + " " + (t + 20) + "V160M" + (x + 17) + " " + (t + 20) + "v-10h12v10'/>"; });
    return s + "<path d='M280 156L288 138H470L464 156ZM420 138V114H456V138M430 114V104H446V114M300 138V130H320V138M330 138V130H350V138M360 138V130H380V138'/>" + "<path d='M720 160V128Q746 116 772 128V160M784 160V134Q806 124 828 134V160M852 160V70H862V160M852 96H862M852 122H862M880 160V84H888V160M884 84q-5-8 1-16M906 160V104H920V160'/>" + gedung([[960, 34, 66], [1000, 28, 92], [1034, 40, 56], [1080, 30, 80], [1116, 44, 48]]) + letup(250, 48, 34) + letup(380, 40, 26) + letup(480, 70, 20) + letup(724, 46, 32) + letup(810, 60, 20) + letup(964, 40, 28);
  };
  BUTIR.kaltim = BUTIR.balikpapan = function () { return butiran({ jenis: "kembang", warna: [EMAS, "#8cc3f0", "#ffe3a3"] }); };
  BUTIR.kartini = function () { return butiran({ jenis: "gugur", bentuk: "kelopak", luas: 15000, batas: 26, ukuran: [3, 5], warna: [PUTIH, "#f4ecd2"] }); };
  BUTIR.wafat = function () { return function () { return function () {}; }; };

  // Tahun Baru: jam menunjuk tengah malam di antara kembang api
  LAMBANG["kembang-api"] = function () {
    var g = grad(["#fffdf6", "#ecd9ab"]), t = "";
    for (var i = 0; i < 12; i++) t += "M" + kutub(27, i * Math.PI / 6) + "L" + kutub(i % 3 ? 30 : 24, i * Math.PI / 6);
    function l(x, y, r, w) { return "<path transform='translate(" + x + " " + y + ")' d='" + sinarGaris(r * .35, r, 12, 0, Math.PI * 11 / 6) + "' stroke='" + w + "' stroke-width='2.4' stroke-linecap='round'/>"; }
    return g.def + l(20, 24, 18, "#8cc3f0") + l(100, 20, 17, "#ff8a6a") + l(104, 94, 14, EMAS) + l(17, 92, 14, "#ff8a6a") + "<g transform='translate(60 62)'><circle r='38' fill='" + EMAS + "' stroke='#a86a1c' stroke-width='1.4'/><circle r='32' fill='" + g.url + "' stroke='#c98a2e' stroke-width='1.2'/><path d='" + t + "' stroke='#0f3554' stroke-width='2.4' stroke-linecap='round'/><path d='M0 0L-7-15M0 0V-23' stroke='#0f3554' stroke-width='4' stroke-linecap='round'/><circle r='3.6' fill='" + MERAH + "'/></g>";
  };
  ADEGAN["kembang-api"] = function () { return gedung([[30, 40, 60], [78, 30, 92], [114, 44, 54], [166, 32, 78], [204, 40, 46], [250, 34, 70], [290, 46, 40], [866, 46, 40], [918, 34, 70], [958, 40, 46], [1004, 32, 78], [1042, 44, 54], [1092, 30, 92], [1128, 40, 60]]) + "<path d='M560 160V62H640V160M550 62H650M556 62L600 34L644 62M572 160V134Q600 110 628 134V160M600 34V20'/><circle cx='600' cy='88' r='19'/><path d='M600 88V74M600 88L592 80M600 70V72M600 104V106M582 88H584M616 88H618'/>" + letup(430, 50, 42) + letup(500, 100, 20) + letup(770, 50, 42) + letup(700, 100, 20) + letup(340, 38, 24) + letup(860, 38, 24) + letup(210, 40, 30) + letup(990, 40, 30) + letup(60, 34, 22) + letup(1140, 34, 22); };
  // Nyepi: candi bentar di bawah langit berbintang yang hening
  LAMBANG.hening = function () {
    var g = grad(["#ffe9b0", "#c98a3e"]), k = grad(["#1b4d75", "#0a2338"]);
    function s(c) { return "<path transform='" + c + "' d='M52 108V34L46 30V24L40 28V38L34 40V52L27 54V68L20 70V88L12 90V108Z' fill='" + g.url + "' stroke='#8a5208' stroke-width='1.4' stroke-linejoin='round'/><path transform='" + c + "' d='M52 46H42M52 60H34M52 76H27M52 92H18' stroke='#8a5208' stroke-width='1.6'/>"; }
    return g.def + k.def + "<circle cx='60' cy='58' r='52' fill='" + k.url + "' stroke='" + EMAS + "' stroke-width='2'/>" + bintangKecil(60, 24, 9, "#fff0c4") + bintangKecil(30, 28, 4.5, "#fff0c4") + bintangKecil(90, 28, 4.5, "#fff0c4") + bintangKecil(24, 48, 3.5, "#fff0c4") + bintangKecil(97, 48, 3.5, "#fff0c4") + s("") + s("matrix(-1 0 0 1 120 0)") + "<path d='M4 111H116' stroke='" + EMAS + "' stroke-width='2.6' stroke-linecap='round'/>";
  };
  ADEGAN.hening = function () {
    function belah(k) { return "<path transform='translate(600 0) scale(" + k + " 1)' d='M14 160V26L24 20V34L34 38V54L46 58V78L60 82V106L76 110V134L92 138V160M14 50H34M14 74H46M14 100H60M14 128H76'/>"; }
    function meru(x, n) { var s = "", i; for (i = 0; i < n; i++) { var w = 46 - i * 6, y = 128 - i * 18; s += "M" + (x - w) + " " + y + "L" + (x - w * .5) + " " + (y - 11) + "H" + (x + w * .5) + "L" + (x + w) + " " + y + "ZM" + (x - w * .4) + " " + (y - 11) + "V" + (y - 18) + "M" + (x + w * .4) + " " + (y - 11) + "V" + (y - 18); } return "<path d='" + s + "M" + (x - 30) + " 128V160M" + (x + 30) + " 128V160M" + (x - 42) + " 160V150H" + (x + 42) + "V160M" + x + " " + (110 - (n - 1) * 18) + "v-12'/>"; }
    return belah(1) + belah(-1) + meru(330, 5) + meru(870, 5) + meru(210, 3) + meru(990, 3) + nyiur(100, 82) + nyiur(1100, 82, -1) + "<path d='M420 160V134H480V160M720 160V134H780V160'/>" + titikBintang([[80, 34, 6], [160, 50, 4], [260, 24, 6], [430, 44, 5], [500, 22, 7], [700, 22, 7], [770, 44, 5], [940, 24, 6], [1040, 50, 4], [1130, 34, 6]]);
  };
  // Hari Batik: canting di atas kain kawung
  LAMBANG.batik = function () {
    var g = grad(["#ffe9b0", EMAS, "#b87a24"]), s = "", x, y;
    for (x = 0; x < 3; x++) for (y = 0; y < 3; y++) s += "<g transform='translate(" + (32 + x * 28) + " " + (32 + y * 28) + ")'>" + [45, 135, 225, 315].map(function (a) { return "<ellipse transform='rotate(" + a + ")' cx='10' rx='8.4' ry='4.4' fill='#ffe3a3'/><ellipse transform='rotate(" + a + ")' cx='10' rx='3.6' ry='1.2' fill='#7c4a16'/>"; }).join("") + "<circle r='1.8' fill='#ffe3a3'/></g>";
    return g.def + "<g transform='rotate(-8 60 60)'><rect x='14' y='14' width='92' height='92' rx='7' fill='#7c3f16' stroke='" + EMAS + "' stroke-width='2.6'/>" + s + "</g>" +
      "<path d='M112 6L74 58' stroke='#5a2f10' stroke-width='9' stroke-linecap='round'/><path d='M112 6L74 58' stroke='#c98a3e' stroke-width='5' stroke-linecap='round'/><path d='M78 48Q88 56 80 68Q68 78 58 70Q52 62 60 54Q68 46 78 48Z' fill='" + g.url + "' stroke='#5a2f10' stroke-width='1.8'/><path d='M58 68Q48 72 48 84' fill='none' stroke='#5a2f10' stroke-width='5' stroke-linecap='round'/><path d='M58 68Q48 72 48 84' fill='none' stroke='" + EMAS + "' stroke-width='2.6' stroke-linecap='round'/><circle cx='48' cy='91' r='2.8' fill='#5a2f10'/>";
  };
  ADEGAN.batik = function () {
    function kain(x, l, m) { var s = "<path d='M" + (x - 14) + " 160V34M" + (x + l + 14) + " 160V34M" + (x - 22) + " 40H" + (x + l + 22) + "M" + x + " 40V138H" + (x + l) + "V40M" + x + " 132H" + (x + l) + "'/>", i, j;
      for (i = 0; i < l / 30; i++) for (j = 0; j < 3; j++) { var a = x + 15 + i * 30, b = 55 + j * 30;
        s += m === 0 ? [45, 135, 225, 315].map(function (r) { return "<ellipse transform='translate(" + a + " " + b + ") rotate(" + r + ")' cx='10.6' rx='9' ry='4.4'/>"; }).join("") : m === 1 ? "<path d='M" + (a - 13) + " " + (b + 11) + "C" + (a - 2) + " " + (b + 11) + " " + (a - 6) + " " + (b - 11) + " " + (a + 12) + " " + (b - 11) + "'/><circle cx='" + (a + 7) + "' cy='" + (b + 5) + "' r='2'/>" : "<path d='M" + a + " " + (b - 13) + "L" + (a + 13) + " " + b + "L" + a + " " + (b + 13) + "L" + (a - 13) + " " + b + "Z'/><circle cx='" + a + "' cy='" + b + "' r='4'/>"; }
      return s; }
    return kain(60, 180, 1) + kain(330, 180, 2) + kain(690, 180, 0) + kain(960, 180, 1) + "<path d='M560 160V142H640V160M572 142Q574 122 600 122T628 142M584 122q-4-8 2-14t0-14M600 118q-4-8 2-14t0-14M616 122q-4-8 2-14t0-14'/>";
  };
  // Adegan untuk tema yang ornamen panelnya sudah khas
  ADEGAN.lampion = function () {
    function l(x, y, s) { return "<g transform='translate(" + x + " " + y + ") scale(" + s + ")' stroke-width='" + 1.6 / s + "'><path d='M0 " + -(y + 1) / s + "V-22M-9-22H9V-17H-9ZM-9 17H9V22H-9ZM-5 22V36M0 22V40M5 22V36'/><ellipse rx='24' ry='17'/><ellipse rx='11' ry='17'/></g>"; }
    function atap(x, y, w) { return "M" + (x - w) + " " + y + "Q" + (x - w * .8) + " " + (y - 4) + " " + (x - w * .62) + " " + (y - 20) + "H" + (x + w * .62) + "Q" + (x + w * .8) + " " + (y - 4) + " " + (x + w) + " " + y + "Q" + (x + w * .9) + " " + (y + 5) + " " + (x + w * .7) + " " + (y + 4) + "H" + (x - w * .7) + "Q" + (x - w * .9) + " " + (y + 5) + " " + (x - w) + " " + y + "Z"; }
    return "<path d='" + atap(600, 104, 150) + atap(600, 60, 92) + "M520 108V160M680 108V160M560 108V160M640 108V160M548 64V84M652 64V84M600 64V84M576 160V126H624V160M600 126V160M584 40Q600 26 616 40'/><path d='M430 160V112H512M770 160V112H688M430 112L416 104H512M770 112L784 104H688'/>" + l(70, 60, 1) + l(150, 92, .8) + l(230, 52, .9) + l(310, 84, .75) + l(890, 84, .75) + l(970, 52, .9) + l(1050, 92, .8) + l(1130, 60, 1);
  };
  ADEGAN.ramadan = function () {
    function bedug(x) { return "<path d='M" + (x - 44) + " 160L" + (x - 34) + " 118H" + (x + 34) + "L" + (x + 44) + " 160M" + (x - 40) + " 144H" + (x + 40) + "'/><ellipse cx='" + (x - 32) + "' cy='98' rx='12' ry='26'/><path d='M" + (x - 32) + " 72H" + (x + 32) + "Q" + (x + 44) + " 78 " + (x + 44) + " 98T" + (x + 32) + " 124H" + (x - 32) + "'/>"; }
    function lt(x, y) { return "<path d='M" + x + " 0V" + y + "M" + (x - 8) + " " + (y + 9) + "Q" + x + " " + (y - 6) + " " + (x + 8) + " " + (y + 9) + "L" + (x + 12) + " " + (y + 21) + "L" + (x + 7) + " " + (y + 35) + "H" + (x - 7) + "L" + (x - 12) + " " + (y + 21) + "ZM" + (x - 12) + " " + (y + 21) + "H" + (x + 12) + "M" + x + " " + (y + 35) + "V" + (y + 43) + "'/>"; }
    return "<path d='M540 100C528 66 580 56 600 26C620 56 672 66 660 100ZM534 100H666V112H534ZM470 112H730V160M470 112V160M484 112C478 96 500 90 506 78C512 90 534 96 528 112M672 112C666 96 688 90 694 78C700 90 722 96 716 112M576 160V140Q576 122 600 116Q624 122 624 140V160M496 160V142Q510 126 524 142V160M676 160V142Q690 126 704 142V160'/>" + menara(436, 136) + menara(764, 136) + bedug(330) + bedug(870) + lt(60, 40) + lt(130, 78) + lt(200, 34) + lt(1000, 34) + lt(1070, 78) + lt(1140, 40) + sabit(262, 44, .5, -14) + titikBintang([[330, 30, 6], [390, 56, 4], [820, 30, 6], [930, 44, 5]]);
  };
  ADEGAN.ketupat = function () {
    function kt(x, y, s) { return "<g transform='translate(" + x + " " + y + ") scale(" + s + ")' stroke-width='" + 1.6 / s + "'><path d='M0 " + -(y + 1) / s + "V-24M0-24L24 0L0 24L-24 0ZM-16-8L8 16M-8-16L16 8M16-8L-8 16M8-16L-16 8M-2 23Q-12 34-7 46M2 23Q12 34 7 46'/></g>"; }
    function rumah(x) { return "<path d='M" + (x - 74) + " 112L" + (x - 40) + " 70H" + (x + 40) + "L" + (x + 74) + " 112ZM" + (x - 60) + " 112V160M" + (x + 60) + " 112V160M" + (x - 12) + " 160V126H" + (x + 12) + "V160M" + (x - 46) + " 124h22v18h-22ZM" + (x + 24) + " 124h22v18h-22Z'/>"; }
    return kt(70, 62, 1) + kt(150, 92, .8) + kt(230, 54, .9) + kt(970, 54, .9) + kt(1050, 92, .8) + kt(1130, 62, 1) + rumah(400) + rumah(800) + figur(540, 88, 3) + figur(580, 82, 2) + figur(624, 60, 0) + figur(664, 84, 2) + "<path d='M549 104Q560 114 571 104M590 112Q604 126 615 122M633 122Q646 126 655 112'/>" + sabit(600, 38, .6, -14) + titikBintang([[540, 40, 5], [660, 34, 6]]);
  };
  ADEGAN.teratai = function () {
    function tr(x, y, s) { return "<g transform='translate(" + x + " " + y + ") scale(" + s + ")' stroke-width='" + 1.6 / s + "'><path d='M0 0C-12-12-10-28 0-38C10-28 12-12 0 0ZM0 0C-20-6-24-20-20-32C-10-28-7-22-6-14M0 0C20-6 24-20 20-32C10-28 7-22 6-14M0 0C-26 2-36-8-38-20C-28-20-22-16-18-11M0 0C26 2 36-8 38-20C28-20 22-16 18-11M-34 4Q0 12 34 4'/></g>"; }
    function st(x, k) { return "<path transform='translate(" + x + " 160) scale(" + k + ")' stroke-width='" + 1.6 / k + "' d='M-50 0V-12H50V0M-42-12V-22H42V-12M-34-22Q-36-62 0-66Q36-62 34-22M-10-66V-76H10V-66M-7-76L0-112L7-76M-4-90H4'/>"; }
    var i, s = ""; [240, 330, 870, 960].forEach(function (x) { s += st(x, .62); });
    for (i = 0; i < 2; i++) s += "<path d='M" + (430 + i * 340) + " 160V144M" + (418 + i * 340) + " 144H" + (442 + i * 340) + "'/>";
    return s + st(600, 1.3) + tr(90, 152, 1.1) + tr(168, 156, .7) + tr(1032, 156, .7) + tr(1110, 152, 1.1) + tr(430, 140, .8) + tr(770, 140, .8) + "<circle cx='600' cy='70' r='62' stroke-dasharray='2 8'/>" + pohon(30, .7) + pohon(1170, .7);
  };
  ADEGAN.buku = function () {
    function sk(x) { return "<path d='M" + (x - 90) + " 160V104H" + (x + 90) + "V160M" + (x - 100) + " 104L" + (x - 76) + " 78H" + (x + 76) + "L" + (x + 100) + " 104ZM" + (x - 14) + " 160V128H" + (x + 14) + "V160M" + [-74, -46, 26, 54].map(function (d) { return (x + d) + " 118h20v18h-20Z"; }).join("M") + "'/>"; }
    return sk(180) + sk(1020) + benderaGaris(300, 60, 160, 40) + benderaGaris(860, 60, 160, 40) + figur(390, 66, 0) + figur(440, 62, 2) + figur(490, 68, 3) + figur(710, 68, 2) + figur(760, 62, 0) + figur(810, 66, 3) +
      "<path d='M600 100C574 82 548 82 524 90V152C548 144 574 144 600 160C626 144 652 144 676 152V90C652 82 626 82 600 100ZM600 100V160M540 102Q564 98 586 110M540 116Q564 112 586 124M540 130Q564 126 586 138M660 102Q636 98 614 110M660 116Q636 112 614 124M660 130Q636 126 614 138'/><path d='M560 48L600 32L640 48L600 64ZM578 56V70Q600 82 622 70V56M640 48V68'/>" + titikBintang([[520, 50, 6], [680, 50, 6], [470, 28, 5], [730, 28, 5]]);
  };
  ADEGAN.lelang = function () {
    function kursi(x, t) { return figur(x, 74, t) + "<path d='M" + (x + 9) + " 120L" + (x + 20) + " 92V78'/><circle cx='" + (x + 20) + "' cy='69' r='9'/>"; }
    return "<path d='M544 160V104H656V160M532 104H668V94H532ZM560 118H640V146H560Z'/><g transform='translate(600 58) rotate(-24)'><path d='M-16-18H16V18H-16ZM-20-24H20V-18H-20ZM-20 18H20V24H-20ZM16-4H86V4H16'/></g><path d='M566 94V88H634V94'/>" + kursi(90, 0) + kursi(160, 2) + kursi(230, 3) + kursi(300, 1) +
      "<path d='M390 160V110H480V160M380 110L435 78L490 110M424 160V132H446V160M400 120h14v12h-14ZM456 120h14v12h-14Z'/><path d='M720 150H842V132L824 126L808 106H758L742 126L720 132ZM764 112H804L814 126H752ZM784 112V126'/><circle cx='748' cy='150' r='10'/><circle cx='816' cy='150' r='10'/><path d='M890 160V96H930V160M900 108H920M900 122H920M900 136H920M944 160V72H984V160M954 84H974M954 98H974M954 112H974M954 126H974M1020 86H1150V146H1020ZM1034 86V146M1136 86V146M1085 146V160M1060 160H1110M1050 104H1120M1050 118H1120M1050 132H1096'/>";
  };
  ADEGAN.oeang = function () {
    function tumpuk(x, n) { var s = "", i; for (i = 0; i < n; i++) s += "<path d='M" + (x - 26) + " " + (154 - i * 11) + "V" + (147 - i * 11) + "M" + (x + 26) + " " + (154 - i * 11) + "V" + (147 - i * 11) + "M" + (x - 26) + " " + (154 - i * 11) + "A26 6 0 0 0 " + (x + 26) + " " + (154 - i * 11) + "'/>"; return s + "<ellipse cx='" + x + "' cy='" + (147 - (n - 1) * 11) + "' rx='26' ry='6'/>"; }
    function lembar(x, y, r) { return "<g transform='translate(" + x + " " + y + ") rotate(" + r + ")'><path d='M-52-25H52V25H-52ZM-45-18H45V18H-45Z'/><circle r='13'/><path d='M-36-8H-22M-36 0H-22M22 0H36M22 8H36'/></g>"; }
    return "<path d='M470 82L600 34L730 82ZM476 82H724V92H476ZM462 152H738V160H462Z'/><circle cx='600' cy='64' r='10'/>" + [0, 1, 2, 3, 4, 5].map(function (i) { return "<path d='M" + (490 + i * 42) + " 92V152M" + (502 + i * 42) + " 92V152'/>"; }).join("") + tumpuk(70, 4) + tumpuk(134, 7) + tumpuk(198, 5) + tumpuk(1002, 5) + tumpuk(1066, 7) + tumpuk(1130, 4) + lembar(330, 66, -10) + lembar(350, 126, 6) + lembar(870, 66, 10) + lembar(850, 126, -6) + benderaGaris(434, 50, 160, 32) + benderaGaris(754, 50, 160, 32);
  };
  ADEGAN.natal = function () {
    function cemara(x, s) { return "<g transform='translate(" + x + " 160) scale(" + s + ")' stroke-width='" + 1.6 / s + "'><path d='M-5 0V-12H5V0M0-96L-16-68H-8L-24-42H-13L-32-12H32L13-42H24L8-68H16Z'/><path transform='translate(0 -102)' d='" + bintang5(7) + "'/><circle cx='-8' cy='-28' r='3'/><circle cx='9' cy='-22' r='3'/><circle cx='2' cy='-50' r='3'/></g>"; }
    function rumah(x) { return "<path d='M" + (x - 40) + " 160V118H" + (x + 40) + "V160M" + (x - 50) + " 120L" + x + " 84L" + (x + 50) + " 120M" + (x + 18) + " 97V80H" + (x + 30) + "V106M" + (x - 8) + " 160V138H" + (x + 8) + "V160M" + (x - 32) + " 126h16v14h-16ZM" + (x + 16) + " 126h16v14h-16Z'/>"; }
    function salju(x, y, r) { var s = "", i; for (i = 0; i < 6; i++) s += "M0 0L" + kutub(r, i * Math.PI / 3); return "<path transform='translate(" + x + " " + y + ")' d='" + s + "'/>"; }
    return "<path d='M556 160V96L600 62L644 96V160M582 76V44H618V76M578 46L600 14L622 46ZM600 14V2M595 6H605M586 160V134Q600 116 614 134V160M500 160V116H556M700 160V116H644M500 116L556 92M700 116L644 92M514 154V136Q524 126 534 136V154M666 154V136Q676 126 686 136V154'/><circle cx='600' cy='98' r='9'/>" + cemara(440, 1) + cemara(760, 1) + cemara(384, .7) + cemara(816, .7) + rumah(270) + rumah(930) + cemara(170, .85) + cemara(1030, .85) + rumah(80) + rumah(1120) + [[40, 40, 7], [130, 60, 5], [220, 34, 8], [330, 56, 5], [420, 28, 7], [520, 50, 5], [690, 46, 6], [780, 26, 7], [870, 56, 5], [980, 34, 8], [1070, 60, 5], [1160, 40, 7]].map(function (p) { return salju(p[0], p[1], p[2]); }).join("");
  };
  BUTIR["kembang-api"] = function () { return butiran({ jenis: "kembang", warna: [EMAS, "#ff9d6b", "#9fd2ff", "#ffe3a3"] }); };
  BUTIR.hening = BUTIR.wafat;

  // Susunan bersama: lambang bercahaya di panel dan adegan di kaki halaman.
  function khas(id) {
    var b = BUTIR[id] ? BUTIR[id]() : kunang;
    return [langit, b, lapisan("", function () { return "<div class='ta-pojok ta-pendar'>" + lambang(id, 80) + "</div>"; }), kaki(id)];
  }

  /* Tema: daftar lapisan. Semua tema memakai langit berkelip yang sama supaya terasa satu keluarga. */
  var TEMA = {
    ramadan: [langit, pojok("bulan", "ta-pendar"), gantung([["lentera", 98, 18, .74], ["lentera", 134, 4, .54]]), kunang, kaki("ramadan")],
    ketupat: [langit, gantung([["ketupat", 98, 6, .74], ["ketupat", 20, 34, 1]]), kunang, kaki("ketupat")],
    lampion: [langit, gantung([["lampion", 112, 4, .62], ["lampion", 22, 18, 1]]), kunang, kaki("lampion")],
    lelang: [langit, pojok("palu", "ta-pendar"), kunang, kaki("lelang")],
    oeang: [langit, pojok("koin", "ta-pendar"), butiran({ jenis: "naik", luas: 6000, batas: 70, warna: [EMAS, "#f3bb55", "#fff0c4"] }), kaki("oeang")],
    teratai: [langit, pojok("teratai", "ta-pendar"), kunang, kaki("teratai")],
    buku: [langit, pojok("buku", "ta-pendar"), kunang, kaki("buku")],
    natal: [kaki("natal")],
    dasar: [langit]
  };

  Object.keys(LAMBANG).forEach(function (id) { TEMA[id] = khas(id); });
  TEMA.batik.unshift(kain);

  /* ---------- Sapaan: satu baris di bawah judul panel ---------- */
  function sapaan(w, teks, halus) {
    if (!teks.length) return function () {};
    var p = document.createElement("div"); p.className = "ta-sapaan" + (halus ? " halus" : "");
    teks.forEach(function (t) { var s = document.createElement("p"); s.textContent = t; p.appendChild(s); });
    var j = w.querySelector(".panel-judul"); w.insertBefore(p, j ? j.nextSibling : null);
    return function () { p.remove(); };
  }

  function waktu() {
    var m = /[?&]tanggal=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  }
  function kini() {
    var K = window.KalenderAcara, m = /[?&]acara=([a-z0-9-]+)/.exec(location.search);
    if (!K || (m && m[1] === "0")) return null;
    if (m) {
      // Acara tertentu: pakai kejadian terdekatnya dari hari ini.
      var d = waktu(), y = d.getFullYear(), k = K.setahun(y).concat(K.setahun(y + 1)).filter(function (x) { return x.acara.id === m[1] && x.sampai >= d - 864e5; })[0];
      if (k) return { tema: k.acara.tema, utama: k.acara.id, sapaan: [k.acara.sapaan(k.tahun, k.puncak || k.dari, k.puncak || k.dari)].filter(Boolean) };
    }
    return K.kini(waktu());
  }
  function pasang() {
    while (lepas.length) lepas.pop()();
    var w = document.querySelector("aside.panel"), mati = /[?&]acara=0\b/.test(location.search);
    if (!w || mati) return;
    var a = kini();
    document.documentElement.setAttribute("data-acara", a ? a.utama || "" : "dasar");
    if (a) {
      (TEMA[a.tema] || []).forEach(function (f) { lepas.push(f(w)); });
      lepas.push(sapaan(w, a.sapaan));
    } else {
      // Sela antaracara: langit berkelip saja, dengan penanda acara berikutnya bila tinggal dua pekan.
      TEMA.dasar.forEach(function (f) { lepas.push(f(w)); });
      var b = window.KalenderAcara && KalenderAcara.berikut(waktu(), 14);
      if (b) lepas.push(sapaan(w, ["Menuju " + b.nama + ", " + b.saat.toLocaleDateString("id-ID", { day: "numeric", month: "long", timeZone: "UTC" })], true));
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pasang); else pasang();
  window.TemaAcara = { pasang: pasang, kini: kini, tema: Object.keys(TEMA) };
})();
