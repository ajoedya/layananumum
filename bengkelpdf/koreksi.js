/* Kode halaman Edit Konten PDF (koreksi.html), dipisah dari HTML supaya bisa disimpan peramban dan service worker. */
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "pustaka/pdfjs/pdf.worker.min.js";

const el = (id) => document.getElementById(id);
// Tingkat perbesaran halaman relatif terhadap pas lebar (lihat bagian Perbesaran halaman).
let perbesar = 1;
const P = PDFLib;
const panggung = el("panggung");

/* ================================================================
   CARA KERJA SINGKAT
   - Tiap baris teks disusun dari potongan teks pdf.js. Tiap potongan
     punya gaya sendiri (jenis huruf, tebal, miring, ukuran, warna).
   - Saat baris disunting, teks lama dan baru dibandingkan. Hanya potongan
     yang berubah yang dibuang dari isi halaman lalu ditulis ulang dengan
     gaya potongan itu. Kalau tulisan baru lebih panjang dari ruangnya,
     potongan sesudahnya ikut ditulis ulang supaya tidak bertumpuk.
   - Perintah penampil teks di isi halaman dicari dengan menirukan
     matriks teks. Perintah hanya dibuang kalau seluruh potongan miliknya
     memang ikut ditulis ulang. Kalau tidak bisa, teks lama ditutup kotak
     berwarna latar dan pengguna diberi tahu bahwa teks itu masih bisa disalin.
   - Pratinjau dibuat dari berkas hasil yang sesungguhnya, jadi yang tampak
     di layar sama dengan yang tersimpan.
   - PDF berlapis: teks yang sama ditumpuk (bayangan, tebal palsu) dibaca
     sebagai satu tulisan dan lapisannya ikut diganti (tandaiLapisan). Teks
     di dalam Form XObject diurai sampai KEDALAMAN_FORM tingkat dan Form
     induknya ikut disalin. Lapisan teks tak terlihat (mode render 3, hasil
     OCR di atas pindaian) dibuang, tulisan di gambarnya ditutup warna latar
     selebar dan setinggi tinta yang tampak (batasTampak), lalu teks baru
     digambar dengan ukuran yang disesuaikan.
   ================================================================ */

let bytesAsli = null, dokJs = null, dokSumber = null, namaAsli = "dokumen.pdf";
let halaman = [];                   // data tiap halaman
let halKini = 1;
let suntingan = [];                 // daftar suntingan
let nomorUrut = 0;
let terpilih = null;                // id suntingan yang sedang dibuka
let mode = null;                    // null, "teks", "kotak", "elips", "garis", atau "panah"
const gudangGambar = new Map();     // gambar sisipan: kunci -> { bytes, jenis, lebar, tinggi }
let nomorGambar = 0;
let tampil = null;                  // { viewport, skala } halaman yang sedang tampil
let riwayat = [], riwayatMaju = []; // untuk urungkan dan ulangi
let ukur = null;                    // dokumen bantu berisi 12 huruf standar untuk mengukur lebar
let tiketPratinjau = 0, tundaPratinjau = null;
let bertandaTangan = false;

/* ---------- Huruf tertanam ----------
   Teks pengganti ditulis dengan huruf terbuka yang ukurannya setara huruf
   kantor: Arimo setara Arial/Helvetica, Tinos setara Times, Cousine setara
   Courier. Hurufnya diunduh sekali saat pertama dibutuhkan, lalu hanya huruf
   yang terpakai yang disematkan. Bila gagal dimuat (jaringan menyaring CDN),
   alat kembali memakai huruf standar PDF seperti sebelumnya. */
const URL_FONTKIT = "pustaka/fontkit.umd.min.js";
const URL_HURUF = "pustaka/huruf/";
const BERKAS_HURUF = {
  sans: ["arimo@0.4.3/400Regular/Arimo_400Regular.ttf", "arimo@0.4.3/700Bold/Arimo_700Bold.ttf",
         "arimo@0.4.3/400Regular_Italic/Arimo_400Regular_Italic.ttf", "arimo@0.4.3/700Bold_Italic/Arimo_700Bold_Italic.ttf"],
  serif: ["tinos@0.4.2/400Regular/Tinos_400Regular.ttf", "tinos@0.4.2/700Bold/Tinos_700Bold.ttf",
          "tinos@0.4.2/400Regular_Italic/Tinos_400Regular_Italic.ttf", "tinos@0.4.2/700Bold_Italic/Tinos_700Bold_Italic.ttf"],
  mono: ["cousine@0.4.3/400Regular/Cousine_400Regular.ttf", "cousine@0.4.3/700Bold/Cousine_700Bold.ttf",
         "cousine@0.4.3/400Regular_Italic/Cousine_400Regular_Italic.ttf", "cousine@0.4.3/700Bold_Italic/Cousine_700Bold_Italic.ttf"]
};
const tanam = { fontkit: null, janjiKit: null, bytes: {}, fk: {}, janji: {}, gagal: false };
function kunciHuruf(g) { return (g.keluarga || "sans") + ((g.tebal ? 1 : 0) + (g.miring ? 2 : 0)); }
function muatSkrip(url) {
  return new Promise((selesai, gagal) => {
    const el = document.createElement("script");
    el.src = url; el.onload = () => selesai(); el.onerror = () => gagal(new Error("Skrip tidak dapat dimuat: " + url));
    document.head.appendChild(el);
  });
}
async function siapkanTanam(daftarKunci) {
  if (tanam.gagal) return false;
  try {
    if (!tanam.fontkit) {
      if (!tanam.janjiKit) tanam.janjiKit = (window.fontkit ? Promise.resolve() : muatSkrip(URL_FONTKIT));
      await tanam.janjiKit;
      tanam.fontkit = window.fontkit;
    }
    await Promise.all(daftarKunci.filter((k) => !tanam.fk[k]).map((k) => {
      if (!tanam.janji[k]) {
        const kel = k.slice(0, -1), no = +k.slice(-1);
        tanam.janji[k] = fetch(URL_HURUF + BERKAS_HURUF[kel][no]).then((res) => {
          if (!res.ok) throw new Error("Huruf " + k + " gagal diunduh (" + res.status + ")");
          return res.arrayBuffer();
        }).then((buf) => {
          const b = new Uint8Array(buf);
          tanam.fk[k] = tanam.fontkit.create(b);
          tanam.bytes[k] = b;
        });
      }
      return tanam.janji[k];
    }));
    return true;
  } catch (e) {
    console.warn("Huruf tertanam tidak dipakai:", e);
    tanam.gagal = true;
    return false;
  }
}

/* ================================================================
   1. Membaca berkas
   ================================================================ */
Bersama.pasangJatuhan(el("jatuhan"), el("berkas"), async (daftar) => {
  const pdf = Bersama.pdfSaja(daftar);
  if (!pdf.length) { Bersama.pesan("kabar", "Berkas itu bukan PDF.", "gagal"); return; }
  Bersama.pesan("kabar", "Membaca dokumen ...", "");
  try { await muat(pdf[0]); }
  catch (err) {
    console.error(err);
    const sandi = err && err.name === "PasswordException";
    const kunci = (P.EncryptedPDFError && err instanceof P.EncryptedPDFError) || /encrypt/i.test(String(err && err.message));
    Bersama.pesan("kabar", sandi ? "Berkas ini dilindungi kata sandi. Buka dulu proteksinya, lalu pilih lagi."
      : kunci ? "Berkas ini terkunci oleh pembuatnya sehingga isinya tidak bisa diubah. Buka dulu proteksinya, lalu pilih lagi."
      : "Berkas tidak bisa dibaca, kemungkinan rusak.", "gagal");
  }
});

async function siapkanUkur() {
  if (ukur) return ukur;
  const d = await P.PDFDocument.create();
  ukur = { doc: d, font: await muatHuruf(d) };
  return ukur;
}

async function muat(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const js = await pdfjsLib.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
  const lib = await P.PDFDocument.load(bytes.slice(0), { updateMetadata: false });
  await siapkanUkur();
  if (dokJs) dokJs.destroy().catch(() => {});
  bytesAsli = bytes; dokJs = js; dokSumber = lib; namaAsli = file.name;
  bertandaTangan = cekTandaTangan(lib);
  const halLib = lib.getPages();
  halaman = [];
  let bisaUrai = 0;
  for (let i = 1; i <= js.numPages; i++) {
    const h = await js.getPage(i);
    const isi = await h.getTextContent();
    const items = isi.items.filter((it) => it.str !== "" && it.transform);
    const rec = { no: i, items, gaya: null, ops: null, pemilik: null, baris: [], paragraf: [],
                  halX0: h.view[0], halLebar: h.view[2] - h.view[0] };
    rec.items.forEach((it) => siapkanGeometri(it));
    tandaiLapisan(rec.items);
    rec.baris = susunBaris(items);
    susunParagraf(rec);
    const aliran = ambilAliran(halLib[i - 1].node);
    if (aliran) {
      rec.ops = petakanOperator(aliran.teks, pencariXObjek(halLib[i - 1].node));
      rec.pemilik = petakanPemilik(items, rec.ops);
      if (!items.length || rec.pemilik.some((p) => p !== null)) bisaUrai++;
    }
    halaman.push(rec);
  }
  suntingan = []; nomorUrut = 0; terpilih = null; riwayat = []; riwayatMaju = [];
  gudangGambar.clear(); aturMode(null);
  siapkanTanam(["sans0", "serif0"]);   // diunduh di belakang layar supaya suntingan pertama cepat
  const pesan = [Bersama.lolos(namaAsli) + " berhasil dimuat, " + js.numPages + " halaman."];
  if (bisaUrai < js.numPages) pesan.push("Isi sebagian halaman tidak bisa diurai, jadi di halaman itu teks lama hanya bisa ditutup.");
  if (bertandaTangan) pesan.push("<b>Berkas ini bertanda tangan elektronik.</b> Setelah disunting, tanda tangannya tidak lagi sah.");
  Bersama.pesan("kabar", pesan.join(" "), bertandaTangan ? "gagal" : "");
  el("bagianKerja").classList.remove("sembunyi");
  gambarDaftar();
  await tampilkanHalaman(1);
  el("bagianKerja").scrollIntoView({ behavior: "smooth", block: "start" });
}

function cekTandaTangan(doc) {
  try {
    const af = doc.catalog.lookupMaybe(P.PDFName.of("AcroForm"), P.PDFDict);
    if (!af) return false;
    const sf = af.get(P.PDFName.of("SigFlags"));
    if (sf && sf.asNumber && sf.asNumber() > 0) return true;
    const f = af.lookupMaybe(P.PDFName.of("Fields"), P.PDFArray);
    for (let i = 0; f && i < f.size(); i++) {
      const d = doc.context.lookup(f.get(i));
      if (d instanceof P.PDFDict && d.get(P.PDFName.of("FT")) === P.PDFName.of("Sig") && d.get(P.PDFName.of("V"))) return true;
    }
  } catch (e) { /* abaikan */ }
  return false;
}

/* ---------- Geometri potongan teks ----------
   Posisi dihitung dalam ruang pengguna PDF. Arah tulisan (sudut) ikut
   dicatat supaya teks miring atau tegak juga bisa disunting. */
function siapkanGeometri(it) {
  const t = it.transform;
  it.sudut = Math.atan2(t[1], t[0]);
  it.cos = Math.cos(it.sudut); it.sin = Math.sin(it.sudut);
  it.ukuran = Math.hypot(t[2], t[3]) || it.height || 10;
  it.x = t[4]; it.y = t[5];
  it.sepanjang = it.x * it.cos + it.y * it.sin;
  it.melintang = -it.x * it.sin + it.y * it.cos;
  it.lebar = it.width || 0;
}

/* Teks yang sama digambar bertumpuk di tempat yang hampir sama (bayangan, tebal palsu,
   atau garis tepi) dianggap satu tulisan berlapis. Lapisan yang digambar paling akhir
   menjadi tulisan utama; lapisan lain dicatat di lapisanDari dan tidak ikut membentuk
   baris, tetapi ikut dibuang dan digambar ulang saat tulisan utamanya disunting. */
function tandaiLapisan(items) {
  const keranjang = new Map();
  items.forEach((it, j) => {
    const str = it.str.trim();
    if (!str) return;
    const kunci = Math.round(it.melintang / 4);
    for (const kk of [kunci - 1, kunci, kunci + 1]) {
      for (const i of keranjang.get(kk) || []) {
        const a = items[i];
        if (a.lapisanDari != null || a.str.trim() !== str || Math.abs(a.sudut - it.sudut) > 0.03) continue;
        const batas = 0.3 * Math.max(a.ukuran, it.ukuran);
        if (Math.abs(a.sepanjang - it.sepanjang) > batas || Math.abs(a.melintang - it.melintang) > batas) continue;
        if (Math.abs(a.ukuran - it.ukuran) > 0.15 * it.ukuran) continue;
        a.lapisanDari = j;
      }
    }
    if (!keranjang.has(kunci)) keranjang.set(kunci, []);
    keranjang.get(kunci).push(j);
  });
  // Rantai lapisan dirujukkan langsung ke tulisan utamanya (yang paling atas).
  items.forEach((it) => { let u = it.lapisanDari; while (u != null && items[u].lapisanDari != null) u = items[u].lapisanDari; if (u != null) it.lapisanDari = u; });
}
function lapisanUntuk(rec, idx) {
  const kel = new Set(idx), hasil = [];
  rec.items.forEach((it, i) => { if (it.lapisanDari != null && kel.has(it.lapisanDari)) hasil.push(i); });
  return hasil;
}

// Baris dibentuk dari potongan yang searah, segaris alas, dan berdekatan.
function susunBaris(items) {
  const urut = items.map((it, i) => i).filter((i) => items[i].lapisanDari == null).sort((a, b) => {
    const p = items[a], q = items[b];
    return (q.melintang - p.melintang) || (p.sepanjang - q.sepanjang);
  });
  const baris = [];
  for (const i of urut) {
    const it = items[i];
    const cocok = baris.find((b) => Math.abs(b.sudut - it.sudut) < 0.03 &&
      Math.abs(b.melintang - it.melintang) < Math.max(1.5, it.ukuran * 0.3));
    if (cocok) cocok.idx.push(i);
    else baris.push({ sudut: it.sudut, melintang: it.melintang, idx: [i] });
  }
  const hasil = [];
  for (const b of baris) {
    b.idx.sort((p, q) => items[p].sepanjang - items[q].sepanjang);
    let kini = [b.idx[0]];
    for (let k = 1; k < b.idx.length; k++) {
      const s = items[b.idx[k - 1]], n = items[b.idx[k]];
      const jurang = n.sepanjang - (s.sepanjang + s.lebar);
      if (jurang > Math.max(25, n.ukuran * 2.5)) { hasil.push(bentukBaris(items, kini)); kini = [b.idx[k]]; }
      else kini.push(b.idx[k]);
    }
    hasil.push(bentukBaris(items, kini));
  }
  return hasil.filter((b) => b.teks.trim());
}

/* Teks baris adalah gabungan potongan. Bila dua potongan terpisah celah
   tanpa spasi, disisipkan spasi bantu supaya kata tidak menempel. */
function bentukBaris(items, idx) {
  let teks = ""; const bagian = [];
  idx.forEach((i, k) => {
    const it = items[i];
    if (k > 0) {
      const s = items[idx[k - 1]];
      const celah = it.sepanjang - (s.sepanjang + s.lebar);
      if (celah > it.ukuran * 0.15 && !/\s$/.test(s.str) && !/^\s/.test(it.str)) {
        bagian.push({ idx: -1, awal: teks.length, akhir: teks.length + 1, induk: idx[k - 1] });
        teks += " ";
      }
    }
    bagian.push({ idx: i, awal: teks.length, akhir: teks.length + it.str.length });
    teks += it.str;
  });
  return { idx, bagian, teks };
}

/* ---------- Paragraf dan perataan ----------
   Baris-baris yang berurutan ke bawah dengan ukuran huruf sama, jarak baris
   wajar, dan saling tumpang tindih mendatar dianggap satu paragraf. Dari
   tepi kiri dan kanannya ditebak perataannya: kiri, tengah, kanan, atau
   rata kiri-kanan. */
function geoBaris(rec, k) {
  const b = rec.baris[k], it0 = rec.items[b.idx[0]], itZ = rec.items[b.idx[b.idx.length - 1]];
  return { it0, kiri: it0.sepanjang, kanan: itZ.sepanjang + itZ.lebar, mel: it0.melintang, sudut: it0.sudut,
           ukuran: Math.max(...b.idx.map((i) => rec.items[i].ukuran)) };
}
function deteksiRata(gs) {
  const n = gs.length;
  const kiri = gs.map((g) => g.kiri), kanan = gs.map((g) => g.kanan), tengah = gs.map((g) => (g.kiri + g.kanan) / 2);
  const sebarKiri = Math.max(...kiri) - Math.min(...kiri);
  if (tengah.every((c) => Math.abs(c - tengah[0]) < 2) && sebarKiri > 4) return "tengah";
  if (kanan.every((x) => Math.abs(x - kanan[0]) < 1.5) && sebarKiri > 4) return "kanan";
  const maks = Math.max(...kanan);
  const kiriLain = kiri.slice(1);
  if (n >= 3 && kanan.slice(0, -1).every((x) => Math.abs(x - maks) < 1.5) &&
      Math.max(...kiriLain) - Math.min(...kiriLain) < 1.5) return "rata";
  return "kiri";
}
function susunParagraf(rec) {
  const geo = rec.baris.map((b, k) => geoBaris(rec, k));
  const urut = geo.map((g, k) => k).sort((a, b) => (geo[b].mel - geo[a].mel) || (geo[a].kiri - geo[b].kiri));
  const par = [];
  for (const k of urut) {
    const g = geo[k];
    let pilih = null;
    for (const p of par) {
      const t = geo[p.baris[p.baris.length - 1]];
      if (Math.abs(t.sudut - g.sudut) > 0.03 || Math.abs(t.ukuran - g.ukuran) > 0.6) continue;
      const d = t.mel - g.mel;
      if (d < g.ukuran * 0.95 || d > g.ukuran * 2.0) continue;
      if (p.jarak && Math.abs(d - p.jarak) > p.jarak * 0.2) continue;
      const tumpang = Math.min(t.kanan, g.kanan) - Math.max(t.kiri, g.kiri);
      if (tumpang < 0.5 * Math.min(t.kanan - t.kiri, g.kanan - g.kiri)) continue;
      if (p.baris.length >= 2) {
        const gs = p.baris.map((j) => geo[j]);
        const kiriBadan = Math.min(...gs.slice(1).map((x) => x.kiri));
        const kananMaks = Math.max(...gs.map((x) => x.kanan));
        // baris menjorok ke dalam menandai awal paragraf baru
        if (g.kiri > kiriBadan + 0.8 * g.ukuran) continue;
        // baris sebelumnya pendek padahal paragraf rata kanan: itu baris terakhir paragraf
        if (t.kanan < kananMaks - 3 * g.ukuran && gs.slice(0, -1).every((x) => Math.abs(x.kanan - kananMaks) < 1.5)) continue;
      }
      pilih = p; break;
    }
    if (pilih) { if (!pilih.jarak) pilih.jarak = geo[pilih.baris[pilih.baris.length - 1]].mel - g.mel; pilih.baris.push(k); }
    else par.push({ baris: [k], jarak: 0 });
  }
  // Tepi kanan isi halaman: posisi kanan yang dipakai banyak baris (rata kanan naskah)
  const hitungKanan = new Map();
  geo.forEach((g) => { if (Math.abs(g.sudut) < 0.01) { const x = Math.round(g.kanan); hitungKanan.set(x, (hitungKanan.get(x) || 0) + 1); } });
  let tepiKanan = null;
  hitungKanan.forEach((n, x) => {
    const total = (hitungKanan.get(x - 1) || 0) + n + (hitungKanan.get(x + 1) || 0);
    if (total >= 3 && (tepiKanan === null || x > tepiKanan)) tepiKanan = x;
  });
  par.forEach((p, i) => {
    const gs = p.baris.map((k) => geo[k]);
    p.rata = p.baris.length >= 2 ? deteksiRata(gs) : "kiri";
    p.baris.forEach((k) => {
      const b = rec.baris[k];
      b.par = i;
      b.rata = p.rata === "tengah" || p.rata === "kanan" ? p.rata : "kiri";
      // Satu baris yang berdiri sendiri di tengah halaman, misalnya judul naskah
      const g = geo[k];
      if (p.baris.length === 1 && Math.abs(g.sudut) < 0.01) {
        const c = (g.kiri + g.kanan) / 2, tengahHal = rec.halX0 + rec.halLebar / 2;
        if (Math.abs(c - tengahHal) < (rec.ocr ? Math.max(4, g.ukuran * 0.6) : 3) && g.kiri > rec.halX0 + rec.halLebar * 0.15) b.rata = p.rata = "tengah";
        // baris pendek yang menempel tepi kanan, misalnya tanggal surat
        else if (tepiKanan !== null && Math.abs(g.kanan - tepiKanan) < 1.5 && g.kiri > tengahHal) b.rata = p.rata = "kanan";
      }
    });
  });
  rec.paragraf = par;
}

/* ================================================================
   2. Mengurai isi halaman (content stream)
   ================================================================ */
function keLatin1(u8) {
  let s = ""; const potong = 0x8000;
  for (let i = 0; i < u8.length; i += potong) s += String.fromCharCode.apply(null, u8.subarray(i, i + potong));
  return s;
}
function dariLatin1(s) {
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 0xff;
  return u;
}

