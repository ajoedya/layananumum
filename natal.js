/* Hiasan Natal untuk panel navy beranda (desain sekarang, aside.panel).
   Tiga varian, dipilih lewat Natal.pasang({ varian: "a" | "b" | "c" }):
   a  Untaian cemara: untaian daun cemara di tepi atas panel dengan lampu kecil berkedip, salju tipis.
   b  Bintang emas: bintang besar bergaris emas yang berpendar di pojok kanan atas, bintang kecil
      berkelip di langit navy, salju halus.
   c  Bola kaca gantung: bola hiasan bertali emas yang berayun di pojok kanan atas, salju, dan
      timbunan salju tipis di dasar foto.
   Tampil sendiri 1 Desember sampai 6 Januari menurut jam pengunjung. ?natal=a|b|c untuk mencoba
   varian, ?natal=0 untuk mematikan. Semua lapisan hanya hiasan (aria-hidden, tidak bisa diklik).
   Bila pengguna memilih kurangi gerakan, salju digambar diam dan tidak ada yang berkedip atau berayun.
   Kelas di <html> memakai awalan natal-varian-, jangan dipakai sebagai nama kelas elemen. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var diamDiminta = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lepas = [];

  function svg(tag, atr) { var n = document.createElementNS(NS, tag); for (var k in atr) n.setAttribute(k, atr[k]); return n; }
  function wadah() { return document.querySelector("aside.panel"); }
  function tabir(w) { return w.querySelector(".panel-tabir"); }
  function sisip(w, n) { var t = tabir(w); w.insertBefore(n, t ? t.nextSibling : w.firstChild); }

  /* ---------- Salju: kanvas seukuran isi panel, di atas foto dan di bawah teks ---------- */
  function salju(w, kerapatan) {
    var kanvas = document.createElement("canvas");
    kanvas.className = "natal-salju"; kanvas.setAttribute("aria-hidden", "true");
    sisip(w, kanvas);
    var ctx = kanvas.getContext("2d"), butir = [], L = 0, T = 0, jalan = true, rangka = 0, akhir = 0;
    function baru(acak) {
      var r = .7 + Math.pow(Math.random(), 2) * 2;
      return { x: Math.random() * L, y: acak ? Math.random() * T : -6, r: r, v: 12 + r * 10 + Math.random() * 8,
        fase: Math.random() * 6.28, ayun: 6 + Math.random() * 12, a: .4 + r / 6 };
    }
    function ukur() {
      var rasio = Math.min(2, window.devicePixelRatio || 1);
      L = w.clientWidth; T = Math.max(w.clientHeight, w.scrollHeight);
      kanvas.style.height = T + "px";
      kanvas.width = Math.round(L * rasio); kanvas.height = Math.round(T * rasio);
      ctx.setTransform(rasio, 0, 0, rasio, 0, 0);
      var n = Math.min(120, Math.round(L * T / kerapatan));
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

  /* ---------- Varian a: untaian cemara berlampu ---------- */
  function untaian(w) {
    var s = svg("svg", { "class": "natal-untaian", "aria-hidden": "true", focusable: "false" });
    w.appendChild(s);
    var LAMPU = ["#ffd27a", "#e5484d", "#fff3d6", "#ffd27a", "#5fe0a2"];
    function bangun() {
      var L = w.clientWidth, n = Math.max(2, Math.round(L / 130)), pjg = L / n, kendur = 12;
      while (s.firstChild) s.removeChild(s.firstChild);
      s.setAttribute("viewBox", "0 0 " + L + " 50");
      var titik = [];
      for (var i = 0; i < n; i++) for (var j = 0; j <= 24; j++) {
        var t = j / 24, x = i * pjg + pjg * t, y = 8 + 4 * kendur * t * (1 - t);
        titik.push([x, y]);
      }
      // Daun cemara: goresan pendek berlapis di sepanjang lengkungan.
      var g = svg("g", { "class": "daun" });
      titik.forEach(function (p, k) {
        for (var d = 0; d < 7; d++) {
          var sudut = (k * 47 + d * 52) % 360 * Math.PI / 180, pj = 9 + (d % 3) * 2.5;
          g.appendChild(svg("line", { x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: (p[0] + Math.cos(sudut) * pj).toFixed(1), y2: (p[1] + Math.sin(sudut) * pj * .8).toFixed(1),
            stroke: ["#3fa477", "#2f8a63", "#22704f"][d % 3], "stroke-width": 2.6, "stroke-linecap": "round" }));
        }
      });
      s.appendChild(g);
      titik.forEach(function (p, k) {
        if (k % 4 !== 2) return;
        var c = svg("circle", { "class": "lampu", cx: p[0].toFixed(1), cy: (p[1] + 6).toFixed(1), r: 3.6, fill: LAMPU[(k / 4 | 0) % LAMPU.length] });
        c.style.animationDelay = (-(k * .23) % 2.4).toFixed(2) + "s";
        s.appendChild(c);
      });
      // Pita merah kecil di setiap titik gantung.
      for (i = 0; i <= n; i++) {
        var x0 = Math.min(L - 8, Math.max(8, i * pjg));
        var pita = svg("g", { "class": "pita", transform: "translate(" + x0.toFixed(1) + " 9)" });
        pita.appendChild(svg("path", { d: "M0 0 L-7 -4 L-7 4 Z M0 0 L7 -4 L7 4 Z", fill: "#c8363c" }));
        pita.appendChild(svg("path", { d: "M0 0 L-3 9 M0 0 L3 9", stroke: "#c8363c", "stroke-width": 2, "stroke-linecap": "round" }));
        pita.appendChild(svg("circle", { r: 2.2, fill: "#e5484d" }));
        s.appendChild(pita);
      }
    }
    var ro = new ResizeObserver(bangun); ro.observe(w); bangun();
    var hapusSalju = salju(w, 9000);
    return function () { ro.disconnect(); s.remove(); hapusSalju(); };
  }

  /* ---------- Varian b: bintang emas ---------- */
  function bintang(w) {
    var d = document.createElement("div");
    d.className = "natal-bintang"; d.setAttribute("aria-hidden", "true");
    // Bintang besar delapan sudut bergaris emas.
    var s = svg("svg", { viewBox: "-50 -50 100 100", focusable: "false", "class": "besar" });
    var p = "";
    for (var i = 0; i < 16; i++) {
      var r = i % 2 ? 11 : (i % 4 === 0 ? 46 : 26), a = i * Math.PI / 8 - Math.PI / 2;
      p += (i ? "L" : "M") + (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r).toFixed(1);
    }
    s.appendChild(svg("path", { d: p + "Z", fill: "rgba(255,210,122,.12)", stroke: "#ffd27a", "stroke-width": 1.6, "stroke-linejoin": "round" }));
    s.appendChild(svg("circle", { r: 3.2, fill: "#fff3d6" }));
    d.appendChild(s);
    // Bintang kecil berkelip di langit navy.
    [[8, 30], [22, 12], [34, 46], [52, 22], [64, 58], [12, 64], [44, 8], [72, 36]].forEach(function (k, j) {
      var i2 = document.createElement("i");
      i2.style.left = k[0] + "%"; i2.style.top = k[1] + "%"; i2.style.animationDelay = (-j * .37).toFixed(2) + "s";
      d.appendChild(i2);
    });
    w.appendChild(d);
    var hapusSalju = salju(w, 14000);
    return function () { d.remove(); hapusSalju(); };
  }

  /* ---------- Varian c: bola kaca gantung ---------- */
  function bola(w) {
    var d = document.createElement("div");
    d.className = "natal-bola"; d.setAttribute("aria-hidden", "true");
    [[34, 11, ["#1b4d75", "#8cc8ff"]], [62, 13, ["#d9a63c", "#fff0c7"]], [22, 9, ["#f4f7fa", "#ffffff"]], [48, 10, ["#b8323a", "#ff9a8b"]]].forEach(function (h, i) {
      var tali = h[0], r = h[1], wr = h[2], id = "natal-kilau-" + i;
      var s = svg("svg", { width: r * 2 + 4, height: tali + r * 2 + 8, viewBox: (-r - 2) + " 0 " + (r * 2 + 4) + " " + (tali + r * 2 + 8), focusable: "false" });
      var grad = svg("radialGradient", { id: id, cx: "35%", cy: "30%", r: "75%" });
      grad.appendChild(svg("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": ".9" }));
      grad.appendChild(svg("stop", { offset: ".28", "stop-color": wr[1] }));
      grad.appendChild(svg("stop", { offset: "1", "stop-color": wr[0] }));
      var defs = svg("defs", {}); defs.appendChild(grad); s.appendChild(defs);
      s.appendChild(svg("line", { x1: 0, y1: 0, x2: 0, y2: tali, stroke: "rgba(255,210,122,.8)", "stroke-width": 1 }));
      s.appendChild(svg("rect", { x: -3.5, y: tali, width: 7, height: 5, rx: 1.2, fill: "#d9b25f" }));
      s.appendChild(svg("circle", { cx: 0, cy: tali + 4 + r, r: r, fill: "url(#" + id + ")", stroke: "rgba(255,255,255,.35)", "stroke-width": .6 }));
      var span = document.createElement("span"); span.appendChild(s); d.appendChild(span);
    });
    w.appendChild(d);
    var timbun = document.createElement("div");
    timbun.className = "natal-timbun"; timbun.setAttribute("aria-hidden", "true");
    timbun.innerHTML = '<svg viewBox="0 0 360 40" preserveAspectRatio="none" focusable="false"><path d="M0 40V22C30 12 52 24 80 17S130 6 160 15 214 26 246 15 300 8 330 16 352 20 360 18V40Z" fill="#f4f8fb"/><path d="M0 40V29C40 22 70 31 110 26S180 20 220 28 300 31 360 26V40Z" fill="#dce8f1"/></svg>';
    sisip(w, timbun);
    var hapusSalju = salju(w, 10000);
    return function () { d.remove(); timbun.remove(); hapusSalju(); };
  }

  var VARIAN = { a: untaian, b: bintang, c: bola };

  function pasang(pilihan) {
    while (lepas.length) lepas.pop()();
    Object.keys(VARIAN).forEach(function (k) { document.documentElement.classList.remove("natal-varian-" + k); });
    var v = pilihan && pilihan.varian, w = wadah();
    if (!w || !VARIAN[v]) return;
    document.documentElement.classList.add("natal-varian-" + v);
    lepas.push(VARIAN[v](w));
  }

  /* Musim Natal: 1 Desember sampai 6 Januari menurut jam perangkat pengunjung. */
  function musimNatal(d) { var b = d.getMonth(); return b === 11 || (b === 0 && d.getDate() <= 6); }
  var BAWAAN = "a";
  function mulaiOtomatis() {
    var paksa = /[?&]natal=([abc01])/.exec(location.search), v = null;
    if (paksa) v = paksa[1] === "0" ? null : (paksa[1] === "1" ? BAWAAN : paksa[1]);
    else if (musimNatal(new Date())) v = BAWAAN;
    if (v) pasang({ varian: v });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulaiOtomatis); else mulaiOtomatis();

  window.Natal = { pasang: pasang, musimNatal: musimNatal };
})();
