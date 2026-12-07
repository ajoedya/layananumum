/* Umumin 2027: foto banner panel selalu menempel di dasar isi panel.
   Di layar lebar panel setinggi layar dan bisa digulir sendiri (overflow-y: auto). Foto yang diposisikan
   absolut berpatokan pada tinggi layar, jadi saat isi panel lebih tinggi dan digulir, bagian bawah panel
   kosong tanpa foto. Skrip ini menggeser foto dan tabirnya ke dasar isi panel. Di HP panel tidak
   menggulir sendiri, jadi geserannya nol. */
(function () {
  "use strict";
  function pasang() {
    var panel = document.querySelector(".panel");
    if (!panel || !window.ResizeObserver) return;
    var lapis = panel.querySelectorAll(".panel-foto, .panel-tabir");
    if (!lapis.length) return;
    function atur() {
      // Kembalikan dulu ke dasar layar supaya foto tidak ikut menambah tinggi gulir saat diukur.
      for (var i = 0; i < lapis.length; i++) lapis[i].style.bottom = "";
      var lebih = panel.scrollHeight - panel.clientHeight;
      if (lebih > 1) for (i = 0; i < lapis.length; i++) lapis[i].style.bottom = -lebih + "px";
    }
    var ro = new ResizeObserver(atur);
    ro.observe(panel);
    for (var n = panel.firstElementChild; n; n = n.nextElementSibling) ro.observe(n);
    // Isi panel bisa berubah sesudah dimuat (pengumuman dari Apps Script, menu kelompok).
    new MutationObserver(atur).observe(panel, { childList: true, subtree: true });
    atur();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pasang); else pasang();
})();
