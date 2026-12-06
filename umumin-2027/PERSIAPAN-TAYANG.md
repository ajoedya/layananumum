# Umumin 2027: persiapan sebelum tayang

Umumin 2027 masih pratinjau. Halamannya bertanda `noindex`, tidak mengirim statistik, dan sebagian datanya masih contoh.
Daftar ini berisi pekerjaan yang harus selesai sebelum desain baru menggantikan situs sekarang. Kerjakan berurutan.

## 1. Apps Script

- [ ] Tempel `apps-script/AdminBeranda.gs` terbaru ke Apps Script, lalu deploy ulang. Tanpa langkah ini, pengaturan berikut hilang saat diterbitkan:
  - kaca pekat (`gaya.kaca`)
  - ikon kelompok (`kelompok.ikon`, daftar `IKON_KELOMPOK_`)
  - sematkan pengumuman (`info.sematkan`) dan jumlah pengumuman di panel (`umum.infoPanel`)
  - nama tujuan dan layanan utama (`tautan.tujuan`, `tautan.utama`)
  - tinggi foto panel (`banner.tinggi2027`)
- [ ] Terbitkan sekali dari dasbor admin, lalu buka `umumin-2027/` (tanpa `?pratinjau=1`) dan pastikan semua pengaturan di atas tampil.

## 2. Isi dari dasbor admin

- [ ] Tab Kelompok: pilih ikon tiap kelompok dan pastikan kelompok arsip dicentang Kelompok arsip.
- [ ] Tab Informasi: tentukan pengumuman yang disematkan dan jumlah yang terbuka di panel.
- [ ] Tab Tautan: tandai satu sampai tiga layanan utama, periksa nama tujuan yang tampil.
- [ ] Tab Banner: periksa cuplikan Umumin 2027 tiap banner. Geser posisi sampai bagian terpenting foto tampil di panel tegak.
- [ ] Tab Tampilan: pilih desain Umumin 2027, periksa peringatan kontras, dan cek di Pratinjau ponsel dan komputer.

## 3. Halaman turunan (masih data contoh)

- [x] **Monitoring E-Perjadin**: `perjadin/index.html` sudah memakai rangka Umumin 2027 dengan data CSV asli (Desember 2026). Prototipe `umumin-2027/perjadin.html` tinggal sebagai arsip rancangan.
- [x] Realisasi dan Olah PDF memuat `umumin-2027/rangka-rk.css` (panel, merek, foto, dan menu kaca seperti beranda). Beranda Olah PDF sudah dibangun ulang dengan rancangan `olah-pdf.html`, dan kolom isi Realisasi memuat `realisasi-27.css` (palet dan kartu Umumin 2027). Susunan isi Realisasi (tab Ringkasan, Monitoring per RO, Quick Report, Prognosa) tetap yang lama.
- [ ] **Sisa Dana** (`umumin-2027/sisa-dana.html`): baca data dari Apps Script aksi `realisasi`, seperti `realisasi/index.html`. Tab Monitoring per RO, Quick Report, dan Prognosa harus memakai data dan istilah resmi (pagu, realisasi, blokir, RO, akun).
- [ ] **Olah PDF** (`umumin-2027/olah-pdf.html`): kartu perkakas sudah menautkan ke `bengkelpdf/`. Tentukan apakah tampilan perkakasnya ikut diganti, atau cukup halaman daftar ini. Berkas tetap tidak boleh diunggah ke server.
- [ ] Ketiganya perlu memasang CSP yang sesuai dengan sumber datanya (alamat CSV Google Sheet, `script.google.com`).

## 4. Pemindahan alamat

Beranda sudah dipindah ke akar (`index.html`) pada Desember 2026, lengkap dengan statistik, pop up, `og:image`, dan alamat lompatan `#kelompok`. Butir di bawah ini tersisa untuk halaman turunan.

- [ ] Putuskan cara pindah: isi `umumin-2027/` dipindah ke akar (`index.html`, `perjadin/`, `realisasi/`, `bengkelpdf/`), atau akar tetap dan hanya beranda diganti.
- [ ] Hapus `PROTOTIPE` di `umumin-2027/inti.js` (pengalih tautan ke halaman prototipe) dan `bawaPratinjau` bila tidak lagi diperlukan.
- [ ] Hapus bilah pratinjau (`.bilah-pratinjau`) dan `<base href="../">` bila halaman sudah di alamat akhir.
- [ ] Hapus `<meta name="robots" content="noindex">` dan pasang `og:image` (`og-para.jpg`) serta judul halaman akhir.
- [ ] Pasang pencatat statistik kunjungan dan klik seperti beranda sekarang (penanda yang sama, tanpa data pribadi).
- [ ] Pasang pop up bersama (`popup.js`, `popup.css`) di semua halaman Umumin 2027.
- [ ] Alamat lama harus tetap dialihkan. Jangan hapus `jagakas/` dan `perjadin.html`.
- [ ] Di admin, jadikan Umumin 2027 pilihan desain bawaan, lalu hapus `ELEMEN` lama bila beranda lama sudah tidak dipakai.

## 5. Pemeriksaan akhir

- [ ] Semua halaman di lebar 375px dan 1280px, mode terang dan gelap.
- [ ] Konsol peramban bersih dari galat CSP.
- [ ] Pencarian, lipatan arsip, dan lipatan pengumuman lain bisa dipakai dengan papan ketik.
- [ ] Perbarui `CLAUDE.md` dan `PANDUAN-SERAH-TERIMA.md`.
