/*
 * install.js — ПОСТАВИТЬ sys.baby НА ЭКРАН ОДНИМ НАЖАТИЕМ (D-293).
 *
 * ПОВОД. Основатель 25.09.2026: «как возможно сделать так, чтобы
 * пользователь одним нажатием смог создать ярлык sys.baby на рабочем столе
 * абсолютно на любой операционной системе, пока мы не разработали
 * приложение для всех операционных систем».
 *
 * ЧТО ЗНАЕТ ПРАВДА (проверено 25.09.2026):
 *   • Chrome, Edge, Opera, Samsung Internet — на Windows, macOS, Linux,
 *     ChromeOS и Android — дают странице событие beforeinstallprompt: одно
 *     нажатие на своей кнопке, и браузер ставит систему как приложение
 *     (значок на столе и в меню, своё окно). Манифест для этого есть с v150.
 *   • Chrome и Edge с версии 148 имеют navigator.install(), но сам его вид
 *     ещё ничего не обещает: в Chromium 158 вызов без настоящего предложения
 *     может не ответить вовсе, и подсказка не вставала никогда (v186,
 *     D-1741). Поэтому «одно нажатие» — только когда браузер его реально
 *     предложил (beforeinstallprompt); иначе — свой путь, два шага и почему.
 *   • Safari на iPhone и iPad странице такой кнопки не даёт: ставит только
 *     человек — «Поделиться» → «На экран Домой». Здесь система не делает
 *     вид, что умеет больше: показывает эти два шага. И говорит правду,
 *     которую иначе узнают слишком поздно: у значка на iPhone и iPad СВОЁ
 *     хранилище, отдельное от Safari, — написанное в Safari в нём не
 *     появится; перенос — экспортом данных аккаунта здесь и импортом там.
 *   • Safari на Mac: «Файл» → «Добавить в Dock».
 *   • Firefox на Windows с версии 143 ставит сайт своей кнопкой
 *     «веб-приложения» в адресной строке (support.mozilla.org,
 *     «Use web apps in Firefox for Windows»); странице он кнопки не даёт,
 *     поэтому названы эти два шага. На macOS и Linux Firefox сайты как
 *     приложения не ставит — так и сказано, и назван браузер, который ставит.
 *     (Прежде эта строка говорила «Firefox на столе не ставит» обо всех
 *     компьютерах — исправлено 25.09.2026 по странице поддержки Mozilla.)
 *
 * КОГДА ГОВОРИТ. Один раз, при первом входе, на свободном столе — карточкой
 * (D-1944, слово основателя 30.12.2026); отказ помнится навсегда. Дальше —
 * отдельный пункт Настроек и быстрые действия, куда человек пришёл сам.
 *
 * Охраняется tools/install-check.mjs.
 */