// Semua jenis pemampatan aliran dibuka lewat pdf-lib, bukan hanya Flate.
function ambilAliran(node) {
  try {
    const isi = node.Contents();
    if (!isi) return null;
    const daftar = isi instanceof P.PDFArray ? isi.asArray().map((r) => node.context.lookup(r)) : [isi];
    const bagian = [];
    for (const s of daftar) {
      if (!(s instanceof P.PDFRawStream)) return null;
      bagian.push(keLatin1(P.decodePDFRawStream(s).decode()));
    }
    return { teks: bagian.join("\n"), daftar };
  } catch (e) {
    return null;
  }
}

/* Mencari XObject menurut namanya di sebuah kamus Resources. Form XObject diurai
   juga supaya teks di dalamnya bisa dibuang; gambar dicatat posisinya. Form yang
   punya Resources sendiri mencari XObject anaknya di sana, lalu di Resources induknya. */
function pencariXObjek(node) {
  let rd = null;
  try {
    const res = node.Resources ? node.Resources() : null;
    const r = res || node.getInheritableAttribute(P.PDFName.of("Resources"));
    rd = r ? node.context.lookup(r) : null;
  } catch (e) { rd = null; }
  return pencariDariSumberDaya(node.context, rd, null);
}
function pencariDariSumberDaya(ctx, rd, cadangan) {
  let xo = null;
  try { xo = rd && rd.lookupMaybe ? rd.lookupMaybe(P.PDFName.of("XObject"), P.PDFDict) : null; } catch (e) { xo = null; }
  const cari = (nama) => {
    const ref = xo ? xo.get(P.PDFName.of(nama)) : null;
    if (!ref) return cadangan ? cadangan(nama) : null;
    try {
      const st = ctx.lookup(ref);
      if (!(st instanceof P.PDFRawStream)) return null;
      const sub = st.dict.get(P.PDFName.of("Subtype"));
      if (sub === P.PDFName.of("Image")) {
        return { jenis: "gambar", ref, st,
                 lebar: (st.dict.get(P.PDFName.of("Width")) || {}).asNumber ? st.dict.get(P.PDFName.of("Width")).asNumber() : 0,
                 tinggi: (st.dict.get(P.PDFName.of("Height")) || {}).asNumber ? st.dict.get(P.PDFName.of("Height")).asNumber() : 0 };
      }
      if (sub !== P.PDFName.of("Form")) return null;
      const mtx = st.dict.lookupMaybe(P.PDFName.of("Matrix"), P.PDFArray);
      const matrix = mtx && mtx.size() === 6 ? mtx.asArray().map((v) => (v.asNumber ? v.asNumber() : 0)) : [1, 0, 0, 1, 0, 0];
      let rdAnak = null;
      try { const r = st.dict.get(P.PDFName.of("Resources")); rdAnak = r ? ctx.lookup(r) : null; } catch (e) { rdAnak = null; }
      return { jenis: "form", ref, st, matrix, teks: keLatin1(P.decodePDFRawStream(st).decode()),
               cariAnak: rdAnak ? pencariDariSumberDaya(ctx, rdAnak, cari) : cari };
    } catch (e) { return null; }
  };
  return cari;
}

function petakanOperator(t, cariX) {
  const hasil = [];
  hasil.sumber = [null];   // sumber 0 = isi halaman; sumber lain = Form XObject
  hasil.gambar = [];
  const pakaiForm = new Map();
  uraiAliran(t, [1, 0, 0, 1, 0, 0], 0, { fs: 0, tl: 0, th: 1, tr: 0 }, hasil, cariX, pakaiForm, 0);
  // Form yang dipakai lebih dari sekali di halaman ini tidak boleh diubah isinya.
  const bersama = (k) => { for (; k > 0; k = hasil.sumber[k].induk) if (hasil.sumber[k].kali > 1) return true; return false; };
  hasil.forEach((o) => { if (o.sumber && bersama(o.sumber)) o.bersama = true; });
  return hasil;
}

// Form di dalam Form diurai sampai kedalaman ini; lebih dalam lagi teksnya hanya bisa ditutup.
const KEDALAMAN_FORM = 4;
function uraiAliran(t, ctmAwal, sumber, ts, hasil, cariX, pakaiForm, dalamForm) {
  let i = 0; const n = t.length;
  let ctm = ctmAwal.slice(); const tumpukan = [];
  let tm = [1, 0, 0, 1, 0, 0], tlm = [1, 0, 0, 1, 0, 0];
  // tr: mode render teks. 3 (tak terlihat) dan 7 (hanya kliping) dipakai lapisan teks hasil OCR di atas pindaian.
  let fs = ts.fs, tl = ts.tl, th = ts.th, tr = ts.tr || 0, operan = [];
  const kali = (a, b) => [
    a[0]*b[0] + a[1]*b[2], a[0]*b[1] + a[1]*b[3],
    a[2]*b[0] + a[3]*b[2], a[2]*b[1] + a[3]*b[3],
    a[4]*b[0] + a[5]*b[2] + b[4], a[4]*b[1] + a[5]*b[3] + b[5]
  ];
  const angka = (v) => (typeof v === "number" ? v : 0);
  function catat(jenis, awal, akhir) {
    const m = kali(tm, ctm);
    const sudut = Math.atan2(m[1], m[0]);
    hasil.push({ jenis, awal, akhir, x: m[4], y: m[5], sudut, sumber,
                 fs, th, tr, sx: Math.hypot(m[0], m[1]) || 1 });
  }
  while (i < n) {
    const c = t[i];
    if (c === "%") { while (i < n && t[i] !== "\n" && t[i] !== "\r") i++; continue; }
    if (c === " " || c === "\n" || c === "\r" || c === "\t" || c === "\f" || c === "\0") { i++; continue; }
    if (c === "(") {
      const awal = i; let dalam = 0; i++;
      while (i < n) {
        if (t[i] === "\\") { i += 2; continue; }
        if (t[i] === "(") dalam++;
        else if (t[i] === ")") { if (dalam === 0) { i++; break; } dalam--; }
        i++;
      }
      operan.push({ jenis: "untai", awal, akhir: i }); continue;
    }
    if (c === "<") {
      if (t[i + 1] === "<") {
        const awal = i; let dalam = 0;
        while (i < n) {
          if (t[i] === "<" && t[i + 1] === "<") { dalam++; i += 2; continue; }
          if (t[i] === ">" && t[i + 1] === ">") { dalam--; i += 2; if (!dalam) break; continue; }
          i++;
        }
        operan.push({ jenis: "kamus", awal, akhir: i }); continue;
      }
      const awal = i;
      while (i < n && t[i] !== ">") i++;
      i++;
      operan.push({ jenis: "untai", awal, akhir: i }); continue;
    }
    if (c === "[") {
      const awal = i; let dalam = 0;
      while (i < n) {
        if (t[i] === "\\") { i += 2; continue; }
        if (t[i] === "(") {
          let d2 = 0; i++;
          while (i < n) {
            if (t[i] === "\\") { i += 2; continue; }
            if (t[i] === "(") d2++;
            else if (t[i] === ")") { if (!d2) { i++; break; } d2--; }
            i++;
          }
          continue;
        }
        if (t[i] === "[") dalam++;
        else if (t[i] === "]") { dalam--; i++; if (!dalam) break; continue; }
        i++;
      }
      operan.push({ jenis: "larik", awal, akhir: i }); continue;
    }
    if (c === "]" || c === ")" || c === ">" || c === "}" || c === "{") { i++; continue; }
    if (c === "/") {
      const awal = i; i++;
      while (i < n && !/[\s/[\]<>()%]/.test(t[i])) i++;
      operan.push({ jenis: "nama", awal, akhir: i, nilai: t.slice(awal + 1, i) }); continue;
    }
    if (/[-+.\d]/.test(c)) {
      const awal = i;
      while (i < n && /[-+.\dEe]/.test(t[i])) i++;
      operan.push({ jenis: "angka", awal, akhir: i, nilai: parseFloat(t.slice(awal, i)) || 0 }); continue;
    }
    const awal = i;
    while (i < n && /[A-Za-z0-9*'"]/.test(t[i])) i++;
    if (i === awal) { i++; continue; }
    const kata = t.slice(awal, i);
    const ambil = (k) => { const o = operan[operan.length - k]; return o ? angka(o.nilai) : 0; };
    switch (kata) {
      case "q": tumpukan.push([ctm.slice(), tr]); break;
      case "Q": if (tumpukan.length) [ctm, tr] = tumpukan.pop(); break;
      case "Tr": tr = ambil(1); break;
      case "cm": { const v = operan.slice(-6).map((o) => angka(o.nilai)); if (v.length === 6) ctm = kali(v, ctm); break; }
      case "BT": tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); break;
      case "Tf": fs = ambil(1); break;
      case "TL": tl = ambil(1); break;
      case "Tz": th = ambil(1) / 100; break;
      case "Tm": { const v = operan.slice(-6).map((o) => angka(o.nilai)); if (v.length === 6) { tm = v.slice(); tlm = v.slice(); } break; }
      case "Td": { const ty = ambil(1), tx = ambil(2); tlm = kali([1,0,0,1,tx,ty], tlm); tm = tlm.slice(); break; }
      case "TD": { const ty = ambil(1), tx = ambil(2); tl = -ty; tlm = kali([1,0,0,1,tx,ty], tlm); tm = tlm.slice(); break; }
      case "T*": { tlm = kali([1,0,0,1,0,-tl], tlm); tm = tlm.slice(); break; }
      case "Tj": case "TJ": {
        const o = operan[operan.length - 1];
        if (o && (o.jenis === "untai" || o.jenis === "larik")) catat(kata, o.awal, o.akhir);
        break;
      }
      case "'": {
        tlm = kali([1,0,0,1,0,-tl], tlm); tm = tlm.slice();
        const o = operan[operan.length - 1];
        if (o && o.jenis === "untai") catat("'", o.awal, o.akhir);
        break;
      }
      case '"': {
        tlm = kali([1,0,0,1,0,-tl], tlm); tm = tlm.slice();
        const o = operan[operan.length - 1];
        if (o && o.jenis === "untai") catat('"', o.awal, o.akhir);
        break;
      }
      case "BI": { const ei = t.indexOf("EI", i); i = ei === -1 ? n : ei + 2; break; }
      case "Do": {
        const o = operan[operan.length - 1];
        if (!o || o.jenis !== "nama" || !cariX) break;
        const x = cariX(o.nilai);
        if (!x) break;
        if (x.jenis === "gambar") {
          if (sumber !== 0) break;        // gambar hanya dicatat dari isi halaman
          hasil.gambar.push({ nama: o.nilai, awal: o.awal, akhir: i, ctm: ctm.slice(), ref: x.ref,
                              lebarPx: x.lebar, tinggiPx: x.tinggi });
        } else if (x.jenis === "form") {
          if (dalamForm >= KEDALAMAN_FORM) break;
          const kunci = String(x.ref);
          if (pakaiForm.has(kunci)) { hasil.sumber[pakaiForm.get(kunci)].kali++; break; }
          const no = hasil.sumber.length;
          // induk: sumber tempat Form ini dipanggil (0 = isi halaman), supaya salinannya bisa dipasang balik.
          hasil.sumber.push({ nama: o.nilai, ref: x.ref, st: x.st, teks: x.teks, kali: 1, induk: sumber, dalam: dalamForm + 1 });
          pakaiForm.set(kunci, no);
          uraiAliran(x.teks, kali(x.matrix, ctm), no, { fs, tl, th, tr }, hasil, x.cariAnak, pakaiForm, dalamForm + 1);
        }
        break;
      }
      default: break;
    }
    operan = [];
  }
}

/* Pemilik sebuah potongan adalah perintah terdekat sebelum potongan itu
   pada garis alas dan arah yang sama. Bila beberapa perintah berada di titik
   yang sama (teks ditumpuk, misalnya tebal palsu), tiap potongan kembar
   mendapat perintahnya sendiri sesuai urutan. */
function petakanPemilik(items, ops) {
  const dipakai = new Set();
  return items.map((it) => {
    let juara = null, jarak = Infinity;
    ops.forEach((o, idx) => {
      if (Math.abs(o.sudut - it.sudut) > 0.03) return;
      const sep = o.x * it.cos + o.y * it.sin, mel = -o.x * it.sin + o.y * it.cos;
      if (Math.abs(mel - it.melintang) > 0.6) return;
      const d = it.sepanjang - sep;
      if (d < -0.6) return;
      const seri = Math.abs(d - jarak) < 0.05;
      if (d < jarak - 0.05 || (seri && dipakai.has(juara) && !dipakai.has(idx))) { jarak = d; juara = idx; }
    });
    if (juara !== null) dipakai.add(juara);
    if (juara !== null && (ops[juara].tr === 3 || ops[juara].tr === 7)) it.tersembunyi = true;
    return juara !== null && ops[juara].bersama ? null : juara;
  });
}

function hapusOperator(teks, opList) {
  const urut = opList.slice().sort((a, b) => b.awal - a.awal);
  let hasil = teks;
  urut.forEach((o) => {
    let ganti;
    if (o.fs > 0 && o.lebar > 0) {
      // Perintah diganti geseran murni selebar teksnya, jadi tulisan lain
      // pada baris yang sama tidak ikut bergeser.
      const geser = (o.lebar / o.sx) / (o.fs * (o.th || 1)) * 1000;
      ganti = "[" + (-geser).toFixed(3) + "]";
    } else {
      ganti = "[]";
    }
    const sesudah = hasil.slice(o.akhir);
    const cocok = sesudah.match(/^\s*(Tj|TJ|'|")/);
    let ekor = sesudah;
    if (cocok) {
      if (cocok[1] === "Tj" || cocok[1] === "TJ") ekor = " TJ" + sesudah.slice(cocok[0].length);
      else ganti = "()";
    }
    hasil = hasil.slice(0, o.awal) + ganti + ekor;
  });
  return hasil;
}

/* ================================================================
   3. Mengenali gaya tiap potongan: huruf dari nama fon, warna dan latar
      dari piksel hasil gambar halaman asli
   ================================================================ */
function gayaDariNama(nama, keluargaCss, fon) {
  const n = String((fon && fon.name) || nama || "").replace(/^[A-Z]{6}\+/, "");
  const tebal = !!(fon && (fon.bold || fon.black)) || /bold|black|heavy|semibold|demi/i.test(n);
  const miring = !!(fon && fon.italic) || /italic|oblique|kursif/i.test(n);
  let keluarga = "sans";
  if (/courier|mono|consol/i.test(n) || keluargaCss === "monospace") keluarga = "mono";
  else if ((/times|serif|roman|georgia|garamond|cambria|bookman|antiqua|palatino|minion|century|baskerville/i.test(n) && !/sans/i.test(n)) ||
           keluargaCss === "serif") keluarga = "serif";
  return { keluarga, tebal, miring };
}

async function siapkanGaya(rec) {
  if (rec.gaya) return rec.gaya;
  const h = await dokJs.getPage(rec.no);
  const isi = await h.getTextContent();
  const vp = h.getViewport({ scale: 1.6 });
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.ceil(vp.width); kanvas.height = Math.ceil(vp.height);
  const c = kanvas.getContext("2d", { willReadFrequently: true });
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, kanvas.width, kanvas.height);
  await h.render({ canvasContext: c, viewport: vp }).promise;
  // Gambar utuh halaman dibaca sekali bila ada lapisan teks tak terlihat yang perlu diukur.
  const piksel = rec.items.some((it) => it.tersembunyi) ? c.getImageData(0, 0, kanvas.width, kanvas.height) : null;
  rec.gaya = rec.items.map((it) => {
    let fon = null;
    try { fon = h.commonObjs.get(it.fontName); } catch (e) { fon = null; }
    const g = gayaDariNama(it.fontName, isi.styles[it.fontName] && isi.styles[it.fontName].fontFamily, fon);
    if (it.ocr) { g.tebal = !!it.ocrTebal; g.keluarga = rec.ocrKeluarga || "serif"; }
    const w = cuplikWarna(c, vp, it);
    const hasil = Object.assign(g, { ukuran: Math.round(it.ukuran * 10) / 10, warna: w.teks, latar: w.latar, garis: false });
    if (it.tersembunyi && piksel) {
      // Kotak penutup memakai warna latar gambar apa adanya (tidak dibulatkan ke putih), dan
      // ukuran huruf baru disesuaikan dengan lebar tulisan yang tampak di gambar.
      hasil.latar = w.latarAsli;
      hasil.tampak = batasTampak(piksel, vp, it, w.latarAsli);
      // Perbandingan lebar bisa meleset bila huruf lapisan OCR berbeda dari huruf di gambar, jadi
      // diambil yang lebih kecil antara perbandingan lebar dan perbandingan tinggi huruf (tinggi
      // huruf besar kira-kira 0,72 ukuran).
      const rasioLebar = it.lebar > 0 ? hasil.tampak.kanan / it.lebar : 1;
      const rasioTinggi = hasil.tampak.atas > 0 ? (hasil.tampak.atas - 0.5) / (0.72 * it.ukuran) : rasioLebar;
      hasil.ukuran = Math.round(hasil.ukuran * Math.max(0.8, Math.min(1.6, rasioLebar, rasioTinggi)) * 10) / 10;
    }
    return hasil;
  });
  kanvas.width = kanvas.height = 0;
  h.cleanup();
  return rec.gaya;
}

function sudutKotak(it, panjang) {
  const a = -0.24 * it.ukuran, b = 0.92 * it.ukuran;
  const titik = (s, t) => [it.x + it.cos * s - it.sin * t, it.y + it.sin * s + it.cos * t];
  return [titik(0, a), titik(panjang, a), titik(panjang, b), titik(0, b)];
}

/* Untuk lapisan teks tak terlihat: batas tulisan di gambar pindaian di bawahnya.
   Ke kanan, kolom demi kolom di pita baris diperiksa sampai ditemukan celah berwarna
   latar selebar kira-kira satu huruf besar. Ke atas dan ke bawah, baris piksel diperiksa
   sampai tidak ada tinta lagi. Hasilnya dalam satuan PDF, relatif terhadap awal dan
   garis alas potongan. */
function batasTampak(piksel, vp, it, latar) {
  const W = piksel.width, H = piksel.height, data = piksel.data;
  const tinta = (s0, t0) => {
    const px = it.x + it.cos * s0 - it.sin * t0, py = it.y + it.sin * s0 + it.cos * t0;
    const [vx, vy] = vp.convertToViewportPoint(px, py);
    const x = Math.round(vx), y = Math.round(vy);
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const o = (y * W + x) * 4;
    return Math.hypot(data[o] - latar[0], data[o + 1] - latar[1], data[o + 2] - latar[2]) > 48;
  };
  const u = it.ukuran, langkah = 0.5;
  const batas = Math.max(it.lebar * 2.5, u * 20), celahMaks = u * 1.3;
  let kanan = it.lebar, kosong = 0;
  for (let s0 = Math.max(0, it.lebar * 0.5); s0 < batas; s0 += langkah) {
    let ada = false;
    for (let t0 = -0.15 * u; t0 <= 0.85 * u && !ada; t0 += u / 8) ada = tinta(s0, t0);
    if (ada) { kanan = Math.max(kanan, s0 + langkah); kosong = 0; }
    else if ((kosong += langkah) > celahMaks) break;
  }
  const adaDiBaris = (t0) => { for (let s0 = 0; s0 <= kanan; s0 += 1) if (tinta(s0, t0)) return true; return false; };
  let atas = 0.85 * u, bawah = -0.15 * u;
  for (let t0 = atas; t0 < 2 * u && adaDiBaris(t0); t0 += langkah) atas = t0 + langkah;
  for (let t0 = bawah; t0 > -0.8 * u && adaDiBaris(t0); t0 -= langkah) bawah = t0 - langkah;
  return { kanan, atas, bawah };
}

function cuplikWarna(c, vp, it) {
  const pts = sudutKotak(it, Math.max(it.lebar, 1)).map((p) => vp.convertToViewportPoint(p[0], p[1]));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const w = Math.min(c.canvas.width - x0, Math.ceil(Math.max(...xs)) - x0), h = Math.min(c.canvas.height - y0, Math.ceil(Math.max(...ys)) - y0);
  if (w < 1 || h < 1) return { teks: [0, 0, 0], latar: [255, 255, 255] };
  const d = c.getImageData(x0, y0, w, h).data;
  const px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2], 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]]);
  px.sort((p, q) => p[3] - q[3]);
  const rata = (arr) => { const s = [0, 0, 0]; arr.forEach((p) => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return s.map((v) => Math.round(v / Math.max(1, arr.length))); };
  // latar: warna yang paling sering muncul di kotak tulisan
  const hit = new Map();
  px.forEach((p) => { const k = (p[0] >> 3) + "," + (p[1] >> 3) + "," + (p[2] >> 3); if (!hit.has(k)) hit.set(k, []); hit.get(k).push(p); });
  const latar = rata([...hit.values()].sort((u, v) => v.length - u.length)[0]);
  const lumLatar = 0.299 * latar[0] + 0.587 * latar[1] + 0.114 * latar[2];
  // warna teks: piksel yang paling jauh dari warna latar, berlaku juga untuk
  // teks terang di atas latar gelap atau teks pucat di atas latar putih
  const jarak = (p) => Math.hypot(p[0] - latar[0], p[1] - latar[1], p[2] - latar[2]);
  const beda = px.map((p) => [p, jarak(p)]).filter((q) => q[1] > 16).sort((q, r) => r[1] - q[1]);
  let teks = beda.length ? rata(beda.slice(0, Math.max(1, Math.ceil(beda.length * 0.35))).map((q) => q[0])) : [0, 0, 0];
  if (Math.max(...teks) < 60 && Math.max(...teks) - Math.min(...teks) < 25) teks = [0, 0, 0];
  return { teks, latar: lumLatar > 240 ? [255, 255, 255] : latar, latarAsli: latar };
}

