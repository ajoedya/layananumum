/* Kalender acara Umumin: menentukan acara apa yang sedang berlangsung pada suatu tanggal.
   Berlaku terus setiap tahun tanpa perlu disunting:
   - peringatan bertanggal tetap (17 Agustus, 30 Oktober, dan seterusnya) dihitung dari tahun berjalan;
   - hari besar Islam dari kalender Hijriah peramban, Imlek dari kalender Tionghoa peramban, Paskah dari rumus
     Gereja, Nyepi dan Waisak dari perhitungan bulan baru dan purnama. Hasil hitungan bisa meleset sehari.
   Tanggal resmi dari SKB 3 Menteri ditulis di RESMI dan selalu didahulukan. Setiap SKB baru terbit (biasanya
   menjelang akhir tahun), tambahkan satu baris di sana. */
(function () {
  "use strict";
  var HARI = 86400000;

  /* Tanggal resmi per tahun (bulan-tanggal), dari SKB 3 Menteri. Awal Ramadan menunggu sidang isbat. */
  var RESMI = {
    2027: { isra: ["01-05", "12-26"], imlek: "02-06", ramadan: "02-08", nyepi: "03-08", idulfitri: "03-10",
      iduladha: "05-17", waisak: "05-20", muharam: "06-06", maulid: "08-15" }
  };

  function tgl(y, b, h) { return Date.UTC(y, b - 1, h); }
  function dariTeks(y, t) { return tgl(y, +t.slice(0, 2), +t.slice(3)); }

  /* ---------- Hitungan tanggal bergerak ---------- */
  var BULAN = { isra: [7, 27], ramadan: [9, 1], idulfitri: [10, 1], iduladha: [12, 10], muharam: [1, 1], maulid: [3, 12] };
  function pembaca(kal) {
    try {
      var f = new Intl.DateTimeFormat("en-u-ca-" + kal + "-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
      return function (t) { var h = {}; f.formatToParts(new Date(t)).forEach(function (p) { h[p.type] = p.value; }); return h; };
    } catch (e) { return null; }
  }
  var hijriah = pembaca("islamic-umalqura"), tionghoa = pembaca("chinese");
  function paskah(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return tgl(y, Math.floor(n / 31), n % 31 + 1);
  }
  // Saat bulan baru (fs 0) atau purnama (fs .5) pertama sesudah t. Rumus Meeus, suku utama saja (teliti beberapa jam).
  function fase(t, fs) {
    for (var k = Math.floor((t - Date.UTC(2000, 0, 6, 18, 14)) / HARI / 29.530588861) + fs - 1; ; k++) {
      var r = Math.PI / 180;
      var M = (2.5534 + 29.1053567 * k) * r, Mb = (201.5643 + 385.81693528 * k) * r, F = (160.7108 + 390.67050284 * k) * r;
      var jd = 2451550.09766 + 29.530588861 * k + (fs ? -.40614 : -.4072) * Math.sin(Mb) + .1724 * Math.sin(M) +
        .0161 * Math.sin(2 * Mb) + .0104 * Math.sin(2 * F) + .0074 * Math.sin(Mb - M) - .0051 * Math.sin(Mb + M);
      var w = (jd - 2440587.5) * HARI;
      if (w >= t) return w;
    }
  }
  function wita(t) { return Math.floor((t + 8 * 3600000) / HARI) * HARI; }

  var simpan = {};
  function bergerak(y) {
    if (simpan[y]) return simpan[y];
    var h = {}, id, r = RESMI[y] || {};
    for (id in BULAN) h[id] = [];
    h.imlek = [];
    for (var t = tgl(y, 1, 1); t < tgl(y + 1, 1, 1); t += HARI) {
      if (hijriah) { var p = hijriah(t); for (id in BULAN) if (+p.month === BULAN[id][0] && +p.day === BULAN[id][1]) h[id].push(t); }
      if (tionghoa && t < tgl(y, 3, 1)) { var c = tionghoa(t); if (c.month === "1" && c.day === "1") h.imlek.push(t); }
    }
    h.nyepi = [wita(fase(tgl(y, 3, 3), 0))];
    h.waisak = [wita(fase(tgl(y, 5, 8), .5))];
    h.paskah = [paskah(y)];
    for (id in r) h[id] = [].concat(r[id]).map(function (x) { return dariTeks(y, x); });
    return (simpan[y] = h);
  }
  function thH(t) { return hijriah ? " " + hijriah(t + 2 * HARI).year + "\u00a0H" : ""; }

  /* ---------- Daftar acara ----------
     jenis: "agama" hari besar keagamaan dan tahun baru, "nasional" peringatan sehari, "musim" rentang panjang.
     Peringatan sehari menggantikan musim hanya pada hari puncaknya; sebelum dan sesudahnya musim tetap tampil.
     tumpang: hanya sapaannya yang tampil, hiasannya tetap hiasan musim yang sedang berjalan.
     sapaan(tahun, saat puncak, hari ini) menulis teks yang tampil di panel. */
  function ke(y, awal) { return "ke-" + (y - awal); }
  function tetap(b, h) { return function (y) { return [tgl(y, b, h)]; }; }
  function geser(id, n) { return function (y) { return bergerak(y)[id].map(function (t) { return t + (n || 0) * HARI; }); }; }

  var ACARA = [
    { id: "tahun-baru", nama: "Tahun Baru Masehi", jenis: "agama", puncak: tetap(1, 1), sebelum: 1, sesudah: 1, tema: "kembang-api",
      sapaan: function (y, t, kini) { return (kini < t ? "Menyambut" : "Selamat") + " Tahun Baru " + y; } },
    { id: "isra", nama: "Isra Mikraj", jenis: "agama", puncak: geser("isra"), tema: "isra",
      sapaan: function (y, t) { return "Memperingati Isra Mikraj Nabi Muhammad saw." + thH(t); } },
    { id: "kaltim", nama: "Hari Jadi Provinsi Kalimantan Timur", jenis: "nasional", puncak: tetap(1, 9), tema: "kaltim",
      sapaan: function (y) { return "Hari Jadi " + ke(y, 1957) + " Provinsi Kalimantan Timur"; } },
    { id: "imlek", nama: "Tahun Baru Imlek", jenis: "agama", puncak: geser("imlek"), sebelum: 2, sesudah: 1, tema: "lampion",
      sapaan: function (y) { return "Selamat Tahun Baru Imlek " + (y + 551) + " Kongzili"; } },
    { id: "ramadan", nama: "Bulan Ramadan", jenis: "musim", tema: "ramadan",
      rentang: function (y) {
        var h = bergerak(y);
        return h.ramadan.map(function (a) {
          var f = h.idulfitri.filter(function (x) { return x > a && x - a < 32 * HARI; })[0];
          return [a, f ? f - HARI : a + 29 * HARI];
        });
      },
      sapaan: function (y, t) { return "Selamat menunaikan ibadah puasa Ramadan" + thH(t); } },
    { id: "balikpapan", nama: "Hari Jadi Kota Balikpapan", jenis: "nasional", puncak: tetap(2, 10), sebelum: 1, sesudah: 1, tema: "balikpapan",
      sapaan: function (y) { return "Hari Jadi " + ke(y, 1897) + " Kota Balikpapan"; } },
    { id: "lelang", nama: "Hari Lelang Indonesia", jenis: "nasional", puncak: tetap(2, 28), sebelum: 1, tema: "lelang",
      sapaan: function (y) { return "Hari Lelang Indonesia " + ke(y, 1908); } },
    { id: "nyepi", nama: "Hari Suci Nyepi", jenis: "agama", puncak: geser("nyepi"), tema: "hening",
      sapaan: function (y) { return "Selamat Hari Suci Nyepi Tahun Baru Saka " + (y - 78); } },
    { id: "idulfitri", nama: "Idulfitri", jenis: "agama", puncak: geser("idulfitri"), sesudah: 7, tema: "ketupat",
      sapaan: function (y, t) { return "Selamat Hari Raya Idulfitri" + thH(t) + ", mohon maaf lahir dan batin"; } },
    { id: "wafat", nama: "Wafat Yesus Kristus", jenis: "agama", puncak: geser("paskah", -2), tema: "wafat",
      sapaan: function () { return "Memperingati Wafat Yesus Kristus"; } },
    { id: "paskah", nama: "Paskah", jenis: "agama", puncak: geser("paskah"), sesudah: 1, tema: "paskah",
      sapaan: function () { return "Selamat Hari Raya Paskah"; } },
    { id: "kartini", nama: "Hari Kartini", jenis: "nasional", puncak: tetap(4, 21), sebelum: 1, tema: "kartini",
      sapaan: function () { return "Selamat Hari Kartini"; } },
    { id: "buruh", nama: "Hari Buruh Internasional", jenis: "nasional", puncak: tetap(5, 1), tema: "buruh",
      sapaan: function () { return "Selamat Hari Buruh Internasional"; } },
    { id: "hardiknas", nama: "Hari Pendidikan Nasional", jenis: "nasional", puncak: tetap(5, 2), tema: "buku",
      sapaan: function () { return "Selamat Hari Pendidikan Nasional"; } },
    { id: "kenaikan", nama: "Kenaikan Yesus Kristus", jenis: "agama", puncak: geser("paskah", 39), tema: "kenaikan",
      sapaan: function () { return "Memperingati Kenaikan Yesus Kristus"; } },
    { id: "iduladha", nama: "Iduladha", jenis: "agama", puncak: geser("iduladha"), sebelum: 1, sesudah: 1, tema: "iduladha",
      sapaan: function (y, t) { return "Selamat Hari Raya Iduladha" + thH(t); } },
    { id: "harkitnas", nama: "Hari Kebangkitan Nasional", jenis: "nasional", puncak: tetap(5, 20), sebelum: 1, sesudah: 1, tema: "harkitnas",
      sapaan: function (y) { return "Hari Kebangkitan Nasional " + ke(y, 1908); } },
    { id: "waisak", nama: "Hari Raya Waisak", jenis: "agama", puncak: geser("waisak"), tema: "teratai",
      sapaan: function (y) { return "Selamat Hari Raya Waisak " + (y + 544) + " BE"; } },
    { id: "pancasila", nama: "Hari Lahir Pancasila", jenis: "nasional", puncak: tetap(6, 1), sebelum: 1, tema: "pancasila",
      sapaan: function () { return "Selamat Hari Lahir Pancasila"; } },
    { id: "muharam", nama: "Tahun Baru Islam", jenis: "agama", puncak: geser("muharam"), tema: "muharam",
      sapaan: function (y, t) { return "Selamat Tahun Baru Islam 1 Muharam" + thH(t); } },
    { id: "kemerdekaan", nama: "Bulan Kemerdekaan", jenis: "musim", puncak: tetap(8, 17), tema: "kemerdekaan",
      rentang: function (y) { return [[tgl(y, 8, 1), tgl(y, 8, 31)]]; },
      sapaan: function (y) { return "Dirgahayu Republik Indonesia, HUT " + ke(y, 1945); } },
    { id: "maulid", nama: "Maulid Nabi", jenis: "agama", puncak: geser("maulid"), tema: "maulid",
      sapaan: function (y, t) { return "Memperingati Maulid Nabi Muhammad saw." + thH(t); } },
    { id: "harpelnas", nama: "Hari Pelanggan Nasional", jenis: "nasional", puncak: tetap(9, 4), tema: "harpelnas",
      sapaan: function () { return "Selamat Hari Pelanggan Nasional"; } },
    { id: "kesaktian", nama: "Hari Kesaktian Pancasila", jenis: "nasional", puncak: tetap(10, 1), tema: "kesaktian",
      sapaan: function () { return "Memperingati Hari Kesaktian Pancasila"; } },
    { id: "batik", nama: "Hari Batik Nasional", jenis: "nasional", puncak: tetap(10, 2), sesudah: 1, tema: "batik",
      sapaan: function () { return "Selamat Hari Batik Nasional"; } },
    { id: "sumpah-pemuda", nama: "Hari Sumpah Pemuda", jenis: "nasional", puncak: tetap(10, 28), sebelum: 1, tema: "sumpah-pemuda",
      sapaan: function (y) { return "Hari Sumpah Pemuda " + ke(y, 1928); } },
    { id: "oeang", nama: "Hari Oeang Republik Indonesia", jenis: "nasional", puncak: tetap(10, 30), sebelum: 1, sesudah: 1, tema: "oeang",
      sapaan: function (y) { return "Hari Oeang Republik Indonesia " + ke(y, 1946); } },
    { id: "pahlawan", nama: "Hari Pahlawan", jenis: "nasional", puncak: tetap(11, 10), sebelum: 1, tema: "pahlawan",
      sapaan: function () { return "Selamat Hari Pahlawan"; } },
    { id: "korpri", nama: "Hari Ulang Tahun Korpri", jenis: "nasional", puncak: tetap(11, 29), sebelum: 1, tema: "korpri",
      sapaan: function (y) { return "Selamat HUT " + ke(y, 1971) + " Korpri"; } },
    { id: "natal", nama: "Natal", jenis: "musim", puncak: tetap(12, 25), tema: "natal",
      rentang: function (y) { return [[tgl(y, 12, 1), tgl(y + 1, 1, 6)]]; },
      sapaan: function (y, t, kini) { return kini >= tgl(y, 12, 24) && kini <= tgl(y, 12, 30) ? "Selamat Hari Raya Natal " + y : ""; } },
    { id: "hakordia", nama: "Hari Antikorupsi Sedunia", jenis: "nasional", puncak: tetap(12, 9), tumpang: true, tema: "",
      sapaan: function () { return "Hari Antikorupsi Sedunia, jaga integritas dan tolak gratifikasi"; } },
    { id: "ibu", nama: "Hari Ibu", jenis: "nasional", puncak: tetap(12, 22), tumpang: true, tema: "",
      sapaan: function () { return "Selamat Hari Ibu"; } }
  ];

  /* Semua kejadian tahun y: { acara, tahun, dari, sampai, puncak }, saat dalam UTC tengah malam. */
  function setahun(y) {
    var h = [];
    ACARA.forEach(function (a) {
      if (a.rentang) a.rentang(y).forEach(function (r) { h.push({ acara: a, tahun: y, dari: r[0], sampai: r[1], puncak: a.puncak ? a.puncak(y)[0] : 0 }); });
      else a.puncak(y).forEach(function (p) { h.push({ acara: a, tahun: y, dari: p - (a.sebelum || 0) * HARI, sampai: p + (a.sesudah || 0) * HARI, puncak: p }); });
    });
    return h.sort(function (x, z) { return x.dari - z.dari; });
  }

  /* Acara yang berlaku pada tanggal d (jam perangkat): { tema, utama, sapaan: [teks, ...] } atau null. */
  function kini(d) {
    var y = d.getFullYear(), t = tgl(y, d.getMonth() + 1, d.getDate());
    var kena = setahun(y - 1).concat(setahun(y), setahun(y + 1)).filter(function (k) { return t >= k.dari && t <= k.sampai; });
    if (!kena.length) return null;
    kena.forEach(function (k) {
      var j = k.acara.jenis;
      k.nilai = (k.puncak === t ? 100 : 0) + (j === "agama" ? 30 : j === "musim" ? 20 : 10);
    });
    kena.sort(function (a, b) { return b.nilai - a.nilai; });
    var utama = kena.filter(function (k) { return !k.acara.tumpang; })[0] || null, teks = [];
    // Sapaan: acara utama, lalu acara lain yang puncaknya juga hari ini (Waisak dan Kebangkitan Nasional, 20 Mei 2027).
    var lain = kena.filter(function (k) { return k !== utama && k.puncak === t; });
    (utama ? [utama] : []).concat(lain).forEach(function (k) { var s = k.acara.sapaan(k.tahun, k.puncak || k.dari, t); if (s) teks.push(s); });
    return { tema: utama ? utama.acara.tema : "", utama: utama ? utama.acara.id : "", sapaan: teks.slice(0, 2) };
  }

  /* Acara terdekat sesudah tanggal d dalam batas hari tertentu, untuk mengisi sela antaracara. */
  function berikut(d, batas) {
    var y = d.getFullYear(), t = tgl(y, d.getMonth() + 1, d.getDate());
    var k = setahun(y).concat(setahun(y + 1)).filter(function (k) { var m = k.puncak || k.dari; return m > t && m - t <= batas * HARI; })
      .sort(function (a, b) { return (a.puncak || a.dari) - (b.puncak || b.dari); })[0];
    return k ? { nama: k.acara.nama, saat: new Date(k.puncak || k.dari) } : null;
  }

  window.KalenderAcara = { kini: kini, berikut: berikut, setahun: setahun, daftar: ACARA, bergerak: bergerak, resmi: RESMI };
})();
