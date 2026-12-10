/* sys.baby OS — Браузер.
 *
 * ПОВОД, дословно от основателя 26.08.2026: «прошу совет сделать рабочий
 * прототип браузера. обязательно рабочий. и обязательно, чтобы работал на
 * телефоне».
 *
 * ГРАНИЦА, НАЗВАННАЯ ВСЛУХ. Чужую страницу внутри рамки показать удаётся НЕ
 * ВСЕГДА: большинство сайтов присылают X-Frame-Options или frame-ancestors и
 * запрещают себя показывать. Обойти это можно только сервером-посредником —
 * а у sys.baby серверной стороны нет и по обещанию не будет. Значит браузер
 * честен: где разрешают — рисует у себя, где нет — рядом всегда лежит выход
 * наружу.
 *
 * И ВТОРАЯ ГРАНИЦА, ЕЩЁ ВАЖНЕЕ ПЕРВОЙ. Изнутри страницы НЕЛЬЗЯ надёжно
 * узнать, отказал сайт или просто грузится медленно: кросс-доменную рамку
 * читать не дают. Поэтому здесь нет угадывания. Кнопка «Вкладкой» стоит на
 * виду с первой секунды — не как признание поражения, а как обычный путь.
 * Система, которая делает вид, будто знает, чего не знает, врёт дважды: и
 * когда угадала неверно, и когда угадала верно.
 *
 * ЧЕГО ЗДЕСЬ НЕТ И ПОЧЕМУ. Домашней страницы нет: пустое окно НИКУДА не
 * ходит. Это не вкус — в системе есть закон «ноль внешних запросов»
 * (liveworks-check), и браузер его соблюдает, а не отменяет. Первый запрос
 * делает человек, а не система.
 *
 * Охраняется tools/browser-check.mjs.
 */