/* ================================================================
   4. Huruf standar dan pengukuran
   ================================================================ */
async function muatHuruf(doc, perlu) {
  const S = P.StandardFonts;
  const daftar = {
    sans: [S.Helvetica, S.HelveticaBold, S.HelveticaOblique, S.HelveticaBoldOblique],
    serif: [S.TimesRoman, S.TimesRomanBold, S.TimesRomanItalic, S.TimesRomanBoldItalic],
    mono: [S.Courier, S.CourierBold, S.CourierOblique, S.CourierBoldOblique]
  };
  const hasil = {};
  for (const k of Object.keys(daftar)) {
    hasil[k] = [];
    for (const f of daftar[k]) hasil[k].push(await doc.embedFont(f));
  }
  // Huruf tertanam disematkan utuh: penyematan sebagian (subset) di pdf-lib
  // merusak bentuk huruf Arimo/Tinos, jadi tidak dipakai. Hanya gaya yang
  // benar-benar dipakai di halaman yang disunting yang disematkan.
  const kunci = Object.keys(tanam.bytes).filter((k) => !perlu || perlu.includes(k));
  if (kunci.length && tanam.fontkit) {
    doc.registerFontkit(tanam.fontkit);
    hasil.tanam = {};
    for (const k of kunci) hasil.tanam[k] = await doc.embedFont(tanam.bytes[k]);
  }
  return hasil;
}
function hurufAktif(g) { const k = kunciHuruf(g); return tanam.fk[k] ? k : null; }
function fonUntuk(kumpulan, g) {
  const k = hurufAktif(g);
  if (k && kumpulan.tanam && kumpulan.tanam[k]) return kumpulan.tanam[k];
  return kumpulan[g.keluarga || "sans"][(g.tebal ? 1 : 0) + (g.miring ? 2 : 0)];
}
const bisaDitulis = new Map();
// Huruf yang tidak tersedia pada huruf yang dipakai (misalnya emoji) dibuang, dan dilaporkan.
function saring(teks, g) {
  const k = g ? hurufAktif(g) : null;
  const f = ukur.font.sans[0];
  let aman = "", buang = "";
  for (const ch of String(teks)) {
    let ok;
    if (ch === "\n") ok = true;
    else if (k) ok = tanam.fk[k].hasGlyphForCodePoint(ch.codePointAt(0)) || /\s/.test(ch);
    else {
      ok = bisaDitulis.get(ch);
      if (ok === undefined) { try { f.encodeText(ch); ok = true; } catch (e) { ok = false; } bisaDitulis.set(ch, ok); }
    }
    if (ok) aman += ch; else if (!buang.includes(ch)) buang += ch;
  }
  return { aman, buang };
}
function lebarTeks(teks, g, ukuran) {
  if (!teks) return 0;
  const aman = saring(teks, g).aman.replace(/\n/g, "");
  const k = hurufAktif(g);
  if (k) {
    const fk = tanam.fk[k];
    const lebar = fk.layout(aman).glyphs.reduce((n, gl) => n + gl.advanceWidth, 0);
    return lebar / fk.unitsPerEm * ukuran;
  }
  return fonUntuk(ukur.font, g).widthOfTextAtSize(aman, ukuran);
}

/* ================================================================
   5. Rencana penulisan ulang satu suntingan baris
   ================================================================ */
function gayaBagian(rec, baris, b) {
  const i = b.idx >= 0 ? b.idx : b.induk;
  return rec.gaya[i];
}
function bagianPada(baris, pos) {
  for (const b of baris.bagian) if (pos >= b.awal && pos < b.akhir) return b;
  return baris.bagian[baris.bagian.length - 1];
}

function rencanaUbah(rec, s) {
  const baris = rec.baris[s.baris];
  const lama = baris.teks, baru = s.teksBaru;
  const gantiGaya = s.gaya;
  let p = 0;
  while (p < lama.length && p < baru.length && lama[p] === baru[p]) p++;
  let q = 0;
  while (q < lama.length - p && q < baru.length - p && lama[lama.length - 1 - q] === baru[baru.length - 1 - q]) q++;
  let ubahAwal = p, ubahAkhir = lama.length - q;               // rentang yang berubah pada teks lama
  if (lama === baru && !gantiGaya && !s.dx && !s.dy) return null;
  if (lama === baru || gantiGaya || s.dx || s.dy) { ubahAwal = 0; ubahAkhir = lama.length; p = 0; q = 0; }

  // Potongan nyata yang tersentuh perubahan
  const nyata = baris.bagian.filter((b) => b.idx >= 0);
  const urutan = new Map(nyata.map((b, k) => [b.idx, k]));
  const milik = (b) => (b.idx >= 0 ? b.idx : b.induk);
  let pertama, terakhir;
  if (ubahAwal === ubahAkhir) {                                  // sisipan murni
    const b = bagianPada(baris, Math.max(0, Math.min(lama.length - 1, ubahAwal > 0 ? ubahAwal - 1 : 0)));
    pertama = terakhir = urutan.get(milik(b));
  } else {
    const kena = baris.bagian.filter((b) => b.awal < ubahAkhir && b.akhir > ubahAwal).map((b) => urutan.get(milik(b)));
    pertama = Math.min(...kena); terakhir = Math.max(...kena);
  }

  const hasil = (a, z) => {
    const kel = nyata.slice(a, z + 1);
    const awalLama = kel[0].awal, akhirLama = kel[kel.length - 1].akhir;
    const teksKel = baru.slice(awalLama, baru.length - (lama.length - akhirLama));
    // Gaya tiap huruf: bagian yang tidak berubah memakai gaya asalnya,
    // bagian yang berubah memakai gaya potongan tempat perubahan dimulai.
    const gTengah = gantiGaya || gayaBagian(rec, baris, bagianPada(baris, Math.min(ubahAwal, lama.length - 1)));
    const runs = [];
    for (let k = 0; k < teksKel.length; k++) {
      const posBaru = awalLama + k;
      let g;
      if (gantiGaya) g = gantiGaya;
      else if (posBaru < p) g = gayaBagian(rec, baris, bagianPada(baris, posBaru));
      else if (posBaru >= baru.length - q) g = gayaBagian(rec, baris, bagianPada(baris, posBaru - baru.length + lama.length));
      else g = gTengah;
      const akhir = runs[runs.length - 1];
      if (akhir && akhir.g === g) akhir.teks += teksKel[k];
      else runs.push({ teks: teksKel[k], g });
    }
    const it0 = rec.items[kel[0].idx];
    const lebarBaru = runs.reduce((sum, r) => sum + lebarTeks(r.teks, r.g, r.g.ukuran), 0);
    const itZ = rec.items[kel[kel.length - 1].idx];
    const lebarLama = (itZ.sepanjang + itZ.lebar) - it0.sepanjang;
    return { idx: kel.map((b) => b.idx), runs, it0, lebarBaru, lebarLama };
  };

  // Baris rata tengah atau kanan ditulis ulang utuh lalu digeser, supaya
  // tetap di tengah (atau tetap menempel kanan) setelah panjangnya berubah.
  if ((baris.rata === "tengah" || baris.rata === "kanan") && !s.dx && !s.dy) {
    const penuh = hasil(0, nyata.length - 1);
    const selisih = penuh.lebarLama - penuh.lebarBaru;
    if (Math.abs(selisih) > 0.3) { penuh.geser = baris.rata === "tengah" ? selisih / 2 : selisih; return penuh; }
  }
  // Bila tulisan baru lebih panjang dari ruangnya, potongan sesudahnya ikut
  // ditulis ulang supaya tidak bertumpuk.
  let r = hasil(pertama, terakhir);
  while (terakhir < nyata.length - 1) {
    const sesudah = rec.items[nyata[terakhir + 1].idx];
    const ruang = sesudah.sepanjang - r.it0.sepanjang;
    // pada hasil OCR spasi antarkata tidak punya lebar sendiri, jadi disisakan jarak satu spasi
    if (r.lebarBaru + (s.dx || 0) <= ruang - (sesudah.ocr ? sesudah.ukuran * 0.25 : 0.5)) break;
    terakhir++;
    r = hasil(pertama, terakhir);
  }
  r.geser = 0;
  return r;
}

/* ---------- Tata letak teks banyak baris (paragraf dan teks baru) ---------- */
// gayaKata (tidak wajib): gaya tiap kata menurut urutan kata di seluruh teks
function tataTeks(teks, g, lebar, lebarPertama, gayaKata) {
  const hasil = [];
  const sp = lebarTeks(" ", g, g.ukuran);
  let n = 0;
  String(teks).split("\n").forEach((blok) => {
    const kata = blok.split(/\s+/).filter((w) => w !== "");
    let baris = [], gk = [], w = 0;
    for (const kt of kata) {
      const gy = (gayaKata && gayaKata[n++]) || g;
      const lk = lebarTeks(kt, gy, gy.ukuran);
      const batas = hasil.length === 0 && lebarPertama != null ? lebarPertama : lebar;
      if (baris.length && batas != null && w + sp + lk > batas + 0.01) { hasil.push({ kata: baris, gk, lebar: w, akhir: false }); baris = []; gk = []; w = 0; }
      w = baris.length ? w + sp + lk : lk;
      baris.push(kt); gk.push(gy);
    }
    hasil.push({ kata: baris, gk, lebar: w, akhir: true });
  });
  return hasil;
}

/* Gaya per kata untuk paragraf bergaya campuran (misalnya istilah asing
   yang dimiringkan). Kata lama dan baru dicocokkan dengan LCS; kata baru
   yang tidak punya pasangan mengikuti gaya celah lamanya bila seragam,
   kalau tidak, mengikuti kata sebelumnya. */
function kunciGaya(g) { return [g.keluarga, g.tebal, g.miring, g.ukuran, g.warna.join(","), g.garis].join("|"); }
function gayaKataParagraf(rec, s, gDasar) {
  const lama = [];
  s.daftarBaris.forEach((k) => {
    const b = rec.baris[k];
    for (const m of b.teks.matchAll(/\S+/g)) {
      const bg = b.bagian.find((x) => x.idx >= 0 && m.index >= x.awal && m.index < x.akhir) || b.bagian.find((x) => x.idx >= 0);
      lama.push({ w: m[0], g: rec.gaya[bg.idx] });
    }
  });
  const kunci = new Set(lama.map((x) => kunciGaya(x.g)));
  if (kunci.size <= 1) return null;
  const baru = String(s.teksBaru).split(/\s+/).filter((w) => w !== "");
  const n = lama.length, m = baru.length;
  if (n * m > 400000) return null;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i][j] = lama[i].w === baru[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const pas = new Array(m).fill(-1);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (lama[i].w === baru[j]) { pas[j] = i; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  const hasil = new Array(m);
  let iSeb = -1;
  for (let j = 0; j < m;) {
    if (pas[j] >= 0) { hasil[j] = lama[pas[j]].g; iSeb = pas[j]; j++; continue; }
    let j2 = j; while (j2 < m && pas[j2] < 0) j2++;
    const iSes = j2 < m ? pas[j2] : n;
    const celah = lama.slice(iSeb + 1, iSes);
    const ks = new Set(celah.map((x) => kunciGaya(x.g)));
    const gy = ks.size === 1 ? celah[0].g : iSeb >= 0 ? lama[iSeb].g : gDasar;
    for (; j < j2; j++) hasil[j] = gy;
  }
  return hasil;
}
function gayaDominan(rec, idx) {
  const hitung = new Map();
  idx.forEach((i) => { const g = rec.gaya[i]; hitung.set(g, (hitung.get(g) || 0) + rec.items[i].str.length); });
  return [...hitung.entries()].sort((a, b) => b[1] - a[1])[0][0];
}
function paragrafDari(rec, s) { return rec.paragraf[rec.baris[s.daftarBaris[0]].par]; }

// Rencana menulis ulang satu paragraf utuh dengan alir ulang di dalam kolomnya
function rencanaParagraf(rec, s, paksa) {
  const par = paragrafDari(rec, s);
  const ubahRata = s.rata && s.rata !== par.rata;
  if (!paksa && s.teksBaru === s.teksLama && !s.gaya && !s.dx && !s.dy && !ubahRata) return null;
  const gs = s.daftarBaris.map((k) => geoBaris(rec, k));
  const idx = s.daftarBaris.flatMap((k) => rec.baris[k].idx);
  const g = s.gaya || gayaDominan(rec, idx);
  const ref = gs[0].it0;
  const kiri1 = gs[0].kiri;
  const kiri = gs.length > 1 ? Math.min(...gs.slice(1).map((x) => x.kiri)) : kiri1;
  const kanan = Math.max(...gs.map((x) => x.kanan));
  const jarak = gs.length > 1 ? (gs[0].mel - gs[gs.length - 1].mel) / (gs.length - 1) : g.ukuran * 1.2;
  const rata = s.rata || par.rata;
  const gayaKata = s.gaya ? null : gayaKataParagraf(rec, s, g);
  const susun = tataTeks(s.teksBaru, g, kanan - Math.min(kiri, kiri1), kanan - kiri1, gayaKata);
  const baris = susun.map((b, j) => {
    const ki = j === 0 ? kiri1 : kiri, ruang = kanan - ki;
    let mulai = ki, spasi = 0;
    if (rata === "tengah") mulai = ki + (ruang - b.lebar) / 2;
    else if (rata === "kanan") mulai = kanan - b.lebar;
    else if (rata === "rata" && !b.akhir && b.kata.length > 1) spasi = Math.max(0, (ruang - b.lebar) / (b.kata.length - 1));
    return { kata: b.kata, gk: gayaKata ? b.gk : null, mulai, mel: gs[0].mel - j * jarak, spasi, lebar: b.lebar };
  });
  return { idx, g, sudut: ref.sudut, cos: ref.cos, sin: ref.sin, asal: [s.dx || 0, s.dy || 0],
           baris, kiri: Math.min(kiri, kiri1), kanan, jarak, rata, jumlahLama: gs.length };
}

// Rencana teks baru (bisa banyak baris dan dibungkus selebar kotaknya)
function rencanaBebas(s) {
  const g = s.gaya, a = s.sudut || 0;
  const jarak = g.ukuran * 1.2;
  const susun = tataTeks(s.teksBaru, g, s.lebarBungkus || null, null);
  const lebar = s.lebarBungkus || Math.max(0, ...susun.map((b) => b.lebar));
  const rata = s.rata || "kiri";
  const baris = susun.map((b, j) => {
    let mulai = 0, spasi = 0;
    if (rata === "tengah") mulai = (lebar - b.lebar) / 2;
    else if (rata === "kanan") mulai = lebar - b.lebar;
    else if (rata === "rata" && s.lebarBungkus && !b.akhir && b.kata.length > 1) spasi = Math.max(0, (lebar - b.lebar) / (b.kata.length - 1));
    return { kata: b.kata, mulai, mel: -j * jarak, spasi, lebar: b.lebar };
  });
  return { g, sudut: a, cos: Math.cos(a), sin: Math.sin(a), asal: [s.x, s.y], baris, kiri: 0, kanan: lebar, jarak, rata };
}

// Titik PDF dari koordinat sepanjang/melintang pada kerangka rencana
function titikRencana(rn, sep, mel) {
  return [rn.asal[0] + sep * rn.cos - mel * rn.sin, rn.asal[1] + sep * rn.sin + mel * rn.cos];
}
function gambarRencana(page, fonts, rn, laporan) {
  const sp = lebarTeks(" ", rn.g, rn.g.ukuran);
  for (const b of rn.baris) {
    if (!b.kata.length) continue;
    if (b.spasi > 0 || b.gk) {
      let jalan = b.mulai;
      b.kata.forEach((kt, i) => {
        const gy = (b.gk && b.gk[i]) || rn.g;
        const [x, y] = titikRencana(rn, jalan, b.mel);
        gambarRuns(page, fonts, [{ teks: kt, g: gy }], x, y, rn.sudut, laporan);
        jalan += lebarTeks(kt, gy, gy.ukuran) + sp + b.spasi;
      });
    } else {
      const [x, y] = titikRencana(rn, b.mulai, b.mel);
      gambarRuns(page, fonts, [{ teks: b.kata.join(" "), g: rn.g }], x, y, rn.sudut, laporan);
    }
  }
}
function sudutRencana(rn, kiriLama, kananLama, melAtas) {
  const u = rn.g.ukuran;
  const kiri = Math.min(kiriLama, ...rn.baris.map((b) => b.mulai));
  const kanan = Math.max(kananLama, ...rn.baris.map((b) => b.mulai + b.lebar + b.spasi * Math.max(0, b.kata.length - 1)));
  const atas = Math.max(melAtas, rn.baris[0].mel) + 0.92 * u, bawah = rn.baris[rn.baris.length - 1].mel - 0.24 * u;
  return [titikRencana(rn, kiri, bawah), titikRencana(rn, kanan, bawah), titikRencana(rn, kanan, atas), titikRencana(rn, kiri, atas)];
}

// Memperluas daftar potongan sampai semua potongan milik perintah yang
// sama ikut, sebab satu perintah hanya bisa dibuang utuh.
function perluasPemilik(rec, idx) {
  if (!rec.pemilik) return null;
  const pemilik = new Set();
  idx = idx.concat(lapisanUntuk(rec, idx));
  for (const i of idx) { if (rec.pemilik[i] === null) return null; pemilik.add(rec.pemilik[i]); }
  const semua = [];
  rec.pemilik.forEach((o, i) => { if (pemilik.has(o)) semua.push(i); });
  return { semua, ops: [...pemilik] };
}

/* ================================================================
   5b. OCR untuk halaman pindaian
   Kata hasil OCR dijadikan potongan teks tiruan. Karena tidak punya
   perintah di isi halaman, suntingannya selalu memakai kotak penutup.
   ================================================================ */
// Mesin OCR (tesseract.js-core 7.0.0) dan data bahasa ind/eng disimpan di pustaka/tesseract, tidak diambil dari CDN.
let pekerjaOcr = null, laporOcr = null;

function batasWaktu(janji, ms, pesan) {
  return Promise.race([janji, new Promise((_, gagal) => setTimeout(() => gagal(new Error(pesan)), ms))]);
}

function siapkanOcr() {
  if (!pekerjaOcr) {
    pekerjaOcr = batasWaktu(new Promise((selesai, gagal) => {
      (async () => {
        if (typeof Tesseract === "undefined") await muatSkrip("pustaka/tesseract/tesseract.min.js");
        const pekerja = await Tesseract.createWorker(["ind", "eng"], 1, {
          workerPath: new URL("pustaka/tesseract/worker.min.js", location.href).href,
          corePath: new URL("pustaka/tesseract/core", location.href).href,
          langPath: new URL("pustaka/tesseract/lang", location.href).href,
          logger: (m) => { if (laporOcr) { try { laporOcr(m); } catch (e) {} } },
          errorHandler: (e) => gagal(new Error("Mesin OCR gagal dimuat: " + String(e && e.message ? e.message : e).slice(0, 120)))
        });
        await pekerja.setParameters({ tessedit_pageseg_mode: "3" });
        return pekerja;
      })().then(selesai, gagal);
    }), 120000, "Mesin OCR terlalu lama dimuat.");
    pekerjaOcr.catch(() => { pekerjaOcr = null; });
  }
  return pekerjaOcr;
}

async function kenaliHalaman(rec) {
  const h = await dokJs.getPage(rec.no);
  const skala = 2.6;   // kira-kira 190 dpi
  const vp = h.getViewport({ scale: skala });
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.ceil(vp.width); kanvas.height = Math.ceil(vp.height);
  const c = kanvas.getContext("2d");
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, kanvas.width, kanvas.height);
  await h.render({ canvasContext: c, viewport: vp }).promise;
  const pekerja = await siapkanOcr();
  const hasil = await pekerja.recognize(kanvas, {}, { blocks: true });
  const W = kanvas.width, H = kanvas.height;
  const piksel = c.getImageData(0, 0, W, H).data;
  // Tebal garis huruf: rata-rata panjang lintasan tinta mendatar dibagi tinggi baris
  const pekat = (bx, tinggi) => {
    const runs = [];
    for (let y = Math.max(0, bx.y0 | 0); y < Math.min(H, bx.y1); y++) {
      let n = 0;
      for (let x = Math.max(0, bx.x0 | 0); x <= Math.min(W, bx.x1); x++) {
        const k = (y * W + x) * 4;
        if (x < bx.x1 && piksel[k] + piksel[k + 1] + piksel[k + 2] < 330) n++;
        else if (n) { runs.push(n); n = 0; }
      }
    }
    if (!runs.length) return 0;
    // lintasan terpanjang (garis mendatar huruf) diabaikan, sisanya dirata-rata
    runs.sort((p, q) => p - q);
    const inti = runs.slice(0, Math.max(1, Math.floor(runs.length * 0.8)));
    return inti.reduce((a, b) => a + b, 0) / inti.length / Math.max(1, tinggi);
  };
  kanvas.width = 0; kanvas.height = 0;
  const items = [];
  (hasil.data.blocks || []).forEach((b) => (b.paragraphs || []).forEach((p) => (p.lines || []).forEach((l) => {
    const d = l.baseline && l.baseline.x1 > l.baseline.x0 ? l.baseline : { x0: l.bbox.x0, y0: l.bbox.y1, x1: l.bbox.x1, y1: l.bbox.y1 };
    // tinggi dari garis alas ke puncak huruf kapital/ascender kira-kira 0,72 em
    // diukur per kata, lalu diambil persentil 75 supaya kata tanpa huruf tinggi dan tanda kurung tidak menyeret
    const naikKata = (l.words || []).filter((w) => w.bbox && (w.text || "").trim())
      .map((w) => (d.y0 + ((w.bbox.x0 + w.bbox.x1) / 2 - d.x0) * ((d.y1 - d.y0) / Math.max(1, d.x1 - d.x0))) - w.bbox.y0)
      .sort((p, q) => p - q);
    const naik = naikKata.length ? naikKata[Math.min(naikKata.length - 1, Math.floor(naikKata.length * 0.75))] : d.y0 - l.bbox.y0;
    const ra = l.rowAttributes || {};
    const tinggiPx = naik > 3 ? naik / 0.69 : (ra.rowHeight > 2 ? ra.rowHeight : (l.bbox.y1 - l.bbox.y0)) * 0.78;
    const miringPx = (d.y1 - d.y0) / Math.max(1, d.x1 - d.x0);
    (l.words || []).forEach((w) => {
      const teks = (w.text || "").trim();
      if (!teks || !w.bbox || (w.confidence || 0) < 20) return;
      // titik awal kata pada garis alas, lalu diubah ke ruang PDF
      const yAlas = d.y0 + (w.bbox.x0 - d.x0) * miringPx;
      const a = vp.convertToPdfPoint(w.bbox.x0, yAlas), z = vp.convertToPdfPoint(w.bbox.x1, yAlas + (w.bbox.x1 - w.bbox.x0) * miringPx);
      const sudut = Math.atan2(z[1] - a[1], z[0] - a[0]);
      const ukuran = Math.max(4, Math.round(tinggiPx / skala * 2) / 2);
      const cs = Math.cos(sudut), sn = Math.sin(sudut);
      const it = { str: teks, fontName: "ocr", hasEOL: false, width: Math.hypot(z[0] - a[0], z[1] - a[1]), height: ukuran,
                   transform: [ukuran * cs, ukuran * sn, -ukuran * sn, ukuran * cs, a[0], a[1]], ocr: true,
                   pekat: pekat(w.bbox, tinggiPx) };
      siapkanGeometri(it);
      items.push(it);
    });
  })));
  // Huruf tebal: kata yang tintanya jauh lebih pekat daripada kebanyakan kata
  const urut = items.map((it) => it.pekat).sort((p, q) => p - q);
  const tengah = urut[Math.floor(urut.length / 2)] || 0;
  items.forEach((it) => { it.ocrTebal = urut.length >= 6 && it.pekat > tengah * 1.35; });
  // Ukuran hasil taksiran sedikit berayun antarbaris; yang dekat ukuran isi naskah diseragamkan.
  const uk = items.map((it) => it.ukuran).sort((p, q) => p - q);
  const ukTengah = uk[Math.floor(uk.length / 2)] || 0;
  items.forEach((it) => {
    if (!ukTengah || Math.abs(it.ukuran - ukTengah) / ukTengah > 0.13) return;
    const f = ukTengah / it.ukuran, t = it.transform;
    it.transform = [t[0] * f, t[1] * f, t[2] * f, t[3] * f, t[4], t[5]];
    it.height = ukTengah; siapkanGeometri(it);
  });
  return items;
}