(function () {
  "use strict";
  var doc = document;
  var deferred = null;          /* событие браузера, если он его дал */
  var installed = false;

  var UI = {
    en: {
      row: "put sys.baby on this screen", rowSub: "Its own icon and its own window — without the browser around it. Nothing is stored and nothing is sent.",
      go: "put on this screen", done: "sys.baby is on this screen", doneSub: "Open it from the icon — it starts in its own window.",
      here: "already on this screen", palette: "put sys.baby on this screen",
      guideTitle: "Two taps, and it is on the screen",
      ios1: "Tap «Share» at the bottom of Safari (the square with the arrow). On newer iPhones tap «⋯» first.", ios2: "Choose «Add to Home Screen».",
      ios1x: "In Chrome and other iPhone browsers tap «Share» — in Chrome it is on the right of the address bar.",
      crWhy: "Chrome offers one-tap install once you have spent half a minute on the page and tapped it at least once — or it stays silent because sys.baby is already on this device. Until then, through its menu:",
      cra1: "Tap ⋮ at the top right of Chrome.", cra2: "Choose «Install app» or «Add to Home screen».",
      crd1: "Click the install icon at the right of the address bar (a screen with an arrow), or open the browser menu ⋮.", crd2: "Choose «Install sys.baby».",
      iosWarn: "On iPhone and iPad the icon gets its own storage, separate from Safari: what you wrote in Safari will not appear in it. To carry it over — Settings › Privacy: «Export this account's data» here, «Import a backup file» there.",
      mac1: "In Safari's menu choose «File».", mac2: "Choose «Add to Dock».",
      ff1: "Firefox on a Mac or on Linux does not put sites on the screen as apps.", ff2: "Open sys.baby in Chrome or Edge — the button there does it in one tap.",
      ffw1: "Click the web apps button in the address bar (Firefox 143 or later).", ffw2: "Firefox puts sys.baby on the taskbar — pin it if it asks.",
      other1: "Open the browser menu (⋮ or ⋯).", other2: "Choose «Install app» or «Add to Home screen».",
      close: "Done",
      ofTitle: "Get", ofSub: "Opens with one tap, full screen. Works offline too.", ofGo: "Get the app", ofNo: "Not now", ofFor: "Android, iPhone, iPad and computer", ofTwo: "Two taps, and it is on your screen.", ofShare: "Share", ofShareSub: "on newer iPhones tap «⋯» first", ofHome: "Add to Home Screen", ofDone: "Done", ofDoneSub: "The icon is already on your screen."
    },
    ru: {
      row: "поставить sys.baby на этот экран", rowSub: "Свой значок и своё окно — без браузера вокруг. Ничего не хранится и никуда не уходит.",
      go: "поставить на экран", done: "sys.baby стоит на экране", doneSub: "Открывайте со значка — она встанет в своём окне.",
      here: "уже стоит на этом экране", palette: "поставить sys.baby на экран",
      guideTitle: "Два нажатия — и она на экране",
      ios1: "Нажмите «Поделиться» внизу Safari (квадрат со стрелкой). В новых iPhone сначала «⋯».", ios2: "Выберите «На экран Домой».",
      ios1x: "В Chrome и других браузерах на iPhone нажмите «Поделиться» — в Chrome он справа в адресной строке.",
      crWhy: "Chrome предлагает поставить одним нажатием, когда вы пробыли на странице полминуты и хотя бы раз нажали на неё, — или молчит, потому что sys.baby уже стоит на этом устройстве. До тех пор — через его меню:",
      cra1: "Нажмите ⋮ справа вверху Chrome.", cra2: "Выберите «Установить приложение» или «Добавить на главный экран».",
      crd1: "Нажмите значок установки справа в адресной строке (экран со стрелкой) или откройте меню браузера ⋮.", crd2: "Выберите «Установить sys.baby».",
      iosWarn: "На iPhone и iPad у значка своё хранилище, отдельное от Safari: написанное в Safari в нём не появится. Перенести — Настройки › Приватность: «Экспортировать данные аккаунта» здесь и «Импортировать резервную копию» там.",
      mac1: "В меню Safari выберите «Файл».", mac2: "Выберите «Добавить в Dock».",
      ff1: "Firefox на Mac и на Linux не ставит сайты на экран как приложения.", ff2: "Откройте sys.baby в Chrome или Edge — там кнопка сделает это одним нажатием.",
      ffw1: "Нажмите в адресной строке кнопку веб-приложений (Firefox 143 и новее).", ffw2: "Firefox поставит sys.baby на панель задач — закрепите, если он спросит.",
      other1: "Откройте меню браузера (⋮ или ⋯).", other2: "Выберите «Установить приложение» или «Добавить на главный экран».",
      close: "Понятно",
      ofTitle: "Скачайте", ofSub: "Открывается одним касанием, во весь экран. Работает и без интернета.", ofGo: "Скачать приложение", ofNo: "Не сейчас", ofFor: "Android, iPhone, iPad и компьютер", ofTwo: "Два касания, и он на вашем экране.", ofShare: "Поделиться", ofShareSub: "в новых iPhone сначала «⋯»", ofHome: "На экран «Домой»", ofDone: "Готово", ofDoneSub: "Значок уже на вашем экране."
    },
    ee: {
      row: "pane sys.baby sellele ekraanile", rowSub: "Oma ikoon ja oma aken — ilma brauserita ümber. Midagi ei salvestata ega saadeta.",
      go: "pane ekraanile", done: "sys.baby on ekraanil", doneSub: "Ava see ikoonilt — see avaneb oma aknas.",
      here: "juba sellel ekraanil", palette: "pane sys.baby ekraanile",
      guideTitle: "Kaks puudutust ja see on ekraanil",
      ios1: "Puuduta Safari all «Jaga» (ruut noolega). Uuematel iPhone’idel enne «⋯».", ios2: "Vali «Lisa avakuvale».",
      ios1x: "Chrome'is ja teistes iPhone'i brauserites puuduta «Jaga» — Chrome'is on see aadressiriba paremal.",
      crWhy: "Chrome pakub ühe puudutusega paigaldust, kui olete lehel olnud pool minutit ja seda vähemalt korra puudutanud, — või vaikib, sest sys.baby on selles seadmes juba olemas. Seni menüü kaudu:",
      cra1: "Puuduta Chrome'i paremas ülanurgas ⋮.", cra2: "Vali «Installi rakendus» või «Lisa avakuvale».",
      crd1: "Klõpsa aadressiriba paremas servas paigaldusikooni (ekraan noolega) või ava brauseri menüü ⋮.", crd2: "Vali «Installi sys.baby».",
      iosWarn: "iPhone'is ja iPadis saab ikoon oma salvestusruumi, Safarist eraldi: Safaris kirjutatu selles ei ilmu. Ülekandmiseks — Seaded › Privaatsus: «Ekspordi selle konto andmed» siin ja «Impordi varukoopia fail» seal.",
      mac1: "Vali Safari menüüs «Fail».", mac2: "Vali «Lisa Docki».",
      ff1: "Firefox Macis ja Linuxis ei pane saite ekraanile rakendustena.", ff2: "Ava sys.baby Chrome'is või Edge'is — seal teeb nupp seda ühe puudutusega.",
      ffw1: "Klõpsa aadressiribal veebirakenduste nuppu (Firefox 143 või uuem).", ffw2: "Firefox paneb sys.baby tegumiribale — kinnita see, kui ta küsib.",
      other1: "Ava brauseri menüü (⋮ või ⋯).", other2: "Vali «Installi rakendus» või «Lisa avakuvale».",
      close: "Selge",
      ofTitle: "Laadige alla", ofSub: "Avaneb ühe puudutusega, täisekraanil. Töötab ka internetita.", ofGo: "Laadi rakendus alla", ofNo: "Mitte praegu", ofFor: "Android, iPhone, iPad ja arvuti", ofTwo: "Kaks puudutust ja see on teie ekraanil.", ofShare: "Jaga", ofShareSub: "uuematel iPhone’idel esmalt «⋯»", ofHome: "Lisa avakuvale", ofDone: "Valmis", ofDoneSub: "Ikoon on juba teie ekraanil."
    }
  };
  function lang() { try { return window.sbLang ? window.sbLang() : "en"; } catch (e) { return "en"; } }
  function t(k) {
    /* ОТКАТ: языка нет в словаре — английский, как у словаря ядра (sbTIn). */
    var L = UI[lang()] || UI.en;
    /* ОТКАТ: ключа нет в языке — английский ключ. */
    return L[k] || UI.en[k] || k;
  }

  function standalone() {
    try {
      if (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: window-controls-overlay)").matches || window.matchMedia("(display-mode: minimal-ui)").matches)) return true;
    } catch (e) { /* ignore */ }
    return window.navigator.standalone === true;
  }
  /* Какой путь у этого браузера — по тому, что он умеет, а не по имени,
     где это возможно; имя спрашивается только там, где умения не видно. */
  function platform() {
    var ua = String(navigator.userAgent || "");
    var touchMac = /Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
    if (/iPhone|iPad|iPod/.test(ua) || touchMac) return "ios";
    if (/Firefox\//.test(ua) && /Windows/.test(ua)) return "firefox-win";
    if (/Firefox\//.test(ua) && !/Android/.test(ua)) return "firefox";
    if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome\/|Chromium\/|Edg\//.test(ua)) return "mac";
    /* Chrome, Edge, Opera, Samsung Internet: ставят сами, но предлагают не
       сразу (web.dev, «install criteria»: полминуты на странице и одно
       нажатие) и молчат, если система уже стоит. Пока молчат — их меню. */
    if (/Chrome\/|Chromium\/|Edg\/|OPR\/|SamsungBrowser\//.test(ua)) return "chromium";
    return "other";
  }
  function state() {
    if (installed || standalone()) return "installed";
    if (deferred) return "prompt";   /* D-1741: «prompt» — только настоящее предложение браузера */
    return "guide";
  }

  window.addEventListener("beforeinstallprompt", function (ev) {
    /* Браузер предлагает свою плашку — система её откладывает: ставить или
       нет, человек решит своей кнопкой, а не всплывающим окном. */
    try { ev.preventDefault(); } catch (e) { /* ignore */ }
    deferred = ev;
    announce();
  });
  window.addEventListener("appinstalled", function () { installed = true; deferred = null; announce(); });
  function announce() { try { doc.dispatchEvent(new CustomEvent("sysbaby:install-state", { detail: { state: state() } })); } catch (e) { /* ignore */ } }

  /* Два шага у каждого пути. Ключи спрашивает и закон (keys) — слова
     подсказки берутся отсюда, а не из памяти закона. */
  var STEPS = { ios: ["ios1", "ios2"], mac: ["mac1", "mac2"], firefox: ["ff1", "ff2"], "firefox-win": ["ffw1", "ffw2"], other: ["other1", "other2"] };
  /* Шаги, которые зависят не только от пути, но и от устройства: у Chrome
     на Android меню справа вверху, на компьютере — значок в адресной строке;
     на iPhone «Поделиться» у Safari внизу, у Chrome — в адресной строке. */
  function stepsOf(p) {
    var ua = String(navigator.userAgent || "");
    if (p === "chromium") return /Android/.test(ua) ? ["cra1", "cra2"] : ["crd1", "crd2"];
    if (p === "ios" && /CriOS|EdgiOS|FxiOS|OPiOS/.test(ua)) return ["ios1x", "ios2"];
    return STEPS[p] || STEPS.other; /* ОТКАТ: путь не распознан — общий путь через меню браузера. */
  }
  function keys() { return Object.keys(UI.en); }
  function guideHtml(p) {
    var steps = stepsOf(p);
    return '<div class="sb-install-guide" role="dialog" aria-modal="true" aria-label="' + esc(t("guideTitle")) + '" data-platform="' + p + '">' +
      '<div class="sig-box"><h3>' + esc(t("guideTitle")) + "</h3>" +
      (p === "chromium" ? '<p class="sig-why">' + esc(t("crWhy")) + "</p>" : "") +
      "<ol>" + steps.map(function (k) { return "<li>" + esc(t(k)) + "</li>"; }).join("") + "</ol>" +
      (p === "ios" ? '<p class="sig-warn">' + esc(t("iosWarn")) + "</p>" : "") +
      '<button type="button" class="btn primary sig-close">' + esc(t("close")) + "</button></div></div>";
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function showGuide() {
    var old = doc.querySelector(".sb-install-guide");
    if (old) old.remove();
    var wrap = doc.createElement("div");
    wrap.innerHTML = guideHtml(platform());
    var g = wrap.firstChild;
    doc.body.appendChild(g);
    /* Esc закрывает подсказку, как любое окно системы (доска H4: press-and-rest — подсказка без Esc
       стояла над столом, и ни одна комната больше не открывалась). */
    var esc = function (ev) { if (ev.key === "Escape") close(); };
    var close = function () { doc.removeEventListener("keydown", esc, true); if (g.parentNode) g.parentNode.removeChild(g); };
    doc.addEventListener("keydown", esc, true);
    g.querySelector(".sig-close").addEventListener("click", close);
    g.addEventListener("click", function (ev) { if (ev.target === g) close(); });
    try { g.querySelector(".sig-close").focus(); } catch (e) { /* ignore */ }
    return "guide";
  }
  function done() {
    installed = true; announce();
    if (window.showToast) window.showToast(t("done"), t("doneSub"), "", true, "toast-calm", "confirm");
  }

  function go() {
    if (state() === "installed") { if (window.showToast) window.showToast(t("here"), t("doneSub"), "", true, "toast-calm", "confirm"); return Promise.resolve("installed"); }
    if (deferred && typeof deferred.prompt === "function") {
      var ev = deferred; deferred = null;
      try { ev.prompt(); } catch (e) { return Promise.resolve(showGuide()); }
      return Promise.resolve(ev.userChoice).then(function (c) {
        if (c && c.outcome === "accepted") { done(); return "accepted"; }
        announce(); return "dismissed";
      }, function () { return "dismissed"; });
    }
    /* D-1741: без предложения браузера — сразу свой путь (два шага и почему), а не вызов, который может не ответить. */
    return Promise.resolve(showGuide());
  }

  /* ── ПРЕДЛОЖЕНИЕ СКАЧАТЬ ПРИЛОЖЕНИЕ (D-1944-APP-OFFER; основатель 30.12.2026: «когда человек заходит первый раз на Personal
     Home или Business Home, должно вылезать красивое предложение скачать наше приложение») ──
     Один раз на устройство, на свободном столе, и больше никогда: дальше оно живёт отдельным пунктом «Настроек». */
  var ROOT = ((doc.currentScript && doc.currentScript.src) || "").replace(/os\/core\/install\.js.*$/, "").replace(/core\/install\.js.*$/, "../");
  var SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.6M8.2 7 12 3.2 15.8 7M7.5 10.2H6A1.8 1.8 0 0 0 4.2 12v7A1.8 1.8 0 0 0 6 20.8h12a1.8 1.8 0 0 0 1.8-1.8v-7a1.8 1.8 0 0 0-1.8-1.8h-1.5"/></svg>';
  var HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.6"/><path d="M12 8.2v7.6M8.2 12h7.6"/></svg>';
  var DOTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.4v.01M12 12v.01M12 18.6v.01" stroke-width="2.8"/></svg>';
  var born = Date.now(), offerEl = null;
  function bh() { return window.SB_EDITION ? true : false; }
  function name() { return bh() ? "Business Home" : "Personal Home"; }
  function pic(f) { return ROOT + "art/app/" + f + ".webp"; }
  function sheet(then) {   /* стиль приходит с первым показом, первому экрану он не нужен */
    var l = doc.querySelector('link[data-late="timeline"]');   /* один файл на перемотку и предложение */
    if (!l || l.sheet) { then(); return; }
    l.addEventListener("load", then, { once: true }); l.rel = "stylesheet";
  }
  function icon(k) { return /2$/.test(k) ? HOME : k.indexOf("ios") === 0 ? SHARE : DOTS; }
  function face(mode) {   /* mode: go — одно нажатие; steps — два шага; done — стоит */
    var p = platform(), h = bh() ? "bh" : "ph";
    var art = '<div class="of-a"><picture><source media="(max-width: 719px)" srcset="' + pic(h + "s") + '"><img class="of-m" alt="" draggable="false" src="' + pic(h) + '"></picture>' + (h === "ph" ? '<img class="of-z" alt="" draggable="false" src="' + pic("znak") + '">' : "") + "</div>";
    var body = mode === "done" ? '<h2>' + esc(t("ofDone")) + "</h2><p>" + esc(t("ofDoneSub")) + '</p><div class="of-b"><button type="button" class="of-go" data-of="no">' + esc(t("close")) + "</button></div>"
      : mode === "steps" ? "<h2>" + esc(t("ofTitle")) + "<br>" + name() + "</h2><p>" + esc(t("ofTwo")) + '</p><ol class="of-s">' + (p === "ios" ? '<li><i>' + SHARE + "</i><span>" + esc(t("ofShare")) + "<small>" + esc(t("ofShareSub")) + "</small></span></li><li><i>" + HOME + "</i><span>" + esc(t("ofHome")) + "</span></li>"
        : stepsOf(p).map(function (k) { return "<li><i>" + icon(k) + "</i><span>" + esc(t(k)) + "</span></li>"; }).join("")) + '</ol><div class="of-b"><button type="button" class="of-go" data-of="no">' + esc(t("close")) + "</button></div>"
      : "<h2>" + esc(t("ofTitle")) + "<br>" + name() + "</h2><p>" + esc(t("ofSub")) + '</p><div class="of-b"><button type="button" class="of-go" data-of="go">' + esc(t("ofGo")) + '</button><button type="button" class="of-no" data-of="no">' + esc(t("ofNo")) + '</button></div><div class="of-g">' + esc(t("ofFor")) + "</div>";
    return '<div class="of-k' + (h === "bh" ? " bh" : "") + (mode === "steps" ? " sh" : "") + '" tabindex="-1">' + art + '<div class="of-t">' + body + "</div></div>";
  }
  function closeOffer() {
    if (!offerEl) return;
    var el = offerEl; offerEl = null; doc.removeEventListener("keydown", offerKey, true); el.classList.remove("on");
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 520);
  }
  function offerKey(ev) { if (ev.key === "Escape") { ev.stopPropagation(); closeOffer(); } }
  function showOffer(mode) { if (offerEl) { offerEl.innerHTML = face(mode); offerEl.firstChild.focus({ preventScroll: true }); } }
  function offer() {
    if (offerEl || state() === "installed") return;
    sheet(function () {
      offerEl = doc.createElement("div"); offerEl.className = "sb-of"; offerEl.setAttribute("role", "dialog"); offerEl.setAttribute("aria-modal", "true"); offerEl.setAttribute("aria-label", t("ofGo"));
      showOffer(platform() === "ios" ? "steps" : "go"); doc.body.appendChild(offerEl);
      offerEl.addEventListener("click", function (ev) {
        var b = ev.target.closest && ev.target.closest("[data-of]");
        if (ev.target === offerEl || (b && b.getAttribute("data-of") === "no")) { closeOffer(); return; }
        if (b) ask();
      });
      doc.addEventListener("keydown", offerKey, true);
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (offerEl) { offerEl.classList.add("on"); offerEl.firstChild.focus({ preventScroll: true }); } }); });
    });
  }
  /* «Скачать приложение»: где браузер предлагает — одно нажатие и его окно; где молчит — два его шага на той же карточке */
  function ask() {
    if (!deferred || typeof deferred.prompt !== "function") { showOffer("steps"); return; }
    var ev = deferred; deferred = null; var p;
    try { p = ev.prompt(); } catch (e) { showOffer("steps"); return; }
    Promise.resolve(ev.userChoice || p).then(function (c) { if (c && c.outcome === "accepted") { installed = true; announce(); showOffer("done"); } else closeOffer(); }, closeOffer);
  }
  /* Пора ли: Chrome предлагает не сразу (полминуты на странице и одно нажатие) — ему даётся время; остальным ждать нечего. */
  function offerReady() { return state() === "prompt" || platform() !== "chromium" || Date.now() - born > 40000; }
  /* Гостю приложение не предлагают: устройство может быть чужим, а стол гостя пуст и временный. Его увидит хозяин. */
  function guest() { try { return sessionStorage.getItem("sysbaby.space") === "incognito"; } catch (e) { return false; } }
  function offerCan() { return !window.SB_ARK && !guest() && state() !== "installed" && platform() !== "firefox"; }

  window.sbInstall = { state: state, platform: platform, go: go, t: t, keys: keys, offer: offer, offerReady: offerReady, offerCan: offerCan, face: face, sheet: sheet, ask: ask };
})();
