/* sys.baby OS — core/shell.js
 * Shell engine: helpers, event bus, theme/accent/mood, toasts, app registry,
 * window manager (drag/resize/snap/undo-close), dock, desktop icon grid,
 * boot engine + cinematic curtain, sign-in, deep links, Escape priority.
 * Depends on core/store.js only. Every cross-module touch is guarded. */
(function () {
  "use strict";

  /* =============================================================== helpers */
  var doc = document, root = doc.documentElement;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  var now = function () { return Date.now(); };
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  window.escapeHtml = escapeHtml;

  function readJSON(key, fallback) {
    try {
      var raw = window.sbDB ? window.sbDB.get(key) : null;
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return (v === null || v === undefined) ? fallback : v;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { if (window.sbDB) window.sbDB.set(key, JSON.stringify(value)); } catch (e) { if (window.console) console.error("[shell] write " + key, e); }
  }
  window.sbReadJSON = readJSON;
  window.sbWriteJSON = writeJSON;

  /* ── ПЕРЕРИСОВКА НЕ ДВИГАЕТ ТО, ЧТО ПРОКРУТИЛ ЧЕЛОВЕК (v60) ──────────────
     ПОВОД: основатель, дважды и с разных экранов. Сначала «Настройки»:
     «я нажимаю на кнопку about и меню улетает в начало». Потом «Письма»:
     «здесь снова телепорт. больше нигде не должно быть телепортов!».

     В v58 это чинилось внутри одного приложения, и правило было записано
     словами в шапке закона, а не в коде. Слова не исполняются: следующее
     приложение с прокручиваемой полосой получило тот же дефект, не нарушив
     ни строчки. Теперь это не приём, а СРЕДСТВО ОБОЛОЧКИ — одно на всех.

     ПОЧЕМУ ЭТО ВООБЩЕ СЛУЧАЕТСЯ. Приложения перерисовывают корпус целиком
     через innerHTML: так проще и так они устроены с самого начала. Но
     innerHTML УНИЧТОЖАЕТ узлы, а вместе с ними и прокрутку — своё положение
     в списке, свою полосу разделов, своё место в длинной ленте. Человек
     этого не просил: перерисовка — дело системы, прокрутка — дело человека.

     КАК УЗНАЁТСЯ ТОТ ЖЕ УЗЕЛ ПОСЛЕ ЗАМЕНЫ. Ссылку хранить нельзя — узел
     будет другим. Ключом служит место в разметке: имя тега, полный список
     классов и порядковый номер среди таких же внутри корпуса. Для полос и
     лент этого достаточно, а если разметка сменилась целиком — ключ просто
     не найдётся, и восстанавливать будет нечего. Это правильный исход:
     лучше ничего не восстановить, чем восстановить не туда.

     ВОЗВРАТ ИДЁТ СРАЗУ, в той же задаче, до отрисовки, — поэтому кадра с
     полосой в начале не бывает вовсе.

     Чего средство НЕ делает: не подводит полосу к активному разделу. Это
     был бы второй телепорт вместо первого. Требование самое скромное — где
     стояло, там и осталось. */
  window.sbKeepScroll = function (host) {
    if (!host || !host.querySelectorAll) return function () { };
    var keyOf = function (el) {
      return el.tagName + "." + (el.className && el.className.baseVal !== undefined
        ? el.className.baseVal : String(el.className || ""));
    };
    var seen = Object.create(null), kept = [];
    var all = [host].concat(Array.prototype.slice.call(host.querySelectorAll("*")));
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var l = el.scrollLeft || 0, t = el.scrollTop || 0;
      var k = keyOf(el);
      var n = seen[k] = (seen[k] === undefined ? 0 : seen[k] + 1);
      if (l > 0 || t > 0) kept.push({ k: k, n: n, l: l, t: t });
    }
    if (!kept.length) return function () { };
    return function restore() {
      var seen2 = Object.create(null);
      var all2 = [host].concat(Array.prototype.slice.call(host.querySelectorAll("*")));
      for (var j = 0; j < all2.length; j++) {
        var el2 = all2[j];
        var k2 = keyOf(el2);
        var n2 = seen2[k2] = (seen2[k2] === undefined ? 0 : seen2[k2] + 1);
        for (var m = 0; m < kept.length; m++) {
          if (kept[m].k !== k2 || kept[m].n !== n2) continue;
          var maxL = el2.scrollWidth - el2.clientWidth;
          var maxT = el2.scrollHeight - el2.clientHeight;
          if (maxL > 0) el2.scrollLeft = kept[m].l > maxL ? maxL : kept[m].l;
          if (maxT > 0) el2.scrollTop = kept[m].t > maxT ? maxT : kept[m].t;
          break;
        }
      }
    };
  };

  function rawGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function rawSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* §10 amnesiac */ } }

  var prefersReducedMedia = null;
  try { prefersReducedMedia = window.matchMedia("(prefers-reduced-motion: reduce)"); } catch (e) { prefersReducedMedia = null; }
  function systemReduced() { return !!(prefersReducedMedia && prefersReducedMedia.matches); }
  /* «Уменьшить прозрачность» устройства — умолчание своего выключателя «меньше прозрачности», как «меньше движения»:
     выбор человека в пульте всегда сильнее. */
  var prefersLessGlassMedia = null;
  try { prefersLessGlassMedia = window.matchMedia("(prefers-reduced-transparency: reduce)"); } catch (e) { prefersLessGlassMedia = null; }
  function systemLessGlass() { return !!(prefersLessGlassMedia && prefersLessGlassMedia.matches); }
  function reduced() { return root.getAttribute("data-motion") === "reduced"; }
  window.sbReducedMotion = reduced;

  /* responsive flags (§14) — two independent signals */
  function isTouch() {
    try { return window.matchMedia("(pointer: coarse)").matches; } catch (e) { return "ontouchstart" in window; }
  }
  var PHONE_MAX = 720;
  /* Полка внизу — только у телефона (D-636): на планшете и столе окна
     живут в верхней панели. */
  function dockShown() {
    if (!root.classList.contains("is-compact")) return false;
    return Object.keys(window.openWindows || {}).length > 0;
  }
  window.sbDockShown = function () { return !root.classList.contains("dock-empty"); };
  function applyFlags() {
    root.classList.toggle("is-touch", isTouch());
    /* ── ТЕЛЕФОН — ДО 720 px · решение D-636 (основатель 09.11.2026) ────────
       Планшет вертикально (≈720×1050) открывал окна листом во весь экран —
       «Сундук, Фонарь — во всю высоту/ширину». Лист и полка внизу — только
       у телефона; планшет 720 px шириной и больше — обычные плавающие окна,
       которые двигаются, а открытые окна — в верхней панели, без дока.
       Охраняется tools/planshet-check.mjs. */
    /* Телефон горизонтально (844×390) — тоже телефон (D-857-PHONE-BY-HEIGHT, глубокий аудит Б-4):
       по одной ширине он считался столом — ряд значков съедал 90 px из 390, окна плавали и были
       видны на 100–140 px, панели обрезались снизу. Палец и высота меньше 500 — лист и полка. */
    /* меряется экран устройства, а не окно: поднятая клавиатура планшета уменьшает окно, но не делает его телефоном */
    var scr = window.screen ? Math.min(window.screen.width || 9999, window.screen.height || 9999) : 9999;
    var shortPhone = isTouch() && window.innerHeight < 500 && scr < 500;
    root.classList.toggle("is-short", shortPhone);
    root.classList.toggle("is-compact", window.innerWidth < PHONE_MAX || shortPhone);
    if (window.sbBuildDock && applyFlags.ready) root.classList.toggle("dock-empty", !dockShown());
    root.classList.toggle("is-narrow", window.innerWidth <= 620);
  }
  applyFlags();
  applyFlags.ready = true;
  function compact() { return root.classList.contains("is-compact"); }

  /* ── ЧЕМ КОСНУЛИСЬ ПОСЛЕДНИМ (D-272) ─────────────────────────────────────
     ПОВОД, дословно от основателя 23.09.2026, со снимком планшета: «стоит мне
     нажать на любую иконку и она становится ярко серой».
     (hover: hover) спрашивает УСТРОЙСТВО, умеет ли оно наводить. Планшет с
     пером, клавиатурой-обложкой или тачпадом честно отвечает «да» — и после
     касания пальцем держит :hover на том месте, где палец был, пока не
     коснутся другого. Устройство умеет наводить, но коснулись его не мышью.
     Здесь система запоминает РОД последнего касания: мышь или палец (перо на
     нажатии — тоже палец: оно касается экрана). Каждое правило наведения в
     стилях спрашивает этот признак (html:not([data-input="touch"])), и
     наведение рисуется только тогда, когда его действительно делает мышь.
     Мышь, сдвинувшаяся после касания, возвращает наведение сразу.
     ПИШЕТСЯ ТОЛЬКО ПРИ СМЕНЕ РОДА. Запись в корень пересчитывает стиль всего
     документа (урок v64 о моргании): одно касание за другим того же рода не
     пишет ничего, и посреди переноса окна корень не трогается.
     Охраняется tools/same-look-check.mjs и hover-is-not-touch-check.mjs. */
  var inputKind = "";
  function setInputKind(kind) {
    if (kind === inputKind) return;
    inputKind = kind;
    root.setAttribute("data-input", kind);
  }
  (function () {
    var mouseFirst = false;
    try { mouseFirst = window.matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (e) { mouseFirst = !isTouch(); }
    setInputKind(mouseFirst ? "mouse" : "touch");
    doc.addEventListener("pointerdown", function (ev) {
      setInputKind(ev.pointerType === "mouse" ? "mouse" : "touch");
    }, { capture: true, passive: true });
    doc.addEventListener("pointermove", function (ev) {
      /* Перо, зависшее над экраном, наводит так же честно, как мышь. */
      if (ev.pointerType === "mouse" || (ev.pointerType === "pen" && !ev.buttons)) setInputKind("mouse");
    }, { capture: true, passive: true });
  })();
  window.sbInputKind = function () { return inputKind; };
  /* ── ПОЛЕ, ПРИШЕДШЕЕ КЛАВИШЕЙ TAB (D-746) ────────────────────────────────
     У текстового поля браузер включает :focus-visible при любом фокусе, и
     стили не отличат касание от Tab. Поле, в которое пришли клавишей Tab,
     получает класс sb-kfocus (латунная оправа поверх света по кромке);
     касание или щелчок его не дают. Пишется в само поле, не в корень.
     Охраняется tools/field-focus-light-check.mjs. */
  (function () {
    var byTab = false;
    var FIELD = "input:not([type]), input[type='text'], input[type='search'], input[type='password'], input[type='email'], input[type='url'], input[type='tel'], input[type='number'], textarea";
    doc.addEventListener("keydown", function (ev) { if (ev.key === "Tab") byTab = true; }, true);
    doc.addEventListener("pointerdown", function () { byTab = false; }, { capture: true, passive: true });
    doc.addEventListener("focusin", function (ev) {
      var t = ev.target;
      if (byTab && t && t.matches && t.matches(FIELD)) t.classList.add("sb-kfocus");
    }, true);
    doc.addEventListener("focusout", function (ev) {
      var t = ev.target;
      if (t && t.classList && t.classList.contains("sb-kfocus")) t.classList.remove("sb-kfocus");
    }, true);
  })();

  /* =================================================================== bus */
  var busMap = Object.create(null);
  var sbBus = {
    on: function (evt, fn) {
      if (typeof fn !== "function") return;
      (busMap[evt] || (busMap[evt] = [])).push(fn);
    },
    emit: function (evt, payload) {
      var list = busMap[evt];
      if (!list) return;
      for (var i = 0; i < list.length; i++) {
        try { list[i](payload); } catch (e) { if (window.console) console.error("[sbBus] " + evt, e); }
      }
    }
  };
  window.sbBus = sbBus;

  /* ==================================================================== anim
     Здесь же жил sbFetchWithTimeout — общий запрос наружу с отсечкой. Его
     единственным заказчиком была проба работ витрины; работы сняты (D-354),
     и запрос без заказчика стал дверью наружу, которую никто не открывает.
     Опись выходов описывает живое (D-235) — снят и он. */

  window.sbAnimateFigure = function (el, valueOrRange, fmt) {
    if (!el) return;
    var format = typeof fmt === "function" ? fmt : function (n) { return String(Math.round(n)); };
    var isRange = Array.isArray(valueOrRange);
    var to = isRange ? [num(valueOrRange[0], 0), num(valueOrRange[1], 0)] : [num(valueOrRange, 0)];
    var paint = function (vals) { el.textContent = isRange ? (format(vals[0]) + "–" + format(vals[1])) : format(vals[0]); };
    if (systemReduced() || reduced()) { paint(to); return; }
    var fromText = el.getAttribute("data-figure");
    var from = fromText ? JSON.parse(fromText) : to.map(function () { return 0; });
    if (from.length !== to.length) from = to.map(function () { return 0; });
    var start = performance.now(), dur = 500;
    function step(t) {
      var p = clamp((t - start) / dur, 0, 1);
      paint(to.map(function (v, i) { return from[i] + (v - from[i]) * p; }));
      if (p < 1) requestAnimationFrame(step);
      else el.setAttribute("data-figure", JSON.stringify(to));
    }
    el.setAttribute("data-figure", JSON.stringify(to));
    requestAnimationFrame(step);
  };

  /* ================================================= theme / accent / moods */
  var CC_KEY = "sysbaby.controlcenter.v1";
  var THEME_KEY = "sysbaby.theme.mode";      /* addition (§16.3 #2) */
  var ACCENT_KEY = "sysbaby.theme.accent";
  var MOOD_KEY = "sysbaby.wallpaper.mood";

  function ccAll() { var v = readJSON(CC_KEY, {}); return (v && typeof v === "object") ? v : {}; }
  function ccWrite(o) { writeJSON(CC_KEY, o); }

  /* Every setting setter below announces its change on one channel. This is
     the whole real-time-sync mechanism: the Control Center and the Pulse app
     both read the same stored value AND both listen to the same announcement,
     so a change made on either surface appears on the other in the same
     frame — not on the next open. (Found the honest way: the founder flipped
     the dock-dimming switch — then still labelled Auto-Hide, renamed when the
     dock stopped leaving the screen — in the quick panel while Pulse was open
     and watched the other switch not move.) */
  function announceSetting(kind, detail) {
    var payload = detail || {};
    payload.kind = kind;
    sbBus.emit("setting:changed", payload);
    try { doc.dispatchEvent(new CustomEvent("sysbaby:setting-changed", { detail: payload })); } catch (e) { /* ignore */ }
  }
  window.sbAnnounceSetting = announceSetting;

  window.sbGetControlToggle = function (key) {
    var all = ccAll();
    if (Object.prototype.hasOwnProperty.call(all, key)) return !!all[key];
    if (key === "motion") return systemReduced();          /* default ON under reduce-motion */
    if (key === "transparency") return systemLessGlass();  /* default ON under reduce-transparency */
    if (key === "autohide") return !isTouch();
    if (key === "sound") return true;
    if (key === "steps") return true;                      /* 200 последних шагов хранятся всегда, пока владелец не выключил (core/timeline.js) */
    /* Эстафета (D-286) включена с первого входа: она хранит только то, что
       и так было открыто, только на этом устройстве и под замком, и ничего
       не делает сама — лишь предлагает. Выключатель — в Приватности. */
    if (key === "baton") return true;
    /* ── УМОЛЧАНИЕ ДВЕРИ НАРУЖУ БЕРЁТСЯ У ОПИСИ (D-221) ──────────────────
       Не у этого файла: опись — единственный источник, и написать умолчание
       второй раз здесь значило бы завести вторую правду, которая однажды
       разойдётся с первой и обе будут называться умолчанием. */
    try {
      var doors = (window.SB_OUTWARD && window.SB_OUTWARD.doors) || [];
      for (var i = 0; i < doors.length; i++) {
        if (doors[i].toggle === key) return doors[i].default !== "off";
      }
    } catch (e) { /* ignore */ }
    return false;
  };
  window.sbSetControlToggle = function (key, on) {
    var all = ccAll();
    all[key] = !!on;
    ccWrite(all);
    applyControl(key, !!on);
    announceSetting("toggle", { key: key, on: !!on });
    return !!on;
  };

  function applyControl(key, on) {
    if (key === "motion") root.setAttribute("data-motion", on ? "reduced" : "full");
    else if (key === "dnd") root.setAttribute("data-dnd", on ? "1" : "0");
    else if (key === "transparency") root.setAttribute("data-transparency", on ? "reduced" : "full");
    else if (key === "autohide") root.classList.toggle("dock-autohide", !!on && !isTouch());
    $$('[data-cc="' + key + '"]').forEach(function (b) {
      b.classList.toggle("on", !!on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  window.sbApplyControl = applyControl;

  /* ── ТУРБО: РУКОЯТКА ЦЕНЫ КАРТИНКИ (v47.3) ─────────────────────────────
   *
   * Основатель: «turbo режим должен быть максимально функциональным и
   * эффективным». По существу это одно движение, снимающее всё, что стоит
   * кадров: живое поле обоев (постоянный рендер на канвасе), размытие
   * подложки (самая дорогая деталь композитора) и долгие переходы.
   *
   * ГЛАВНОЕ ПРАВИЛО — АРЕНДА, НЕ ПРИСВОЕНИЕ. Турбо запоминает, какими были
   * настройки человека, и при выключении возвращает ИХ, а не заводские:
   * человек, державший «меньше движения» сам, получит его обратно. Без
   * этого правила Турбо становился бы ластиком чужого выбора.
   *
   * Класс sb-turbo на документе — для CSS (см. core.css): им снимаются
   * оставшиеся тени и переходы, до которых не дотягиваются data-атрибуты.
   */
  var TURBO_KEY = "sysbaby.turbo";
  function turboOn() {
    var v = readJSON(TURBO_KEY, null);
    return !!(v && v.on);
  }
  window.sbTurbo = function (on) {
    var cur = readJSON(TURBO_KEY, null) || { on: false };
    if (on === undefined) return cur.on;
    on = !!on;
    if (on === cur.on) return on;
    if (on) {
      /* арендуем: записываем, что было, и включаем экономию */
      cur = {
        on: true,
        was: {
          motion: window.sbGetControlToggle("motion"),
          field: window.sbField ? window.sbField.level() : "live"
        }
      };
      window.sbSetControlToggle("motion", true);
      /* ── ТУРБО БОЛЬШЕ НЕ СНИМАЕТ СТЕКЛО (D-148) ───────────────────────
         Здесь стояло sbSetControlToggle("transparency", true) — то есть
         Турбо ВКЛЮЧАЛ человеку режим доступности «меньше прозрачности» и
         тем убирал стекло со всей системы. Основатель, со снимком: «верхняя
         панель - единственный чужеродный элемент», «фон окон тоже сделать
         более прозрачным». Причина, по которой у него всё было плитой, —
         вот эта строка.
         ЗАМЕРЕНО, А НЕ ПРЕДПОЛОЖЕНО (открытие окна, телефонный кадр,
         медиана из 18 открытий): стекло 26px — 34.1 мс, стекло 10px —
         26.7 мс, БЕЗ СТЕКЛА ВООБЩЕ — 26.0 мс. То есть вся экономия сидела
         в РАДИУСЕ размытия, а не в наличии стекла: убрав стекло целиком,
         Турбо выигрывал 0.7 мс сверх того, что даёт меньший радиус, — и
         платил за них внешностью всей системы. Теперь Турбо уменьшает
         радиус (html.sb-turbo в core.css), а стекло остаётся.
         ПЕРЕСМОТРЕНО (D-280): и радиус теперь тот же — на сегодняшнем Турбо,
         где движение снято почти целиком, он не стоил ни миллисекунды, а
         делал стекло прозрачнее (основатель: «почему при включении турбо
         прозрачность усиливается?»).
         И отдельно: «меньше прозрачности» — это ВЫБОР ЧЕЛОВЕКА, режим
         доступности. Скоростной режим не имеет права его за него делать. */
      if (window.sbField) window.sbField.setLevel("off");
      /* Комната замирает такой, какая она сейчас: ни одного хода, но и ни
         одного погашенного цвета. Основатель: «accent colors обязательно
         должны быть живыми и только в turbo такими». */
      if (window.sbRoomFreeze) window.sbRoomFreeze();
    } else {
      var was = cur.was || {};
      cur = { on: false };
      window.sbSetControlToggle("motion", !!was.motion);
      /* Прозрачность Турбо не трогал — возвращать нечего (D-148). */
      if (window.sbField) window.sbField.setLevel(was.field === "off" || was.field === "quiet" ? was.field : "live");
      if (window.sbRoomThaw) window.sbRoomThaw();
    }
    writeJSON(TURBO_KEY, cur);
    root.classList.toggle("sb-turbo", on);
    /* ── ПАНЕЛЬ ПОКАЗЫВАЕТ ТО, ЧТО В СИЛЕ (D-167) ─────────────────────────
       Кнопки Турбо в полосе больше нет — она переехала в быструю панель и
       Настройки. Осталось то, без чего нельзя: ЗНАК. Пока Турбо выключен, в
       полосе пусто; включён — знак горит, и нажатие его снимает. Режим,
       который меняет вид всей системы и при этом ничем себя не выдаёт, —
       ловушка: человек видит замершие обои и решает, что система сломалась. */
    var mark = $("#sbTurboMark");
    if (mark) {
      mark.hidden = !on;
      mark.setAttribute("aria-pressed", on ? "true" : "false");
      mark.classList.toggle("on", on);
    }
    sbBus.emit("turbo:change", { on: on });
    return on;
  };
  function wireTurbo() {
    var mark = $("#sbTurboMark");
    if (mark) mark.addEventListener("click", function () { window.sbTurbo(false); });
    /* Пережить перезагрузку: включённый Турбо восстанавливается ДО первого
       кадра стола — иначе поле успеет запуститься и тут же остановиться. */
    if (turboOn()) {
      root.classList.add("sb-turbo");
      if (mark) { mark.hidden = false; mark.setAttribute("aria-pressed", "true"); mark.classList.add("on"); }
      window.sbSetControlToggle("motion", true);
      if (window.sbField) window.sbField.setLevel("off");
      else doc.addEventListener("DOMContentLoaded", function () { if (window.sbField) window.sbField.setLevel("off"); });
      /* Турбо, переживший перезагрузку, замораживает комнату после того, как
         она встала: applyMood зовут позже, значит и заморозка позже. */
      setTimeout(function () { if (window.sbRoomFreeze) window.sbRoomFreeze(); }, 0);
    }
  }

  /* Темы, какие система умеет, — одним списком (D-285). Законы спрашивают
     его, а не помнят: так тема, добавленная позже, сама попадёт под них.
     Первая — тема по умолчанию: неизвестное имя приводит к ней. */
  var THEMES = ["dark", "light"];
  window.sbThemes = function () { return THEMES.slice(); };
  /* ── ПЕРЕХОД МЕЖДУ КОМНАТАМИ — СТАВНИ (D-326) ──────────────────────────
     Основатель: «продумайте переход между тёмной и светлой». Переход — не
     затемнение экрана, а то, что случается с комнатой, когда открывают
     ставни: свет входит СО СТОРОНЫ СОЛНЦА (утром слева, вечером справа, в
     полдень и ночью — сверху) и мягким краем проходит комнату. Закрыли —
     тьма приходит с другой стороны, а свет уходит к окну.
     Переход вида делает браузер: снимок старой комнаты, новая под ним,
     маска едет (core.css, «ставни»). Где перехода вида нет, или движение
     снято, или включён Турбо — тема меняется мгновенно, без подделки. */
  function shuttersAllowed() {
    return typeof doc.startViewTransition === "function" && !systemReduced() &&
      root.getAttribute("data-motion") !== "reduced" && !root.classList.contains("sb-turbo") &&
      doc.visibilityState === "visible" && root.classList.contains("rv-icons");
  }
  function relight() {
    /* Шов и свет надеваются заново под новую комнату: у Светлицы шов —
       глина, у Очага — угли; солнце светит только в Светлице. */
    if (typeof wpTick === "function") { try { wpTick(true); } catch (e) { console.error("[theme] relight failed", e); } }
  }
  /* setTheme(t) надевает тему сразу — так её зовут код и законы. Ставнями
     она идёт, только когда тему выбрал человек (setTheme(t, { shutters: true })
     из Настроек, панели и терминала): переход — ответ на действие, а не
     свойство функции. */
  /* Касание сквозь ставни (D-1623-PULT-LIGHT-ROW). Пока ставни идут, браузер
     отдаёт все касания самому документу — панель в эту секунду «не слышит»
     пальца, и вторая плитка темы не нажималась. Теперь касание не теряется:
     ставни досрочно доходят до конца, и касание попадает туда, куда нажали. */
  var shutterTr = null;
  doc.addEventListener("click", function (e) {
    var tr = shutterTr;
    if (!tr || e.target !== root || typeof tr.skipTransition !== "function") return;
    var x = e.clientX, y = e.clientY;
    tr.skipTransition();
    var land = function () {
      var t = doc.elementFromPoint(x, y);
      if (!t || t === root || t === doc.body) return;
      var inPult = t.closest && (t.closest("#sbControlCenter") || t.closest("#sbCcTrigger"));
      if (!inPult && window.sbControlCenterOpen && window.sbControlCenterOpen() && window.sbCloseControlCenter) window.sbCloseControlCenter();
      if (typeof t.click === "function") t.click();
    };
    if (tr.finished && typeof tr.finished.then === "function") tr.finished.then(land, land); else requestAnimationFrame(land);
  }, true);
  window.setTheme = function (t, opts) {
    var mode = THEMES.indexOf(t) !== -1 ? t : THEMES[0];
    if (window.sbIncognitoActive) mode = window.SB_EDITION && window.SB_EDITION.mode === "light" ? "light" : "dark";            /* incognito forces dark; гость издания — в его светлой комнате (D-1936) */
    var prev = root.getAttribute("data-theme") || THEMES[0];
    /* Выбранная тема известна сразу, хотя надевается она на следующем кадре
       перехода: читатели (Настройки, панель) спрашивают её, а не атрибут. */
    themeChosen = mode;
    var put = function () { root.setAttribute("data-theme", mode); relight(); };
    if (prev !== mode && opts && opts.shutters && shuttersAllowed()) {
      var sun = window.sbSunAt ? window.sbSunAt(Date.now()) : { up: false, s: 0 };
      var side = !sun.up ? "top" : (sun.s < -0.34 ? "left" : (sun.s > 0.34 ? "right" : "top"));
      /* Тьма приходит с противоположной стороны: свет уходит к окну. */
      if (mode !== "light") side = side === "left" ? "right" : (side === "right" ? "left" : "bottom");
      root.setAttribute("data-shutters", (mode === "light" ? "open-" : "close-") + side);
      try {
        var tr = doc.startViewTransition(put);
        shutterTr = tr;
        var done = function () { root.removeAttribute("data-shutters"); if (shutterTr === tr) shutterTr = null; };
        if (tr && tr.finished && typeof tr.finished.then === "function") tr.finished.then(done, done);
        else setTimeout(done, 1600);
      } catch (e) { root.removeAttribute("data-shutters"); put(); }
    } else {
      put();
    }
    if (window.sbDB) window.sbDB.set(THEME_KEY, mode);      /* persisted (deviation, §16.3 #2) */
    $$(".theme-btn").forEach(function (b) { b.setAttribute("data-theme-state", mode); });
    $$('[data-theme-chip]').forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-theme-chip") === mode); });
    announceSetting("theme", { mode: mode });
    return mode;
  };
  var themeChosen = null;
  window.sbGetTheme = function () { return themeChosen || root.getAttribute("data-theme") || THEMES[0]; };
  /* Живой чип настроения показывает свет своего часа тем веществом, каким он
     будет в этой комнате: углями в Очаге, глиной в Светлице (D-325). */
  window.sbMoodChipLight = function (w) {
    var seam = window.sbSeamForRoom({ hue: w.hue, sat: w.sat || 73, level: w.level, mood: w.mood }, window.sbGetTheme());
    return { a1: seam.a1, a2: seam.a2 };
  };

  /* Clay — the seam — is the system's own colour and the default. The rest
     are the visitor's to choose: their desktop, not our brand. */
  var ACCENTS = [
    { id: "default", name: "Clay", a1: "#e0663c", a2: "#ec8a5f" },
    { id: "indigo", name: "Indigo", a1: "#5b7cff", a2: "#c76bff" },
    { id: "rose", name: "Rose", a1: "#ff5d8f", a2: "#ff9d5c" },
    { id: "emerald", name: "Emerald", a1: "#22c58b", a2: "#7de08a" },
    { id: "amber", name: "Amber", a1: "#ff9d3d", a2: "#ffd65c" }
  ];
  /* ── ШОВ, ИДУЩИЙ ПО КРУГУ СУТОК (v62) ────────────────────────────────────
     ПОВОД, дословно от основателя: «accent colors добавляем ещё один,
     который медленно будет переключать все цвета - как цветотерапия. они
     должны переключаться медленно почти незаметно. можно назвать этот режим
     концептуально, гениально и функционально».

     ЧТО ЭТО. Шестая краска, которая не краска, а ХОД. Тон обходит полный
     круг ровно за сутки и привязан к местной полуночи. Скорость — 0.25° в
     минуту: увидеть движение нельзя никак, но в один и тот же час дня
     система выглядит одинаково. Цвет становится часами, которые не читают,
     а узнают. Отсюда и имя — Daylight: не название цвета, а название того,
     чем этот цвет служит.

     ПОЧЕМУ СВЕТЛОТА МЕНЯЕТСЯ ВМЕСТЕ С ТОНОМ, А НЕ ОСТАЁТСЯ ПОСТОЯННОЙ.
     Шов — не украшение: в core.css у него объявлено одно значение — «здесь
     можно действовать, или здесь что-то живое», и он же рисует кольца
     фокуса. Значит он обязан быть виден ВСЕГДА. Измерено: при постоянной
     светлоте 56% контраст к грунту гуляет от 2.78 на синем до 14.17 на
     жёлтом — в пять раз, и на синем шов почти пропадает. Поэтому путь
     проложен так, чтобы держать КОНТРАСТ, а не светлоту: под каждый тон
     светлота подобрана заранее (таблица LIGHT, 24 узла через 15°), и по
     всему кругу контраст остаётся 5.75…5.85 при цели 5.78 — контрасте
     нынешнего Clay. Светлота при этом гуляет от 32.5% до 71%, и это цена,
     которую платит цвет, чтобы шов не исчезал.

     ПОЧЕМУ ЭТО ПОЧТИ НИЧЕГО НЕ СТОИТ. Свойство на корне объявляет
     устаревшим стиль всего документа (это Совет измерил на доке, D-093).
     Здесь оно пишется, только когда изменился ОКРУГЛЁННЫЙ до градуса тон, —
     то есть раз в четыре минуты. Триста шестьдесят записей в сутки: та же
     медленность, которая делает ход незаметным, делает его и бесплатным. */
  var DRIFT_ID = "daylight";
  var LIGHT = [63.5, 55.8, 46, 38.5, 32.5, 34, 35.3, 36, 36.5, 36.3, 36, 35.5,
               35, 43, 55.5, 65.3, 71, 69.5, 67.3, 63.8, 57.5, 60, 61.8, 62.8];
  var DRIFT_SAT = 73;

  function hslHex(h, sPct, lPct) {
    h = ((h % 360) + 360) % 360;
    var sN = sPct / 100, lN = lPct / 100;
    var c = (1 - Math.abs(2 * lN - 1)) * sN;
    var x = c * (1 - Math.abs((h / 60) % 2 - 1));
    var m = lN - c / 2, r, g, b;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    var to = function (v) { var n = Math.round((v + m) * 255); n = n < 0 ? 0 : (n > 255 ? 255 : n); return (n < 16 ? "0" : "") + n.toString(16); };
    return "#" + to(r) + to(g) + to(b);
  }
  function driftLight(hue) {
    var pos = (((hue % 360) + 360) % 360) / 15;
    var i = Math.floor(pos) % LIGHT.length, j = (i + 1) % LIGHT.length, f = pos - Math.floor(pos);
    return LIGHT[i] + (LIGHT[j] - LIGHT[i]) * f;
  }
  /* Чистая функция наружу: по мигу времени — цвет шва. Вынесена ОТДЕЛЬНО
     именно затем, чтобы закон мог пройти все двадцать четыре часа, не трогая
     системных часов машины. */
  window.sbAccentForTime = function (ms) {
    var d = new Date(typeof ms === "number" ? ms : Date.now());
    var minutes = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
    var hue = Math.round(minutes / 1440 * 360 * 10) / 10;
    var a1 = hslHex(hue, DRIFT_SAT, driftLight(hue));
    var a2 = hslHex(hue + 28, DRIFT_SAT, Math.min(92, driftLight(hue + 28) + 10));
    return { a1: a1, a2: a2, hue: hue };
  };

  /* Отдельного хода у краски больше нет: комната и шов идут одной пружиной
     (wpTick). sbAccentDrifting отвечает про неё же — снаружи это по-прежнему
     один вопрос «идёт ли ход». */
  window.sbAccentDrifting = function () { return !!(window.sbRoomDrifting && window.sbRoomDrifting()); };

  /* ── ОТДЕЛЬНОГО ВЫБОРА КРАСКИ БОЛЬШЕ НЕТ (D-141) ──────────────────────
     Здесь стоял список из шести красок и функция sbSetAccent. Они сняты не
     ради простоты: пока выбор был отдельным, шов и комната могли встать в
     ссору, и вставали. Шов — это свет комнаты, увиденный на кромке; выбирать
     его отдельно значит выбирать второй источник света в той же комнате.
     Кто ставит шов теперь: wpTick, из sbRoomLight текущего настроения. */
  window.sbGetCurrentAccent = function () {
    /* НАПИСАННЫЙ свет, а не пересчитанный: пока комната заморожена, шов
       обязан стоять вместе с ней (D-143). Пересчёт остаётся запасным путём
       для мига до первого хода пружины. */
    var w = (window.sbRoomNow && window.sbRoomNow()) || window.sbRoomLight();
    /* НАДЕТЫЙ шов, если он уже надет. Пересчёт — только для мига до первого
       хода пружины, когда надевать ещё нечего. */
    var seam = wpSeam || window.sbSeamForRoom(w);
    return { a1: seam.a1, a2: seam.a2, mode: w.mood };
  };
  function hexToRgb(hex) {
    var h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) return { r: 91, g: 124, b: 255 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  /* Шов, КОТОРЫЙ СЕЙЧАС НАДЕТ. Не «какой был бы по часам», а какой написан:
     он ступенчатый (округлён до четырёх градусов), и читатели обязаны видеть
     ту же ступеньку, иначе у них заведётся своя, более частая жизнь. Именно
     это и случилось с часами: шов на кромке менялся раз в девять секунд, а
     свет часов пересчитывался непрерывно и писал в корень куда чаще (D-143). */
  var wpSeam = null;
  function applyAccent(a1, a2, ember) {
    wpSeam = { a1: a1, a2: a2 };
    var c = hexToRgb(a1), st = root.style;
    /* Плёнка шва на кальке заметнее, чем на графите: доля тише (D-325). */
    var soft = root.getAttribute("data-theme") === "light" ? ".13" : ".18";
    /* то же значение не пишется второй раз: запись в корень объявляет устаревшим стиль всего документа (D-093) */
    var put = function (k, v) { if (st.getPropertyValue(k) !== v) st.setProperty(k, v); };
    put("--accent", a1);
    put("--accent-2", a2);
    put("--accent-rgb", c.r + "," + c.g + "," + c.b);
    put("--accent-soft", "rgba(" + c.r + "," + c.g + "," + c.b + "," + soft + ")");
    put("--accent-ring", "rgba(" + c.r + "," + c.g + "," + c.b + ",.55)");
    /* Угли Очага — всегда: ими светятся островки тьмы (дверь, занавес). */
    if (ember) {
      var e = hexToRgb(ember);
      if (st.getPropertyValue("--ember") !== ember) st.setProperty("--ember", ember);
      var er = e.r + "," + e.g + "," + e.b;
      if (st.getPropertyValue("--ember-rgb") !== er) st.setProperty("--ember-rgb", er);
    }
  }

  /* ═══════════════ КОМНАТА И ШОВ — ОДНО (D-141) ═══════════════════════════

     ПОВОД, дословно от основателя 26.08.2026: «убрать accent color и сделать
     их частью wallpapers (они должны менять в зависимости от выбранной темы)
     и accent colors обязательно должны быть живыми и только в turbo такими».

     ЧТО БЫЛО НЕ ТАК, ЕСЛИ НАЗЫВАТЬ КОРЕНЬ. Шов и комната были ДВУМЯ
     НЕЗАВИСИМЫМИ ПРИБОРАМИ: краску выбирали отдельно, обои отдельно. Значит
     их можно было поставить в ссору — и они ссорились. На снимке основателя
     оранжевый шов стоял посреди зелёной комнаты светотерапии, и оба были
     «правильные». Двух источников света в одной комнате не бывает.

     РЕШЕНИЕ ОСНОВАТЕЛЯ И ЕСТЬ ЛЕКАРСТВО: выбор один. Человек выбирает
     КОМНАТУ, а шов — это её свет, увиденный на кромке. Поссориться им больше
     нечем: источник один. Это пятый раз за неделю, когда лекарство одно и то
     же — одно знание, одно имя (D-114, D-127, D-129, D-136).

     И ВТОРОЕ: ЖИВЫ ВСЕ. Раньше жило одно настроение из семи. Теперь у
     каждого своё кольцо и свой ПОЯС — узкий у спокойных, широкий у
     деятельных. «Живой» не значит «любой»: Ocean дышит в холодном поясе и
     оранжевым не станет, иначе выбор комнаты ничего бы не значил.

     hue  — середина пояса;  span — ширина пояса;  cycle — за сколько кольцо;
     room — сколько света в комнате (от … до);  sat — насыщенность краски. */
  var MOODS = [
    /* ── ВОСЕМЬ ТЕМ, ЧЕТЫРЕ В ПУЛЬТЕ · решение D-630 (основатель 09.11.2026) ──
       «Закат» снят из системы полностью: «почти то же, что Студия». У кого он
       был выбран, тот тихо переходит на «Тепло» (бывшая «Студия»: ключ
       хранения прежний, меняется только имя). Четыре темы с pult: true стоят
       остановками в пульте (Тепло, Океан, Аврора, Праздник), остальные
       четыре — в Настройках → Оформление. Порядок списка — порядок показа.
       Охраняется tools/svetovod-check.mjs и tools/temy-check.mjs. */
    /* D-741 (основатель 11.11.2026, «ПУЛЬТ в H3c»): words: true — тема стоит
       в строке слов пульта «крупные числа» (тепло · океан · аврора);
       Праздник из этой строки убран, в Световоде остановок по-прежнему
       четыре (pult: true). Охраняется tools/pult-krupno-check.mjs. */
    /* D-730 (основатель 10.11.2026): Тепло дышит только оранжевым — пояс 26↔34°
       (было 22 ± 8°: двадцать минут из сорока у красного края, 14°), и без
       выцветших моментов — holdC держит сочность шва во всём поясе.
       Охраняется tools/teplo-orange-check.mjs. */
    /* D-738 (основатель 11.11.2026, «примеси зелёного»): второй свет комнаты
       (нижнее пятно #sbMoodTint) у Тепла сдвинут на +6°, а не на общие +28°:
       при +28° он уходил в жёлтый 54…62°, и на тёмном жёлтое пятно читалось
       оливковым — зелёным. Тепло тёплое по всему столу; стережёт
       tools/teplo-warm-check.mjs. */
    /* ── ТЕПЛО «МАНДАРИН» · решение D-824 (основатель 11.11.2026, показ
       колориста, вариант 7, #ec9455) ──────────────────────────────────────
       Пояс 25 ± 2° (23…27°), насыщенность 80. У Тепла СВОЯ светлота шва
       (L 63) — не кривая LIGHT: при 30° кривая ведёт светлоту вниз, к 46 %, и
       шов с полем уходили в коричневое. Вторая краска — a2 [+3°, 84, 72]
       (#f4b47c); свет комнаты: t1/t2 — два пятна [сдвиг тона, насыщ.,
       светлота], t3 — дымка; k1/k2/wk — множители их силы: дымка оранжевая
       и на 76 % слабее прежней бежевой. holdC снят: при постоянной светлоте
       сочность шва и так ровная по всему поясу.
       ОТКАТ: вернуть { hue: 30, span: 8, sat: 68, holdC: true, lift: 6 } без
       L/a2/t1/t2/t3/k1/k2/wk — шов и свет комнаты снова по кривой LIGHT.
       Охраняется tools/teplo-mandarin-check.mjs и tools/teplo-orange-check.mjs. */
    { id: "studio", name: "Warmth", pult: true, words: true, hue: 25, span: 4, cycle: 40 * 60000, room: [0.30, 0.46], sat: 80, lift: 3,
      L: 63, a2: [3, 84, 72], t1: [0, 84, 56], t2: [-1, 84, 48], t3: [-1, 84, 54], k1: 1, k2: 0.95, wk: 0.24,
      dayRoom: { id: "studio", name: "Warmth", hue: 30, span: 8, cycle: 40 * 60000, room: [0.30, 0.46], sat: 68, holdC: true, lift: 6 } },
    { id: "ocean", name: "Ocean", pult: true, words: true, hue: 196, span: 30, cycle: 34 * 60000, room: [0.26, 0.44], sat: 70 },
    { id: "aurora", name: "Aurora", pult: true, words: true, hue: 152, span: 74, cycle: 26 * 60000, room: [0.24, 0.46], sat: 72 },
    /* ── ТЕМ ЧЕТЫРЕ · решение D-870 (основатель 10–11.11.2026, «Дом — мой») ──
       Праздник (D-150), Сумерки, Дневной свет и Светотерапия сняты из системы:
       у кого была выбрана одна из них — тихо Тепло (RETIRED_MOODS ниже), данные
       целы. Четвёртая тема — Затмение (бывшие Угли, ключ хранения прежний):
       и в Световоде (pult), и в строке слов «крупных чисел» (words) —
       «тепло · океан · аврора · затмение». Охраняется
       tools/themes-four-check.mjs и tools/eclipse-migrate-check.mjs. */
    /* ── УГЛИ · решение D-187 ─────────────────────────────────────────────
       Это подарок, и он сделан не по заявке, а по обстоятельствам.

       Основатель строит эту систему НОЧЬЮ. 27.08.2026, в третьем часу, он
       написал: «пора отдохнуть. хотя мне просыпаться через 3 часа и идти на
       работу» — и попросил у Совета небольшой подарок к утру.

       Все восемь комнат до этой сделаны для дня. Самая тусклая — Моно, и даже
       она втрое ярче того, что нужно глазу в три часа ночи; светотерапия и
       праздник светят почти в полную силу. Человек, работающий по ночам,
       сидел в дневной комнате, потому что другой не было.

       УГЛИ — комната для тех часов, когда всё остальное погашено. Три её
       свойства ИЗМЕРЕНЫ, а не заявлены (см. закон):
         · САМАЯ ТЁМНАЯ. Её самый яркий миг (0.20) не ярче, чем самый тусклый
           миг любой другой комнаты с постоянным кольцом: у Моно, прежней
           тусклейшей, нижний край ровно 0.20. Суточная комната в сравнение не
           входит и не должна: ночью она темнеет сама — в этом её работа.
         · САМАЯ НЕПОДВИЖНАЯ. Полоса тона шириной в шесть градусов (13–19°) —
           уже всех прочих, и кольцо в 52 минуты — длиннее всех. Угли не
           мерцают: они держат тепло и почти не двигаются.
         · ТЁПЛАЯ ВСЯ ЦЕЛИКОМ. Полоса не выходит за тёплый конец круга ни в
           одной точке кольца — в отличие от комнат, которые круг проходят.

       ЧЕГО ЗДЕСЬ НЕ СКАЗАНО НАРОЧНО: Совет не обещает, что от этой комнаты
       лучше спится, и не выдаёт её за лечение. Сказано только измеримое.
       Что с этим делать в три часа ночи, человек решает сам.

       И ещё одно, вслух. Комната называется Углями, а не Пеплом. Угли — это
       то, что горит, когда пламени уже не видно.
       Охраняется tools/ember-check.mjs. */
    /* ── ЗАТМЕНИЕ · решение D-872 (бывшие Угли, вариант «кромка») ──────────
       Акцент — тёплый янтарь в тон кромке: пояс 23–29° (было 13–19°: шов
       давал лососево-красный #c95b3a), насыщенность 64. Второй свет шва —
       +6°, как у Тепла (lift, D-738): при +28° он уходил в оливковый 54°.
       Рисунок кромки — os/core/field.js (sbEclipse). Охраняется
       tools/eclipse-edge-check.mjs. */
    { id: "ember", name: "Eclipse", pult: true, words: true, hue: 26, span: 6, cycle: 52 * 60000, room: [0.10, 0.20], sat: 64, lift: 6 }
  ];
  function moodDef(id) {
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i].id === id) return MOODS[i];
    return MOODS[0];
  }
  window.sbMoodCycle = function (id) { return moodDef(id).cycle; };

  /* СВЕТ КОМНАТЫ В ДАННЫЙ МИГ — одна функция на все настроения.
     Для суточных часы берутся от полуночи (комната равна часу); для
     остальных — от начала их собственного кольца, чтобы закон мог пройти
     кольцо, не переводя часов машины. */
  /* Угол сегодняшнего дня на круге года. 365 дней ложатся на 360 градусов
     почти один в один — это не натяжка, а совпадение, которым и стоит
     воспользоваться. Первое января — 0°, 26 августа — около 235°. */
  function dayAngle(t) {
    var d = new Date(t);
    var start = new Date(d.getFullYear(), 0, 0);
    var day = Math.floor((d - start) / 86400000);
    return (day / 365) * 360;
  }
  window.sbDayAngle = function (t) { return dayAngle(typeof t === "number" ? t : Date.now()); };

  window.sbRoomLight = function (ms, moodId) {
    var m = moodDef(moodId || (window.sbGetWallpaperMood ? window.sbGetWallpaperMood() : "studio"));
    /* Светлица Мандарином не тронута (D-824): в светлой теме у Тепла прежний
       пояс 26↔34° и сочность holdC — глина шва и солнце те же, что до решения. */
    if (m.dayRoom && root.getAttribute("data-theme") === "light") m = m.dayRoom;
    var t = (typeof ms === "number" ? ms : Date.now());
    if (m.day) {
      var d = new Date(t);
      var minutes = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
      var pos = minutes / 60;
      var i = Math.floor(pos) % 24, j = (i + 1) % 24, f = pos - Math.floor(pos);
      var lvl = ROOM[i] + (ROOM[j] - ROOM[i]) * f;
      return { hue: Math.round(minutes / 1440 * 360 * 10) / 10,
               level: Math.round(lvl * 1000) / 1000, sat: m.sat, mood: m.id };
    }
    var phase = (t % m.cycle) / m.cycle;
    var hue, level, sat = m.sat;
    if (m.span >= 360) {                       /* сеанс: полный круг */
      hue = Math.round(phase * 360 * 10) / 10;
      /* Праздник начинает круг с сегодняшнего дня года (D-150). Смещение
         считается от той же метки времени, что и фаза, — иначе в полночь
         комната и календарь разошлись бы. */
      if (m.feast) hue = Math.round((((hue + dayAngle(t)) % 360) + 360) % 360 * 10) / 10;
      /* ── ВДОХ ДЛИТСЯ ДВЕ МИНУТЫ, А НЕ «СЕДЬМУЮ ЧАСТЬ КОЛЬЦА» (D-158) ────
         Здесь стояла семёрка: «семь вдохов за кольцо». Она была верна ровно
         для одной комнаты — светотерапии с кольцом в четырнадцать минут, где
         седьмая часть и есть две минуты. Праздник проходит кольцо за две
         минуты, и та же семёрка дала вдох раз в семнадцать секунд — то есть
         пульсацию, которую основатель и увидел: «свет переключается».
         Семёрка никогда не была постоянной величиной. Она была ВРЕМЕНЕМ
         ОДНОГО ВДОХА, записанным числом для одной комнаты. Записываем время:
         у светотерапии по-прежнему ровно семь вдохов (840/120), у праздника —
         один медленный на всё кольцо. Ни одно прежнее значение не сдвинуто. */
      var breaths = Math.max(1, Math.round(m.cycle / 120000));
      var breath = (1 - Math.cos(phase * breaths * 2 * Math.PI)) / 2;
      level = m.room[0] + (m.room[1] - m.room[0]) * breath;
    } else {                                   /* спокойное: дыхание в поясе */
      var w = Math.sin(phase * 2 * Math.PI);
      hue = m.hue + (m.span / 2) * w;
      if (m.holdC) sat = holdSat(m, hue);
      /* Свет дышит со сдвигом в четверть: комната не бледнеет и не
         разгорается ровно вместе с тоном — так дышит настоящий свет. */
      var w2 = Math.sin(phase * 2 * Math.PI + Math.PI / 2);
      level = m.room[0] + (m.room[1] - m.room[0]) * (w2 + 1) / 2;
    }
    return { hue: Math.round(((hue % 360) + 360) % 360 * 10) / 10,
             level: Math.round(level * 1000) / 1000, sat: sat, mood: m.id };
  };
  /* ── СОЧНОСТЬ ДЕРЖИТСЯ ПО ВСЕМУ ПОЯСУ · D-730 ─────────────────────────────
     При одной HSL-насыщенности шов темнеет к жёлтому краю пояса (кривая
     LIGHT ведёт светлоту вниз ради контраста) и теряет сочность: у Тепла
     Oklab C падал с 0,145 (26°) до 0,126 (34°) — «выцветший момент».
     У комнаты с holdC насыщенность подбирается так, чтобы C шва в каждой
     точке пояса был равен C самого сочного края пояса. Тон и светлота не
     трогаются: меняется только насыщенность краски. */
  function okC(hex) {
    var c = hexToRgb(hex);
    var L = function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    var r = L(c.r), g = L(c.g), b = L(c.b);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
        mm = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
        s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return Math.hypot(1.9779984951 * l - 2.4285922050 * mm + 0.4505937099 * s,
                      0.0259040371 * l + 0.7827717662 * mm - 0.8086757660 * s);
  }
  var holdCache = {};
  function holdSat(m, hue) {
    var want = holdCache[m.id];
    if (want == null) {
      var e1 = m.hue - m.span / 2, e2 = m.hue + m.span / 2;
      want = holdCache[m.id] = Math.max(okC(hslHex(e1, m.sat, driftLight(e1))), okC(hslHex(e2, m.sat, driftLight(e2))));
    }
    var lo = m.sat * 0.6, hi = 100, li = driftLight(hue);
    for (var i = 0; i < 14; i++) {
      var mid = (lo + hi) / 2;
      if (okC(hslHex(hue, mid, li)) < want) lo = mid; else hi = mid;
    }
    return Math.round(hi * 10) / 10;
  }

  /* ШОВ ИЗ СВЕТА КОМНАТЫ. Светлота берётся выверенной кривой LIGHT — той
     самой, которая держит контраст ровным по всему кругу (D-107). Поэтому
     шов читается в любой комнате по построению, а не по удаче. */
  /* ── ПАЛИТРА ЖИВОГО ФОНА — ТОЖЕ ИЗ СВЕТА КОМНАТЫ (D-159) ─────────────────
     ПОВОД, дословно от основателя 26.08.2026: «в feast не меняется цвет
     анимации фона рабочего стола, а должен».
     ОН ПРАВ, И ПРИЧИНА ТА ЖЕ, ЧТО В D-152: у поля своя таблица из пяти
     троек — studio, ocean, aurora, sunset, mono. Суточная, светотерапия и
     праздник в ней не значатся, а неизвестное имя молча падает на studio.
     Поэтому во ВСЕХ ТРЁХ живых комнатах фон оставался графитовым и не менялся
     никогда. Восьмое раздвоение знания в проекте, и опять по той же схеме:
     список, написанный отдельно от объявления системы.
     Цвет здесь и считается — там же, где живёт свет (D-141). Поле не знает ни
     градусов, ни насыщенности: оно спрашивает три тройки и красит. */
  window.sbRoomPalette = function (moodId) {
    /* ── НАЗВАЛИ КОМНАТУ — ПОЛУЧАЕТЕ ЕЁ · решение D-191 ────────────────────
       Здесь стояло: сперва ПРИМЕНЁННЫЙ свет, и только если его нет — свет
       названной комнаты. То есть довод moodId молча не работал НИКОГДА, пока
       на столе горит любая комната: спросив палитру Углей, звавший получал
       палитру Студии. Закон room-and-seam поймал это на новой комнате
       («совпали со Студией: ember»), но дефекту столько же лет, сколько самой
       функции, и касался он всех.
       Теперь просто: назвали комнату — считаем её свет; не назвали — берём
       применённый. */
    var w = moodId
      ? window.sbRoomLight(Date.now(), moodId)
      : ((window.sbRoomNow && window.sbRoomNow()) || window.sbRoomLight());
    /* Насыщенность взята НИЖЕ комнатной: обои — мягкая накладка поверх стола,
       а поле — сам стол, во весь экран и непрозрачное. Тот же тон в полную
       силу на всей площади читается как заливка, а не как свет. Множитель
       выбран по образцу неподвижных комнат ниже в таблице поля: у Океана
       тройка держится около семидесяти процентов насыщенности. */
    var sat = Math.max(10, Math.min(88, w.sat * 0.72));
    /* ── ТЁМНАЯ КОМНАТА ДАЁТ ТЁМНОЕ ПОЛЕ (D-191) ──────────────────────────
       Палитра брала у света тон и насыщенность, а УРОВЕНЬ — сколько света в
       комнате вообще — не брала вовсе. Оттого Угли (0.10–0.20) светили в поле
       ровно как Студия (0.30–0.46), и самая тёмная комната системы выглядела
       на столе как самая обычная.
       Поправка только ВНИЗ: комната ярче опорной ничего не получает, комната
       темнее — темнеет и полем. Так ни одна из прежних комнат не сдвинулась,
       а тёмные (Угли, ночная суточная) стали наконец тёмными. */
    var dim = Math.min(0, (w.level - 0.30) * 60);
    var rgb = function (h, lAdd) {
      var c = hexToRgb(hslHex(h, sat, Math.max(6, Math.min(90, driftLight(h) + (lAdd || 0) + dim))));
      return [c.r, c.g, c.b];
    };
    /* Три тела света: сам тон, холодное плечо и тёплое. Те же 28° в сторону,
       что и у краски обоев, — комната и фон дышат одним разворотом. */
    return [rgb(w.hue, -10), rgb(w.hue - 24, -22), rgb(w.hue + 28, 6)];
  };

  window.sbSeamForRoom = function (w, theme) {
    var sat = (w && w.sat) || 73;
    var hue = (w && w.hue) || 0;
    /* Своя светлота шва у комнаты, где она объявлена (L, Тепло — D-824),
       иначе — кривая LIGHT. */
    var md = w && w.mood ? moodDef(w.mood) : null;
    var day = (theme || (root.getAttribute("data-theme") === "light" ? "light" : "dark")) === "light";
    var ember = hslHex(hue, sat, !day && md && typeof md.L === "number" ? md.L : driftLight(hue));
    if (day) {
      /* В Светлице шов — глина: тот же тон, но пигмент, а не свет (D-325).
         Светлота подбирается под КОНТРАСТ к стене, как кривая LIGHT подобрана
         под контраст к полю (D-107), — только решается на месте: у настоящего
         тона и настоящей насыщенности комнаты, а не по таблице. */
      /* Вторая краска — соседний пигмент той же земли (+14°), а не свет:
         в Очаге a2 светлее, потому что там шов горит; здесь он лежит. */
      return { a1: clayFor(hue, sat), a2: clayFor(hue + 14, sat), hue: hue, ember: ember };
    }
    /* Вторая краска шва — тот же сдвиг, что у второго света комнаты (lift, D-738):
       у Затмения +6°, а не +28° — при +28° выходил оливково-жёлтый #c2c812 (тон
       Oklab ~108°) в градиентах кнопок и черте часов. У Тепла с D-824 вторая
       краска своя (a2 ниже), прежде была +6°. */
    var h2 = hue + (md && typeof md.lift === "number" ? md.lift : 28);
    return {
      a1: ember,
      /* У Тепла вторая краска своя (a2, D-824): тон +3°, насыщ. 84, светлота 72. */
      a2: md && md.a2 ? hslHex(hue + md.a2[0], md.a2[1], md.a2[2]) : hslHex(h2, sat, Math.min(92, driftLight(h2) + 10)),
      hue: hue,
      ember: ember
    };
  };

  /* ═══════════════ СВЕТЛИЦА: ГЛИНА И СОЛНЦЕ · решение D-325 ═══════════════
     ПОВОД, дословно от основателя 27.09.2026: «свет как материал, а не
     „белый“… эмоциональная идентичность во времени».
     В Очаге свет рождается внутри комнаты — горит шов, дышит поле. В Светлице
     свет приходит СНАРУЖИ: солнце стоит по местным часам, пятно его лежит на
     стене с той стороны, где окно, а тени падают от него. Цвет солнцу даёт
     комната (настроение — это стекло окна), силу — её свет (level), место —
     час. Один источник, как требует D-141: комната, шов и солнце — один свет.
     Закон sun-check снят основателем 09.12.2026 (D-1626-SUN-LAW-RETIRED); солнце осталось как было. */
  var CLAY_TARGET = 4.7;          /* ПОСТОЯННАЯ: мера 4.5 с запасом на плёнку кальки */
  function wallRgb() {
    /* Стена спрашивается у словаря (--day-wall — одно число на обе темы), а
       не помнится здесь и не кэшируется: запомнив стену, увиденную в Очаге,
       шов однажды решил глину против чёрного поля и стал чёрным. */
    var v = getComputedStyle(root).getPropertyValue("--day-wall").trim();
    var c = hexToRgb(v || "#e1e2dd"); /* ОТКАТ: словарь не прочитан — число Светлицы, то же, что в core.css */
    return [c.r, c.g, c.b];
  }
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(r, g, b) { return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }
  function clayFor(hue, sat, k) {
    var w = wallRgb(), yw = lum(w[0], w[1], w[2]);
    /* контраст к стене у светлоты L: ищем самую светлую глину, которая
       держит меру, — светлее значит живее, темнее не нужно */
    var lo = 1, hi = 90;
    for (var i = 0; i < 28; i++) {
      var mid = (lo + hi) / 2, c = hexToRgb(hslHex(hue, sat, mid));
      var y = lum(c.r, c.g, c.b);
      if ((yw + 0.05) / (y + 0.05) >= CLAY_TARGET) lo = mid; else hi = mid;
    }
    return hslHex(hue, sat, Math.round(lo * (k || 1) * 10) / 10);
  }
  window.sbClayFor = clayFor;
  /* Солнце в миг ms: s — путь с востока (-1) на запад (+1), e — высота (1 в
     полдень), up — над горизонтом ли. Чистая функция: закон проходит любой
     час, не переводя часов машины. */
  window.sbSunAt = function (ms) {
    var d = new Date(typeof ms === "number" ? ms : Date.now());
    var h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
    var s = Math.max(-1, Math.min(1, (h - 13) / 7));
    var up = h >= 6 && h <= 20;
    var e = up ? Math.cos(s * Math.PI / 2) : 0;
    /* Тень от солнца: утром вправо, вечером влево; длиннее, когда солнце
       низко. Ночью — лампа под потолком: тень прямо вниз. */
    var dx = up ? -s * 0.9 : 0, dy = up ? 0.45 + 0.55 * (1 - e) : 0.7;
    return {
      s: Math.round(s * 1000) / 1000, e: Math.round(e * 1000) / 1000, up: up,
      dx: Math.round(dx * 20) / 20, dy: Math.round(dy * 20) / 20,
      x: Math.round(50 + s * 34), y: Math.round(26 + (1 - e) * 22)
    };
  };
  function hslRgb(h, s, l) { var c = hexToRgb(hslHex(h, s, l)); return c.r + "," + c.g + "," + c.b; }
  /* Цвет солнца — стекло окна: тон комнаты, почти выбеленный, и тёплый
     дневной свет поверх. У Моно стекло бесцветное. */
  function sunRgb(w) {
    var sat = Math.max(4, Math.min(46, ((w && w.sat) || 60) * 0.6));
    var c = hexToRgb(hslHex((w && w.hue) || 30, sat, 88));
    var mix = function (a, b) { return Math.round(a * 0.55 + b * 0.45); };
    return mix(c.r, 255) + "," + mix(c.g, 244) + "," + mix(c.b, 226);
  }
  /* Рисунок солнца на стене. Пишется в тот же один элемент, что и свет Очага
     (#sbMoodTint), и с той же частотой: корень не трогается (D-093). */
  /* Свет окна на стене — четыре створки, разделённые переплётом, с мягким
     краем полутени. Рисуется ОДНОЙ картинкой (svg в data:), которую браузер
     растрирует раз на шаг солнца — то есть раз в минуты, а не в кадр. Утром
     окно слева и свет наклонён от него, вечером — справа; чем ниже солнце,
     тем длиннее и ниже пятно. */
  function windowLight(sun, c, a) {
    var cx = sun.x, cy = sun.y + 12;
    var w = 22 + 14 * (1 - sun.e), h = 38 - 10 * (1 - sun.e);
    var lean = -sun.s * 14;                  /* верх пятна ближе к окну */
    var gx = 1.3, gy = 1.9;                  /* переплёт: вертикаль и перекладина */
    var x0 = cx - w / 2, y0 = cy - h / 2, hw = (w - gx) / 2, hh = (h - gy) / 2;
    var pane = function (ix, iy) {
      var px = x0 + ix * (hw + gx), py = y0 + iy * (hh + gy);
      var k0 = lean * (1 - (py - y0) / h), k1 = lean * (1 - (py + hh - y0) / h);
      var r = function (v) { return Math.round(v * 10) / 10; };
      return "<polygon points='" + r(px + k0) + "," + r(py) + " " + r(px + hw + k0) + "," + r(py) + " " +
        r(px + hw + k1) + "," + r(py + hh) + " " + r(px + k1) + "," + r(py + hh) + "'/>";
    };
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>" +
      "<filter id='p' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='1.15'/></filter>" +
      "<g filter='url(%23p)' fill='rgb(" + c + ")' fill-opacity='" + a + "'>" + pane(0, 0) + pane(1, 0) + pane(0, 1) + pane(1, 1) + "</g></svg>";
    return "url(\"data:image/svg+xml;utf8," + svg.replace(/</g, "%3C").replace(/>/g, "%3E") + "\")";
  }
  function sunPaint(w, ms) {
    var sun = window.sbSunAt(ms), c = sunRgb(w);
    var lvl = (w && typeof w.level === "number") ? w.level : 0.4;
    var parts = [];
    if (sun.up) {
      var a = Math.round((0.64 + 0.3 * lvl) * (0.62 + 0.38 * sun.e) * 100) / 100;
      var W = Math.round(1100 + 420 * (1 - sun.e)), H = Math.round(720 + 160 * sun.e);
      parts.push(windowLight(sun, c, a));
      /* рассеянный свет вокруг пятна — стена у окна светлее */
      parts.push("radial-gradient(" + W + "px " + H + "px at " + sun.x + "% " + sun.y + "%, rgba(" + c + "," + (Math.round(a * 0.55 * 100) / 100) + "), transparent 72%)");
      /* дальняя от окна часть стены — в тени неба: прохладнее и тише */
      parts.push("radial-gradient(1400px 1000px at " + (100 - sun.x) + "% 100%, rgba(40,50,66," + (Math.round((0.05 + 0.05 * (1 - sun.e)) * 1000) / 1000) + "), transparent 70%)");
    } else {
      /* ночью солнца нет: стена в сумерках, тёплая лампа низко у стола */
      parts.push("radial-gradient(1100px 700px at 50% 112%, rgba(255,220,176," + (Math.round((0.16 + 0.12 * lvl) * 100) / 100) + "), transparent 72%)");
      parts.push("linear-gradient(rgba(40,50,66,.08), rgba(40,50,66,.08))");
    }
    /* дальний угол — в тон комнаты: свет, отражённый от её стекла */
    var wash = hslRgb((w && w.hue) || 30, Math.min(58, ((w && w.sat) || 60) * 0.8), 60);
    parts.push("radial-gradient(1000px 760px at " + (100 - sun.x) + "% 96%, rgba(" + wash + "," + (Math.round((0.05 + 0.06 * lvl) * 1000) / 1000) + "), transparent 70%)");
    return { image: parts.join(","), sun: sun, rgb: c };
  }
  window.sbSunPaint = function (ms, moodId) {
    return sunPaint(window.sbRoomLight(typeof ms === "number" ? ms : Date.now(), moodId), ms);
  };
  /* Тень от солнца и свет, которым освещены заметки и речь стола, — в корень,
     но только на шаге шва и только если сдвиг виден: число округлено до
     двадцатой, и за час солнце меняет его несколько раз. */
  var sunLast = "";
  function sunVars(w, ms) {
    var st = root.style;
    if (root.getAttribute("data-theme") !== "light") {
      if (sunLast) {
        ["--sun-dx", "--sun-dy", "--sun-rgb"].forEach(function (k) { st.removeProperty(k); });
        sunLast = "";
        if (window.sbField && typeof window.sbField.mood === "function") {
          try { window.sbField.mood(window.sbGetWallpaperMood()); } catch (e) { /* ignore */ }
        }
      }
      return;
    }
    var sun = window.sbSunAt(ms), c = sunRgb(w);
    var key = sun.dx + "|" + sun.dy + "|" + c;
    if (key === sunLast) return;
    sunLast = key;
    st.setProperty("--sun-dx", String(sun.dx));
    st.setProperty("--sun-dy", String(sun.dy));
    st.setProperty("--sun-rgb", c);
    /* Заметки, подсказка и речь стола освещены обоями (--wp-light*). В
       Светлице обои — это солнце, и светят они его светом. */
    st.setProperty("--wp-light-rgb", c);
    st.setProperty("--wp-light", "rgb(" + c + ")");
    var clay = hexToRgb(clayFor((w && w.hue) || 30, (w && w.sat) || 60));
    st.setProperty("--wp-light-2-rgb", clay.r + "," + clay.g + "," + clay.b);
    st.setProperty("--wp-light-2", "rgb(" + clay.r + "," + clay.g + "," + clay.b + ")");
  }

  /* ============================================ суточная комната (D-127) §

     ПОВОД: «прошу совет сделать отдельную цветовую гамму, которая будет
     работать как светотерапия чередуя все наши цвета (я про wallpaper)».

     ДВА РАЗНЫХ ВОПРОСА, И У НИХ РАЗНЫЕ ОТВЕТЫ.

     ТОН — «чередуя все наши цвета». Тот же круг, что у шва: минута суток,
     переведённая в градус. Комната и шов идут по одним часам и в одном
     градусе — это один свет в двух местах, а не два прибора, которые
     когда-нибудь разойдутся.

     СВЕТЛОТА КРАСКИ — оставлена от шва (LIGHT): это выверенная поправка на
     то, что синий читается тусклее жёлтого при равной светлоте. Не путать
     её с количеством света: это «сколько весит ЭТОТ тон», а не «сколько
     света в комнате».

     КОЛИЧЕСТВО СВЕТА — «светотерапия», и это новая кривая, ROOM. Она
     привязана к ЧАСУ, а не к тону: в четыре утра комната почти погасшая, к
     полудню разгорается, к ночи гаснет обратно. Именно это и есть терапия
     — свет, который живёт по суткам, а не краска, которая едет по кругу.

     ЦЕНА. Пишется не в корень, а в один элемент #sbMoodTint: запись
     свойства в корень объявляет устаревшим стиль ВСЕГО документа (D-093,
     D-112), а inline-стиль одного элемента — нет. Пишем, только когда
     изменился округлённый градус или округлённая доля света: около
     семисот записей в сутки в один элемент. */
  var ROOM = [
    0.10, 0.07, 0.05, 0.04, 0.05, 0.09, 0.18, 0.32, 0.48, 0.62, 0.74, 0.84,
    0.92, 1.00, 0.97, 0.90, 0.80, 0.68, 0.55, 0.43, 0.34, 0.27, 0.20, 0.15
  ];
  var WP_A1 = [0.13, 0.44];   /* верхний свет: тихо … ярко */
  var WP_A2 = [0.08, 0.29];   /* нижний свет */
  /* ТРЕТИЙ СЛОЙ — И ЭТО ГЛАВНЫЙ ИЗ ТРЁХ.
     Первая редакция двигала только два цветных пятна, и закон её отверг:
     на настоящих пикселях полдень оказался НЕ СВЕТЛЕЕ трёх часов ночи
     (0.0145 против 0.0151). Причина простая и её стоит записать: два
     насыщенных пятна, накрывающих меньше половины стола, меняют СРЕДНЮЮ
     яркость почти никак — они меняют цвет, а не количество света. А
     «светотерапия» — это именно количество.
     Значит нужен слой во весь стол: мягкий, почти белый свет часа. Он
     ненасыщенный (WP_WASH_SAT) — потому что дневной свет в комнате белый, а
     не бирюзовый, и потому что зелёный канал, который и решает яркость,
     у ненасыщенного цвета сильнее. Ночью его нет вовсе. */
  /* ЗАЛИВКА УБАВЛЕНА, ЦВЕТНЫЕ ПЯТНА ПРИБАВЛЕНЫ (v78). Пока заливкой
     пользовалась одна суточная комната, её потолок в 0.46 всплывал редко — на
     час в сутки. Светотерапия держится высоко ВСЁ ВРЕМЯ, и на снимке
     основателя стол оказался залит молоком: цвет комнаты был, но он потонул в
     белизне, и смена тона переставала читаться. Отсюда и слова «цвета
     меняются слишком медленно либо не меняются совсем» — они менялись, но их
     не было видно. Комнату надо ОСВЕЩАТЬ, а не заволакивать. */
  var WP_WASH = [0.00, 0.30];
  var WP_WASH_SAT = 26, WP_WASH_LIGHT = 66;

  window.sbWallpaperForTime = function (ms) {
    var d = new Date(typeof ms === "number" ? ms : Date.now());
    var minutes = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
    var hue = Math.round(minutes / 1440 * 360 * 10) / 10;
    var pos = minutes / 60;
    var i = Math.floor(pos) % 24, j = (i + 1) % 24, f = pos - Math.floor(pos);
    var lvl = ROOM[i] + (ROOM[j] - ROOM[i]) * f;
    lvl = Math.round(lvl * 1000) / 1000;
    var r2 = function (v) { return Math.round(v * 1000) / 1000; };
    return {
      hue: hue,
      level: lvl,
      sat: DRIFT_SAT,
      c1: hslHex(hue, DRIFT_SAT, driftLight(hue)),
      c2: hslHex(hue + 28, DRIFT_SAT, Math.min(92, driftLight(hue + 28) + 10)),
      c3: hslHex(hue, WP_WASH_SAT, WP_WASH_LIGHT),
      a1: r2(WP_A1[0] + (WP_A1[1] - WP_A1[0]) * lvl),
      a2: r2(WP_A2[0] + (WP_A2[1] - WP_A2[0]) * lvl),
      a3: r2(WP_WASH[0] + (WP_WASH[1] - WP_WASH[0]) * lvl)
    };
  };

  /* ============================================ светотерапия (D-131) §

     ПОВОД: «в wallpaper должен быть режим светотерапия концептуально
     оформленный и с такой же красивой иконкой как у daylight, но только в
     тематике светотерапии».

     ЭТО ДРУГОЙ ПРЕДМЕТ, А НЕ ВТОРАЯ КРАСКА. Daylight следует ЧАСАМ: комната
     равна часу, круг занимает сутки, ход принципиально незаметен — он и не
     должен быть заметен, часы не показывают. Светотерапия ничего не
     показывает: она РАБОТАЕТ. У неё есть длительность сеанса, и за этот сеанс
     через комнату проходят все наши цвета — каждый успевает побыть и уйти.
     Ход виден, если посмотреть. Не виден — значит это не терапия.

     ДЛИТЕЛЬНОСТЬ. Двадцать восемь минут: семь цветов по четыре минуты —
     столько держат цвет в цветотерапии, и столько же длится обычный сеанс
     световой лампы. Число взято оттуда, а не выбрано на глаз.

     ЯРКОСТЬ. Лампа не гаснет: свет держится высоко весь сеанс и лишь дышит
     вместе с цветом — каждый цвет приходит, разгорается и уходит. Комната при
     этом остаётся тёмной ровно настолько, чтобы подписи читались: это
     стережёт тот же закон, что и у Daylight.

     ЦЕНА. Пишется в один элемент, как и Daylight. Тон округляется до градуса,
     градус меняется раз в 4.7 секунды — двенадцать записей в минуту в один
     #sbMoodTint, без единой записи в корень документа. */
  var SESSION_MS = 28 * 60 * 1000;
  var TH_LEVEL = [0.62, 1.00];
  var TH_A1 = [0.26, 0.44], TH_A2 = [0.16, 0.28], TH_WASH = [0.22, 0.40];

  window.sbTherapyForTime = function (ms) {
    var t = (typeof ms === "number" ? ms : Date.now());
    var phase = (t % SESSION_MS) / SESSION_MS;          /* 0..1 — место в сеансе */
    var hue = Math.round(phase * 360 * 10) / 10;
    /* Дыхание цвета: семь вдохов за круг — по одному на цвет. */
    var breath = (1 - Math.cos(phase * 7 * 2 * Math.PI)) / 2;
    var lvl = Math.round((TH_LEVEL[0] + (TH_LEVEL[1] - TH_LEVEL[0]) * breath) * 1000) / 1000;
    var r2 = function (v) { return Math.round(v * 1000) / 1000; };
    var mix = function (p) { return r2(p[0] + (p[1] - p[0]) * lvl); };
    return {
      hue: hue, level: lvl, sat: DRIFT_SAT,
      c1: hslHex(hue, DRIFT_SAT, driftLight(hue)),
      c2: hslHex(hue + 28, DRIFT_SAT, Math.min(92, driftLight(hue + 28) + 10)),
      c3: hslHex(hue, WP_WASH_SAT, WP_WASH_LIGHT),
      a1: mix(TH_A1), a2: mix(TH_A2), a3: mix(TH_WASH)
    };
  };

  function tintRgba(hex, a) {
    var c = hexToRgb(hex);
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + a + ")";
  }
  /* Вынесено наружу ровно затем, чтобы закон мог сфотографировать любой час,
     не переводя часов машины, и фотографировал при этом НАСТОЯЩИЙ красящий
     ход, а не свою копию его замысла. */
  /* Солнце перерисовывается, только когда сдвиг виден: место — до процента,
     сила — до сотой, цвет — от тона, округлённого до шести градусов. Пятно с
     полутенью растрирует браузер, и делать это на каждом такте пружины
     (у Студии — раз в три секунды) значило бы платить за невидимое. */
  var sunPainted = "";
  function paintTint(w, ms) {
    var el = doc.getElementById("sbMoodTint");
    if (el && root.getAttribute("data-theme") === "light") {
      var q = { hue: Math.round(((w && w.hue) || 0) / 6) * 6, sat: w && w.sat, level: Math.round(((w && w.level) || 0) * 50) / 50 };
      var img = sunPaint(q, typeof ms === "number" ? ms : Date.now()).image;
      if (img !== sunPainted || el.style.backgroundImage === "") { sunPainted = img; el.style.backgroundImage = img; }
      return w;
    }
    sunPainted = "";
    if (el) {
      el.style.backgroundImage =
        "radial-gradient(900px 640px at 76% 16%, " + tintRgba(w.c1, w.a1) + ", transparent 64%)," +
        "radial-gradient(760px 580px at 16% 84%, " + tintRgba(w.c2, w.a2) + ", transparent 62%)," +
        "linear-gradient(" + tintRgba(w.c3, w.a3) + ", " + tintRgba(w.c3, w.a3) + ")";
    }
    return w;
  }
  window.sbTherapyApply = function (ms) { return paintTint(window.sbTherapyForTime(ms), ms); };
  /* Из света комнаты — её краска: два пятна и мягкая заливка во весь стол. */
  function tintOf(w) {
    var r2 = function (v) { return Math.round(v * 1000) / 1000; };
    var lvl = w.level;
    var mix = function (p) { return r2(p[0] + (p[1] - p[0]) * lvl); };
    /* Сдвиг второго света — свой у комнаты, где он объявлен (D-738), иначе +28°. */
    var md = w.mood ? moodDef(w.mood) : null, h2 = w.hue + (md && typeof md.lift === "number" ? md.lift : 28);
    /* У Тепла свет комнаты свой (D-824): пятна t1/t2 и дымка t3 — тон
       комнаты со сдвигом, своя насыщенность и светлота; k1/k2/wk — их сила.
       Дымка — оранжевая (было бежевое 26 % / 66 %) и в четыре раза тише:
       бежевая пелена на тёмном и делала стол бурым. */
    var k = function (v, f) { return md && typeof f === "number" ? r2(v * f) : v; };
    return {
      hue: w.hue, level: lvl, sat: w.sat,
      c1: md && md.t1 ? hslHex(w.hue + md.t1[0], md.t1[1], md.t1[2]) : hslHex(w.hue, w.sat, driftLight(w.hue)),
      c2: md && md.t2 ? hslHex(w.hue + md.t2[0], md.t2[1], md.t2[2]) : hslHex(h2, w.sat, Math.min(92, driftLight(h2) + 10)),
      c3: md && md.t3 ? hslHex(w.hue + md.t3[0], md.t3[1], md.t3[2]) : hslHex(w.hue, WP_WASH_SAT, WP_WASH_LIGHT),
      a1: k(mix(WP_A1), md && md.k1), a2: k(mix(WP_A2), md && md.k2), a3: k(mix(WP_WASH), md && md.wk)
    };
  }
  window.sbRoomTint = tintOf;
  window.sbWallpaperApply = function (ms) {
    var w = window.sbWallpaperForTime(ms);
    var el = doc.getElementById("sbMoodTint");
    if (el && root.getAttribute("data-theme") === "light") { paintTint(w, ms); return w; }
    if (el) {
      el.style.backgroundImage =
        "radial-gradient(900px 640px at 76% 16%, " + tintRgba(w.c1, w.a1) + ", transparent 64%)," +
        "radial-gradient(760px 580px at 16% 84%, " + tintRgba(w.c2, w.a2) + ", transparent 62%)," +
        "linear-gradient(" + tintRgba(w.c3, w.a3) + ", " + tintRgba(w.c3, w.a3) + ")";
    }
    return w;
  };
  function wpClear() {
    var el = doc.getElementById("sbMoodTint");
    if (el) el.style.backgroundImage = "";
  }

  var wpTimer = null, wpLastHue = null, wpLastLvl = null, wpMode = null;
  /* ОДИН ХОД НА КОМНАТУ И ШОВ. Раньше их было два: свой таймер у обоев и
     свой у краски. Два хода об одном и том же однажды разошлись бы — как
     разошлись сами комната и шов. Теперь пружина одна. */
  /* ── У КОМНАТЫ И ШВА РАЗНОЕ РАЗРЕШЕНИЕ, И ЭТО ИЗМЕРЕНО ────────────────
     Комната — большое мягкое поле на ОДНОМ элементе: писать его часто дёшево,
     и градус за градусом там читается как плавность.
     Шов — тонкая линия, и живёт он в КОРНЕ документа, а запись в корень
     объявляет устаревшим стиль всего документа (D-093, D-112). Прибор
     показал: при кольце в четырнадцать минут выходило 29 записей в корень за
     пять секунд — шесть в секунду. Это много.
     Поэтому шов округляется до четырёх градусов. На тонкой линии четыре
     градуса не различить, а записей в корень становится вчетверо меньше.
     Разные поверхности — разное разрешение, и каждое оправдано тем, что на
     этой поверхности видно. */
  var wpLastSeam = null;
  /* ── ЧТО НАПИСАНО, А НЕ ЧТО «БЫЛО БЫ» (D-143) ──────────────────────────
     Замер клиники: замороженная комната (Турбо) продолжала двигаться для
     ЧИТАТЕЛЕЙ — часы за четыре секунды покоя трижды писали в корень. Причина
     — раздвоение знания, шестой случай в этом проекте: пружина хранила
     надетый свет в wpLastHue/wpLastLvl, а sbGetCurrentAccent каждый раз
     ВЫЧИСЛЯЛ свет заново от Date.now(). Заморозка останавливала перо, но не
     часы, по которым читают, — и «замерла» было неправдой.
     Теперь надетый свет лежит в ОДНОМ месте. Заморозка оставляет его
     написанным, и все читатели видят то же самое, что видит глаз. */
  var wpNow = null;
  function wpTick(force) {
    var w = window.sbRoomLight(Date.now(), wpMode);
    wpNow = w;
    var hue = Math.round(w.hue), lvl = Math.round(w.level * 200);
    if (!force && hue === wpLastHue && lvl === wpLastLvl) return;
    wpLastHue = hue; wpLastLvl = lvl;
    var tickAt = Date.now();
    paintTint(tintOf(w), tickAt);
    var step = Math.round(w.hue / 4);
    if (force || step !== wpLastSeam) {
      wpLastSeam = step;
      var seam = window.sbSeamForRoom(w);
      applyAccent(seam.a1, seam.a2, seam.ember);
      sunVars(w, tickAt);
      if (window.sbClockLight) window.sbClockLight();
      /* И живой фон: его палитра — тот же свет (D-159). Зовём на шаге ШВА, а
         не на каждом такте пружины: поле само доводит цвет плавно, и чаще
         ему незачем. */
      if (window.sbField && typeof window.sbField.mood === "function") {
        try { window.sbField.mood(wpMode); } catch (e) { /* ignore */ }
      }
    }
  }
  /* Шаг подобран под кольцо: у сеанса в четырнадцать минут округлённый
     градус меняется каждые 2.3 с, у суточного — раз в четыре минуты. Спим
     ровно столько, сколько нужно этому кольцу, и ни секундой чаще. */
  function wpStart(mode) {
    wpStop();
    wpMode = mode;
    wpTick(true);
    /* Турбо не спрашивают здесь: он замораживает явно (sbRoomFreeze). Иначе
       порядок записи в хранилище решал бы, оживёт комната или нет, — а это
       ровно тот вид скрытой связи, из-за которого шов и комната когда-то
       разошлись. */
    var cyc = window.sbMoodCycle(mode);
    /* ── ШАГ ПРУЖИНЫ: МЕЛКО И ЧАСТО, А НЕ РЕДКО И КРУПНО (D-158) ──────────
       ПОВОД, дословно от основателя: «в feast видно слишком сильно за счёт
       мерцания, что цветовая гамма или свет или и то, и другое переключаются
       (это слишком сильно заметно на телефоне)».
       ЗАМЕР НА ТЕЛЕФОННОМ КАДРЕ, пять секунд праздника, средний цвет куска
       стола: средний шаг 0.19, а НАИБОЛЬШИЙ 6.49 — при том что за все пять
       секунд свет прошёл 5.85. То есть одна ступенька несла больше, чем весь
       путь: свет не тёк, он щёлкал. Причина — нижний порог в одну секунду:
       праздник проходит 6° в секунду и вываливал их одним прыжком.
       Порог опущен до четверти секунды. Меняется от этого ТОЛЬКО быстрая
       комната: у светотерапии шаг 1166 мс, у Студии 3333 — оба выше порога и
       остаются прежними. Дороже это не стало: краска пишется на ОДИН элемент,
       а дорогая запись в корень (шов) по-прежнему случается раз в четыре
       градуса, то есть с той же частотой, что и раньше. */
    var step = roomTick(mode);
    wpTimer = setInterval(function () { wpTick(false); }, step);
  }
  /* Такт пружины — одна формула, спрашиваемая и ходом, и законом
     room-and-seam: закон меряет шаг по всему кольцу и обязан знать тот же
     такт, а не переписывать его себе. Порог в четверть секунды — D-158. */
  function roomTick(mode) {
    var cyc = window.sbMoodCycle(mode);
    return Math.max(250, Math.min(60000, Math.round(cyc / 720)));
  }
  window.sbRoomTick = roomTick;
  /* ОСТАНОВИТЬ ХОД — НЕ ЗНАЧИТ ПОГАСИТЬ СВЕТ. Турбо замораживает комнату
     такой, какая она сейчас: краска остаётся, идёт только пружина. Гасить
     краску нужно лишь при полной разборке. */
  function wpFreeze() {
    if (wpTimer) { clearInterval(wpTimer); wpTimer = null; }
  }
  function wpStop() {
    wpFreeze();
    wpLastHue = null; wpLastLvl = null; wpLastSeam = null; wpMode = null;
    wpNow = null; wpSeam = null;        /* света нет — и читатели это видят */
    wpClear();
  }
  window.sbWallpaperDrifting = function () { return !!wpTimer; };
  window.sbRoomDrifting = function () { return !!wpTimer; };
  window.sbRoomFreeze = function () { wpFreeze(); };
  /* Свет, который СЕЙЧАС НАПИСАН на комнате. Читают отсюда все, кому нужен
     её цвет: иначе замороженная комната продолжала бы плыть у них в руках. */
  window.sbRoomNow = function () { return wpNow; };
  window.sbRoomThaw = function () { if (!wpTimer) wpStart(window.sbGetWallpaperMood()); };

  /* Надеть настроение умеет ОДНА функция. Раньше это знали в двух местах —
     здесь и в boot, — места разошлись, и выбранный Ocean не переживал
     перезагрузку: boot восстанавливал всё, кроме него, по строке, оставшейся
     с тех пор, когда Ocean был значением по умолчанию. Чинится не строка, а
     раздвоение. */
  /* ── УГЛИ: ЧЁРНОЕ И ОДНО ТЛЕЮЩЕЕ ПЯТНЫШКО · решение D-631 ─────────────
     Основатель 09.11.2026: «Угли» — «самые чёрные», но не мёртвые: одно
     тлеющее пятнышко; при каждом входе — новое место в средней зоне экрана
     (не у края), медленно тлеет; при «меньше движения» — неподвижно.
     Место выбирается один раз за вход и не пишется на диск. */
  var smoulderAt = null;
  function paintSmoulder(valid) {
    var layer = $(".wp-layer");
    if (!layer) return;
    var el = $("#sbSmoulder");
    if (valid !== "ember") { if (el) el.hidden = true; return; }
    if (!el) {
      el = doc.createElement("div");
      el.id = "sbSmoulder";
      el.setAttribute("aria-hidden", "true");
      layer.appendChild(el);
    }
    if (!smoulderAt) smoulderAt = { x: 30 + Math.random() * 40, y: 34 + Math.random() * 32 };
    el.style.left = smoulderAt.x.toFixed(2) + "%";
    el.style.top = smoulderAt.y.toFixed(2) + "%";
    el.hidden = false;
  }
  window.sbSmoulderAt = function () { return smoulderAt ? { x: smoulderAt.x, y: smoulderAt.y } : null; };
  function applyMood(valid) {
    if (valid === "studio") root.removeAttribute("data-wp-mood");
    else root.setAttribute("data-wp-mood", valid);
    paintSmoulder(valid);
    /* Живы ВСЕ комнаты, а не одна: ход идёт при любом настроении. */
    wpStart(valid);
  }

  window.sbWallpaperMoods = MOODS.map(function (m) {
    return { id: m.id, name: m.name, drift: !!m.drift, session: !!m.session, pult: !!m.pult, words: !!m.words };
  });
  /* ── КОМНАТА, ПОДАРЕННАЯ СУНДУКОМ (D-255) ──────────────────────────────
     Список комнат не константа: Сундук дарит новые, и они входят в тот же
     ряд, тем же светом (sbRoomLight) и той же палитрой поля. Список для
     окон (sbWallpaperMoods) — тот же предмет, а не копия: дописывается в
     него, чтобы Настройки и панель увидели комнату без перерисовки списка. */
  window.sbAddMood = function (def) {
    if (!def || !def.id || MOODS.some(function (m) { return m.id === def.id; })) return false;
    MOODS.push(def);
    window.sbWallpaperMoods.push({ id: def.id, name: def.name, drift: !!def.drift, session: !!def.session });
    return true;
  };
  /* Снятые темы (D-630): у кого сохранён «Закат», тот тихо переходит на
     «Тепло» — без извещения, одной записью при первом чтении. */
  /* D-871: снятые четыре — тоже тихо на Тепло. */
  var RETIRED_MOODS = { sunset: "studio", feast: "studio", mono: "studio", daylight: "studio", therapy: "studio" };
  window.sbGetWallpaperMood = function () {
    var v = (window.sbDB && window.sbDB.get(MOOD_KEY)) || "studio";
    if (Object.prototype.hasOwnProperty.call(RETIRED_MOODS, v)) {
      v = RETIRED_MOODS[v];
      try { if (window.sbDB) window.sbDB.set(MOOD_KEY, v); } catch (e) { /* закрыто — переведём при следующем чтении */ }
    }
    return MOODS.some(function (m) { return m.id === v; }) ? v : "studio";
  };
  window.sbSetWallpaperMood = function (id) {
    var valid = MOODS.some(function (m) { return m.id === id; }) ? id : "studio";
    applyMood(valid);
    if (window.sbDB) window.sbDB.set(MOOD_KEY, valid);
    $$('[data-mood]').forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-mood") === valid); });
    sbBus.emit("mood:change", { id: valid });
    sbEvent("sb:theme", { id: valid });
    announceSetting("mood", { id: valid });
    return valid;
  };

  /* ── КРЮЧКИ «ДОМ — МОЙ» (D-800, v178-H4a; пакет П0) ───────────────────
     Пять пакетов работают параллельно и не правят чужих файлов, поэтому
     оболочка даёт им крючки, а не места в своём коде:
       sb:theme       — тема сменилась ({ id }); шлётся из sbSetWallpaperMood.
       sb:say         — система хочет сказать ({ title, text, kind, tone,
                        sticky, source, el }); пока голоса (П1) нет, каждое
                        извещение .toast порождает sb:say — переходник ниже.
       sb:first-word  — первое слово сказано, мир создан и стол открыт
                        ({ at, lang }); слушают знакомство (П2) и
                        приветственная заметка (П3).
     Все три — CustomEvent на window и то же имя в sbBus.
     sbMoodsHook — список тем для П4 (themes.css/field.js): заменить ряд,
     снять тему с тихим переходом (ember → eclipse). Сами темы здесь не
     заводятся. */
  function sbEvent(name, detail) {
    try { window.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) { /* без CustomEvent — только шина */ }
    sbBus.emit(name, detail);
  }
  window.sbEvent = sbEvent;
  function moodRow(m) {
    return { id: m.id, name: m.name, drift: !!m.drift, session: !!m.session, pult: !!m.pult, words: !!m.words };
  }
  window.sbMoodsHook = {
    /* Копии: снаружи список правится только дверями ниже. */
    list: function () { return MOODS.map(function (m) { var o = {}, k; for (k in m) o[k] = m[k]; return o; }); },
    retired: function () { var o = {}, k; for (k in RETIRED_MOODS) o[k] = RETIRED_MOODS[k]; return o; },
    /* Заменить ряд тем целиком (порядок — порядок показа). sbWallpaperMoods
       правится НА МЕСТЕ: окна держат ссылку на этот же массив. */
    replace: function (defs) {
      if (!Array.isArray(defs) || !defs.length) return false;
      MOODS.length = 0;
      defs.forEach(function (d) { if (d && d.id) MOODS.push(d); });
      window.sbWallpaperMoods.length = 0;
      MOODS.forEach(function (m) { window.sbWallpaperMoods.push(moodRow(m)); });
      return true;
    },
    /* Снять тему: у кого сохранена from, тот тихо переходит на to при
       первом же чтении (как sunset → studio, D-630). */
    retire: function (from, to) {
      if (!from || !to) return false;
      RETIRED_MOODS[from] = to;
      return true;
    }
  };

  /* ПЕРЕХОДНИК «извещение → sb:say». Смотрит на #toastLayer, а не правит
     showToast: блок извещений — пакет П1, и он заберёт тосты целиком.
     Смысл берётся из самого извещения: kind (event — пришло само, confirm —
     ответ на нажатие), tone (warn/calm/ask/standing/undo/plain), sticky —
     ждёт ответа и не тает. Когда П1 сам шлёт sb:say, он ставит
     window.sbSayOwned = true, и переходник молчит. */
  (function sayBridge() {
    function tone(el) {
      var c = el.classList;
      if (c.contains("toast-warn")) return "warn";
      if (c.contains("toast-ask")) return "ask";
      if (c.contains("toast-standing")) return "standing";
      if (c.contains("toast-undo")) return "undo";
      if (c.contains("toast-calm")) return "calm";
      return "plain";
    }
    function watch() {
      var host = doc.getElementById("toastLayer");
      if (!host || typeof MutationObserver !== "function") return;
      new MutationObserver(function (recs) {
        if (window.sbSayOwned) return;
        recs.forEach(function (r) {
          Array.prototype.forEach.call(r.addedNodes, function (el) {
            if (!el || el.nodeType !== 1 || !el.classList.contains("toast")) return;
            sbEvent("sb:say", {
              title: el.getAttribute("data-title") || "",
              text: el.getAttribute("data-text") || "",
              kind: el.getAttribute("data-kind") || "confirm",
              tone: tone(el),
              sticky: el.getAttribute("data-ttl") === "inf",
              source: "toast",
              el: el
            });
          });
        });
      }).observe(host, { childList: true });
    }
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", watch);
    else watch();
  })();

  /* wallpaper contract stubs — engine dropped (§12); callers must never throw */
  window.sbWallpaperPulse = function (/* x_px, y_px */) { };
  window.sbNoteGlowSet = function (/* slot, x_frac, y_frac, intensity */) { };
  window.sbNoteGlowClear = function (/* slot */) { };
  window.sbIconGlowSet = function () { };
  window.sbIconGlowClear = function () { };

  /* =============================================================== toasts §7 */

  function dnd() { return window.sbGetControlToggle("dnd"); }

  function buildToast(title, text, iconSvg, extraClass, kind) {
    var t = doc.createElement("div");
    t.className = "toast" + (extraClass ? " " + extraClass : "");
    t.setAttribute("role", "status");
    t.setAttribute("data-kind", kind === "event" ? "event" : "confirm");
    t.setAttribute("data-title", String(title == null ? "" : title));
    t.setAttribute("data-text", String(text == null ? "" : text));
    t.innerHTML =
      '<div class="toast-icon">' + (iconSvg || "") + "</div>" +
      '<div class="toast-body"><div class="toast-title">' + escapeHtml(title) + "</div>" +
      '<div class="toast-text">' + escapeHtml(text) + "</div></div>";
    return t;
  }

  function mountToast(t, ttl) {
    /* ── ИЗВЕЩЕНИЕ ГОВОРИТ ГОЛОС (D-810, v178-H4a) ─────────────────────────
       Решение основателя 11.11.2026: плашки .toast уходят — их слова говорит
       голос дома (core/voice.js, пыль света у самого низа). Сорок с лишним мест
       зовут showToast/showStandingToast/sbAsk/sbShowUndoToast как прежде; здесь
       — переходник: тот же элемент (data-title, кнопки .toast-action, handle.el)
       отдаётся голосу, и он становится строкой фразы, а кнопки — словами.
       Голоса нет (voice.js не загрузился) — старая плашка ниже, как была.
       Охраняется tools/voice-no-plaques-check.mjs. */
    if (window.sbVoice && typeof window.sbVoice.take === "function") return window.sbVoice.take(t, ttl);
    /* ── ДО ГОЛОСА — НЕ ПЛАШКА, А ОЖИДАНИЕ (D-822, основатель 11.11.2026:
       «не будут всплывать абсолютно никакие оповещения, никакие подсказки,
       кроме самого голоса») ─────────────────────────────────────────────
       shell.js грузится раньше voice.js, и слово, сказанное в этот миг
       (запись не легла, ключи, замок), прежде вставало старой плашкой .toast.
       Теперь оно ждёт голоса и уходит ему, как только он встал. Голос так и
       не пришёл (voice.js не загрузился) — слово не рисуется ничем: на столе
       нет второго места речи. Охраняется tools/only-voice-check.mjs. */
    return waitVoice(t, ttl);
  }
  var preVoice = [], preVoiceT = 0, preVoiceN = 0;
  function waitVoice(t, ttl) {
    var e = { t: t, ttl: ttl, h: null, gone: false };
    preVoice.push(e);
    if (!preVoiceT) preVoiceT = setInterval(function () {
      var V = window.sbVoice;
      if (V && typeof V.take === "function") {
        clearInterval(preVoiceT); preVoiceT = 0;
        preVoice.splice(0).forEach(function (q) { if (!q.gone) q.h = V.take(q.t, q.ttl); });
        return;
      }
      /* ОТКАТ: голоса нет полминуты — ожидание снимается молча, плашки нет. */
      if (++preVoiceN > 300) { clearInterval(preVoiceT); preVoiceT = 0; preVoice.length = 0; if (window.console) console.warn("[shell] голос не пришёл — извещение не сказано"); }
    }, 100);
    return { el: t, dismiss: function () { e.gone = true; if (e.h && e.h.dismiss) e.h.dismiss(); } };
  }
  /* Прежняя плашка (тело mountToast до D-810: место на линии, замещение
     подтверждений D-252, нить порога D-726, покой D-176) снята D-822: её
     работу делает голос (voice.js: очередь, «подтверждение сменяет
     подтверждение», срок, «меньше движения»). */

  window.showToast = function (title, text, iconSvg, force, extraClass, kind) {
    /* «Не беспокоить» глушит голос, но не вечерний выпуск: пришедшее само
       ложится туда молча (D-813). */
    if (dnd() && !force) { if (window.sbVoice && window.sbVoice.quietly) window.sbVoice.quietly(title, text, kind, extraClass); return null; }
    return mountToast(buildToast(title, text, iconSvg, extraClass, kind), 5800);
  };

  /* ── ЯВНО ЗАПРОШЕННОЕ ВЫТЕСНЯЕТ САМОСЛУЧИВШЕЕСЯ (v47.1) ────────────────
     На телефоне извещения и подсказка стола живут в одном нижнем углу — и
     когда человек нажал лампочку, извещение оказывалось поверх того, что
     он только что попросил. Правило одно и общее: поверхность, которую
     человек вызвал сам, важнее поверхности, которая пришла сама. Извещения
     уходят своим обычным путём (та же анимация, что по нажатию) — они и
     так живут пять секунд, а подсказка не ждёт. */
  window.sbToastsYield = function () {
    /* голос уступает так же: фраза, пришедшая сама, тает (важное и вопрос — нет) */
    if (window.sbVoice && window.sbVoice.yieldTo) { var was = window.sbVoice.state().speaking; window.sbVoice.yieldTo(); return was ? 1 : 0; }
    var host = $("#toastLayer");
    if (!host) return 0;
    var list = $$(".toast", host);
    list.forEach(function (t) {
      t.classList.add("out");
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 240);
    });
    return list.length;
  };

  /* ── ИЗВЕЩЕНИЕ, КОТОРОЕ ЖДЁТ ОТВЕТА (D-286) ─────────────────────────────
     Стоит на той же линии, что и все (одно место речи, v66), но не
     снимается по часам: его снимает ответ. Кнопки — действия; касание мимо
     кнопок убирает извещение, как и любое другое. «Не беспокоить» оно
     слушается: само пришедшее не говорит, когда просили тишины. */
  window.showStandingToast = function (title, text, iconSvg, actions, extraClass, force) {
    /* force — только для беды (D-291: выход вне описи): о ней молчать нельзя. */
    if (dnd() && !force) return null;
    var t = buildToast(title, text, iconSvg, "toast-standing" + (extraClass ? " " + extraClass : ""), "event");
    var row = doc.createElement("div");
    row.className = "toast-actions";
    var handle = null;
    (actions || []).forEach(function (a) {
      var b = doc.createElement("button");
      b.type = "button";
      b.className = "toast-action" + (a.quiet ? " quiet" : "");
      if (a.id) b.setAttribute("data-act", a.id);
      b.textContent = a.label;
      b.addEventListener("click", function () {
        if (handle) handle.dismiss();
        try { a.run(); } catch (e) { if (window.console) console.error(e); }
      });
      row.appendChild(b);
    });
    t.appendChild(row);
    handle = mountToast(t, Infinity);
    return handle;
  };

  /* ── ВОПРОС ЗАДАЁТСЯ СВОИМ ГОЛОСОМ (D-335) ──────────────────────────────
     ПОВОД — задание основателя «AESTHETIC SINGULARITY», §5 и §35: «dialogs»,
     «стандартный browser-like элемент», «каждая деталь должна принадлежать
     одному миру». Перепись 28.09.2026: четырнадцать мест спрашивали
     «удалить?», «выйти?», «как назвать?» через window.confirm и
     window.prompt — плашкой браузера: чужой шрифт, чужие кнопки «ОК /
     Отмена», чужое место на экране, и всё это посреди среды, которая всё
     остальное говорит сама и с одной линии (v66: одно место речи).
     Теперь вопрос — извещение, которое ждёт ответа (D-286): та же линия,
     те же кнопки-действия. Разница с D-286 в одном: вопрос задан В ОТВЕТ
     НА НАЖАТИЕ САМОГО ЧЕЛОВЕКА, поэтому «Не беспокоить» его не глушит —
     молчание здесь означало бы, что нажатие пропало.
     Ответ — обещание: да/нет; с полем — строка или null (отказ).
     Клавиатура: Enter — согласие, Escape — отказ. Фокус уходит на вопрос и
     возвращается туда, откуда пришёл. Второй вопрос сменяет первый, и
     первый получает отказ: два вопроса разом — это уже не разговор.
     Охраняется tools/ask-voice-check.mjs. */
  var askOpen = null;
  window.sbAsk = function (opts) {
    opts = opts || {};
    /* Вопрос одной строкой «Удалить? Это навсегда.»: до знака вопроса —
       заголовок, после — последствие. Так написаны все вопросы словаря. */
    if (opts.question && !opts.title) {
      var q = String(opts.question), cut = q.indexOf("? ");
      opts.title = cut < 0 ? q : q.slice(0, cut + 1);
      opts.text = cut < 0 ? "" : q.slice(cut + 2);
    }
    return new Promise(function (resolve) {
      if (askOpen) askOpen.cancel();
      var back = doc.activeElement;
      var t = buildToast(opts.title || "", opts.text || "", ICONS.window, "toast-standing toast-ask" + (opts.danger ? " toast-ask-danger" : ""), "event");
      t.setAttribute("role", "alertdialog");
      t.setAttribute("aria-live", "assertive");
      var field = null;
      if (opts.field) {
        field = doc.createElement("input");
        /* Поле для слова или кода скрывает набранное (D-346). */
        field.type = opts.field.secret ? "password" : "text";
        field.className = "toast-field";
        field.setAttribute("aria-label", opts.title || "");
        if (opts.field.placeholder) field.placeholder = opts.field.placeholder;
        field.value = opts.field.value || "";
        /* Набранное не уходит в память браузера (Р-S2.2, D-358): текст — off;
           секрет — one-time-code, потому что поле пароля на off менеджер
           паролей Chromium всё равно берёт себе. */
        field.setAttribute("autocomplete", opts.field.secret ? "one-time-code" : "off");
        t.appendChild(field);
      }
      var row = doc.createElement("div");
      row.className = "toast-actions";
      var handle = null, settled = false;
      var done = function (answer) {
        if (settled) return;
        settled = true;
        askOpen = null;
        doc.removeEventListener("keydown", onKey, true);
        if (handle) handle.dismiss();
        try { if (back && back.focus && doc.contains(back)) back.focus({ preventScroll: true }); } catch (e) { /* фокусу некуда вернуться — стол */ }
        resolve(answer);
      };
      var yes = function () { done(field ? field.value : true); };
      var no = function () { done(field ? null : false); };
      var onKey = function (ev) {
        if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); no(); return; }
        if (ev.key === "Enter" && (ev.target === field || (ev.target && ev.target.closest && ev.target.closest(".toast-ask")))) {
          /* ОПАСНЫЙ ВОПРОС (D-855-DANGER-ASKS-NO, глубокий аудит Б-2): Enter никогда не стирает —
             привычный Enter или повторное нажатие отвечают «нет»; «удалить» — только явным касанием
             или пробелом на кнопке, до которой дошли Tab. */
          if (opts.danger) { ev.preventDefault(); ev.stopPropagation(); no(); return; }
          if (ev.target && ev.target.closest && ev.target.closest("button.toast-action.quiet, button.toast-action[data-act=\"alt\"]")) return;
          ev.preventDefault(); ev.stopPropagation(); yes();
        }
      };
      var okBtn = doc.createElement("button");
      okBtn.type = "button";
      okBtn.className = "toast-action";
      okBtn.setAttribute("data-act", "yes");
      okBtn.textContent = opts.ok || tr("ask.ok");
      okBtn.addEventListener("click", yes);
      var noBtn = doc.createElement("button");
      noBtn.type = "button";
      noBtn.className = "toast-action quiet";
      noBtn.setAttribute("data-act", "no");
      noBtn.textContent = opts.cancel || tr("ask.cancel");
      noBtn.addEventListener("click", no);
      row.appendChild(okBtn);
      /* ВТОРОЙ ОТВЕТ (D-1500-PULT-B): вопрос с выбором из двух дел — «заменить» или «добавить к своему» — несёт
         opts.alt {label, value}; касание даёт value. Enter на нём не отвечает согласием, у опасного вопроса Enter —
         по-прежнему «нет». Отказ («отмена», Escape, касание мимо) — как всегда. */
      if (opts.alt && opts.alt.label) {
        var altBtn = doc.createElement("button");
        altBtn.type = "button";
        altBtn.className = "toast-action";
        altBtn.setAttribute("data-act", "alt");
        altBtn.textContent = opts.alt.label;
        altBtn.addEventListener("click", function () { done(opts.alt.value != null ? opts.alt.value : "alt"); });
        row.appendChild(altBtn);
      }
      row.appendChild(noBtn);
      t.appendChild(row);
      handle = mountToast(t, Infinity);
      if (!handle) { done(field ? null : false); return; }
      /* Касание мимо кнопок снимает извещение (D-286) — для вопроса это отказ. */
      t.addEventListener("click", function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest("button.toast-action, .toast-field")) return;
        no();
      });
      doc.addEventListener("keydown", onKey, true);
      askOpen = { cancel: no, el: t };
      /* опасный вопрос — фокус на «нет» (D-855): первым под рукой стоит то, что ничего не теряет */
      requestAnimationFrame(function () { try { (field || (opts.danger ? noBtn : okBtn)).focus({ preventScroll: true }); } catch (e) { /* фокус не обязателен */ } });
    });
  };
  window.sbAskOpen = function () { return !!askOpen; };

  /* ── ПОДСКАЗКА СВОИМ ГОЛОСОМ (D-339) ─────────────────────────────────────
     ПОВОД — задание основателя «AESTHETIC SINGULARITY», §6: «tooltips» в
     списке незаметных мест, где живут «самые дешёвые на вид решения».
     Перепись 28.09.2026: 61 кнопка носила подпись в title — и подсказку к
     ней рисовал браузер: жёлтой или серой плашкой своего шрифта, спустя
     свою секунду, в своём углу. Единственная надпись среды, которую среда
     не писала сама.
     Теперь подпись читается из title в миг, когда указатель пришёл на
     предмет, — раньше, чем браузер успевает показать своё, — и title
     снимается: браузер больше не при чём. Слово остаётся доступным: оно
     переезжает в data-tip, а кнопке без своих букв даётся aria-label.
     Подсказка показывается указателем мыши (наведение — про мышь, D-272)
     и клавиатурным фокусом; палец её не зовёт. Пишется на поверхности речи
     стола (--voice), тем же шрифтом, что всё; уходит по уходу указателя,
     по нажатию и по Escape. Охраняется tools/tip-voice-check.mjs. */
  var tipEl = null, tipTimer = null, tipAt = null;
  function tipText(el) {
    var t = el.getAttribute("data-tip");
    if (t) return t;
    var ti = el.getAttribute("title");
    if (!ti) return "";
    el.setAttribute("data-tip", ti);
    if (!el.getAttribute("aria-label") && !(el.textContent || "").trim()) el.setAttribute("aria-label", ti);
    el.removeAttribute("title");
    return ti;
  }
  function tipHide() {
    if (tipTimer) { clearTimeout(tipTimer); tipTimer = null; }
    tipAt = null;
    if (tipEl) tipEl.classList.remove("on");
  }
  function tipShow(el, text) {
    if (!doc.contains(el)) return;
    /* На касании подписи нет; при открытой панели — тоже: подпись к кнопке
       не висит под тем, что эта кнопка открыла (обход п.8). */
    if (root.getAttribute("data-input") === "touch") return;
    if (window.sbAnyPanelOpen && window.sbAnyPanelOpen()) return;
    if (!tipEl) { tipEl = doc.createElement("div"); tipEl.className = "sb-tip"; tipEl.setAttribute("role", "tooltip"); doc.body.appendChild(tipEl); }
    tipEl.textContent = text;
    tipEl.classList.remove("on");
    var r = el.getBoundingClientRect();
    var W = tipEl.offsetWidth, H = tipEl.offsetHeight, gap = 8;
    var x = Math.round(r.left + r.width / 2 - W / 2);
    x = Math.max(8, Math.min(x, window.innerWidth - W - 8));
    var y = Math.round(r.bottom + gap);
    if (y + H > window.innerHeight - 8) y = Math.round(r.top - gap - H);
    tipEl.style.left = x + "px";
    tipEl.style.top = y + "px";
    tipEl.classList.add("on");
  }
  function tipArm(el, delay) {
    var text = tipText(el);
    if (!text) return;
    tipAt = el;
    if (tipTimer) clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { tipTimer = null; if (tipAt === el) tipShow(el, text); }, delay);
  }
  doc.addEventListener("pointerover", function (ev) {
    if (ev.pointerType && ev.pointerType !== "mouse") return;
    var el = ev.target && ev.target.closest ? ev.target.closest("[title], [data-tip]") : null;
    if (!el || el.tagName === "IFRAME") { if (!el) tipHide(); return; }
    if (el === tipAt) return;
    tipHide();
    tipArm(el, 500);
  }, true);
  doc.addEventListener("pointerout", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("[data-tip]") : null;
    if (el && el === tipAt && !(ev.relatedTarget && el.contains(ev.relatedTarget))) tipHide();
  }, true);
  doc.addEventListener("focusin", function (ev) {
    var el = ev.target;
    if (!el || !el.matches || !el.matches("[title], [data-tip]") || el.tagName === "IFRAME") return;
    if (!el.matches(":focus-visible")) return;
    tipHide();
    tipArm(el, 500);
  }, true);
  doc.addEventListener("focusout", function () { tipHide(); }, true);
  doc.addEventListener("pointerdown", function () { tipHide(); }, true);
  doc.addEventListener("keydown", function (ev) { if (ev.key === "Escape") tipHide(); }, true);
  window.addEventListener("scroll", tipHide, true);
  /* Подпись, поставленная разметкой ПОСЛЕ прихода указателя (перерисовка
     комнаты), ловится тем же путём — при следующем движении. */

  function showUndoToast(title, text, onUndo) {
    if (dnd()) return null;
    var t = buildToast(title, text, ICONS.window, "toast-undo", "confirm");
    var btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "toast-action";
    btn.textContent = tr("toast.undo");
    t.appendChild(btn);
    var handle = mountToast(t, 5800);
    btn.addEventListener("click", function () {
      try { onUndo(); } catch (e) { if (window.console) console.error(e); }
      if (handle) handle.dismiss();
    });
    return handle;
  }
  window.sbShowUndoToast = showUndoToast;

  /* notification chirp (gated by the Sound toggle; Volume slider sets gain) */
  var audioCtx = null;
  window.SysBaby = window.SysBaby || {};
  window.SysBaby.playNotifSound = function () {
    if (!window.sbGetControlToggle("sound")) return false;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audioCtx = audioCtx || new Ctx();
      var vol = clamp(num(window.sbNotifVolume, 0.6), 0, 1) * 0.22;
      [880, 1320].forEach(function (f, i) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine"; o.frequency.value = f;
        g.gain.value = 0.0001;
        o.connect(g); g.connect(audioCtx.destination);
        var t0 = audioCtx.currentTime + i * 0.09;
        g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
        o.start(t0); o.stop(t0 + 0.2);
      });
      return true;
    } catch (e) { return false; }
  };

  /* Volume and brightness were the two settings that lied about being
     settings: both sliders worked for exactly as long as the tab stayed open
     and forgot themselves on reload, and neither had a reader another surface
     could ask. Now both persist through sbDB, both have get/set contracts,
     and both announce — so Pulse and the Control Center stay in step live. */
  /* ═══════════════ СТОРОНА УПРАВЛЯЮЩИХ КНОПОК (D-153) ═════════════════════
     ПОВОД, дословно от основателя 26.08.2026: «у заметок точно также должны
     кнопки закрыть и свернуть располагаться слева стороны, а не справа… И
     прошу совет внедрить в панель управления окон ещё одну кнопку, которая
     будет позволять переключать между левым и правым режимом расположения
     кнопок управления абсолютно всех окон».
     ДВА ТРЕБОВАНИЯ, И ВТОРОЕ СИЛЬНЕЕ. «Слева» — предпочтение; «АБСОЛЮТНО
     ВСЕХ ОКОН» — правило. Поэтому сторона объявляется ОДИН раз на документе,
     а не расставляется по местам: окна приложений и заметки на столе (те же
     окна, только маленькие) читают одно и то же слово и разъехаться не могут
     по построению. Знание одно — значит и спорить нечему.
     По умолчанию слева: так стоят кнопки у окон приложений с самого начала,
     и заметки теперь встают в тот же ряд. */
  var SIDE_KEY = "sysbaby.controls.side";
  function sideOf(v) { return v === "right" ? "right" : "left"; }
  window.sbGetControlSide = function () {
    var raw = window.sbDB ? window.sbDB.get(SIDE_KEY) : null;
    return sideOf(raw);
  };
  window.sbSetControlSide = function (side) {
    var v = sideOf(side);
    root.setAttribute("data-controls", v);
    /* Та же причина, что у яркости (D-170): загрузка ставит то же значение,
       что уже стоит, и не должна заводить ключ, которого человек не заводил. */
    if (window.sbDB && window.sbDB.get(SIDE_KEY) !== v) window.sbDB.set(SIDE_KEY, v);
    if (window.sbBus && window.sbBus.emit) window.sbBus.emit("setting:change", { kind: "side", value: v });
    try {
      doc.dispatchEvent(new CustomEvent("sysbaby:setting-changed", { detail: { kind: "side", value: v } }));
    } catch (e) { /* ignore */ }
    return v;
  };

  /* ═══════════════ ВИД ПУЛЬТА · D-740, D-742 (основатель 11.11.2026) ═════
     «ПУЛЬТ в H3c»: по умолчанию «крупные числа» (dizain-dorogo G2-v2), в
     Настройках → Оформление переключатель на «Световод» (жила, D-619 —
     сохранён целиком). Вид, а не устройство: узлы пульта одни и те же,
     меняется только класс на #sbControlCenter. Ключ пишется, только когда
     человек выбрал не то, что стоит (как сторона кнопок, D-153).
     Охраняется tools/pult-krupno-check.mjs. */
  var PULT_KEY = "sysbaby.pult.view";
  function pultOf(v) { return v === "svetovod" ? "svetovod" : "krupno"; }
  window.sbGetPultView = function () {
    return pultOf(window.sbDB ? window.sbDB.get(PULT_KEY) : null);
  };
  window.sbSetPultView = function (view) {
    var v = pultOf(view);
    if (window.sbDB && window.sbGetPultView() !== v) window.sbDB.set(PULT_KEY, v);
    if (window.sbBus && window.sbBus.emit) window.sbBus.emit("setting:change", { kind: "pult", value: v });
    try {
      doc.dispatchEvent(new CustomEvent("sysbaby:setting-changed", { detail: { kind: "pult", value: v } }));
    } catch (e) { /* ignore */ }
    return v;
  };

  /* ── ЗАПОЛНЕНИЕ ПОЛЗУНКА ЗНАЕТ ОДИН СЛУШАТЕЛЬ (D-156) ────────────────────
     У WebKit нет ::progress: пройденную часть рисует фон дорожки, а её длину
     приходится сообщать переменной. Слушатель стоит на ДОКУМЕНТЕ, а не на
     каждом ползунке: ползунки рождаются вместе с панелями, и новый получит
     заполнение сам, без единой правки в том месте, где его завели. */
  function paintRangeFill(el) {
    if (!el || el.type !== "range") return;
    var min = Number(el.min || 0), max = Number(el.max || 100), val = Number(el.value || 0);
    var span = max - min;
    var pct = span > 0 ? ((val - min) / span) * 100 : 0;
    el.style.setProperty("--fill", (Math.round(pct * 10) / 10) + "%");
  }
  window.sbPaintRangeFill = paintRangeFill;
  doc.addEventListener("input", function (ev) {
    if (ev.target && ev.target.type === "range") paintRangeFill(ev.target);
  }, true);
  /* И при появлении новых: панели рисуются разметкой, событие «input» до
     первого касания не приходит. Один проход по видимым — дёшево и без
     наблюдателей за деревом. */
  window.sbPaintAllRanges = function (host) {
    var list = (host || doc).querySelectorAll('input[type="range"]');
    for (var i = 0; i < list.length; i++) paintRangeFill(list[i]);
  };


  /* ═══════════════ ПОЛЗУНОК СОБСТВЕННОЙ ПОСТРОЙКИ · D-162 ═════════════════
     ПОВОД, дословно от основателя 27.08.2026, со снимком: «абсолютно не
     нравятся эти синие ползунки и ещё больше не нравится, что они не меняют
     цвет. прошу совет сделать их концептуальными, гениальными,
     интеллектуальными и дорогими, либо вообще их убрать».

     ЧТО ВЫЯСНИЛОСЬ ЗАМЕРОМ. В D-156 дорожку удалось одеть, а РУЧКУ — нет:
     снимок полосы ползунка показал 178 синих точек, то есть родной кружок
     браузера рисовался поверх нашей дорожки. Правило для ::-webkit-slider-
     thumb до него не доходило. Спорить с чужим псевдоэлементом — значит
     чинить то, чего не видишь: у него нет ни коробки, ни цвета, которые можно
     спросить (проверено в D-156: getComputedStyle отдаёт коробку самого поля).

     РЕШЕНИЕ — НЕ УПРЯМСТВО, А СМЕНА ОСНОВАНИЯ. Ползунок собирается из наших
     же узлов: дорожка, заполнение, палочка. Тогда нечему быть «синим»: цвет
     берётся оттуда же, откуда его берут часы, и меняется вместе с комнатой
     по построению, а не по правилу, которое браузер может не применить.

     ЧТО СОХРАНЕНО ОТ РОДНОГО ПОЛЯ, потому что терять это нельзя: роль
     «slider» и три числа для читалки экрана, работа с клавиатуры (стрелки,
     Home/End) и оба конца жеста — pointerup И pointercancel (D-144).
     ═══════════════════════════════════════════════════════════════════════ */
  window.sbSlider = function (host, opts) {
    if (!host) return null;
    var o = opts || {};
    var min = typeof o.min === "number" ? o.min : 0;
    var max = typeof o.max === "number" ? o.max : 100;
    var step = typeof o.step === "number" ? o.step : 1;
    var val = typeof o.value === "number" ? o.value : min;

    var el = doc.createElement("div");
    el.className = "sb-range";
    el.setAttribute("role", "slider");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-valuemin", String(min));
    el.setAttribute("aria-valuemax", String(max));
    if (o.label) el.setAttribute("aria-label", String(o.label));
    el.innerHTML =
      '<span class="sb-range-track"><span class="sb-range-fill"></span></span>' +
      '<span class="sb-range-stick"></span>';
    var fill = el.querySelector(".sb-range-fill");
    var stick = el.querySelector(".sb-range-stick");

    function clamp(v) { return Math.max(min, Math.min(max, v)); }
    function snap(v) { return Math.round((v - min) / step) * step + min; }
    function paint() {
      var pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
      fill.style.width = pct + "%";
      stick.style.left = pct + "%";
      el.setAttribute("aria-valuenow", String(Math.round(val)));
    }
    function put(v, tell) {
      var next = clamp(snap(v));
      if (next === val) return;
      val = next;
      paint();
      if (tell && typeof o.onInput === "function") o.onInput(val);
    }
    function fromX(x) {
      var r = el.getBoundingClientRect();
      if (!r.width) return val;
      return min + ((x - r.left) / r.width) * (max - min);
    }

    var dragging = false;
    function move(ev) { if (dragging) put(fromX(ev.clientX), true); }
    function end() {
      dragging = false;
      el.classList.remove("held");
      doc.removeEventListener("pointermove", move);
      doc.removeEventListener("pointerup", end);
      doc.removeEventListener("pointercancel", end);
    }
    el.addEventListener("pointerdown", function (ev) {
      dragging = true;
      el.classList.add("held");
      put(fromX(ev.clientX), true);
      doc.addEventListener("pointermove", move);
      doc.addEventListener("pointerup", end);
      /* Второй конец жеста — у пальца его забирают (D-144). */
      doc.addEventListener("pointercancel", end);
      ev.preventDefault();
    });
    el.addEventListener("keydown", function (ev) {
      var k = ev.key;
      if (k === "ArrowLeft" || k === "ArrowDown") { put(val - step, true); ev.preventDefault(); }
      else if (k === "ArrowRight" || k === "ArrowUp") { put(val + step, true); ev.preventDefault(); }
      else if (k === "Home") { put(min, true); ev.preventDefault(); }
      else if (k === "End") { put(max, true); ev.preventDefault(); }
    });

    host.appendChild(el);
    paint();
    return {
      el: el,
      get: function () { return val; },
      set: function (v) { put(v, false); }
    };
  };

  var VOLUME_KEY = "sysbaby.sound.volume";
  var BRIGHT_KEY = "sysbaby.display.brightness";

  window.sbNotifVolume = 0.6;
  window.sbGetNotifVolume = function () { return clamp(num(window.sbNotifVolume, 0.6), 0, 1); };
  window.sbSetNotifVolume = function (v) {
    var vol = clamp(num(v, 0.6), 0, 1);
    window.sbNotifVolume = vol;
    if (window.sbDB) window.sbDB.set(VOLUME_KEY, String(vol));
    announceSetting("volume", { value: vol });
    return vol;
  };

  window.sbGetBrightness = function () {
    var raw = window.sbDB ? window.sbDB.get(BRIGHT_KEY) : null;
    /* Number(null) is 0 — an unset brightness must read as FULL, not as a
       28%-dark veil over a fresh profile. Caught by the integration veil law
       on the first run: the law earned its keep the day it was written. */
    if (raw == null || raw === "") return 100;
    return clamp(num(raw, 100), 0, 100);
  };
  window.sbSetBrightness = function (v) {
    var val = clamp(num(v, 100), 0, 100);
    applyBrightness(val);
    /* ── ПИШЕТСЯ ТОЛЬКО ИЗМЕНЁННОЕ (D-170, нашла доска) ──────────────────
       Загрузка зовёт sbSetBrightness(sbGetBrightness()) — то есть ставит то
       же значение, что уже стоит. Прежняя редакция писала его в хранилище
       каждый раз, и в свежем профиле заводился ключ, которого человек не
       заводил: закон smoke-shell показал его как ключ без хозяина. Настройка,
       которой никто не касался, не должна появляться в хранилище сама. */
    if (window.sbDB) {
      var was = window.sbDB.get(BRIGHT_KEY);
      if (was !== String(val)) window.sbDB.set(BRIGHT_KEY, String(val));
    }
    announceSetting("brightness", { value: val });
    return val;
  };
  function applyBrightness(val) {
    /* 100 → no filter at all: the default costs nothing. */
    if (val >= 100) { doc.body.style.filter = ""; return; }
    doc.body.style.filter = "brightness(" + (0.72 + (val / 100) * 0.34).toFixed(3) + ")";
  }
  window.sbApplyBrightness = applyBrightness;

  /* ============================================================ app registry */
  var apps = Object.create(null);
  var order = [];
  window.SysBaby.apps = apps;
  window.SysBaby.order = order;

  window.registerApp = function (id, def) {
    if (!id || !def) return;
    def.id = id;
    if (!def.size) def.size = { w: 680, h: 520 };
    apps[id] = def;
    if (order.indexOf(id) === -1) order.push(id);
    if (bootReady) { buildDock(); layoutIcons(); }
  };
  /* An application's name is not a constant. Every app may declare an i18n
     block — { ru: {title, label}, ee: {...} } — and these two functions are
     the only place in the shell that decides which one is showing. Anything
     a language does not carry falls back to the app's own declaration, so a
     missing translation shows the English name rather than an id. */
  function tr(k, v) { return window.sbT ? window.sbT(k, v) : k; }

  /* ── СВОЁ ИМЯ КОМНАТЕ (D-257) ──────────────────────────────────────────
     Имя, которое дал человек, спрашивается у Сундука и стоит выше имени
     комнаты и выше перевода: это его смысл, а не наш. Пусто — своё имя. */
  function ownName(id) {
    try { return window.sbChest && window.sbChest.roomName ? (window.sbChest.roomName(id) || "") : ""; } catch (e) { return ""; }
  }
  function appTitle(id) {
    var def = apps[id];
    if (!def) return id;
    var own = ownName(id);
    if (own) return own;
    var l = (window.sbLang ? window.sbLang() : "en");
    var loc = def.i18n && def.i18n[l];
    return (loc && loc.title) || def.title || id;
  }
  function appLabel(id) {
    var def = apps[id];
    if (!def) return id;
    var mine = iconName(id);   /* своё имя ЗНАЧКА (D-613) — только у значка; окно, поиск, подсказки, «Эхо» — с настоящим */
    if (mine) return mine;
    return baseLabel(id);
  }
  function baseLabel(id) {
    var def = apps[id];
    if (!def) return id;
    var own = ownName(id);
    if (own) return own;
    var l = (window.sbLang ? window.sbLang() : "en");
    var loc = def.i18n && def.i18n[l];
    return (loc && loc.label) || (loc && loc.title) || def.label || def.title || id;
  }
  /* Перерисовать имена везде, где они стоят: док, стол, заголовки окон. */
  window.sbRefreshNames = function () {
    if (!bootReady) return;
    buildDock(); buildIcons(); layoutIcons();
    Object.keys(openWindows).forEach(function (id) {
      var w = openWindows[id], n = w.el.querySelector(".win-name");
      if (n) { n.textContent = appTitle(id); n.toggleAttribute("data-sb-userdata", !!ownName(id)); }
      w.el.setAttribute("aria-label", appTitle(id));
    });
  };
  /* ── ПОДПИСЬ ЗНАЧКА НА СТОЛЕ — СО СТРОЧНОЙ · решение D-621 ──────────────
     Основатель 09.11.2026 (реестр 2.14, «подписи строчными», 30.10; как в
     «Синтезе»: хранилище, записи, разговор…): подписи значков на рабочем
     столе по умолчанию строчные, на всех языках. Своё имя — данное через
     «Переименовать» (D-613) или подаренное Сундуком (D-257) — стоит ровно
     как его написали: регистр не трогается. Поэтому строчная делается
     строкой, а не text-transform стиля. Окно, поиск, «Эхо» — с настоящим
     именем. Охраняется tools/desk-label-case-check.mjs. */
  function deskDefault(id) {
    var l = window.sbLang ? window.sbLang() : "en";
    var loc = l === "ee" ? "et" : l;
    var base = baseLabel(id);
    try { return base.toLocaleLowerCase(loc); } catch (e) { return base.toLowerCase(); }
  }
  function deskLabel(id) {
    if (!apps[id]) return id;
    var mine = iconName(id) || ownName(id);
    if (mine) return mine;
    return deskDefault(id);
  }
  window.sbAppTitle = appTitle;
  /* своё имя комнаты, данное человеком (D-257), — через оболочку: комнаты не ходят к Сундуку сами (hand-check, D-245) */
  window.sbAppOwnName = ownName;
  window.sbAppLabel = appLabel;
  window.sbDeskLabel = deskLabel;

  function launchable() { return order.filter(function (id) { return apps[id] && !apps[id].hidden; }); }
  window.sbLaunchableApps = launchable;
  /* ── КОМНАТА, ОТКРЫТАЯ ПОДАРКОМ (D-257) ─────────────────────────────────
     Скрытая комната становится видимой — встаёт в док и на стол — тем же
     путём, каким строится всё остальное. Зовёт Сундук; больше никто. */
  window.sbRevealApp = function (id) {
    var def = apps[id];
    if (!def || !def.hidden) return false;
    def.hidden = false;
    if (bootReady) { buildDock(); buildIcons(); layoutIcons(); }
    return true;
  };

  var ICONS = {
    window: sbZnak("desktop"),
    mail: sbZnak("send"),
    note: sbZnak("doc"),
    check: sbZnak("check")
  };
  window.sbIcons = ICONS;

  function appIconMarkup(id, small) {
    var def = apps[id];
    if (!def) return "";
    /* Малый размер (шапка окна, свёрнутое в шапке стола; ≤ 22 px) — плоский знак
       малого набора, без свечения: на 16 px свечение делает пятно (Чистота А). */
    if (small) return (window.sbZnak && window.sbZnak(id, "sb-znak-app")) || def.icon || ICONS.window;
    /* Значок «Свет внутри» (D-724): один набор на стол, полку, палитру и окно. */
    var lit = window.sbGlyph ? window.sbGlyph(id) : "";
    /* def.glyph — знак «Свет внутри», который комната издания несёт сама (business home: clients); у комнат personal его нет. */
    return lit || def.glyph || def.icon || ICONS.window;
  }

  /* app-launch shortcuts (§6.1)
     No `title` here on purpose. The Shortcuts panel used to read a copy of
     the app name kept in this table, which meant the panel stayed in English
     for ever and drifted the day an app was renamed. The name has exactly one
     source — appTitle(id) — so this table carries only the key and how to
     write it. */
  window.sbAppShortcuts = {
    files: { key: "e", label: "⌃E" },
    mail: { key: "i", label: "⌃I" },
    messenger: { key: "m", label: "⌃M" },
    notes: { key: "j", label: "⌃J" },
    search: { key: "g", label: "⌃G" },
    settings: { key: ",", label: "⌃," }
  };

  /* ============================================================ window mgr §3 */
  var openWindows = Object.create(null);
  var openOrder = [];              /* ids in open order (topbar app sequence) */
  /* ── ОКНА СЧИТАЮТСЯ ОТ СТУПЕНИ ШКАЛЫ, А НЕ ОТ ЧИСЛА (D-184) ──────────────
     Здесь стояло 40 — число, о котором этот файл договорился сам с собой,
     ровно как когда-то высота полосы (D-170). Теперь оно берётся у той же
     лестницы, что и все прочие слои: подвинется ступень — подвинутся окна, и
     ни одно из них не окажется под полкой или над панелью по недосмотру. */
  function depthOf(name, fallback) {
    try {
      var v = parseFloat(window.getComputedStyle(root).getPropertyValue(name));
      if (isFinite(v)) return v;
    } catch (e) { /* ignore */ }
    return fallback;
  }
  var zCounter = depthOf("--z-window", 42);
  var cascade = 0;
  var focusedId = null;
  var pendingClose = Object.create(null);
  window.openWindows = openWindows;

  function winLayer() { return $("#windowLayer"); }

  /* Whatever query string the OS was entered with, captured before the address
     bar was cleaned (see the head script in index.html). Nothing else reads
     location.search: the URL is not a state store. */
  function entrySearch() { return window.__sbEntry || ""; }

  var WIN_GROW = 1.12, WIN_MAX = 0.85;
  function sizeFor(def) {
    var w = num(def.size && def.size.w, 680), h = num(def.size && def.size.h, 520);
    /* Окно крупнее (D-634, «Синтез»): всякое окно на восьмую больше, чем
       просит комната; потолок — по-прежнему стекло экрана. */
    w = Math.round(w * WIN_GROW); h = Math.round(h * WIN_GROW);
    /* Окно «крупнее», но не «на весь экран» (D-636): не шире и не выше
       85 % стекла — вокруг всегда виден стол, окно можно взять и подвинуть;
       во весь экран — только кнопкой «развернуть». */
    w = Math.min(w, window.innerWidth - 28, Math.round(window.innerWidth * WIN_MAX));
    h = Math.min(h, window.innerHeight - 140, Math.round(window.innerHeight * WIN_MAX));
    return { w: Math.max(340, w), h: Math.max(280, h) };
  }

  function lightsMarkup() {
    return '<div class="lights">' +
      '<button class="light close" type="button" aria-label="' + escapeHtml(tr("win.close")) + '">' + sbZnak("close") + '</button>' +
      '<button class="light min" type="button" aria-label="' + escapeHtml(tr("win.minimize")) + '">' + sbZnak("min") + '</button>' +
      '<button class="light max" type="button" aria-label="' + escapeHtml(tr("win.maximize")) + '">' + sbZnak("max") + '</button>' +
      "</div>";
  }

  function createWindow(id) {
    var def = apps[id];
    if (!def) return null;
    var host = winLayer();
    if (!host) return null;

    /* A window opens as a window, on every screen. On a phone the margin is
       smaller and the cascade is gone — there is no room to stagger — but the
       wallpaper still shows around all four edges and the state is genuinely
       "normal", not a maximised sheet wearing a smaller size. Full screen is
       something the visitor asks for. */
    var size = sizeFor(def);
    var w = size.w, h = size.h, x, y, born = { maximized: false };

    if (compact()) {
      var cr = compactRect();
      w = cr.w; h = cr.h; x = cr.x; y = cr.y;
    } else {
      /* ОКНО НЕ ЗАКРЫВАЕТ ЗНАЧКИ (Чистота, D-845): верх окна — ниже ряда
         значков на 16 px; место одно и то же — по центру под рядом; каскад
         только у второго и следующих окон; высота — сколько осталось до
         низа (−108 на полку). Высоту по содержимому подгоняет fitWindow. */
      if (!Object.keys(openWindows).length) cascade = 0;
      var off = (cascade % 5);
      cascade++;
      /* Каскад, которого не видно, — не каскад (D-863-CASCADE-SEEN, глубокий аудит Б-7): «−108 на полку»
         только там, где полка есть (телефон); если вниз сдвигать некуда, второе окно уходит вправо
         на ≥ 48 px и становится ниже на 36 px — видно, что окон два. */
      var shelf = compact() ? 108 : 16;
      var floor = Math.max(48, iconZoneBottom() + 16);
      var room = Math.max(280, window.innerHeight - floor - shelf);
      if (h > room) h = room;
      var yFree = window.innerHeight - shelf - floor - h;
      if (off && yFree < off * 18) { h = Math.max(240, h - off * 36); yFree = window.innerHeight - shelf - floor - h; }
      var dx = off ? (yFree >= off * 18 ? 24 : 56) : 0;
      x = Math.round((window.innerWidth - w) / 2) + off * dx;
      y = floor + Math.max(0, Math.round((window.innerHeight - shelf - floor - h) / 2)) + off * 18;
      x = Math.max(14, Math.min(x, window.innerWidth - w - 14));
      y = clamp(y, floor, Math.max(floor, window.innerHeight - h - shelf));
      /* Сдвиг от середины ещё не каскад (POLISH-C, D-1021-CASCADE-APART): окна разной ширины, каждое по
         центру и +24, вставали почти точно одно на другом (1440: левые края 304 и 328, верх 237 и 243).
         Новое окно сверяется с уже открытыми: если левый и верхний край ближе 40 px к какому-то из
         них — уходит вправо на 48 (некуда — влево), а если и так тесно — ниже на 40. */
      var ow = Object.keys(openWindows).map(function (k) { return openWindows[k]; }).filter(function (o) { return o && !o.minimized && o.el; });
      for (var tries = 0; tries < 8; tries++) {
        var near = ow.filter(function (o) { var r = o.el.getBoundingClientRect(); return Math.abs(r.left - x) < 40 && Math.abs(r.top - y) < 40; })[0];
        if (!near) break;
        var nr = near.el.getBoundingClientRect();
        var right = Math.round(nr.left + 48), left = Math.round(nr.left - 48);
        if (right <= window.innerWidth - w - 14) x = right;
        else if (left >= 14) x = left;
        else y = Math.min(Math.round(nr.top + 40), Math.max(floor, window.innerHeight - h - shelf));
      }
    }

    var el = doc.createElement("section");
    el.className = "window";
    el.setAttribute("data-app", id);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", appTitle(id));
    /* ОКНО САМО МОЖЕТ ПРИНЯТЬ КЛАВИАТУРУ, НО НЕ СТОИТ В ОБХОДЕ (D-232).
       tabindex="-1" — это «навестись на меня можно, но Tab меня не считает
       остановкой». Нужен затем, чтобы точка отсчёта обхода переезжала В
       ОКНО, которое человек открыл: без этого Tab начинал от начала стола и
       доходил до окна с двадцать первого нажатия.
       Охраняется tools/keyboard-reach-check.mjs. */
    el.setAttribute("tabindex", "-1");
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.width = w + "px"; el.style.height = h + "px";
    var sc = window.sbAppShortcuts[id];
    el.innerHTML =
      '<header class="titlebar">' + lightsMarkup() +
      '<div class="win-title"><span class="win-chip" aria-hidden="true">' + appIconMarkup(id, true) + '</span>' +
      '<span class="win-name">' + escapeHtml(appTitle(id)) + "</span>" +
      (def.brand ? '<span class="win-brand">' + escapeHtml(def.brand) + "</span>" : "") + "</div>" +
      '<div class="tb-right">' + (sc ? '<kbd class="win-kbd">' + escapeHtml(sc.label) + "</kbd>" : "") + "</div>" +
      "</header>" +
      '<div class="window-body"></div>' +
      '<div class="resize-edge resize-edge-r" data-axis="x" aria-hidden="true"></div>' +
      '<div class="resize-edge resize-edge-b" data-axis="y" aria-hidden="true"></div>' +
      '<div class="resize-handle rh-br" data-corner="br" aria-hidden="true"></div>' +
      '<div class="resize-handle rh-bl" data-corner="bl" aria-hidden="true"></div>' +
      '<div class="resize-handle rh-tr" data-corner="tr" aria-hidden="true"></div>' +
      '<div class="resize-handle rh-tl" data-corner="tl" aria-hidden="true"></div>' +
      '<div class="win-grip" aria-hidden="true"></div>';

    var body = el.querySelector(".window-body");
    body.style.padding = "0";
    body.style.display = "flex";

    var win = {
      id: id, el: el, x: x, y: y, w: w, h: h,
      minimized: false, maximized: born.maximized, snapped: null, prevRect: null, z: ++zCounter, bornAt: now()
    };
    el.style.zIndex = String(win.z);
    if (born.maximized) el.classList.add("maximized");

    host.appendChild(el);
    openWindows[id] = win;
    if (openOrder.indexOf(id) === -1) openOrder.push(id);

    /* travel from the dock tile (fallback desktop icon, fallback bottom-center) */
    animateOpenFrom(el, id, win);

    wireWindow(win);
    renderApp(id);
    if (!compact() && FIT_ROOMS[id]) fitWindow(win);
    focusWindow(id);
    updateAppSequence();
    buildDock();
    sbBus.emit("window:opened", {
      id: id,
      cx: (win.x + win.w / 2) / Math.max(1, window.innerWidth),
      cy: (win.y + win.h / 2) / Math.max(1, window.innerHeight)
    });
    sbBus.emit("app:open", { app: id });
    return win;
  }

  /* Нижний край зоны значков (layoutIcons): ниже него встают окна и панели. */
  function iconZoneBottom() {
    var z = Number(window.sbIconZoneBottom);
    return isFinite(z) && z > 0 ? z : 0;
  }
  /* ВЫСОТА ПО СОДЕРЖИМОМУ (обход п.43): у комнат-колонок окно не выше того,
     что в нём лежит (не ниже 280), и растёт, когда содержимое прибавилось, —
     пока человек сам не тянул окно и не разворачивал его. Комнаты со своей
     раскладкой во всю высоту (Записи, Разговор) не подгоняются. */
  /* law_translated (POLISH-C, D-1022-ROOMS-FIT, глубокий аудит Б-8): Хранилище (files) и Настройки
     тоже по содержимому — пустое Хранилище было пустым стеклом на 62 % окна, Общее — на 43 %. Хранилище
     растёт с вещами (MutationObserver), Настройки (2) — растут под длинный раздел, но не сжимаются при
     переходе между разделами. Записи и Разговор — по-прежнему во всю высоту. */
  var FIT_ROOMS = { keys: 1, handoff: 1, echoes: 1, search: 1, outward: 1, files: 1, settings: 2 };
  /* ── ТЕНЬ ОКНА НЕ ЛОЖИТСЯ ПОЛОСОЙ У НИЗА ЭКРАНА (H4e3, D-1332) ─────────────────────────────────────────────
     Правило основателя: полосы внизу не бывает никогда (D-1314). Окно на столе встаёт до «полки» 16 px над низом
     экрана, а его тень (--win-shadow: 0 24px 64px −16px) уходит вниз на ~40 px — зазор под окном темнел до самого
     края (замер с открытым Шёпотом на 1000×625: низ темнее пола на 9–18 уровней). Окну, чей низ ближе 48 px к низу
     экрана, тень — без сдвига вниз (core.css .window.near-floor): под ним остаётся пол. Класс ставит один наблюдатель
     слоя окон — по настоящему низу окна, при любом его движении. Охраняется tools/shepot-floor-check.mjs. */
  var NEAR_FLOOR = 48;
  function nearFloorSync() {
    var layer = winLayer(); if (!layer) return;
    Array.prototype.forEach.call(layer.querySelectorAll(".window"), function (el) {
      var r = el.getBoundingClientRect(), near = r.height > 0 && window.innerHeight - r.bottom < NEAR_FLOOR && window.innerHeight - r.bottom > -1;
      if (el.classList.contains("near-floor") !== near) el.classList.toggle("near-floor", near);
    });
  }
  (function nearFloorWatch() {
    var layer = winLayer(); if (!layer || !window.MutationObserver) { setTimeout(nearFloorWatch, 300); return; }
    var queued = false, kick = function () { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; nearFloorSync(); }); };
    new MutationObserver(kick).observe(layer, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "class"] });
    window.addEventListener("resize", kick);
    kick();
  })();

  function fitWindow(win) {
    var el = win.el, body = el.querySelector(".window-body");
    if (!body) return;
    var bar = el.querySelector(".titlebar");
    var fit = function () {
      if (!openWindows[win.id] || win.maximized || win.snapped || win.userSized || el.classList.contains("minimized")) return;
      var inner = body.firstElementChild;
      if (!inner) return;
      /* Мерка — низ последнего видимого предмета колонки, а не высота самой
         колонки: она растянута на всё окно и мерила бы окно, а не содержимое. */
      var top = inner.getBoundingClientRect().top - inner.scrollTop, low = 0;
      Array.prototype.forEach.call(inner.children, function (c) {
        var r = c.getBoundingClientRect();
        if (r.height && r.bottom - top > low) low = r.bottom - top;
      });
      var pb = parseFloat(getComputedStyle(inner).paddingBottom) || 0;
      /* Растянутый пустой экран мерил окно, а не содержимое (обход п.43, глубокий аудит Б-8): Поиск пуст
         на 313 px из 552. Мерка берётся при наименьшей высоте окна — растянутое сжимается до своего,
         и окно встаёт по содержимому + 24 (D-864-WINDOW-FITS). */
      var h0 = el.style.height; el.style.height = "280px";
      /* колонка со своей прокруткой внутри (меню Настроек, сетка Хранилища) при сжатии не
         переполняет внешнюю — её содержимое меряется её же scrollHeight (POLISH-C, D-1022) */
      var natural = inner.scrollHeight, it = inner.getBoundingClientRect().top;
      Array.prototype.forEach.call(inner.children, function (c) {
        var r = c.getBoundingClientRect(); if (!r.height) return;
        natural = Math.max(natural, Math.ceil(r.top - it + c.scrollHeight));
      });
      el.style.height = h0;
      var low2 = Math.min(low, natural);
      var need = Math.ceil((bar ? bar.offsetHeight : 44) + low2 + pb + 24);
      var max = Math.max(280, window.innerHeight - win.y - (compact() ? 108 : 16));
      var h = clamp(need, 280, max);
      /* комната с разделами (Настройки) не прыгает при каждом разделе: после первой мерки — только растёт */
      if (FIT_ROOMS[win.id] === 2 && win.fitted && h < win.h) return;
      win.fitted = true;
      if (Math.abs(h - win.h) < 4) return;
      win.h = h; el.style.height = h + "px";
    };
    requestAnimationFrame(fit);
    setTimeout(fit, 120);
    if (window.MutationObserver) {
      var t = null;
      new MutationObserver(function () { if (t) return; t = setTimeout(function () { t = null; fit(); }, 60); })
        .observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "open"] });
    }
  }

  function tileRectFor(id) {
    var t = $('.dock-item[data-app="' + id + '"]') || $('.desk-icon[data-app="' + id + '"]');
    if (t && t.getBoundingClientRect) {
      var r = t.getBoundingClientRect();
      if (r.width) return r;
    }
    return null;
  }

  function animateOpenFrom(el, id, win) {
    if (reduced() || systemReduced()) { el.style.opacity = "1"; return; }
    var r = tileRectFor(id);
    var fromX, fromY;
    if (r) { fromX = r.left + r.width / 2; fromY = r.top + r.height / 2; }
    else { fromX = window.innerWidth / 2; fromY = window.innerHeight - 40; }
    var cx = win.x + win.w / 2, cy = win.y + win.h / 2;
    el.style.transformOrigin = "center center";
    /* На время полёта окно снимает размытие подложки и объявляет композитору,
       ЧТО ИМЕННО будет меняться. Причина написана в core.css у .window.opening:
       размытие превращает дешёвую анимацию переноса в дорогую, потому что
       подложка под движущимся окном каждый кадр другая. */
    /* ── ОДНА СКОРОСТЬ НА ВСЮ СИСТЕМУ (v52) ───────────────────────────────
     * Повод, дословно от основателя 21.08.2026: «окна приложений медленно
     * открываются и закрываются — так всегда и было, но сейчас всё работает
     * достаточно быстро, и то, что окна медленно закрываются и открываются,
     * очень сильно бросается в глаза».
     *
     * ИЗМЕРЕНО ДО ПРАВКИ, телефон с замедлением вчетверо, от вызова до «окно
     * стоит на месте»: открытие 341 мс (медиана из четырёх), закрытие 227 мс.
     * При этом окно появляется в DOM за 20–60 мс — содержимое готово почти
     * сразу, и все оставшиеся три сотни миллисекунд человек ждёт НЕ систему,
     * а анимацию. Ускорять здесь можно ничего не ломая: ждать нечего.
     *
     * ПОЧЕМУ ИМЕННО ЭТИ ЧИСЛА, а не «покороче». В системе уже есть самое
     * быстрое осознанное движение — морф разворота на весь экран, 130 мс, и
     * на него основатель не жаловался ни разу. Значит мерка своя, а не взятая
     * из чужих рекомендаций. Остальные движения приведены в ту же семью:
     *     открыть   260 → 180 → 120 мс
     *     закрыть   200 → 140 → 100 мс
     *     свернуть  200 → 150 → 110 мс
     *     вернуть   200 → 150 → 110 мс
     *
     * ВТОРОЙ ШАГ (v53), по просьбе основателя «ускорить ещё сильнее». Первый
     * шаг привёл окна в семью морфа (130 мс); второй ставит открытие ВРОВЕНЬ
     * с самым быстрым движением системы и уводит остальные ниже него. Ниже
     * сотни уходить не стали намеренно: движение короче ~100 мс перестаёт
     * читаться как движение и превращается в подмену кадра — окно не
     * прилетает, а возникает, и связь между нажатием и результатом теряется.
     * Это не осторожность, а граница: дальше ускорять уже нечего, дальше
     * можно только убрать анимацию совсем — что и делает reduced motion.
     * Закрытие короче открытия НАМЕРЕННО: вещь, которая уходит, не должна
     * держать внимание дольше, чем вещь, которую позвали.
     *
     * Потолки стережёт tools/window-motion-check.mjs. До сегодня он проверял
     * УСТРОЙСТВО движения — правда состояния мгновенна, в полёте не
     * размывает, после полёта чисто — и ни слова не говорил о длительности:
     * окно могло ехать две секунды, и доска была зелена. */
    lampFrom(el, win, fromX, fromY, id);
    el.classList.add("opening");
    el.style.transform = "translate3d(" + Math.round(fromX - cx) + "px," + Math.round(fromY - cy) + "px,0) scale(.94)";
    el.style.opacity = "0";
    requestAnimationFrame(function () {
      el.style.transition = "transform 120ms var(--ease-enter), opacity 100ms var(--ease-move)";
      el.style.transform = "translate3d(0,0,0) scale(1)";
      el.style.opacity = "1";
      setTimeout(function () {
        el.style.transition = "";
        el.style.transform = "";
        el.classList.remove("opening");
      }, 140);
    });
  }

  /* ── ЛАМПА В ОКНЕ · D-727 (основатель 10.11.2026, dizain5/okno-lampa) ──
     Свет загорается в окне из той точки, где стоял значок, и гаснет за
     320 мс; плитка значка вспыхивает угольком. Только прозрачность. */
  function lampFrom(el, win, fx, fy, id) {
    var lamp = doc.createElement("span");
    lamp.className = "win-lamp";
    lamp.setAttribute("aria-hidden", "true");
    var ox = clamp(Math.round(fx - win.x), 0, win.w), oy = clamp(Math.round(fy - win.y), 0, win.h);
    lamp.style.setProperty("--ox", ox + "px");
    lamp.style.setProperty("--oy", oy + "px");
    el.appendChild(lamp);
    var icon = $('.desk-icon[data-app="' + id + '"]');
    requestAnimationFrame(function () {
      lamp.classList.add("on");
      if (icon) icon.classList.add("ember");
    });
    setTimeout(function () {
      if (lamp.parentNode) lamp.parentNode.removeChild(lamp);
      if (icon) icon.classList.remove("ember");
    }, 380);
  }

  function renderApp(id) {
    var win = openWindows[id], def = apps[id];
    if (!win || !def) return;
    var name = win.el.querySelector(".win-name");
    if (name) name.textContent = appTitle(id);
    var chip = win.el.querySelector(".win-chip");
    if (chip) chip.innerHTML = appIconMarkup(id, true);
    if (typeof def.render === "function") {
      try { def.render(win); } catch (e) {
        if (window.console) console.error("[shell] render " + id, e);
        var b = win.el.querySelector(".window-body");
        /* 28c (раунд 16/17): знак — трещина в рамке и упавший осколок, заголовок 400, подсказка тише, тихая кнопка «попробовать снова». */
        var said = String(tr("win.failed", { app: appTitle(id) })), cut = said.indexOf(". ");
        var head = (cut > 0 ? said.slice(0, cut) : said).replace(/[.]$/, "").toLowerCase(), hint = cut > 0 ? said.slice(cut + 2) : "";
        if (b) {
          b.innerHTML = '<div class="app-fail"><svg class="app-fail-sign" viewBox="0 0 64 56" aria-hidden="true"><path class="af-frame" d="M10 8h26l-4 9 6 6-5 9 3 6H10a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4zM42 8h12a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H44l3-7-6-6 5-8z"/><path class="af-shard" d="M30 46l7-3 3 6-8 2z"/></svg>' +
            '<p class="app-fail-h">' + escapeHtml(head) + "</p>" + (hint ? '<p class="app-fail-p">' + escapeHtml(hint) + "</p>" : "") +
            '<button type="button" class="btn app-fail-retry">' + escapeHtml(tr("win.retry")) + "</button></div>";
          var again = b.querySelector(".app-fail-retry");
          if (again) again.addEventListener("click", function () { renderApp(id); });
        }
      }
    }
  }
  window.renderApp = renderApp;
  window.getOpenWindow = function (id) { return openWindows[id]; };

  function focusWindow(id) {
    var win = openWindows[id];
    if (!win) return;
    win.z = ++zCounter;
    win.el.style.zIndex = String(win.z);
    focusedId = id;
    $$(".window").forEach(function (w) { w.classList.toggle("focused", w === win.el); });
    /* Есть фокусное окно — значит есть «позади» (D-259). Класс стоит на слое
       окон, а не на корне: запись в корень пересчитывает стиль всего
       документа (window-blast-check, D-143), слой — только окна. */
    var wl = winLayer();
    if (wl && !wl.classList.contains("sb-window-focused")) wl.classList.add("sb-window-focused");
    /* И КЛАВИАТУРА ТОЖЕ ПРИХОДИТ СЮДА (D-232). Замер до починки: человек
       открыл «Записи», мыши не касался, нажал Tab — и попал в своё окно с
       ДВАДЦАТЬ ПЕРВОГО раза, пройдя двенадцать плиток дока, полосу сверху и
       значки стола. Мышью этого не видно никогда, клавиатурой — всякий раз.
       Окно, которое человек открыл, и есть место, где он находится.

       ТОЛЬКО ЕСЛИ ФОКУС НЕ ЗДЕСЬ. Иначе это отняло бы наведение у поля, на
       которое приложение навелось само (Терминал, Поиск), и у кнопки,
       которую только что нажали внутри окна. */
    try {
      var live = doc.activeElement;
      if (!live || live === doc.body || !win.el.contains(live)) {
        win.el.focus({ preventScroll: true });
      }
    } catch (e) { /* фокус — удобство, а не условие работы окна */ }
    updateAppSequence();
    buildDock();
    updateTopbarAutoHide();
  }
  window.focusWindow = focusWindow;

  function unfocusAll() {
    focusedId = null;
    $$(".window").forEach(function (w) { w.classList.remove("focused"); });
    /* Фокусного нет — позади никого, и гаснуть некому (D-259). */
    var wl0 = winLayer();
    if (wl0) wl0.classList.remove("sb-window-focused");
    updateAppSequence();
    buildDock();
  }

  function highestRemaining() {
    var best = null, bz = -1;
    Object.keys(openWindows).forEach(function (k) {
      var w = openWindows[k];
      if (w.minimized) return;
      if (w.z > bz) { bz = w.z; best = k; }
    });
    return best;
  }

  function rememberClosed(id) {
    var list = readJSON("sysbaby.windows.recent", []);
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (r) { return r && r.id !== id; });
    list.unshift({ id: id, ts: now() });
    writeJSON("sysbaby.windows.recent", list.slice(0, 8));
  }

  function closeWindow(id) {
    var win = openWindows[id];
    if (!win) return;
    sbBus.emit("window:closed", { id: id });
    var def = apps[id] || {};
    delete openWindows[id];
    openOrder = openOrder.filter(function (o) { return o !== id; });
    rememberClosed(id);

    var el = win.el;
    el.classList.add("closing", "traveling");
    if (!reduced() && !systemReduced()) {
      el.style.transition = "transform 100ms var(--ease-enter), opacity 80ms var(--ease-move)";
      el.style.transform = "scale(.96)";
      el.style.opacity = "0";
    }
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 110);

    if (focusedId === id) {
      var next = highestRemaining();
      focusedId = null;
      if (winLayer()) winLayer().classList.remove("sb-window-focused");
      if (next) focusWindow(next); else { updateAppSequence(); buildDock(); }
    } else { updateAppSequence(); buildDock(); }
    updateTopbarAutoHide();

    /* 6 s undo window — the element stays alive, detached */
    pendingClose[id] = { win: win, at: now() };
    var timer = setTimeout(function () {
      if (pendingClose[id] && pendingClose[id].win === win) delete pendingClose[id];
    }, 6000);

    /* ГОЛОС ПОСЛЕ ЗАКРЫТИЯ — ТОЛЬКО КОГДА ЗАКРЫТИЕ МОГЛО БЫТЬ СЛУЧАЙНЫМ (D-861-CLOSE-QUIET, обход п.39,
       глубокий аудит Б-5): окно прожило меньше 1,5 с или в нём есть несохранённое (data-unsaved у окна).
       Иначе — молча: закрытие — ответ на собственное нажатие, а вернуть окно можно клавишей W и списком
       недавно закрытых. Отмена 6 с живёт и без голоса (pendingClose выше). */
    var mayBeSlip = (now() - (win.bornAt || 0) < 1500) || !!(el.querySelector && el.querySelector("[data-unsaved]")) || el.hasAttribute("data-unsaved");
    if (mayBeSlip) showUndoToast(tr("toast.closed", { app: appTitle(id) }), tr("toast.closedBody"), function () {
      clearTimeout(timer);
      var pend = pendingClose[id];
      if (!pend || pend.win !== win) return;
      delete pendingClose[id];
      var host = winLayer();
      if (!host) return;
      el.classList.remove("closing");
      el.style.transition = "";
      el.style.transform = "";
      el.style.opacity = "1";
      host.appendChild(el);
      openWindows[id] = win;
      if (openOrder.indexOf(id) === -1) openOrder.push(id);
      focusWindow(id);
      buildDock();
      updateAppSequence();
      sbBus.emit("window:returned", { id: id });              /* «вернуть» после закрытия — тоже шаг линии откатов */
    });
  }
  window.closeWindow = closeWindow;
  window.sbCloseWindow = closeWindow;

  function minimizeWindow(id) {
    var win = openWindows[id];
    if (!win || win.minimized) return;
    win.minimized = true;
    var el = win.el, r = tileRectFor(id);
    if (!reduced() && !systemReduced() && r) {
      var cx = win.x + win.w / 2, cy = win.y + win.h / 2;
      /* traveling: на время полёта окно не размывает (см. core.css). Правило
         родилось у открытия и законом window-motion-check распространено на
         все пути: счёт композитору один и тот же, где бы окно ни летело. */
      el.classList.add("traveling");
      el.style.transition = "transform 110ms var(--ease-enter), opacity 90ms var(--ease-move)";
      el.style.transformOrigin = "center center";
      el.style.transform = "translate3d(" + Math.round(r.left + r.width / 2 - cx) + "px," + Math.round(r.top + r.height / 2 - cy) + "px,0) scale(.12)";
      el.style.opacity = "0";
      setTimeout(function () { dockCatch(id); }, 80);
    }
    setTimeout(function () { el.classList.add("minimized"); el.style.transition = ""; el.classList.remove("traveling"); }, 120);
    if (focusedId === id) {
      var next = highestRemaining();
      focusedId = null;
      if (winLayer()) winLayer().classList.remove("sb-window-focused");
      if (next) focusWindow(next); else { updateAppSequence(); buildDock(); }
    } else { updateAppSequence(); buildDock(); }
    updateTopbarAutoHide();
  }

  function restoreWindow(id) {
    var win = openWindows[id];
    if (!win || !win.minimized) return;
    win.minimized = false;
    var el = win.el;
    el.classList.remove("minimized");
    if (!reduced() && !systemReduced()) {
      el.classList.add("traveling");
      requestAnimationFrame(function () {
        el.style.transition = "transform 110ms var(--ease-enter), opacity 90ms var(--ease-move)";
        el.style.transform = "translate3d(0,0,0) scale(1)";
        el.style.opacity = "1";
        /* После полёта — ни следа: transition, transform и traveling
           снимаются все разом. Оставленный identity-transform выглядит
           безобидно, но создаёт содержащий блок для fixed-потомков и
           лишний слой композитора — закон ловит это как «не чисто». */
        setTimeout(function () {
          el.style.transition = "";
          el.style.transform = "";
          el.classList.remove("traveling");
        }, 130);
      });
    } else { el.style.transform = ""; el.style.opacity = "1"; }
    dockRelease(id);
    focusWindow(id);
    updateTopbarAutoHide();
  }
  window.sbMinimizeWindow = minimizeWindow;
  /* Публичная дверь назначается НИЖЕ, одна на оба смысла «вернуть» — см.
     комментарий у второго restoreWindow2: здесь была коллизия имён. */

  /* ── ОДИН ЗАСЛОН НА ВСЕ ПУТИ (v47) ─────────────────────────────────────
   *
   * Один и тот же дефект основатель нашёл ТРИЖДЫ: окно оказывалось верхним
   * краем под системной полосой, и его собственные клавиши — закрыть,
   * свернуть, развернуть — прятались за ней. Каждый раз Совет чинил тот путь,
   * которым дефект пришёл: сначала кнопку максимизации, потом перетаскивание
   * к кромке. На третий раз он пришёл через восстановление окна после
   * перезапуска браузера.
   *
   * Значит чинить надо не путь, а МЕСТО, ЧЕРЕЗ КОТОРОЕ ПРОХОДЯТ ВСЕ ПУТИ.
   * Оно здесь: любое перемещение и любой размер окна проходят через applyRect.
   * Правило одно и без исключений: верх окна не бывает выше системной полосы —
   * кроме полного экрана, где полоса убирается сама и уступает место.
   *
   * Это дороже трёх точечных правок ровно ничем, а закрывает и четвёртый путь,
   * которого мы ещё не встретили.
   */
  /* ── МОРФ ПРЯМОУГОЛЬНИКА ЖИВЁТ В ЕДИНСТВЕННОЙ ДВЕРИ (v47.2) ────────────
   *
   * applyRect и раньше умел анимировать — переходом left/top/width/height за
   * 130 мс. Движение было, но оплачивалось ПЕРЕСЧЁТОМ РАСКЛАДКИ на каждом
   * кадре: четыре самых дорогих свойства из существующих, и на каждом кадре
   * содержимое окна перекладывалось заново. Директива основателя требует
   * одновременно характера движения и «performance first» — здесь это одно
   * и то же исправление.
   *
   * Приём FLIP: конечный прямоугольник ставится СРАЗУ (правда состояния
   * мгновенна — законы геометрии видят готовое окно, не полёт), содержимое
   * перекладывается один раз, а видимый путь рисует transform от старого
   * прямоугольника к новому — чистый композитор. Класс traveling на время
   * полёта снимает размытие подложки (core.css, то же правило, что у
   * открытия и сворачивания).
   *
   * Команда посреди прошлого полёта стартует с ТЕКУЩЕГО видимого положения:
   * getBoundingClientRect учитывает transform, морф продолжается оттуда,
   * где его видит человек, без рывка. Длительность оставлена прежней —
   * 130 мс тем же ходом (.16,1,.3,1): тайминг был выбран верно, менялась
   * только цена. */
  function applyRect(win, rect, animate) {
    var el = win.el;
    var fly = animate && !reduced() && !systemReduced();
    var r0 = fly ? el.getBoundingClientRect() : null;
    var y = Math.round(rect.y);
    var h = Math.round(rect.h);
    var bar = topbarBox();
    if (!el.classList.contains("fullscreen") && y < bar) {
      /* Высоту укорачиваем на то же, на что опустили верх: иначе окно, сдвинутое
         вниз, вылезет нижним краем за экран — починили бы одно, сломали другое. */
      h = Math.max(160, h - (bar - y));
      y = bar;
    }
    win.x = Math.round(rect.x); win.y = y;
    win.w = Math.round(rect.w); win.h = h;
    el.style.transition = "";
    el.style.transform = "";
    el.style.left = win.x + "px"; el.style.top = win.y + "px";
    el.style.width = win.w + "px"; el.style.height = win.h + "px";
    if (!fly || !r0 || !r0.width) return;
    var r1 = el.getBoundingClientRect();
    if (!r1.width || !r1.height) return;
    var dx = r0.left - r1.left, dy = r0.top - r1.top;
    var sx = r0.width / r1.width, sy = r0.height / r1.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
    el.classList.add("traveling");
    el.style.transformOrigin = "0 0";
    el.style.transform = "translate3d(" + dx + "px," + dy + "px,0) scale(" + sx + "," + sy + ")";
    void el.offsetWidth;                       /* стартовый кадр зафиксирован */
    el.style.transition = "transform 130ms var(--ease-enter)";
    el.style.transform = "translate3d(0,0,0) scale(1)";
    clearTimeout(win.__flyTimer);
    win.__flyTimer = setTimeout(function () {
      el.style.transition = "";
      el.style.transform = "";
      el.style.transformOrigin = "";
      el.classList.remove("traveling");
    }, 170);
  }
  window.sbPlaceWindow = function (id, rect) {
    var win = openWindows[id];
    if (!win || !rect) return false;
    if (compact()) return false;
    win.maximized = false; win.snapped = null;
    win.el.classList.remove("maximized", "snapped", "fullscreen");
    root.classList.remove("sb-fullscreen-window");
    applyRect(win, { x: num(rect.left, win.x), y: num(rect.top, win.y), w: num(rect.w, win.w), h: num(rect.h, win.h) }, true);
    return true;
  };
  window.sbGetWindowRects = function () {
    return openOrder.filter(function (id) { return openWindows[id]; }).map(function (id) {
      var w = openWindows[id];
      return { id: id, left: w.x, top: w.y, w: w.w, h: w.h };
    });
  };

  /* ── ВЫСОТА ПОЛОСЫ СПРАШИВАЕТСЯ У ПОЛОСЫ · решение D-170 ──────────────────
   *
   * ПОВОД, дословно от основателя 27.08.2026, со снимками Музыки и Настроек:
   * «в режиме full screen не видно верхню чась окна. не возможно передвинуть
   * и так далее».
   *
   * ЗДЕСЬ СТОЯЛО `var TOPBAR_H = 44`, и рядом честная подпись: «это должно
   * быть число, о котором этот файл договорился сам с собой». Ровно в ней и
   * была ошибка. Полоса в core.css высотой НЕ 44:
   *     --topbar-box: calc(var(--topbar-h) + var(--safe-top));
   *     --safe-top:   env(safe-area-inset-top, 0px);
   * На обычной вкладке вырез экрана не отдаёт ничего, safe-top = 0, и оба
   * числа совпадают — потому дефект и не показывался ни на одном стенде и ни
   * на одном телефоне в обычном режиме. Но В ПОЛНОМ ЭКРАНЕ Android отдаёт
   * странице вырез: safe-top становится 24–48 px, полоса вырастает — а окна
   * этот файл по-прежнему ставит на 44. Шапка окна высотой 42 px целиком
   * уходит ПОД полосу (у окна z-index 42, у полосы 60), и человек остаётся
   * без единственной ручки: ни передвинуть, ни свернуть, ни закрыть.
   *
   * ДВОЙНОЕ ЗНАНИЕ, ДЕВЯТЫЙ СЛУЧАЙ — и второй раз подряд именно про высоту
   * верхней полосы. Лечение всегда одно: не помнить чужое число, а спросить
   * у того, кто им владеет. Спрашиваем сперва саму полосу (её измеренная
   * высота — последняя правда), и лишь если её ещё нет в разметке — счётные
   * свойства комнаты. Числа 44 в этом файле больше нет. */
  function topbarBox() {
    var el = doc.getElementById("topbar");
    if (el) {
      /* Именно height, а не bottom: убранная полоса (translateY) сохраняет
         высоту, и место под неё резервируется всё равно — она вернётся. */
      var r = el.getBoundingClientRect();
      if (r && r.height > 0) return Math.round(r.height);
    }
    var cs = window.getComputedStyle(root);
    var h = parseFloat(cs.getPropertyValue("--topbar-h"));
    var s = parseFloat(cs.getPropertyValue("--safe-top"));
    if (!isFinite(h)) h = 44;
    if (!isFinite(s)) s = 0;
    return Math.round(h + s);
  }
  window.sbTopbarBox = topbarBox;

  /* ── ПРЯМОУГОЛЬНИК КОМПАКТНОГО ОКНА: МЕЖДУ ПАНЕЛЬЮ И ПОЛКОЙ (v48) ───────
   *
   * Две правды основателя, снятые с одного экрана:
   *   · «Должно быть место под док ОС» — окно на телефоне заканчивается НАД
   *     полкой, а не под ней: полка отвечает «что открыто» и не смеет ни
   *     исчезать (D-069), ни лежать поверх содержимого. Высота полки — не
   *     константа: shell публикует её в --dock-h, отсюда и читаем.
   *   · «все окна открываются полноценно, но почему-то otsing вот так» —
   *     окно Seek рождалось при ВЫЕХАВШЕЙ КЛАВИАТУРЕ: поле ввода в фокусе,
   *     innerHeight на телефоне в этот момент вдвое меньше, и высота
   *     запекалась навсегда. Клавиатура уезжала — окно оставалось огрызком.
   *     Лечение не «не открывать при клавиатуре», а честнее: компактные
   *     окна СЛЕДЯТ за прямоугольником (onCompactResize) и подгоняются под
   *     каждый его настоящий размер — клавиатура, поворот, адресная строка.
   */
  function dockAllowance() {
    /* ДВА урока в одной константе (v48):
       · без оглядки на dock-empty — окно, которое сейчас рождается, само и
         выведет полку; первая редакция смотрела на класс, и первое окно
         занимало весь низ, а полка выезжала поверх (поймал smoke-shell);
       · без живого чтения --dock-h — измеренная высота полки дышала на
         ±12px (значок пришёл, подпись мигнула), и окна ездили за этим
         дребезгом. На узком экране полка фиксирована правилами §14
         core.css (плитка 38 + поля 6), итого 62 — берём её как константу
         той же природы, что высота полосы, плюс 22 воздуха.
       ── ТРЕТИЙ УРОК (D-273): ПОЛКА ОДНОЙ ВЫСОТЫ, И ЕЁ МОЖНО СПРОСИТЬ ────────
       Окно у края экрана (половины и четверти) на широком экране шло ПОД
       полку, и низ комнаты прятался за ней. Теперь место под полку
       оставляется и там. Дребезга, от которого берегла константа, больше
       нет: подпись «⌘K» снята с полки (D-272), а закрытая плитка высоты не
       теряет — полка одной высоты при любом составе. Поэтому высота
       читается у самой полки (offsetHeight — не прямоугольник: затихшая
       полка сдвинута переносом, но место занимает то же), а не угадывается
       вторым числом рядом с правилами §4.1 и §14. Развёрнутое окно место
       под полку оставляет не рамкой, а телом — см. maximizedRect. */
    /* Полки нет на планшете и столе (D-636): место под неё не держится. */
    if (!compact()) return 14;
    var d = $("#dock");
    var h = d ? d.offsetHeight : 0;
    /* ОТКАТ: полки нет в разметке или она ещё не разложена — берём высоту
       узкой полки из §14 (62), по которой константа и считалась. */
    if (!(h > 0)) h = 62;
    var bottom = 14;
    try { bottom = parseFloat(getComputedStyle(d).bottom) || 14; } catch (e) { /* ОТКАТ: поле §4.1 — 14 px */ }
    /* ПОСТОЯННАЯ: 12 px воздуха над полкой и не меньше 84 всего — прежняя
       мерка телефона (62 + 22), которую держат smoke-shell и dock-clearance. */
    return Math.max(84, Math.round(h + bottom + 12));
  }
  function compactRect() {
    return {
      x: 0, y: topbarBox(),
      w: window.innerWidth,
      h: Math.max(220, window.innerHeight - topbarBox() - dockAllowance())
    };
  }
  /* Отдельного слушателя resize здесь НЕТ намеренно: подгонкой окон под
     новый экран давно занимается общий обработчик ниже (§ «viewport
     resize»), и вторая подписка на то же событие дала бы две правды об
     одном окне. Первая редакция v48 наступила ровно на это — окна после
     resize отличались на 8px от рождённых. Он же и учит компактные окна
     compactRect-у. */

  function toggleMaximize(id) {
    var win = openWindows[id];
    if (!win) return;
    if (win.maximized) {
      if (win.el.classList.contains("fullscreen")) {
        win.el.classList.remove("fullscreen");
        root.classList.remove("sb-fullscreen-window");
        updateTopbarAutoHide();
        return;
      }
      win.maximized = false;
      win.el.classList.remove("maximized");
      if (win.prevRect) applyRect(win, win.prevRect, true);
    } else {
      win.prevRect = { x: win.x, y: win.y, w: win.w, h: win.h };
      win.maximized = true; win.snapped = null;
      win.el.classList.add("maximized");
      win.el.classList.remove("snapped");
      /* WHY y = topbarBox() AND NOT 0
         A maximized window used to be placed at the very top of the viewport,
         directly underneath the system bar — which is fixed at z-index 60
         while the window layer is 20. The titlebar was never removed and was
         never clipped: it was covered. On a desktop the bar auto-hid, so the
         controls reappeared and the bug looked fixed; on a phone the bar does
         not auto-hide, so the close, minimise and maximise keys sat behind it
         permanently.

         Maximised therefore means "fills the desktop", not "fills the screen".
         The window's own controls are then visible in every viewport whether
         the bar is showing or not, and they no longer depend on hiding a
         different piece of chrome to be reachable. Filling the screen is what
         the second press does, and that state hides the bar outright. */
      applyRect(win, maximizedRect(), true);
    }
    updateTopbarAutoHide();
  }
  window.sbToggleMaximize = toggleMaximize;
  /* Ручка для приборов: даёт закону поставить окно ровно в то состояние, в
     которое его ставит перетаскивание к кромке, — не воспроизводя жест.
     Проверяется РЕЗУЛЬТАТ, а не имитация пальца. */
  window.sbSnapForTest = function (id, zone) {
    var win = openWindows[id];
    if (!win) return false;
    var r = snapRect(zone);
    if (!r) return false;
    win.prevRect = { x: win.x, y: win.y, w: win.w, h: win.h };
    if (zone === "max") { win.maximized = true; win.snapped = null; win.el.classList.add("maximized"); }
    else { win.snapped = zone; win.maximized = false; win.el.classList.add("snapped"); }
    applyRect(win, r, false);
    updateTopbarAutoHide();
    /* Стол узнаёт, что человек это уже умеет (D-347): подсказка о прикреплении ему больше не нужна. */
    sbBus.emit("window:snapped", { id: id, zone: zone });
    return true;
  };
  /* ── ОДНА ДВЕРЬ НА ОБА СМЫСЛА «ВЕРНУТЬ» (v47.2) ────────────────────────
     window.sbRestoreWindow присваивался ДВАЖДЫ: выше — возврат из
     свёрнутого, здесь — выход из развёрнутого. Второе присваивание молча
     затирало первое, и публичная дверь никогда не возвращала свёрнутое
     окно. Нашёл window-motion-check: команда уходила, состояние не
     менялось. Теперь дверь одна и решает по состоянию: свёрнутое сперва
     возвращается на стол — и только следующий вызов снимает развёрнутость.
     Один вызов — один шаг назад, как и жмёт человек. */
  window.sbRestoreWindow = function (id) {
    var win = openWindows[id];
    if (!win) return;
    if (win.minimized) return restoreWindow(id);
    return restoreWindow2(id);
  };

  /* Out of fullscreen and out of maximised in one press, back to the size and
     place the window had before any of it. */
  function restoreWindow2(id) {
    var win = openWindows[id];
    if (!win) return;
    win.el.classList.remove("fullscreen");
    root.classList.remove("sb-fullscreen-window");
    if (win.maximized) {
      win.maximized = false;
      win.el.classList.remove("maximized");
      if (win.prevRect) applyRect(win, win.prevRect, true);
    }
    updateTopbarAutoHide();
  }

  function enterFullscreen(id) {
    var win = openWindows[id];
    if (!win || !win.maximized) return false;
    win.el.classList.add("fullscreen");   /* CSS only — never the Fullscreen API */
    root.classList.add("sb-fullscreen-window");
    updateTopbarAutoHide();
    return true;
  }
  function anyFullscreen() { return !!$(".window.fullscreen"); }
  function exitFullscreen() {
    var el = $(".window.fullscreen");
    if (!el) return false;
    el.classList.remove("fullscreen");
    updateTopbarAutoHide();   /* D-1316: класс полного экрана снимается и после Esc — панель возвращается */
    return true;
  }

  /* ---- snap zones + ghost ---- */
  /* ОДНА ГЕОМЕТРИЯ МАКСИМИЗАЦИИ НА ВСЕ ПУТИ (v47).
     Дефект нашёл основатель на телефоне: окно, поднесённое к верхней кромке,
     раскрывалось на весь экран — и теряло собственные клавиши закрыть,
     свернуть, развернуть. Причина не в вёрстке: к одному состоянию вели ДВА
     пути, кнопкой и перетаскиванием, и починен был только первый. У кнопки в
     v21 уже стояло «максимизировано — значит заполняет РАБОЧИЙ СТОЛ, а не
     экран», с отступом под верхнюю панель и объяснением на двадцать строк;
     snapRect("max") продолжал возвращать y:0, и панель накрывала клавиши.
     Расхождение двух путей к одному состоянию — тот же класс ошибки, что
     когда-то дал два скрипта выкладки. Теперь прямоугольник считает одна
     функция, и разойтись им негде. */
  /* высота области жестов внизу (env(safe-area-inset-bottom) через --sb-safe-b, core.css); нет её — 0 */
  var safeProbe = null;
  function safeBottom() {
    if (!safeProbe) { safeProbe = doc.createElement("div"); safeProbe.setAttribute("aria-hidden", "true"); safeProbe.style.cssText = "position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;height:var(--sb-safe-b,0px)"; }
    if (!safeProbe.isConnected) (doc.body || root).appendChild(safeProbe);
    return Math.round(safeProbe.getBoundingClientRect().height) || 0;
  }
  function maximizedRect() {
    /* ── РАЗВЁРНУТОЕ ОКНО НАКРЫВАЕТ СТОЛ ДО НИЗА, А СОДЕРЖИМОЕ — НАД ПОЛКОЙ
       (D-273, вторая редакция) ────────────────────────────────────────────
       Первая редакция поднимала низ самого окна над полкой. Доска v145 это
       опровергла: развёрнутое окно перестало накрывать обои целиком, и они
       остались жить под ним полосой у полки (field-park-check, field-idle-
       check: «окно 1280×662 при обоях 1280×800, а поле всё ещё живёт»). А
       живые обои под стеклом — это 11 кадров вместо 33 (field.js).
       Поэтому окно снова идёт до низа экрана, а место под полку оставляет
       его ТЕЛО: core.css даёт .window-body развёрнутого окна нижнее поле в
       высоту полки. Полка лежит на стекле самого окна, обои под ним гаснут,
       и ничего из комнаты под полкой не прячется. */
    /* H4e, D-1311: и через область жестов внизу (viewport-fit=cover) — без полосы под окном */
    return {
      x: 0, y: topbarBox(),
      w: window.innerWidth,
      h: Math.max(160, window.innerHeight - topbarBox()) + safeBottom()
    };
  }

  function snapRect(zone) {
    /* Половины и четверти тоже кончаются над полкой (D-273): иначе окно,
       приставленное к краю, уходило бы под неё так же, как развёрнутое. */
    var vw = window.innerWidth, vh = window.innerHeight, m = 14, top = 44;
    var halfW = (vw - 28) / 2 - 5, fullH = vh - top - Math.max(m, dockAllowance()), halfH = fullH / 2 - 5;
    switch (zone) {
      case "max": return maximizedRect();
      case "left": return { x: m, y: top, w: halfW, h: fullH };
      case "right": return { x: vw - m - halfW, y: top, w: halfW, h: fullH };
      case "tl": return { x: m, y: top, w: halfW, h: halfH };
      case "tr": return { x: vw - m - halfW, y: top, w: halfW, h: halfH };
      case "bl": return { x: m, y: top + halfH + 10, w: halfW, h: halfH };
      case "br": return { x: vw - m - halfW, y: top + halfH + 10, w: halfW, h: halfH };
      default: return null;
    }
  }
  function zoneFor(px, py) {
    var vw = window.innerWidth, edgeL = px < 24, edgeR = px > vw - 24, edgeT = py < 46;
    if (edgeT && edgeL) return "tl";
    if (edgeT && edgeR) return "tr";
    if (edgeT) return "max";
    if (edgeL) return py > window.innerHeight - 120 ? "bl" : "left";
    if (edgeR) return py > window.innerHeight - 120 ? "br" : "right";
    return null;
  }
  var ghostEl = null;
  function ghost() { return ghostEl || (ghostEl = $("#sbSnapGhost")); }
  function showGhost(zone) {
    var g = ghost(), r = snapRect(zone);
    if (!g || !r) return;
    if (!g.classList.contains("on")) {
      g.style.left = r.x + "px"; g.style.top = r.y + "px";
      g.style.width = r.w + "px"; g.style.height = r.h + "px";
      g.classList.add("on");
    } else {
      g.style.left = r.x + "px"; g.style.top = r.y + "px";
      g.style.width = r.w + "px"; g.style.height = r.h + "px";
    }
  }
  function hideGhost() { var g = ghost(); if (g) g.classList.remove("on"); }

  function wireWindow(win) {
    var el = win.el, id = win.id;
    el.addEventListener("pointerdown", function () { if (focusedId !== id) focusWindow(id); }, true);

    var tb = el.querySelector(".titlebar");
    el.querySelector(".light.close").addEventListener("click", function (e) { e.stopPropagation(); closeWindow(id); });
    el.querySelector(".light.min").addEventListener("click", function (e) { e.stopPropagation(); minimizeWindow(id); });
    el.querySelector(".light.max").addEventListener("click", function (e) {
      e.stopPropagation();
      /* THREE STATES, ONE DIRECTION: normal -> maximised -> fullscreen -> normal.
         The old rule was `maximised ? fullscreen : toggle`, which meant
         fullscreen fell back to maximised and maximised went to fullscreen —
         a two-state loop with no way out. Once a window was maximised this
         key could never restore it again, which is half of what the control
         is for. */
      if (el.classList.contains("fullscreen")) restoreWindow2(id);
      else if (win.maximized) enterFullscreen(id);
      else toggleMaximize(id);
    });
    tb.addEventListener("dblclick", function (e) {
      if (e.target && e.target.closest(".light")) return;
      toggleMaximize(id);
    });

    /* drag */
    var drag = null;
    tb.addEventListener("pointerdown", function (ev) {
      if (ev.button !== 0) return;
      if (ev.target && ev.target.closest(".light")) return;
      if (win.maximized) return;
      drag = { sx: ev.clientX, sy: ev.clientY, ox: win.x, oy: win.y, dx: 0, dy: 0, zone: null, raf: 0, moved: false };
      try { tb.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      root.classList.add("dragging"); el.classList.add("dragged");
    });
    tb.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      /* Склеенные касания (D-720): браузер отдаёт одно событие на кадр, а
         пальцев в нём несколько — берётся последнее, самое свежее. */
      var cev = ev;
      if (ev.getCoalescedEvents) { try { var cl = ev.getCoalescedEvents(); if (cl && cl.length) cev = cl[cl.length - 1]; } catch (e) { /* нет — значит само событие */ } }
      drag.dx = cev.clientX - drag.sx; drag.dy = cev.clientY - drag.sy;
      if (Math.abs(drag.dx) + Math.abs(drag.dy) > 3) drag.moved = true;
      if (win.snapped && drag.moved) { win.snapped = null; el.classList.remove("snapped"); }
      var z = zoneFor(ev.clientX, ev.clientY);
      if (z !== drag.zone) { drag.zone = z; if (z) showGhost(z); else hideGhost(); }
      if (!drag.raf) {
        drag.raf = requestAnimationFrame(function () {
          drag.raf = 0;
          if (!drag) return;
          el.style.transform = "translate(" + drag.dx + "px," + drag.dy + "px)";
        });
      }
    });
    function endDrag(ev) {
      if (!drag) return;
      var d = drag; drag = null;
      root.classList.remove("dragging"); el.classList.remove("dragged");
      el.style.transform = "";
      hideGhost();
      if (d.raf) cancelAnimationFrame(d.raf);
      if (d.zone) {
        var r = snapRect(d.zone);
        if (d.zone === "max") {
          win.prevRect = { x: d.ox, y: d.oy, w: win.w, h: win.h };
          win.maximized = true; win.snapped = null;
          el.classList.add("maximized"); el.classList.remove("snapped");
        } else {
          win.prevRect = { x: d.ox, y: d.oy, w: win.w, h: win.h };
          win.snapped = d.zone; win.maximized = false;
          el.classList.add("snapped"); el.classList.remove("maximized");
        }
        applyRect(win, r, true);
        updateTopbarAutoHide();
        return;
      }
      var nx = d.ox + d.dx, ny = d.oy + d.dy;
      nx = clamp(nx, -(win.w - 160), window.innerWidth - 160);
      ny = clamp(ny, 44, Math.max(44, window.innerHeight - 40));
      applyRect(win, { x: nx, y: ny, w: win.w, h: win.h }, false);
      if (ev) { /* pointer released */ }
    }
    tb.addEventListener("pointerup", endDrag);
    tb.addEventListener("pointercancel", endDrag);

    /* resize */
    /* ── РАЗМЕР — УГЛОМ И КРАЕМ, МЫШЬЮ И ПАЛЬЦЕМ · решение D-638 ────────────
       Основатель 09.11.2026 (планшет): «окно не уменьшается — изменить размер
       пальцем нельзя, а должно». Угол — под палец (зона ≥ 32×32 на касании),
       правый и нижний край — мышью; захват указателя, touch-action: none на
       зонах. Наименьшее окно — 360×300, на телефоне 220×240.
       Охраняется tools/planshet-check.mjs. */
    /* Угол — любой, кроме того, где стоят кнопки окна (D-640): кнопки слева —
       оба нижних и правый верхний; справа — оба нижних и левый верхний.
       Свет собирается только в правом нижнем (.win-grip); при захвате —
       тёплый (.grip-hot), после отпускания гаснет. */
    var rs = null;
    el.querySelectorAll(".resize-handle, .resize-edge").forEach(function (handle) {
      var corner = handle.getAttribute("data-corner") || (handle.getAttribute("data-axis") === "x" ? "r" : "b");
      handle.addEventListener("pointerdown", function (ev) {
        if (win.maximized || win.el.classList.contains("fullscreen")) return;
        ev.preventDefault(); ev.stopPropagation();
        rs = { sx: ev.clientX, sy: ev.clientY, x: win.x, y: win.y, w: win.w, h: win.h, c: corner, el: handle };
        win.userSized = true;   /* тянули рукой — высоту по содержимому больше не подгоняем */
        try { handle.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        root.classList.add("dragging");
        win.el.classList.add("grip-hot");
      });
      handle.addEventListener("pointermove", function (ev) {
        if (!rs || rs.el !== handle) return;
        var minW = Math.min(compact() ? 220 : 360, window.innerWidth - 32), minH = compact() ? 240 : 300;
        var dx = ev.clientX - rs.sx, dy = ev.clientY - rs.sy, c = rs.c;
        var x = rs.x, y = rs.y, w = rs.w, h = rs.h;
        if (c === "br" || c === "tr" || c === "r") w = clamp(rs.w + dx, minW, Math.max(minW, window.innerWidth - rs.x));
        if (c === "bl" || c === "tl") { w = clamp(rs.w - dx, minW, Math.max(minW, rs.x + rs.w)); x = rs.x + rs.w - w; }
        if (c === "br" || c === "bl" || c === "b") h = clamp(rs.h + dy, minH, Math.max(minH, window.innerHeight - rs.y));
        if (c === "tr" || c === "tl") { h = clamp(rs.h - dy, minH, Math.max(minH, rs.y + rs.h - topbarBox())); y = rs.y + rs.h - h; }
        applyRect(win, { x: x, y: y, w: w, h: h }, false);
      });
      handle.addEventListener("pointerup", endResize);
      handle.addEventListener("pointercancel", endResize);
    });
    function endResize() { if (!rs) return; rs = null; root.classList.remove("dragging"); win.el.classList.remove("grip-hot"); }
  }

  /* Публичный вход для приложений, которым нужно открыть окно самим.
     Появился ради build (D-054): он открывается автоматически при первом
     входе, и делать это через внутреннюю функцию оболочки он не может. */
  window.sbOpenApp = function (id) { return toggleApp(id); };

  /* ── СЛЕДЫ ВЫДЕЛЕНИЯ НА СЕНСОРНОМ ЭКРАНЕ (v47) ─────────────────────────
   *
   * Основатель просил об этом несколько раз, и Совет несколько раз чинил не
   * то: подсветку нажатия, запрет выделения на значках, прозрачный tap-highlight.
   * Всё это уже стояло — а оранжевые чёрточки и точки оставались.
   *
   * Что происходит на самом деле. Палец на сенсорном экране начинает выделение
   * там, где оно разрешено (внутри окон текст выделять НУЖНО — его копируют), и
   * бросает его недоведённым. Браузер оставляет прямоугольники брошенного
   * выделения, а наше правило ::selection красит их акцентом — отсюда и
   * оранжевый. Выделения при этом «не работает» ровно в том смысле, в каком
   * его описал основатель: скопировать нечего, а следы есть.
   *
   * Правило: на сенсорном вводе брошенное выделение снимается, как только
   * палец отпущен, — КРОМЕ случая, когда человек работает в поле ввода или в
   * тексте, который он правит. Там выделение осмысленно, и трогать его нельзя.
   * Мышь не затронута вовсе: на ней выделение доводят до конца.
   */
  (function clearStrayTouchSelection() {
    var inEditable = function (n) {
      return !!(n && n.closest && n.closest('input, textarea, [contenteditable="true"], .note-text'));
    };
    doc.addEventListener("touchend", function (ev) {
      if (inEditable(ev.target)) return;
      var sel = window.getSelection && window.getSelection();
      if (!sel || sel.isCollapsed) return;
      /* Выделение, доведённое до конца, человек оставляет намеренно — но на
         сенсорном экране его подтверждает системное меню «копировать», а не
         факт наличия. Через кадр после отпускания брошенное снимается. */
      requestAnimationFrame(function () {
        var s2 = window.getSelection && window.getSelection();
        if (!s2 || s2.isCollapsed) return;
        if (inEditable(doc.activeElement)) return;
        try { s2.removeAllRanges(); } catch (e) { /* некоторые движки запрещают */ }
      });
    }, { passive: true });
  }());

  /* D-1261: «Замок» — не приложение. Любая старая дорога к нему (поиск, голос, ?open=vault,
     значок из памяти) приводит в Настройки → «ключи и замок», а не в несуществующее окно. */
  function toggleApp(id) {
    if (id === "vault" && !apps.vault) {
      if (typeof window.sbOpenAccountAt === "function") {
        /* старая дорога вела к «прибору» замка — он раскрыт в том же разделе */
        window.sbOpenAccountAt("#sbLockP1, #sbLockCur").then(function () { var d = doc.getElementById("stVaultRoom"); if (d && !d.open) d.open = true; });
      } else if (apps.settings) toggleApp("settings");
      return;
    }
    var def = apps[id];
    if (!def) return;
    if (typeof def.onOpen === "function") { try { def.onOpen(); } catch (e) { if (window.console) console.error(e); } }
    var win = openWindows[id];
    if (win) {
      if (win.minimized) restoreWindow(id);
      else focusWindow(id);
      return win;
    }
    var created = createWindow(id);
    dockBounce(id);
    return created;
  }
  window.toggleApp = toggleApp;

  /* viewport resize (150 ms debounce, keyboard heuristic) */
  var lastH = window.innerHeight, resizeTimer = null;
  window.addEventListener("resize", function () {
    applyFlags();
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var shrank = lastH - window.innerHeight;
      var ae = doc.activeElement;
      var typing = ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.isContentEditable);
      lastH = window.innerHeight;
      if (shrank > 80 && typing) return;         /* on-screen keyboard: do not reflow */
      Object.keys(openWindows).forEach(function (id) {
        var w = openWindows[id];
        if (compact() && w.maximized) {
          applyRect(w, { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight }, false);
        } else if (compact()) {
          /* v48: компактное окно живёт в ОДНОМ прямоугольнике — compactRect
             (между панелью и полкой, D-069). Здесь стояла своя геометрия с
             полями 10/16 — вторая правда о том же окне: она дралась с
             прямоугольником рождения, и окно после resize становилось на
             8px другим. Правды не соревнуются — правда одна. */
          if (!w.el.classList.contains("fullscreen")) applyRect(w, compactRect(), false);
        } else if (w.maximized) {
          applyRect(w, { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight }, false);
        } else if (w.snapped) {
          applyRect(w, snapRect(w.snapped), false);
        } else {
          applyRect(w, {
            x: clamp(w.x, -(w.w - 160), Math.max(14, window.innerWidth - 160)),
            y: clamp(w.y, topbarBox(), Math.max(topbarBox(), window.innerHeight - 40)),
            w: Math.min(w.w, window.innerWidth - 28), h: Math.min(w.h, window.innerHeight - 60)
          }, false);
        }
      });
      layoutIcons();
    }, 150);
  });

  /* ── КОМНАТА ПОМЕНЯЛА РАЗМЕР — ОКНА ПЕРЕСТАВЛЯЮТСЯ (D-170) ───────────────
     Вход в полный экран и выход из него меняют НЕ ТОЛЬКО высоту вида: Android
     отдаёт странице вырез, safe-top скачет с нуля до 24–48 px, и вместе с ним
     меняется высота верхней полосы. Событие resize при этом приходит не
     всегда и не сразу — а окно, оставшееся стоять по старой мерке, прячет
     свою шапку под полосу. Поэтому переклад считается и по самому событию
     полного экрана: ровно тот случай, о котором написал основатель.
     Два кадра ожидания — не суеверие: env(safe-area-inset-*) обновляется
     после смены режима, и мерить раньше значит мерить прошлую комнату. */
  function refitWindows() {
    Object.keys(openWindows).forEach(function (id) {
      var w = openWindows[id];
      if (w.el.classList.contains("fullscreen")) return;
      if (compact()) { applyRect(w, compactRect(), false); return; }
      if (w.maximized) { applyRect(w, { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight }, false); return; }
      applyRect(w, { x: w.x, y: w.y, w: w.w, h: w.h }, false);
    });
  }
  window.sbRefitWindows = refitWindows;
  function onFullscreenChange() {
    requestAnimationFrame(function () { requestAnimationFrame(function () { refitWindows(); layoutIcons(); }); });
  }
  doc.addEventListener("fullscreenchange", onFullscreenChange);
  doc.addEventListener("webkitfullscreenchange", onFullscreenChange);

  /* topbar auto-hide while a window is maximized (desktop only) */
  var peekTimer = null;
  /* КНОПКА «РАЗВЕРНУТЬ» ГОВОРИТ, ЧТО СДЕЛАЕТ (основатель 25.11.2026): круг тот же — окно → на весь стол → во весь экран →
     прежний размер; знак и подпись — по шагу: «развернуть окно» (знак развернуть), «во весь экран» (тот же знак, повёрнут),
     «вернуть размер» (знак возврата). Перекрашивается там же, где меняется состояние окна (updateTopbarAutoHide). */
  function paintMaxKeys() {
    Object.keys(openWindows).forEach(function (id) {
      var w = openWindows[id], b = w && w.el && w.el.querySelector(".light.max"); if (!b) return;
      var step = w.el.classList.contains("fullscreen") ? "full" : w.maximized ? "maxd" : "norm";
      if (b.getAttribute("data-step") === step) return;
      b.setAttribute("data-step", step);
      b.innerHTML = step === "full" ? sbZnak("ret") : sbZnak("max", step === "maxd" ? "sb-znak-turn" : "");
      var word = tr(step === "full" ? "win.restoreSize" : step === "maxd" ? "win.fullscreen" : "win.maximize");
      b.setAttribute("aria-label", word); b.title = word;
    });
  }
  function updateTopbarAutoHide() {
    paintMaxKeys();
    var bar = $("#topbar");
    if (!bar) return;
    /* Only fullscreen hides the bar. Maximised windows now sit below it, so
       hiding it there would open a 44px strip of wallpaper above the window —
       and, worse, would make the window's controls depend on the bar's state
       to be visible at all. `compact()` is no longer part of this decision:
       the old rule kept the bar on phones, which is exactly where the covered
       controls were reported. */
    var full = Object.keys(openWindows).some(function (id) {
      var w = openWindows[id];
      return !w.minimized && w.el && w.el.classList.contains("fullscreen");
    });
    root.classList.toggle("topbar-hidden", full);
    /* D-1316 (основатель 17.11.2026: после закрытия окна, бывшего во весь экран, пропадает верхняя панель):
       класс полного экрана — по тому же счёту, что и выше. Закрытие, сворачивание и Esc его не снимали, и
       html.sb-fullscreen-window держал #topbar за краем экрана без окна во весь экран. */
    root.classList.toggle("sb-fullscreen-window", full);
  }
  doc.addEventListener("pointermove", function (ev) {
    if (!root.classList.contains("topbar-hidden")) return;
    /* Peeking the bar back would lay it over the fullscreen window's own
       controls — the very thing this pass exists to stop. */
    if (root.classList.contains("sb-fullscreen-window")) return;
    if (ev.clientY <= 6) {
      root.classList.add("topbar-peek");
      if (peekTimer) clearTimeout(peekTimer);
      peekTimer = setTimeout(function () { root.classList.remove("topbar-peek"); }, 1800);
    }
  });

  /* topbar app sequence (§5) */
  function updateAppSequence() {
    /* КРУГЛАЯ КНОПКА ПРИНАДЛЕЖИТ РАБОЧЕМУ СТОЛУ, А НЕ ЭКРАНУ (v47).
       Она висела поверх любого окна: основатель увидел её поверх витрины на
       телефоне. Быстрое действие над столом, накрывающее содержимое окна, —
       это не быстрое действие, а помеха. Когда открыто хотя бы одно окно, она
       уходит; закрылось последнее — возвращается. Класс общий, чтобы то же
       правило можно было применить к другим деталям стола, не переписывая
       каждую по отдельности. */
    var anyOpen = Object.keys(openWindows).some(function (id) {
      var w = openWindows[id];
      return w && !w.minimized;
    });
    root.classList.toggle("has-windows", anyOpen);

    /* ЗНАЧКИ СТОЛА — ЭТО ДОК ТЕЛЕФОНА (v47).
       Основатель написал дважды: свёрнутые окна нигде не отображаются. Первый
       раз Совет поставил метку в док — и она не помогла, потому что НА
       ТЕЛЕФОНЕ ДОКА НЕТ ВООБЩЕ: ниже 620px он не показывается (core.css §14).
       Свёрнутое окно исчезало без следа и без пути назад.
       Значки рабочего стола видны всегда и на всех ширинах, и нажатие на них
       уже возвращает свёрнутое окно (toggleApp). Не хватало ровно одного —
       чтобы по значку было видно состояние. Те же три ответа, что и в доке:
       нет точки — закрыто, точка полная — окно на экране, полая — свёрнуто. */
    $$("#sbIconLayer .desk-icon[data-app]").forEach(function (n) {
      var w = openWindows[n.getAttribute("data-app")];
      n.classList.toggle("running", !!w);
      n.classList.toggle("is-min", !!(w && w.minimized));
      n.classList.toggle("active-app", focusedId === n.getAttribute("data-app"));
    });

    var host = $("#sbAppSeq");
    if (!host) return;
    host.innerHTML = "";
    openOrder.forEach(function (id) {
      var win = openWindows[id], def = apps[id];
      if (!win || !def) return;
      var b = doc.createElement("button");
      b.type = "button";
      b.className = "seq-item" + (focusedId === id ? " active" : "") + (win.minimized ? " dim" : "");
      b.setAttribute("data-app", id);
      b.title = appTitle(id);
      b.innerHTML = '<span class="seq-tile" aria-hidden="true">' + appIconMarkup(id, true) + '</span>' +
        /* Свёрнутое — знак комнаты и слово строчными (обход п.11): кружок без
           названия не читался. Открытое в фокусе — тоже со словом. */
        ((focusedId === id || win.minimized) ? '<span class="seq-name">' + escapeHtml(String(appTitle(id)).toLocaleLowerCase()) + "</span>" : "");
      b.addEventListener("click", function () { toggleApp(id); });
      host.appendChild(b);
    });
  }
  window.sbUpdateAppSequence = updateAppSequence;

  /* Names live in three places at once — dock, desktop, top bar — and a
     language change has to reach all three or the desktop ends up bilingual
     with itself. */
  sbBus.on("translate:done", function () {
    buildDock();
    buildIcons();
    layoutIcons();
    updateAppSequence();
    Object.keys(openWindows).forEach(function (id) {
      var w = openWindows[id];
      var n = w.el.querySelector(".win-name");
      if (n) n.textContent = appTitle(id);
      w.el.setAttribute("aria-label", appTitle(id));

      /* A window's TITLE following the language while its CONTENTS stay in
         the old one is worse than not translating at all — it looks like the
         translation half-failed. So an app can ask to be redrawn.

         Opt-in rather than automatic, and deliberately so: a blanket redraw
         would throw away whatever the visitor had typed into a note, a
         message or the order form. Apps that only display things opt in;
         apps holding unsaved input translate their own chrome instead. */
      var def = apps[id];
      if (def && def.retranslate && typeof def.render === "function") {
        try { def.render(w); }
        catch (err) { console.error("[shell] retranslate failed for " + id, err); }
      }
    });
  });

  /* ================================================================ dock §4.1 */
  var dockArmed = false, dockHideTimer = null;

  function buildDock() {
    var host = $("#dockInner");
    if (!host) return;
    /* ── ОТКРЫТАЯ СКРЫТАЯ КОМНАТА ТОЖЕ НА ПОЛКЕ (D-272) ─────────────────────
       Скрытые комнаты (D-186: Браузер, Письма, Просмотр…) не стоят на полке
       ЗАПУСКОМ — их зовут Поиском и командами. Но полка — это ещё и ответ
       «что сейчас открыто», и открытая скрытая комната на нём отсутствовала:
       полка считала себя пустой при открытом окне, пряталась, а свёрнутый
       Браузер на телефоне пропадал без следа (полоса окон там не помещается).
       Теперь открытая комната стоит на полке, пока открыта, — любая. */
    var ids = launchable();
    openOrder.forEach(function (id) {
      if (openWindows[id] && apps[id] && ids.indexOf(id) === -1) ids.push(id);
    });
    var existing = Object.create(null);
    $$(".dock-item[data-app]", host).forEach(function (n) { existing[n.getAttribute("data-app")] = n; });

    ids.forEach(function (id) {
      var def = apps[id], node = existing[id];
      if (!node) {
        node = doc.createElement("button");
        node.type = "button";
        node.className = "dock-item";
        node.setAttribute("data-app", id);
        node.setAttribute("aria-label", tr("win.openApp", { app: appTitle(id) }));
        node.innerHTML = '<span class="dock-tile">' + appIconMarkup(id) + "</span>" +
          '<span class="dock-dot"></span><span class="dock-badge" hidden></span>';
        node.addEventListener("click", function () { toggleApp(id); });
        host.appendChild(node);
      }
      delete existing[id];
      node.setAttribute("aria-label", tr("win.openApp", { app: appTitle(id) }));
      var win = openWindows[id];
      node.classList.toggle("running", !!win);
      /* ТРИ СОСТОЯНИЯ, А НЕ ДВА (v47). Основатель: «когда сворачиваешь окна —
         не понятно, какие активные, а какие закрытые». Точка под значком
         говорила только «открыто», и свёрнутое окно выглядело как закрытое
         приложение. Теперь: точки нет — закрыто; точка полная — окно на
         экране; точка полая — окно свёрнуто и ждёт. Одно и то же место,
         три разных ответа, ни одного лишнего значка. */
      node.classList.toggle("is-min", !!(win && win.minimized));
      node.classList.toggle("active-app", focusedId === id);
      node.title = appTitle(id);   /* «— open» по-английски снят (обход п.15): открытое видно светом */
    });
    Object.keys(existing).forEach(function (id) { if (existing[id].parentNode) existing[id].parentNode.removeChild(existing[id]); });

    var anyRunning = ids.some(function (id) { return !!openWindows[id]; });
    /* Пустая полка на телефоне не показывается вовсе: там док — полка
       ОТКРЫТОГО (D-061), и пустая полка была бы одинокой оранжевой кнопкой
       без подписи — загадкой, а не приглашением. Пусковой полкой на
       телефоне служит сам стол. Класс вешается всегда, прячет его только
       узкий @media: на широком экране пустой док остаётся приглашением
       с подписью и подсказкой. */
    root.classList.toggle("dock-empty", !anyRunning || !compact());
    measureDock();
  }
  window.sbBuildDock = buildDock;

  /* The dock's height is not a constant: it grows with the CTA label, the
     ⌘K hint under it, and whatever the shelf is holding. Anything that has to
     stand clear of the dock (the desktop hint, §8) needs the real number, not
     a guess that silently goes wrong the day the dock changes. Published as
     --dock-h; offsetHeight is used rather than the rect so an auto-hidden
     dock (translated off-screen) still reports its true size. */
  var dockRO = null;
  var dockHPublished = "";
  var fontsAsked = false;
  function publishDockHeight() {
    var dock = $("#dock");
    if (!dock) return;
    var h = dock.offsetHeight;
    if (!(h > 0)) return;
    /* ── ПИСАТЬ В КОРЕНЬ — ЭТО НЕ ПРИСВОИТЬ (v64) ──────────────────────────
       ПОВОД, дословно от основателя 25.08.2026: «после загрузки (startup) фон
       рабочего стола моргает два раза в течении 10 секунд - прошу советв
       очередной раз убрать этот баг».

       «В очередной раз» — самое важное слово: моргание чинили дважды, оба
       раза чиня видимое событие, которое показал основатель. Третий раз
       означает, что чинили следствие.

       Найдено прибором: за первые две секунды загрузки сюда приходили
       ЧЕТЫРНАДЦАТЬ вызовов, и тринадцать из них писали ОДНО И ТО ЖЕ — «60px»,
       десять раз подряд за 330 миллисекунд. А свойство, записанное в корень,
       объявляет устаревшим стиль ВСЕГО документа (D-093, измерено здесь же).
       То есть система десять раз просила браузер пересчитать всю страницу,
       чтобы сообщить ему то, что он уже знал. На телефоне с двумя гигабайтами
       и двадцатью тремя стеклянными поверхностями это и есть моргание.

       Тот же урок уже был выучен на подсветке дока (D-092: «пиши только
       изменившееся») и сюда не дошёл. Теперь дошёл.

       Охраняется tools/root-restyle-check.mjs. */
    var next = h + "px";
    if (next === dockHPublished) return;
    dockHPublished = next;
    doc.documentElement.style.setProperty("--dock-h", next);
  }
  function measureDock() {
    var dock = $("#dock");
    if (!dock) return;

    /* Deliberately NOT measured synchronously here. buildDock runs while the
       shelf is still assembling — the ⌘K line under it has no height until
       its font resolves — and a measurement taken then reads ~14px short.
       Publishing that number is worse than publishing nothing, because the
       CSS fallback is the correct full height and a wrong value overrides it.
       So: wait for a laid-out frame, confirm again once fonts settle, and
       from then on let the observer keep it honest. */
    requestAnimationFrame(publishDockHeight);
    /* ── ШРИФТЫ СПРАШИВАЮТСЯ ОДИН РАЗ (D-282) ─────────────────────────────
       Геттер document.fonts.ready заставляет браузер синхронно досчитать
       стиль и раскладку. Он стоял в каждой перестройке дока — то есть в
       каждом открытии и закрытии окна — и стоил 25–30 мс из 64–101 мс
       открытия на телефоне вчетверо медленнее. Шрифтам нужно дождаться один
       раз; дальше высоту дока держит наблюдатель размера ниже.
       Охраняется tools/open-cost-check.mjs. */
    if (!fontsAsked && doc.fonts) {
      fontsAsked = true;
      var fr = doc.fonts.ready;
      if (fr && fr.then) fr.then(publishDockHeight, function () { });
    }
    if (!dockRO && typeof ResizeObserver === "function") {
      dockRO = new ResizeObserver(publishDockHeight);
      dockRO.observe(dock);
    }
  }
  window.sbMeasureDock = measureDock;
  window.addEventListener("resize", measureDock);

  function dockBounce(id) {
    var t = $('.dock-item[data-app="' + id + '"]');
    if (!t || reduced() || systemReduced()) return;
    t.classList.remove("bounce");
    void t.offsetWidth;
    t.classList.add("bounce");
    setTimeout(function () { t.classList.remove("bounce"); }, 620);
  }
  function dockCatch(id) {
    var t = $('.dock-item[data-app="' + id + '"]');
    if (!t) return;
    t.classList.add("catch");
    setTimeout(function () { t.classList.remove("catch"); }, 150);
  }
  function dockRelease(id) {
    var t = $('.dock-item[data-app="' + id + '"]');
    if (!t) return;
    t.classList.add("release");
    setTimeout(function () { t.classList.remove("release"); }, 180);
  }

  window.setMailBadge = function (n) {
    var t = $('.dock-item[data-app="mail"] .dock-badge');
    if (!t) return;
    var v = num(n, 0);
    if (v <= 0) { t.hidden = true; t.textContent = ""; return; }
    t.hidden = false;
    t.textContent = v > 9 ? "9+" : String(v);
  };

  /* hover magnification (mouse only, off under reduced motion) */
  /* ── УВЕЛИЧЕНИЕ ПОД УКАЗАТЕЛЕМ ПИШЕТ ТОЛЬКО ТО, ЧТО ИЗМЕНИЛОСЬ (v56) ──────
     ПОВОД: директива основателя о производительности, §4 — «Сколько работы
     происходит на каждый pointer movement во время drag?» и «Не допускайте
     архитектуры: pointermove → massive DOM/state update → layout → paint».

     КАК СЮДА ПРИШЛИ. Обсерватория назвала переключение окон самой дорогой
     мелкой операцией: 19.17 пересчёта стиля на щелчок по плитке дока.
     Первое подозрение — на focusWindow() и buildDock(); измерение его
     СНЯЛО: focusWindow() стоит 1.07 пересчёта, buildDock() — 0.02 мс.
     Дорог оказался не сам фокус, а путь указателя к плитке.

     ЧТО БЫЛО ИЗМЕРЕНО. Одно движение указателя над доком стоило 8.73
     пересчёта стиля и 2.508 мс — по пересчёту на каждую из девяти плиток.
     При шестидесяти движениях в секунду это 150 мс в секунду: пятнадцать
     процентов ядра на то, чтобы провести мышью вдоль дока.

     ЧТО ЗДЕСЬ НЕ ТРОГАЛИ. Ни увеличение, ни его спад, ни порог в сто
     пикселей, ни ограничение одним кадром через requestAnimationFrame —
     оно тут было и работало правильно. Дорого стоило не то, ЧТО считается,
     а то, В КАКОМ ПОРЯДКЕ это читается и пишется.

     ЧТО СДЕЛАНО — ТРИ ПРАВКИ, И ТОЛЬКО ДВЕ ИЗ НИХ ПОМОГЛИ. Порядок важен,
     потому что две неудачные гипотезы здесь дороже одной удачной: они
     показывают, чего НЕ надо делать в следующий раз.

       1. Пропуск неизменившихся значений. Гипотеза: большинству плиток
          пишется то же число. ИЗМЕРЕНО: 8.72 против 8.73 — не помогло
          ничем. Оставлено: дёшево и убирает лишние объявления. Но лечит
          не оно.
       2. Все замеры вперёд, все записи потом. Гипотеза: запись объявляет
          стиль устаревшим, и следующий getBoundingClientRect() заставляет
          движок пересчитать его заново — девять раз за движение.
          ИЗМЕРЕНО: 8.72 → 2.52 пересчёта. Вот это и было причиной.
       3. Прямая запись transform вместо переменной --mag. Гипотеза:
          пользовательское свойство объявляет устаревшим весь поддерево
          плитки, а не саму плитку. ИЗМЕРЕНО: пересчётов столько же (2.52),
          но время упало с 2.012 мс до 0.672.

     ИТОГ на одно движение указателя: 8.73 → 2.52 пересчёта стиля,
     2.508 → 0.672 мс, скрипт 0.601 → 0.250 мс. Рисунок увеличения не
     изменился ни на сотую: 1.45 под указателем, 1.213 у соседей, 1 дальше.

     Уход указателя гасит увеличение той же строкой «1.000», что и память,
     — иначе память и стиль расходились бы на ровном месте. */
  function wireDockMagnify() {
    var dock = $("#dock");
    if (!dock) return;
    var FLAT = "1.000";
    var raf = 0, lastX = 0;
    function setMag(item, v) {
      if (item._sbMag === v) return;
      item._sbMag = v;
      item.style.transform = v === FLAT ? "" : "scale(" + v + ")";
    }
    dock.addEventListener("pointermove", function (ev) {
      if (ev.pointerType !== "mouse" || reduced() || systemReduced() || isTouch()) return;
      lastX = ev.clientX;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var items = $$(".dock-item", dock);
        /* СНАЧАЛА ВСЕ ЗАМЕРЫ, ПОТОМ ВСЕ ЗАПИСИ, И ЭТО ГЛАВНОЕ ЗДЕСЬ.
           Раньше замер и запись чередовались по плиткам: запись объявляла
           стиль устаревшим, следующий getBoundingClientRect() заставлял
           движок пересчитать его заново — и так девять раз за одно движение
           указателя. Измерено: 8.73 пересчёта стиля на движение.

           Проверено отдельно и НЕ подтвердилось: сначала Совет решил, что
           виноваты сами записи, и добавил пропуск неизменившихся значений.
           Числа не двинулись — 8.72 против 8.73. Значит, дело было не в
           записях, а в их чередовании с чтениями. Пропуск оставлен: он
           дешёв и убирает лишние объявления, — но лечит здесь не он.

           Читать все рамки заранее можно потому, что увеличение правит
           только transform: scale(), а transform не меняет разметку.
           Положение плиток от увеличения не едет, и замер не устаревает. */
        var mags = new Array(items.length);
        for (var i = 0; i < items.length; i++) {
          var r = items[i].getBoundingClientRect();
          var d = Math.abs((r.left + r.width / 2) - lastX);
          var sc = d > 100 ? 1 : 1 + 0.45 * (1 - d / 100);
          mags[i] = sc.toFixed(3);
        }
        for (var j = 0; j < items.length; j++) setMag(items[j], mags[j]);
      });
    });
    dock.addEventListener("pointerleave", function () {
      $$(".dock-item", dock).forEach(function (item) { setMag(item, FLAT); });
    });
    /* auto-hide */
    dock.addEventListener("pointerenter", function () { root.classList.remove("dock-away"); armDockHide(); });
    doc.addEventListener("pointermove", function (ev) {
      if (!root.classList.contains("dock-autohide") || !dockArmed) return;
      if (ev.clientY > window.innerHeight - 120) root.classList.remove("dock-away");
    });
  }
  function armDockHide() {
    if (!root.classList.contains("dock-autohide")) return;
    if (dockHideTimer) clearTimeout(dockHideTimer);
    dockHideTimer = setTimeout(function () {
      if (dockArmed && root.classList.contains("dock-autohide")) root.classList.add("dock-away");
    }, 2600);
  }

  /* ======================================================= desktop icons §4.2 */
  /* ── КОПИИ СТОЛА ЖИВУТ В ЭПОХЕ ХРАНИЛИЩА (D-274) ───────────────────────
     Убранные значки и места, поставленные рукой, читались один раз — и если
     этот раз приходился на минуту до двери замка, стол запоминал пустоту:
     после входа убранные в Эхо значки стояли на столе снова. Копия помнит
     эпоху хранилища и перечитывается, когда эпоха другая; за дверью не
     снимается вовсе. */
  function storeEpoch() {
    try { return window.sbDB && window.sbDB.epoch ? window.sbDB.epoch() : 0; }
    catch (e) { return 0; /* ОТКАТ: ядро без эпох — одна эпоха на весь сеанс */ }
  }
  function storeClosed() {
    try { return !!(window.sbDB && window.sbDB.closed && window.sbDB.closed()); }
    catch (e) { return false; /* ОТКАТ: не спросить — считаем открытым, как было */ }
  }
  var hiddenIcons = null, hiddenEpoch = -1;
  function getHiddenIcons() {
    if (storeClosed()) return [];
    if (!hiddenIcons || hiddenEpoch !== storeEpoch()) {
      var v = readJSON("sysbaby.icons.hidden", []);
      hiddenIcons = Array.isArray(v) ? v : [];
      hiddenEpoch = storeEpoch();
    }
    return hiddenIcons.slice();
  }
  window.sbGetHiddenIcons = getHiddenIcons;
  /* ── ИМЯ ЗНАЧКА (D-613, основатель 04.11.2026) ─────────────────────────
     «Переименовать» в меню значка меняет ТОЛЬКО подпись значка (appLabel):
     заголовок окна, поиск, подсказки и «Эхо» говорят настоящее имя, а поиск
     находит приложение по обоим. Не больше 24 знаков, только текст: управляющие,
     направляющие и невидимые знаки вырезаются — имя не может притвориться
     другим. Пусто — имя снова своё. Имена лежат в хранилище мира — под его
     замком; у второго мира своих имён нет, пока он не дал их сам. Имена из
     Сундука (D-257) продолжают действовать. Стережёт tools/desk-items-check.mjs. */
  var NAME_BAD = new RegExp("[" + [[0, 31], [127, 159], [173, 173], [0x200b, 0x200f], [0x2028, 0x202e], [0x2060, 0x206f], [0xfeff, 0xfeff]].map(function (r) { return String.fromCharCode(r[0]) + "-" + String.fromCharCode(r[1]); }).join("") + "]", "g");
  function cleanIconName(s) { return Array.from(String(s || "").replace(NAME_BAD, "").replace(/\s+/g, " ").trim()).slice(0, 24).join("").trim(); }
  var iconNames = null, iconNamesEpoch = -1;
  function getIconNames() {
    if (storeClosed()) return {};
    if (!iconNames || iconNamesEpoch !== storeEpoch()) {
      var v = readJSON("sysbaby.icons.names", {});
      iconNames = v && typeof v === "object" && !Array.isArray(v) ? v : {};
      iconNamesEpoch = storeEpoch();
    }
    return iconNames;
  }
  function iconName(id) { if (!NAME_BAD) return ""; var v = getIconNames()[id]; return typeof v === "string" ? cleanIconName(v) : ""; }
  window.sbIconName = iconName;
  window.sbAppBaseLabel = baseLabel;
  window.sbCleanIconName = cleanIconName;
  window.sbSetIconName = function (id, name) {
    var o = {}, cur = getIconNames(), v = cleanIconName(name);
    Object.keys(cur).forEach(function (k) { o[k] = cur[k]; });
    /* своё имя — как введено (D-621): «Хранилище» с прописной — уже своё,
       отличное от строчной подписи по умолчанию */
    if (v && v !== deskDefault(id)) o[id] = v; else { delete o[id]; v = ""; }
    iconNames = o;
    writeJSON("sysbaby.icons.names", o);
    if (window.sbRefreshNames) window.sbRefreshNames();
    return v;
  };
  window.sbSetIconHidden = function (id, hidden) {
    var list = getHiddenIcons(), i = list.indexOf(id);
    if (hidden && i === -1) list.push(id);
    if (!hidden && i !== -1) list.splice(i, 1);
    hiddenIcons = list;
    writeJSON("sysbaby.icons.hidden", list);
    buildIcons();
    layoutIcons();
    sbBus.emit("icon:visibility", { id: id, hidden: !!hidden });
    return !!hidden;
  };

  /* ── СТОЛ ПОМНИТ, КУДА ЕГО ПОЛОЖИЛИ (v47.3) ────────────────────────────
   *
   * ПОВОД, дословно: «если я переставляю приложение, то оно возвращается
   * обратно на то место, где стояло, а не переносится туда, куда я его
   * переносил — баг».
   *
   * Перенос был задуман ВРЕМЕННЫМ: значок помечался data-dragged, перекладка
   * его не трогала — и она же снимала пометку со всех значков, возвращая их
   * в сетку. На телефоне перекладка случается сама: адресная строка Chrome
   * прячется при прокрутке, высота окна меняется, приходит resize. Человек
   * переставил значок, коснулся экрана — значок вернулся. Перезагрузка
   * теряла перестановку тем более: её нигде не записывали.
   *
   * ПОЧЕМУ ДОЛЯМИ, А НЕ ПИКСЕЛЯМИ. Место запоминается долей от размеров
   * стола. Пиксели верны ровно на том экране, где их записали: поворот
   * телефона или другое устройство выбросили бы значок за край. Доля
   * переживает и то и другое, а чтение всё равно зажимается в границы —
   * страховка стоит одной строки и снимает целый класс дефектов.
   *
   * ПОЧЕМУ ЭТО НЕ «ПРОСТО НАСТРОЙКА». Стол — вещь человека. Система не
   * переставляет на нём предметы без его слова; вернуть всё в сетку можно,
   * но по команде (sbTidyDesk), а не самой собой. */
  /* ── МЕСТО ЗНАЧКА — ЭТО КЛЕТКА, А НЕ ДОЛЯ ЭКРАНА (D-130) ────────────────
     ПОВОД, дословно от основателя 26.08.2026, с четырьмя снимками:
     «полноэкранный режим меняет расположение иконок и затем при переходе
     обратно они ещё сильнее разбрасываются… и вот что происходит с иконками,
     когда я поворачиваю экран телефона».

     ЧТО БЫЛО. Место хранилось долей ширины и долей высоты: fx = x/W, fy = y/H.
     При повороте W и H не просто меняются — они МЕНЯЮТСЯ МЕСТАМИ. Два значка,
     стоявших рядом в одной клетке друг от друга, после поворота расходились
     на произвольное расстояние: доля сохраняет отношение к краю, но не
     сохраняет РАССТАНОВКУ. Это и есть «разбрасываются».

     И ВТОРОЕ, отчего «ещё сильнее». Сетка обходит клетки, занятые рукой
     («как вода вокруг камня»). Камни, поставленные долями, после поворота
     оказывались в других местах — и поток обтекал их иначе. Съезжали не
     только переставленные значки, а ВЕСЬ верхний ряд, которого человек вообще
     не трогал. Прибор показал: messenger [44,104] → [278,14], и следом за ним
     все остальные.

     ЧТО СТАЛО. Место — это КЛЕТКА стола: столбец и строка. Рука и так кладёт
     значок в клетку (freeCellNear возвращает выровненную по сетке точку) —
     значит доля была лишь неточной записью того, что уже было клеткой.
     Клетка переживает поворот, потому что она не про пиксели.

     И ТРЕТЬЕ, без чего первые два не работают: геометрия сетки считается
     теперь по ВСЕМ значкам, а не по одним свободным. Раньше стоило унести
     один значок рукой — и сетка для остальных пересчитывалась и съезжала:
     клетка означала бы разное в зависимости от того, сколько значков успели
     передвинуть. Сетка — свойство СТОЛА и экрана, а не того, кого двигали. */
  var iconPlaces = null, placesEpoch = -1;
  function getIconPlaces() {
    /* За дверью замка мест нет на эту минуту — и это не запоминается (D-274). */
    if (storeClosed()) return {};
    if (!iconPlaces || placesEpoch !== storeEpoch()) {
      placesEpoch = storeEpoch();
      var v = readJSON("sysbaby.icons.pos", {});
      iconPlaces = (v && typeof v === "object" && !Array.isArray(v)) ? v : {};
      /* D-1261: места значка бывшего «Замка» тихо снимаются; чужие места не трогаются */
      if (Object.prototype.hasOwnProperty.call(iconPlaces, "vault")) { delete iconPlaces.vault; writeJSON("sysbaby.icons.pos", iconPlaces); }
      /* Записи прошлых версий (доли) переводятся в клетки ОДИН РАЗ, при
         чтении: у кого стол уже расставлен, тот не должен ничего чинить
         руками. Тот же приём, что у места кнопки действия (v54). */
      var host = $("#sbIconLayer"), g = window.sbDesktopGrid;
      var moved = false;
      if (host && g && g.stepX) {
        Object.keys(iconPlaces).forEach(function (k) {
          var v2 = iconPlaces[k];
          if (!v2 || typeof v2.c === "number") return;
          if (typeof v2.fx !== "number") { delete iconPlaces[k]; moved = true; return; }
          var W = host.clientWidth || 1, H = host.clientHeight || 1;
          iconPlaces[k] = {
            c: Math.max(0, Math.round((v2.fx * W - g.originX) / g.stepX)),
            r: Math.max(0, Math.round((v2.fy * H - g.originY) / g.stepY))
          };
          moved = true;
        });
        if (moved) writeJSON("sysbaby.icons.pos", iconPlaces);
      }
    }
    return iconPlaces;
  }
  function rememberIconPlace(id, x, y) {
    var g = window.sbDesktopGrid;
    if (!g || !g.stepX || !g.stepY) return;
    var places = getIconPlaces();
    places[id] = {
      c: Math.max(0, Math.round((x - g.originX) / g.stepX)),
      r: Math.max(0, Math.round((y - g.originY) / g.stepY))
    };
    iconPlaces = places;
    writeJSON("sysbaby.icons.pos", places);
  }
  function forgetIconPlace(id) {
    var places = getIconPlaces();
    if (!(id in places)) return;
    delete places[id];
    iconPlaces = places;
    writeJSON("sysbaby.icons.pos", places);
  }
  /* Прибрать стол — вернуть в сетку ВСЁ, что человек двигал. Названная
     дверь: её зовут терминал (`tidy`) и меню стола. */
  window.sbTidyDesk = function () {
    var n = Object.keys(getIconPlaces()).length;
    iconPlaces = {};
    writeJSON("sysbaby.icons.pos", {});
    $$("#sbIconLayer .desk-icon").forEach(function (el) { el.removeAttribute("data-dragged"); });
    layoutIcons();
    return n;
  };
  window.sbIconPlaces = function () { return JSON.parse(JSON.stringify(getIconPlaces())); };
  /* Вернуть места значков, снятые раньше через sbIconPlaces (Порядок, D-261). */
  window.sbRestoreIconPlaces = function (places) {
    if (!places || typeof places !== "object") return false;
    iconPlaces = JSON.parse(JSON.stringify(places));
    writeJSON("sysbaby.icons.pos", iconPlaces);
    layoutIcons();
    return true;
  };

  function desktopIconIds() {
    return launchable().filter(function (id) { return apps[id].desktopIcon !== false; });
  }

  function buildIcons() {
    var host = $("#sbIconLayer");
    if (!host) return;
    var hidden = getHiddenIcons();
    var ids = desktopIconIds();
    var existing = Object.create(null);
    $$(".desk-icon", host).forEach(function (n) { existing[n.getAttribute("data-app")] = n; });

    ids.forEach(function (id) {
      var def = apps[id], node = existing[id];
      if (!node) {
        node = doc.createElement("div");
        node.className = "desk-icon";
        node.setAttribute("data-app", id);
        node.setAttribute("tabindex", "0");
        node.setAttribute("role", "button");
        node.setAttribute("aria-label", tr("win.openApp", { app: appTitle(id) }));
        node.innerHTML = '<span class="icon-tile">' + appIconMarkup(id) + "</span>" +
          '<span class="icon-label">' + escapeHtml(deskLabel(id)) + "</span>";
        /* Чистота · значки стола (З4): искорки ✳ у значка больше нет — у значка один вид;
           быстрый ввод Поиска открывается sbSeekReveal (капсула та же). */
        wireIcon(node, id);
        host.appendChild(node);
      }
      delete existing[id];
      /* the name is re-read every build: a node that already exists still has
         to follow the language */
      var lbl = node.querySelector(".icon-label");
      if (lbl) { lbl.textContent = deskLabel(id); lbl.toggleAttribute("data-sb-userdata", !!(ownName(id) || iconName(id))); }
      node.setAttribute("aria-label", tr("win.openApp", { app: appTitle(id) }));
      node.classList.toggle("hidden-icon", hidden.indexOf(id) !== -1);
    });
    Object.keys(existing).forEach(function (id) { if (existing[id].parentNode) existing[id].parentNode.removeChild(existing[id]); });
  }

  /* Ширина, с которой ряд крупных значков помещается целиком (§4.2, v47).
     D-1783: у издания порог — ПО ЗНАЧКАМ PERSONAL (основатель 18.12.2026: «иконки рабочего стола должны
     оставаться оригинального размера, как в Personal Home»). Лишние значки business уходят на второй ряд,
     а не уменьшают весь стол. У personal SB_EDITION нет — порог прежний. */
  function deskNeedWide(all, count) {
    var WIDE_CELL = 80, MIN_GAP = 6, EDGE = 22;
    var sizeAs = window.SB_EDITION && window.SB_EDITION.deskSizeAs;
    var n = count;
    if (sizeAs) {
      var asN = all.filter(function (x) { return sizeAs.indexOf(x.getAttribute("data-app")) !== -1; }).length;
      if (asN) n = Math.min(count, asN);
    }
    return n * WIDE_CELL + (n - 1) * MIN_GAP + EDGE * 2;
  }

  function layoutIcons() {
    var host = $("#sbIconLayer");
    if (!host) return;
    var W = host.clientWidth;
    if (!W) { requestAnimationFrame(layoutIcons); return; }
    var all = $$(".desk-icon", host).filter(function (n) { return !n.classList.contains("hidden-icon"); });
    /* Значки с ЗАПОМНЕННЫМ местом сетке не принадлежат: они стоят там, куда
       их поставил человек, а остальные смыкают ряды — как на любом столе,
       откуда предмет унесли. Поэтому счёт колонок ведётся по оставшимся. */
    var places = getIconPlaces();
    var placed = all.filter(function (n) { return !!places[n.getAttribute("data-app")]; });
    var nodes = all.filter(function (n) { return !places[n.getAttribute("data-app")]; });
    /* Геометрия сетки считается по ВСЕМ значкам. Раньше — только по
       свободным, и тогда стоило унести один рукой, как сетка для остальных
       пересчитывалась и съезжала. Клетка обязана означать одно и то же
       независимо от того, сколько значков передвинуто. */
    var count = all.length;
    if (!count) { window.sbDesktopGrid = { originX: 0, originY: 0, cellW: 80, cellH: 92, cols: 0, rows: 0, gapX: 16, gapY: 12, stepX: 96, stepY: 104 }; return; }

    /* §4.2, ПЕРЕСЧИТАНО В v47.
       Правило прежнее: крупные значки включаются НЕ РАНЬШЕ той ширины, где
       целый ряд крупных помещается, — иначе рабочий стол становится хуже от
       того, что окно стало шире. Прежде порог был числом (897), посчитанным
       вручную под тогдашнее число приложений, и жил в двух местах сразу — в
       этом файле и в @media в core.css. Каждое новое приложение молча ломало
       обе арифметики: одиннадцатый значок дал провал 11 → 9 колонок на 898px,
       и нашёл его закон, а не человек.
       Теперь порог СЧИТАЕТСЯ ОТ ЧИСЛА ЗНАЧКОВ и объявляется классом, а CSS
       слушает класс. Двенадцатое приложение не потребует ни одной правки. */
    var needWide = deskNeedWide(all, count);
    var small = window.innerWidth < needWide;
    root.classList.toggle("icons-small", small);
    var cellW = small ? 68 : 80, cellH = small ? 80 : 92;
    var narrow = W < 520;
    var pad = narrow ? 14 : 22;
    var gapX = narrow ? 10 : 16, gapY = narrow ? 10 : 12;
    var avail = Math.max(cellW, W - pad * 2);
    var cols;

    /* the single row across the top wins whenever it physically fits,
       compressing gaps to 6 px before wrapping (§4.2, the 681 px lesson) */
    var minGap = 6;
    if (count * cellW + (count - 1) * minGap <= avail) {
      cols = count;
      if (count > 1) gapX = clamp(Math.floor((avail - count * cellW) / (count - 1)), minGap, gapX);
    } else {
      /* Ряды ровные (обход п.3): не 8 + 2, а 5 + 5; на телефоне 4 + 4 + 2 —
         и неполный ряд стоит по центру, а не прижат влево. */
      var maxCols = Math.max(1, Math.floor((avail + gapX) / (cellW + gapX)));
      cols = Math.ceil(count / Math.ceil(count / maxCols));
    }
    var rows = Math.ceil(count / cols);
    var blockW = cols * cellW + (cols - 1) * gapX;
    var originX = Math.max(pad, Math.round((W - blockW) / 2));
    var originY = pad;

    /* Сетка ОБХОДИТ места, занятые рукой человека. Основатель показал
       снимок: значок, вернувшийся из Echoes, лёг ПОВЕРХ переставленной им
       Hoidla — сетка раздавала клетки, не зная, что часть стола уже занята.
       Теперь клетка, пересекающаяся с поставленным вручную значком,
       пропускается, и ряд течёт дальше — как вода вокруг камня. */
    var HH0 = host.clientHeight || (cellH * 2);
    var stepX = cellW + gapX, stepY = cellH + gapY;
    var maxRow = Math.max(0, Math.floor((HH0 - originY - cellH) / stepY));
    /* Камни — клетки, занятые рукой. Столбец зажимается в нынешнюю ширину
       стола, строка — в его высоту: на повёрнутом экране столбцов больше, а
       строк меньше, и клетка, которой там нет, обязана всё-таки где-то стоять.
       Зажим — ТОЛЬКО ДЛЯ ПОКАЗА: в хранилище остаётся то, что назвал человек,
       поэтому возврат в прежнюю сторону возвращает и прежнюю расстановку. */
    var taken = Object.create(null);
    var stoneOf = Object.create(null);
    placed.forEach(function (n) {
      var id = n.getAttribute("data-app"), pos = places[id];
      if (!pos) return;
      var c = clamp(pos.c | 0, 0, Math.max(0, cols - 1));
      var r = clamp(pos.r | 0, 0, maxRow);
      /* Две разные клетки могли сойтись в одну после зажима — расходятся по
         одному и тому же правилу всегда, иначе показ был бы случайным. */
      var guard = 0;
      while (taken[c + "," + r] && guard++ < 400) { c++; if (c >= cols) { c = 0; r++; } }
      taken[c + "," + r] = 1;
      stoneOf[id] = { c: c, r: r };
    });
    var slot = 0;
    /* Неполный последний ряд — по центру, пока рука ничего не переставила. */
    var lastIn = count - (rows - 1) * cols;
    var lastShift = (!placed.length && rows > 1 && lastIn < cols) ? Math.round((cols - lastIn) * stepX / 2) : 0;
    nodes.forEach(function (n) {
      if (n.getAttribute("data-dragged") === "1") return;   /* палец ещё держит — не вырывать */
      var c, r, guard = 0;
      do {
        c = slot % cols; r = Math.floor(slot / cols); slot++;
      } while (taken[c + "," + r] && guard++ < 400);
      taken[c + "," + r] = 1;
      n.style.left = (originX + c * stepX + (r === rows - 1 ? lastShift : 0)) + "px";
      n.style.top = (originY + r * stepY) + "px";
      n.style.width = cellW + "px";
      n.style.height = cellH + "px";
    });

    /* Запомненные ставятся по своей доле — и зажимаются в границы стола:
       доля записана на другом экране, и без этой строки значок мог бы
       оказаться за краем после поворота телефона. */
    placed.forEach(function (n) {
      var st = stoneOf[n.getAttribute("data-app")];
      if (!st) return;
      n.style.width = cellW + "px";
      n.style.height = cellH + "px";
      if (n.getAttribute("data-dragged") === "1") return;
      n.style.left = (originX + st.c * stepX) + "px";
      n.style.top = (originY + st.r * stepY) + "px";
    });
    $$(".desk-icon", host).forEach(function (n) { n.removeAttribute("data-dragged"); });

    window.sbDesktopGrid = {
      originX: originX, originY: originY, cellW: cellW, cellH: cellH,
      cols: cols, rows: rows, gapX: gapX, gapY: gapY,
      stepX: cellW + gapX, stepY: cellH + gapY
    };
    /* ЗОНА ЗНАЧКОВ НЕПРИКОСНОВЕННА (Чистота, D-845-WINDOWS-DONT-COVER-ICONS):
       нижний край ряда значков в координатах экрана — одно число для окон,
       панели часов и пульта. Пишется в корень только когда изменилось (раз на
       раскладку, не в кадре). */
    var hb = host.getBoundingClientRect();
    var zone = Math.round(hb.top + originY + rows * stepY - gapY);
    window.sbIconZoneBottom = zone;
    if (root.style.getPropertyValue("--icons-b") !== zone + "px") root.style.setProperty("--icons-b", zone + "px");
  }
  window.sbLayoutDesktopIcons = layoutIcons;

  var relayoutTimer = null;
  function scheduleRelayout() {
    if (relayoutTimer) clearTimeout(relayoutTimer);
    relayoutTimer = setTimeout(function () {
      layoutIcons();
      setTimeout(layoutIcons, 260);       /* late-settling mobile viewports */
    }, 90);
  }
  window.addEventListener("resize", scheduleRelayout);
  window.addEventListener("orientationchange", scheduleRelayout);
  sbBus.on("icon:visibility", function () { layoutIcons(); });
  /* Линия откатов вернула значкам прежние места, имена или видимость (core/timeline.js) — стол перечитывает свои копии. */
  sbBus.on("steps:moved", function (e) {
    if (!bootReady || !e || !e.keys.some(function (k) { return /^sysbaby\.icons\.(hidden|names|pos)$/.test(k); })) return;
    hiddenIcons = null; iconNames = null; iconPlaces = null;
    buildIcons(); layoutIcons();
    if (window.sbRefreshNames) window.sbRefreshNames();
  });
  /* Мир за дверью вернулся (или ушёл) весь разом — стол перечитывает свои
     копии и перестраивается: убранные значки, места рукой, полка, число
     писем на полке (D-274). Без этого стол показывал бы минуту до двери. */
  sbBus.on("store:epoch", function () {
    if (!bootReady) return;
    try {
      buildDock(); buildIcons(); layoutIcons();
      if (typeof window.sbMailUnreadCount === "function" && window.setMailBadge) window.setMailBadge(num(window.sbMailUnreadCount(), 0));
    } catch (e) { if (window.console) console.error("[shell] epoch rebuild", e); }
  });

  /* icon interaction: open, keyboard, drag with collision + grid snap */
  function rectsOverlap(a, b, padPx) {
    return !(a.x + a.w + padPx <= b.x || b.x + b.w + padPx <= a.x || a.y + a.h + padPx <= b.y || b.y + b.h + padPx <= a.y);
  }
  function obstacles(exceptEl) {
    var out = [];
    $$("#sbIconLayer .desk-icon").forEach(function (n) {
      if (n === exceptEl || n.classList.contains("hidden-icon")) return;
      out.push({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight });
    });
    $$("#sbNoteLayer .sticky-note").forEach(function (n) {
      if (n === exceptEl) return;
      out.push({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight });
    });
    return out;
  }
  window.sbDesktopObstacles = obstacles;

  /* ── КЛЕТКА, НАЗВАННАЯ ЧЕЛОВЕКОМ, ДОСТАЁТСЯ ЧЕЛОВЕКУ (D-130) ────────────
     ПОВОД, дословно: «в некоторые места нет возможности их перемещать -
     просто не возможно оставить иконку на определенном месте».
     Прибор подтвердил: просили клетку (1,1) — система давала (0,2). Причина
     была в том, что помехой считался ЛЮБОЙ значок. Но значки из общего ряда
     не стоят на своих местах — они их лишь занимают до тех пор, пока никто не
     попросил: весь ряд и так смыкается вокруг переставленных рукой. Значит
     помеха не они.
     ПРАВИЛО. Помеха — только то, что поставлено ЧЕЛОВЕКОМ: другой
     переставленный значок и заметка. Против них ищется ближайшая свободная
     клетка — спорить с чужим решением система не вправе. Всё остальное
     уступает дорогу и смыкает ряды. */
  function handObstacles(exceptEl) {
    var out = [];
    var places = getIconPlaces();
    $$("#sbIconLayer .desk-icon").forEach(function (n) {
      if (n === exceptEl || n.classList.contains("hidden-icon")) return;
      if (!places[n.getAttribute("data-app")]) return;   /* из общего ряда — уступит */
      out.push({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight });
    });
    $$("#sbNoteLayer .sticky-note").forEach(function (n) {
      if (n === exceptEl) return;
      out.push({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight });
    });
    return out;
  }

  function freeCellNear(x, y, w, h, exceptEl) {
    var g = window.sbDesktopGrid;
    if (!g || !g.cols) return { x: x, y: y };
    var col = Math.round((x - g.originX) / g.stepX), row = Math.round((y - g.originY) / g.stepY);
    var others = handObstacles(exceptEl);
    for (var rad = 0; rad <= 6; rad++) {
      for (var dc = -rad; dc <= rad; dc++) {
        for (var dr = -rad; dr <= rad; dr++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
          var cx = Math.max(0, col + dc), cy = Math.max(0, row + dr);
          var px = g.originX + cx * g.stepX, py = g.originY + cy * g.stepY;
          var candidate = { x: px, y: py, w: w, h: h };
          var blocked = others.some(function (o) { return rectsOverlap(candidate, o, 8); });
          if (!blocked) return { x: px, y: py };
        }
      }
    }
    return { x: x, y: y };
  }
  window.sbFreeCellNear = freeCellNear;

  function wireIcon(node, id) {
    var drag = null;
    node.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggleApp(id); }
    });
    node.addEventListener("pointerdown", function (ev) {
      if (ev.button !== 0) return;
      drag = { sx: ev.clientX, sy: ev.clientY, ox: node.offsetLeft, oy: node.offsetTop, moved: false, armed: false, menu: false, lp: 0 };
      /* ДОЛГОЕ КАСАНИЕ — ТОЛЬКО МЕНЮ (D-612, основатель 04.11.2026: «когда производишь долгое нажатие по иконке на
         планшете или телефоне, чтобы открыть меню, само приложение открываться не должно»): касание или перо,
         450 мс без движения, — меню значка; отпускание после него ничего не открывает. Мышь — правая кнопка. */
      if (ev.pointerType === "touch" || ev.pointerType === "pen") {
        var press = drag;
        press.lp = setTimeout(function () {
          if (drag !== press || press.moved) return;
          press.menu = true; node.__sbLongPress = (window.performance || Date).now();
          if (window.sbOpenIconMenu) window.sbOpenIconMenu(node, press.sx, press.sy);
        }, 450);
      }
      /* ЦЕЛЬ ЗАМЕРЯЕТСЯ ОДИН РАЗ, А НЕ НА КАЖДОМ КАДРЕ (v47.1, цикл скорости №1).
         echoesDropTarget спрашивал getBoundingClientRect у значка Echoes и у
         его окна на КАЖДОЕ движение пальца. Каждый такой вопрос заставляет
         браузер досчитать раскладку немедленно — посреди жеста, шестьдесят
         раз в секунду. За время одного переноса ни значок Echoes, ни его
         окно с места не двигаются, поэтому их место запоминается на входе.
         На отпускании цель ищется заново, по живым числам: там кадр уже не
         на счету, а ошибиться в точке приземления нельзя. */
      drag.zones = echoesZones();
      try { node.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    });
    node.addEventListener("contextmenu", function () { if (drag) { drag.ctx = true; if (drag.lp) { clearTimeout(drag.lp); drag.lp = 0; } } });
    node.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      var dx = ev.clientX - drag.sx, dy = ev.clientY - drag.sy;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      if (drag.menu) return;   /* меню уже открыто долгим касанием: значок не едет */
      if (Math.abs(dx) + Math.abs(dy) > 8 && drag.lp) { clearTimeout(drag.lp); drag.lp = 0; }
      if (!drag.moved) {
        drag.moved = true;
        node.classList.add("dragging");
        /* Пометка ставится С ПЕРВОГО ДВИЖЕНИЯ, не на отпускании: перекладка
           стола может прийти ПОСРЕДИ жеста (адресная строка телефона шлёт
           resize), и без пометки она передвинет базу значка под переносом —
           отпускание сложит смещение с уже другой базой, и значок «улетит
           в другую сторону» (дословно основатель). Помеченный значок
           перекладка не трогает. */
        node.setAttribute("data-dragged", "1");
        node.style.willChange = "transform";
        if (window.sbEchoesHighlight) window.sbEchoesHighlight(true);
      }
      /* ЗНАЧОК ИДЁТ ЗА РУКОЙ, ВСЕГДА (v47).
         Здесь стояла проверка столкновений: если следующий кадр перекрывал
         чужой значок, кадр просто не рисовался. Задумано как мягкий упор,
         получились СТЕНЫ: на столе из десяти значков свободного места между
         ними нет, и протащить один мимо другого невозможно. Хуже того,
         значок в углу оказывался заперт соседями — основатель написал об
         этом дословно: «приложение echoes сейчас заперто». А echoes — ещё и
         место, куда значки перетаскивают, чтобы убрать: заперев его, мы
         заперли и весь этот путь.
         Место ищется на ОТПУСКАНИИ (freeCellNear ниже) — в тот момент,
         когда человек действительно назвал позицию. Ровно так же это уже
         сделано у заметок, и там об этом написано теми же словами. */
      /* ЗНАЧОК ЕДЕТ ПЕРЕНОСОМ, А НЕ КООРДИНАТОЙ (v47.1, цикл скорости №1).
         Здесь на каждый кадр писались left и top. Это не просто присваивание:
         каждая такая пара заставляет браузер заново разложить весь слой
         значков и перерисовать его, пока палец движется. Перенос (transform)
         композитор делает сам, не трогая раскладку вовсе.
         Настоящая координата не меняется всё это время — она записывается
         один раз, на отпускании, там же, где ищется свободное место. Значок
         при этом ВЫГЛЯДИТ ровно так же: getBoundingClientRect учитывает
         перенос, и закон desktop-drag-check меряет именно его. */
      drag.lastX = dx; drag.lastY = dy;
      node.style.transform = "translate3d(" + Math.round(dx) + "px," + Math.round(dy) + "px,0)";
      var over = zoneHit(drag.zones, ev.clientX, ev.clientY);
      var armed = !!over && over !== node;
      /* Класс переставляется только когда он ДЕЙСТВИТЕЛЬНО меняется: иначе
         каждый кадр просит пересчитать стили ни за чем. */
      if (armed !== drag.armed) { drag.armed = armed; node.classList.toggle("armed", armed); }
    });
    function endIconDrag(ev) {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.lp) clearTimeout(d.lp);
      node.classList.remove("dragging", "armed");
      node.style.willChange = "";
      if (window.sbEchoesHighlight) window.sbEchoesHighlight(false);
      if (!d.moved) {
        node.style.transform = "";
        /* Палец не оставляет значку фокуса (D-272): фокус от касания ничего
           не значит для человека, а браузер планшета мог бы его нарисовать. */
        if (ev && ev.pointerType && ev.pointerType !== "mouse" && node.blur) node.blur();
        /* D-612: после долгого касания или contextmenu этого же нажатия отпускание ничего не открывает */
        if (d.menu || d.ctx) return;
        toggleApp(id);
        return;
      }
      /* Перенос был показным — теперь он становится координатой. Порядок
         важен: сперва записать left/top, потом снять transform. Наоборот
         значок мигнул бы обратно в исходную точку на один кадр. */
      /* Посадка считается от НАСТОЯЩЕГО экранного места, а не от базы,
         снятой на захвате: getBoundingClientRect учитывает и перенос, и
         всё, что успело случиться с раскладкой за время жеста. Сажаем
         ровно туда, где значок видит человек, — и зажимаем в слой. */
      var layerEl = node.parentNode;
      var lr = layerEl.getBoundingClientRect();
      var nr = node.getBoundingClientRect();
      var landedX = clamp(nr.left - lr.left, 2, Math.max(2, layerEl.clientWidth - node.offsetWidth - 2));
      var landedY = clamp(nr.top - lr.top, 2, Math.max(2, layerEl.clientHeight - node.offsetHeight - 2));
      node.style.left = Math.round(landedX) + "px";
      node.style.top = Math.round(landedY) + "px";
      node.style.transform = "";
      var over = ev && echoesDropTarget(ev.clientX, ev.clientY);
      if (over && id !== "echoes") {
        /* Унесённый со стола забывает своё место: вернувшись, он должен
           встать в ряд, а не в точку, из которой его когда-то унесли. */
        if (window.sbFlyToEchoes) { try { window.sbFlyToEchoes(node); } catch (e) { } }
        forgetIconPlace(id);
        window.sbSetIconHidden(id, true);
        window.showToast(tr("toast.toEchoes", { app: appTitle("echoes") }), tr("toast.toEchoesIcon"), ICONS.note);
        layoutIcons();
        return;
      }
      node.setAttribute("data-dragged", "1");
      var snap = freeCellNear(node.offsetLeft, node.offsetTop, node.offsetWidth, node.offsetHeight, node);
      node.classList.add("settling");
      node.style.left = snap.x + "px"; node.style.top = snap.y + "px";
      /* Место человека записывается ЗДЕСЬ и сразу: следующая перекладка
         стола (её вызывает даже адресная строка телефона) обязана уже знать
         о ней, иначе значок вернётся в сетку — ровно тот дефект, о котором
         написал основатель. */
      rememberIconPlace(id, snap.x, snap.y);
      /* РЯДЫ СМЫКАЮТСЯ СРАЗУ, А НЕ ПОТОМ (D-130).
         Здесь перекладки не было — и стол оставался в противоречии с самим
         собой: значок уже унесён, а клетка, где он стоял, ещё считалась
         занятой. Первое же событие, вызывающее перекладку — поворот телефона,
         полноэкранный режим, даже адресная строка, — смыкало ряды разом, и со
         стороны человека это выглядело так, будто расположение меняет
         полноэкранный режим. Дословно из повода: «полноэкранный режим меняет
         расположение иконок». Менял не он: он лишь первым показывал то, что
         уже было решено переносом.
         Теперь ряды смыкаются в тот же миг, под рукой человека, как следствие
         его собственного движения. Перенесённый значок при этом не двинется:
         он уже камень на своей клетке. */
      layoutIcons();
      setTimeout(function () { node.classList.remove("settling"); }, 320);
    }
    node.addEventListener("pointerup", endIconDrag);
    node.addEventListener("pointercancel", function () {
      if (!drag) return;
      /* Прерванный жест обязан убрать за собой ТО ЖЕ, что убирает
         законченный: иначе значок останется висеть в переносе. */
      drag = null;
      node.classList.remove("dragging", "armed");
      node.style.transform = "";
      node.style.willChange = "";
      if (window.sbEchoesHighlight) window.sbEchoesHighlight(false);
    });

    wireIconCapsule(node, id);
  }

  /* Места, куда значок можно уронить, снятые ОДИН РАЗ. Возвращается список
     пар «прямоугольник — элемент», чтобы попадание считалось арифметикой, а
     не новым вопросом к раскладке. */
  function echoesZones() {
    var out = [];
    var icon = $('.desk-icon[data-app="echoes"]');
    if (icon) out.push({ r: icon.getBoundingClientRect(), el: icon });
    var win = openWindows.echoes;
    if (win) out.push({ r: win.el.getBoundingClientRect(), el: win.el });
    return out;
  }
  function zoneHit(zones, x, y) {
    if (!zones) return null;
    for (var i = 0; i < zones.length; i++) {
      var r = zones[i].r;
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return zones[i].el;
    }
    return null;
  }

  function echoesDropTarget(x, y) {
    var icon = $('.desk-icon[data-app="echoes"]');
    if (icon) {
      var r = icon.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return icon;
    }
    var win = openWindows.echoes;
    if (win) {
      var wr = win.el.getBoundingClientRect();
      if (x >= wr.left && x <= wr.right && y >= wr.top && y <= wr.bottom) return win.el;
    }
    return null;
  }
  /* ============================================ ПОЛЁТ В ЭХО (D-132) §

     ПОВОД: «нам нужна гениальная и концептуальная анимация во время удаления
     любого элемента на рабочем столе (например, улетает в приложение echo)».

     ЧТО ЭТО ЗА ДВИЖЕНИЕ. В sys.baby ничего не пропадает: удалённое лежит в
     Эхе, пока человек сам не скажет иначе, — так и написано в самом
     приложении: «Убрано с рабочего стола — не удалено». Но человек этого НЕ
     ВИДИТ: предмет исчезает, и обещание приходится принимать на слово. Полёт
     — не украшение. Это единственный миг, когда обещание системы можно
     увидеть глазами: предмет не пропал, он УШЁЛ, и видно куда.

     ЧЕТЫРЕ ПРАВИЛА, БЕЗ КОТОРЫХ ЭТО БЫЛО БЫ УКРАШЕНИЕМ.
     1. Данные не ждут картинки: предмет удаляют сразу, полёт идёт следом.
        Закрыл вкладку посреди движения — ничего не воскресло.
     2. Двойник висит поверх (position: fixed) и в раскладке не участвует:
        соседи не дёргаются оттого, что что-то улетает.
     3. Летит по ДУГЕ, а не по прямой: прямая читается как рывок, дуга — как
        «отпустили, и оно пошло». Дуга сделана offset-path, одним свойством,
        которое композитор считает сам.
     4. Выключил движение — полёта нет, но Эхо всё равно отзывается:
        обещание важнее картинки.

     КУДА ЛЕТИТ, ЕСЛИ ЭХА НЕ ВИДНО. К значку Эха; если его нет на столе — к
     плитке в доке; если и её нет — к нижнему краю у дока, туда, где Эхо
     живёт. Молча никуда не летим. */
  function echoTarget() {
    var icon = $('.desk-icon[data-app="echoes"]:not(.hidden-icon)');
    if (icon) return { el: icon, r: icon.getBoundingClientRect() };
    var tile = $('#dock [data-app="echoes"]');
    if (tile) return { el: tile, r: tile.getBoundingClientRect() };
    var dock = $("#dock");
    if (dock) { var d = dock.getBoundingClientRect(); return { el: null, r: { left: d.left + d.width / 2 - 20, top: d.top, width: 40, height: 40 } }; }
    return { el: null, r: { left: window.innerWidth / 2 - 20, top: window.innerHeight - 60, width: 40, height: 40 } };
  }
  function echoCatch() {
    var t = echoTarget();
    if (!t.el) return;
    t.el.classList.add("echo-catch");
    setTimeout(function () { t.el.classList.remove("echo-catch"); }, 620);
  }
  window.sbFlyToEchoes = function (el) {
    var reduced = false;
    try { reduced = !!window.sbGetControlToggle("motion") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { }
    /* Эхо отзывается НА ПРИЛЁТЕ, а не на отлёте: отклик — это «поймал», а не
       «отпустили». Первая редакция звала echoCatch() в начале, и значок
       вздрагивал раньше, чем к нему что-то прилетело: движение читалось как
       два несвязанных события вместо одного. Без движения отклик идёт сразу —
       лететь нечему, а сказать «принято» всё равно надо. */
    if (reduced || !el || !el.getBoundingClientRect) { echoCatch(); return Promise.resolve(); }
    var from = el.getBoundingClientRect();
    if (!from.width || !from.height) { echoCatch(); return Promise.resolve(); }
    var to = echoTarget().r;
    var fly = doc.createElement("div");
    fly.className = "sb-flyer";
    fly.setAttribute("aria-hidden", "true");
    fly.style.left = from.left + "px";
    fly.style.top = from.top + "px";
    fly.style.width = from.width + "px";
    fly.style.height = from.height + "px";
    /* ── ДВОЙНИК — КАРТИНКА, И ОН НЕ ОТЗЫВАЕТСЯ НА ИМЯ ПРЕДМЕТА ──────────
       Первая редакция копировала узел как есть — вместе с id и data-id. И
       пока картинка летела, в документе полсекунды жило ВТОРОЕ существо с тем
       же именем: запрос .sticky-note[data-id="…"] находил его и отвечал «она
       всё ещё на столе». Поймала это доска (note-window-check), и жалоба была
       по существу, а не придиркой: код продукта тоже спрашивает про
       .sticky-note.full, и удаление развёрнутой заметки нашло бы двойника.
       Имя и состояние с картинки сняты: у неё остаётся только вид. */
    var shot = el.cloneNode(true);
    (function strip(node) {
      if (node.nodeType !== 1) return;
      node.removeAttribute("id");
      var at = node.attributes, kill = [];
      for (var i = 0; i < at.length; i++) if (at[i].name.indexOf("data-") === 0) kill.push(at[i].name);
      kill.forEach(function (n) { node.removeAttribute(n); });
      node.setAttribute("tabindex", "-1");
      for (var c = 0; c < node.children.length; c++) strip(node.children[c]);
    })(shot);
    /* Состояния — это про живой предмет, а не про его вид. */
    ["full", "focused", "dragging", "armed", "settling", "lights-held", "editing"]
      .forEach(function (c) { shot.classList.remove(c); });
    shot.setAttribute("aria-hidden", "true");
    shot.style.margin = "0"; shot.style.left = "0"; shot.style.top = "0";
    shot.style.width = "100%"; shot.style.height = "100%"; shot.style.position = "static";
    shot.style.transform = "none";
    fly.appendChild(shot);
    doc.body.appendChild(fly);

    var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    var dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    /* Дуга: точка отрыва идёт вверх и вбок, потом падает в цель. Подъём —
       четверть расстояния, но не больше 120 точек: на длинном столе иначе
       предмет улетал бы за верхний край. */
    var lift = Math.min(120, Math.max(28, Math.hypot(dx, dy) * 0.25));
    var path = "path('M 0 0 C " + Math.round(dx * 0.25) + " " + Math.round(-lift) +
               ", " + Math.round(dx * 0.7) + " " + Math.round(dy * 0.35 - lift * 0.4) +
               ", " + Math.round(dx) + " " + Math.round(dy) + "')";
    fly.style.offsetPath = path;
    fly.style.offsetRotate = "0deg";
    var DUR = 640;
    /* Полёт идёт по кривой перемещения среды (D-336): у брошенной вещи та же
       физика, что у всего, что движется. Web Animations слов не читает —
       число берётся у корня. */
    var curve = (getComputedStyle(root).getPropertyValue("--ease-move") || "").trim() || "ease";
    var anim = fly.animate(
      [{ offsetDistance: "0%", opacity: 1, scale: "1" },
       { offsetDistance: "62%", opacity: .95, scale: ".62", offset: .62 },
       { offsetDistance: "100%", opacity: 0, scale: ".16" }],
      { duration: DUR, easing: curve, fill: "forwards" });
    /* Отклик встречает предмет чуть раньше касания — так две части движения
       читаются как одно: значок уже подался навстречу, когда предмет входит. */
    var meet = setTimeout(echoCatch, Math.round(DUR * 0.78));
    return anim.finished.catch(function () { }).then(function () {
      clearTimeout(meet); echoCatch();
      if (fly.parentNode) fly.parentNode.removeChild(fly);
    });
  };

  /* ── ЧАСТИ СТОЛА, КОТОРЫЕ МОЖНО УБРАТЬ (D-133) ─────────────────────────
     Кнопка действия — не приложение, и в списке приложений ей места нет. Но
     убирается она туда же, куда и всё остальное: в Эхо, откуда её видно и
     откуда её можно вернуть. Иначе это была бы не уборка, а потеря.
     Список назван здесь один раз; Эхо читает его, а не знает о кнопке само. */
  var PARTS_KEY = "sysbaby.desk.parts.hidden";
  var PART_DEFS = [{ id: "fab", key: "part.fab" }];
  function hiddenParts() {
    var v = readJSON(PARTS_KEY, []);
    return Array.isArray(v) ? v : [];
  }
  window.sbDeskParts = function () {
    var hid = hiddenParts();
    return PART_DEFS.map(function (d) {
      return { id: d.id, title: tr(d.key), hidden: hid.indexOf(d.id) !== -1 };
    });
  };
  function applyParts() {
    var hid = hiddenParts();
    PART_DEFS.forEach(function (d) {
      var el = d.id === "fab" ? $("#sbFab") : null;
      if (el) el.classList.toggle("part-hidden", hid.indexOf(d.id) !== -1);
    });
  }
  window.sbSetDeskPartHidden = function (id, hidden) {
    if (!PART_DEFS.some(function (d) { return d.id === id; })) return;
    var hid = hiddenParts().filter(function (x) { return x !== id; });
    if (hidden) hid.push(id);
    writeJSON(PARTS_KEY, hid);
    applyParts();
    sbBus.emit("part:visibility", { id: id, hidden: !!hidden });
  };
  window.sbApplyDeskParts = applyParts;

  window.sbEchoesHighlight = function (active) {
    var icon = $('.desk-icon[data-app="echoes"]');
    if (icon) icon.classList.toggle("drop-target", !!active);
    var win = openWindows.echoes;
    if (win) win.el.classList.toggle("drop-target", !!active);
  };

  /* Notes rows dragged out of the Notes app land here (shell drop contract) */
  doc.addEventListener("pointerup", function (ev) {
    var ghostNode = $(".notes-row-ghost.dragging");
    if (!ghostNode) return;
    var id = ghostNode.getAttribute("data-id");
    var over = echoesDropTarget(ev.clientX, ev.clientY);
    if (over && id && window.sbNotesStore) {
      if (window.sbFlyToEchoes) { try { window.sbFlyToEchoes(ghostNode); } catch (e) { } }
      window.sbNotesStore.softDelete(id);
      window.showToast(tr("toast.toEchoes", { app: appTitle("echoes") }), tr("toast.toEchoesNote"), ICONS.note);
    }
    window.sbEchoesHighlight(false);
  }, true);

  /* ------------------------------------- hover-reveal quick inputs (§4.2) */
  var CAPSULES = {
    search: "Seek anything…",
    mail: "Write to…",
    messenger: "Quick message…",
    notes: "New scribble…",
    settings: "Jump to a setting…",
    files: "Find a file…",
    echoes: "Search echoes to restore…"
  };

  function wireIconCapsule(node, id) {
    if (!CAPSULES[id]) return;
    var capsule = null, hideTimer = null;

    function ensure() {
      if (capsule) return capsule;
      capsule = doc.createElement("form");
      capsule.method = "post";
      capsule.className = "icon-capsule";
      capsule.innerHTML = '<input type="text" autocomplete="off" placeholder="' + escapeHtml(CAPSULES[id]) + '" aria-label="' + escapeHtml(CAPSULES[id]) + '" />';
      capsule.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var input = capsule.querySelector("input");
        runCapsule(id, input.value.trim());
        input.value = "";
        hide(true);
      });
      capsule.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") { ev.stopPropagation(); hide(true); }
      });
      capsule.addEventListener("pointerenter", function () { if (hideTimer) clearTimeout(hideTimer); });
      capsule.addEventListener("pointerleave", scheduleHide);
      node.appendChild(capsule);
      return capsule;
    }
    function show() {
      if (isTouch()) return;
      ensure();
      node.classList.add("capsule-open");
      var input = capsule.querySelector("input");
      setTimeout(function () { try { input.focus(); } catch (e) { /* ignore */ } }, 40);
    }
    function hide(force) {
      node.classList.remove("capsule-open");
      if (force && capsule) { var i = capsule.querySelector("input"); if (i) i.blur(); }
    }
    function scheduleHide() {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { hide(false); }, 260);
    }
    node.addEventListener("pointerleave", scheduleHide);
    node._sbCapsuleShow = show;
  }

  window.sbSeekReveal = function () {
    var node = $('.desk-icon[data-app="search"]');
    if (node && node._sbCapsuleShow) { node._sbCapsuleShow(); return true; }
    if (window.openCmdk) { window.openCmdk(""); return true; }
    return false;
  };

  function afterOpen(id, fn) {
    toggleApp(id);
    setTimeout(function () { try { fn(openWindows[id]); } catch (e) { if (window.console) console.error(e); } }, 260);
  }

  function runCapsule(id, text) {
    if (id === "search") { if (window.openCmdk) window.openCmdk(text); return; }
    if (id === "mail") {
      afterOpen("mail", function (win) {
        if (!win) return;
        var btn = win.el.querySelector("#mailCompose");
        if (btn) btn.click();
        setTimeout(function () {
          var to = win.el.querySelector("#composeTo");
          if (to && text) { to.value = text; to.dispatchEvent(new Event("input", { bubbles: true })); }
        }, 120);
      });
      return;
    }
    if (id === "messenger") {
      afterOpen("messenger", function (win) {
        if (!win || !text) return;
        var input = win.el.querySelector("#msgrInput");
        if (!input) return;
        input.value = text;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      });
      return;
    }
    if (id === "notes") {
      afterOpen("notes", function (win) {
        if (!win) return;
        var add = win.el.querySelector("#notesAdd");
        if (add) add.click();
        setTimeout(function () {
          var t = win.el.querySelector("#noteTitleInput");
          if (t && text) { t.value = text; t.dispatchEvent(new Event("input", { bubbles: true })); }
        }, 120);
      });
      return;
    }
    if (id === "settings") {
      afterOpen("settings", function (win) {
        if (!win || !text) return;
        var q = text.toLowerCase();
        var hit = $$("[data-section]", win.el).filter(function (n) {
          return (n.textContent || "").toLowerCase().indexOf(q) !== -1 || (n.getAttribute("data-section") || "").indexOf(q) !== -1;
        })[0];
        if (hit) hit.click();
      });
      return;
    }
    if (id === "files") {
      afterOpen("files", function (win) {
        if (!win || !text || !window.sbFilesSearch || !window.sbFilesOpenResult) return;
        var hits = window.sbFilesSearch(text) || [];
        if (hits.length) window.sbFilesOpenResult(win, hits[0]);
      });
      return;
    }
    if (id === "echoes") {
      toggleApp("echoes");
      if (!text || !window.sbNotesStore) return;
      var q = text.toLowerCase();
      var hit = window.sbNotesStore.loadDeleted().filter(function (n) { return String(n.text || "").toLowerCase().indexOf(q) !== -1; })[0];
      if (hit) {
        window.sbNotesStore.restore(hit.id);
        window.showToast(tr("toast.restored"), tr("toast.restoredBody"), ICONS.note);
        renderApp("echoes");
      }
    }
  }

  /* ================================================= Exposé (bare `e`) §3.4 */
  var exposeOn = false;
  function toggleExpose(force) {
    var layerEl = $("#sbExpose");
    if (!layerEl) return false;
    var want = (force === undefined) ? !exposeOn : !!force;
    if (want === exposeOn) return exposeOn;
    exposeOn = want;
    layerEl.hidden = !want;
    layerEl.innerHTML = "";
    root.classList.toggle("expose-on", want);
    if (!want) return exposeOn;
    var ids = openOrder.filter(function (id) { return openWindows[id]; });
    if (!ids.length) {
      layerEl.innerHTML = '<p class="expose-empty">' + escapeHtml(tr("win.noneOpen")) + "</p>";
      return exposeOn;
    }
    var grid = doc.createElement("div");
    grid.className = "expose-grid";
    ids.forEach(function (id) {
      var def = apps[id] || {};
      var card = doc.createElement("button");
      card.type = "button";
      card.className = "expose-card";
      card.innerHTML = '<span class="expose-tile">' + appIconMarkup(id) + "</span>" +
        '<span class="expose-name">' + escapeHtml(appTitle(id)) + "</span>";
      card.addEventListener("click", function () { toggleExpose(false); toggleApp(id); });
      grid.appendChild(card);
    });
    layerEl.appendChild(grid);
    layerEl.addEventListener("click", function (ev) { if (ev.target === layerEl) toggleExpose(false); }, { once: true });
    return exposeOn;
  }
  window.sbToggleExpose = toggleExpose;
  window.sbExposeOpen = function () { return exposeOn; };

  /* ===================================================== Escape priority §3.1 */
  window.sbEmptyDesktopSkipSelector =
    ".window, #topbar, #dock, #sbCmdk, .panel-overlay, #sbControlCenter, .sticky-note, .desk-icon, .sb-widget, #sbCtxMenu, #sbFab, #toastLayer, #sbLogin, #sbCurtain, #sbExpose, .note-invite";

  doc.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    /* single target, in priority order */
    /* Открытый вопрос (D-335) отвечает на Escape сам — отказом; окно под
       ним не закрывается: человек отказался от вопроса, а не от комнаты. */
    if (askOpen) return;
    if (window.sbPaletteIsOpen && window.sbPaletteIsOpen()) { ev.preventDefault(); window.sbClosePalette(); return; }
    if (window.sbAnyPanelOpen && window.sbAnyPanelOpen()) { ev.preventDefault(); if (window.sbCloseAllPanels) window.sbCloseAllPanels(); return; }
    if (anyFullscreen()) { ev.preventDefault(); exitFullscreen(); return; }
    if (exposeOn) { ev.preventDefault(); toggleExpose(false); return; }
    if (window.sbContextMenuOpen && window.sbContextMenuOpen()) { ev.preventDefault(); window.sbCloseContextMenu(); return; }
    if (window.sbControlCenterOpen && window.sbControlCenterOpen()) { ev.preventDefault(); window.sbCloseControlCenter(); return; }
    /* приглашение к заметке — одно Esc на одно дело: дальше событие не идёт (на столе инструментов они остаются открытыми,
       выбранный инструмент и часы — на месте) */
    if (window.sbNoteInviteOpen && window.sbNoteInviteOpen()) { ev.preventDefault(); ev.stopImmediatePropagation(); window.sbCloseNoteInvite(); return; }
    var ae = doc.activeElement;
    if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.isContentEditable)) return;
    if (focusedId && openWindows[focusedId]) { ev.preventDefault(); closeWindow(focusedId); }
  }, true);

  function typingTarget(ev) {
    var t = ev.target;
    if (!t) return false;
    return t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable;
  }
  window.sbBareKeyOk = function (ev) {
    if (typingTarget(ev)) return false;
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey) return false;
    if (window.sbAnyPanelOpen && window.sbAnyPanelOpen()) return false;
    return true;
  };

  doc.addEventListener("keydown", function (ev) {
    /* app-launch shortcuts: Ctrl or Cmd, never Alt */
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey) {
      var k = String(ev.key || "").toLowerCase();
      var hitId = null;
      Object.keys(window.sbAppShortcuts).forEach(function (id) {
        if (window.sbAppShortcuts[id].key === k) hitId = id;
      });
      if (hitId && apps[hitId]) { ev.preventDefault(); toggleApp(hitId); return; }
    }
    if (!window.sbBareKeyOk(ev)) return;
    if (ev.key === "e") { ev.preventDefault(); toggleExpose(); }
  });

  /* click outside any window/dock/topbar/palette unfocuses windows */
  doc.addEventListener("pointerdown", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    /* Карточка входа, дверь замка, прощание — не стол: касание по ним не
       снимает фокус с окна, открытого на входе (D-259, снимок основателя:
       «build стало тёмным при входе»). */
    if (t.closest(".window, #dock, #topbar, #sbCmdk, .panel-overlay, #sbControlCenter, #sbCtxMenu, #toastLayer, #sbLogin, #sbVaultGate, #sbFarewell")) return;
    if (focusedId) unfocusAll();
  });

  /* pause decorative motion when the tab is hidden (§13) */
  doc.addEventListener("visibilitychange", function () {
    root.classList.toggle("tab-hidden", doc.visibilityState === "hidden");
  });

  /* ============================================================= boot §2.3/2.4 */
  var bootReady = false;
  /* ЗАГРУЗКА ГОВОРИТ ТО, ЧТО ПРОИСХОДИТ (v47).
   *
   * Здесь стоял список из девяти выдуманных строк — «compile
   * automation.pipeline», «verify integrity ok» — и они печатались по таймеру
   * независимо от того, что делала система. Рядом жил индикатор, который рос
   * на случайную величину и останавливался на девяноста процентах, дожидаясь
   * готовности. Ни строки, ни проценты не измеряли ничего.
   *
   * Для этого проекта такая заставка — не мелочь и не украшение. Весь его
   * смысл в том, чтобы не рассказывать о качестве, а показывать прибор,
   * которым оно измерено. Экран загрузки был единственным местом, где продукт
   * говорил о себе неправду, — и это было первое, что видел человек.
   *
   * Теперь каждая строка — ЗАВЕРШИВШИЙСЯ ШАГ с настоящим числом: сколько
   * приложений зарегистрировалось, сколько записей в данных, за сколько
   * миллисекунд. Шаг, который не удался, остаётся на экране помеченным, а не
   * исчезает. Индикатор двигают выполненные шаги, а не таймер. Занавес
   * поднимается по настоящей готовности рабочего стола.
   *
   * Требование основателя 19.08.2026: «загрузка ОС должна быть настоящей и
   * функциональной». Охраняется tools/os-boot-truth.mjs.
   */
  var BOOT_STEPS = [
    { id: "storage", label: "storage", run: function () {
        var backend = (window.sbDB && typeof window.sbDB.get === "function") ? "sbDB" : "localStorage";
        var n = 0;
        try { for (var i = 0; i < localStorage.length; i++) if (String(localStorage.key(i)).indexOf("sysbaby.") === 0) n++; } catch (e) { n = -1; }
        if (n < 0) throw new Error(tr("boot.storageShut"));
        void backend;
        /* Шифр 09.11.2026 (основатель): число записей человеку не показывается — только «на месте» */
        return tr("boot.storageOk");
      } },
    { id: "session", label: "session", run: function () {
        var name = "";
        try { name = (window.sbDB && window.sbDB.get("sysbaby.user.name")) || ""; } catch (e) { name = ""; }
        /* Шифр 09.11.2026: открытый мир без имени — не «guest»; «гость» — только у входа без слова */
        return name ? name : (window.sbIncognitoActive ? tr("boot.guest") : tr("boot.world"));   /* без «.sys.baby»: аккаунтов с адресом нет (D-594) */
      } },
    { id: "appearance", label: "appearance", run: function () {
        var th = root.getAttribute("data-theme") || "—";
        var acc = window.sbGetCurrentAccent ? window.sbGetCurrentAccent() : null;
        return th + (acc && acc.a1 ? "  ·  " + acc.a1 : "");
      } },
    { id: "apps", label: "apps", run: function () {
        var list = window.sbLaunchableApps ? window.sbLaunchableApps() : [];
        if (!list.length) throw new Error(tr("boot.noApps"));
        return tr("boot.registered", { n: list.length });
      } },
    { id: "data", label: "data", run: function () {
        /* Имена глобальных берутся из самих файлов данных, а не из памяти:
           первая версия этого шага спрашивала SYSBABY_PORTFOLIO, которого в
           проекте нет, — и честно покраснела на первом же прогоне. Ошибка
           стоила минуты и доказала, что шаг измеряет, а не рассказывает.
           С D-354 (03.10.2026) данных работ в ОС нет — работы временно сняты
           с витрины; шаг меряет то, что осталось: данные цен. Без них шаг
           падает, а не рассказывает. */
        if (typeof window.sbPricingBand !== "function") throw new Error(tr("boot.priceNo"));
        return tr("boot.priceOk");
      } }
  ];

  /* Наружу — чтобы приборы читали ТО ЖЕ, что видел человек. */
  window.sbBoot = { steps: [], ok: null, ms: 0, startedAt: 0 };
  var GLYPHS = "0123456789abcdef/<>{}[]()=+-_:.|";
  var CELLS = 41;   /* по длине фразы занавеса: ни одна буква не срезана (было 35) */
  /* ── ЗАНАВЕС ГОВОРИТ ГОЛОСОМ СИСТЕМЫ, НЕ ВИТРИНЫ (v47.1) ────────────────
     Основатель: «слоган built around your business должен быть только в
     приложении build». До этого занавес загрузки собирал из шума две фразы
     витрины — «building automated business for you» и «built around your
     business» — и вторая ещё оставалась лежать на столе водяным знаком.
     Это голос ПРОДАВЦА в комнате, которая принадлежит пользователю: ОС
     пользовательская (D-054), и её единственная фраза — её собственная,
     та же, что на входе (D-052). Фразы витрины живут в приложении build —
     его шапка и так начинается со строки «Building Automated Business for
     You». Водяной знак на столе снят вовсе, не переписан: столу не нужна
     подпись, стол и есть система. */
  var SENTENCE_1 = "only you and your system, baby";
  /* Шифр 09.11.2026, решение основателя: слоган на занавесе — слово в слово тот, что в воротах (.vg-claim), на всех
     языках одинаковый (не переводится, как и там; D-1433 подтвердил: фирменная фраза всегда по-английски). Строка входа и прощание (sbLoginLine) — прежние. */
  var CURTAIN_LINE = "only you and your encrypted system, baby.";
  /* D-1735 (основатель 18.12.2026: «в воротах Business Home обязательно другой слоган: Your system is your baby»): слоган ворот и
     занавеса — данные издания (spec/data/os-editions.json editions.<издание>.claim, window.SB_EDITION.claim из core/edition.js).
     Personal издания не грузит — у него прежняя строка, слово в слово. */
  function gateClaim() { return (window.SB_EDITION && window.SB_EDITION.claim) || CURTAIN_LINE; }
  /* ── СТРОКА ВХОДА И ПРОЩАНИЕ СПРАШИВАЮТСЯ У СУНДУКА (D-255) ─────────────
     Подаренное слово кончается именем человека, а не «baby». Пока не
     подарено — фраза прежняя, слово в слово. Занавес (ячейки выше) фразу не
     меняет: там она — знак системы, а не обращение. */
  window.sbLoginLine = function () {
    var w = "";
    try { w = window.sbChest && window.sbChest.word ? window.sbChest.word("tagline") : ""; } catch (e) { w = ""; }
    return w || SENTENCE_1;
  };
  window.sbFarewellLine = function () {
    var w = "";
    try { w = window.sbChest && window.sbChest.word ? window.sbChest.word("farewell") : ""; } catch (e) { w = ""; }
    /* D-1433 (основатель 25.11.2026): фирменное прощание — всегда по-английски, строчными, шрифтом интерфейса */
    return w || "locked. only you can open this system, baby.";
  };

  function padCenter(text) {
    var t = String(text).slice(0, CELLS);
    var left = Math.floor((CELLS - t.length) / 2);
    return new Array(left + 1).join(" ") + t + new Array(CELLS - t.length - left + 1).join(" ");
  }

  function revealStep(cls, delayMs) {
    setTimeout(function () { root.classList.add(cls); }, delayMs);
  }

  function startReveal() {
    revealStep("rv-topbar", 380);
    revealStep("rv-scene", 540);
    revealStep("rv-widgets", 640);
    setTimeout(function () {
      root.classList.add("rv-icons");
      buildIcons();
      layoutIcons();
      requestAnimationFrame(function () { requestAnimationFrame(layoutIcons); });
      bootReady = true;
      doc.dispatchEvent(new CustomEvent("sysbaby:desktop-ready"));
      if (window.sbGetControlToggle("autohide") && !isTouch()) { dockArmed = true; armDockHide(); }
    }, 720);
    setTimeout(function () {
      var n = 0;
      if (typeof window.sbMailUnreadCount === "function") {
        try { n = num(window.sbMailUnreadCount(), 0); } catch (e) { n = 0; }
      }
      window.setMailBadge(n);
      if (n > 0) window.showToast("Mail", n + " new message" + (n === 1 ? "" : "s") + " waiting", ICONS.mail, false, "", "event");
    }, 2600);
  }

  function systemReadyPromise() {
    return new Promise(function (resolve) {
      var done = false;
      var finish = function () { if (!done) { done = true; resolve(); } };
      var afterLoad = function () {
        var fonts = (doc.fonts && doc.fonts.ready) ? doc.fonts.ready : Promise.resolve();
        fonts.then(function () {
          var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 40); };
          idle(function () { idle(finish); });
        }, finish);
      };
      if (doc.readyState === "complete") afterLoad();
      else window.addEventListener("load", afterLoad);
      setTimeout(finish, 8000);            /* hard cap */
    });
  }

  /* Шаги идут по одному, каждый следующий — в отдельном кадре: так строка
     успевает появиться на экране, а не все разом в конце. */
  function runBootEngine() {
    var bar = $("#bootBar"), status = $("#bootStatus");
    var total = BOOT_STEPS.length + 1;          /* +1 — сам рабочий стол */
    var t0 = now();
    window.sbBoot = { steps: [], ok: null, ms: 0, startedAt: t0 };

    function record(id, ok, detail, ms) {
      var step = { id: id, ok: ok, detail: String(detail), ms: Math.round(ms) };
      window.sbBoot.steps.push(step);
      doc.dispatchEvent(new CustomEvent("sysbaby:boot-step", { detail: step }));
      if (bar) bar.style.width = Math.min(100, Math.round((window.sbBoot.steps.length / total) * 100)) + "%";
      if (status) status.textContent = ok ? id : (id + " — не удалось");
      return step;
    }

    var i = 0;
    function next() {
      if (i >= BOOT_STEPS.length) { finish(); return; }
      var st = BOOT_STEPS[i++];
      var s0 = now();
      try { record(st.id, true, st.run(), now() - s0); }
      catch (err) { record(st.id, false, (err && err.message) || tr("boot.failed"), now() - s0); }
      requestAnimationFrame(next);
    }

    function finish() {
      /* Рабочий стол — последний шаг, и он ЖДЁТ настоящего события, а не
         таймера: прежний индикатор доходил до ста и вызывал показ сам. */
      doc.addEventListener("sysbaby:desktop-ready", function () {
        record("desktop", true, tr("boot.ready"), now() - t0);
        window.sbBoot.ms = Math.round(now() - t0);
        window.sbBoot.ok = window.sbBoot.steps.every(function (x) { return x.ok; });
        if (status) status.textContent = window.sbBoot.ok ? "готово · " + window.sbBoot.ms + " мс" : "готово, но не всё";
        doc.dispatchEvent(new CustomEvent("sysbaby:boot-complete", { detail: window.sbBoot }));
      }, { once: true });
      startReveal();
    }

    requestAnimationFrame(next);
  }

  /* ── ЗАМОК СПРАШИВАЮТ ДО ЗАНАВЕСА (D-161) ────────────────────────────────
     Экран замка стоит ПЕРЕД занавесом, а не после: занавес — это уже показ
     системы, и открывать его человеку, который ещё не назвал пароль, значило
     бы показать ему пустой дом и заставить гадать, куда делись его слова.
     Экран говорит ровно то, что происходит, и ровно то, чего не будет:
     восстановления нет. Ошибся — говорим об этом и остаёмся на месте, ничего
     не портя: замок не имеет права наказывать за опечатку. */
  /* Экран замка говорит на языке, который берётся у САМОГО БРАУЗЕРА: язык
     системы теперь тоже заперт (D-164), и спрашивать его до пароля неоткуда.
     Настройка браузера — не сведения о человеке: её видно любому сайту. */
  /* ── ЯЗЫК ДВЕРИ НА ЭТОТ ВХОД (D-288) ─────────────────────────────────
     Основатель: «нужен самый безопасный и концептуальный вариант». Дверь
     говорит на языке устройства — это знает любой сайт, нового о человеке
     в этом нет. Кому язык устройства не свой, выбирает другой прямо у двери,
     и выбор живёт ТОЛЬКО В ПАМЯТИ ЭТОЙ СТРАНИЦЫ: ни в localStorage, ни в
     sessionStorage, ни в адресе. Записать его открыто значило бы оставить
     на диске запертой системы строку о том, кто за дверью. После двери
     система говорит на своём языке — он лежит под замком.
     Охраняется tools/door-language-check.mjs. */
  var gatePick = null;
  function gateLang() {
    if (gatePick) return gatePick;
    try {
      var l = String((navigator.languages && navigator.languages[0]) || navigator.language || "en").toLowerCase();
      if (l.indexOf("ru") === 0) return "ru";
      if (l.indexOf("et") === 0 || l.indexOf("ee") === 0) return "ee";
    } catch (e) { /* ignore */ }
    return "en";
  }
  /* ── СИСТЕМА БЕЗ СВОЕГО СЛОВА О ЯЗЫКЕ ГОВОРИТ НА ЯЗЫКЕ ДВЕРИ ─────────────
     (D-327 для новой системы; D-334 — и для тревожной.) Тревожная система
     рождается пустой, и после открытия вторым словом падала на английский,
     хотя дверь и главная говорили по-русски: смена языка ровно после
     «другого» слова выдавала её. Язык главной лежит в её ячейке, и
     тревожная его не читает — поэтому берётся язык двери, как у любой новой
     системы. Своё слово о языке, если оно есть, не трогается.
     Охраняется tools/duress-language-check.mjs. */
  function adoptDoorLangIfNone() {
    var own = null;
    try { own = localStorage.getItem("sysbaby.i18n.lang"); } catch (e) { own = null; }
    if (own || typeof window.sbSetLang !== "function") return;
    window.sbSetLang(gateLang());
  }
  /* Язык двери — и для добавок издания у двери (core/gate-exit.js, D-1829): они говорят тем же языком, что дверь. */
  window.sbGateLang = gateLang;
  function gateText(key) {
    if (typeof window.sbTIn === "function") {
      try { return window.sbTIn(gateLang(), key); } catch (e) { /* ignore */ }
    }
    return tr(key);
  }

  var IRIS_SVG = '<svg viewBox="0 0 200 200" aria-hidden="true"><defs><mask id="vgAperture" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><rect x="0" y="0" width="200" height="200" fill="#000"/><circle cx="100" cy="100" r="96" fill="#fff"/><polygon class="vgi-hole" points="188.0,100.0 144.0,176.2 56.0,176.2 12.0,100.0 56.0,23.8 144.0,23.8" fill="#000"/></mask></defs><circle class="vgi-glow" cx="100" cy="100" r="74"/><g mask="url(#vgAperture)"><circle class="vgi-disc" cx="100" cy="100" r="96"/><g class="vgi-seams"><line x1="145.0" y1="126.0" x2="184.0" y2="148.5"/><line x1="100.0" y1="152.0" x2="100.0" y2="197.0"/><line x1="55.0" y1="126.0" x2="16.0" y2="148.5"/><line x1="55.0" y1="74.0" x2="16.0" y2="51.5"/><line x1="100.0" y1="48.0" x2="100.0" y2="3.0"/><line x1="145.0" y1="74.0" x2="184.0" y2="51.5"/></g></g><circle class="vgi-rim" cx="100" cy="100" r="97"/></svg>';
  /* Ряд языков у двери: только те, на которых система говорит сама
     (у неполных — витрина, а не система), подписаны на себе самих. */
  function gateLangRow() {
    var langs = [];
    try { langs = (window.sbLangs ? window.sbLangs() : []).filter(function (l) { return !l.partial; }); } catch (e) { langs = []; }
    if (langs.length < 2) return "";
    var cur = gateLang();
    /* 42c (основатель: «42 да», «Всё утверждаю», 30.11.2026): у ворот — слово языка, под ним по касанию — список с вертикальным
       швом; выбранное — молочная точка на шве. Выбор живёт только в памяти страницы, как прежде (gatePick). */
    var curL = langs.filter(function (l) { return l.code === cur; })[0] || langs[0];
    /* D-1606-GATE-LANG-LIKE-BUILD (основатель 08.12.2026: «Выбор языка в воротах операционной системы должен быть точно такой же,
       как и в build. А в операционной системе, наверное, не трогай.»): у ворот — пилюля витрины 1:1 (index.php #langNow .b2-lang-now):
       тонкий глобус + код текущего языка (ET · EN · RU · FI), имя для чтеца — в aria-label; под ней — меню #langs .b2-lang-menu:
       role="menu", строки role="menuitemradio" с aria-checked, выбранная — 600 и молочная точка на шве. Языки — прежние, ворот
       (OS_LANGS, без грузинского: в ОС он придёт позже). Шапку ОС после входа (#sbLangs / .tb-lang-now) это не трогает. */
    var lbl = gateText("aria.langs");
    return '<div class="vg-langs" role="group" aria-label="' + escapeHtml(lbl) + '" data-gk-aria="aria.langs">' +
      '<button type="button" class="vg-lang-now" aria-haspopup="menu" aria-expanded="false" aria-controls="sbVaultLangs" title="' + escapeHtml(lbl + ": " + curL.label) + '" aria-label="' + escapeHtml(lbl + ": " + curL.label) + '" lang="' + escapeHtml(cur === "ee" ? "et" : cur) + '">' + gateLangFace(cur) + '</button>' +
      '<div class="vg-lang-menu" id="sbVaultLangs" role="menu" aria-label="' + escapeHtml(lbl) + '" data-gk-aria="aria.langs">' +
      langs.map(function (l) {
        return '<button type="button" class="vg-lang' + (l.code === cur ? " on" : "") + '" data-gate-lang="' + escapeHtml(l.code) + '" lang="' + escapeHtml(l.code === "ee" ? "et" : l.code) + '" role="menuitemradio" aria-checked="' + (l.code === cur ? "true" : "false") + '" title="' + escapeHtml(l.label) + '"><span class="vg-lang-t">' + escapeHtml(l.name || l.show) + "</span></button>";
      }).join("") + "</div></div>";
  }
  /* Лицо пилюли — как b2PaintLangNow в index.php: глобус залитыми кольцами (не обводкой) и код языка; оба aria-hidden. */
  var GATE_LANG_CODE = { ee: "ET", en: "EN", ru: "RU", fi: "FI", ka: "KA" };
  function gateLangFace(code) {
    return '<svg class="vg-globe" viewBox="0 0 16 16" aria-hidden="true"><g fill="currentColor" fill-rule="evenodd">' +
      '<path d="M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13Zm0 1.1a5.4 5.4 0 1 1 0 10.8a5.4 5.4 0 1 1 0-10.8Z"/>' +
      '<path d="M8 1.5a2.8 6.5 0 1 0 0 13a2.8 6.5 0 1 0 0-13Zm0 1.05a1.75 5.45 0 1 1 0 10.9a1.75 5.45 0 1 1 0-10.9Z"/>' +
      '<rect x="2" y="5.45" width="12" height="1.1"/><rect x="2" y="9.45" width="12" height="1.1"/></g></svg>' +
      /* ОТКАТ: код языка без строки в GATE_LANG_CODE рисуется «EN» — как b2PaintLangNow витрины; полное имя языка всё равно стоит в aria-label и title */
      '<span class="vg-lang-code" aria-hidden="true">' + (GATE_LANG_CODE[code] || "EN") + "</span>";
  }
  /* Центровка внутри пилюли — как centreTopbar витрины: код — по чернилам заглавных («RU»), глобус — по своей рамке. */
  var gateLangCv = null;
  function gateLangCentre(root) {
    $$(".vg-lang-now", root).forEach(function (b) {
      var c = b.querySelector(".vg-lang-code"), g = b.querySelector(".vg-globe");
      if (!b.offsetWidth || !c) return;
      c.style.translate = ""; if (g) g.style.translate = "";
      var box = function (n) { var r = n.getBoundingClientRect(); return (r.top + r.bottom) / 2; };
      var mid = box(b);
      try {
        var cs = getComputedStyle(c), mk = document.createElement("i");
        mk.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline;margin:0;padding:0;border:0";
        c.appendChild(mk); var base = mk.getBoundingClientRect().top; c.removeChild(mk);
        var fs = parseFloat(cs.fontSize) || 12;
        gateLangCv = gateLangCv || document.createElement("canvas").getContext("2d");
        gateLangCv.font = cs.fontStyle + " " + cs.fontWeight + " " + (fs * 100) + "px " + cs.fontFamily;
        var m = gateLangCv.measureText("RU"), dy = mid - (base + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 200);
        if (Math.abs(dy) > 0.05) c.style.translate = "0 " + dy.toFixed(2) + "px";
      } catch (e) { /* без холста — по метрикам шрифта */ }
      if (g) { var gd = mid - box(g); if (Math.abs(gd) > 0.05) g.style.translate = "0 " + gd.toFixed(2) + "px"; }
    });
  }
  /* Открыть / закрыть меню языка у ворот — как b2LangMenu витрины (класс .open на ряду: его ждут законы ворот). */
  function gateLangMenu(row, open) {
    if (!row) return;
    row.classList.toggle("open", !!open);
    var nb = row.querySelector(".vg-lang-now"); if (nb) nb.setAttribute("aria-expanded", open ? "true" : "false");
  }
  /* Выбор двери у двери (D-581, D-587): Собор · Порог · Шифр — те, чьи сцены
     пришли (нужно хотя бы две). Кнопки подписаны словами двери и меняют
     только сцену. */
  var GATE_DOORS = ["sobor", "porog", "shifr"];
  /* ── КАКАЯ ДВЕРЬ ВАША? (D-607) ─────────────────────────────────────────
     Основатель 04.11.2026: «если переключателя нету, а ворота другие, значит,
     за воротами точно кто-то живёт». Переключатель стоит у ВСЕХ одинаково —
     тихой ссылкой в строке ссылок двери; по касанию раскрывается ряд дверей и
     одна строка: посмотреть можно любую, насовсем дверь меняется в
     «Настройках». Касание двери здесь только показывает её — на диск не
     ложится ничего. Стережёт tools/door-switch-check.mjs. */
  function gateDoorsHave() {
    var D = window.sbScenes;
    if (!D || !D.has) return [];
    return GATE_DOORS.filter(function (n) { return D.has(n); });
  }
  function gateDoorRow() {
    var have = gateDoorsHave();
    if (have.length < 2) return "";
    return '<div class="vg-doors" id="sbVaultDoors" role="group" aria-label="' + escapeHtml(gateText("lock.door")) + '" data-gk-aria="lock.door" hidden>' +
      have.map(function (n) {
        return '<button type="button" class="vg-door" data-gate-door="' + n + '" data-gk="lock.door.' + n + '" aria-pressed="false">' + escapeHtml(gateText("lock.door." + n)) + "</button>";
      }).join('<span class="vg-door-dot" aria-hidden="true">·</span>') +
      '<p class="vg-doors-note" data-gk="lock.doors.note">' + escapeHtml(gateText("lock.doors.note")) + "</p>" +
      "</div>";
  }
  /* ── ДВЕРЬ НАСОВСЕМ — В «НАСТРОЙКАХ» (D-607; было «Запомнить дверь», D-587) ──
     Шифр — дверь по умолчанию, она не помнится. Собор или Свет ложится на
     диск одной открытой записью sysbaby.door (замок называет её среди
     незапираемых, VAULT_NEVER) — только из «Настроек», после честного
     предупреждения. Ворота эту запись только читают; у хозяина сцен хранилища
     нет (door-truth-check) — он слышит только prefer(имя). */
  var DOOR_KEY = "sysbaby.door", DOOR_DEFAULT = "shifr";
  /* ── СОБОР И СВЕТ ВРЕМЕННО СНЯТЫ · D-739 ─────────────────────────────────
     Основатель 11.11.2026: «Шифр идеально, Собор сломан, Свет тормозит».
     Их сцены страница не грузит (index.html), выбора двери нет ни у ворот
     (ряд строится только из пришедших сцен — их одна), ни в «Настройках».
     Сохранённый «собор»/«свет» НЕ стирается: дверь его просто не слышит и
     встречает Шифром; когда двери вернутся, человек получит свою. Поставить
     снятую дверь нельзя. Стережёт tools/gate-shifr-only-check.mjs. */
  var SCENES_RETIRED = { sobor: "D-739", porog: "D-739" };
  function doorStored() {
    var v = null;
    try { v = localStorage.getItem(DOOR_KEY); } catch (e) { v = null; }
    return (v === "sobor" || v === "porog") && !SCENES_RETIRED[v] ? v : null;
  }
  function doorSet(name) {
    if (SCENES_RETIRED[name]) return false;
    try {
      if (name === "sobor" || name === "porog") localStorage.setItem(DOOR_KEY, name);
      /* Шифр стирает запись — но не сохранённую снятую дверь (D-739): её не трогаем. */
      else if (name === DOOR_DEFAULT) { var was = localStorage.getItem(DOOR_KEY); if (!SCENES_RETIRED[was]) localStorage.removeItem(DOOR_KEY); }
      else return false;
    } catch (e) { return false; }
    return true;
  }
  /* «Настройки» говорят с дверью событием оболочки, а не именем на window
     (two-doors-check: на window нет ничего про двери). Спрашивающий кладёт в
     detail { set: имя или "" } и синхронно получает ответ в том же detail:
     def, doors, now и ok, если просил поставить. */
  doc.addEventListener("sysbaby:door-choice", function (e) {
    var d = e && e.detail;
    if (!d || typeof d !== "object") return;
    if (d.set) d.ok = doorSet(d.set);
    var h = gateDoorsHave();
    d.def = DOOR_DEFAULT;
    d.doors = (h.length ? h : GATE_DOORS.slice()).filter(function (n) { return !SCENES_RETIRED[n]; });
    d.now = doorStored() || DOOR_DEFAULT;
    d.answered = true;
  });
  function gateResay(gate) {
    $$("[data-gk]", gate).forEach(function (el) {
      var v = gateText(el.getAttribute("data-gk"));
      if (el.hasAttribute("data-gk-n")) v = v.replace("{n}", el.getAttribute("data-gk-n"));
      if (el.hasAttribute("data-gk-mb")) v = v.replace("{mb}", el.getAttribute("data-gk-mb"));
      el.textContent = v;
    });
    $$("[data-gk-ph]", gate).forEach(function (el) { el.setAttribute("placeholder", gateText(el.getAttribute("data-gk-ph"))); });
    $$("[data-gk-aria]", gate).forEach(function (el) { el.setAttribute("aria-label", gateText(el.getAttribute("data-gk-aria"))); });
    var cur = gateLang();
    $$("[data-gate-lang]", gate).forEach(function (b) {
      var on = b.getAttribute("data-gate-lang") === cur;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    $$(".vg-langs", gate).forEach(function (row) {
      var onB = row.querySelector('[data-gate-lang="' + cur + '"]'), w = row.querySelector(".vg-lang-word"), nb = row.querySelector(".vg-lang-now");
      if (w) w.textContent = gateText("aria.langs");
      /* D-1606: на пилюле — глобус и код выбранного языка (как у витрины), полное имя — в aria-label и title */
      if (nb && !w) { nb.innerHTML = gateLangFace(cur); nb.setAttribute("lang", cur === "ee" ? "et" : cur); }
      if (nb && onB) { var full = gateText("aria.langs") + ": " + (onB.getAttribute("title") || onB.textContent); nb.setAttribute("aria-label", full); nb.setAttribute("title", full); }
      if (nb && !w) gateLangCentre(row);
    });
    try { gate.setAttribute("lang", cur === "ee" ? "et" : cur); } catch (e) { /* ignore */ }
  }
  function runVaultGate(onDone) {
    /* Обрыв питания сразу после замка ведёт к двери, а не в открытую
       систему (Г8): это решается до вопроса «заперто ли». Запись замка
       восстановлена — страница поднимается заново, уже запертой: ни один
       модуль не держит в памяти открытых записей до замка. */
    var heal = window.sbVault && window.sbVault.crashHeal ? window.sbVault.crashHeal().then(null, function () { return false; }) : Promise.resolve(false);
    heal.then(function (kind) {
      if (kind === "orphan") { window.location.reload(); return; }
      /* Лечить есть что, а лечит другая вкладка: система не поднимается
         открытой поверх обрыва — занавес стоит, пока запись замка не ляжет
         или право писателя не освободится; затем страница поднимается
         заново (финальный разбор H1, п. 1). */
      if (kind === "frozen" || kind === "frozen-room") {
        var wait = window.sbVault && window.sbVault.crashWait ? window.sbVault.crashWait(kind === "frozen-room") : new Promise(function () { /* ждать нечем — занавес стоит */ });
        wait.then(function () { window.location.reload(); });
        return;
      }
      gateIfLocked(onDone);
    });
  }
  function gateIfLocked(onDone) {
    /* ДВЕРЬ У ВСЕХ (D-588): устройство без мира тоже встречает дверью —
       тот же экран, что у запертого. wireLogin ставит __sbOpenDoor, когда
       замок здесь возможен, а сеанса нет. */
    if (window.__sbOpenDoor === true && window.sbVault && window.sbVault.available() && !window.sbVault.isLocked()) { buildVaultGate(onDone, true); return; }
    if (!window.sbVault || !window.sbVault.isLocked() || !window.sbVault.available()) { onDone(); return; }
    /* Что спросить — по носителю, прочитанному до двери (Г5): копия в записи
       замка может отстать от него после обрыва питания. */
    var ready = window.sbVault.requirements ? window.sbVault.requirements().then(null, function () { return null; }) : Promise.resolve(null);
    ready.then(function () { buildVaultGate(onDone); });
  }
  function buildVaultGate(onDone, fresh) {
    var needsKey = false;
    try { needsKey = !!(window.sbVault.secondKey && window.sbVault.secondKey().on); } catch (e) { needsKey = false; }
    var gate = doc.createElement("div");
    gate.id = "sbVaultGate";
    gate.setAttribute("role", "dialog");
    gate.setAttribute("aria-modal", "true");
    gate.classList.add("vg-shut");
    /* Дверь со сценой — одна картина (D-582): детали собраны на линии слова,
       которую называет сцена. Класс ставится до первой отрисовки поля
       носителя: оно сразу ложится тонкой полосой у нижнего края. */
    if (window.sbScenes && window.sbScenes.has && (window.sbScenes.has("sobor") || window.sbScenes.has("porog") || window.sbScenes.has("shifr"))) gate.classList.add("vg-has-scene");
    /* ── ЗА ДИАФРАГМОЙ — НАСТОЯЩЕЕ ПОЛЕ КОНВЕРТОВ (D-216) ──────────────────
       До пароля система не знает о своих записях НИЧЕГО, кроме того, что они
       лежат и сколько их. Ровно это и рисуется: каждая плитка — настоящий
       кусок носителя (или прежний конверт) с этого диска, её лицо выведено
       из его байтов. Ни одного
       открытого значения здесь нет и быть не может — ключа ещё нет.
       Поле тёмное и почти неразличимое: это не витрина, а правда о том, где
       человек стоит. */
    var sealCount = 0;
    var fieldHtml = "";
    /* ── НОСИТЕЛЬ ЗА ДВЕРЬЮ (D-351) ──────────────────────────────────────────
       С одной дверью записи лежат в носителе фиксированного размера, и дверь
       говорит о нём: сколько мебибайт и сколько плиток — и что ни одна не
       читается. Прежние конверты, если остались, названы как прежде. */
    function sealedLine(n) {
      var C = window.sbCarrier, tiles = C ? C.tiles() : 0;
      if (tiles) {
        var mb = String(Math.round(C.size() / 1048576));
        return '<p class="vg-sealed" data-gk="lock.sealedCarrier" data-gk-n="' + tiles + '" data-gk-mb="' + mb + '">' +
          escapeHtml(gateText("lock.sealedCarrier").replace("{n}", String(tiles)).replace("{mb}", mb)) + "</p>";
      }
      return '<p class="vg-sealed" data-gk="lock.sealed" data-gk-n="' + n + '">' + escapeHtml(gateText("lock.sealed").replace("{n}", String(n))) + "</p>";
    }
    /* ── ПОЛОСЫ НОСИТЕЛЯ У ДВЕРИ НЕТ (D-589, основатель 02.11.2026: «А») ──────
       Дверь одна у всех (D-588): у устройства с миром и без него экран
       одинаковый. Поле печатей и строка «запечатано N» говорили бы, есть ли
       мир, — поэтому их у двери нет ни у кого. Полоса вернётся у всех вместе
       с «Одной дверью», когда носитель будет у каждого с первого входа.
       Правду о носителе говорит окно «Замок» (vault-window-check). */
    fieldHtml = ""; sealCount = 0;

    gate.innerHTML =
      /* ── СЦЕНА ЗА ДВЕРЬЮ (D-581) ──────────────────────────────────────
         Собор или Порог — за всеми деталями двери, во весь экран. Сцена
         молчит для чтеца экрана: она убранство, а не дверь. */
      '<div class="vg-scene" id="sbVaultScene" aria-hidden="true"></div>' +
      fieldHtml +
      '<div class="vg-box">' +
        /* ── ДВЕРЬ — ЭТО ДИАФРАГМА (D-182) ────────────────────────────────
           Тот же прибор, что в полосе размером в шестнадцать точек, здесь во
           весь экран и закрыт. Ни одного слова не нужно, чтобы понять, что
           закрыто и чем открывается. Геометрия честная: шесть лепестков с
           дуговой внешней кромкой, повёрнутые вокруг центра; закрытие — это
           поворот, как у настоящей диафрагмы, а не изменение размера. */
        '<div class="vg-iris" aria-hidden="true">' + IRIS_SVG + "</div>" +
        gateLangRow() +
        '<h1 class="vg-title" data-gk="lock.locked">' + escapeHtml(gateText("lock.locked")) + "</h1>" +
        /* ── ЗАЯВЛЕНИЕ, А НЕ ОПРАВДАНИЕ · решение D-190 ────────────────────
           Основатель, глядя на эту страницу: «на этой странице вместо
           оправдания должно быть заявление — например — only you and your
           encrypted system, baby. nothing can leave us». Вторая фраза снята
           (D-602, основатель 04.11.2026): письма уходят через почтальона —
           «nothing can leave us» обещало больше правды.
           ЗДЕСЬ СТОЯЛ АБЗАЦ, ОБЪЯСНЯВШИЙ, ЧТО ИМЕННО ЗАПЕРТО. Объяснение
           верное — и не на своём месте: дверь не оправдывается, дверь
           заявляет. Всё, что надо объяснить, объясняется В ОКНЕ АККАУНТА, где
           замок ставят: там и цена, и шифр, и предупреждение о потерянном
           пароле. Здесь — одна строка, и она правда по построению: наружу
           действительно не уходит ничего.
           Строка НЕ ПЕРЕВОДИТСЯ, как и «only you and your system, baby» на
           входе: это один голос системы, а не подпись к кнопке. D-1433
           (основатель 25.11.2026, уточнение терминов): фирменный слоган —
           всегда по-английски, но в фирменном стиле интерфейса (gate.css). */
        '<input type="password" id="sbVaultPass" autocomplete="current-password" data-gk-ph="lock.ask" data-gk-aria="lock.ask" ' +
          'aria-label="' + escapeHtml(gateText("lock.ask")) + '" placeholder="' + escapeHtml(gateText("lock.ask")) + '">' +
        /* Шифр 09.11.2026, решение основателя (после демо 3): ответ ворот («это слово не открывает») — сразу под полем, над
           «открыть»: экранная клавиатура его не прячет (было — под меню, внизу блока). */
        '<p class="vg-err" id="sbVaultErr" role="alert" hidden></p>' +
        /* ── ВТОРОЙ КЛЮЧ СПРАШИВАЕТСЯ ТАМ ЖЕ, ГДЕ СЛОВО (D-215) ────────────
           Поле появляется только у замка, который его требует. Что такой
           замок есть, видно на диске — и это сказано вслух в окне «Замок»:
           посторонний узнаёт, что нужен файл, и ничего с этим сделать не
           может, потому что ключ без файла не ВЫВОДИТСЯ, а не «не проходит
           проверку». */
        (needsKey
          ? '<label class="vg-key"><span data-gk="lock.key">' + escapeHtml(gateText("lock.key")) + '</span>' +
            '<input type="file" id="sbVaultKey"></label>' +
            '<p class="vg-keynote" data-gk="lock.keyNeed">' + escapeHtml(gateText("lock.keyNeed")) + '</p>'
          : '') +
        /* ── КЛЮЧ УСТРОЙСТВА (D-276; D-703, основатель 10.11.2026): ворота НЕ говорят заранее, что после слова спросят
           устройство — строка выдавала, что за дверью живёт мир (ворота у всех, с миром и без, одни и те же). Устройство
           спрашивается в жесте «открыть» (tryOpen); неверное слово при своём устройстве — закрыто
           (tools/hardware-key-check.mjs). */
        '<button type="button" class="btn primary" id="sbVaultOpen" data-gk="lock.open">' + escapeHtml(gateText("lock.open")) + "</button>" +
        /* ── ЗАБЫТОЕ СЛОВО (D-266) ────────────────────────────────────────
           Кнопка стоит всегда — у замка с кодом и без: дверь, которая
           показывала бы «у этого человека есть код», сама была бы сведением
           о нём. Что код сделает с тревожным словом и вторым ключом, сказано
           ДО нажатия, а не после. */
        /* ── МЕНЮ ДВЕРИ (D-588) — одно у всех: с миром и без. «Сказать первое
           слово» отвечает одинаково на любом устройстве: о мире не говорит
           ни одна строка (основатель 09.11.2026 — прежнее «первое слово уже
           сказано» выдавало, что мир есть). */
        '<nav class="vg-menu" id="sbVaultMenu" aria-label="' + escapeHtml(gateText("lock.menu")) + '" data-gk-aria="lock.menu">' +
          '<button type="button" id="sbVaultFirst" data-gk="lock.menu.first">' + escapeHtml(gateText("lock.menu.first")) + "</button>" +
          '<i class="vg-menu-br" aria-hidden="true"></i>' +
          '<button type="button" id="sbVaultGuest" data-gk="lock.menu.guest">' + escapeHtml(gateText("lock.menu.guest")) + "</button>" +
          '<i class="vg-menu-br" aria-hidden="true"></i>' +
          '<button type="button" class="vg-forgot" id="sbVaultForgot" data-gk="lock.forgot">' + escapeHtml(gateText("lock.forgot")) + "</button>" +
          '<i class="vg-menu-br" aria-hidden="true"></i>' +
          '<button type="button" id="sbVaultAbout" data-gk="lock.menu.about">' + escapeHtml(gateText("lock.menu.about")) + "</button>" +
          (gateDoorsHave().length >= 2 ? '<i class="vg-menu-br" aria-hidden="true"></i>' +
            '<button type="button" id="sbVaultWhich" data-gk="lock.which" aria-controls="sbVaultDoors" aria-expanded="false">' + escapeHtml(gateText("lock.which")) + "</button>" : "") +
        "</nav>" +
        '<div class="vg-spare" id="sbVaultSpare" hidden>' +
          '<p class="vg-keynote" data-gk="lock.codeWhat">' + escapeHtml(gateText("lock.codeWhat")) + "</p>" +
          '<input type="text" id="sbVaultCode" autocomplete="off" autocapitalize="characters" spellcheck="false" data-sb-nolang ' +
            'data-gk-ph="lock.code" data-gk-aria="lock.code" aria-label="' + escapeHtml(gateText("lock.code")) + '" placeholder="' + escapeHtml(gateText("lock.code")) + '">' +
          '<input type="password" id="sbVaultNew" autocomplete="new-password" data-gk-ph="lock.codeNew" data-gk-aria="lock.codeNew" aria-label="' + escapeHtml(gateText("lock.codeNew")) + '" placeholder="' + escapeHtml(gateText("lock.codeNew")) + '">' +
          '<input type="password" id="sbVaultNew2" autocomplete="new-password" data-gk-ph="lock.codeAgain" data-gk-aria="lock.codeAgain" aria-label="' + escapeHtml(gateText("lock.codeAgain")) + '" placeholder="' + escapeHtml(gateText("lock.codeAgain")) + '">' +
          '<p class="vg-err" id="sbVaultRecErr" role="alert" hidden></p>' +
          '<button type="button" class="btn primary" id="sbVaultRecover" data-gk="lock.codeOpen">' + escapeHtml(gateText("lock.codeOpen")) + "</button>" +
        "</div>" +
        /* Заявление стоит под деталями двери (D-582): над линией слова — сцена. */
        '<p class="vg-claim">' + escapeHtml(gateClaim()) + '</p>' +
        /* Строки цены попытки под воротами нет (Шифр 09.11.2026, решение основателя: ворота не отличаются с миром и без). */
        (sealCount ? sealedLine(sealCount) : "") +
        gateDoorRow() +
      "</div>";
    doc.body.appendChild(gate);
    gate.setAttribute("lang", gateLang() === "ee" ? "et" : gateLang());
    gate.addEventListener("click", function (ev) {
      var d = ev.target && ev.target.closest ? ev.target.closest("[data-gate-door]") : null;
      if (d) {
        var dn = d.getAttribute("data-gate-door");
        if (window.sbScenes) window.sbScenes.choose(dn);   /* только показать: насовсем — в «Настройках» (D-607) */
        mountDoor();
        return;
      }
      if (ev.target && ev.target.closest && ev.target.closest("#sbVaultWhich")) {
        var rowEl = gate.querySelector("#sbVaultDoors"), wb = gate.querySelector("#sbVaultWhich");
        if (rowEl) { rowEl.hidden = !rowEl.hidden; if (wb) wb.setAttribute("aria-expanded", rowEl.hidden ? "false" : "true"); }
        placeCluster();
        return;
      }
      /* D-1606: пилюля языка ведёт себя как у витрины (b2WireLangs): касание/мышь — открыть/закрыть без рамки фокуса;
         клавиатура (detail 0) — фокус в список на выбранный язык. */
      var now42 = ev.target && ev.target.closest ? ev.target.closest(".vg-lang-now") : null, row42 = gate.querySelector(".vg-langs");
      if (now42 && row42) {
        var op = !row42.classList.contains("open"); gateLangMenu(row42, op);
        if (ev.detail > 0) { now42.blur(); return; }
        if (op) { var a42 = row42.querySelector(".vg-lang.on") || row42.querySelector(".vg-lang"); if (a42) a42.focus({ preventScroll: true }); }
        return;
      }
      if (row42 && row42.classList.contains("open") && !(ev.target && ev.target.closest && ev.target.closest(".vg-langs"))) gateLangMenu(row42, false);
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-gate-lang]") : null;
      if (!b) return;
      if (row42) { gateLangMenu(row42, false); if (ev.detail === 0) { var m42 = row42.querySelector(".vg-lang-now"); if (m42) m42.focus({ preventScroll: true }); } }
      if (b.getAttribute("data-gate-lang") === gateLang() && b.classList.contains("on")) return;   /* уже сменён касанием */
      gatePick = b.getAttribute("data-gate-lang");
      gateResay(gate);
      placeCluster.textOnly = true; placeCluster();
    });
    /* D-1606: закрытие и клавиатура меню языка — как у витрины: касание вне ряда закрывает; Escape закрывает и возвращает
       фокус на пилюлю; Tab из списка закрывает; стрелки ходят по строкам по кругу. */
    doc.addEventListener("pointerdown", function (e) {
      var r = gate.querySelector(".vg-langs.open");
      if (r && !(e.target && e.target.closest && e.target.closest(".vg-langs"))) gateLangMenu(r, false);
    }, true);
    doc.addEventListener("keydown", function (e) {
      var r = gate.isConnected ? gate.querySelector(".vg-langs.open") : null; if (!r) return;
      var m = r.querySelector(".vg-lang-menu"), nb = r.querySelector(".vg-lang-now");
      if (e.key === "Escape") { e.stopPropagation(); gateLangMenu(r, false); if (nb) nb.focus({ preventScroll: true }); return; }
      if (e.key === "Tab") { setTimeout(function () { if (r.classList.contains("open") && m && !m.contains(doc.activeElement)) gateLangMenu(r, false); }, 0); return; }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        var list = Array.prototype.slice.call(r.querySelectorAll(".vg-lang")), i = list.indexOf(doc.activeElement);
        if (!list.length) return;
        e.preventDefault(); list[(i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length].focus({ preventScroll: true });
      }
    }, true);
    gateLangCentre(gate);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { gateLangCentre(gate); });
    window.addEventListener("resize", function () { if (gate.isConnected) gateLangCentre(gate); });
    /* Шифр 09.11.2026 (основатель: «языки переключаются медленно»): язык меняется с
       касания, а не с отпускания пальца — click приходит после pointerup, а на занятом
       сценой планшете ещё и после её кадра. Меняется только текст: сцена и холсты не
       трогаются (placeCluster не зовёт сцену, пока размер блока прежний). */
    gate.addEventListener("pointerdown", function (ev) {
      if (ev.button > 0 || !ev.isPrimary) return;
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-gate-lang]") : null;
      if (!b) return;
      var l = b.getAttribute("data-gate-lang");
      if (l === gateLang() && b.classList.contains("on")) return;
      gatePick = l;
      gateResay(gate);
      placeCluster.textOnly = true; placeCluster();
    });
    /* Поле оживает СРАЗУ и живёт, пока стоит дверь: это не заставка, а
       диск, который лежит за ней прямо сейчас. */
    function liveField() {
      var fieldCanvas = gate.querySelector("#sbVaultField");
      if (!fieldCanvas || !window.sbSeals) return;
      try {
        window.sbSeals.paint(fieldCanvas, window.sbSeals.plan(), { phase: 0 });
        window.sbSeals.animate(fieldCanvas, function () { return window.sbSeals.plan(); },
          { every: gate.classList.contains("vg-work") ? 60 : 110 });
      } catch (e) { /* ignore */ }
    }
    liveField();

    var field = gate.querySelector("#sbVaultPass");
    var errEl = gate.querySelector("#sbVaultErr");
    var busy = false;
    /* ── СЦЕНА ЗНАЕТ ТОЛЬКО ЧИСЛО, И НИЧЕГО НЕ РЕШАЕТ (D-581) ─────────────
       Поле слова читает оболочка двери; сцене уходит одно число — сколько
       знаков набрано. «Неверно» и «открыть» сцене говорит ответ замка, и
       только он. Слово рисуется жемчугом на самом поле: поле остаётся
       настоящим полем пароля (его находит менеджер паролей и чтец экрана),
       а знаки его прозрачны. Охраняется tools/pearl-word-check.mjs и
       tools/door-truth-check.mjs. */
    var door = null;
    function wordLen() { return Array.from(field.value).length; }
    /* ── ЗНАКИ СЛОВА — ПЕЧАТИ В ЦВЕТЕ СВОЕЙ ДВЕРИ (основатель 02.11.2026; D-704, 10.11.2026) ──
       У всех трёх дверей — печати Шифра 4×4, узор перетекает; Шифр — цвет
       перетекает по радуге, Собор — лунный сиреневый нефа, Свет — тёплый
       свет из-под двери (прежде: Собор — жемчуг, Свет — живой луч). Рисует холст поверх поля; знаки зависят ТОЛЬКО
       от числа знаков и времени — не от букв (pearl-word-check). Ряд никогда не
       шире поля: новые справа, старые уходят влево. Свой курсор — сразу за
       последним знаком, пока поле в фокусе (видео основателя 02.11: «палочка в
       конце ввода отстаёт»). При «уменьшить движение» — неподвижно. */
    var signs = (function () {
      var cv = doc.createElement("canvas");
      cv.className = "vg-signs";
      cv.setAttribute("aria-hidden", "true");
      if (window.getComputedStyle(field.parentNode).position === "static") field.parentNode.style.position = "relative";
      field.parentNode.insertBefore(cv, field.nextSibling);
      var g = cv.getContext("2d"), raf = 0, n = 0, focused = false, t0 = (window.performance || Date).now();
      /* Шифр 09.11.2026, решение основателя (кадры Backspace в демо 4): стирание — зеркало набора. Убирается знак, поставленный
         последним, он гаснет на своём месте за 0,12 с (ghosts); пока человек стирает и ещё 0,65 с после, курсор не
         показывается — он не прыгает со стороны на сторону; линия сжимается с той же скоростью, что росла (gate.js). При «уменьшить движение»
         — без угасания и без пряток: курсор сразу встаёт у последнего знака, как при наборе (снимок поля — функция числа знаков). */
      var ghosts = [], lastErase = -1e9, GHOST_MS = 120, ERASE_HIDE = 650;
      var still = function () { return systemReduced() || reduced(); };
      function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")"; }
      function glow(x, y, r, c, a) { if (r <= 0 || a <= 0) return; var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      function hash(i) { var h = (i + 1) * 2654435761 >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h >>> 0; }
      function place() {
        var r = field.getBoundingClientRect(), pr = field.parentNode.getBoundingClientRect();
        var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        cv.style.left = (r.left - pr.left) + "px"; cv.style.top = (r.top - pr.top) + "px";
        cv.style.width = r.width + "px"; cv.style.height = r.height + "px";
        var W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        return { w: r.width, h: r.height, dpr: dpr };
      }
      function draw(now) {
        var m = place(), w = m.w, h = m.h, t = still() ? 0 : (now - t0) / 1000;
        g.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        var kind = door ? door.name : "sobor";
        ghosts = ghosts.filter(function (q) { return now - q.t0 < GHOST_MS && q.j >= n; });
        if (!n && !focused && !ghosts.length) return;
        /* шаг: от 16 точек вниз до 7; не влезает — видны последние, старые уходят влево */
        var pad = 18, room = Math.max(40, w - pad * 2 - 10);
        var ITOG = true; /* «Ввод как в ИТОГ» */
        var gap = ITOG && kind === "shifr" ? Math.max(9, Math.min(19, room / Math.max(1, n))) : Math.max(7, Math.min(16, room / Math.max(1, n)));
        if (true) gap = 19; // D-603: one pitch, whatever the count; D-704: the same pitch at every door (Шифр's)
        var shown = Math.min(n, Math.floor(room / gap) + 1);
        var x0 = w / 2 - ((shown - 1) * gap) / 2, cy = h / 2;
        if (n > shown) x0 = w / 2 - room / 2;
        if (true) { var cap = Math.floor(room / gap) + 1; x0 = w / 2 - ((cap - 1) * gap) / 2; } // D-603: the row starts where a full row would start — placed marks never move
        /* Шифр 09.11.2026, решение основателя: «поле при вводе должно увеличиваться однозначно» — линия поля растёт от
           середины к краям с каждым знаком (gate.js), и знаки встают в неподвижные клетки ОТ СЕРЕДИНЫ: первый — в
           середину, дальше поочерёдно справа и слева, шаг тот же (19). Знак зависит только от номера и времени (D-598),
           поэтому порядок клеток ничего не говорит о буквах. Клетка не сдвигается никогда (D-604): ряд полон — новые
           знаки больше не встают, ряд стоит. Якорь ряда (лог закона) — средняя клетка. */
        /* D-704 (основатель 10.11.2026): у Собора и Света — та же механика, что у Шифра (клетки от середины справа-слева,
           плавное стирание), те же печати — в цвете своих ворот. */
        var MID = ITOG, half = Math.floor(room / 2 / gap), capM = 2 * half + 1;
        var slotM = function (i) { return i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * gap; };
        if (MID) { shown = Math.min(n, capM); x0 = w / 2; }
        var LOGE = null; if (window.__sbMarkLog) { var fr0 = cv.getBoundingClientRect(); window.__sbMarkLog.push(LOGE = [performance.now(), n, shown, fr0.left + x0, fr0.top + cy, gap, MID ? Array.from({ length: shown }, function (_, q) { return fr0.left + x0 + slotM(q); }) : null]); }
        var items = []; for (var jj = 0; jj < shown; jj++) items.push([jj, 1]);
        if (MID) ghosts.forEach(function (q) { if (q.j < capM) items.push([q.j, Math.max(0, 1 - (now - q.t0) / GHOST_MS)]); });
        var gMax = 0; items.forEach(function (it) { if (it[1] < 1) gMax = Math.max(gMax, it[1]); });
        for (var qi = 0; qi < items.length; qi++) {
          var j = items[qi][0];
          var i = MID ? j : n - shown + j, x = MID ? x0 + slotM(j) : x0 + j * gap;
          var fade = (!MID && n > shown ? Math.min(1, (j + 1) / 3) : 1) * items[qi][1];
          if (kind === "shifr" || kind === "sobor" || kind === "porog") {
            /* Шифр: печать 4×4 — шестнадцать своих битов (по номеру знака и времени, не по букве), как печати
               носителя. Печати ПЕРЕЛИВАЮТСЯ и во время перелива МЕНЯЮТСЯ (основатель 03.11.2026, D-601): по ряду
               бежит волна света и цвета, и каждая печать в свой миг перебирает биты — старый узор тает, новый
               проступает (≈1,8 с); у каждой своя фаза и свой ритм 7–11 с; волна света и цвета — медленная. При «уменьшить движение» — неподвижно. */
            var z = ITOG ? Math.max(6, Math.min(13, gap - 6)) : Math.max(6, Math.min(13, gap * 0.78)), cell = z / 4, s0 = x - z / 2, y0 = cy - z / 2;
            /* гораздо медленнее (основатель 03.11, дважды): узор печати меняется раз в 7–11 с, перетекание ~1,8 с */
            var per = 7 + (hash(i * 7 + 3) % 400) / 100, ph = (hash(i * 13 + 5) % 1000) / 1000 * per;
            var ep = still() ? 0 : Math.floor((t + ph) / per), fr = still() ? 1 : ((t + ph) - ep * per) / 1.8;
            var mix = Math.max(0, Math.min(1, fr));
            var wave = still() ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.9 - i * 0.55);
            var hue = (200 + i * 23 + t * 14 + wave * 30) % 360, li = 60 + 18 * wave, sa = 62 + 16 * wave;
            /* D-704: Собор — лунный сиреневый нефа, Свет — тёплый свет из-под двери; узор и его жизнь — те же */
            if (kind === "sobor") { hue = 250 + 12 * Math.sin(i * 0.9 + t * 0.4) + 10 * wave; sa = 34 + 14 * wave; li = 76 + 10 * wave; }
            else if (kind === "porog") { hue = 24 + 8 * Math.sin(i * 0.9 + t * 0.4) + 8 * wave; sa = 84 + 8 * wave; li = 60 + 14 * wave; }
            var cur = hash(i * 131 + ep * 7919) | 0x0660, prv = hash(i * 131 + (ep - 1) * 7919) | 0x0660;
            var drawBits = function (bb, a) { if (a <= 0.01) return; g.fillStyle = "hsla(" + hue.toFixed(1) + "," + sa.toFixed(0) + "%," + li.toFixed(0) + "%," + (a * fade).toFixed(3) + ")"; for (var b = 0; b < 16; b++) if ((bb >>> b) & 1) g.fillRect(s0 + (b & 3) * cell, y0 + (b >> 2) * cell, cell * 0.82, cell * 0.82); };
            if (mix < 1) drawBits(prv & ~cur, 0.95 * (1 - mix));
            drawBits(cur & ~prv, 0.95 * mix);
            drawBits(cur & prv, 0.95);
            glow(x, cy, 6 + 3 * wave, kind === "sobor" ? [214, 202, 246] : kind === "porog" ? [255, 196, 130] : [180, 200, 255], (0.08 + 0.14 * wave) * fade);

          }
        }
        /* свой курсор — сразу за последним знаком, мигает раз в секунду */
        var caretX = null;
        if (focused && !(MID && !still() && now - lastErase < ERASE_HIDE)) {
          var cx = n ? x0 + (shown - 1) * gap + Math.max(6, gap * 0.6) : (true ? x0 - gap + Math.max(6, gap * 0.6) : w / 2);
          if (MID) { var lq = shown - 1, ls = n ? slotM(lq) : 0; cx = n ? x0 + ls + (lq % 2 || lq === 0 ? 1 : -1) * Math.max(6, gap * 0.6) : x0 - 0.75; }   /* Шифр: курсор — снаружи от последнего знака; пустое поле — в средней клетке */
          var on = still() || Math.floor((now - t0) / 530) % 2 === 0;
          if (on) { g.fillStyle = kind === "sobor" ? "rgba(214,202,246,.95)" : kind === "porog" ? "rgba(255,190,130,.95)" : "rgba(242,161,111,.95)"; g.fillRect(Math.round(cx), cy - h * 0.24, 1.5, h * 0.48); caretX = cx - x0; }
        }
        if (LOGE) { LOGE[7] = caretX; LOGE[8] = gMax; }
      }
      var tmr = 0; function loop(now) { raf = 0; draw(now); if ((n || focused || ghosts.length) && !still() && gate.parentNode) { if (!n && !ghosts.length && !(now - lastErase < ERASE_HIDE + 40)) { clearTimeout(tmr); tmr = setTimeout(function () { tmr = 0; if (!raf) raf = requestAnimationFrame(loop); }, 531 - ((now - t0) % 530)); } else raf = requestAnimationFrame(loop); } } // D-603: only the caret changes — draw at its blink
      function kick() { if (!raf) raf = requestAnimationFrame(loop); if (still()) draw((window.performance || Date).now()); }
      return {
        count: function (k) { var tn = (window.performance || Date).now(); if (k < n) { lastErase = tn; if (!still()) for (var q = k; q < n; q++) ghosts.push({ j: q, t0: tn }); } else if (k > n) ghosts = ghosts.filter(function (q) { return q.j >= k; }); n = k; kick(); },
        focus: function (on) { focused = on; t0 = (window.performance || Date).now() - (still() ? 0 : 0); kick(); },
        redraw: kick,
        stop: function () { if (raf) cancelAnimationFrame(raf); raf = 0; clearTimeout(tmr); tmr = 0; }
      };
    })();
    function pearls(n) { signs.count(n); }
    function markDoors() {
      var name = door ? door.name : "";
      $$("[data-gate-door]", gate).forEach(function (b) {
        var on = b.getAttribute("data-gate-door") === name;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    /* ── ДЕТАЛИ НА ПОЛУ СЦЕНЫ (D-583; было — на линии слова, D-582) ────────
       Основатель 29.10.2026: «Поля для входа и все надписи должны быть на
       полу, как можно выше, но чтобы они не заходили за пределы пола, не
       выступали на колонны или на дверь». Дверь меряет весь блок деталей
       (с «Заперто» наверху и строками, что вылезают за рамку) и называет
       сцене нужное место; сцена ставит под него картину и отвечает, где верх
       блока и в каком масштабе. Выбор двери, если он стоит под блоком,
       уходит в левый верхний угол. Когда клавиатура телефона укорачивает
       экран (visualViewport), поле поднимается над ней — это мгновение
       набора, а не вид двери. Охраняется tools/door-floor-check.mjs и
       tools/door-compose-check.mjs. */
    var openBtn = gate.querySelector("#sbVaultOpen");
    var lastNeed = "";
    function blockSize(box, skipInv) {
      var r = box.getBoundingClientRect(), k = parseFloat(box.getAttribute("data-k")) || 1;
      var u = { l: r.left, t: r.top, rr: r.right, b: r.bottom };
      var pinned = function (el) { for (var e = el; e && e !== box; e = e.parentElement) if (getComputedStyle(e).position === "fixed") return true; return false; };
      var add = function (e) { if (!e.width || !e.height) return; u.l = Math.min(u.l, e.left); u.t = Math.min(u.t, e.top); u.rr = Math.max(u.rr, e.right); u.b = Math.max(u.b, e.bottom); };
      $$("*", box).forEach(function (el) {
        var cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || pinned(el)) return;
        /* холст черты «Инверсии» (D-603) держит поля для свечения вокруг поля и кнопки — это не деталь двери */
        if (skipInv && el.classList && el.classList.contains("vg-inv")) return;
        add(el.getBoundingClientRect());
        for (var i = 0; i < el.childNodes.length; i++) if (el.childNodes[i].nodeType === 3 && el.childNodes[i].textContent.trim()) { var rg = doc.createRange(); rg.selectNodeContents(el); add(rg.getBoundingClientRect()); break; }
      });
      var cx = (r.left + r.right) / 2;
      /* ширина — симметрично от середины блока: сцена ставит блок по середине экрана */
      return { w: 2 * Math.max(cx - u.l, u.rr - cx) / k, h: (u.b - u.t) / k, dy: (r.top - u.t) / k };
    }
    /* обратные к shifr.js geom(): по высоте знака — верх блока («Одна высота») или низ пола (телефон) */
    function ancBY1(at, vw) { var s1 = Math.min(vw * 0.4, 208, (at - 34 - 18) / 1.52); if (s1 < 76) s1 = 0; var R = s1 * 0.76; return s1 ? at - 34 - R : at; }
    function ancAt(y, vw) { var lo = 0, hi = 6000; for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (ancBY1(m, vw) < y) lo = m; else hi = m; } return (lo + hi) / 2; }
    function ancBY2(nb, vw, nh) { var s = Math.min(vw * 0.4, 208, (nb - 18 - nh - 34 - 18) / 1.62); if (s < 76) s = 0; var R = s * 0.76, comp = (s ? 2 * R + 34 : 0) + nh; return Math.max(18, (nb - comp) * 0.44) + R; }
    function ancBottom(y, vw, nh) { var lo = nh, hi = 6000; for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (ancBY2(m, vw, nh) < y) lo = m; else hi = m; } return (lo + hi) / 2; }
    function placeCluster() {
      var box = gate.querySelector(".vg-box");
      if (!box || !gate.classList.contains("vg-has-scene")) { if (box) { box.style.top = ""; box.style.transform = ""; box.removeAttribute("data-k"); } return; }
      var vh = window.innerHeight || 1, vw = window.innerWidth || 1;
      /* «Одна высота»: клавиатура (та же ширина, экран ниже) не меняет высоты, от которой считается дверь */
      /* D-603: «Одна высота» утверждена на планшете основателя (800×1280) — она стоит там, где экран не меньше 600 точек
         по короткой стороне (планшеты, компьютеры). На телефоне меню двери ложится в несколько строк, и одна высота
         поставила бы детали на саму дверь: там детали ложатся на пол сцены, как прежде (D-583; door-floor-check).
         Сцены отвечают на высоту, только если она названа (need.y). */
      var oneBase = placeCluster.oneBase || (placeCluster.oneBase = { w: 0, h: 0 });
      /* Шифр 09.11.2026: клавиатура, укоротившая экран ниже 600 точек, не выводит планшет из «Одной высоты» —
         иначе сцена перестраивалась бы под клавиатуру и знак пропадал */
      var kbHeld = !!doc.activeElement && doc.activeElement === field && vw === oneBase.w && vh < oneBase.h && Math.min(vw, oneBase.h) >= 600;
      var ONE = Math.min(vw, kbHeld ? oneBase.h : vh) >= 600;
      /* Шифр 09.11.2026, решение основателя (видео демо 5): знак входа после первого кадра не двигается — он опорная точка
         (gate.js earlyMark → window.__sbMarkAnchor). Сцене называется такое место, чтобы её знак встал ровно под ним: та же
         формула, что у сцены (shifr.js geom), решённая обратно; вид раскладки — по высоте первого кадра. Полосы браузера
         и пересчёт высоты знак не двигают. */
      var anc = window.__sbMarkAnchor; if (!(anc && anc.vw === vw && door && door.name === "shifr")) anc = null;
      if (anc) ONE = Math.min(vw, anc.vh) >= 600;
      /* клавиатура бывает только у поля в фокусе: без фокуса в поле низкий экран той же ширины — просто другой экран */
      var typing = !!doc.activeElement && /^(INPUT|TEXTAREA)$/.test(doc.activeElement.tagName);
      if (typing && vw === oneBase.w && vh < oneBase.h) vh = oneBase.h; else { oneBase.w = vw; oneBase.h = vh; }   /* 09.11: и на телефоне — клавиатура не перестраивает сцену */
      var bs = blockSize(box, !ONE);   /* без «Одной высоты» (телефон) — без полей свечения «Инверсии»; на планшете — как утверждено */
      /* Шифр 09.11.2026, решение основателя (после демо 3): строка ответа под полем («это слово не открывает») не меняет
         названную сцене высоту. Раньше она удлиняла блок, сцена перестраивалась, и свет знака (лучи) гас и через ~3 с
         вспыхивал заново — после неверного слова это выглядело как вспышка открытия. Блок просто становится ниже. */
      var errDy = 0;
      if (errEl && !errEl.hidden && errEl.parentNode === box) {
        var ecs = getComputedStyle(errEl);
        if (ecs.display !== "none") errDy = errEl.offsetHeight + (parseFloat(ecs.marginTop) || 0) + (parseFloat(ecs.marginBottom) || 0) + (parseFloat(getComputedStyle(box).rowGap) || 0);
      }
      bs.h -= errDy;
      var row = gate.querySelector(".vg-doors");
      var bottom = vh - 8;
      var need = { w: Math.ceil(bs.w), h: Math.ceil(bs.h), bottom: bottom };
      /* Шифр 09.11.2026, решение основателя (видео демо 5): знак входа после первого кадра не двигается — он опорная точка
         (gate.js earlyMark → window.__sbMarkAnchor). Сцене называется такое место, чтобы её знак встал ровно под ним: та же
         формула, что у сцены (shifr.js geom), решённая обратно. Полосы браузера и пересчёт высоты знак не двигают. */

      /* «Одна высота»: верх поля — одна высота у всех дверей */
      var oneY = 0, oneOff = 0, onePortrait = vh > vw * 1.05;
      if (ONE) {
        var kNow = parseFloat(box.getAttribute("data-k")) || 1, fR = field.getBoundingClientRect(), bR = box.getBoundingClientRect();
        oneOff = (fR.top - bR.top) / kNow;
        if (onePortrait) {
          var menuEl = box.querySelector(".vg-menu"), lowEl = menuEl && menuEl.getBoundingClientRect().height ? menuEl : (openBtn || field);
          var below = (lowEl.getBoundingClientRect().bottom - fR.top) / kNow - errDy;
          oneY = Math.round(vh * 0.65 - 16 - below);
        } else oneY = Math.round(vh * 0.6);
        /* блок целиком в экране: если под полем не хватает места (низкий экран лёжа), одна высота поднимается — та же у всех дверей */
        /* Шифр 09.11.2026: «Забыли слово?» раскрывает поля кода — блок не поднимается на знак (знак не пропадает), дверь
           прокручивается, как в утверждённой демо (final/stol-vorota-final.html) */
        var spareEl = box.querySelector("#sbVaultSpare"), spareOpen = !!(spareEl && !spareEl.hidden);
        var oneYc = placeCluster.oneYc, vKey = vw + "x" + vh;
        if (spareOpen && oneYc && oneYc.v === vKey) oneY = oneYc.y;
        else { oneY = Math.min(oneY, Math.round(vh - 8 - (bs.h - bs.dy - oneOff))); if (!spareOpen) placeCluster.oneYc = { v: vKey, y: oneY }; }
        /* пока клавиатура укорачивает экран, высота и место сцены не пересчитываются (меню на низком экране само ложится в строку) */
        var oneShrunk = (window.innerHeight || vh) < vh;
        if (oneShrunk && placeCluster.oneY) oneY = placeCluster.oneY; else placeCluster.oneY = oneY;
        need.y = oneY; need.off = Math.round((oneOff + bs.dy) * 100) / 100;
        if (anc) { need.y = Math.round((ancAt(anc.y, vw) + need.off) * 1000) / 1000; oneY = need.y; placeCluster.oneY = oneY; }
      } else if (anc) { need.bottom = Math.round(ancBottom(anc.y, vw, need.h) * 1000) / 1000; need.fix = 1; }
      var key = need.w + "x" + need.h + "@" + need.bottom + "/" + vw + (ONE ? "|" + need.y + ":" + need.off : "");
      if (ONE && oneShrunk && lastNeed) key = lastNeed;
      /* Шифр 09.11.2026: смена языка меняет только текст — если у блока изменилась лишь ширина
         строк (высота, низ и одна высота те же), сцена не перестраивается. */
      var textOnly = placeCluster.textOnly; placeCluster.textOnly = false;
      if (textOnly && lastNeed && window.__sbLastNeed && key !== lastNeed && need.h === window.__sbLastNeed.h && need.bottom === window.__sbLastNeed.bottom && (need.y || 0) === (window.__sbLastNeed.y || 0) && (need.off || 0) === (window.__sbLastNeed.off || 0) && lastNeed.split("/")[1] === key.split("/")[1]) lastNeed = key;
      if (door && door.need && key !== lastNeed) { lastNeed = key; door.need(need); window.__sbLastNeed = need; }
      var pl = door && door.place ? door.place() : null;
      var vv = window.visualViewport, kb = false;
      if (pl) {
        box.style.transformOrigin = "50% 0";
        box.style.transform = pl.k !== 1 ? "scale(" + pl.k + ")" : "";
        box.setAttribute("data-k", String(pl.k));
        var top = ONE ? oneY - oneOff * pl.k : pl.y + bs.dy * pl.k;
        if (ONE) {
          /* «Одна высота»: портрет — клавиатура ничего не двигает; пейзаж — блок целиком плавно встаёт над ней */
          var visB = Math.min(window.innerHeight || vh, vv ? vv.offsetTop + vv.height : vh);
          if (!onePortrait && visB < vh - 60) {
            var bTop = box.getBoundingClientRect().top, ob = (openBtn || field).getBoundingClientRect().bottom - bTop, ft = field.getBoundingClientRect().top - bTop;
            var want = visB - 12 - ob;
            if (want < top) { kb = true; top = Math.max(want, 8 - ft); }
          }
          box.style.transition = placeCluster.oneOnce ? "top .34s cubic-bezier(.2,.8,.2,1)" : "";
          placeCluster.oneOnce = true;
          gate.classList.toggle("vg-one-kb", kb);
        } else if (vv && doc.activeElement === field && vv.height < vh - 60) {
          var fb = field.getBoundingClientRect(), fbot = fb.bottom - box.getBoundingClientRect().top;
          var lim = vv.offsetTop + vv.height - 12;
          if (top + fbot > lim) { kb = true; top = lim - fbot; }
        }
        /* D-705 (основатель 10.11.2026): у Собора и Света клавиатура не прячет «открыть» и меню под полем — блок встаёт над
           ней целиком (поле, «открыть», меню), сколько позволяет видимая полоса (поле — всегда), и встаёт плавно, а не
           скачком на каждый шаг клавиатуры. У Шифра — как утверждено (знак уменьшается, kbSign). Стережёт
           tools/door-keyboard-check.mjs. */
        var kbOther = !!(door && door.name !== "shifr" && vv && doc.activeElement === field);
        if (kbOther) {
          var visB2 = Math.min(window.innerHeight || vh, vv.offsetTop + vv.height), visT2 = Math.max(0, vv.offsetTop);
          if (visB2 < vh - 60) {
            var bT = box.getBoundingClientRect().top, curTop = parseFloat(box.style.top);
            if (!isFinite(curTop)) curTop = bT;
            var rel = function (el) { return el && el.getBoundingClientRect().height ? el.getBoundingClientRect().bottom - bT : -1; };
            var fTop = field.getBoundingClientRect().top - bT, lim2 = visB2 - 12, menuEl2 = box.querySelector(".vg-menu");
            var lows = [menuEl2, openBtn, field];
            for (var li = 0; li < lows.length; li++) {
              var rb = rel(lows[li]); if (rb < 0) continue;
              var want2 = lim2 - rb;
              if (want2 + fTop >= visT2 + 4 || lows[li] === field) { if (top + rb > lim2) { top = Math.max(want2, visT2 + 4 - fTop); kb = true; } break; }
            }
          }
        }
        /* плавно — пока клавиатура приходит и уходит (на телефоне; «Одна высота» ведёт свой переход выше) */
        var tNow = (window.performance || Date).now();
        if (kbOther && kb) placeCluster.kbUntil = tNow + 900;
        if (door && door.name !== "shifr" && !ONE) box.style.transition = kb || tNow < (placeCluster.kbUntil || 0) ? "top .34s cubic-bezier(.2,.8,.2,1)" : "";
        /* Шифр 09.11.2026 (после демо 3): строка ответа удлинила блок, а сцена не перестраивалась — если низ блока ушёл
           за край экрана (низкий экран лёжа, «Одна высота»), поднимается только блок, не больше чем на рост строки; на телефоне
           блок стоит там, где назвала сцена (door-compose-check) */
        if (errDy && !kb && ONE) { var overB = top + box.offsetHeight * pl.k - ((window.innerHeight || vh) - 4); if (overB > 0) top -= Math.min(overB, errDy * pl.k); }
        box.style.top = Math.round(top) + "px";
      } else {
        /* сцена не назвала пол — прежняя линия слова */
        var line = door && typeof door.line === "function" ? door.line() : null;
        if (typeof line !== "number" || !isFinite(line)) line = vh * (vh > vw * 1.05 ? 0.70 : 0.64);
        if (vv && doc.activeElement === field && vv.height < vh - 60) { kb = true; line = Math.min(line, vv.offsetTop + vv.height - field.offsetHeight / 2 - 12); }
        box.style.transform = ""; box.removeAttribute("data-k");
        box.style.top = Math.round(line - field.offsetTop - field.offsetHeight / 2) + "px";
      }
      if (pl && kbSign()) kb = true;
      gate.classList.toggle("vg-kb", kb);
      /* Выбор двери уходит в левый верхний угол, если блок лёг на его место. */
      if (row) {
        gate.classList.remove("vg-doors-up");
        var rr = row.getBoundingClientRect(), br = box.getBoundingClientRect();
        if (br.left < rr.right + 8 && br.right > rr.left - 8 && br.bottom > rr.top - 8 && br.top < rr.bottom + 8) gate.classList.add("vg-doors-up");
      }
    }
    /* ── КЛАВИАТУРА У ЗНАКА (Шифр 09.11.2026, основатель с планшета) ─────────
       Открытая экранная клавиатура оставляла над собой узкую полосу: поле и
       «Открыть», а знак — за краем или под полем. Теперь, пока поле в фокусе
       и видимая часть экрана (visualViewport) ниже экрана: «Открыть» встаёт
       над клавиатурой, а знак сцены — тот же холст, без перестройки — плавно
       уменьшается и встаёт целиком в оставшуюся полосу над «Заперто». Сцена
       не пересчитывается: двигается и уменьшается только готовый холст знака
       (transform). Где всё и так видно (планшет стоя), ничего не двигается.
       Сцена называет знак сама (data-mark, data-wheel) — у сцен без этого
       прежнее поведение. Стережёт tools/shifr-door-check.mjs (клавиатура). */
    function kbSign() {
      var host = gate.querySelector("#sbVaultScene"), m = host && host.querySelector("[data-mark][data-wheel]");
      var blk = host && host.querySelector('canvas[data-d="blk"]');
      var box = gate.querySelector(".vg-box"), vv = window.visualViewport;
      var ih = window.innerHeight || 1, iw = window.innerWidth || 1, F = kbSign.full || (kbSign.full = { w: 0, h: 0 });
      var typing = doc.activeElement === field;
      if (!typing || iw !== F.w || ih > F.h) { F.w = iw; F.h = Math.max(ih, typing ? 0 : ih); }
      if (!typing && iw === F.w) F.h = ih;
      var visT = vv ? Math.max(0, vv.offsetTop) : 0, visB = Math.min(ih, vv ? vv.offsetTop + vv.height : ih);
      var on = !!(m && blk && box && typing && visB - visT < F.h - 60);
      var layers = function () { return [blk].concat([].slice.call(host.querySelectorAll(".pol-bl"))); };
      function off() { if (blk && blk.__kb) { blk.__kb = false; layers().forEach(function (el) { el.style.transform = ""; }); } gate.classList.remove("vg-kb-sign", "vg-kb-tight"); return false; }
      if (!on) return off();
      var a = String(m.getAttribute("data-mark")).split(",").map(Number), R = +m.getAttribute("data-wheel") || 0;
      if (!(R > 0) || a.length !== 3) return off();
      /* Шифр 09.11.2026 (основатель, видео с планшета лёжа: «через раз» вокруг уменьшенного знака пустота): браузер сам
         прокручивает дверь к полю, когда клавиатура открывается снова при поле, не терявшем фокус, — уже после её resize.
         Прокрутка сдвигала всё на её величину, а мерки ниже брались со сдвигом. Сначала прокрутка в ноль, потом мерки. */
      if (gate.scrollTop) gate.scrollTop = 0;
      var bR = box.getBoundingClientRect(), top0 = parseFloat(box.style.top) || bR.top;
      var tEl = box.querySelector(".vg-title") || field, oEl = openBtn || field;
      var ob = oEl.getBoundingClientRect().bottom - bR.top, tt = tEl.getBoundingClientRect().top - bR.top;
      var hScene = host.getBoundingClientRect(), BX = a[0] + hScene.left, BY = a[1] + hScene.top;
      /* всё видно и без нас — ничего не трогать (портрет планшета: поле заранее над клавиатурой) */
      var curK = blk.__kb ? blk.__kbK : 1;
      if (!blk.__kb && top0 + ob <= visB - 6 && BY - R >= visT && BY + R <= top0 + tt + 4) return off();
      var top = Math.round(visB - 10 - ob);
      top = Math.max(top, Math.round(visT + 4 - tt));
      box.style.top = top + "px";
      var sTop = visT + 6, sBot = top + tt - 8, A = sBot - sTop;
      /* совсем низкая полоса (планшет лёжа: над клавиатурой ~160 точек) — подпись «Заперто» уступает место знаку */
      var ftop = field.getBoundingClientRect().top - bR.top, tight = A < 72;
      gate.classList.toggle("vg-kb-tight", tight);
      if (tight) { sBot = top + ftop - 6; A = sBot - sTop; }
      var k = Math.max(0.18, Math.min(1, A / (2 * R)));
      var cy = sTop + Math.max(A, 2 * R * k) / 2;
      var tx = BX * (1 - k), ty = cy - k * BY;
      /* знак и его свет (холст знака и подсветка за ним) — одним движением, от начала сцены */
      var hs = host.getBoundingClientRect(), mx = "translate(" + (tx - hs.left * (1 - k)).toFixed(1) + "px," + (ty - hs.top * (1 - k)).toFixed(1) + "px) scale(" + k.toFixed(4) + ")";
      layers().forEach(function (el) {
        var er = el.getBoundingClientRect(), ox = el === blk ? 0 : el.offsetLeft, oy = el === blk ? 0 : el.offsetTop;
        void er;
        el.style.transformOrigin = (-ox) + "px " + (-oy) + "px";
        el.style.transition = "transform var(--t-move) var(--ease-move)";
        el.style.transform = mx;
      });
      blk.__kb = true; blk.__kbK = k; void curK;
      gate.classList.add("vg-kb-sign");
      if (gate.scrollTop) gate.scrollTop = 0;
      return true;
    }
    function mountDoor() {
      if (door) { door.destroy(); door = null; }
      lastNeed = ""; // новой сцене место называется заново
      var host = gate.querySelector("#sbVaultScene");
      if (window.sbScenes && window.sbScenes.prefer) window.sbScenes.prefer(doorStored());
      if (host && window.sbScenes && window.sbScenes.mount) {
        try { door = window.sbScenes.mount(host, { reduced: systemReduced() || reduced(), onLine: placeCluster }); }
        catch (e) { door = null; if (window.console) console.error("[doors] " + (e && e.message)); }
      }
      gate.classList.toggle("vg-has-scene", !!door);
      /* Языки и выбор двери со сценой прибиты к углам экрана. Они уходят из
         блока деталей на уровень двери (перед блоком — порядок клавиатуры тот
         же): блок может быть уменьшен (transform), а уменьшенный блок держал
         бы их при себе, а не в углах (D-583, экран 568×320). */
      if (door) {
        var boxAt = gate.querySelector(".vg-box");
        [".vg-langs", ".vg-doors"].forEach(function (sel) { var el = gate.querySelector(sel); if (el && boxAt && el.parentNode !== gate) gate.insertBefore(el, boxAt); });
      }
      /* Со сценой «Открыть» — тихое стекло голосом сцен, без заливки. */
      if (openBtn) openBtn.classList.toggle("primary", !door);
      if (door) { door.typing(wordLen()); door.focus(doc.activeElement === field); }
      markDoors();
      placeCluster();
      signs.redraw();
    }
    function doorWrong() { if (door) door.wrong(); pearls(0); }
    field.addEventListener("input", function () { var n = wordLen(); pearls(n); if (door) door.typing(n); });
    field.addEventListener("focus", function () { if (door) door.focus(true); signs.focus(true); placeCluster(); });
    field.addEventListener("blur", function () { if (door) door.focus(false); signs.focus(false); placeCluster(); });
    window.addEventListener("resize", placeCluster);
    /* Шифр 09.11.2026: та же прокрутка браузера к полю после открытия клавиатуры (поле в фокусе, событий resize больше нет) —
       дверь возвращается в ноль и раскладка считается заново, одинаково при каждом открытии. Без клавиатуры прокрутка двери
       (низкий экран) не трогается. */
    gate.addEventListener("scroll", function () {
      if (!gate.scrollTop || doc.activeElement !== field || !gate.classList.contains("vg-has-scene")) return;
      var vv0 = window.visualViewport, full = (kbSign.full && kbSign.full.h) || window.innerHeight;
      if (!(gate.classList.contains("vg-kb") || gate.classList.contains("vg-kb-sign") || (vv0 && vv0.height < full - 60) || window.innerHeight < full - 60)) return;
      gate.scrollTop = 0; placeCluster();
    });
    window.addEventListener("sb-gate-inv", placeCluster);   /* холст «Инверсии» встал или сменил место (gate.js) */
    /* Блок меняет рост сам (строка цены после неверного слова, правда о
       носителе) — пол спрашивается заново. */
    if (window.ResizeObserver) { var boxEl = gate.querySelector(".vg-box"); if (boxEl) new ResizeObserver(function () { placeCluster(); }).observe(boxEl); }
    if (window.visualViewport) { window.visualViewport.addEventListener("resize", placeCluster); window.visualViewport.addEventListener("scroll", placeCluster); }
    mountDoor();
    /* D-1425: поток растяжки — сразу с воротами, до покоя сцены (слово растягивается ещё у двери). */
    try { if (window.sbArgon2 && window.sbArgon2.warm) window.sbArgon2.warm(); } catch (e) { /* поднимется при первой растяжке */ }
    /* D-1362: пока ворота думают (vg-work — вход, первое слово, переезд, код), поверх них идёт «Рождение» (core/birth.js);
       оно ничего не ждёт и ничего не держит — только заполняет то же самое ожидание. */
    try { if (window.sbBirth) window.sbBirth.watch(gate); } catch (e) { /* без слоя ворота те же */ }
    /* ── СЛОВО РАСТЯГИВАЕТСЯ, ПОКА ЧЕЛОВЕК ЕЩЁ У ДВЕРИ (D-1425) ──────────────
       Человек ввёл слово и остановился (или менеджер паролей вставил его целиком) — замок растягивает его
       заранее (sbVault.prepare); нажатие «открыть» начинает растяжку сразу, пока кнопка ещё смыкается. Ответ
       двери — как прежде, только после нажатия и смыкания. Одинаково с миром и без (store.js prepare), и не
       там, где нужен файл второго ключа или ключ устройства: их тайна — только в жесте.
       ПОСТОЯННАЯ: 0,7 с тишины после последнего знака — слово дописано (между знаками набора — десятые доли). */
    var PREP_IDLE_MS = 700, prepTimer = 0, prepLen = 0;
    function prepWord(now) {
      clearTimeout(prepTimer); prepTimer = 0;
      try {
        var V = window.sbVault, kf = gate.querySelector("#sbVaultKey");
        if (!V || !V.prepare || (kf && kf.files && kf.files.length) || (V.hwState && V.hwState().on)) return;
        V.prepare(field.value, !!now);
      } catch (e) { /* без растяжки заранее — дверь посчитает сама */ }
    }
    field.addEventListener("input", function () {
      /* вставка или менеджер паролей — слово целиком в пустое поле; набор на медленном телефоне склеивает знаки, но
         не начинается с полного слова */
      var n = field.value.length, jump = prepLen === 0 && n >= 4;
      prepLen = n;
      clearTimeout(prepTimer); prepTimer = 0;
      if (n < 4 || busy) return;
      if (jump) prepWord(false); else prepTimer = setTimeout(function () { if (!busy) prepWord(false); }, PREP_IDLE_MS);
    });
    function tryOpen() {
      if (busy) return;
      busy = true;
      errEl.hidden = true;
      /* Build r11 (D-1564, основатель: «сейф должен начать крутиться сразу, сейчас пауза и тишина»): сначала ворота встают в
         vg-work — колёса сцены крутятся с этого же кадра (shifr.js), — и только после отрисовки этого кадра начинается
         работа: растяжка (prepWord, в потоке argon2) идёт параллельно уже идущей анимации. */
      gate.classList.remove("vg-wrong");
      gate.classList.add("vg-work");
      /* D-1425: растяжка — с нажатия, а не с конца смыкания; ответ — как прежде, после смыкания. */
      var afterPaint = function (fn) { var did = false, go = function () { if (!did) { did = true; fn(); } }; requestAnimationFrame(function () { setTimeout(go, 0); }); setTimeout(go, 50); };
      afterPaint(function () { if (busy) prepWord(true); }); prepLen = 0;
      /* С нажатия вид двери не меняется: решение «3D или картина» — только до него. */
      if (door && door.press) door.press();
      if (door && door.quiet) door.quiet();
      /* ── ЗАДЕРЖКА ПОКАЗАНА ТЕМ, ЧЕМ ОНА ЕСТЬ (D-182) ────────────────────
         Растяжка пароля считается от полусекунды до двух с половиной — это
         цена, которую платит тот, кто станет пароль угадывать. Обычная
         система прячет её под вертящимся кружком и врёт «загрузка». Здесь
         поворачиваются ЛЕПЕСТКИ: человек видит, как поворачивается ключ. */
      gate.classList.remove("vg-wrong");
      gate.classList.add("vg-work");
      /* Шифр 09.11.2026, решение основателя: «открыть» смыкается целиком и от короткого нажатия — замок спрашивается,
         когда смыкание проиграно (gate.js sbInvClosed, ≈ 0,23 с, одинаково у всех путей). Ключ устройства — сразу, в жесте. */
      var invClosed = function () { return window.sbInvClosed ? window.sbInvClosed() : Promise.resolve(); };
      if (!window.sbVault.isLocked()) { invClosed().then(freshTry); return; }
      /* Устройство спрашивается ПЕРВЫМ, в том же нажатии: браузеры отдают
         ключ устройства только в ответ на жест человека. */
      var hwOn = !!(window.sbVault.hwState && window.sbVault.hwState().on);
      (hwOn ? window.sbVault.hwAsk() : invClosed().then(function () { return true; })).then(function (hwOk) {
      if (!hwOk) {
        busy = false;
        gate.classList.remove("vg-work");
        gate.classList.add("vg-wrong");
        if (door) door.wrong();
        errEl.textContent = gateText("lock.hwNo");
        errEl.hidden = false;
        return;
      }
      keyBytes().then(function (bytes) {
      window.sbVault.unlock(field.value, bytes).then(function (okp) {
        setTimeout(placeCluster, 0);
        busy = false;
        gate.classList.remove("vg-work");
        if (!okp) {
          /* Отказ двери один на всё (D-349, D-353 разбор №3): неверное слово,
             слово другого мира в открытой системе, мир прежнего вида, который
             читающая вкладка не переносит, — ответ один, иначе он сказал бы,
             что слово верно. */
          /* Стук: время, и только время, запечатанное (D-341). */
          if (window.sbKnock) window.sbKnock.note();
          gate.classList.add("vg-wrong");
          doorWrong();
          errEl.textContent = gateText("lock.wrong");
          errEl.hidden = false;
          field.value = "";
          field.focus();
          return;
        }
        adoptDoorLangIfNone();
        /* Верный пароль: диафрагма расходится, и сквозь неё проступает свет
           комнаты. Дверь снимается ПОСЛЕ того, как она открылась, — иначе
           открылась бы не дверь, а пустота на её месте. */
        openedGate();
      }, function () {
        busy = false;
        gate.classList.remove("vg-work");
        gate.classList.add("vg-wrong");
        doorWrong();
        errEl.textContent = gateText("lock.wrong");
        errEl.hidden = false;
      });
      });
      });
    }
    /* Шифр 09.11.2026, решение основателя: ворота не отличаются с миром и без. Строки цены попытки («N проходов · M мс…»)
       под воротами больше нет: она появлялась только у устройства с миром — сама была сведением о нём (аудит п.5). */
    /* Файл читается ДО замера: чтение с диска не должно попадать в цену
       попытки, иначе время ответа начало бы рассказывать про файл. */
    function keyBytes() {
      var inp = gate.querySelector("#sbVaultKey");
      var f = inp && inp.files && inp.files[0];
      if (!f) return Promise.resolve(null);
      return f.arrayBuffer().then(function (b) { return new Uint8Array(b); }, function () { return null; });
    }
    /* «ОТКРЫТЬ» — С ПЕРВОГО КАСАНИЯ (H4e7, основатель 30.11.2026: «исправить кнопку открыть при входе, она должна работать
       с первого нажатия — сейчас не всегда откликается с первого нажатия»). Причина: палец, чуть сдвинувшись (≈ 20 px вбок),
       отдавал касание браузеру — тот начинал жест прокрутки (pointercancel), и click не приходил; а пока поднята клавиатура,
       касание кнопки убирает фокус с поля, клавиатура уходит и блок едет — палец отпускают уже не над кнопкой. Теперь кнопка
       не отдаёт касание жестам (touch-action: none, gate.css), держит палец за собой (pointer capture), и касание пальцем
       или пером открывает на pointerup, если палец ушёл не дальше 24 px; click после такого касания не дублирует (tryOpen
       и так один на нажатие — busy). Мышь и клавиатура — click, как прежде. */
    (function () {
      var ob = gate.querySelector("#sbVaultOpen"), tap = null, tapAt = -1e9;
      ob.addEventListener("pointerdown", function (ev) {
        if (ev.pointerType === "mouse" || ev.button > 0) return;
        tap = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
        try { ob.setPointerCapture(ev.pointerId); } catch (e) { /* без захвата — по click */ }
      });
      ob.addEventListener("pointerup", function (ev) {
        var t = tap; tap = null;
        if (!t || ev.pointerId !== t.id || Math.hypot(ev.clientX - t.x, ev.clientY - t.y) > 24) return;
        tapAt = performance.now(); tryOpen();
      });
      ob.addEventListener("pointercancel", function () { tap = null; });
      ob.addEventListener("click", function () { if (performance.now() - tapAt < 800) return; tryOpen(); });
    })();
    var forgot = gate.querySelector("#sbVaultForgot");
    var spareBox = gate.querySelector("#sbVaultSpare");
    /* Шифр 09.11.2026, решение основателя: «Забыли слово?» — не блок под воротами, а окно системы, как остальные
       листы двери (D-595): код, новое слово ×2 и кнопка переносятся в тело окна (те же поля, те же имена); окно
       закрылось — поля пустеют и уходят обратно, спрятанные. Ответ кода — в самом окне. */
    var spareHome = spareBox && spareBox.parentNode, spareNext = spareBox && spareBox.nextSibling;
    /* ЗАПИСЬ ЗАМКА ИСПОРЧЕНА (D-1801, основатель 18.12.2026): дверь не говорит «неверное слово» — она говорит,
       что случилось, и «Забыли слово?» становится «Восстановить по бумажной копии» (код с листа + новое слово).
       Ничего не стирается. */
    var lockDamaged = false;
    try { lockDamaged = !!(window.sbVault.damaged && window.sbVault.damaged()); } catch (e) { lockDamaged = false; }
    if (lockDamaged && forgot) {
      forgot.textContent = gateText("lock.damagedRestore");
      forgot.setAttribute("data-gk", "lock.damagedRestore");
      errEl.textContent = gateText("lock.damagedSay");
      errEl.classList.add("vg-note");
      errEl.hidden = false;
    }
    if (forgot && spareBox) forgot.addEventListener("click", function () {
      errEl.hidden = true;
      var s = sheet(gateText(lockDamaged ? "lock.damagedRestore" : "lock.forgot"), "", { onClose: function () {
        var kn0 = spareBox.querySelector(".vg-keynote"); if (kn0) kn0.textContent = gateText("lock.codeWhat");
        ["#sbVaultCode", "#sbVaultNew", "#sbVaultNew2"].forEach(function (q) { var x = spareBox.querySelector(q); if (x) x.value = ""; });
        var re = spareBox.querySelector("#sbVaultRecErr"); if (re) re.hidden = true;
        spareBox.hidden = true;
        if (spareHome && spareHome.isConnected) spareHome.insertBefore(spareBox, spareNext && spareNext.parentNode === spareHome ? spareNext : null);
      } });
      s.querySelector(".vg-win-body").appendChild(spareBox);
      spareBox.hidden = false;
      if (lockDamaged) { var kn = spareBox.querySelector(".vg-keynote"); if (kn) kn.textContent = gateText("lock.damaged"); }
      try { spareBox.querySelector("#sbVaultCode").focus(); } catch (e) { /* ignore */ }
    });
    /* ── СТАРЫЙ ПАРОЛЬ В ПОЛЕ «СЛОВО» (D-588) ───────────────────────────
       На устройстве без мира «Открыть» спрашивает профили с прежним
       паролем: подошёл — записи этого профиля сразу уходят под замок, и
       старый пароль становится словом (он ничего не шифровал: store.js §4.5).
       Не подошёл — «неверное слово», и цена ответа та же, что у запертого
       устройства (todayKdf): по времени не узнать, есть ли мир. */
    function freshWrong() {
      busy = false;
      gate.classList.remove("vg-work");
      gate.classList.add("vg-wrong");
      doorWrong();
      errEl.textContent = gateText("lock.wrong");
      errEl.hidden = false;
      field.value = "";
      try { field.focus(); } catch (e) { /* ignore */ }
    }
    function freshTry() {
      var w = field.value;
      var A = window.sbAuth, V = window.sbVault;
      Promise.all([A && A.byWord ? A.byWord(w) : Promise.resolve(null), V.todayKdf ? V.todayKdf(w) : Promise.resolve(null)]).then(function (r) {
        var prof = r[0];
        if (!prof || String(w).length < 4) { freshWrong(); return; }
        try { localStorage.setItem("sysbaby.activeProfile", prof.id); localStorage.setItem("sysbaby.authed", "1"); } catch (e) { /* ignore */ }
        V.lock(w).then(function () {
          try { sessionStorage.setItem("sysbaby.door.moved", "1"); } catch (e) { /* ignore */ }
          window.location.reload();
        }, function () { freshWrong(); });
      }, function () { freshWrong(); });
    }
    /* Строка после переезда: прежние записи под замком, старый пароль — слово. */
    (function movedNote() {
      var moved = false;
      try { moved = sessionStorage.getItem("sysbaby.door.moved") === "1"; sessionStorage.removeItem("sysbaby.door.moved"); } catch (e) { moved = false; }
      if (!moved) return;
      errEl.textContent = gateText("lock.moved");
      errEl.classList.add("vg-note");
      errEl.hidden = false;
    })();

    /* ── ЛИСТЫ ДВЕРИ (D-588) ───────────────────────────────────────────────
       Один лист за раз, поверх деталей двери; закрывается крестиком,
       «Не сейчас» и Escape. Сцена за листом живёт. */
    /* ── ОКНА ДВЕРИ — ОКНА СИСТЕМЫ (основатель 02.11.2026, вечер) ──────────
       «Все окна в воротах должны быть с дизайном системы, со структурой; и
       возможность переносить по экрану». Лист двери — окно той же постройки,
       что окна стола: полоса с ключами (закрыть · свернуть · развернуть),
       имя по середине, тело ниже; переносится за полосу по всему экрану и не
       уходит за край. «Свернуть» у двери — убрать окно (дока у двери нет).
       Стережёт tools/door-for-all-check.mjs (раздел «окна двери»). */
    var LIGHTS_SVG = {
      close: sbZnak("close"),
      min: sbZnak("min"),
      max: sbZnak("max")
    };
    function sheet(title, html, opts) {
      opts = opts || {};
      var old = gate.querySelector(".vg-sheet");
      if (old) { if (old.close) old.close(); else old.remove(); }
      var sh = doc.createElement("div");
      /* D-1433 (основатель 25.11.2026): вопрос-подтверждение — диалог: плотная плита, дверь под ним приглушена
         (opts.dialog). Кнопки «свернуть/развернуть» остаются: их требует door-for-all-check (D-588, «три кнопки
         системы» у «Войти без слова») — снять их значит спорить с законом, решает основатель. */
      sh.className = "vg-sheet" + (opts.dialog ? " vg-dialog" : "");
      sh.innerHTML = '<div class="vg-win" role="dialog" aria-modal="true" aria-label="' + escapeHtml(title) + '">' +
        '<header class="titlebar vg-win-bar">' +
          '<div class="lights">' +
            (opts.locked ? "" : '<button class="light close" type="button" data-sheet-x aria-label="' + escapeHtml(gateText("win.close")) + '">' + LIGHTS_SVG.close + "</button>" +
            '<button class="light min" type="button" data-sheet-x aria-label="' + escapeHtml(gateText("win.minimize")) + '">' + LIGHTS_SVG.min + "</button>") +
            '<button class="light max" type="button" aria-label="' + escapeHtml(gateText("win.maximize")) + '">' + LIGHTS_SVG.max + "</button>" +
          "</div>" +
          '<div class="win-title"><span class="win-name">' + escapeHtml(title) + "</span></div>" +
          '<div class="tb-right"></div>' +
        "</header>" +
        '<div class="vg-win-body">' + html + "</div></div>";
      gate.appendChild(sh);
      var win = sh.querySelector(".vg-win"), bar = sh.querySelector(".vg-win-bar");
      /* Escape закрывает окно, где бы ни был фокус (после переноса пальцем фокус мог уйти с окна) */
      var onEsc = function (ev) { if (ev.key === "Escape" && !opts.locked && sh.parentNode) { ev.stopPropagation(); close(); } };
      var close = function () { doc.removeEventListener("keydown", onEsc, true); if (opts.onClose) { try { opts.onClose(); } catch (e) { /* ignore */ } opts.onClose = null; } if (sh.parentNode) sh.remove(); try { field.focus(); } catch (e) { /* ignore */ } };
      doc.addEventListener("keydown", onEsc, true);
      sh.addEventListener("click", function (ev) { if (!opts.locked && (ev.target === sh || (ev.target.closest && ev.target.closest("[data-sheet-x]")))) close(); });
      var maxBtn = sh.querySelector(".light.max");
      if (maxBtn) maxBtn.addEventListener("click", function () { win.classList.toggle("maximized"); dx = dy = 0; win.style.transform = ""; });
      /* перенос за полосу — по всему экрану, полоса не уходит за край */
      var dx = 0, dy = 0, drag = null;
      function clampMove(nx, ny) {
        win.style.transform = "translate(" + nx + "px," + ny + "px)";
        var r = win.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
        if (r.left < 0) nx -= r.left; else if (r.right > vw) nx -= r.right - vw;
        if (r.top < 0) ny -= r.top; else if (r.top + 48 > vh) ny -= r.top + 48 - vh;
        win.style.transform = "translate(" + nx + "px," + ny + "px)";
        dx = nx; dy = ny;
      }
      bar.addEventListener("pointerdown", function (ev) {
        if (ev.target.closest(".light") || win.classList.contains("maximized")) return;
        drag = { x: ev.clientX, y: ev.clientY, ox: dx, oy: dy, id: ev.pointerId };
        try { bar.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        win.classList.add("dragging");
      });
      bar.addEventListener("pointermove", function (ev) { if (drag) clampMove(drag.ox + ev.clientX - drag.x, drag.oy + ev.clientY - drag.y); });
      var stopDrag = function () { if (!drag) return; drag = null; win.classList.remove("dragging"); };
      bar.addEventListener("pointerup", stopDrag); bar.addEventListener("pointercancel", stopDrag);
      sh.close = close;
      var first = sh.querySelector(".vg-win-body input, .vg-sheet-acts button");
      /* Отложенный фокус окна не выхватывает поле из-под пальцев (как v167):
         человек уже встал в поле окна — фокус остаётся там. */
      setTimeout(function () {
        var a = doc.activeElement;
        if (a && sh.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
        try { (first || sh.querySelector(".light.max, .light.close")).focus(); } catch (e) { /* ignore */ }
      }, 40);
      return sh;
    }
    /* «Не могу войти» на воротах business (core/gate-exit.js, D-1737-HELP-ROOM-REMOVED): шаги — тем же окном ворот, без второй
       разметки листа. Окно только показывает; открыть мир по-прежнему может лишь слово или код восстановления
       (help-gate-exit-no-bypass). */
    window.sbGateSheet = sheet;
    /* ── ОТВЕТ ОКНА ПЕРВОГО СЛОВА — В ОДНУ И ТУ ЖЕ МИНУТУ (D-1357) ────────────
       Основатель 22.11.2026: «Сказать первое слово» там, где мир есть, и регистрация на пустом устройстве — одинаковое
       время. Оба пути делают одну и ту же работу (firstBurn), а ответ показывается ровно в назначенную минуту. Минута
       назначается ДО нажатия, в миг открытия окна, по скорости самого устройства (замер главного потока: 48 ×
       getRandomValues по 64 КиБ, середина семи) — и только по ней: ни мир, ни слово её не меняют. Работа дольше минуты
       (очень медленное устройство) — ответ на ближайшей следующей ступени FIRST_STEP. */
    /* D-1425: поворот ключа пустого устройства растягивает слово один раз, а не два (lockOpen), и мир, который уже есть,
       тратит одну растяжку (firstBurn). Быстрая ступень — на 1,5 с раньше (7,5 → 6 с): там вторая растяжка и была
       остатком пути (замер H4e2: открытие 1,7 с из 7,5 с). Медленные ступени (18 и 30 с) — прежние: на телефоне ×4
       путь и с одной растяжкой 15–17 с, и ступень 14 с переводила бы его на следующую (20 с). Минута по-прежнему
       назначается до нажатия, только по скорости устройства, одна для обоих путей. */
    var FIRST_AT = [[1.6, 9000], [8, 18000], [Infinity, 30000]], FIRST_STEP = 6000, firstAt = 9000;
    /* D-1948: работа, которая кончается у самой грани ступени, выдаёт мир: путь с миром на десятую долю длиннее (замер 1.01.2027:
       4,0–4,6 с против 3,7–3,9 с). Поэтому ступень стоит от работы далеко и назначается до неё, по двум замерам устройства, одинаковым
       в обоих путях: скорость потока и цена слова. ПОСТОЯННАЯ: первая ступень 9 с — вдвое дальше работы быстрого устройства; порог 5 с —
       выше самой дорогой пробы на нём (2,5–3,9 с, проба гуляет на четверть); дороже порога — на ступень позже (9 → 15, 18 → 24). */
    var FIRST_COST = 5000;
    function firstSpeed() {
      var u = new Uint8Array(65536), ms = [], k, i, t;
      try {
        for (k = 0; k < 7; k++) { t = performance.now(); for (i = 0; i < 48; i++) window.crypto.getRandomValues(u); ms.push(performance.now() - t); }
      } catch (e) { return 1; }
      ms.sort(function (a, b) { return a - b; });
      return ms[3];
    }
    /* Передышка главного потока: один кадр и новая задача; в скрытой вкладке кадров нет — не дольше 120 мс. */
    function firstRest() {
      return new Promise(function (ok) { var t = setTimeout(ok, 120); requestAnimationFrame(function () { setTimeout(function () { clearTimeout(t); ok(); }, 0); }); });
    }
    function firstPad(t0) {
      var spent = performance.now() - t0, at = firstAt, V = window.sbVault;
      if (V && V.costMs && V.costMs() > FIRST_COST) at += FIRST_STEP;
      if (spent > at) at += Math.ceil((spent - at) / FIRST_STEP) * FIRST_STEP;
      return new Promise(function (ok) { setTimeout(ok, Math.max(0, at - spent)); });
    }
    function strengthText(w) {
      var V = window.sbVault;
      if (!w) return "";
      if ((V && V.weakWord && V.weakWord(w)) || String(w).length < 10) return gateText("lock.first.weak");
      if (String(w).length < 14) return gateText("lock.first.ok");
      return gateText("lock.first.strong");
    }
    gate.querySelector("#sbVaultFirst").addEventListener("click", function () {
      errEl.hidden = true;
      /* Шифр 09.11.2026 (основатель): «Сказать первое слово» открывает одно и то же
         окно на любом устройстве — ни до, ни после нажатия ни одной строки о том,
         есть ли здесь мир. */
      var s = sheet(gateText("lock.first.title"),
        "<p>" + escapeHtml(gateText("lock.first.body")) + "</p>" +
        '<input type="password" id="sbFirstWord" autocomplete="new-password" placeholder="' + escapeHtml(gateText("lock.first.word")) + '" aria-label="' + escapeHtml(gateText("lock.first.word")) + '">' +
        '<p class="vg-sheet-meta" id="sbFirstStrength" aria-live="polite"></p>' +
        '<input type="password" id="sbFirstWord2" autocomplete="new-password" placeholder="' + escapeHtml(gateText("lock.first.again")) + '" aria-label="' + escapeHtml(gateText("lock.first.again")) + '">' +
        '<p class="vg-sheet-meta" id="sbFirstPm">' + escapeHtml(gateText("lock.first.pm")) + "</p>" +
        '<button type="button" class="vg-sheet-toggle" id="sbFirstNoSave" aria-pressed="false">' + escapeHtml(gateText("lock.first.nosave")) + "</button>" +
        '<p class="vg-err" id="sbFirstErr" role="alert" hidden></p>' +
        /* Беда Б (основатель 17.11.2026, Firefox: «очень долгая пауза, думал, что не получится»): растяжка слова
           и заведение склада — секунды (Chromium ~9 с, Firefox ~13 с до «Защиты мира»), а ворота думали под
           окном, где их не видно. Отклик — сразу, в самом окне: строка «Считаю — эта задержка здесь нарочно» и
           кнопка «занята». Одна и та же в обоих путях (мир есть / нет) — ни строки о том, есть ли здесь мир. */
        '<p class="vg-sheet-meta vg-busy" id="sbFirstBusy" role="status" aria-live="polite" hidden></p>' +
        '<div class="vg-sheet-acts"><button type="button" class="main" id="sbFirstGo">' + escapeHtml(gateText("lock.menu.first")) + '</button><button type="button" data-sheet-x>' + escapeHtml(gateText("lock.notNow")) + "</button></div>");
      var w1 = s.querySelector("#sbFirstWord"), w2 = s.querySelector("#sbFirstWord2"), st = s.querySelector("#sbFirstStrength"), er = s.querySelector("#sbFirstErr");
      /* D-1357: минута ответа — по скорости устройства, до нажатия. */
      (function () { var sp = firstSpeed(); for (var q = 0; q < FIRST_AT.length; q++) if (sp < FIRST_AT[q][0]) { firstAt = FIRST_AT[q][1]; break; } })();
      /* D-1356: пока пишется слово — замер устройства и поток склада готовятся (одинаково с миром и без). */
      try { if (window.sbVault && window.sbVault.warm) window.sbVault.warm(); } catch (e) { /* без подготовки — поворот сделает сам */ }
      w1.addEventListener("input", function () { st.textContent = strengthText(w1.value); });
      s.querySelector("#sbFirstNoSave").addEventListener("click", function () {
        var on = this.getAttribute("aria-pressed") !== "true";
        this.setAttribute("aria-pressed", on ? "true" : "false");
        [w1, w2].forEach(function (x) { x.setAttribute("autocomplete", on ? "one-time-code" : "new-password"); });
      });
      var going = false, bz = s.querySelector("#sbFirstBusy"), goBtn = s.querySelector("#sbFirstGo");
      function busy(on) {
        bz.textContent = on ? gateText("lock.busy") : ""; bz.hidden = !on;
        goBtn.setAttribute("aria-busy", on ? "true" : "false"); goBtn.disabled = !!on; goBtn.classList.toggle("vg-busy-btn", !!on);
      }
      function say(k) { busy(false); er.textContent = gateText(k); er.hidden = false; }
      function go() {
        if (going) return;
        er.hidden = true;
        var w = w1.value;
        if (String(w).length < 4) { say("lock.first.short"); return; }
        if (w !== w2.value) { say("lock.mismatch"); return; }
        going = true;
        var pressAt = performance.now();
        if (door && door.quiet) door.quiet();
        busy(true);
        gate.classList.add("vg-work");
        /* H4e7 (основатель 30.11.2026: «При регистрации видео слой загрузки должен показываться сразу после нажатия»):
           слой «Рождения» встаёт здесь, до развилки, — одинаково на пустом устройстве и там, где дом уже есть (D-1357);
           уходит в миг ответа (sbBirth.end: принято — тает, отказ — гаснет коротко). */
        try { if (window.sbBirth && window.sbBirth.begin) window.sbBirth.begin(); } catch (e) { /* без слоя ворота те же */ }
        var birthEnd = function () { try { if (window.sbBirth && window.sbBirth.end) window.sbBirth.end(); } catch (e) { /* без слоя ворота те же */ } };
        /* Мир здесь уже есть: второго мира ячейки носителя не держат (D-351), и
           окно отвечает тем же, чем отвечает любая неудача запирания, и не раньше,
           чем отвечает запирание пустого устройства (две растяжки слова).
           Ни слова о том, что мир есть: см. «Шифр 09.11» в STATUS. */
        if (window.sbVault.isLocked()) {
          /* D-1356: две растяжки той же цены, что у поворота пустого устройства (замер этого сеанса). */
          var V0 = window.sbVault, burn2 = V0.firstBurn ? function () { return V0.firstBurn(w).catch(function () { return null; }); }
            : function () { var b = function () { return V0.todayKdf ? V0.todayKdf(w).catch(function () { return null; }) : Promise.resolve(null); }; return b().then(b); };
          burn2().then(function () { return firstPad(pressAt); }).then(function () { going = false; gate.classList.remove("vg-work"); say("lock.first.fail"); birthEnd(); });
          return;
        }
        /* Замок закрывает сеанс — мир тут же открывается тем же словом. */
        var padded = function (f) { return function (v) { return firstPad(pressAt).then(function () { return f(v); }); }; };
        /* D-1425: вход сразу за поворотом ключа — его же ключами, без второй растяжки того же слова. */
        var lockOpen = window.sbVault.lockOpen ? function () { return window.sbVault.lockOpen(w); }
          : function () { return window.sbVault.lock(w).then(function () { return window.sbVault.unlock(w); }); };
        /* D-1357: всё, что стоит времени (язык двери, вопрос о месте на диске), — до ступени; после неё — только
           показать ответ, синхронно, как показывает отказ. */
        var quota = null;   /* { q } */
        lockOpen().then(function (okp) {
          if (okp) {
            try { localStorage.setItem("sysbaby.authed", "1"); } catch (e) { /* ignore */ }
            /* D-1356: открытие и язык стола — двумя кусками, с кадром между ними: одним куском слабый телефон замирал на четверть секунды. */
            return firstRest().then(function () { adoptDoorLangIfNone(); return guardQuota(); }).then(function (q) { quota = { q: q }; return okp; });
          }
          return okp;
        }).then(padded(function (okp) {
          gate.classList.remove("vg-work");
          if (!okp) { going = false; say("lock.first.fail"); birthEnd(); return; }
          /* D-1648: ответ — в то же окно первого слова (не новым поверх закрытого): по кадру не понять, есть ли мир (D-1357). */
          worldGuard(function () {
            openedGate();
            /* Крючок «Дом — мой» (D-800): первое слово сказано, мир создан,
               стол открыт. Ворота уже ушли — знакомство на них не видно. */
            window.sbFirstWordAt = Date.now();
            var fwLang = gateLang();
            try { fwLang = localStorage.getItem("sysbaby.i18n.lang") || fwLang; } catch (e) { /* язык двери */ }
            sbEvent("sb:first-word", { at: window.sbFirstWordAt, lang: fwLang });
          }, quota, s);
          /* «Защита мира» уже в разметке — «Рождение» тает над ней (H4e7) */
          birthEnd();
        }), padded(function () { going = false; gate.classList.remove("vg-work"); say("lock.first.fail"); birthEnd(); }));
      }
      s.querySelector("#sbFirstGo").addEventListener("click", go);
      [w1, w2].forEach(function (x) { x.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); go(); } }); });
    });
    gate.querySelector("#sbVaultGuest").addEventListener("click", function () {
      /* 29 (раунд 17): дверь с полоской света и замочной скважиной вдвое меньше — над словами. */
      var s = sheet(gateText("lock.guest.title"),
        '<div class="vg-guest-pic" aria-hidden="true"><svg viewBox="0 0 120 96"><rect class="vg-gd-leaf" x="40" y="8" width="40" height="80" rx="4"/><line class="vg-gd-slit" x1="80" y1="8" x2="80" y2="88"/><circle class="vg-gd-hole" cx="72" cy="51.5" r="1.5"/><path class="vg-gd-hole" d="M71.5 52.5h1l.5 3h-2z"/></svg></div>' +
        '<p class="vg-guest-lead">' + escapeHtml(gateText("lock.guest.body")) + "</p>" +
        '<div class="vg-sheet-acts"><button type="button" class="main" id="sbGuestGo">' + escapeHtml(gateText("lock.guest.go")) + '</button><button type="button" data-sheet-x>' + escapeHtml(gateText("lock.notNow")) + "</button></div>", { dialog: true });
      s.querySelector("#sbGuestGo").addEventListener("click", function () {
        /* Гость — в пространство без следа: свой отсек хранилища, который
           уходит вместе с вкладкой (§1.3). Одинаково на устройстве с миром и
           без него. */
        try {
          sessionStorage.setItem("sysbaby.space", "incognito");
          /* Отсек — в памяти вкладки (решение основателя 05.11): «вошёл» и
             «загрузка видена» фасад ставит сам по флагу гостя; на диск не пишется ничего.
             Гость говорит на языке двери (D-327): своего у него нет — язык
             идёт флагом сеанса рядом с sysbaby.space. */
          sessionStorage.setItem("sysbaby.space.guest", "1");
          if (!sessionStorage.getItem("sysbaby.space.lang")) sessionStorage.setItem("sysbaby.space.lang", gateLang());
        } catch (e) { /* хранилище закрыто — гостя нет */ }
        window.location.reload();
      });
    });
    gate.querySelector("#sbVaultAbout").addEventListener("click", function () {
      var items = ["lock.about.w1", "lock.about.w2", "lock.about.w3", "lock.about.w4", "lock.about.w5"];
      sheet(gateText("lock.menu.about"),
        "<p>" + escapeHtml(gateText("lock.about.body")) + "</p>" +
        '<p class="vg-sheet-h">' + escapeHtml(gateText("lock.about.weak")) + "</p>" +
        '<ul class="vg-sheet-list">' + items.map(function (k) { return "<li>" + escapeHtml(gateText(k)) + "</li>"; }).join("") + "</ul>" +
        '<div class="vg-sheet-acts"><button type="button" class="main" data-sheet-x>' + escapeHtml(gateText("lock.ok")) + "</button></div>");
    });

    /* ── «ЗАЩИТА МИРА» (D-592) ─────────────────────────────────────────────
       Один экран сразу после первого слова, до стола: код восстановления (на
       бумаге, не фотографировать), расширения, общий браузер и «не очищайте
       данные сайта». Строка про Safari — только в Safari; про приватное окно
       — только когда браузер дал сайту крошечное хранилище. «Сделать код» —
       стол и сразу окно замка у кода; «Войти» — стол. Охраняется
       tools/world-guard-check.mjs. */
    function guardQuota() {
      return navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().then(function (e) { return e && e.quota; }, function () { return null; }) : Promise.resolve(null);
    }
    /* known — { q } уже спрошенный объём (D-1357): лист встаёт в той же задаче, без ожидания. */
    function worldGuard(done, known, host) {
      var ua = navigator.userAgent || "";
      var safari = /safari/i.test(ua) && !/chrome|chromium|crios|fxios|android|edg/i.test(ua);
      var est = known ? { then: function (f) { f(known.q); } } : guardQuota();
      est.then(function (quota) {
        var priv = typeof quota === "number" && quota > 0 && quota < 300 * 1048576;
        var body = '<ul class="vg-sheet-list">' +
            "<li>" + escapeHtml(gateText("lock.guard.code")) + "</li>" +
            "<li>" + escapeHtml(gateText("lock.guard.ext")) + "</li>" +
            "<li>" + escapeHtml(gateText("lock.guard.shared")) + "</li>" +
            (safari ? '<li id="sbGuardSafari">' + escapeHtml(gateText("lock.guard.safari")) + "</li>" : "") +
            (priv ? '<li id="sbGuardPrivate">' + escapeHtml(gateText("lock.guard.private")) + "</li>" : "") +
          "</ul>" +
          '<div class="vg-sheet-acts"><button type="button" class="main" id="sbGuardCode">' + escapeHtml(gateText("lock.guard.makeCode")) + '</button><button type="button" id="sbGuardGo">' + escapeHtml(gateText("lock.guard.go")) + "</button></div>";
        var s, escStop = null;
        if (host && host.parentNode && host.querySelector(".vg-win-body")) {
          /* D-1648: то же окно — новое имя и тело; закрыть и свернуть нельзя, как у окна решения ({ locked }). */
          s = host;
          var gt = gateText("lock.guard.title"), nm = s.querySelector(".win-name"), wn = s.querySelector(".vg-win");
          if (nm) nm.textContent = gt;
          if (wn) wn.setAttribute("aria-label", gt);
          Array.prototype.forEach.call(s.querySelectorAll(".light.close, .light.min"), function (b) { b.remove(); });
          s.querySelector(".vg-win-body").innerHTML = body;
          /* Escape не закрывает окно решения: окно ловит его раньше документа (захват на window). */
          escStop = function (ev) { if (ev.key === "Escape" && s.parentNode) ev.stopPropagation(); };
          window.addEventListener("keydown", escStop, true);
        } else s = sheet(gateText("lock.guard.title"), body, { locked: true });   /* решение — одной из двух кнопок */
        s.classList.add("vg-guard");
        var left = false;
        var leave = function (code) {
          if (left) return;
          left = true;
          if (escStop) window.removeEventListener("keydown", escStop, true);
          if (s.parentNode) s.remove();
          if (code) doc.addEventListener("sysbaby:door-gone", function () { setTimeout(function () { if (window.sbOpenAccountAt) window.sbOpenAccountAt("#sbLockSpare"); }, 400); }, { once: true });
          done();
        };
        s.querySelector("#sbGuardCode").addEventListener("click", function () { leave(true); });
        s.querySelector("#sbGuardGo").addEventListener("click", function () { leave(false); });
      });
    }

    /* Дверь снимается, когда разошлась диафрагма И сцена доиграла открытие
       (D-581): иначе человек увидел бы, как открытие обрывается на полпути.
       Сцена своё «доиграла» говорит сама; потолок держит doors.js. */
    function openedGate() {
      /* Шифр 09.11.2026, решение основателя: знак занавеса первого входа встаёт ровно туда, где в миг открытия стоял знак
         ворот (с клавиатурой — уменьшенный знак, как он виден): ворота → занавес → стол — один непрерывный знак */
      try {
        var mh = gate.querySelector("#sbVaultScene"), mm = mh && mh.querySelector("[data-mark]"), mb = mh && mh.querySelector('canvas[data-d="blk"]');
        if (mm && mb && (door && door.name) === "shifr") {
          var ma = String(mm.getAttribute("data-mark")).split(",").map(Number), mt = getComputedStyle(mb).transform, MM = new DOMMatrix(mt === "none" ? undefined : mt), mr = mh.getBoundingClientRect();
          var mp = MM.transformPoint(new DOMPoint(ma[0], ma[1]));
          if (ma.length === 3 && ma[2] > 0) runCurtain.mark = { x: mr.left + mp.x, y: mr.top + mp.y, s: ma[2] * MM.a };
        }
        /* знак занавеса встаёт на место сразу, ещё под уходящими воротами: между воротами и занавесом другого знака нет */
        if (runCurtain.mark && !(window.sbDB && window.sbDB.get && window.sbDB.get("sysbaby.boot.seen") === "1")) curtainMark(runCurtain.mark, false);
      } catch (e) { runCurtain.mark = null; }
      gate.classList.add("vg-open");
      var iris = false, scene = !door, left = false;
      var go = function () {
        if (left || !iris || !scene) return;
        left = true;
        window.removeEventListener("resize", placeCluster);
        window.removeEventListener("sb-gate-inv", placeCluster);
        if (window.visualViewport) { window.visualViewport.removeEventListener("resize", placeCluster); window.visualViewport.removeEventListener("scroll", placeCluster); }
        if (door) { door.destroy(); door = null; }
        if (gate.parentNode) gate.remove();
        /* D-1356: занавес и стол — следующей задачей: уход ворот и первая раскладка стола не складываются в одну
           долгую задачу на слабом телефоне. */
        setTimeout(function () {
          onDone();
          /* Дверь ушла — слышат те, кто ждал её ухода (build, имя на панели). */
          try { doc.dispatchEvent(new CustomEvent("sysbaby:door-gone")); } catch (e) { /* ignore */ }
        }, 0);
      };
      setTimeout(function () { iris = true; go(); }, 980);
      gate.addEventListener("transitionend", function (ev) { if (ev.propertyName === "transform") { iris = true; go(); } });
      if (door) door.open(function () { scene = true; go(); });
    }
    var recBtn = gate.querySelector("#sbVaultRecover"), errEl0 = errEl;
    if (recBtn && window.sbVault.recover) recBtn.addEventListener("click", function () {
      if (busy) return;
      var errEl = gate.querySelector("#sbVaultRecErr") || errEl0;   /* Шифр 09.11: ответ кода — в окне «забыли слово?» */
      var code = gate.querySelector("#sbVaultCode").value;
      var n1 = gate.querySelector("#sbVaultNew").value, n2 = gate.querySelector("#sbVaultNew2").value;
      errEl.hidden = true;
      if (String(n1).length < 4) { errEl.textContent = gateText("lock.short"); errEl.hidden = false; return; }
      if (n1 !== n2) { errEl.textContent = gateText("lock.mismatch"); errEl.hidden = false; return; }
      busy = true;
      gate.classList.remove("vg-wrong");
      gate.classList.add("vg-work");
      window.sbVault.recover(code, n1).then(function (okp) {
        busy = false;
        gate.classList.remove("vg-work");
        if (!okp) {
          if (window.sbKnock) window.sbKnock.note();
          gate.classList.add("vg-wrong");
          if (door) door.wrong();
          errEl.textContent = gateText("lock.codeWrong");
          errEl.hidden = false;
          return;
        }
        openedGate();
        setTimeout(function () {
          if (window.showToast) window.showToast(tr("lock.spare"), tr("lock.codeUsed"), "", true, "", "event");
        }, 1400);
      }, function (e) {
        busy = false;
        gate.classList.remove("vg-work");
        /* Код не проверялся: писать сейчас может другая вкладка (D-353, шаг 4). */
        if (e && e.message === "writer") { errEl.textContent = gateText("lock.readerDoor"); errEl.hidden = false; return; }
        /* Без Web Locks код не проверялся и ничего не записано (A1). */
        if (e && e.message === "nolocks") { errEl.textContent = gateText("lock.noLocks"); errEl.hidden = false; return; }
        /* Запись замка испорчена, а носителя с её параметрами нет — восстановить на этом устройстве нечем (D-1801). */
        if (e && e.message === "damaged") { errEl.textContent = gateText("lock.damagedNone"); errEl.hidden = false; return; }
        gate.classList.add("vg-wrong");
        if (door) door.wrong();
        errEl.textContent = gateText("lock.codeWrong");
        errEl.hidden = false;
      });
    });
    field.addEventListener("keydown", function (ev) { if (ev.key === "Enter") tryOpen(); });
    /* Отложенный фокус не выхватывает поле из-под пальцев: только если
       человек ещё не стоит в другом поле или кнопке (лист, меню). */
    setTimeout(function () {
      var a = doc.activeElement;
      if (a && a !== field && /^(INPUT|TEXTAREA|BUTTON|SELECT)$/.test(a.tagName)) return;
      try { field.focus(); } catch (e) { /* ignore */ }
    }, 60);
  }

  /* ── ВИД СИСТЕМЫ ВОССТАНАВЛИВАЕТСЯ ОДНОЙ ФУНКЦИЕЙ (D-164) ────────────────
     Раньше это делал только загрузчик, и одного раза хватало: настройки
     лежали открыто и были доступны с первого мига. С поправкой основателя
     («абсолютно все данные должны быть не видны!») они лежат под замком, и до
     пароля система не знает ни обоев, ни языка. Значит восстановление вида
     случается ДВАЖДЫ — при загрузке и при открытии замка, — а раз так, оно
     обязано быть ОДНОЙ функцией: два места разошлись бы в первый же выпуск.
     Тот же довод, по которому applyMood когда-то свели в одну (D-127). */
  window.sbApplyStoredAppearance = function () {
    var savedTheme = window.sbDB ? window.sbDB.get(THEME_KEY) : null;
    /* Режим по умолчанию — у издания (spec/data/os-editions.json → core/edition.js, D-1731): business home светлый, пока
       человек не выбрал сам. У personal издания нет — по умолчанию тёмный, как было. */
    var edMode = window.SB_EDITION && window.SB_EDITION.mode === "light" && savedTheme == null ? "light" : "dark";
    root.setAttribute("data-theme", window.sbIncognitoActive ? (window.SB_EDITION && window.SB_EDITION.mode === "light" ? "light" : "dark") : (savedTheme === "light" ? "light" : (savedTheme === "dark" ? "dark" : edMode)));
    /* Шов ставит сама комната: applyMood → wpStart → wpTick. */
    applyMood(window.sbGetWallpaperMood());
    ["motion", "dnd", "autohide", "transparency"].forEach(function (k) { applyControl(k, window.sbGetControlToggle(k)); });
    /* Сторона кнопок — до первого показа окон, иначе они успели бы встать
       слева и переехать на глазах (D-153). */
    window.sbSetControlSide(window.sbGetControlSide());
    if (typeof window.sbSetBrightness === "function" && typeof window.sbGetBrightness === "function") {
      try { window.sbSetBrightness(window.sbGetBrightness()); } catch (e) { /* ignore */ }
    }
    /* D-1356: язык (перевод и перестройка стола) — следующей задачей: вид и язык не складываются в одну долгую
       задачу на слабом телефоне. */
    if (typeof window.sbApplyLang === "function") setTimeout(function () { try { window.sbApplyLang(); } catch (e) { /* ignore */ } }, 0);
  };

  /* ---- cinematic curtain ---- */
  /* Шифр 09.11.2026, решение основателя (видео демо 5): знак занавеса первого входа — тот же знак, что у ворот, на том же
     месте и того же размера через весь путь. Он выходит из «сцены» занавеса в сам занавес (фраза и журнал его не двигают),
     встаёт на место знака ворот ещё в миг их открытия (openedGate) и виден без «влёта»; до этого знака у занавеса нет
     вовсе — под уходящими воротами не мелькает второй знак ниже. Фраза и журнал раскладываются вокруг (сдвиг сцены).
     Без знака ворот (другая дверь) — знак занавеса как прежде над фразой. Стережёт tools/shifr-door-check.mjs (раздел 9). */
  function curtainMark(gm, withStage) {
    var curtain = $("#sbCurtain"); if (!curtain) return;
    var stage = curtain.querySelector(".cur-stage"), mk = curtain.querySelector(".cur-mark"), sv = mk && mk.querySelector("svg"), logEl = $("#sbCurtainLog");
    if (gm && mk && sv && stage) {
      var svgS = gm.s / 0.7988, box = svgS + 8;   /* знак в svg занимает 10,06…89,94 из 100 */
      if (mk.parentNode !== curtain) { mk.style.zIndex = getComputedStyle(stage).zIndex; curtain.appendChild(mk); }
      mk.style.width = mk.style.height = box.toFixed(2) + "px"; sv.style.width = sv.style.height = svgS.toFixed(2) + "px";
      mk.style.animation = "none"; mk.style.opacity = "1"; mk.style.bottom = "auto";
      mk.style.left = gm.x.toFixed(2) + "px"; mk.style.top = gm.y.toFixed(2) + "px"; mk.style.transform = "translate(-50%,-50%)";
      curtain.setAttribute("data-mark-at", gm.x.toFixed(2) + "," + gm.y.toFixed(2) + "," + gm.s.toFixed(3));
      curtainMark.at = gm;
    }
    var at = curtainMark.at;
    if (withStage && at && stage && mk && mk.parentNode === curtain) {
      stage.style.transform = ""; if (logEl) logEl.style.transform = "";
      var sr = stage.getBoundingClientRect(), dx = at.x - (sr.left + sr.width / 2), dy = at.y - (sr.top - 26 - mk.offsetHeight / 2);
      stage.style.transform = "translate(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px)";
      if (logEl) logEl.style.transform = "translate(calc(-50% + " + dx.toFixed(2) + "px)," + dy.toFixed(2) + "px)";
    }
    curtain.classList.add("cur-placed");
  }
  function runCurtain(onDone) {
    var gated = runCurtain._gated;
    if (!gated) {
      runCurtain._gated = true;
      var again = function () { runCurtain(onDone); };
      runVaultGate(again);
      return;
    }
    var curtain = $("#sbCurtain");
    if (!curtain) { onDone(); return; }
    var cellHost = $("#sbCurtainCells"), logHost = $("#sbCurtainLog");
    var cells = [], i;
    if (cellHost) {
      cellHost.innerHTML = "";
      for (i = 0; i < CELLS; i++) {
        var c = doc.createElement("span");
        c.className = "cur-cell";
        c.textContent = " ";
        cellHost.appendChild(c);
        cells.push(c);
      }
    }
    var locked = new Array(CELLS).fill(false);
    var target = padCenter(gateClaim());
    var timers = [];
    var noiseRaf = 0;
    var finished = false;
    var skipArmed = false;

    var isReduced = systemReduced() || reduced();
    var deepLink = /[?&]open=/.test(entrySearch()) && rawGet("sysbaby.authed");
    var returning = window.sbDB && window.sbDB.get("sysbaby.boot.seen") === "1";
    /* ── ЗАНАВЕС — ТОЛЬКО ПРИ ПЕРВОМ ВХОДЕ В МИР (Шифр 09.11.2026, решение основателя) ──
       Знак, слоган и журнал загрузки показываются один раз — при самом первом входе в этот мир на этом устройстве;
       дальше после ворот сразу стол. Отметка «первый вход был» (sysbaby.boot.seen) лежит в самом мире: у запертого
       мира она уезжает в его ячейку вместе с остальными записями (store.js, граница замка) и до верного слова
       не читается. Занавес при этом — тёмная крышка без знака, слов и журнала, пока стол не проявится
       (как и прежде — не по таймеру). Стережёт tools/os-boot-truth.mjs. */
    var quiet = !!returning;
    if (quiet) curtain.classList.add("cur-quiet");
    /* Шифр 09.11.2026, решение основателя: знак занавеса — на месте и в размере знака ворот в миг открытия (openedGate);
       фраза и журнал сдвигаются вместе с ним и раскладываются вокруг. Стережёт tools/shifr-door-check.mjs (раздел 9). */
    if (!quiet) { var gm0 = runCurtain.mark; runCurtain.mark = null; curtainMark(gm0, true); }
    /* On a phone the full 5.9 s sequence reads as a hung page rather than as an
       opening: the screen is dark, there is no progress and no page chrome to
       reassure. Measured on a throttled handset, the desktop arrived at 8.3 s.
       Compact layouts therefore take the short path — the same one a deep link
       takes. The sequence is unchanged on anything with a real window. */
    var shortPath = deepLink || compact();

    function noise() {
      if (finished) return;
      for (var j = 0; j < CELLS; j++) {
        if (locked[j]) continue;
        if (Math.random() < 0.35) cells[j].textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      noiseRaf = setTimeout(noise, 70);
    }

    function lockSentence(text, from, to, cb) {
      target = padCenter(text);
      var idx = [];
      for (var j = 0; j < CELLS; j++) idx.push(j);
      var span = Math.max(1, to - from);
      idx.forEach(function (j, n) {
        var t = from + (span * (n / CELLS)) + Math.random() * 90;
        timers.push(setTimeout(function () {
          if (finished) return;
          locked[j] = true;
          if (cells[j]) {
            cells[j].textContent = target[j];
            cells[j].classList.remove("broken");
            cells[j].classList.add("locked", "settle");
            (function (cell) {
              timers.push(setTimeout(function () { cell.classList.remove("settle"); }, 360));
            }(cells[j]));
          }
        }, t));
      });
      /* the code is the material, never the subject: it steps back to 8%
         the moment a sentence starts owning the frame */
      timers.push(setTimeout(function () { curtain.classList.add("said"); }, from));
      timers.push(setTimeout(function () { if (cb) cb(); }, to + 120));
    }

    function fragment(at) {
      timers.push(setTimeout(function () {
        if (finished) return;
        curtain.classList.remove("said");
        for (var j = 0; j < CELLS; j++) {
          locked[j] = false;
          if (!cells[j]) continue;
          cells[j].classList.remove("locked", "settle");
          cells[j].classList.add("broken");
        }
      }, at));
      /* the characters let go before they drop back into the flow */
      timers.push(setTimeout(function () {
        if (finished) return;
        for (var j = 0; j < CELLS; j++) if (cells[j]) cells[j].classList.remove("broken");
      }, at + 420));
    }

    /* The network behind the sequence. Points drift; a line is drawn between
       two of them when they are close enough to be neighbours. Nothing is
       placed and nothing is choreographed — it is the one image that says
       what the next five seconds are about, connections being made, before a
       single word has assembled. Lines only, so it never competes with the
       sentence for either attention or frames.

       The backing store is capped at 1.25x rather than the device's own
       ratio: this draws hairlines at eight per cent opacity, and at full
       resolution that is millions of pixels cleared and redrawn every frame
       on the one screen already animating thirty-five character cells. A
       hairline at 1.25x is a hairline, and it costs four fifths less. */
    function runNetwork() {
      var net = $("#sbCurtainNet");
      if (!net || isReduced || quiet || !net.getContext) return function () { };
      var g = net.getContext("2d");
      if (!g) return function () { };
      var P = null, dpr = 1, alive = true;
      function size() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.25);
        net.width = Math.floor(window.innerWidth * dpr);
        net.height = Math.floor(window.innerHeight * dpr);
      }
      P = [];
      for (var q = 0; q < 12; q++) {
        P.push({ x: Math.random(), y: Math.random(), a: Math.random() * 6.283,
                 s: 1.8e-5 + Math.random() * 2.6e-5 });
      }
      /* Twenty-four frames a second. The points take half a minute to cross
         the screen, so anything faster redraws an identical picture — and
         during the boot every frame not spent here is one the sentence can
         have. */
      var STEP = 1000 / 24, painted = -1e9;
      function frame(ms) {
        if (!alive) return;
        requestAnimationFrame(frame);
        if (ms - painted < STEP) return;
        painted = ms;
        var W = net.width, H = net.height;
        g.clearRect(0, 0, W, H);
        /* squared distance against a squared radius: the comparison is the
           same and the square root is not taken sixty-six times a frame */
        var reach = Math.min(W, H) * 0.40, reach2 = reach * reach;
        var n = P.length, xs = new Float64Array(n), ys = new Float64Array(n), i, j;
        for (i = 0; i < n; i++) {
          xs[i] = (P[i].x + Math.cos(P[i].a + ms * P[i].s) * 0.14) * W;
          ys[i] = (P[i].y + Math.sin(P[i].a + ms * P[i].s * 1.3) * 0.14) * H;
        }
        g.strokeStyle = "rgba(158,204,226,0.085)";
        g.lineWidth = dpr * 0.8;
        g.beginPath();
        for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
          var dx = xs[j] - xs[i], dy = ys[j] - ys[i];
          if (dx * dx + dy * dy > reach2) continue;
          g.moveTo(xs[i], ys[i]); g.lineTo(xs[j], ys[j]);
        }
        g.stroke();
      }
      size();
      window.addEventListener("resize", size);
      requestAnimationFrame(frame);
      requestAnimationFrame(function () { net.classList.add("on"); });
      return function () { alive = false; window.removeEventListener("resize", size); };
    }
    var stopNetwork = runNetwork();

    /* Журнал занавеса — та же лента шагов, что читают приборы. Строка
       появляется, КОГДА шаг закончился, и несёт его настоящее число.
       Неудавшийся шаг остаётся на экране помеченным: исчезнувшая строка
       читается как «этого и не было». */
    function paintLog() {
      if (!logHost) return;
      logHost.innerHTML = "";
      function line(step) {
        var d = doc.createElement("div");
        d.className = "cur-log-line" + (step.ok ? "" : " failed");
        /* Шифр 09.11.2026: ярлык строки — на языке системы, как и её подробность (не «desktop готов») */
        var LAB = { storage: "boot.l.storage", session: "boot.l.session", appearance: "boot.l.appearance", apps: "boot.l.apps", data: "boot.l.data", desktop: "boot.l.desktop" };
        var lab = LAB[step.id] ? tr(LAB[step.id]) : step.id; if (!lab || lab === LAB[step.id]) lab = step.id;
        var pad = (lab + "            ").slice(0, 12);
        d.textContent = pad + step.detail + (step.ok ? "" : "   ✗");
        d.setAttribute("data-step", step.id);
        logHost.appendChild(d);
        requestAnimationFrame(function () { d.classList.add("on"); });
      }
      (window.sbBoot && window.sbBoot.steps ? window.sbBoot.steps : []).forEach(line);
      doc.addEventListener("sysbaby:boot-step", function (e) { line(e.detail); });
    }

    function lift() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      if (noiseRaf) clearTimeout(noiseRaf);
      /* уходит только чистая фраза: ни одной клетки шума в последнем кадре (Шифр 09.11.2026) */
      if (!quiet) { target = padCenter(gateClaim()); for (var j = 0; j < CELLS; j++) { locked[j] = true; if (cells[j]) { cells[j].textContent = target[j]; cells[j].classList.add("locked"); cells[j].classList.remove("broken"); } } }
      if (window.sbDB) window.sbDB.set("sysbaby.boot.seen", "1");
      curtain.classList.add("lifting");
      stopNetwork();                 /* stop drawing before the canvas detaches */
      ghostResidue();
      setTimeout(function () { if (curtain.parentNode) curtain.parentNode.removeChild(curtain); }, 1100);
      onDone();
    }

    /* Водяного знака после подъёма занавеса больше нет (v47.1): фраза
       витрины ушла в приложение build по слову основателя, а своей подписи
       столу не нужно — стол и есть система. Функция оставлена пустой
       намеренно, чтобы точка вызова в lift() рассказывала историю. */
    function ghostResidue() { /* снято по слову основателя, v47.1 */ }

    /* ── ЗАНАВЕС ЖДЁТ НЕ СИГНАЛА, А ГОТОВОГО СТОЛА (v59) ──────────────────
       ПОВОД, дословно от основателя 24.08.2026: «рабочий стол ни в коем
       случае вначале после загрузки не должен моргать. Startup должен
       грузиться до тех пор, пока полностью не прогрузится рабочий стол».

       ЧТО ИЗМЕРЕНО. Занавес начинал уходить на 1518-й миллисекунде — в тот
       миг стол был проявлен на 80%, а ЗНАЧКИ на ШЕСТЬ ПРОЦЕНТОВ. Дальше
       занавес таял целую секунду, а под ним одновременно проявлялись значки:
       две встречные анимации с разными кривыми, и яркость на их сумме
       сначала проваливается, потом возвращается. Это и есть моргание.

       ОТКУДА ВЗЯЛОСЬ. Условие подъёма было «значки ОБЪЯВЛЕНЫ» — событие
       sysbaby:desktop-ready, которое приходит в тот миг, когда классу
       rv-icons только поставили класс. Между «начали проявляться» и
       «проявились» лежит целый переход, и занавес уходил внутри него.

       ЧТО СТАЛО. Ждём не объявления, а СОСТОЯНИЯ: прозрачность стола и слоя
       значков должна дойти до единицы. Это спрашивается у самого экрана, а
       не отсчитывается таймером, — значит, изменится длительность перехода в
       стилях, и условие изменится вместе с ней само.

       ПРЕДОХРАНИТЕЛЬ ОБЯЗАТЕЛЕН. Если слой не появится или переход застрянет,
       ждать вечно нельзя: занавес — это то, что стоит между человеком и его
       системой. Через LIFT_WAIT_CAP поднимаем в любом случае. Моргание —
       беда, запертый вход — беда несравнимо большая. */
    var LIFT_WAIT_CAP = 4000;
    var sequenceDone = false, iconsRevealed = root.classList.contains("rv-icons");
    function maybeLift() { if (sequenceDone && iconsRevealed) lift(); }

    function layerSettled(id) {
      var el = doc.getElementById(id);
      if (!el) return true;                       /* слоя нет — ждать нечего */
      var o = parseFloat(window.getComputedStyle(el).opacity);
      return !(o >= 0) || o > 0.99;
    }
    function waitForDesktop(startedAt) {
      if (finished) return;
      if (layerSettled("desktop") && layerSettled("sbIconLayer")) { iconsRevealed = true; maybeLift(); return; }
      if (now() - startedAt > LIFT_WAIT_CAP) { iconsRevealed = true; maybeLift(); return; }
      requestAnimationFrame(function () { waitForDesktop(startedAt); });
    }
    doc.addEventListener("sysbaby:desktop-ready", function () { waitForDesktop(now()); });

    function endSequence() { sequenceDone = true; maybeLift(); }

    /* skip: armed only once the sequence has actually started */
    function skip() {
      if (!skipArmed || finished) return;
      timers.forEach(clearTimeout);
      if (noiseRaf) clearTimeout(noiseRaf);
      target = padCenter(gateClaim());
      for (var j = 0; j < CELLS; j++) { locked[j] = true; if (cells[j]) { cells[j].textContent = target[j]; cells[j].classList.add("locked"); } }
      endSequence();
    }
    ["pointerdown", "keydown", "touchstart"].forEach(function (e) { doc.addEventListener(e, skip, true); });

    function begin() {
      skipArmed = true;
      if (quiet) { endSequence(); return; }
      paintLog();
      if (isReduced) {
        target = padCenter(gateClaim());
        for (var j = 0; j < CELLS; j++) { locked[j] = true; if (cells[j]) { cells[j].textContent = target[j]; cells[j].classList.add("locked"); } }
        timers.push(setTimeout(endSequence, 300));
        return;
      }
      noise();
      if (shortPath) { lockSentence(gateClaim(), 140, 640, null); timers.push(setTimeout(endSequence, 900)); return; }
      /* Фраза теперь одна — собирать её из шума дважды значило бы держать
         человека лишние две секунды ради повтора. Полный путь: шум, сборка,
         пауза на прочтение, подъём. */
      lockSentence(gateClaim(), 1150, 1750, null);
      timers.push(setTimeout(endSequence, returning ? 1400 : 3200));
    }

    /* absolute caps */
    var loginVisible = !!$("#sbLogin") && !root.classList.contains("sb-has-session");
    setTimeout(lift, loginVisible ? 20000 : 9000);

    if (loginVisible) doc.addEventListener("sysbaby:login-success", begin, { once: true });
    else begin();
  }

  /* ---- sign-in screen §2.1 ---- */
  function sanitizeUser(v) {
    return String(v || "").toLowerCase().replace(/[^a-z0-9_.\-]/g, "").slice(0, 18);
  }

  function loginSuccess() {
    window.__sbLoginDone = true;
    try { doc.dispatchEvent(new CustomEvent("sysbaby:login-success")); } catch (e) { /* ignore */ }
  }

  function wireLogin() {
    var card = $("#sbLogin");
    if (!card) { loginSuccess(); return; }
    var decoding = $("#sbNameDecoding");
    if (decoding) decoding.textContent = window.sbLoginLine();
    if (root.classList.contains("sb-has-session")) {
      if (card.parentNode) card.parentNode.removeChild(card);
      loginSuccess();
      return;
    }
    /* ── ДВЕРЬ У ВСЕХ · решение D-588 (основатель 02.11.2026, вариант Г) ───
       Одинаковый экран для всех: где замок возможен, первым экраном стоит
       дверь — та же, что у запертого устройства, с меню «Сказать первое
       слово · Войти без слова · Забыли слово · Что это». Карточка «имя +
       пароль» остаётся только там, где замка нет (нет crypto.subtle): там
       нечем запереть, и честнее войти гостем. Охраняется
       tools/door-for-all-check.mjs. */
    if (window.sbVault && window.sbVault.available && window.sbVault.available()) {
      window.__sbOpenDoor = true;
      if (card.parentNode) card.parentNode.removeChild(card);
      loginSuccess();
      return;
    }
    /* ── ПЕРВЫЙ ЭКРАН — ВХОД, И ОН НЕ ВЫДАЁТ ИМЁН · решение D-306 ──────────
       Основатель: «первая страница должна быть обязательно входом для того,
       чтобы посторонний даже не мог подозревать существует ли вообще аккаунт
       у конкретного пользователя». Имя и пароль спрашиваются ВМЕСТЕ. Любой
       отказ звучит одинаково и стоит одинаково: система не знает ответа на
       вопрос «есть ли здесь такое имя», пока не услышала пару (sbAuth.open).
       Регистрация зовётся «Первое слово» и никогда не отвечает «занято»:
       одно имя с другим паролем — это другая система (sbAuth.found).
       Строки — на языке устройства, как у двери замка (D-288): язык системы
       лежит внутри неё, а до входа спрашивать его не у кого.
       Охраняется tools/first-door-check.mjs и tools/os-auth-check.mjs. */
    var step1 = $("#sbLoginStep1"), step2 = $("#sbLoginStep2");
    var nameInput = $("#sbLoginName"), pwInput = $("#sbLoginPw"), err = $("#sbLoginErr");
    var cont = $("#sbLoginContinue"), guest = $("#sbLoginGuest"), foundBtn = $("#sbLoginFound");
    var forgot = $("#sbLoginForgot"), forgotMsg = $("#sbLoginForgotMsg"), eye = $("#sbLoginEye");
    var fName = $("#sbFoundName"), fPw = $("#sbFoundPw"), fPw2 = $("#sbFoundPw2"), fErr = $("#sbFoundErr");
    var fGo = $("#sbFoundGo"), fBack = $("#sbFoundBack");
    /* Отложенный фокус не выхватывает поле из-под пальцев (v167). Карточка
       ставит фокус таймером; под нагрузкой и на слабом телефоне таймер
       срабатывает позже, чем человек начал печатать в другом поле, — и
       остаток набранного уходил в соседнее поле («Пароли не совпадают» у
       «Первого слова»). Фокус ставится, только если человек ещё не стоит ни
       в одном видимом поле этой карточки. Охраняется tools/door-focus-check.mjs. */
    var loginCard = document.getElementById("sbLogin");
    function focusSoon(pick, ms) {
      setTimeout(function () {
        var a = document.activeElement;
        if (a && loginCard && loginCard.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.offsetParent !== null) return;
        var el = pick();
        if (el) { try { el.focus(); } catch (e) { /* поля уже нет — ставить фокус некуда */ } }
      }, ms);
    }

    /* Ряд языков у входа — тот же, что у двери замка; выбор живёт только в
       памяти страницы (gatePick). */
    var mark = $(".login-mark", card);
    if (mark && !$(".vg-langs", card)) mark.insertAdjacentHTML("afterend", gateLangRow());
    gateResay(card);
    card.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-gate-lang]") : null;
      if (!b) return;
      gatePick = b.getAttribute("data-gate-lang");
      gateResay(card);
      if (err) err.textContent = "";
      if (fErr) fErr.textContent = "";
      if (forgotMsg) forgotMsg.textContent = "";
    });

    function cleanName(input) {
      if (!input) return;
      input.addEventListener("input", function () {
        var pos = input.selectionStart;
        input.value = sanitizeUser(input.value);
        try { input.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
      });
    }
    cleanName(nameInput);
    cleanName(fName);
    function onEnter(input, btn) {
      if (input && btn) input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); btn.click(); } });
    }
    onEnter(nameInput, cont); onEnter(pwInput, cont);
    onEnter(fName, fGo); onEnter(fPw, fGo); onEnter(fPw2, fGo);

    function toFound() {
      if (step1) step1.hidden = true;
      if (step2) step2.hidden = false;
      if (fErr) fErr.textContent = "";
      /* Набранное у входа имя переносится — человек не набирает его дважды. */
      if (fName && nameInput && !fName.value) fName.value = nameInput.value;
      if (fName) focusSoon(function () { return fName.value ? fPw : fName; }, 60);
    }
    function toDoor() {
      if (step2) step2.hidden = true;
      if (step1) step1.hidden = false;
      if (err) err.textContent = "";
      if (nameInput) focusSoon(function () { return nameInput; }, 60);
    }
    if (foundBtn) foundBtn.addEventListener("click", toFound);
    if (fBack) fBack.addEventListener("click", toDoor);
    /* Правда вместо «Demo mode» (v47). Сервера нет — восстанавливать пароль
       некому и нечем. Единственные настоящие выходы названы прямо. */
    if (forgot) forgot.addEventListener("click", function () {
      if (forgotMsg) forgotMsg.textContent = gateText("auth.forgot.msg");
    });
    if (eye && pwInput) {
      eye.addEventListener("click", function () {
        var showing = pwInput.type === "text";
        pwInput.type = showing ? "password" : "text";
        eye.setAttribute("aria-pressed", showing ? "false" : "true");
      });
    }

    /* Показать дверь замка и дождаться ответа. Если криптографии браузера
       нет — двери нет тоже: нарисованный замок хуже отсутствующего. */
    function offerLock(done) {
      var step3 = $("#sbLoginStep3", card);
      if (!step3 || !window.sbVault || !window.sbVault.available()) { done(false); return; }
      if (step1) step1.hidden = true;
      if (step2) step2.hidden = true;
      step3.hidden = false;
      var t = $("#sbLockOfferTitle", step3), b = $("#sbLockOfferBody", step3);
      var now = $("#sbLockOfferNow", step3), later = $("#sbLockOfferLater", step3);
      if (t) t.textContent = gateText("auth.lock.title");
      if (b) b.textContent = gateText("auth.lock.body");
      if (now) now.textContent = gateText("auth.lock.now");
      if (later) later.textContent = gateText("auth.lock.later");
      var answered = false;
      function answer(v) { if (answered) return; answered = true; done(v); }
      if (now) now.addEventListener("click", function () { answer(true); });
      if (later) later.addEventListener("click", function () { answer(false); });
      if (later) setTimeout(function () { later.focus(); }, 120);
    }

    function finish(profileId, username) {
      rawSet("sysbaby.authed", "1");
      try { sessionStorage.setItem("sysbaby.session.active", "1"); } catch (e) { /* ignore */ }
      /* Имя — в тот профиль, КУДА входят (D-306). Прежде оно писалось в
         текущий, то есть гостю, и гость видел в полосе чужое имя. */
      if (username && window.sbDB && window.sbDB.setIn && profileId && profileId !== "local") window.sbDB.setIn(profileId, "sysbaby.username", username);
      if (window.sbDB) window.sbDB.flushSync();
      if (profileId && window.sbProfiles && profileId !== window.sbProfiles.current()) {
        window.sbProfiles.switchTo(profileId);
        return;
      }
      if (username && window.sbSetUsername && profileId && profileId !== "local") window.sbSetUsername(username);
      card.classList.add("out");
      setTimeout(function () { if (card.parentNode) card.parentNode.removeChild(card); }, 480);
      root.classList.add("sb-has-session");
      loginSuccess();
    }

    /* ── НОВАЯ СИСТЕМА ГОВОРИТ НА ЯЗЫКЕ ДВЕРИ (D-327) ─────────────────────
       Дверь говорит на языке устройства или на выбранном у неё (D-288), и
       человек заводит систему, читая её слова. Своего языка у новой системы
       нет — и прежде она молча брала английский: русская дверь, английский
       стол. Теперь система без своего языка берёт язык двери; система со
       своим языком говорит на своём — дверь его не трогает. Язык системы —
       одно слово устройства (sysbaby.i18n.lang, под замком — в ячейке):
       его спрашивает полоса, его пишет выбор в Настройках. Выбор у двери
       по-прежнему живёт в памяти страницы, пока человек не вошёл: язык
       записывается, как любое слово системы, в миг входа — и только если
       своего ещё нет. Охраняется tools/first-word-language-check.mjs. */
    function adoptDoorLang() { adoptDoorLangIfNone(); }

    function busy(btn, key) { var was = btn.textContent; btn.disabled = true; btn.textContent = gateText(key); return function () { btn.disabled = false; btn.textContent = was; }; }
    function unavailable(out) {
      if (window.sbAuth && !window.sbAuth.available()) { out.textContent = gateText("auth.err.insecure"); return true; }
      if (!window.sbAuth) { out.textContent = gateText("auth.err.unavailable"); return true; }
      return false;
    }

    /* ВХОД. Один ответ на любой промах: ни экран, ни время не говорят,
       чем именно пара не подошла. */
    if (cont) {
      cont.addEventListener("click", function () {
        if (!err) return;
        err.textContent = "";
        var name = sanitizeUser(nameInput ? nameInput.value : "");
        if (name.length < 2) { err.textContent = gateText("auth.err.name"); return; }
        if (!pwInput || !pwInput.value) { err.textContent = gateText("auth.err.pwEmpty"); return; }
        if (unavailable(err)) return;
        var pw = pwInput.value;
        var done = busy(cont, "auth.in.busy");
        window.sbAuth.open(name, pw).then(function (prof) {
          if (!prof) {
            done();
            err.textContent = gateText("auth.err.pair");
            pwInput.value = "";
            pwInput.focus();
            return;
          }
          finish(prof.id, name);
        })["catch"](function () {
          done();
          err.textContent = gateText("auth.err.pair");
          pwInput.value = "";
          pwInput.focus();
        });
      });
    }

    /* «ПЕРВОЕ СЛОВО». Занятого имени не бывает: та же пара — та же система
       (её хозяин знает пароль), другая пара — другая система. */
    if (fGo) {
      fGo.addEventListener("click", function () {
        if (!fErr) return;
        fErr.textContent = "";
        var name = sanitizeUser(fName ? fName.value : "");
        if (name.length < 2) { fErr.textContent = gateText("auth.err.name"); return; }
        var pw = fPw ? fPw.value : "";
        if (!pw) { fErr.textContent = gateText("auth.err.pwEmpty"); return; }
        if (pw.length < 4) { fErr.textContent = gateText("auth.err.short"); return; }
        if (!fPw2 || fPw2.value !== pw) { fErr.textContent = gateText("auth.err.mismatch"); if (fPw2) { fPw2.value = ""; fPw2.focus(); } return; }
        if (unavailable(fErr)) return;
        var done = busy(fGo, "auth.found.busy");
        window.sbAuth.found(name, pw).then(function (prof) {
          /* ── О ЗАМКЕ ГОВОРЯТ ПРИ ЗНАКОМСТВЕ (D-171) ──────────────────────
             Не требование, а дверь, которую показали: «сейчас» или «потом».
             Заставить человека завести второй пароль в ту же минуту, когда
             он завёл первый, — почти наверняка получить тот же пароль
             дважды, а это хуже, чем никакого замка. */
          offerLock(function (wantsNow) {
            /* Выбор «сейчас» — в память сеанса: вход в свой профиль
               перезагружает страницу, и память страницы его теряла.
               Исполняет его окно замка, когда встанет стол (D-304). */
            if (wantsNow) { try { sessionStorage.setItem("sysbaby.lock.wantNow", "1"); } catch (e) { /* ignore */ } }
            if (prof && prof.id) adoptDoorLang();
            finish(prof ? prof.id : null, name);
          });
        })["catch"](function () {
          done();
          fErr.textContent = gateText("auth.err.found");
        });
      });
    }
    if (guest) {
      guest.addEventListener("click", function () {
        guest.disabled = true;
        adoptDoorLang();
        finish("local", null);
      });
    }
    if (nameInput) focusSoon(function () { return nameInput; }, 120);
  }

  /* sign-out farewell (§2.1) */
  window.sbSignOut = function () {
    /* Вышедший гость по ссылке витрины больше не гость этой вкладки (D-588). */
    try { sessionStorage.removeItem("sysbaby.guest.tab"); } catch (e) { /* ignore */ }
    /* Выход закрывает сеанс мира во всех вкладках профиля (D-359): весть —
       сразу, до прощания, а не после него. */
    try { if (window.sbVault && window.sbVault.shutAll) window.sbVault.shutAll(); } catch (e) { /* ignore */ }
    /* Выход — тоже закрытие сеанса: раскрытое убрано, скопированный
       «Ключами» пароль стёрт до прощания (D-360). */
    if (typeof window.sbSessionClose === "function") { window.sbSessionClose(farewell); return; }
    farewell();
  };
  function farewell() {
    var curtain = doc.createElement("div");
    curtain.id = "sbFarewell";
    /* Прощание показывает тот же знак, что вход и занавес, — не пустую плитку.
       Система, которая называет себя при встрече, называет себя и прощаясь. */
    curtain.innerHTML = '<div class="farewell-mark">' +
      /* B-01: двухцветный знак эталона (крюк sb-hs и второй sb-hb), краска — themes.css блок B-01 */
      '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="sb-hs" d="M26.04 10.06H70.57V30.03H36.96A6.93 6.93 0 0 0 30.03 36.96V70.57H10.06V26.04A15.98 15.98 0 0 1 26.04 10.06Z"/><path class="sb-hb" d="M73.96 89.94H30.03V70.57H63.64A6.93 6.93 0 0 0 70.57 63.64V30.03H89.94V73.96A15.98 15.98 0 0 1 73.96 89.94Z"/></svg>' +
      '</div><p class="farewell-line"></p>';
    doc.body.appendChild(curtain);
    requestAnimationFrame(function () { curtain.classList.add("on"); });
    var line = window.sbFarewellLine();
    var out = curtain.querySelector(".farewell-line");
    var i = 0;
    var type = setInterval(function () {
      i++;
      out.textContent = line.slice(0, i);
      if (i >= line.length) clearInterval(type);
    }, Math.max(14, Math.floor(1800 / line.length)));
    setTimeout(function () {
      if (window.sbDB) window.sbDB.flushSync();
      try { localStorage.removeItem("sysbaby.authed"); } catch (e) { /* ignore */ }
      /* Гость уходит из своего отсека (v182-H4g, видео основателя 13.12.2026: «не получается всё равно выйти»).
         У гостя localStorage — фасад в памяти вкладки (store.js), и «вошёл» для него — флаг сеанса
         sysbaby.space.guest, который фасад и первый скрипт страницы читают заново при каждой загрузке. Снятие
         sysbaby.authed выше гостя не касалось: после прощания перезагрузка поднимала тот же стол гостя (на планшете —
         секунды тёмного экрана между ними). Выход закрывает и отсек: флаги пространства снимаются — встаёт дверь. */
      if (window.sbIncognitoActive) {
        try {
          ["sysbaby.space", "sysbaby.space.guest", "sysbaby.space.lang", "sysbaby.incognito.timerSec"].forEach(function (k) { sessionStorage.removeItem(k); });
        } catch (e) { /* ignore */ }
      }
      location.reload();
    }, 2400);
  }

  /* ═══════════════ УЙТИ, НЕ ОСТАВИВ СЛЕДОВ · решение D-174 ════════════════
     ПОВОД, дословно от основателя 27.08.2026: «в окне обязательно должна быть
     кнопка быстрого закрытия сессии и сайта sys.baby и чтобы одновременно
     стёрлась история и кэш (чтобы в истории не было видно что человек сидел на
     этом сайте) и все остальные функции зачистки следов используйте».

     ЧТО СТРАНИЦА МОЖЕТ, И ЭТО ДЕЛАЕТСЯ ВСЁ, ДО ПОСЛЕДНЕГО:
       · снимается признак входа и метка сеанса;
       · снимаются с учёта служебные работники (service workers) — иначе
         следующий вход поднимет прежний кэш из могилы;
       · стираются ВСЕ хранилища кэша этого адреса;
       · гасятся все cookie этого адреса, по всем путям от корня до текущего;
       · чистится sessionStorage;
       · при глубоком уходе — ещё и localStorage с базами IndexedDB;
       · подменяются АДРЕС и ЗАГОЛОВОК текущей записи истории, после чего
         страница уходит на about:blank ЗАМЕНОЙ записи, а не переходом:
         «назад» больше не приводит сюда;
       · делается попытка закрыть вкладку.

     ЧЕГО СТРАНИЦА НЕ МОЖЕТ, И СОВЕТ НЕ СТАНЕТ ЭТО ИЗОБРАЖАТЬ. Список
     посещений браузера — НЕ ПАМЯТЬ СТРАНИЦЫ. Ни один сайт не имеет права его
     читать и стирать, и это правильно: сайт, умеющий стереть из вашей истории
     себя, умеет стереть и всё остальное. Мы подменяем запись, до которой
     дотягиваемся, и говорим об остальном прямо — в самом окне, до нажатия.
     Обещать «сотрём историю» значило бы продать ложное чувство безопасности —
     ровно ту ошибку, от которой предостерегает раздел входа.

     ПОРЯДОК ШАГОВ ВЫБРАН, А НЕ СЛУЧАЕН. Сперва работники и кэш — их отмена
     асинхронна и может не успеть, если сперва снести хранилище и уйти. Затем
     cookie и хранилища. Затем — и только затем — подмена записи и уход.
     Охраняется tools/vanish-check.mjs. */
  window.sbVanish = function (opts) {
    var deep = !!(opts && opts.deep);
    var quiet = !!(opts && opts.quiet);          /* закон смотрит, не уходя */
    var report = { deep: deep, workers: 0, caches: 0, cookies: 0, idb: 0, local: 0, session: 0, url: null, title: null, left: false };

    /* С этого мига система не пишет НИЧЕГО: у неё есть отложенные записи и
       таймеры, и любой из них воскресил бы стёртое через миг после уборки.
       Одно исключение — следующий шаг: запасной путь вести о закрытии кладёт
       номер эпохи (sysbaby.lock.shut) и стирает его тем же синхронным шагом
       (D-359); на диске он не остаётся. */
    window.sbVanishing = true;
    /* Сеанс мира закрывается во всех вкладках профиля (D-359) — первым шагом:
       весть синхронная, ухода не задерживает, и уходит раньше, чем страница
       сотрёт хранилища и покинет адрес. Тайн в ней нет. Стирает профиль
       (глубокий уход писателя) — весть другого вида: соседние не
       перезагружаются на стёртое, а уходят, как и эта (D-174). */
    try {
      var Vs = window.sbVault;
      if (Vs && Vs.shutAll) Vs.shutAll(deep && !!(Vs.mayErase && Vs.mayErase()));
    } catch (e) { /* ignore */ }

    function killWorkers() {
      if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistrations) return Promise.resolve();
      return navigator.serviceWorker.getRegistrations().then(function (regs) {
        report.workers = regs.length;
        return Promise.all(regs.map(function (r) { return r.unregister()["catch"](function () { return false; }); }));
      })["catch"](function () { return null; });
    }
    function killCaches() {
      if (!window.caches || !window.caches.keys) return Promise.resolve();
      return window.caches.keys().then(function (names) {
        report.caches = names.length;
        return Promise.all(names.map(function (n) { return window.caches["delete"](n); }));
      })["catch"](function () { return null; });
    }
    function killCookies() {
      var raw = "";
      try { raw = doc.cookie || ""; } catch (e) { raw = ""; }
      if (!raw) return;
      var names = raw.split(";").map(function (c) { return c.split("=")[0].trim(); }).filter(Boolean);
      report.cookies = names.length;
      /* Пути перебираются от корня до текущего: cookie, поставленная на
         вложенном пути, из корня не гасится — это не тонкость, а причина,
         по которой «мы всё стёрли» бывает неправдой. */
      var parts = String(location.pathname || "/").split("/");
      var paths = ["/"], acc = "";
      for (var i = 0; i < parts.length; i++) {
        if (!parts[i]) continue;
        acc += "/" + parts[i];
        paths.push(acc);
        paths.push(acc + "/");
      }
      var host = location.hostname;
      var domains = ["", host, "." + host];
      names.forEach(function (n) {
        paths.forEach(function (pth) {
          domains.forEach(function (dm) {
            try {
              doc.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=" + pth + (dm ? "; domain=" + dm : "");
            } catch (e) { /* ignore */ }
          });
        });
      });
    }
    function killIdb() {
      if (!window.indexedDB) return Promise.resolve();
      var wipe = function (names) {
        report.idb = names.length;
        return Promise.all(names.map(function (n) {
          return new Promise(function (res) {
            var req;
            try { req = window.indexedDB.deleteDatabase(n); } catch (e) { res(false); return; }
            req.onsuccess = function () { res(true); };
            req.onerror = function () { res(false); };
            req.onblocked = function () { res(false); };
            setTimeout(function () { res(false); }, 1500);
          });
        }));
      };
      if (window.indexedDB.databases) {
        return window.indexedDB.databases().then(function (list) {
          return wipe((list || []).map(function (d) { return d && d.name; }).filter(Boolean));
        })["catch"](function () { return wipe(["sysbaby"]); });
      }
      return wipe(["sysbaby"]);
    }

    return killWorkers().then(killCaches).then(function () {
      killCookies();
      try {
        report.session = window.sessionStorage.length;
        window.sessionStorage.clear();
      } catch (e) { /* ignore */ }
      try { localStorage.removeItem("sysbaby.authed"); } catch (e) { /* ignore */ }
      /* Стирать хранилище при замке вправе только писатель открытого мира
         (D-353, шаг 4): иначе уход стёр бы поверх более нового состояния
         другой вкладки. Остальное (работники, кэш, cookie, сеанс, адрес)
         делается и так; отказ назван в отчёте. */
      var V = window.sbVault;
      if (deep && V && V.isLocked && V.isLocked() && V.mayErase && !V.mayErase()) { report.refused = "writer"; deep = false; }
      if (!deep) return null;
      /* При замке склады базы уходят сперва — одной транзакцией со сверкой
         своей ячейки; не совпало — хранилище не стирается, отказ в отчёте. */
      var stores = (V && V.isLocked && V.isLocked() && V.eraseAll) ? V.eraseAll().then(function () { return true; }, function () { return false; }) : Promise.resolve(true);
      return stores.then(function (okp) {
        if (!okp) { report.refused = "writer"; return null; }
        try {
          report.local = window.localStorage.length;
          window.localStorage.clear();
        } catch (e) { /* ignore */ }
        return killIdb();
      });
    }).then(function () {
      /* Подмена записи, до которой мы дотягиваемся. Заголовок браузер держит
         вместе с адресом, и он тоже наш до последнего кадра. */
      try {
        doc.title = " ";
        report.title = doc.title;
        history.replaceState(null, "", "/");
        report.url = location.pathname;
      } catch (e) { /* ignore */ }
      if (quiet) return report;
      report.left = true;
      var away = function () {
        try { location.replace("about:blank"); } catch (e) { /* ignore */ }
        /* Закрыть вкладку удаётся только той, которую открыл скрипт. Пробуем —
           и не изображаем успеха, если браузер откажет. */
        setTimeout(function () { try { window.close(); } catch (e) { /* ignore */ } }, 60);
      };
      /* Уход — тоже закрытие сеанса (D-360): скопированный «Ключами» пароль
         стирается до ухода. Тихо: кнопка тревоги не ждёт, пока прочтут. */
      if (typeof window.sbSessionClose === "function") window.sbSessionClose(away, { quiet: true });
      else away();
      return report;
    });
  };

  /* deep link ?open=<appId> */
  function deepLinkOpen() {
    var m = /[?&]open=([a-z]+)/.exec(entrySearch());
    if (!m) return;
    var id = m[1];
    /* ОТКАТ: это условие, а не значение — «Замок» не приложение (D-1261), но ссылка ?open=vault по-прежнему ведёт в его комнату. */
    setTimeout(function () { if (apps[id] || id === "vault") toggleApp(id); }, 350);
  }

  /* =============================================================== bootstrap */
  function boot() {
    applyFlags();
    window.sbApplyStoredAppearance();
    applyParts();
    wireTurbo();
    /* volume and brightness come back exactly as they were left */
    var savedVol = window.sbDB ? window.sbDB.get(VOLUME_KEY) : null;
    if (savedVol != null) window.sbNotifVolume = clamp(num(savedVol, 0.6), 0, 1);
    applyBrightness(window.sbGetBrightness());

    buildDock();
    buildIcons();
    layoutIcons();
    wireDockMagnify();
    wireLogin();
    updateAppSequence();

    var started = false;
    function startBoot() {
      if (started) return;
      started = true;
      runCurtain(function () { /* curtain lifted */ });
      runBootEngine();
    }
    if (window.__sbLoginDone) setTimeout(startBoot, 650);
    else {
      doc.addEventListener("sysbaby:login-success", function () { setTimeout(startBoot, 650); }, { once: true });
      setTimeout(startBoot, 6000);           /* watchdog */
    }
    window.addEventListener("load", deepLinkOpen);
    if (doc.readyState === "complete") deepLinkOpen();
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* ── ВЕРСИЯ СИСТЕМЫ — НАСТОЯЩАЯ И ЕДИНСТВЕННАЯ (v48, D-071) ────────────
   *
   * Основатель: «с сегодняшнего дня наша система должна начинать
   * превращаться из демонстрации в настоящую живую операционную систему
   * sys.baby OS 0.0… каждая версия должна меняться на актуальную в
   * терминале, в настройках с выходом каждого нового обновления…
   * абсолютно везде в архиве версия должна обновляться».
   *
   * Здесь было зашито release: 171 — число с прошлого лета, не связанное
   * с меткой сборки: терминал говорил «build 171», сайт — v47, и ни одно
   * обновление не меняло оба. Версий у системы больше не две, а одна, и
   * она ВЫЧИСЛЯЕТСЯ из метки сборки, которую и так обязана поднимать
   * каждая выкладка (иначе кэш не отпустит старые файлы — publish-check):
   * vN → sys.baby OS 0.0.N. Обновляется везде разом, по построению.
   */
  var bootStamp = now();
  /* Метка сборки — vN или vN-РЕДАКЦИЯ (основатель, 02.10.2026: «v178-H1» —
     одна метка везде). Версия ОС — по числу N; метка — целиком. */
  var buildLabel = "v0";
  var buildMeta = (function () {
    var m = doc.querySelector('meta[name="sysbaby-build"]');
    /* Метка линии Шёпота несёт второй хвост («v178-H4e-shp1», решение основателя 17.11.2026, п.17, D-1409):
       номер сборки читается из неё так же, как из прежней «v178-H4e». */
    var v = /^v(\d+)((?:-[A-Za-z0-9]+){0,2})$/.exec((m && m.content) || "");
    if (v) buildLabel = "v" + v[1] + (v[2] || "");
    return v ? v[1] : "0";
  })();
  window.sbBuild = {
    build: buildLabel,
    version: "0.0." + buildMeta,
    channel: "core",
    /* Имя — у разметки (meta application-name), а та — вровень с манифестом
       (D-298). Прежде здесь стояло «sys.baby OS» строкой. */
    name: (function () {
      var m = doc.querySelector('meta[name="application-name"]');
      /* ОТКАТ: разметка без имени — само слово «sys.baby». */
      return (m && m.content) || "sys.baby";
    })(),
    stamp: function () { return this.name + " " + this.version + " · " + this.channel + " " + this.build; },
    uptime: function () {
      var s = Math.floor((now() - bootStamp) / 1000);
      var m = Math.floor(s / 60);
      return m ? m + "m " + (s % 60) + "s" : s + "s";
    },
    report: function () {
      var keyCount = 0;
      try {
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf("sysbaby.") === 0) keyCount++; }
      } catch (e) { keyCount = 0; }
      var panels = window.sbPanels ? Object.keys(window.sbPanels).length : 0;
      return [
        ["build", this.stamp()],
        ["renderer", "css/dom"],
        ["storage", "local, " + keyCount + " keys"],
        ["registry", order.length + " windows, " + launchable().length + " launchable, " + panels + " panels"],
        ["uptime", this.uptime()],
        ["origin", location.origin]
      ];
    }
  };
})();

/* ── ОКНА «А — КАК В BUILD» (Build r13, D-1573): слой обоев в теле окна прибит к экрану ──────────────────────────────
   Минус место окна в раскладке (left/top, без transform полёта) — в --ww-x/--ww-y, размер экрана — в --ww-w/--ww-h
   (os/core/themes.css, блок «ОКНА А»). Пересчёт — когда окно появилось, сдвинулось или изменилось в размере, и при смене
   размера экрана; одна задача на кадр. */
(function () {
  "use strict";
  /* B-04 (основатель: «стекло окон чинить так, чтобы вид остался тем же, а скорость вернулась»): прежде наблюдатель смотрел
     на ВСЁ содержимое окон (subtree + style): любая строка приложения, любая анимация стиля внутри окна будили пересчёт, и
     каждый кадр переноса окна (там меняется только transform) читал раскладку всех окон. Теперь он смотрит только на сами
     окна и на их появление; место окна пересчитывается, лишь когда изменились его left/top/width/height или экран;
     переход окна пересчитывает только это окно. Слова --ww-* не наследуются (themes.css, @property) — запись не трогает
     узлы приложения. Вид тот же. ОТКАТ: прежний наблюдатель (subtree, все окна на каждый переход). */
  var queued = false, dirty = [], seen = typeof WeakMap === "function" ? new WeakMap() : null;
  function key(w) { var st = w.style; return st.left + "|" + st.top + "|" + st.width + "|" + st.height + "|" + w.className.indexOf("fullscreen") + "|" + w.className.indexOf("maximized"); }
  function pin(w) {
    var L = 0, T = 0, e = w;
    while (e) { L += e.offsetLeft; T += e.offsetTop; e = e.offsetParent; }
    var v = [(-L) + "px", (-T) + "px", window.innerWidth + "px", window.innerHeight + "px"], k = ["--ww-x", "--ww-y", "--ww-w", "--ww-h"];
    for (var i = 0; i < 4; i++) if (w.style.getPropertyValue(k[i]) !== v[i]) w.style.setProperty(k[i], v[i]);   /* только изменившееся: запись не будит наблюдатель зря */
  }
  function all() { queued = false; dirty = []; var ws = document.querySelectorAll("#windowLayer .window"); for (var i = 0; i < ws.length; i++) pin(ws[i]); }
  function flush() { queued = false; var d = dirty; dirty = []; if (d === null) return all(); for (var i = 0; i < d.length; i++) if (d[i].isConnected) pin(d[i]); }
  function soon(w) {
    if (w && dirty !== null) { if (dirty.indexOf(w) < 0) dirty.push(w); } else dirty = null;   /* null — все окна (экран, новое окно) */
    if (!queued) { queued = true; requestAnimationFrame(function () { if (dirty === null) all(); else flush(); }); }
  }
  function start() {
    var layer = document.getElementById("windowLayer");
    if (!layer || !window.MutationObserver) return;
    var mo = new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === "childList") { for (var j = 0; j < m.addedNodes.length; j++) { var n = m.addedNodes[j]; if (n.nodeType === 1 && n.classList.contains("window")) { mo.observe(n, { attributes: true, attributeFilter: ["style", "class"] }); soon(n); } } continue; }
        var w = m.target; if (!w.classList || !w.classList.contains("window")) continue;
        var k = key(w); if (seen && seen.get(w) === k) continue;   /* кадр переноса: изменился только transform — раскладку не читаем */
        if (seen) seen.set(w, k); soon(w);
      }
    });
    mo.observe(layer, { childList: true });
    var ws0 = layer.querySelectorAll(".window"); for (var i0 = 0; i0 < ws0.length; i0++) mo.observe(ws0[i0], { attributes: true, attributeFilter: ["style", "class"] });
    window.addEventListener("resize", function () { soon(); });
    /* окно доезжает переходом left/top (и полётом) — место пересчитывается по концу перехода, только у этого окна */
    layer.addEventListener("transitionend", function (e) { if (e.target && e.target.classList && e.target.classList.contains("window")) soon(e.target); }, true);
    layer.addEventListener("transitionrun", function (e) {
      var w = e.target; if (!(w && w.classList && w.classList.contains("window")) || w.__wwRun) return;
      w.__wwRun = 1; var n = 0; (function tick() { pin(w); if (++n < 40 && w.isConnected) requestAnimationFrame(tick); else w.__wwRun = 0; })();
    }, true);
    soon();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