el("tombolOcr").addEventListener("click", async () => {
  const rec = halaman[halKini - 1];
  if (!rec || rec.ocr) return;
  const tombol = el("tombolOcr");
  tombol.disabled = true;
  laporOcr = (m) => {
    if (m.status === "recognizing text") Bersama.pesan("kabar", "Mengenali teks halaman " + rec.no + ", " + Math.round((m.progress || 0) * 100) + "%.");
    else if (/loading|initializ/.test(m.status || "")) Bersama.pesan("kabar", "Menyiapkan mesin OCR, unduhan pertama sekitar 15 MB.");
  };
  try {
    Bersama.pesan("kabar", "Menyiapkan mesin OCR, unduhan pertama sekitar 15 MB.");
    const items = await kenaliHalaman(rec);
    if (!items.length) { Bersama.pesan("kabar", "Tidak ada tulisan yang dikenali di halaman ini.", "gagal"); return; }
    rec.items = rec.items.concat(items);
    rec.pemilik = rec.items.map((it, i) => (rec.pemilik && !it.ocr ? rec.pemilik[i] : null));
    rec.gaya = null; rec.ocr = true;
    rec.baris = susunBaris(rec.items); susunParagraf(rec);
    await siapkanGaya(rec);
    Bersama.pesan("kabar", items.length + " kata dikenali di halaman " + rec.no + ". Periksa ejaannya sebelum menyunting, karena OCR bisa keliru. Teks yang diubah ditutup kotak sewarna kertas.");
    perbaruiNav(); await gambarPratinjau();
  } catch (e) {
    Bersama.pesan("kabar", (e && e.message) || "OCR gagal dijalankan.", "gagal");
  } finally {
    tombol.disabled = false; laporOcr = null;
  }
});

/* ================================================================
   6. Menerapkan suntingan pada satu halaman pdf-lib
   ================================================================ */
function keRgb(w) { return P.rgb(w[0] / 255, w[1] / 255, w[2] / 255); }
function hexKeWarna(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }
function warnaKeHex(w) { return "#" + w.map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, "0")).join(""); }

function gambarRuns(page, fonts, runs, x, y, sudut, laporan) {
  let jalan = 0;
  for (const r of runs) {
    // Bila gaya ini tidak punya huruf tertanam di dokumen, saring menurut huruf standar.
    const tertanam = !!(fonts.tanam && fonts.tanam[kunciHuruf(r.g)]);
    const sar = saring(r.teks, tertanam ? r.g : null);
    if (sar.buang) laporan.buang += sar.buang;
    if (!sar.aman) continue;
    const f = fonUntuk(fonts, r.g);
    const w = f.widthOfTextAtSize(sar.aman, r.g.ukuran);
    const px = x + Math.cos(sudut) * jalan, py = y + Math.sin(sudut) * jalan;
    page.drawText(sar.aman, { x: px, y: py, size: r.g.ukuran, font: f, color: keRgb(r.g.warna),
                              rotate: P.degrees(sudut * 180 / Math.PI) });
    if (r.g.garis) {
      const tebal = Math.max(0.5, r.g.ukuran / 16), turun = r.g.ukuran * 0.12;
      page.drawLine({ start: { x: px + Math.sin(sudut) * turun, y: py - Math.cos(sudut) * turun },
                      end: { x: px + Math.cos(sudut) * w + Math.sin(sudut) * turun, y: py + Math.sin(sudut) * w - Math.cos(sudut) * turun },
                      thickness: tebal, color: keRgb(r.g.warna) });
    }
    jalan += w;
  }
  return jalan;
}

function tutupKotak(page, rec, idx, panjangMin) {
  // Kotak mengikuti arah baris pertama dan mencakup semua potongan beserta lapisannya.
  const semua = idx.concat(lapisanUntuk(rec, idx));
  const it0 = rec.items[idx[0]];
  const sep = (it) => (it.x - it0.x) * it0.cos + (it.y - it0.y) * it0.sin;
  const mel = (it) => -(it.x - it0.x) * it0.sin + (it.y - it0.y) * it0.cos;
  let kiri = 0, kanan = panjangMin, bawah = Infinity, atas = -Infinity;
  for (const i of semua) {
    const it = rec.items[i], s0 = sep(it), m0 = mel(it);
    const tp = rec.gaya[i] && rec.gaya[i].tampak;
    kiri = Math.min(kiri, s0); kanan = Math.max(kanan, s0 + Math.max(it.lebar, tp ? tp.kanan : 0));
    bawah = Math.min(bawah, m0 - 0.26 * it.ukuran, tp ? m0 + tp.bawah - 0.5 : Infinity);
    atas = Math.max(atas, m0 + 0.96 * it.ukuran, tp ? m0 + tp.atas + 0.5 : -Infinity);
  }
  kiri -= 0.75; kanan += 0.75;
  const latar = rec.gaya[idx[0]].latar;
  page.drawRectangle({
    x: it0.x + kiri * it0.cos - bawah * it0.sin, y: it0.y + kiri * it0.sin + bawah * it0.cos,
    width: kanan - kiri, height: atas - bawah, color: keRgb(latar),
    rotate: P.degrees(it0.sudut * 180 / Math.PI)
  });
}

// Potongan lapisan tak terlihat (teks OCR di atas pindaian) digambar ulang tetap tak terlihat.
function gambarRunsTakTampak(page, fonts, runs, x, y, sudut, laporan) {
  page.pushOperators(P.pushGraphicsState(), P.setTextRenderingMode(P.TextRenderingMode.Invisible));
  const w = gambarRuns(page, fonts, runs, x, y, sudut, laporan);
  page.pushOperators(P.popGraphicsState());
  return w;
}

/* Menulis ulang isi halaman dan Form XObject yang berubah. Form disalin
   menjadi objek baru dan Resources halaman ikut disalin, supaya halaman
   lain yang memakai form yang sama tidak terpengaruh. */
function tulisUlangAliran(page, aliran, ops, buangTeks, gantiGambar) {
  const ctx = page.node.context;
  const perSumber = new Map();
  buangTeks.forEach((o) => { const k = o.sumber || 0; if (!perSumber.has(k)) perSumber.set(k, []); perSumber.get(k).push(o); });
  const alirBaru = (dictAsal, teks) => {
    const d = dictAsal.clone();
    d.delete(P.PDFName.of("DecodeParms")); d.delete(P.PDFName.of("Length"));
    d.set(P.PDFName.of("Filter"), P.PDFName.of("FlateDecode"));
    return P.PDFRawStream.of(d, ctx.flateStream(dariLatin1(teks)).contents);
  };
  if (perSumber.has(0) || gantiGambar.length) {
    // Diolah dari belakang ke depan supaya offset yang belum diolah tetap berlaku.
    const semua = (perSumber.get(0) || []).map((o) => ({ awal: o.awal, op: o }))
      .concat(gantiGambar.map((g) => ({ awal: g.awal, g })))
      .sort((a, b) => b.awal - a.awal);
    let teks = aliran.teks;
    semua.forEach((x) => {
      if (x.op) teks = hapusOperator(teks, [x.op]);
      else teks = teks.slice(0, x.g.awal) + x.g.teks + teks.slice(x.g.akhir);
    });
    const utama = aliran.daftar[0];
    const nilai = page.node.get(P.PDFName.of("Contents"));
    const ref = nilai instanceof P.PDFArray ? nilai.asArray()[0] : nilai;
    const aliranBaru = alirBaru(utama.dict, teks);
    if (ref instanceof P.PDFRef) ctx.assign(ref, aliranBaru);
    page.node.set(P.PDFName.of("Contents"), ref instanceof P.PDFRef ? ctx.obj([ref]) : ctx.register(aliranBaru));
  }
  const formBerubah = [...perSumber.keys()].filter((k) => k > 0);
  if (formBerubah.length) {
    // Form yang berubah disalin menjadi objek baru. Form induknya ikut disalin (dengan Resources
    // yang menunjuk ke salinan anak), naik terus sampai Resources halaman.
    const ubah = new Set();
    formBerubah.forEach((k) => { for (let a = k; a > 0; a = ops.sumber[a].induk) ubah.add(a); });
    const anakBaru = new Map();   // induk -> [[nama, ref baru]]
    const pasangAnak = (rdAsal, daftar) => {
      const rd = rdAsal ? rdAsal.clone() : ctx.obj({});
      const asalXo = rd.lookupMaybe(P.PDFName.of("XObject"), P.PDFDict);
      const xo = asalXo ? asalXo.clone() : ctx.obj({});
      daftar.forEach(([nama, ref]) => xo.set(P.PDFName.of(nama), ref));
      rd.set(P.PDFName.of("XObject"), xo);
      return rd;
    };
    [...ubah].sort((a, b) => ops.sumber[b].dalam - ops.sumber[a].dalam).forEach((k) => {
      const f = ops.sumber[k];
      const teks = perSumber.has(k) ? hapusOperator(f.teks, perSumber.get(k)) : f.teks;
      const st = alirBaru(f.st.dict, teks);
      if (anakBaru.has(k)) {
        const r = f.st.dict.get(P.PDFName.of("Resources"));
        st.dict.set(P.PDFName.of("Resources"), pasangAnak(r ? ctx.lookup(r) : null, anakBaru.get(k)));
      }
      if (!anakBaru.has(f.induk)) anakBaru.set(f.induk, []);
      anakBaru.get(f.induk).push([f.nama, ctx.register(st)]);
    });
    const r = page.node.Resources() || page.node.getInheritableAttribute(P.PDFName.of("Resources"));
    page.node.set(P.PDFName.of("Resources"), pasangAnak(ctx.lookup(r), anakBaru.get(0) || []));
  }
}

async function terapkanHalaman(page, rec, daftar, fonts, aset) {
  const laporan = { hapus: [], tutup: [], potonganDibuang: 0, buang: "" };
  const rencana = [];
  for (const s of daftar) {
    if (s.jenis === "ubah") {
      const r = rencanaUbah(rec, s);
      if (!r) continue;
      const luas = s.tutup ? null : perluasPemilik(rec, r.idx);
      rencana.push({ s, r, luas });
    } else if (s.jenis === "paragraf") {
      const rn = rencanaParagraf(rec, s);
      if (!rn) continue;
      const luas = s.tutup ? null : perluasPemilik(rec, rn.idx);
      rencana.push({ s, r: { idx: rn.idx }, rn, luas });
    }
  }

  // Tahap 1, membuang perintah teks lama dan mengganti gambar asli di isi halaman
  const bisa = rencana.filter((x) => x.luas);
  const asli = daftar.filter((s) => s.jenis === "gambar" && s.asli != null);
  let berhasil = new Set();
  if (bisa.length || asli.length) {
    const aliran = ambilAliran(page.node);
    const ops = aliran ? petakanOperator(aliran.teks, pencariXObjek(page.node)) : null;
    if (ops && rec.ops && ops.length === rec.ops.length && ops.gambar.length === rec.ops.gambar.length) {
      const gantiGambar = [];
      for (const s of asli) {
        const g = ops.gambar[s.asli];
        let teks = " ";
        if (!s.hapus) {
          const pekat = Math.max(0.05, Math.min(1, (s.kepekatan == null ? 100 : s.kepekatan) / 100));
          let nama = P.PDFName.of(g.nama);
          if (s.kunci) { const img = await ambilGambar(aset, s.kunci); if (img) nama = page.node.newXObject("Citra", img.ref); }
          const gs = pekat < 1 ? page.node.newExtGState("GS", page.node.context.obj({ Type: "ExtGState", ca: pekat, CA: pekat })) : null;
          teks = teksCitra(s, nama, gs, g.ctm);
        }
        gantiGambar.push({ awal: g.awal, akhir: g.akhir, teks });
        laporan.gambar = (laporan.gambar || 0) + 1;
      }
      const opSet = new Set(); bisa.forEach((x) => x.luas.ops.forEach((o) => opSet.add(o)));
      const buang = [...opSet].map((o) => {
        const op = Object.assign({}, ops[o]);
        op.lebar = rec.items.reduce((sum, it, n) => (rec.pemilik[n] === o ? sum + it.lebar : sum), 0);
        return op;
      });
      tulisUlangAliran(page, aliran, ops, buang, gantiGambar);
      bisa.forEach((x) => { berhasil.add(x); });
      const dibuang = new Set(); bisa.forEach((x) => x.luas.semua.forEach((i) => dibuang.add(i)));
      laporan.potonganDibuang = dibuang.size;
      asli.length = 0;
    }
  }
  // Cadangan bila isi halaman tidak bisa diurai ulang: gambar asli ditutup
  // kotak putih lalu digambar lagi di atasnya.
  for (const s of asli) {
    const g = rec.ops && rec.ops.gambar[s.asli];
    if (!g) continue;
    const [a, b, c, d, e, f] = g.ctm;
    page.drawSvgPath("M " + e + " " + (-f) + " L " + (e + a) + " " + (-(f + b)) + " L " + (e + a + c) + " " + (-(f + b + d)) + " L " + (e + c) + " " + (-(f + d)) + " Z",
                     { x: 0, y: 0, color: P.rgb(1, 1, 1) });
    if (s.hapus) continue;
    const img = s.kunci ? await ambilGambar(aset, s.kunci) : null;
    const nama = img ? page.node.newXObject("Citra", img.ref) : P.PDFName.of(g.nama);
    page.pushOperators(...operatorCitra(s, nama, null));
  }

  // Tahap 2, menulis ulang
  for (const x of rencana) {
    const { s, r } = x;
    const dx = s.dx || 0, dy = s.dy || 0;
    // Baris dari lapisan teks tak terlihat: tulisan yang tampak ada di gambar pindaian di bawahnya,
    // jadi gambar itu ditutup kotak berwarna latar sebelum tulisan baru digambar.
    const takTampak = r.idx.some((i) => rec.items[i].tersembunyi);
    if (berhasil.has(x)) {
      laporan.hapus.push(s.id);
      // Potongan yang ikut terbuang tetapi tidak berubah ditulis ulang di tempatnya.
      const kel = new Set(r.idx);
      for (const i of x.luas.semua) {
        if (kel.has(i)) continue;
        const it = rec.items[i];
        if (it.lapisanDari != null && kel.has(it.lapisanDari)) continue;   // lapisan digambar ulang bersama tulisan utamanya
        (it.tersembunyi ? gambarRunsTakTampak : gambarRuns)(page, fonts, [{ teks: it.str, g: rec.gaya[i] }], it.x, it.y, it.sudut, laporan);
      }
      if (takTampak) {
        laporan.pindaian = (laporan.pindaian || 0) + 1;
        if (x.rn) s.daftarBaris.forEach((k) => tutupKotak(page, rec, rec.baris[k].idx, 0));
        else tutupKotak(page, rec, r.idx, 0);
      }
    } else {
      laporan.tutup.push(s.id);
      if (x.rn) s.daftarBaris.forEach((k) => tutupKotak(page, rec, rec.baris[k].idx, 0));
      else tutupKotak(page, rec, r.idx, 0);
    }
    if (x.rn) { gambarRencana(page, fonts, x.rn, laporan); continue; }
    const geser = r.geser || 0;
    const x0 = r.it0.x + dx + r.it0.cos * geser, y0 = r.it0.y + dy + r.it0.sin * geser;
    // Lapisan (bayangan, tebal palsu) digambar lebih dulu dengan warna dan geseran masing-masing,
    // supaya tulisan baru tetap berlapis seperti aslinya.
    const no0 = rec.items.indexOf(r.it0);
    for (const L of lapisanUntuk(rec, [no0])) {
      const it = rec.items[L], warna = rec.gaya[L].warna;
      const runsL = r.runs.map((u) => ({ teks: u.teks, g: Object.assign({}, u.g, { warna }) }));
      gambarRuns(page, fonts, runsL, x0 + (it.x - r.it0.x), y0 + (it.y - r.it0.y), r.it0.sudut, laporan);
    }
    gambarRuns(page, fonts, r.runs, x0, y0, r.it0.sudut, laporan);
  }
  // Teks baru, gambar, dan bentuk digambar sesuai urutan dibuat.
  for (const s of daftar.slice().sort((a, b) => a.id - b.id)) {
    if (s.jenis === "gambar" || s.jenis === "bentuk") { await gambarObjek(page, s, aset); continue; }
    if (s.jenis === "anotasi") { buatAnotasi(page, s); continue; }
    if (s.jenis !== "bebas") continue;
    if (!String(s.teksBaru).trim()) continue;
    gambarRencana(page, fonts, rencanaBebas(s), laporan);
  }
  return laporan;
}

/* ---------- Anotasi PDF ----------
   Stabilo, coretan, dan catatan dibuat sebagai anotasi sungguhan lengkap
   dengan tampilannya (appearance stream), jadi terlihat sama di semua
   pembaca PDF dan tetap bisa dihapus atau dibalas di sana. */
function buatAnotasi(page, s) {
  const ctx = page.node.context;
  const f = (v) => String(Math.round(v * 1000) / 1000);
  const [r, g, b] = s.warna.map((v) => v / 255);
  let rect, isi, sumberDaya = {}, tambahan = {};
  if (s.tipe === "catatan") {
    const x = s.x, y = s.y, u = UKURAN_CATATAN;
    rect = [x, y, x + u, y + u];
    isi = [f(r), f(g), f(b), "rg 0.35 0.3 0.2 RG 0.8 w", f(x + 1), f(y + 1), f(u - 2), f(u - 2), "re B",
           "0.3 0.25 0.15 RG 1 w",
           f(x + 4), f(y + 12.5), "m", f(x + 14), f(y + 12.5), "l",
           f(x + 4), f(y + 9), "m", f(x + 14), f(y + 9), "l",
           f(x + 4), f(y + 5.5), "m", f(x + 10.5), f(y + 5.5), "l S"].join(" ");
    tambahan = { Name: "Comment", Open: false };
  } else {
    const xs = s.quads.flatMap((q) => [q[0], q[2], q[4], q[6]]), ys = s.quads.flatMap((q) => [q[1], q[3], q[5], q[7]]);
    rect = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1];
    if (s.tipe === "stabilo") {
      isi = "/GS0 gs " + [f(r), f(g), f(b)].join(" ") + " rg " + s.quads.map((q) =>
        [f(q[0]), f(q[1]), "m", f(q[2]), f(q[3]), "l", f(q[6]), f(q[7]), "l", f(q[4]), f(q[5]), "l h f"].join(" ")).join(" ");
      sumberDaya = { ExtGState: { GS0: { Type: "ExtGState", BM: "Multiply" } } };
    } else {
      // garis coret kira-kira di tengah tinggi huruf kecil
      isi = [f(r), f(g), f(b), "RG"].join(" ") + " " + s.quads.map((q) => {
        const t = 0.47, tinggi = Math.hypot(q[0] - q[4], q[1] - q[5]);
        const ax = q[4] + (q[0] - q[4]) * t, ay = q[5] + (q[1] - q[5]) * t, bx = q[6] + (q[2] - q[6]) * t, by = q[7] + (q[3] - q[7]) * t;
        return [f(Math.max(0.6, tinggi / 15)), "w", f(ax), f(ay), "m", f(bx), f(by), "l S"].join(" ");
      }).join(" ");
    }
    tambahan = { QuadPoints: s.quads.flat() };
  }
  const ap = ctx.flateStream(isi, { Type: "XObject", Subtype: "Form", FormType: 1, BBox: rect, Resources: sumberDaya });
  const dict = ctx.obj(Object.assign({
    Type: "Annot", Subtype: { stabilo: "Highlight", coret: "StrikeOut", catatan: "Text" }[s.tipe],
    Rect: rect, C: [r, g, b], F: 4, AP: { N: ctx.register(ap) }, P: page.ref
  }, tambahan));
  dict.set(P.PDFName.of("NM"), P.PDFString.of("bengkelpdf-" + Date.now().toString(36) + "-" + s.id));
  dict.set(P.PDFName.of("M"), P.PDFString.fromDate(new Date()));
  if (s.isi) dict.set(P.PDFName.of("Contents"), P.PDFHexString.fromText(s.isi));
  page.node.addAnnot(ctx.register(dict));
}