(function () {
  "use strict";

  var doc = document;
  /* Чистота А: знака этой комнаты в малом наборе нет — значок не рисуется, остаётся слово (имя комнаты). */
  var ICON = "";

  var HIST_KEY = "sysbaby.browser.history";
  var MARK_KEY = "sysbaby.browser.marks";
  var SHUT_KEY = "sysbaby.browser.shut";      /* хозяева, закрывшиеся от рамки */
  var HIST_CAP = 200;

  function t(key, vars) { return typeof window.sbT === "function" ? window.sbT(key, vars) : key; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  /* ── ХРАНИЛИЩЕ ЧЕРЕЗ СВОЙ ЯЩИК · D-242 ──────────────────────────────────
     Здесь стояли свои обёртки над складом, и такие же были у каждой комнаты.
     Комната ходила на диск прямо, и ни одна строка системы не говорила,
     какие места ей принадлежат. Теперь диск виден через ящик, выданный по
     объявлению keeps/reads (см. registerApp ниже), а защита от закрытого
     хранилища живёт в ОДНОМ месте — os/core/rights.js.
     ЯЩИК СПРАШИВАЕТСЯ, А НЕ ЗАПОМИНАЕТСЯ: комната объявляется раньше, чем
     поднимается ядро прав. */
  function box() {
    return window.sbRights
      ? window.sbRights.box("browser")
      : { get: function () { return null; }, set: function () { return false; },
          remove: function () { return false; }, flush: function () { } };
  }
  function readJSON(k, dflt) {
    try { var v = box().get(k); return v ? JSON.parse(v) : dflt; }
    catch (err) { console.error("[browser] read failed", err); return dflt; }
  }
  function writeJSON(k, v) {
    try { box().set(k, JSON.stringify(v)); }
    catch (err) { console.error("[browser] write failed", err); }
  }

  /* ── РАЗБОР АДРЕСА — ЧИСТАЯ ФУНКЦИЯ ───────────────────────────────────
     Вынесена наружу нарочно: закон должен проверять разбор, не открывая
     ни одной страницы и не выходя в сеть. Тот же приём, что у хода краски
     (sbAccentForTime) и у срока заметки (sbNoteDue). */
  /* Адресом считается только http(s): «javascript://», «data://», «file://» и прочие
     схемы адресом не признаются и уходят в поиск как обычные слова.
     Охраняется tools/browser-scheme-allowlist-check.mjs. */
  var SCHEME = /^https?:\/\//i;
  window.sbBrowserIsWeb = function (url) { return typeof url === "string" && SCHEME.test(url); };
  var LOOKS_LIKE_HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/.*)?$/i;
  var LOOKS_LIKE_IP = /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/;
  var LOCALHOST = /^localhost(:\d+)?(\/.*)?$/i;
  window.sbBrowserResolve = function (raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return { kind: "none", url: "", label: "" };
    if (SCHEME.test(s)) return { kind: "url", url: s, label: s };
    if (LOOKS_LIKE_HOST.test(s) || LOOKS_LIKE_IP.test(s) || LOCALHOST.test(s)) {
      return { kind: "url", url: "https://" + s, label: s };
    }
    return { kind: "search", url: "https://duckduckgo.com/?q=" + encodeURIComponent(s), label: s };
  };

  window.sbBrowserHistory = function () { var v = readJSON(HIST_KEY, []); return Array.isArray(v) ? v : []; };
  window.sbBrowserBookmarks = function () { var v = readJSON(MARK_KEY, []); return Array.isArray(v) ? v : []; };
  function remember(url, label) {
    var h = window.sbBrowserHistory().filter(function (x) { return x.url !== url; });
    h.unshift({ url: url, label: label || url, at: Date.now() });
    writeJSON(HIST_KEY, h.slice(0, HIST_CAP));
  }
  window.sbBrowserBookmark = function (url, label) {
    if (!url) return null;
    var m = window.sbBrowserBookmarks().filter(function (x) { return x.url !== url; });
    m.unshift({ url: url, label: label || url, at: Date.now() });
    writeJSON(MARK_KEY, m);
    return m;
  };
  /* ── БРАУЗЕР НЕ УГАДЫВАЕТ. ОН ЗАПОМИНАЕТ (D-138) ──────────────────────
     ПОВОД: «прошу совет принять гениальное решение по браузеру» — со снимком,
     где вместо google.com серая пустота.

     ЧТО ПОКАЗАЛ ПРИБОР. Совет проверил все способы узнать изнутри, отказал
     сайт или нет: событие load, доступ к contentWindow, число вложенных рамок,
     длина истории, время до загрузки. РАЗНИЦЫ НЕТ НИ В ЧЁМ. google.com
     (запрещает) и example.com с Wikipedia (разрешают) отвечают одинаково:
     load сработал, SecurityError при доступе, ноль вложенных рамок, 216–223 мс.
     Значит система не может узнать. Точка.

     НО ЭТО ЗНАЕТ ЧЕЛОВЕК — МГНОВЕННО, ГЛАЗАМИ. И вот решение: система не
     угадывает, она ЗАПОМИНАЕТ. Пусто? Одно нажатие — страница открывается
     настоящей вкладкой, и этот хозяин записывается как закрывшийся. Больше
     этот сайт пустотой не встретит НИКОГДА: в следующий раз он сразу уходит
     вкладкой, а на его месте стоит наша честная карточка, а не серый лист.

     ПОЧЕМУ ЭТО ЛУЧШЕ СПИСКА, ЗАШИТОГО В КОД. Список устаревает молча: сайт
     разрешил показ — а мы всё ещё уводим вкладкой; запретил — а мы всё ещё
     показываем пустоту. Память человека не устаревает: она о ТОМ ЖЕ ВЕБЕ, в
     котором он живёт, и её всегда можно отменить одним нажатием («попробовать
     снова здесь»). Браузер становится лучше от того, что им пользуются, — и
     ни одного числа, вписанного Советом наугад. */
  function hostOf(url) {
    try { return new URL(url).host.toLowerCase(); } catch (e) { return ""; }
  }
  window.sbBrowserShutHosts = function () { var v = readJSON(SHUT_KEY, []); return Array.isArray(v) ? v : []; };
  window.sbBrowserIsShut = function (url) {
    var h = hostOf(url);
    return !!h && window.sbBrowserShutHosts().indexOf(h) !== -1;
  };
  window.sbBrowserMarkShut = function (url, shut) {
    var h = hostOf(url);
    if (!h) return;
    var list = window.sbBrowserShutHosts().filter(function (x) { return x !== h; });
    if (shut !== false) list.push(h);
    writeJSON(SHUT_KEY, list);
  };

  window.sbBrowserForget = function (url) {
    writeJSON(MARK_KEY, window.sbBrowserBookmarks().filter(function (x) { return x.url !== url; }));
    writeJSON(HIST_KEY, window.sbBrowserHistory().filter(function (x) { return x.url !== url; }));
  };

  var I = {
    back: sbZnak("back"),
    fwd: sbZnak("fwd"),
    again: "",   /* Чистота А: знака «обновить» в малом наборе нет — на кнопке слово */
    mark: sbZnak("star"),
    out: sbZnak("outward")
  };

  function markup() {
    return '<div class="app-browser">' +
      '<div class="br-bar">' +
        '<button type="button" class="br-btn br-back" aria-label="' + esc(t("br.back")) + '" title="' + esc(t("br.back")) + '">' + I.back + "</button>" +
        '<button type="button" class="br-btn br-fwd" aria-label="' + esc(t("br.fwd")) + '" title="' + esc(t("br.fwd")) + '">' + I.fwd + "</button>" +
        '<button type="button" class="br-btn br-again" aria-label="' + esc(t("br.again")) + '" title="' + esc(t("br.again")) + '">' + (I.again || '<span class="sb-word">' + esc(String(t("br.again")).toLowerCase()) + "</span>") + "</button>" +
        '<input class="br-url" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" ' +
          'placeholder="' + esc(t("br.placeholder")) + '" aria-label="' + esc(t("br.placeholder")) + '" />' +
        '<button type="button" class="br-btn br-mark" aria-label="' + esc(t("br.bookmark")) + '" title="' + esc(t("br.bookmark")) + '">' + I.mark + "</button>" +
        /* ВЫХОД НАРУЖУ СТОИТ ЗДЕСЬ ВСЕГДА. Не «когда не получилось» — система
           не умеет узнать, получилось ли, и делать вид не станет. */
        '<a class="br-btn br-out" href="about:blank" target="_blank" rel="noopener noreferrer" ' +
          'aria-label="' + esc(t("br.openTab")) + '" title="' + esc(t("br.openTab")) + '">' + I.out + "</a>" +
      "</div>" +
      '<div class="br-stage">' +
        '<div class="br-shut" hidden>' +
          '<div class="br-shut-host"></div>' +
          '<p class="br-shut-sub">' + esc(t("br.shut.sub")) + "</p>" +
          '<div class="br-shut-acts">' +
            '<a class="br-shut-go" href="about:blank" target="_blank" rel="noopener noreferrer">' + I.out + "<span>" + esc(t("br.openTab")) + "</span></a>" +
            '<button type="button" class="br-shut-retry">' + esc(t("br.shut.retry")) + "</button>" +
          "</div>" +
        "</div>" +
        '<div class="br-blank" hidden>' + esc(t("br.blank")) +
          ' <button type="button" class="br-blank-go">' + esc(t("br.blank.go")) + "</button></div>" +
        '<div class="br-empty">' +
          '<div class="br-empty-glyph">' + ICON + "</div>" +
          '<p class="br-empty-title">' + esc(t("br.empty.title")) + "</p>" +
          '<p class="br-empty-sub">' + esc(t("br.empty.sub")) + "</p>" +
          '<div class="br-marks"></div>' +
        "</div>" +
      "</div>" +
    "</div>";
  }

  function paintMarks(host) {
    var box = host.querySelector(".br-marks");
    if (!box) return;
    var marks = window.sbBrowserBookmarks().slice(0, 6);
    var hist = window.sbBrowserHistory().slice(0, 6);
    var list = marks.length ? marks : hist;
    if (!list.length) { box.innerHTML = ""; return; }
    box.innerHTML = '<div class="br-marks-head">' +
        esc(marks.length ? t("br.saved") : t("br.recent")) + "</div>" +
      list.map(function (m) {
        return '<button type="button" class="br-mark-item" data-go="' + esc(m.url) + '">' +
          esc(m.label || m.url) + "</button>";
      }).join("");
  }

  function render(win) {
    var host = win && win.el ? win.el.querySelector(".window-body") : null;
    if (!host) return;
    /* Прокрутка человека переживает перерисовку — средство оболочки, общее для
       всех приложений (D-098). Обёртка стоит ВПЛОТНУЮ к записи: закон смотрит
       на несколько строк назад, и этот же урок уже был оплачен смотровой. */
    var _sbKeep = window.sbKeepScroll ? window.sbKeepScroll(host) : null;
    host.innerHTML = markup();
    if (_sbKeep) _sbKeep();
    var app = host.querySelector(".app-browser");
    var stage = app.querySelector(".br-stage");
    var input = app.querySelector(".br-url");
    var out = app.querySelector(".br-out");
    var stack = [], at = -1, frame = null;

    function syncNav() {
      app.querySelector(".br-back").disabled = at <= 0;
      app.querySelector(".br-fwd").disabled = at >= stack.length - 1;
      app.querySelector(".br-again").disabled = at < 0;
      app.querySelector(".br-mark").disabled = at < 0;
    }
    function showShut(url) {
      stopFrame();
      var card = app.querySelector(".br-shut");
      app.querySelector(".br-blank").hidden = true;
      var em = app.querySelector(".br-empty");
      if (em) em.hidden = true;
      card.hidden = false;
      card.querySelector(".br-shut-host").textContent = hostOf(url);
      card.querySelector(".br-shut-go").href = url;
      input.value = url; out.href = url;
      remember(url, url);
      syncNav();
    }
    function stopFrame() {
      if (frame) { try { frame.src = "about:blank"; } catch (e) { } if (frame.parentNode) frame.parentNode.removeChild(frame); }
      frame = null;
    }
    function show(url, push) {
      /* Вторая стена: адрес мог прийти не из строки, а из сохранённой истории
         или закладок (их может принести чужая выгрузка). Не http(s) — не открываем. */
      if (!window.sbBrowserIsWeb(url)) return;
      if (push) { stack = stack.slice(0, at + 1); stack.push(url); at = stack.length - 1; }
      /* Хозяин, о котором человек уже сказал «пусто», встречается карточкой, а
         не серым листом. Рамка к нему даже не идёт — и запроса наружу нет. */
      if (window.sbBrowserIsShut(url)) return showShut(url);
      var card = app.querySelector(".br-shut");
      if (card) card.hidden = true;
      app.querySelector(".br-blank").hidden = false;
      var em0 = app.querySelector(".br-empty");
      if (em0) em0.hidden = true;
      if (!frame) {
        frame = doc.createElement("iframe");
        frame.className = "br-frame";
        frame.setAttribute("referrerpolicy", "no-referrer");
        /* Песочница: чужая страница работает как обычно (скрипты, формы, окна,
           загрузки), но увести ВЕРХНЮЮ страницу — нашу систему — на подделку не может:
           разрешения на навигацию верхнего окна здесь нет и быть не должно.
           Охраняется tools/iframe-sandbox-check.mjs. */
        frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads");
        frame.setAttribute("allow", "clipboard-write; fullscreen");
        frame.setAttribute("title", t("br.frameTitle"));
        /* Рамка ВСТАВЛЯЕТСЯ, а не заменяет собой сцену: карточка «пусто?» и
           карточка закрывшегося хозяина живут здесь же и стирать их нельзя.
           Прежняя строка stage.innerHTML = "" сносила их обе. */
        var em = stage.querySelector(".br-empty");
        if (em) em.hidden = true;
        stage.insertBefore(frame, stage.firstChild);
      }
      frame.src = url;
      input.value = url;
      out.href = url;
      remember(url, url);
      syncNav();
    }
    function go(raw, push) {
      var r = window.sbBrowserResolve(raw);
      if (r.kind === "none") return;
      show(r.url, push !== false);
    }

    input.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter") return;
      ev.preventDefault();
      go(input.value, true);
      try { input.blur(); } catch (e) { /* ignore */ }
    });
    app.querySelector(".br-back").addEventListener("click", function () {
      if (at <= 0) return; at--; show(stack[at], false);
    });
    app.querySelector(".br-fwd").addEventListener("click", function () {
      if (at >= stack.length - 1) return; at++; show(stack[at], false);
    });
    app.querySelector(".br-again").addEventListener("click", function () {
      if (at < 0) return; show(stack[at], false);
    });
    app.querySelector(".br-mark").addEventListener("click", function () {
      if (at < 0) return;
      window.sbBrowserBookmark(stack[at], stack[at]);
      if (window.showToast) window.showToast(t("br.bookmarked"), stack[at], "");
    });
    app.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-go]");
      if (b) go(b.getAttribute("data-go"), true);
    });

    /* «Пусто?» — единственное, что система спрашивает у человека, и
       спрашивает ровно один раз на хозяина. */
    app.querySelector(".br-blank-go").addEventListener("click", function () {
      if (at < 0) return;
      var url = stack[at];
      window.sbBrowserMarkShut(url, true);
      try { window.open(url, "_blank", "noopener"); } catch (e) { /* ignore */ }
      showShut(url);
    });
    app.querySelector(".br-shut-retry").addEventListener("click", function () {
      if (at < 0) return;
      window.sbBrowserMarkShut(stack[at], false);
      show(stack[at], false);
    });

    paintMarks(app);
    syncNav();

    /* Рамка не должна жить дальше своего окна: чужая страница, оставшаяся в
       документе после закрытия, продолжала бы работать и звучать. Оболочка
       убирает окно из документа через 110 мс после закрытия — но рамку надо
       гасить СРАЗУ, на сигнале, а не ждать уборки: эти сто десять миллисекунд
       чужая страница ещё грузится и ещё может заиграть. Слушаем настоящий
       сигнал оболочки (window:closed), а не выдуманный крючок. */
    /* ОДНА ПОДПИСКА НА ВЕСЬ СЕАНС (D-282). Здесь слушатель вешался на
       шину при КАЖДОМ открытии и не снимался никогда: сто открытий — сто
       слушателей, и каждое закрытие любого окна будило их все. Теперь
       открытие только называет, ЧТО гасить; слушает один. */
    killFrame = function () {
      if (frame) { try { frame.src = "about:blank"; } catch (e) { /* ignore */ } }
      if (frame && frame.parentNode) frame.parentNode.removeChild(frame);
      frame = null;
    };
    wireClosedOnce();
  }

  var killFrame = null, closedWired = false;
  function wireClosedOnce() {
    if (closedWired || !window.sbBus || typeof window.sbBus.on !== "function") return;
    closedWired = true;
    window.sbBus.on("window:closed", function (p) {
      if (!p || p.id !== "browser" || !killFrame) return;
      var k = killFrame; killFrame = null; k();
    });
  }

  if (typeof window.registerApp === "function") {
    window.registerApp("browser", {
      /* ЧТО НУЖНО, ЧТОБЫ ДЕЛАТЬ РАБОТУ (D-243). Комната НАЗЫВАЕТ нужду;
         есть ли она — измеряет прибор, а не она сама.
         Охраняется tools/alive-check.mjs. */
      needs: ["диск", "сеть", "чужое согласие"],
      offDesk: "не делает работу",
      /* ПРИЧИНА — СИСТЕМЕ, А НЕ КОММЕНТАРИЮ (D-243). */
      /* Причина — ключ словаря: на экран она идёт на языке человека (D-253). */
      why: "why.browser",
      /* СВОИ МЕСТА НА ДИСКЕ (D-242). Охраняется room-rights-check.mjs. */
      keeps: [HIST_KEY, MARK_KEY, SHUT_KEY],
      /* ── ВРЕМЕННО УБРАНО СО СТОЛА · решение D-186 ──────────────────────
         Основатель 27.08.2026: «прошу временно убрать те приложения, которые
         не несут пользы на данном этапе».
         ПРИЧИНА ИМЕННО ЗДЕСЬ: Страница внутри страницы: большинство сайтов запрещают себя показывать так, а остальным нужна сеть — то самое, без чего система нарочно умеет жить.
         ПРАВИЛО, ПО КОТОРОМУ ВЫБИРАЛИ: приложение, которое не может делать
         свою работу, — не приложение, а КАРТИНКА приложения. Такие сняты со
         стола, из полки и из палитры.
         УБРАНО, А НЕ УДАЛЕНО: код на месте, законы его по-прежнему проверяют,
         открыть по имени можно. Возврат — снятием одной строки. */
      hidden: true,
      title: "Browser",
      i18n: {
        ru: { title: "Браузер", label: "Браузер" },
        ee: { title: "Brauser", label: "Brauser" }
      },
      label: "Browser",
      color: "linear-gradient(160deg,#9fe0c8 0%,#3ec39a 52%,#1f8f70 100%)",
      icon: ICON,
      size: { w: 900, h: 640 },
      render: render
    });
  }
})();
