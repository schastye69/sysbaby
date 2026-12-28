/* мера первого экрана: считается до первой отрисовки, той же мерой, что и живая вода. Кадр, знак и меню сразу стоят на своих местах */
(function () {
  "use strict";
  var W = window, H = document.documentElement, P = {}, M = {"l":{"vw":1920,"H":1092,"hz":538.8888888888889,"x0":307.5099999999998,"x1":1627.1411111111113},"p":{"vw":900,"H":1780,"hz":767.3922077922078,"x0":61.58805194805197,"x1":848.1015584415582}}, e = document.createElement("div"), vw, vh, vis, v, L, u, h, x, w, k = navigator.connection || {};
  var KRAJ = P.KRAJ = { l: { niz: 1012, verh: 74, x0: 296, x1: 1638 }, p: { niz: 1056, verh: 372, x0: 56, x1: 854 } };
  P.list = function (M, v, vw, vh, vis) {
    vis = Math.min(vh, vis || vh); var q = KRAJ[v], mb = Math.max(vis * .05, 20) + 2, mt = Math.max(vis * .022, 8), L = list_(M, v, vw, vh), s = Math.min(L.s, (vis - mb - mt) / (q.niz - q.verh)); if (v === "l") s = Math.min(s, vw * .92 / (q.x1 - q.x0));
    if (s < L.s && v === "p") s = Math.max(s, vw / 900); if (s < L.s) L.xc = vw / s > 1920 ? 960 : Math.max(vw / s / 2, Math.min(1920 - vw / s / 2, (M.x0 + M.x1) / 2)); L.hy *= s / L.s; L.s = s; if (v === "l" && vw / s > 1920) L.xc = vw / s / 2 - Math.min(800, vw / s - 1920);   
    L.hy = Math.max(mt + (M.hz - q.verh) * s, Math.min(vis - mb - (q.niz - M.hz) * s, L.hy)); return L;
  };
  function list_(M, v, vw, vh) {
    var s, r, hy, xc; if (v === "l") { s = Math.max(vh / 1000, vw / 1920); if (vw / s < 1440) s = vw / 1440; s = Math.min(s, vh / 890); r = vh / s; hy = r > 1000 ? Math.max(r - (M.H - 4 - M.hz), M.hz + (r - 1000) * .46) * s : (M.hz - Math.max(0, Math.min(110, (1000 - r) * .7))) * s; xc = vw / s > 1920 ? 960 : Math.max(vw / s / 2, Math.min(1920 - vw / s / 2, (M.x0 + M.x1) / 2)); }
    else { s = vw / 900; r = vh / s; hy = Math.max(r - (M.H - 4 - M.hz), 340 + (r - 631) * .46) * s; xc = 450; } return { s: s, hy: hy, xc: xc };
  }
  H.classList.add("js"); e.style.cssText = "position:absolute;visibility:hidden;width:1px;height:100vh;height:100lvh"; H.appendChild(e); vw = H.clientWidth || innerWidth; vh = Math.max(innerHeight, e.offsetHeight); e.style.height = "100svh"; vis = Math.min(vh, innerHeight, e.offsetHeight || vh); H.removeChild(e);
  v = vw >= vh * 1.07 ? "l" : "p"; M = M[v]; L = P.list(M, v, vw, vh, vis); u = v === "l" ? Math.min(vw / 1728, vh / 1080) : Math.min(vw / 390, vh / 780); h = (v === "l" ? 1350 : 2100) * L.s; w = M.vw * L.s; x = vw / 2 - L.xc * L.s;
  function kl(a, b, x) { return Math.max(a, Math.min(b, x)); }
  W.MAL = { l: "data:image/webp;base64,UklGRhgBAABXRUJQVlA4IAwBAACwBgCdASooABwAPtFco04oJSKiKrgMAQAaCWMAp0feA09J35knpOR6NYj8XZ3gGT6r2XXiRkhWS53LZGpo0AD++SotOv7DcH14dVqh5EqTchhJUF6nWzJFejD8i1S8FhuoNLANMFgfbhHWTPVOG63ww3J+AczsWfOUc2JF8GdBq9jOzamOVDtoP2SgjiouNZT7Bodk19W8wXnCSA5LfUa+d/NXFxKe/qXEZplcEKFYaAE2yOXQMUnMiQrk8rqkkVDlKhLV8yw4Sskww5FQRZAg86PDK65LxXrIbYSrSZVWyaPEvPN21uIzoVIEgJ+rX8KtiKgI2LxD4NCepCB6vZmC0EfOvhEsK0hqAAAA", p: "data:image/webp;base64,UklGRsYAAABXRUJQVlA4ILoAAACwBQCdASoUAC8APtFcqU4oJSQiKrgKAQAaCWUAvKQeRd3dIsUz6MP4GrcrQuLLJv+VQR2GB0AA/vK0uL8PfhOVbEcLE+z834jM+jDspGLaKMqzB4mYwCehM38mL8Xz0/I1c3PfvR9QMKf0V+PMt9JLv0BizzV6zULGF/TTO96OP9hcRQWV/yCqAB55EskQrhHf5dc/yzQg0pqv54AUYAMQa2qN5XkEAAGbHb90mRgOua/1+MD7xzMAAAA=" }; H.dataset.vid = v; var c = H.style; c.setProperty("--u", u.toFixed(4)); c.setProperty("--vh", vh + "px"); c.setProperty("--fi", "url(img/zap-" + v + "0.webp),url(" + W.MAL[v] + ")"); c.setProperty("--fs", w + "px " + h + "px"); c.setProperty("--fp", (w >= vw ? kl(vw - w, 0, x) : x) + "px " + kl(Math.min(0, vh - h), 0, L.hy - (M.hz + (v === "l" ? 1350 : 2100) - M.H + 4) * L.s) + "px");
  /* карты первого экрана едут вместе со страницей, позади её самой */
  function vpered(a, i) { var l = document.createElement("link"); l.rel = "preload"; l.as = "image"; l.href = a; l.fetchPriority = i; document.head.appendChild(l); }
  vpered("img/zap-" + v + "0.webp", "high"); if (!k.saveData && W.WebGL2RenderingContext) ["k-shum", "k-kupol-mal", "k-pe-" + v, "k-imya-" + v, "k-nebo"].forEach(function (n) { vpered("kart/" + n + ".webp", "low"); });
})();