/* ---------- Gambar dan bentuk ---------- */
function adalahObjek(s) { return s.jenis === "gambar" || s.jenis === "bentuk" || s.jenis === "anotasi"; }
function adalahTandaTeks(s) { return s.jenis === "anotasi" && s.tipe !== "catatan"; }
const UKURAN_CATATAN = 18;
function adalahGaris(s) { return s.jenis === "bentuk" && (s.bentuk === "garis" || s.bentuk === "panah"); }

async function ambilGambar(aset, kunci) {
  if (aset.peta.has(kunci)) return aset.peta.get(kunci);
  const g = gudangGambar.get(kunci);
  if (!g) return null;
  const img = g.jenis === "jpg" ? await aset.doc.embedJpg(g.bytes) : await aset.doc.embedPng(g.bytes);
  aset.peta.set(kunci, img);
  return img;
}

/* Gambar digambar dalam bingkai setempat: titik (x, y), sudut, lebar dan
   tinggi kotak yang tampak. Bila dipotong, gambar utuh lebih besar dari
   kotaknya dan sisanya dipangkas dengan clip. */
function susunCitra(s) {
  const p = s.potong || { ki: 0, ka: 0, at: 0, bw: 0 };
  const c = Math.cos(s.sudut || 0), n = Math.sin(s.sudut || 0);
  const W = s.w / Math.max(0.05, 1 - p.ki - p.ka), H = s.h / Math.max(0.05, 1 - p.at - p.bw);
  return { bingkai: [c, n, -n, c, s.x, s.y], potong: p.ki || p.ka || p.at || p.bw,
           citra: [W, 0, 0, H, -p.ki * W, -p.bw * H] };
}
function operatorCitra(s, nama, gs) {
  const k = susunCitra(s);
  const ops = [P.pushGraphicsState(), P.concatTransformationMatrix(...k.bingkai)];
  if (k.potong) ops.push(P.rectangle(0, 0, s.w, s.h), P.clip(), P.endPath());
  if (gs) ops.push(P.setGraphicsState(gs));
  ops.push(P.concatTransformationMatrix(...k.citra), P.drawObject(nama), P.popGraphicsState());
  return ops;
}
// Versi teks untuk disisipkan di isi halaman, menggantikan "/Nama Do" aslinya.
// ctm adalah matriks saat Do semula, jadi dibalik lebih dulu.
function teksCitra(s, nama, gs, ctm) {
  const f = (v) => String(Math.round(v * 10000) / 10000);
  const [a, b, c, d, e, g] = ctm, det = a * d - b * c;
  const balik = [d / det, -b / det, -c / det, a / det, (c * g - d * e) / det, (b * e - a * g) / det];
  const k = susunCitra(s);
  let t = " q " + balik.map(f).join(" ") + " cm " + k.bingkai.map(f).join(" ") + " cm";
  if (k.potong) t += " 0 0 " + f(s.w) + " " + f(s.h) + " re W n";
  if (gs) t += " " + gs.toString() + " gs";
  return t + " " + k.citra.map(f).join(" ") + " cm " + nama.toString() + " Do Q ";
}

async function gambarObjek(page, s, aset) {
  const pekat = Math.max(0.05, Math.min(1, (s.kepekatan == null ? 100 : s.kepekatan) / 100));
  const putar = P.degrees((s.sudut || 0) * 180 / Math.PI);
  if (s.jenis === "gambar") {
    if (s.asli != null) return;   // gambar asli diolah di dalam isi halaman
    const img = await ambilGambar(aset, s.kunci);
    if (!img) return;
    const nama = page.node.newXObject("Citra", img.ref);
    const gs = pekat < 1 ? page.node.newExtGState("GS", page.node.context.obj({ Type: "ExtGState", ca: pekat, CA: pekat })) : null;
    page.pushOperators(...operatorCitra(s, nama, gs));
    return;
  }
  if (adalahGaris(s)) {
    const tebal = Math.max(0.3, s.tebal || 0);
    const warna = keRgb(s.warnaTepi);
    let ex = s.x2, ey = s.y2;
    if (s.bentuk === "panah") {
      const a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
      const panjang = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
      const pj = Math.min(Math.max(8, tebal * 4.5), panjang * 0.6), lb = pj * 0.45;
      const bx = s.x2 - Math.cos(a) * pj, by = s.y2 - Math.sin(a) * pj;
      const k1 = [bx - Math.sin(a) * lb, by + Math.cos(a) * lb], k2 = [bx + Math.sin(a) * lb, by - Math.cos(a) * lb];
      // drawSvgPath membalik sumbu y, jadi koordinat y ditulis negatif
      page.drawSvgPath("M " + s.x2 + " " + (-s.y2) + " L " + k1[0] + " " + (-k1[1]) + " L " + k2[0] + " " + (-k2[1]) + " Z",
                       { x: 0, y: 0, color: warna, opacity: pekat });
      ex = bx + Math.cos(a) * Math.min(1, pj * 0.2); ey = by + Math.sin(a) * Math.min(1, pj * 0.2);
    }
    page.drawLine({ start: { x: s.x1, y: s.y1 }, end: { x: ex, y: ey }, thickness: tebal, color: warna, opacity: pekat });
    return;
  }
  const o = { rotate: putar, opacity: pekat, borderOpacity: pekat, borderWidth: s.tebal > 0 ? s.tebal : 0 };
  if (s.isi) o.color = keRgb(s.warnaIsi);
  if (s.tebal > 0) o.borderColor = keRgb(s.warnaTepi);
  if (!o.color && !o.borderColor) return;
  if (s.bentuk === "kotak") {
    page.drawRectangle(Object.assign(o, { x: s.x, y: s.y, width: s.w, height: s.h }));
  } else {
    const c = Math.cos(s.sudut || 0), n = Math.sin(s.sudut || 0);
    page.drawEllipse(Object.assign(o, { x: s.x + c * s.w / 2 - n * s.h / 2, y: s.y + n * s.w / 2 + c * s.h / 2,
                                        xScale: s.w / 2, yScale: s.h / 2 }));
  }
}

// Sudut-sudut objek di ruang PDF. Kotak, elips, dan gambar memakai kerangka
// yang tegak di layar: (x, y) sudut kiri bawah, w ke kanan, h ke atas.
function sudutObjek(s) {
  if (s.jenis === "anotasi") {
    if (s.tipe === "catatan") return [[s.x, s.y], [s.x + UKURAN_CATATAN, s.y], [s.x + UKURAN_CATATAN, s.y + UKURAN_CATATAN], [s.x, s.y + UKURAN_CATATAN]];
    return s.quads.flatMap((q) => [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]]);
  }
  if (adalahGaris(s)) {
    const pad = Math.max(5, (s.tebal || 1) * 2.5);
    return [[Math.min(s.x1, s.x2) - pad, Math.min(s.y1, s.y2) - pad], [Math.max(s.x1, s.x2) + pad, Math.max(s.y1, s.y2) + pad]];
  }
  const c = Math.cos(s.sudut || 0), n = Math.sin(s.sudut || 0);
  const t = (a, b) => [s.x + c * a - n * b, s.y + n * a + c * b];
  return [t(0, 0), t(s.w, 0), t(s.w, s.h), t(0, s.h)];
}

function ubahUkuran(s, a, dX, dY, ujung) {
  if (ujung === "lebar") {
    // lebar bungkus teks baru, diukur searah tulisan
    const c = Math.cos(a.sudut || 0), n = Math.sin(a.sudut || 0);
    const awal = a.lebarBungkus || rencanaBebas(a).kanan;
    s.lebarBungkus = Math.max(20, awal + dX * c + dY * n);
    return;
  }
  if (ujung === "1") { s.x1 = a.x1 + dX; s.y1 = a.y1 + dY; return; }
  if (ujung === "2") { s.x2 = a.x2 + dX; s.y2 = a.y2 + dY; return; }
  const c = Math.cos(a.sudut || 0), n = Math.sin(a.sudut || 0);
  const ds = dX * c + dY * n, dt = -dX * n + dY * c;
  const w = Math.max(4, a.w + ds);
  const h = s.jenis === "gambar" ? w * a.h / a.w : Math.max(4, a.h - dt);
  // sudut kiri atas tetap di tempat
  const atasX = a.x - n * a.h, atasY = a.y + c * a.h;
  s.w = w; s.h = h; s.x = atasX + n * h; s.y = atasY - c * h;
}

// Titik PDF dan arah kanan layar pada titik layar (dalam piksel panggung)
function titikLayar(sx, sy) {
  const v = tampil.viewport;
  const pt = v.convertToPdfPoint(sx, sy), kanan = v.convertToPdfPoint(sx + 10, sy);
  return { pt, sudut: Math.atan2(kanan[1] - pt[1], kanan[0] - pt[0]) };
}

// Gaya huruf yang akan dipakai menulis ulang di halaman-halaman ini
function kunciDibutuhkan(urutHal) {
  const k = new Set();
  for (const s of suntingan) {
    if (!urutHal.includes(s.hal)) continue;
    if (s.gaya) k.add(kunciHuruf(s.gaya));
    const rec = halaman[s.hal - 1];
    for (const bk of barisMilik(s)) rec.baris[bk].idx.forEach((i) => { if (rec.gaya) k.add(kunciHuruf(rec.gaya[i])); });
  }
  return [...k];
}
function barisMilik(s) {
  if (s.jenis === "ubah") return [s.baris];
  if (s.jenis === "paragraf") return s.daftarBaris;
  return [];
}

async function susunDokumen(hanyaHalaman) {
  const urutHal = hanyaHalaman ? [hanyaHalaman] : halaman.map((h) => h.no);
  for (const no of urutHal) if (suntingan.some((s) => s.hal === no)) await siapkanGaya(halaman[no - 1]);
  let doc, pages;
  if (hanyaHalaman) {
    doc = await P.PDFDocument.create();
    const [p] = await doc.copyPages(dokSumber, [hanyaHalaman - 1]);
    doc.addPage(p); pages = { [hanyaHalaman]: p };
  } else {
    doc = await P.PDFDocument.load(bytesAsli.slice(0), { updateMetadata: false });
    pages = {}; doc.getPages().forEach((p, i) => { pages[i + 1] = p; });
  }
  const perlu = kunciDibutuhkan(urutHal);
  await siapkanTanam(perlu);
  const fonts = await muatHuruf(doc, perlu);
  const aset = { doc, peta: new Map() };
  const laporan = { hapus: [], tutup: [], perHal: {}, buang: "", pindaian: 0 };
  for (const no of urutHal) {
    const daftar = suntingan.filter((s) => s.hal === no);
    if (!daftar.length) continue;
    const l = await terapkanHalaman(pages[no], halaman[no - 1], daftar, fonts, aset);
    laporan.hapus.push(...l.hapus); laporan.tutup.push(...l.tutup);
    laporan.perHal[no] = l.potonganDibuang; laporan.buang += l.buang; laporan.pindaian += l.pindaian || 0;
  }
  const bytes = await doc.save({ useObjectStreams: !hanyaHalaman, updateFieldAppearances: false });
  return { bytes, laporan };
}

/* ================================================================
   7. Pratinjau dan penanda di layar
   ================================================================ */
async function tampilkanHalaman(no) {
  halKini = no;
  tutupPenyunting();
  await siapkanGaya(halaman[no - 1]);
  perbaruiNav();
  await gambarPratinjau();
}

function jadwalkanPratinjau() {
  clearTimeout(tundaPratinjau);
  tundaPratinjau = setTimeout(gambarPratinjau, 220);
}

async function gambarPratinjau() {
  const t = ++tiketPratinjau;
  const rec = halaman[halKini - 1];
  let data;
  if (suntingan.some((s) => s.hal === halKini)) {
    try { data = (await susunDokumen(halKini)).bytes; }
    catch (e) { console.error(e); data = null; }
  }
  let js = null, hal;
  if (data) { js = await pdfjsLib.getDocument({ data, isEvalSupported: false }).promise; hal = await js.getPage(1); }
  else hal = await dokJs.getPage(halKini);
  if (t !== tiketPratinjau) { if (js) js.destroy(); return; }
  // Pas lebar: halaman selebar wadahnya (dikurangi sela tepi), lalu dikali tingkat perbesaran pilihan pengguna.
  const lebarPas = Math.max(240, panggung.parentElement.clientWidth - 6);
  const lebarWadah = Math.round(lebarPas * perbesar);
  const vp1 = hal.getViewport({ scale: 1 });
  const skala = lebarWadah / vp1.width;
  // Ketajaman mengikuti layar, tetapi kanvas dibatasi sekitar 6000 piksel lebarnya supaya tidak kehabisan memori.
  const rapat = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, 6000 / lebarWadah));
  const vp = hal.getViewport({ scale: skala * rapat });
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.ceil(vp.width); kanvas.height = Math.ceil(vp.height);
  const c = kanvas.getContext("2d");
  c.fillStyle = "#fff"; c.fillRect(0, 0, kanvas.width, kanvas.height);
  await hal.render({ canvasContext: c, viewport: vp }).promise;
  if (js) js.destroy();
  if (t !== tiketPratinjau) return;
  tampil = { viewport: hal.getViewport({ scale: skala }), lebar: lebarWadah };
  panggung.style.width = lebarWadah + "px";
  const fokus = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("tanda")
    ? document.activeElement.dataset.id : null;
  [...panggung.querySelectorAll("canvas,.tanda")].forEach((n) => n.remove());
  panggung.prepend(kanvas);
  pasangTanda();
  if (fokus) { const d = panggung.querySelector('.tanda[data-id="' + fokus + '"]'); if (d) d.focus({ preventScroll: true }); }
  if (terpilih) letakkanPenyunting();
  letakkanKetik();
}

// Kotak layar dari sudut-sudut di ruang PDF
function kotakLayar(titik) {
  const v = tampil.viewport;
  const pts = titik.map((p) => v.convertToViewportPoint(p[0], p[1]));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

function sudutSuntingan(s) {
  const rec = halaman[s.hal - 1];
  if (adalahObjek(s)) return sudutObjek(s);
  if (s.jenis === "bebas") {
    const rn = rencanaBebas(s);
    return sudutRencana(rn, 0, Math.max(8, rn.kanan), 0);
  }
  if (s.jenis === "paragraf") {
    const rn = rencanaParagraf(rec, s, true);
    return sudutRencana(rn, rn.kiri, rn.kanan, geoBaris(rec, s.daftarBaris[0]).mel);
  }
  const baris = rec.baris[s.baris];
  const r = rencanaUbah(rec, s);
  const it0 = rec.items[baris.idx[0]], itZ = rec.items[baris.idx[baris.idx.length - 1]];
  let mulai = 0, panjang = (itZ.sepanjang + itZ.lebar) - it0.sepanjang;
  const ukuran = Math.max(...baris.idx.map((i) => rec.items[i].ukuran));
  const awal = Object.assign({}, it0, { ukuran });
  if (r) {
    const geser = r.it0.sepanjang - it0.sepanjang + (r.geser || 0);
    mulai = Math.min(0, geser);
    panjang = Math.max(panjang, geser + r.lebarBaru) - mulai;
    awal.x += (s.dx || 0) + it0.cos * mulai; awal.y += (s.dy || 0) + it0.sin * mulai;
  }
  return sudutKotak(awal, Math.max(panjang, 6));
}

function pasangTanda() {
  suntingan.filter((s) => s.hal === halKini).forEach((s) => {
    const k = kotakLayar(sudutSuntingan(s));
    const d = document.createElement("div");
    d.className = "tanda" + (s.id === terpilih ? " terpilih" : "") + (s.tutup ? " tutup" : "") + (adalahObjek(s) ? " objek" : "") +
                  (s.jenis === "anotasi" ? " anotasi " + s.tipe : "");
    if (adalahTandaTeks(s)) { const pil = document.createElement("span"); pil.className = "pil"; pil.title = namaObjek(s); d.appendChild(pil); }
    d.tabIndex = 0;
    d.dataset.id = s.id;
    d.setAttribute("aria-label", "Suntingan " + s.id + ": " + (adalahObjek(s) ? namaObjek(s) : (s.teksBaru || "dihapus")));
    if ((adalahObjek(s) && s.jenis !== "anotasi") || s.jenis === "bebas") {
      (s.jenis === "bebas" ? ["lebar"] : adalahGaris(s) ? ["1", "2"] : ["sudut"]).forEach((u) => {
        const h = document.createElement("span");
        h.className = "pegangan"; h.dataset.ujung = u;
        h.setAttribute("aria-hidden", "true");
        d.appendChild(h);
        pasangPegangan(h, d, s, u);
      });
    }
    letakkanTanda(d, s);
    pasangGeser(d, s);
    panggung.appendChild(d);
  });
}

// Mengatur letak kotak penanda dan pegangannya sesuai keadaan suntingan
function letakkanTanda(d, s) {
  const k = kotakLayar(sudutSuntingan(s));
  Object.assign(d.style, { left: k.x - 2 + "px", top: k.y - 2 + "px", width: k.w + 4 + "px", height: k.h + 4 + "px" });
  d.querySelectorAll(".pegangan").forEach((h) => {
    let px, py;
    if (h.dataset.ujung === "sudut") { px = k.w + 4; py = k.h + 4; }
    else if (h.dataset.ujung === "lebar") { px = k.w + 4; py = (k.h + 4) / 2; }
    else {
      const t = tampil.viewport.convertToViewportPoint(h.dataset.ujung === "1" ? s.x1 : s.x2, h.dataset.ujung === "1" ? s.y1 : s.y2);
      px = t[0] - (k.x - 2); py = t[1] - (k.y - 2);
    }
    h.style.left = px + "px"; h.style.top = py + "px";
  });
}

function salinan(s) { return JSON.parse(JSON.stringify(s)); }

// Pegangan untuk mengubah ukuran (sudut kanan bawah) atau ujung garis
function pasangPegangan(h, d, s, ujung) {
  let mulai = null;
  h.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); e.preventDefault();
    mulai = { x: e.clientX, y: e.clientY, awal: salinan(s), gerak: false };
    h.setPointerCapture(e.pointerId);
  });
  h.addEventListener("pointermove", (e) => {
    if (!mulai) return;
    if (!mulai.gerak && Math.hypot(e.clientX - mulai.x, e.clientY - mulai.y) < 2) return;
    if (!mulai.gerak) { catatRiwayat(); mulai.gerak = true; }
    const v = tampil.viewport, a = v.convertToPdfPoint(mulai.x, mulai.y), b = v.convertToPdfPoint(e.clientX, e.clientY);
    ubahUkuran(s, mulai.awal, b[0] - a[0], b[1] - a[1], ujung);
    letakkanTanda(d, s);
    if (ketikUntuk === s.id) letakkanKetik();
  });
  const lepas = (e) => {
    if (!mulai) return;
    e.stopPropagation();
    const gerak = mulai.gerak; mulai = null;
    if (gerak) { jadwalkanPratinjau(); gambarDaftar(); if (terpilih === s.id) letakkanPenyunting(); }
  };
  h.addEventListener("pointerup", lepas);
  h.addEventListener("pointercancel", () => { mulai = null; });
}

/* ---------- Klik pada halaman ---------- */
function titikPdf(e) {
  const kotak = panggung.getBoundingClientRect();
  return tampil.viewport.convertToPdfPoint(e.clientX - kotak.left, e.clientY - kotak.top);
}
function barisDi(rec, pt) {
  let juara = -1, luas = Infinity;
  rec.baris.forEach((b, k) => {
    const it0 = rec.items[b.idx[0]], itZ = rec.items[b.idx[b.idx.length - 1]];
    const ukuran = Math.max(...b.idx.map((i) => rec.items[i].ukuran));
    const dx = pt[0] - it0.x, dy = pt[1] - it0.y;
    const sep = dx * it0.cos + dy * it0.sin, mel = -dx * it0.sin + dy * it0.cos;
    const panjang = (itZ.sepanjang + itZ.lebar) - it0.sepanjang;
    if (sep >= -3 && sep <= panjang + 3 && mel >= -0.3 * ukuran && mel <= 1.05 * ukuran && panjang * ukuran < luas) {
      juara = k; luas = panjang * ukuran;
    }
  });
  return juara;
}

