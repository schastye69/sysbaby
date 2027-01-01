/* sys.baby OS — core/lazy.js: ЕДИНСТВЕННЫЙ загрузчик кода по требованию (D-1824-LAZY-LOADER-ONE, v187).
 * Код поднимается только из ТАБЛИЦЫ ниже: имя → путь файла дерева рядом с core/shell.js этой же страницы (personal — os/,
 * business — os/ под корнем своего адреса), с той же меткой сборки ?b=. Строка извне путём стать не может: имени нет в
 * таблице — отказ. Под CSP script-src 'self' + хеши. Сторожат no-foreign-code-check (createElement("script") — только
 * здесь, и src — только из таблицы) и self-check-shared-same-code-check.
 *
 * КОМНАТЫ ПО ОТКРЫТИЮ (решение 9 основателя, D-1836-ROOMS-ON-OPEN). Комната из ROOMS при старте НЕ грузит свой код:
 * в реестр встаёт её паспорт (имя, ящик, права, цвет, размер — то, что видят полка, поиск, терминал, опись мест
 * хранения), а код поднимается по первому открытию через ту же таблицу TABLE. Настоящий файл комнаты, загрузившись,
 * регистрирует себя тем же registerApp — паспорт заменяется, окно перерисовывается. Не загрузилось (нет сети и нет
 * полки) — обычная карточка «не открылась» с кнопкой «попробовать снова». Байты комнаты всё равно приходят заранее:
 * os/index.html держит <link rel="sb-precache"> на каждый путь таблицы, работник кладёт их на полку в простое —
 * значит, открыть комнату можно и без сети. Паспорт обязан совпадать с регистрацией самой комнаты (кроме render):
 * сторожит lazy-rooms-check; число комнат, грузящихся при старте, — apps-lazy-loaded-ratchet-check.
 * В business паспорт комнаты personal отвергает реестр издания (core/edition.js) — как отвергал саму комнату. */
(function () {
  "use strict";
  var TABLE = Object.freeze({ selfcheck: "core/selfcheck.js", solitaire: "apps/solitaire/solitaire.js", morg: "core/morg.js" });
  var waits = {};
  window.sbLazy = function (name, done) {
    var rel = Object.prototype.hasOwnProperty.call(TABLE, name) ? TABLE[name] : null;
    var shell = document.querySelector('script[src*="core/shell.js"]');
    if (!rel || !shell) { done(false); return; }
    if (waits[name] === true) { done(true); return; }
    if (waits[name]) { waits[name].push(done); return; }
    waits[name] = [done];
    var el = document.createElement("script");
    el.src = shell.getAttribute("src").replace("core/shell.js", rel);
    el.onload = el.onerror = function (e) {
      var q = waits[name], loaded = e.type === "load";
      waits[name] = loaded ? true : null;
      if (!loaded) el.remove();
      q.forEach(function (f) { f(loaded); });
    };
    document.head.appendChild(el);
  };

  /* Паспорта комнат по открытию. Поля — ровно те, что комната даёт registerApp, кроме render. */
  var ROOMS = {
    solitaire: {
      needs: ["диск"],
      keeps: ["sysbaby.solitaire.v1"],
      hidden: true,
      offDesk: "открывается подарком",
      why: "why.solitaire",
      title: "Solitaire",
      label: "Solitaire",
      i18n: { ru: { title: "Пасьянс", label: "Пасьянс" }, ee: { title: "Pasjanss", label: "Pasjanss" } },
      color: "linear-gradient(160deg,#5fbf8a 0%,#2e8a5c 52%,#154a30 100%)",
      icon: "",
      size: { w: 640, h: 620 },
      retranslate: true
    }
  };
  window.sbLazyRooms = function () { return Object.keys(ROOMS); };
  /* Глубокая копия паспорта без разбора JSON (D-1843-V187-BOARD-FIXES): в паспорте только строки, числа, флаги, списки и
     простые объекты; голый JSON.parse здесь поднимал храповик json-parse-guarded выше базы. */
  function copyOf(v) {
    if (Array.isArray(v)) return v.map(copyOf);
    if (v && typeof v === "object") { var o = {}; Object.keys(v).forEach(function (k) { o[k] = copyOf(v[k]); }); return o; }
    return v;
  }
  function passport(id) {
    var failed = false, def = copyOf(ROOMS[id]);
    def.render = function (win) {
      var host = win && win.el ? win.el.querySelector(".window-body") : null;
      if (failed) { failed = false; if (host) host.removeAttribute("aria-busy"); throw new Error("room code not loaded: " + id); }
      if (host) host.setAttribute("aria-busy", "true");
      window.sbLazy(id, function (loaded) {
        var now = window.SysBaby && window.SysBaby.apps ? window.SysBaby.apps[id] : null;
        if (host) host.removeAttribute("aria-busy");
        if (!loaded || !now || now === def) failed = true;
        if (typeof window.getOpenWindow === "function" && window.getOpenWindow(id) && typeof window.renderApp === "function") window.renderApp(id);
      });
    };
    return def;
  }
  if (typeof window.registerApp === "function") {
    Object.keys(ROOMS).forEach(function (id) { window.registerApp(id, passport(id)); });
  }
})();