// Gambar asli di bawah titik klik. Gambar yang menutupi sebagian besar
// halaman (hasil pindaian, latar) dan gambar terbalik dilewati.
function gambarDi(rec, pt) {
  if (!rec.ops || !rec.ops.gambar || !rec.pemilik) return -1;
  const luasHal = rec.halLebar * rec.halLebar * 1.4;
  let juara = -1, luas = Infinity;
  rec.ops.gambar.forEach((g, i) => {
    const [a, b, c, d, e, f] = g.ctm, det = a * d - b * c;
    if (det <= 0 || det > luasHal * 0.6) return;
    if (suntingan.some((s) => s.hal === rec.no && s.asli === i)) return;
    const x = pt[0] - e, y = pt[1] - f;
    const u = (d * x - c * y) / det, v = (a * y - b * x) / det;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1 && det < luas) { juara = i; luas = det; }
  });
  return juara;
}
function sudutGambarAsli(g) {
  const [a, b, c, d, e, f] = g.ctm;
  return [[e, f], [e + a, f + b], [e + a + c, f + b + d], [e + c, f + d]];
}

const sorot = document.createElement("div");
sorot.className = "sorot";
panggung.addEventListener("mousemove", (e) => {
  if (!tampil || mode || e.target.closest(".tanda")) { sorot.remove(); return; }
  const rec = halaman[halKini - 1];
  const k = barisDi(rec, titikPdf(e));
  if (k < 0) {
    const gi = gambarDi(rec, titikPdf(e));
    if (gi < 0) { sorot.remove(); return; }
    const kk = kotakLayar(sudutGambarAsli(rec.ops.gambar[gi]));
    Object.assign(sorot.style, { left: kk.x - 2 + "px", top: kk.y - 2 + "px", width: kk.w + 4 + "px", height: kk.h + 4 + "px" });
    if (!sorot.isConnected) panggung.appendChild(sorot);
    return;
  }
  if (suntingan.some((s) => s.hal === halKini && barisMilik(s).includes(k))) { sorot.remove(); return; }
  const b = rec.baris[k], it0 = rec.items[b.idx[0]], itZ = rec.items[b.idx[b.idx.length - 1]];
  const ukuran = Math.max(...b.idx.map((i) => rec.items[i].ukuran));
  const kk = kotakLayar(sudutKotak(Object.assign({}, it0, { ukuran }), (itZ.sepanjang + itZ.lebar) - it0.sepanjang));
  Object.assign(sorot.style, { left: kk.x - 2 + "px", top: kk.y - 2 + "px", width: kk.w + 4 + "px", height: kk.h + 4 + "px" });
  if (!sorot.isConnected) panggung.appendChild(sorot);
});
panggung.addEventListener("mouseleave", () => sorot.remove());

panggung.addEventListener("click", (e) => {
  if (baruSajaDibuat) { baruSajaDibuat = false; return; }
  if (!tampil || e.target.closest(".tanda") || (mode && mode !== "teks" && mode !== "catatan")) return;
  const rec = halaman[halKini - 1];
  const pt = titikPdf(e);
  if (mode === "catatan") {
    catatRiwayat();
    nomorUrut++;
    suntingan.push({ id: nomorUrut, jenis: "anotasi", tipe: "catatan", hal: halKini, x: pt[0], y: pt[1] - UKURAN_CATATAN,
                     warna: [255, 205, 40], isi: "" });
    aturMode(null);
    bukaPenyunting(nomorUrut);
    jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
    setTimeout(() => el("isiAnotasi").focus(), 50);
    return;
  }
  if (mode === "teks") {
    catatRiwayat();
    nomorUrut++;
    const g = { keluarga: "sans", tebal: false, miring: false, garis: false, ukuran: 11, warna: [0, 0, 0] };
    // arah tegak di layar, supaya teks baru tetap terbaca lurus pada halaman berputar
    const kotak = panggung.getBoundingClientRect();
    const kanan = tampil.viewport.convertToPdfPoint(e.clientX - kotak.left + 10, e.clientY - kotak.top);
    const sudut = Math.atan2(kanan[1] - pt[1], kanan[0] - pt[0]);
    const s = { id: nomorUrut, jenis: "bebas", hal: halKini, teksLama: "", teksBaru: "",
                x: pt[0] + 4 * Math.sin(sudut), y: pt[1] - 4 * Math.cos(sudut), sudut, gaya: g };
    suntingan.push(s);
    aturMode(null);
    bukaPenyunting(s.id);
    jadwalkanPratinjau(); gambarDaftar();
    return;
  }
  const k = barisDi(rec, pt);
  if (k < 0) {
    const gi = gambarDi(rec, pt);
    if (gi < 0) { tutupPenyunting(); return; }
    // Gambar asli dijadikan objek yang bisa digeser, diubah ukurannya, diputar, diganti, atau dihapus.
    const [a, b, c, d, e2, f] = rec.ops.gambar[gi].ctm;
    catatRiwayat();
    nomorUrut++;
    suntingan.push({ id: nomorUrut, jenis: "gambar", hal: halKini, asli: gi, kunci: null, nama: "",
                     x: e2, y: f, w: Math.hypot(a, b), h: Math.hypot(c, d), sudut: Math.atan2(b, a), kepekatan: 100 });
    sorot.remove();
    bukaPenyunting(nomorUrut);
    jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
    return;
  }
  const klik = { x: e.clientX, y: e.clientY };
  const ada = suntingan.find((s) => s.hal === halKini && barisMilik(s).includes(k));
  if (ada) { bukaPenyunting(ada.id, klik); return; }
  catatRiwayat();
  nomorUrut++;
  const b = rec.baris[k];
  suntingan.push({ id: nomorUrut, jenis: "ubah", hal: halKini, baris: k, teksLama: b.teks, teksBaru: b.teks,
                   gaya: null, dx: 0, dy: 0, tutup: !rec.pemilik });
  sorot.remove();
  bukaPenyunting(nomorUrut, klik);
  gambarDaftar(); perbaruiNav();
});

/* ---------- Menggeser suntingan ---------- */
function pasangGeser(d, s) {
  let mulai = null;
  d.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    mulai = { x: e.clientX, y: e.clientY, awal: salinan(s), gerak: false };
    d.setPointerCapture(e.pointerId);
  });
  d.addEventListener("pointermove", (e) => {
    if (!mulai) return;
    const ddx = e.clientX - mulai.x, ddy = e.clientY - mulai.y;
    if (!mulai.gerak && Math.hypot(ddx, ddy) < 4) return;
    if (!mulai.gerak) { catatRiwayat(); mulai.gerak = true; }
    d.style.transform = "translate(" + ddx + "px," + ddy + "px)";
  });
  const lepas = (e) => {
    if (!mulai) return;
    const m = mulai; mulai = null;
    if (!m.gerak) { bukaPenyunting(s.id); return; }
    const a = tampil.viewport.convertToPdfPoint(m.x, m.y), b = tampil.viewport.convertToPdfPoint(e.clientX, e.clientY);
    geserSuntingan(s, b[0] - a[0], b[1] - a[1], m.awal);
    d.style.transform = "";
    letakkanTanda(d, s);
  };
  d.addEventListener("pointerup", lepas);
  d.addEventListener("pointercancel", () => { mulai = null; d.style.transform = ""; });
  d.addEventListener("keydown", (e) => {
    const langkah = e.shiftKey ? 10 : 1;
    const layar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (layar) {
      e.preventDefault(); catatRiwayat();
      // arah di layar diubah ke ruang PDF, supaya benar juga pada halaman berputar
      const v = tampil.viewport, a = v.convertToPdfPoint(0, 0), b = v.convertToPdfPoint(layar[0], layar[1]);
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      geserSuntingan(s, (b[0] - a[0]) / n * langkah, (b[1] - a[1]) / n * langkah, salinan(s));
      letakkanTanda(d, s);
      return;
    }
    if (e.key === "Enter") { e.preventDefault(); bukaPenyunting(s.id); }
    if (e.key === "Delete") { e.preventDefault(); kembalikan(s.id); }
  });
}
function geserSuntingan(s, ddx, ddy, a) {
  if (adalahTandaTeks(s)) return;
  if (s.jenis === "ubah") { s.dx = (a.dx || 0) + ddx; s.dy = (a.dy || 0) + ddy; }
  else if (adalahGaris(s)) { s.x1 = a.x1 + ddx; s.y1 = a.y1 + ddy; s.x2 = a.x2 + ddx; s.y2 = a.y2 + ddy; }
  else { s.x = a.x + ddx; s.y = a.y + ddy; }
  jadwalkanPratinjau(); gambarDaftar();
  if (terpilih === s.id) letakkanPenyunting();
}

/* ---------- Stabilo dan coret: memilih rentang tulisan ----------
   Rentang diukur per baris. Baris pertama dimulai dari titik awal seret,
   baris terakhir berakhir di titik akhir, baris di antaranya diambil utuh.
   Ujungnya dijepret ke batas huruf terdekat. */
function batasHuruf(rec, k) {
  const b = rec.baris[k], hasil = [];
  b.bagian.forEach((g) => {
    if (g.idx < 0) return;
    const it = rec.items[g.idx], str = it.str, n = str.length;
    if (!n) return;
    // lebar tiap huruf menurut metrik huruf pengganti, lalu diskalakan ke lebar potongan;
    // kelebihan pada teks rata kiri-kanan dibagikan ke spasi
    const gy = rec.gaya && rec.gaya[g.idx];
    let w = [];
    try { w = [...str].map((ch) => (gy ? lebarTeks(ch, gy, it.ukuran) : 1)); } catch (e) { w = [...str].map(() => 1); }
    if (w.length !== n) w = Array.from({ length: n }, () => 1);
    const jumlah = w.reduce((a, b) => a + b, 0) || n;
    const spasi = [...str].filter((ch) => ch === " ").length;
    const lebih = it.lebar - jumlah;
    const f = spasi && lebih > 0 && gy ? 1 : it.lebar / jumlah;
    let jalan = it.sepanjang;
    hasil.push({ sep: jalan, i: g.awal });
    for (let j = 0; j < n; j++) {
      jalan += w[j] * f + (f === 1 && str[j] === " " ? lebih / spasi : 0);
      hasil.push({ sep: jalan, i: g.awal + j + 1 });
    }
  });
  return hasil;
}
function rentangTulisan(rec, p0, p1) {
  const geo = rec.baris.map((b, k) => {
    const it0 = rec.items[b.idx[0]], itZ = rec.items[b.idx[b.idx.length - 1]];
    const u = Math.max(...b.idx.map((i) => rec.items[i].ukuran));
    return { k, it0, u, mel: it0.melintang, kiri: it0.sepanjang, kanan: itZ.sepanjang + itZ.lebar };
  });
  const dalam = (g, p) => {
    const sep = p[0] * g.it0.cos + p[1] * g.it0.sin, mel = -p[0] * g.it0.sin + p[1] * g.it0.cos;
    return { sep, mel, kena: mel >= g.mel - 0.3 * g.u && mel <= g.mel + 1.05 * g.u && sep >= g.kiri - 3 && sep <= g.kanan + 3 };
  };
  const k0 = barisDi(rec, p0), k1 = barisDi(rec, p1);
  if (k0 < 0 && k1 < 0) return [];
  const a = geo[k0 >= 0 ? k0 : k1], z = geo[k1 >= 0 ? k1 : k0];
  const ref = a.it0;
  // urut dari atas ke bawah menurut arah tulisan baris awal
  let atas = { g: a, p: k0 >= 0 ? p0 : p1 }, bawah = { g: z, p: k1 >= 0 ? p1 : p0 };
  if (a.mel < z.mel || (a.k === z.k && dalam(a, p0).sep > dalam(a, p1).sep)) { const t = atas; atas = bawah; bawah = t; }
  const kolomKiri = Math.min(atas.g.kiri, bawah.g.kiri), kolomKanan = Math.max(atas.g.kanan, bawah.g.kanan);
  const pilih = geo.filter((g) => Math.abs(g.it0.sudut - ref.sudut) < 0.03 && g.mel <= atas.g.mel + 0.1 && g.mel >= bawah.g.mel - 0.1 &&
    Math.min(g.kanan, kolomKanan) - Math.max(g.kiri, kolomKiri) > 0.5 * (g.kanan - g.kiri));
  pilih.sort((p, q) => q.mel - p.mel || p.kiri - q.kiri);
  const klik = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 3;
  return pilih.map((g) => {
    const bt = batasHuruf(rec, g.k);
    if (!bt.length) return null;
    const dekat = (sep) => bt.reduce((m, x) => (Math.abs(x.sep - sep) < Math.abs(m.sep - sep) ? x : m), bt[0]);
    let m = bt[0], z2 = bt[bt.length - 1];
    if (!klik) {
      if (g.k === atas.g.k) m = dekat(dalam(g, atas.p).sep);
      if (g.k === bawah.g.k) z2 = dekat(dalam(g, bawah.p).sep);
    }
    if (z2.sep - m.sep < 0.5) return null;
    const c = g.it0.cos, n = g.it0.sin, bwh = g.mel - 0.22 * g.u, ats = g.mel + 0.88 * g.u;
    const t = (sp, ml) => [sp * c - ml * n, sp * n + ml * c];
    // urutan QuadPoints: kiri atas, kanan atas, kiri bawah, kanan bawah
    const q = [...t(m.sep, ats), ...t(z2.sep, ats), ...t(m.sep, bwh), ...t(z2.sep, bwh)];
    return { q, teks: rec.baris[g.k].teks.slice(m.i, z2.i) };
  }).filter(Boolean);
}

let tarikTanda = null;
panggung.addEventListener("pointerdown", (e) => {
  if (!tampil || (mode !== "stabilo" && mode !== "coret") || e.target.closest(".tanda") || e.button > 0) return;
  e.preventDefault();
  tarikTanda = { p0: titikPdf(e), lapis: [] };
  panggung.setPointerCapture(e.pointerId);
});
function gambarTarikTanda(e) {
  const t = tarikTanda;
  t.lapis.forEach((d) => d.remove()); t.lapis = [];
  t.hasil = rentangTulisan(halaman[halKini - 1], t.p0, titikPdf(e));
  t.hasil.forEach((r) => {
    const k = kotakLayar([[r.q[0], r.q[1]], [r.q[2], r.q[3]], [r.q[4], r.q[5]], [r.q[6], r.q[7]]]);
    const d = document.createElement("div"); d.className = "sorot-rentang";
    Object.assign(d.style, { left: k.x + "px", top: k.y + "px", width: k.w + "px", height: k.h + "px" });
    panggung.appendChild(d); t.lapis.push(d);
  });
}
panggung.addEventListener("pointermove", (e) => { if (tarikTanda) gambarTarikTanda(e); });
function selesaiTanda(e) {
  if (!tarikTanda) return;
  if (e.type !== "pointercancel") gambarTarikTanda(e);
  const t = tarikTanda; tarikTanda = null;
  t.lapis.forEach((d) => d.remove());
  if (e.type === "pointercancel") return;
  if (!t.hasil.length) { el("petunjukMode").textContent = "Tidak ada tulisan di situ. " + PETUNJUK_MODE[mode]; return; }
  catatRiwayat();
  nomorUrut++;
  const stabilo = mode === "stabilo";
  suntingan.push({ id: nomorUrut, jenis: "anotasi", tipe: mode, hal: halKini, quads: t.hasil.map((r) => r.q),
                   teks: t.hasil.map((r) => r.teks).join(" "), warna: stabilo ? [255, 225, 0] : [220, 30, 30], isi: "" });
  baruSajaDibuat = true;
  setTimeout(() => { baruSajaDibuat = false; }, 400);
  aturMode(null);
  bukaPenyunting(nomorUrut);
  jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
}
panggung.addEventListener("pointerup", selesaiTanda);
panggung.addEventListener("pointercancel", selesaiTanda);

/* ---------- Menggambar bentuk dengan menyeret ---------- */
let tarikBentuk = null, baruSajaDibuat = false;
const NAMA_BENTUK = { kotak: "Kotak", elips: "Elips", garis: "Garis", panah: "Panah" };
const NAMA_ANOTASI = { stabilo: "Stabilo", coret: "Coretan", catatan: "Catatan" };
function namaObjek(s) {
  if (s.jenis === "anotasi") return NAMA_ANOTASI[s.tipe] + (s.teks ? ": " + potongTeks(s.teks, 60) : s.isi ? ": " + potongTeks(s.isi, 60) : "");
  if (s.jenis === "gambar" && s.asli != null) return s.hapus ? "Gambar asli dihapus" : s.kunci ? "Gambar asli diganti " + s.nama : "Gambar asli";
  return s.jenis === "gambar" ? "Gambar" + (s.nama ? " " + s.nama : "") : NAMA_BENTUK[s.bentuk];
}

function posisiPanggung(e) {
  const r = panggung.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}
const MODE_ANOTASI = new Set(["stabilo", "coret", "catatan"]);
panggung.addEventListener("pointerdown", (e) => {
  if (!tampil || !mode || mode === "teks" || MODE_ANOTASI.has(mode) || e.target.closest(".tanda") || e.button > 0) return;
  e.preventDefault();
  const [x, y] = posisiPanggung(e);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "draf-svg");
  Object.assign(svg.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", overflow: "visible" });
  const bentuk = document.createElementNS(ns, mode === "elips" ? "ellipse" : mode === "kotak" ? "rect" : "line");
  bentuk.setAttribute("fill", "rgba(184,137,58,.08)"); bentuk.setAttribute("stroke", "#b8893a");
  bentuk.setAttribute("stroke-width", "1.5"); bentuk.setAttribute("stroke-dasharray", "5 4");
  svg.appendChild(bentuk); panggung.appendChild(svg);
  tarikBentuk = { x0: x, y0: y, x1: x, y1: y, svg, bentuk };
  panggung.setPointerCapture(e.pointerId);
});
panggung.addEventListener("pointermove", (e) => {
  if (!tarikBentuk) return;
  const t = tarikBentuk;
  [t.x1, t.y1] = posisiPanggung(e);
  const kiri = Math.min(t.x0, t.x1), atas = Math.min(t.y0, t.y1), w = Math.abs(t.x1 - t.x0), h = Math.abs(t.y1 - t.y0);
  const b = t.bentuk;
  if (mode === "kotak") { b.setAttribute("x", kiri); b.setAttribute("y", atas); b.setAttribute("width", w); b.setAttribute("height", h); }
  else if (mode === "elips") { b.setAttribute("cx", kiri + w / 2); b.setAttribute("cy", atas + h / 2); b.setAttribute("rx", w / 2); b.setAttribute("ry", h / 2); }
  else { b.setAttribute("x1", t.x0); b.setAttribute("y1", t.y0); b.setAttribute("x2", t.x1); b.setAttribute("y2", t.y1); }
});
function selesaiTarik(e) {
  if (!tarikBentuk) return;
  const t = tarikBentuk; tarikBentuk = null;
  t.svg.remove();
  if (e.type === "pointercancel") return;
  const skala = tampil.viewport.scale;
  let { x0, y0, x1, y1 } = t;
  const kecil = Math.abs(x1 - x0) < 6 && Math.abs(y1 - y0) < 6;
  const garis = mode === "garis" || mode === "panah";
  if (kecil) {
    // klik tanpa menyeret: ukuran bawaan
    x1 = x0 + 120 * skala; y1 = garis ? y0 : y0 + 70 * skala;
  }
  catatRiwayat();
  nomorUrut++;
  const s = { id: nomorUrut, jenis: "bentuk", bentuk: mode, hal: halKini, warnaTepi: [200, 40, 40], tebal: 1.5,
              isi: false, warnaIsi: [255, 255, 255], kepekatan: 100 };
  if (garis) {
    const p1 = tampil.viewport.convertToPdfPoint(x0, y0), p2 = tampil.viewport.convertToPdfPoint(x1, y1);
    Object.assign(s, { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] });
  } else {
    const kiri = Math.min(x0, x1), bawah = Math.max(y0, y1);
    const { pt, sudut } = titikLayar(kiri, bawah);
    Object.assign(s, { x: pt[0], y: pt[1], sudut, w: Math.abs(x1 - x0) / skala, h: Math.abs(y1 - y0) / skala });
  }
  suntingan.push(s);
  baruSajaDibuat = true;
  setTimeout(() => { baruSajaDibuat = false; }, 400);
  aturMode(null);
  bukaPenyunting(s.id);
  jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
}
panggung.addEventListener("pointerup", selesaiTarik);
panggung.addEventListener("pointercancel", selesaiTarik);

/* ---------- Menyisipkan gambar dari komputer ---------- */
el("tambahGambar").addEventListener("click", () => {
  aturMode(null); tutupPenyunting();
  el("berkasGambar").value = "";
  el("berkasGambar").click();
});
el("berkasGambar").addEventListener("change", () => {
  const f = el("berkasGambar").files[0];
  if (f) sisipkanGambar(f);
});

// Gambar PNG dan JPG dipakai apa adanya. Format lain, atau gambar yang
// terlalu besar atau tidak bisa dibaca pdf-lib, digambar ulang lewat kanvas.
async function siapkanGambar(file) {
  const asli = new Uint8Array(await file.arrayBuffer());
  const png = asli[0] === 0x89 && asli[1] === 0x50 && asli[2] === 0x4e, jpg = asli[0] === 0xff && asli[1] === 0xd8;
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    let lebar = im.naturalWidth || 600, tinggi = im.naturalHeight || 400;
    const BATAS = 3000;
    if ((png || jpg) && Math.max(lebar, tinggi) <= BATAS) {
      try {
        const uji = await P.PDFDocument.create();
        if (jpg) await uji.embedJpg(asli); else await uji.embedPng(asli);
        return { bytes: asli, jenis: jpg ? "jpg" : "png", lebar, tinggi };
      } catch (e) { /* lanjut lewat kanvas */ }
    }
    const sk = Math.min(1, BATAS / Math.max(lebar, tinggi));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(lebar * sk)); c.height = Math.max(1, Math.round(tinggi * sk));
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, jpg ? "image/jpeg" : "image/png", 0.9));
    c.width = c.height = 0;
    return { bytes: new Uint8Array(await blob.arrayBuffer()), jenis: jpg ? "jpg" : "png", lebar, tinggi };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function sisipkanGambar(file) {
  let g;
  try { g = await siapkanGambar(file); }
  catch (e) { console.error(e); Bersama.pesan("kabar", "Gambar " + Bersama.lolos(file.name) + " tidak bisa dibaca.", "gagal"); return; }
  const kunci = "g" + (++nomorGambar);
  gudangGambar.set(kunci, g);
  const v = tampil.viewport, sk = v.scale;
  const lebarHal = v.width / sk, tinggiHal = v.height / sk;
  let w = Math.min(g.lebar * 0.75, lebarHal * 0.4), h = w * g.tinggi / g.lebar;
  if (h > tinggiHal * 0.4) { h = tinggiHal * 0.4; w = h * g.lebar / g.tinggi; }
  const { pt, sudut } = titikLayar(v.width / 2, v.height / 2);
  const c = Math.cos(sudut), n = Math.sin(sudut);
  catatRiwayat();
  nomorUrut++;
  suntingan.push({ id: nomorUrut, jenis: "gambar", hal: halKini, kunci, nama: file.name,
                   x: pt[0] - c * w / 2 + n * h / 2, y: pt[1] - n * w / 2 - c * h / 2, w, h, sudut, kepekatan: 100 });
  bukaPenyunting(nomorUrut);
  jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
}

/* ================================================================
   8. Penyunting di tempat
   ================================================================ */
const penyunting = el("penyunting");
let sedangKetik = false;

function cariSuntingan(id) { return suntingan.find((s) => s.id === id); }

// Gaya yang ditampilkan di penyunting: gaya pengganti bila ada, kalau
// tidak, gaya potongan pertama yang berubah (baris) atau gaya utama (paragraf).
function gayaTampil(s) {
  if (s.gaya) return s.gaya;
  const rec = halaman[s.hal - 1];
  if (s.jenis === "paragraf") return gayaDominan(rec, s.daftarBaris.flatMap((k) => rec.baris[k].idx));
  const r = rencanaUbah(rec, Object.assign({}, s, { teksBaru: s.teksBaru === s.teksLama ? s.teksLama + " " : s.teksBaru }));
  if (r && r.runs.length) return r.runs[0].g;
  return rec.gaya[rec.baris[s.baris].idx[0]];
}
function potongTeks(t, n) { t = String(t).replace(/\n/g, " "); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
function tekan(b, v) { b.classList.toggle("aktif", !!v); b.setAttribute("aria-pressed", String(!!v)); }
function tandaiRata(v) { document.querySelectorAll("#grupRata [data-rata]").forEach((b) => tekan(b, b.dataset.rata === v)); }

function bukaPenyunting(id, klik) {
  terpilih = id;
  const s = cariSuntingan(id);
  if (!s) return;
  if (s.hal !== halKini) { tampilkanHalaman(s.hal).then(() => bukaPenyunting(id)); return; }
  if (adalahObjek(s)) { tutupKetik(); bukaPanelObjek(s); return; }
  panelObjek.hidden = true;
  const rec = halaman[s.hal - 1];
  const g = gayaTampil(s);
  el("judulPenyunting").textContent = { bebas: "Teks baru", paragraf: "Sunting paragraf", ubah: "Sunting baris" }[s.jenis];
  el("semula").textContent = s.jenis === "bebas" ? "" : "Semula: " + potongTeks(s.teksLama, 70);
  el("pilihHuruf").value = g.keluarga;
  el("ukuranHuruf").value = g.ukuran;
  setTekan("gayaTebal", g.tebal); setTekan("gayaMiring", g.miring); setTekan("gayaGaris", g.garis);
  el("warnaHuruf").value = warnaKeHex(g.warna);
  const pakaiRata = s.jenis === "bebas" || s.jenis === "paragraf";
  el("grupRata").hidden = !pakaiRata;
  if (pakaiRata) tandaiRata(s.rata || (s.jenis === "paragraf" ? paragrafDari(rec, s).rata : "kiri"));
  const par = s.jenis === "ubah" ? rec.paragraf[rec.baris[s.baris].par] : null;
  el("jadiParagraf").hidden = !(par && par.baris.length > 1);
  if (par) el("jadiParagraf").textContent = "Sunting satu paragraf (" + par.baris.length + " baris)";
  penyunting.hidden = false;
  perbaruiCatatan(s);
  [...panggung.querySelectorAll(".tanda")].forEach((d) => d.classList.toggle("terpilih", +d.dataset.id === id));
  gambarDaftar();
  bukaKetik(s, klik);
  letakkanPenyunting();
  sedangKetik = false;
}
function setTekan(id, v) { tekan(el(id), v); }

/* ---------- Ketik langsung di pratinjau ----------
   Kotak ketik diletakkan tepat di atas tulisan, dengan huruf yang ukurannya
   sama dengan huruf yang nanti ditulis ke PDF, jadi yang diketik tampak di
   tempatnya. Setelah selesai, pratinjau digambar ulang dari hasil sebenarnya. */
const ketik = document.createElement("div");
ketik.className = "ketik";
const ketikIsi = document.createElement("div");
ketikIsi.className = "ketik-isi";
ketikIsi.contentEditable = "true";
ketikIsi.spellcheck = false;
ketikIsi.setAttribute("role", "textbox");
ketikIsi.setAttribute("aria-label", "Ketik teks di sini");
ketik.appendChild(ketikIsi);
let ketikUntuk = null;
const METRIK = { sans: [0.905, 0.212], serif: [0.891, 0.216], mono: [0.833, 0.300] };
const CSS_HURUF = {
  sans: "Arimo, Arial, Helvetica, 'Liberation Sans', sans-serif",
  serif: "Tinos, 'Times New Roman', Times, 'Liberation Serif', serif",
  mono: "Cousine, 'Courier New', Courier, 'Liberation Mono', monospace"
};

function bentukKetik(s) {
  const rec = halaman[s.hal - 1];
  if (s.jenis === "ubah") {
    const gb = geoBaris(rec, s.baris), b = rec.baris[s.baris];
    return { asal: [gb.it0.x + (s.dx || 0), gb.it0.y + (s.dy || 0)], cos: gb.it0.cos, sin: gb.it0.sin, g: gayaTampil(s),
             banyak: false, minLebar: gb.kanan - gb.kiri, lebar: null, rata: b.rata, latar: rec.gaya[b.idx[0]].latar, jarak: null, inden: 0 };
  }
  if (s.jenis === "paragraf") {
    const rn = rencanaParagraf(rec, s, true);
    const gb0 = geoBaris(rec, s.daftarBaris[0]);
    return { asal: titikRencana(rn, rn.kiri, gb0.mel), cos: rn.cos, sin: rn.sin, g: rn.g, banyak: true,
             minLebar: rn.kanan - rn.kiri, lebar: rn.kanan - rn.kiri, rata: rn.rata, latar: rec.gaya[rec.baris[s.daftarBaris[0]].idx[0]].latar,
             jarak: rn.jarak, inden: gb0.kiri - rn.kiri, barisLama: rn.jumlahLama };
  }
  const a = s.sudut || 0;
  return { asal: [s.x, s.y], cos: Math.cos(a), sin: Math.sin(a), g: s.gaya, banyak: true, minLebar: 8,
           lebar: s.lebarBungkus || null, rata: s.rata || "kiri", latar: null, jarak: s.gaya.ukuran * 1.2, inden: 0 };
}

function letakkanKetik() {
  const s = ketikUntuk && cariSuntingan(ketikUntuk);
  if (!s || s.hal !== halKini || !tampil) { ketik.remove(); return; }
  const b = bentukKetik(s), v = tampil.viewport, sk = v.scale;
  const p0 = v.convertToViewportPoint(b.asal[0], b.asal[1]);
  const p1 = v.convertToViewportPoint(b.asal[0] + b.cos, b.asal[1] + b.sin);
  const sudut = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  const fs = b.g.ukuran * sk;
  const [naik, turun] = METRIK[b.g.keluarga || "sans"];
  const L = b.jarak ? b.jarak * sk : (naik + turun) * fs;
  Object.assign(ketik.style, { left: p0[0] + "px", top: p0[1] + "px", transform: "rotate(" + sudut + "rad)" });
  Object.assign(ketikIsi.style, {
    top: -((L - (naik + turun) * fs) / 2 + naik * fs) + "px",
    fontFamily: CSS_HURUF[b.g.keluarga || "sans"], fontSize: fs + "px", lineHeight: L + "px",
    fontWeight: b.g.tebal ? "700" : "400", fontStyle: b.g.miring ? "italic" : "normal",
    textDecoration: b.g.garis ? "underline" : "none",
    color: "rgb(" + b.g.warna.join(",") + ")",
    background: b.latar ? "rgb(" + b.latar.join(",") + ")" : "rgba(255,255,255,.94)",
    minWidth: b.minLebar * sk + "px",
    width: b.lebar ? b.lebar * sk + "px" : "auto",
    minHeight: b.barisLama ? b.barisLama * L + "px" : "",
    whiteSpace: b.banyak && b.lebar ? "pre-wrap" : "pre",
    textAlign: { tengah: "center", kanan: "right", rata: "justify" }[b.rata] || "left",
    textAlignLast: b.rata === "rata" ? "left" : "",
    textIndent: b.inden ? b.inden * sk + "px" : "0px"
  });
  if (!ketik.isConnected) panggung.appendChild(ketik);
}

function bukaKetik(s, klik) {
  ketikUntuk = s.id;
  ketikIsi.dataset.banyak = s.jenis === "ubah" ? "" : "1";
  ketikIsi.innerText = s.teksBaru;
  letakkanKetik();
  ketikIsi.focus({ preventScroll: true });
  const sel = window.getSelection();
  let range = null;
  try {
    if (klik && document.caretRangeFromPoint) range = document.caretRangeFromPoint(klik.x, klik.y);
    else if (klik && document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(klik.x, klik.y);
      if (pos) { range = document.createRange(); range.setStart(pos.offsetNode, pos.offset); range.collapse(true); }
    }
  } catch (e) { range = null; }
  if (!range || !ketikIsi.contains(range.startContainer)) {
    range = document.createRange(); range.selectNodeContents(ketikIsi); range.collapse(false);
  }
  sel.removeAllRanges(); sel.addRange(range);
}
function tutupKetik() { ketikUntuk = null; ketik.remove(); }
function bacaKetik() {
  let t = ketikIsi.innerText.replace(/\u00a0/g, " ");
  if (!ketikIsi.dataset.banyak) t = t.replace(/\n/g, " ");
  else t = t.replace(/\n$/, "");
  return t;
}
ketikIsi.addEventListener("input", () => {
  const catat = !sedangKetik; sedangKetik = true;
  ubahTerpilih((s) => { s.teksBaru = bacaKetik(); }, catat);
  letakkanPenyunting();
});
ketikIsi.addEventListener("keydown", (e) => {
  if (e.key === "Escape" || (e.key === "Enter" && !ketikIsi.dataset.banyak)) { e.preventDefault(); tutupPenyunting(); gambarDaftar(); }
});
ketikIsi.addEventListener("paste", (e) => {
  e.preventDefault();
  const t = (e.clipboardData || window.clipboardData).getData("text/plain");
  document.execCommand("insertText", false, ketikIsi.dataset.banyak ? t : t.replace(/\s*\n\s*/g, " "));
});
["pointerdown", "mousedown", "click"].forEach((ev) => ketik.addEventListener(ev, (e) => e.stopPropagation()));

function letakkanPenyunting() {
  const s = cariSuntingan(terpilih);
  if (!s || s.hal !== halKini || !tampil) return;
  const panel = adalahObjek(s) ? panelObjek : penyunting;
  const k = kotakLayar(sudutSuntingan(s));
  const tinggiP = panel.offsetHeight || 220;
  // Saat diperbesar, wadah bisa digeser ke samping. Panel dijaga tetap di bagian wadah yang sedang terlihat.
  const wadah = panggung.parentElement;
  const kiriPanggung = panggung.offsetLeft;
  let left = kiriPanggung + Math.max(0, Math.min(k.x, tampil.lebar - panel.offsetWidth));
  left = Math.max(wadah.scrollLeft, Math.min(left, wadah.scrollLeft + wadah.clientWidth - panel.offsetWidth));
  let top = k.y + k.h + 12;
  if (top + tinggiP > panggung.offsetHeight && k.y - tinggiP - 12 > 0) top = k.y - tinggiP - 12;
  panel.style.left = left + "px";
  panel.style.top = top + "px";
}

function tutupPenyunting() {
  tutupKetik();
  penyunting.hidden = true;
  panelObjek.hidden = true;
  terpilih = null;
  [...panggung.querySelectorAll(".tanda.terpilih")].forEach((d) => d.classList.remove("terpilih"));
  [...document.querySelectorAll("#daftarSuntingan li.terpilih")].forEach((li) => li.classList.remove("terpilih"));
}

/* ---------- Panel gambar dan bentuk ---------- */
const panelObjek = el("panelObjek");
let sedangAtur = false;
function bukaPanelObjek(s) {
  penyunting.hidden = true;
  el("judulObjek").textContent = namaObjek(s);
  const bentuk = s.jenis === "bentuk";
  el("aturBentuk").style.display = bentuk ? "" : "none";
  el("labelIsi").style.display = bentuk && !adalahGaris(s) ? "" : "none";
  if (bentuk) {
    el("warnaTepi").value = warnaKeHex(s.warnaTepi);
    el("tebalTepi").value = s.tebal;
    el("tebalTepi").min = adalahGaris(s) ? "0.5" : "0";
    el("pakaiIsi").checked = !!s.isi;
    el("warnaIsi").value = warnaKeHex(s.warnaIsi);
  }
  el("kepekatan").value = s.kepekatan == null ? 100 : s.kepekatan;
  const ano = s.jenis === "anotasi";
  el("aturAnotasi").style.display = ano ? "" : "none";
  el("aturKepekatan").style.display = ano ? "none" : "";
  if (ano) {
    el("warnaAnotasi").value = warnaKeHex(s.warna);
    el("isiAnotasi").value = s.isi || "";
    el("isiAnotasi").placeholder = s.tipe === "catatan" ? "Tulis isi catatan" : "Komentar, tidak wajib";
  }
  el("aturPutar").style.display = adalahGaris(s) || ano ? "none" : "";
  el("aturPotong").style.display = s.jenis === "gambar" ? "" : "none";
  el("aturGanti").style.display = s.jenis === "gambar" ? "" : "none";
  el("hapusObjek").textContent = s.asli != null ? (s.hapus ? "Tampilkan lagi" : "Hapus gambar ini") : "Hapus objek ini";
  isiPanelGeometri(s);
  panelObjek.hidden = false;
  letakkanPenyunting();
  [...panggung.querySelectorAll(".tanda")].forEach((d) => d.classList.toggle("terpilih", +d.dataset.id === s.id));
  gambarDaftar();
  sedangAtur = false;
}
function aturObjek(fn) {
  const catat = !sedangAtur; sedangAtur = true;
  ubahTerpilih(fn, catat);
}
el("warnaTepi").addEventListener("input", () => aturObjek((s) => { s.warnaTepi = hexKeWarna(el("warnaTepi").value); }));
el("tebalTepi").addEventListener("input", () => aturObjek((s) => {
  const v = parseFloat(el("tebalTepi").value); if (v >= 0) s.tebal = v;
}));
el("pakaiIsi").addEventListener("change", () => aturObjek((s) => { s.isi = el("pakaiIsi").checked; }));
el("warnaIsi").addEventListener("input", () => aturObjek((s) => { s.warnaIsi = hexKeWarna(el("warnaIsi").value); s.isi = true; el("pakaiIsi").checked = true; }));
el("kepekatan").addEventListener("input", () => aturObjek((s) => { s.kepekatan = parseFloat(el("kepekatan").value); }));
["warnaTepi", "tebalTepi", "pakaiIsi", "warnaIsi", "kepekatan"].forEach((id) => el(id).addEventListener("change", () => { sedangAtur = false; }));
el("selesaiObjek").addEventListener("click", () => { tutupPenyunting(); gambarDaftar(); });
el("warnaAnotasi").addEventListener("input", () => aturObjek((s) => { s.warna = hexKeWarna(el("warnaAnotasi").value); }));
el("isiAnotasi").addEventListener("input", () => aturObjek((s) => { s.isi = el("isiAnotasi").value; }));
["warnaAnotasi", "isiAnotasi"].forEach((id) => el(id).addEventListener("change", () => { sedangAtur = false; }));
el("hapusObjek").addEventListener("click", () => {
  const s = cariSuntingan(terpilih);
  if (!s) return;
  // Gambar asli tidak dibuang dari daftar, tetapi ditandai dihapus, supaya bisa dikembalikan.
  if (s.asli != null) { ubahTerpilih((x) => { x.hapus = !x.hapus; }, true); bukaPanelObjek(s); return; }
  kembalikan(terpilih);
});

/* Putar dan potong. Sudut ditampilkan relatif terhadap arah layar, dan
   pemutaran berporos di titik tengah objek. */
function sudutLayarDasar() { return titikLayar(0, 0).sudut; }
function normalSudut(r) { while (r > Math.PI) r -= 2 * Math.PI; while (r <= -Math.PI) r += 2 * Math.PI; return r; }
function isiPanelGeometri(s) {
  const der = Math.round(normalSudut((s.sudut || 0) - sudutLayarDasar()) * 180 / Math.PI);
  el("putarObjek").value = der; el("nilaiPutar").textContent = der + "°";
  const p = s.potong || {};
  ["Ki", "Ka", "At", "Bw"].forEach((k) => { el("potong" + k).value = Math.round((p[k.toLowerCase()] || 0) * 100); });
}
function putarKe(s, sudutBaru) {
  const c0 = Math.cos(s.sudut || 0), n0 = Math.sin(s.sudut || 0);
  const tx = s.x + c0 * s.w / 2 - n0 * s.h / 2, ty = s.y + n0 * s.w / 2 + c0 * s.h / 2;
  const c = Math.cos(sudutBaru), n = Math.sin(sudutBaru);
  s.sudut = sudutBaru; s.x = tx - c * s.w / 2 + n * s.h / 2; s.y = ty - n * s.w / 2 - c * s.h / 2;
}
el("putarObjek").addEventListener("input", () => aturObjek((s) => {
  const der = parseFloat(el("putarObjek").value) || 0;
  el("nilaiPutar").textContent = der + "°";
  putarKe(s, sudutLayarDasar() + der * Math.PI / 180);
}));
el("putarObjek").addEventListener("change", () => { sedangAtur = false; });
[["putarKiri", 90], ["putarKanan", -90]].forEach(([id, der]) => el(id).addEventListener("click", () => {
  ubahTerpilih((s) => {
    // dibulatkan ke kelipatan 90 derajat terdekat
    const kini = Math.round(normalSudut((s.sudut || 0) - sudutLayarDasar()) * 180 / Math.PI / 90) * 90;
    putarKe(s, sudutLayarDasar() + normalSudut((kini + der) * Math.PI / 180));
  }, true);
  isiPanelGeometri(cariSuntingan(terpilih));
}));
document.querySelectorAll("#aturPotong input").forEach((inp) => {
  inp.addEventListener("input", () => aturObjek((s) => {
    const p = Object.assign({ ki: 0, ka: 0, at: 0, bw: 0 }, s.potong);
    const baru = Object.assign({}, p);
    baru[inp.dataset.sisi] = Math.max(0, Math.min(90, parseFloat(inp.value) || 0)) / 100;
    if (baru.ki + baru.ka > 0.9 || baru.at + baru.bw > 0.9) return;
    // ukuran gambar utuh tetap; kotak yang tampak mengecil dan bergeser
    const W = s.w / (1 - p.ki - p.ka), H = s.h / (1 - p.at - p.bw);
    const dx = (baru.ki - p.ki) * W, dy = (baru.bw - p.bw) * H;
    const c = Math.cos(s.sudut || 0), n = Math.sin(s.sudut || 0);
    s.x += c * dx - n * dy; s.y += n * dx + c * dy;
    s.w = W * (1 - baru.ki - baru.ka); s.h = H * (1 - baru.at - baru.bw);
    s.potong = baru;
  }));
  inp.addEventListener("change", () => { sedangAtur = false; });
});
el("gantiGambar").addEventListener("click", () => { el("berkasGanti").value = ""; el("berkasGanti").click(); });
el("berkasGanti").addEventListener("change", async () => {
  const f = el("berkasGanti").files[0], s = cariSuntingan(terpilih);
  if (!f || !s) return;
  let g;
  try { g = await siapkanGambar(f); }
  catch (e) { Bersama.pesan("kabar", "Gambar " + Bersama.lolos(f.name) + " tidak bisa dibaca.", "gagal"); return; }
  const kunci = "g" + (++nomorGambar);
  gudangGambar.set(kunci, g);
  ubahTerpilih((x) => {
    // dimuat utuh di dalam kotak lama, berporos di tengahnya
    const c = Math.cos(x.sudut || 0), n = Math.sin(x.sudut || 0);
    const tx = x.x + c * x.w / 2 - n * x.h / 2, ty = x.y + n * x.w / 2 + c * x.h / 2;
    const sk = Math.min(x.w / g.lebar, x.h / g.tinggi);
    x.w = g.lebar * sk; x.h = g.tinggi * sk;
    x.x = tx - c * x.w / 2 + n * x.h / 2; x.y = ty - n * x.w / 2 - c * x.h / 2;
    x.kunci = kunci; x.nama = f.name; x.potong = null; x.hapus = false;
  }, true);
  bukaPanelObjek(s);
});

function perbaruiCatatan(s) {
  if (adalahObjek(s)) return;
  const c = el("catatanPenyunting");
  const sar = saring(s.teksBaru, gayaTampil(s));
  const pesan = [];
  if (s.jenis === "ubah") {
    const rec = halaman[s.hal - 1];
    const r = rencanaUbah(rec, s);
    if (s.tutup || (r && !perluasPemilik(rec, r.idx))) {
      pesan.push("<span class='awas'>Teks lama di baris ini hanya bisa ditutup kotak, jadi masih bisa disalin dari berkas.</span>");
    } else if (r) {
      pesan.push("Bagian yang berubah akan ditulis ulang, teks lamanya dibuang dari berkas.");
    }
    if (r && r.idx.some((i) => rec.items[i].tersembunyi)) {
      pesan.push("Baris ini berasal dari lapisan teks hasil pindaian. Tulisan di gambar ditutup warna latarnya, lalu teks baru digambar di atasnya.");
    }
    if (r && lapisanUntuk(rec, r.idx).length) {
      pesan.push("Tulisan ini berlapis (misalnya berbayangan); lapisannya ikut diganti.");
    }
  } else if (s.jenis === "paragraf") {
    const rec = halaman[s.hal - 1];
    const rn = rencanaParagraf(rec, s);
    if (s.tutup || (rn && !perluasPemilik(rec, rn.idx))) {
      pesan.push("<span class='awas'>Teks lama paragraf ini hanya bisa ditutup kotak, jadi masih bisa disalin dari berkas.</span>");
    } else if (rn) {
      pesan.push("Paragraf ditulis ulang dan dialirkan ulang di dalam kolomnya.");
    }
    if (rn && rn.baris.length > rn.jumlahLama) {
      pesan.push("<span class='awas'>Paragraf bertambah " + (rn.baris.length - rn.jumlahLama) + " baris dan bisa menimpa tulisan di bawahnya.</span>");
    }
  }
  if (sar.buang) pesan.push("<span class='awas'>Huruf " + Bersama.lolos(sar.buang) + " tidak tersedia pada huruf yang dipakai dan akan dilewati.</span>");
  c.innerHTML = pesan.join(" ");
}

function ubahTerpilih(fn, riwayatBaru) {
  const s = cariSuntingan(terpilih);
  if (!s) return;
  if (riwayatBaru) catatRiwayat();
  fn(s);
  perbaruiCatatan(s);
  if (ketikUntuk === s.id) letakkanKetik();
  jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
}
function gayaBaru(s) { return Object.assign({}, gayaTampil(s)); }

document.querySelectorAll("#grupRata [data-rata]").forEach((b) => b.addEventListener("click", () => {
  ubahTerpilih((s) => { s.rata = b.dataset.rata; }, true);
  tandaiRata(b.dataset.rata);
}));
// Satu baris dijadikan suntingan paragraf: semua baris paragrafnya ditulis ulang bersama
el("jadiParagraf").addEventListener("click", () => {
  const s = cariSuntingan(terpilih);
  if (!s || s.jenis !== "ubah") return;
  const rec = halaman[s.hal - 1];
  const par = rec.paragraf[rec.baris[s.baris].par];
  catatRiwayat();
  const lama = par.baris.map((k) => rec.baris[k].teks.trim()).join(" ");
  const baru = par.baris.map((k) => {
    const sk = suntingan.find((x) => x.hal === s.hal && x.jenis === "ubah" && x.baris === k);
    return (sk ? sk.teksBaru : rec.baris[k].teks).trim();
  }).filter((t) => t).join(" ");
  suntingan = suntingan.filter((x) => !(x.hal === s.hal && x.jenis === "ubah" && par.baris.includes(x.baris)));
  nomorUrut++;
  suntingan.push({ id: nomorUrut, jenis: "paragraf", hal: s.hal, daftarBaris: par.baris.slice(), teksLama: lama, teksBaru: baru,
                   gaya: s.gaya || null, rata: null, dx: 0, dy: 0, tutup: !rec.pemilik });
  bukaPenyunting(nomorUrut);
  jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
});
el("pilihHuruf").addEventListener("change", () => ubahTerpilih((s) => { s.gaya = Object.assign(gayaBaru(s), { keluarga: el("pilihHuruf").value }); }, true));
el("ukuranHuruf").addEventListener("change", () => ubahTerpilih((s) => {
  const v = parseFloat(el("ukuranHuruf").value); if (v > 0) s.gaya = Object.assign(gayaBaru(s), { ukuran: v });
}, true));
el("warnaHuruf").addEventListener("change", () => ubahTerpilih((s) => { s.gaya = Object.assign(gayaBaru(s), { warna: hexKeWarna(el("warnaHuruf").value) }); }, true));
[["gayaTebal", "tebal"], ["gayaMiring", "miring"], ["gayaGaris", "garis"]].forEach(([id, k]) => {
  el(id).addEventListener("click", () => ubahTerpilih((s) => {
    const g = gayaBaru(s); g[k] = !g[k]; s.gaya = g; setTekan(id, g[k]);
  }, true));
});
el("selesai").addEventListener("click", () => { tutupPenyunting(); gambarDaftar(); });
el("hapusTeks").addEventListener("click", () => { ubahTerpilih((s) => { s.teksBaru = ""; }, true); ketikIsi.innerText = ""; });
el("batalkan").addEventListener("click", () => { if (terpilih) kembalikan(terpilih); });

function kembalikan(id) {
  catatRiwayat();
  suntingan = suntingan.filter((s) => s.id !== id);
  tutupPenyunting();
  jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
}

/* ---------- Teks baru ---------- */
const PETUNJUK_MODE = {
  teks: "Klik letak teks baru di halaman.",
  kotak: "Seret di halaman untuk menggambar kotak.",
  elips: "Seret di halaman untuk menggambar elips.",
  garis: "Seret dari titik awal ke titik akhir garis.",
  stabilo: "Seret di atas tulisan yang akan distabilo, atau klik satu baris.",
  coret: "Seret di atas tulisan yang akan dicoret, atau klik satu baris.",
  catatan: "Klik letak catatan di halaman.",
  panah: "Seret dari pangkal ke ujung panah.",
};
function aturMode(m) {
  mode = m || null;
  panggung.classList.toggle("mode-tambah", mode === "teks");
  panggung.classList.toggle("mode-bentuk", !!mode && mode !== "teks");
  panggung.classList.toggle("mode-tandai", mode === "stabilo" || mode === "coret");
  document.querySelectorAll(".bilah.sisip [data-mode]").forEach((b) => {
    const nyala = b.dataset.mode === mode;
    b.classList.toggle("aktif-mode", nyala); b.setAttribute("aria-pressed", String(nyala));
  });
  el("petunjukMode").textContent = mode ? PETUNJUK_MODE[mode] + " Tekan Esc untuk batal." : "";
}
document.querySelectorAll(".bilah.sisip [data-mode]").forEach((b) => b.addEventListener("click", () => {
  tutupPenyunting(); aturMode(mode === b.dataset.mode ? null : b.dataset.mode);
}));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mode) aturMode(null); });

/* ================================================================
   9. Urungkan dan ulangi
   ================================================================ */
function potret() { return JSON.stringify({ suntingan, nomorUrut }); }
function pulihkan(p) { const o = JSON.parse(p); suntingan = o.suntingan; nomorUrut = o.nomorUrut; }
function catatRiwayat() {
  riwayat.push(potret());
  if (riwayat.length > 200) riwayat.shift();
  riwayatMaju = [];
  perbaruiTombolRiwayat();
}
function urungkan() {
  if (!riwayat.length) return;
  riwayatMaju.push(potret()); pulihkan(riwayat.pop());
  tutupPenyunting(); jadwalkanPratinjau(); gambarDaftar(); perbaruiNav(); perbaruiTombolRiwayat();
}
function ulangkan() {
  if (!riwayatMaju.length) return;
  riwayat.push(potret()); pulihkan(riwayatMaju.pop());
  tutupPenyunting(); jadwalkanPratinjau(); gambarDaftar(); perbaruiNav(); perbaruiTombolRiwayat();
}
function perbaruiTombolRiwayat() {
  el("urungkan").disabled = !riwayat.length;
  el("ulangkan").disabled = !riwayatMaju.length;
}
el("urungkan").addEventListener("click", urungkan);
el("ulangkan").addEventListener("click", ulangkan);
document.addEventListener("keydown", (e) => {
  if (el("bagianKerja").classList.contains("sembunyi")) return;
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  // Di dalam kotak isian, Ctrl+Z bawaan peramban dibiarkan bekerja.
  if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (k === "z" && !e.shiftKey) { e.preventDefault(); urungkan(); }
  else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); ulangkan(); }
});

/* ================================================================
   10. Cari dan ganti di seluruh dokumen
   ================================================================ */
el("gantiSemua").addEventListener("click", async () => {
  const cari = el("kataCari").value, ganti = el("kataGanti").value;
  if (!cari) { Bersama.pesan("kabarCari", "Isi dulu kata yang dicari.", "gagal"); return; }
  const peka = el("cocokHuruf").checked;
  const pola = new RegExp(cari.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), peka ? "g" : "gi");
  let jumlah = 0, barisKena = 0;
  const halKena = new Set();
  catatRiwayat();
  // Paragraf yang sedang disunting dicari di teks barunya
  suntingan.filter((s) => s.jenis === "paragraf").forEach((s) => {
    const cocok = s.teksBaru.match(pola);
    if (!cocok) return;
    jumlah += cocok.length; barisKena++; halKena.add(s.hal);
    s.teksBaru = s.teksBaru.replace(pola, ganti);
  });
  halaman.forEach((rec) => {
    rec.baris.forEach((b, k) => {
      if (suntingan.some((s) => s.hal === rec.no && s.jenis === "paragraf" && s.daftarBaris.includes(k))) return;
      const ada = suntingan.find((s) => s.hal === rec.no && s.jenis === "ubah" && s.baris === k);
      const sumber = ada ? ada.teksBaru : b.teks;
      const cocok = sumber.match(pola);
      if (!cocok) return;
      jumlah += cocok.length; barisKena++; halKena.add(rec.no);
      const baru = sumber.replace(pola, ganti);
      if (ada) ada.teksBaru = baru;
      else {
        nomorUrut++;
        suntingan.push({ id: nomorUrut, jenis: "ubah", hal: rec.no, baris: k, teksLama: b.teks, teksBaru: baru,
                         gaya: null, dx: 0, dy: 0, tutup: !rec.pemilik });
      }
    });
  });
  if (!jumlah) { riwayat.pop(); perbaruiTombolRiwayat(); }
  // Gaya huruf halaman yang belum pernah dibuka belum dibaca; siapkan dulu sebelum daftar suntingan
  // menghitung rencana penulisan ulang, supaya daftar tidak gagal digambar.
  for (const no of halKena) await siapkanGaya(halaman[no - 1]);
  Bersama.pesan("kabarCari", jumlah
    ? jumlah + " temuan di " + barisKena + " baris pada " + halKena.size + " halaman sudah diganti. Periksa hasilnya di pratinjau, atau tekan Urungkan bila keliru."
    : "Tidak ditemukan. Pencarian hanya mencocokkan teks di dalam satu baris.", jumlah ? "beres" : "gagal");
  tutupPenyunting(); jadwalkanPratinjau(); gambarDaftar(); perbaruiNav();
});

/* ================================================================
   11. Navigasi halaman dan daftar suntingan
   ================================================================ */
function perbaruiNav() {
  const total = halaman.length;
  const rk = halaman[halKini - 1];
  el("tombolOcr").classList.toggle("sembunyi", !rk || rk.ocr || rk.items.length >= 8);
  el("labelHalaman").textContent = "Halaman " + halKini + " dari " + total;
  el("halSebelum").disabled = halKini <= 1;
  el("halSesudah").disabled = halKini >= total;
  const wadah = el("daftarHalaman");
  wadah.innerHTML = "";
  if (total <= 1) return;
  halaman.forEach((h) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cip" + (suntingan.some((s) => s.hal === h.no) ? " ada" : "") + (h.no === halKini ? " kini" : "");
    b.textContent = h.no;
    b.setAttribute("aria-label", "Halaman " + h.no);
    b.addEventListener("click", () => tampilkanHalaman(h.no));
    wadah.appendChild(b);
  });
}
el("halSebelum").addEventListener("click", () => tampilkanHalaman(halKini - 1));
el("halSesudah").addEventListener("click", () => tampilkanHalaman(halKini + 1));

function gambarDaftar() {
  const ul = el("daftarSuntingan");
  ul.innerHTML = "";
  suntingan.slice().sort((a, b) => a.hal - b.hal || a.id - b.id).forEach((s) => {
    const li = document.createElement("li");
    const rec = halaman[s.hal - 1];
    let cara = "bebas", ket = "Teks baru";
    if (s.jenis === "anotasi") { cara = "objek"; ket = "Anotasi PDF" + (s.isi && s.tipe !== "catatan" ? ", berkomentar" : ""); }
    else if (adalahObjek(s)) { cara = "objek"; ket = s.jenis === "gambar" ? (s.asli != null ? "Gambar di berkas" : "Gambar sisipan") : "Bentuk sisipan"; }
    else if (s.jenis === "ubah" || s.jenis === "paragraf") {
      const r = s.jenis === "ubah" ? rencanaUbah(rec, s) : rencanaParagraf(rec, s);
      const bisa = !s.tutup && r && perluasPemilik(rec, r.idx);
      cara = bisa ? "hapus" : "tutup";
      ket = !r ? "Belum ada perubahan" : bisa ? "Teks lama dibuang dari berkas" : "Teks lama hanya ditutup, masih bisa disalin";
    }
    li.className = cara + (s.id === terpilih ? " terpilih" : "");
    li.innerHTML = "<span class='hal'></span><span class='isi'></span><span class='tombolan'></span>";
    li.querySelector(".hal").textContent = "Hlm " + s.hal;
    const isi = li.querySelector(".isi");
    if ((s.jenis === "ubah" || s.jenis === "paragraf") && s.teksLama !== s.teksBaru) {
      const d = document.createElement("del"); d.textContent = potongTeks(s.teksLama, 90);
      const i = document.createElement("ins"); i.textContent = potongTeks(s.teksBaru, 90) || "(dihapus)";
      isi.append(d, document.createTextNode(" → "), i);
    } else if (adalahObjek(s)) {
      isi.textContent = namaObjek(s);
    } else {
      isi.textContent = potongTeks(s.teksBaru || s.teksLama, 90) || "(kosong)";
    }
    const k = document.createElement("span"); k.className = "cara"; k.textContent = ket; isi.append(k);
    const buka = document.createElement("button");
    buka.type = "button"; buka.className = "tombol sekunder kecil"; buka.textContent = "Buka";
    buka.addEventListener("click", () => bukaPenyunting(s.id));
    const balik = document.createElement("button");
    balik.type = "button"; balik.className = "tombol sekunder kecil"; balik.textContent = adalahObjek(s) || s.jenis === "bebas" ? "Hapus" : "Kembalikan";
    balik.setAttribute("aria-label", "Kembalikan suntingan " + s.id + " seperti semula");
    balik.addEventListener("click", () => kembalikan(s.id));
    li.querySelector(".tombolan").append(buka, balik);
    ul.append(li);
  });
  el("jumlahSuntingan").textContent = suntingan.length ? "(" + suntingan.length + ")" : "";
  el("daftarKosong").hidden = suntingan.length > 0;
}

window.addEventListener("resize", () => { if (tampil) jadwalkanPratinjau(); });

/* ---------- Perbesaran halaman ----------
   Dihitung relatif terhadap "pas lebar" (halaman selebar kolom isi). Berlaku untuk semua halaman sampai diubah lagi. */
const TINGKAT_PERBESAR = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
function aturPerbesar(nilai) {
  perbesar = nilai;
  const i = TINGKAT_PERBESAR.indexOf(perbesar);
  el("zoomKecil").disabled = i <= 0;
  el("zoomBesar").disabled = i >= TINGKAT_PERBESAR.length - 1;
  el("zoomUkur").textContent = perbesar === 1 ? "Pas lebar" : Math.round(perbesar * 100) + "%";
  if (tampil) jadwalkanPratinjau();
}
el("zoomKecil").addEventListener("click", () => { const i = TINGKAT_PERBESAR.indexOf(perbesar); if (i > 0) aturPerbesar(TINGKAT_PERBESAR[i - 1]); });
el("zoomBesar").addEventListener("click", () => { const i = TINGKAT_PERBESAR.indexOf(perbesar); if (i < TINGKAT_PERBESAR.length - 1) aturPerbesar(TINGKAT_PERBESAR[i + 1]); });
el("zoomUkur").addEventListener("click", () => aturPerbesar(1));
// Panel penyunting ikut berpindah saat halaman yang diperbesar digeser ke samping.
panggung.parentElement.addEventListener("scroll", () => { if (terpilih) letakkanPenyunting(); }, { passive: true });

/* ================================================================
   12. Menyimpan
   ================================================================ */
// Berkas hasil dibuka kembali. Tiap halaman harus masih memuat teks
// sebanyak semula dikurangi yang memang sengaja dibuang.
async function periksaHasil(bytes, perHal) {
  try {
    const uji = await pdfjsLib.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
    if (uji.numPages !== halaman.length) return "Jumlah halaman berubah.";
    for (let i = 1; i <= uji.numPages; i++) {
      if (!suntingan.some((s) => s.hal === i)) continue;
      const isi = await (await uji.getPage(i)).getTextContent();
      const ada = isi.items.filter((it) => it.str.trim()).length;
      const semula = halaman[i - 1].items.filter((it) => !it.ocr && it.str.trim()).length;
      if (ada < semula - (perHal[i] || 0) - 2) return "Halaman " + i + " kehilangan isi.";
    }
    await uji.destroy();
    return null;
  } catch (err) {
    console.error(err);
    return "Berkas hasil tidak bisa dibuka kembali.";
  }
}

el("simpan").addEventListener("click", async () => {
  const nyata = suntingan.filter((s) => adalahObjek(s) ? true : s.jenis === "bebas" ? s.teksBaru.trim()
    : s.jenis === "paragraf" ? rencanaParagraf(halaman[s.hal - 1], s) : rencanaUbah(halaman[s.hal - 1], s));
  if (!nyata.length) { Bersama.pesan("kabar", "Belum ada teks yang diubah atau objek yang ditambahkan.", "gagal"); return; }
  const tombol = el("simpan");
  tombol.disabled = true; tombol.textContent = "Menyimpan...";
  tutupPenyunting();
  try {
    let hasil = await susunDokumen(0);
    let keluhan = await periksaHasil(hasil.bytes, hasil.laporan.perHal);
    let mundur = false;
    if (keluhan) {
      // Penghapusan merusak halaman, jadi seluruh suntingan disusun ulang dengan kotak penutup.
      console.warn("Penghapusan ditolak:", keluhan);
      mundur = true;
      const simpanan = potret();
      suntingan.forEach((s) => { if (s.jenis === "ubah") s.tutup = true; });
      hasil = await susunDokumen(0);
      pulihkan(simpanan);
      const k2 = await periksaHasil(hasil.bytes, {});
      if (k2) throw new Error(k2);
    }
    Bersama.unduh(hasil.bytes, Bersama.tanpaAkhiran(namaAsli) + "-teredit.pdf");
    const L = hasil.laporan;
    const pesan = ["Dokumen tersimpan dengan " + nyata.length + " suntingan."];
    if (L.hapus.length) pesan.push(L.hapus.length + " baris teks lamanya dibuang dari berkas.");
    if (L.tutup.length) pesan.push("<b>" + L.tutup.length + " baris teks lamanya hanya ditutup, jadi masih bisa disalin dari berkas.</b>");
    if (L.pindaian) pesan.push(L.pindaian + " baris berasal dari lapisan teks hasil pindaian; tulisan di gambarnya ditutup warna latar lalu diganti teks baru.");
    if (mundur) pesan.push("Penghapusan dibatalkan sendiri karena membuat isi halaman berkurang, lalu dokumen disusun ulang dengan cara yang aman.");
    if (L.buang) pesan.push("Huruf " + Bersama.lolos([...new Set(L.buang)].join("")) + " dilewati karena tidak tersedia pada huruf yang dipakai.");
    if (bertandaTangan) pesan.push("Tanda tangan elektronik pada berkas asal tidak lagi sah.");
    Bersama.pesan("kabar", pesan.join(" "), L.tutup.length || mundur || bertandaTangan ? "" : "beres");
    gambarDaftar();
  } catch (err) {
    Bersama.pesan("kabar", "Gagal menyimpan dokumen. Sebabnya: " +
      Bersama.lolos(String(err && err.message ? err.message : err).split("\n")[0].slice(0, 200)), "gagal");
    console.error(err);
  }
  tombol.disabled = false; tombol.textContent = "Simpan dokumen";
  el("kabar").scrollIntoView({ behavior: "smooth", block: "center" });
});

el("ulangi").addEventListener("click", () => {
  suntingan = []; nomorUrut = 0; terpilih = null; riwayat = []; riwayatMaju = [];
  gudangGambar.clear(); aturMode(null);
  panggung.innerHTML = ""; el("daftarSuntingan").innerHTML = "";
  tutupPenyunting();
  el("bagianKerja").classList.add("sembunyi");
  Bersama.pesan("kabar", "", "");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

perbaruiTombolRiwayat();
