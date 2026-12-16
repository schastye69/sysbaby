/* sys.baby OS — core/desktop.js
 * Desktop surfaces: sticky notes ("memory points"), the widget host engine
 * (drag/resize/persist/shelf-pack/visibility/named layouts), Quick Capture,
 * context menus, the Quick Actions orb, and marquee multi-select. */
(function () {
  "use strict";

  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var esc = function (s) { return window.escapeHtml ? window.escapeHtml(s) : String(s == null ? "" : s); };
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }

  /* One translation path. Sentences are assembled from whole strings with
     placeholders, never from English fragments glued together — word order is
     not the same in the three languages this desktop speaks. */
  function tr(k, v) { return window.sbT ? window.sbT(k, v) : k; }
  function toast2(a, b) { if (window.showToast) window.showToast(tr(a), tr(b), ""); }
  function appTitleOf(id) { return window.sbAppTitle ? window.sbAppTitle(id) : id; }
  function appLabelOf(id) { return window.sbAppLabel ? window.sbAppLabel(id) : id; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function readJSON(k, f) { return window.sbReadJSON ? window.sbReadJSON(k, f) : f; }
  function writeJSON(k, v) { if (window.sbWriteJSON) window.sbWriteJSON(k, v); }
  function reduced() { return root.getAttribute("data-motion") === "reduced" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function isTouch() { return root.classList.contains("is-touch"); }

  /* ==================================================== widgets host §4.4 */
  var LAYOUT_KEY = "sysbaby.widget.layout";
  var HIDDEN_KEY = "sysbaby.widget.hidden";
  var SAVED_KEY = "sysbaby.widget.layouts.saved";
  var LAYOUT_V = 2;

  /* nameKey, not name: the header is resolved at paint time so it follows the
     language, and the English word is only the fallback for a widget some
     other module registers without one. */
  var WIDGET_DEFAULTS = {
    quote: { name: "Quote", nameKey: "widget.quote", w: 250, h: 340 },
    payback: { name: "Payback", nameKey: "widget.payback", w: 250, h: 260 },
    capture: { name: "Quick Capture", nameKey: "widget.capture", w: 230, h: 180 }
  };

  function widgetName(id) {
    var d = WIDGET_DEFAULTS[id] || {};
    return d.nameKey ? tr(d.nameKey) : (d.name || id);
  }
  var DEFAULT_VISIBLE_WIDE = ["quote", "payback", "capture"];
  var DEFAULT_VISIBLE_NARROW = ["quote"];

  function widgetNodes() { return $$("#sbWidgetLayer .sb-widget"); }
  function widgetIds() { return widgetNodes().map(function (n) { return n.getAttribute("data-widget"); }); }

  window.sbListWidgets = function () {
    return widgetNodes().map(function (n) {
      var id = n.getAttribute("data-widget");
      return { id: id, name: (WIDGET_DEFAULTS[id] && WIDGET_DEFAULTS[id].name) || id };
    });
  };
  window.sbWidgetHost = function (id) { return $('#sbWidgetLayer .sb-widget[data-widget="' + id + '"] .sb-widget-body'); };

  /* Widget mount contract for widget modules (widgets/*.js). Two descriptor
     shapes are accepted, because the shell and the widget modules were built
     against different halves of the written contract:
       shell-native : {name?, w?, h?, render(bodyEl)}
       os-apps §11/§12 : {id, title, defaultSize:{w,h}, mount(rootEl)}
     `render` gets the BODY element, `mount` gets the widget ROOT — the widget
     modules resolve `.widget-body` themselves and set state classes on the root.
     Either way the host is created when missing, then dragged/resized/persisted
     by this module. Widget roots carry BOTH `data-widget` (shell/core.css) and
     `data-widget-id` (the os-apps.md markup contract the widgets' scoped CSS
     and their auto-mount path key off). */
  window.sbRegisterWidget = function (id, def) {
    if (!id) return null;
    def = def || {};
    var known = WIDGET_DEFAULTS[id] || {};
    var size = def.defaultSize || {};
    WIDGET_DEFAULTS[id] = {
      name: def.name || def.title || known.name || id,
      nameKey: def.nameKey || known.nameKey || null,
      w: num(def.w, num(size.w, known.w || 240)),
      h: num(def.h, num(size.h, known.h || 200))
    };
    var host = widgetNode(id);
    if (!host) {
      var layerEl = $("#sbWidgetLayer");
      if (!layerEl) return null;
      host = doc.createElement("section");
      host.className = "sb-widget widget";
      host.id = "sbWidget" + id.charAt(0).toUpperCase() + id.slice(1);
      host.setAttribute("data-widget", id);
      host.setAttribute("data-widget-id", id);
      host.innerHTML = '<header class="sb-widget-head widget-head"><span class="sb-widget-title widget-title">' +
        esc(widgetName(id)) + "</span></header>" +
        '<div class="sb-widget-body widget-body"></div>' +
        '<span class="sb-widget-resize" aria-hidden="true"></span>';
      layerEl.appendChild(host);
      placeWidget(host, false);
      wireWidget(host);
      applyWidgetVisibility();
    }
    if (!host.getAttribute("data-widget-id")) host.setAttribute("data-widget-id", id);
    var title = host.querySelector(".sb-widget-title");
    if (title) title.textContent = def.name || def.title || widgetName(id);
    var body = host.querySelector(".sb-widget-body");
    if (typeof def.render === "function") {
      try { def.render(body); } catch (e) { if (window.console) console.error("[widget] " + id, e); }
    } else if (typeof def.mount === "function") {
      try { def.mount(host); } catch (e) { if (window.console) console.error("[widget] " + id, e); }
    }
    return body;
  };
  window.sbWidgets = {
    register: function (id, def) { return window.sbRegisterWidget(id, def); },
    host: function (id) { return window.sbWidgetHost(id); },
    list: function () { return window.sbListWidgets(); }
  };

  function layoutAll() {
    var v = readJSON(LAYOUT_KEY, null);
    if (!v || typeof v !== "object" || num(v.__v, 0) < LAYOUT_V) return { __v: LAYOUT_V };
    return v;
  }
  function layoutSave(o) { o.__v = LAYOUT_V; writeJSON(LAYOUT_KEY, o); }

  function hiddenWidgets() {
    var raw = window.sbDB ? window.sbDB.get(HIDDEN_KEY) : null;
    if (raw) {
      try { var v = JSON.parse(raw); if (Array.isArray(v)) return v; } catch (e) { /* fall through */ }
    }
    var visible = window.innerWidth < 620 ? DEFAULT_VISIBLE_NARROW : DEFAULT_VISIBLE_WIDE;
    return widgetIds().filter(function (id) { return visible.indexOf(id) === -1; });
  }
  window.sbGetHiddenWidgets = hiddenWidgets;

  window.sbSetWidgetHidden = function (id, hidden) {
    var list = hiddenWidgets(), i = list.indexOf(id);
    if (hidden && i === -1) list.push(id);
    if (!hidden && i !== -1) list.splice(i, 1);
    writeJSON(HIDDEN_KEY, list);
    applyWidgetVisibility();
    if (!hidden) placeWidget(widgetNode(id), true);
    if (window.sbBus) window.sbBus.emit("widget:visibility", { id: id, hidden: !!hidden });
    return !!hidden;
  };
  function widgetNode(id) { return $('#sbWidgetLayer .sb-widget[data-widget="' + id + '"]'); }

  function applyWidgetVisibility() {
    var hidden = hiddenWidgets();
    widgetNodes().forEach(function (n) {
      n.hidden = hidden.indexOf(n.getAttribute("data-widget")) !== -1;
    });
  }

  function sizeTier(n) {
    var w = n.offsetWidth;
    n.setAttribute("data-size", w < 200 ? "compact" : (w < 330 ? "medium" : "large"));
  }

  function placeWidget(n, forceShelf) {
    if (!n) return;
    var id = n.getAttribute("data-widget");
    /* ОТКАТ: общая заготовка размеров для виджета, которому их не задали.
       Чужих размеров здесь нет — это не подмена, а значение по умолчанию. */
    var def = WIDGET_DEFAULTS[id] || { w: 240, h: 200 };
    var saved = layoutAll()[id];
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = num(saved && saved.w, def.w), h = num(saved && saved.h, def.h);
    w = Math.max(def.w, w); h = Math.max(def.h, h);
    var x, y;
    if (saved && !forceShelf && isFinite(saved.x) && isFinite(saved.y)) {
      x = clamp(saved.x, 8, Math.max(8, vw - w - 8));
      y = clamp(saved.y, 50, Math.max(50, vh - h - 8));
    } else {
      var pos = shelfSlot(w, h, n);
      x = pos.x; y = pos.y;
    }
    n.style.width = w + "px"; n.style.height = h + "px";
    n.style.left = Math.round(x) + "px"; n.style.top = Math.round(y) + "px";
    sizeTier(n);
  }

  /* right-anchored shelf pack: fill rows from the right edge leftward */
  function shelfSlot(w, h, self) {
    var margin = 20, gap = 14, startY = 320, safeX = 230;
    var vw = window.innerWidth;
    var placed = widgetNodes().filter(function (n) { return n !== self && !n.hidden && n.style.left; }).map(function (n) {
      return { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight };
    });
    var y = startY, x = vw - margin - w;
    var guard = 0;
    while (guard++ < 40) {
      var rect = { x: x, y: y, w: w, h: h };
      var hit = placed.filter(function (p) {
        return !(rect.x + rect.w + gap <= p.x || p.x + p.w + gap <= rect.x || rect.y + rect.h + gap <= p.y || p.y + p.h + gap <= rect.y);
      });
      if (!hit.length && x >= safeX) return { x: x, y: y };
      if (x - (w + gap) < safeX) {
        var tallest = placed.filter(function (p) { return p.y < y + h && p.y + p.h > y; })
          .reduce(function (m, p) { return Math.max(m, p.y + p.h); }, y + h);
        y = tallest + gap;
        x = vw - margin - w;
      } else {
        x -= (w + gap);
      }
    }
    return { x: Math.max(safeX, vw - margin - w), y: startY };
  }

  function persistWidget(n) {
    var id = n.getAttribute("data-widget");
    var all = layoutAll();
    all[id] = { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight };
    layoutSave(all);
  }

  function guideLine(kind, pos) {
    var idc = "sbGuide" + kind;
    var g = doc.getElementById(idc);
    if (pos == null) { if (g) g.remove(); return; }
    if (!g) {
      g = doc.createElement("div");
      g.id = idc;
      g.className = "align-guide " + (kind === "V" ? "v" : "h");
      doc.body.appendChild(g);
    }
    if (kind === "V") g.style.left = pos + "px"; else g.style.top = pos + "px";
  }

  function wireWidget(n) {
    var header = n.querySelector(".sb-widget-head");
    var grip = n.querySelector(".sb-widget-resize");
    var drag = null, rs = null;

    if (header) {
      header.addEventListener("pointerdown", function (ev) {
        if (ev.button !== 0) return;
        drag = { sx: ev.clientX, sy: ev.clientY, ox: n.offsetLeft, oy: n.offsetTop };
        try { header.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        n.classList.add("dragging");
        root.classList.add("dragging");
      });
      header.addEventListener("pointermove", function (ev) {
        if (!drag) return;
        var x = drag.ox + (ev.clientX - drag.sx), y = drag.oy + (ev.clientY - drag.sy);
        var w = n.offsetWidth, h = n.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
        /* magnetic alignment: viewport centre lines + other widgets' edges */
        if (!reduced()) {
          var snapT = 7, gv = null, gh = null;
          var cx = x + w / 2, cy = y + h / 2;
          if (Math.abs(cx - vw / 2) < snapT) { x = Math.round(vw / 2 - w / 2); gv = Math.round(vw / 2); }
          if (Math.abs(cy - vh / 2) < snapT) { y = Math.round(vh / 2 - h / 2); gh = Math.round(vh / 2); }
          widgetNodes().forEach(function (o) {
            if (o === n || o.hidden) return;
            [[o.offsetLeft, "L"], [o.offsetLeft + o.offsetWidth, "R"]].forEach(function (p) {
              if (Math.abs(x - p[0]) < snapT) { x = p[0]; gv = p[0]; }
              if (Math.abs(x + w - p[0]) < snapT) { x = p[0] - w; gv = p[0]; }
            });
            [o.offsetTop, o.offsetTop + o.offsetHeight].forEach(function (p) {
              if (Math.abs(y - p) < snapT) { y = p; gh = p; }
              if (Math.abs(y + h - p) < snapT) { y = p - h; gh = p; }
            });
          });
          guideLine("V", gv); guideLine("H", gh);
        }
        n.style.left = clamp(x, 8, Math.max(8, vw - w - 8)) + "px";
        n.style.top = clamp(y, 50, Math.max(50, vh - h - 8)) + "px";
      });
      var endDrag = function () {
        if (!drag) return;
        drag = null;
        n.classList.remove("dragging");
        root.classList.remove("dragging");
        guideLine("V", null); guideLine("H", null);
        persistWidget(n);
      };
      header.addEventListener("pointerup", endDrag);
      header.addEventListener("pointercancel", endDrag);
      header.addEventListener("contextmenu", function (ev) { openMenu(ev, "widget", n); });
    }

    if (grip) {
      grip.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        rs = { sx: ev.clientX, sy: ev.clientY, w: n.offsetWidth, h: n.offsetHeight };
        try { grip.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        root.classList.add("dragging");
      });
      grip.addEventListener("pointermove", function (ev) {
        if (!rs) return;
        var def = WIDGET_DEFAULTS[n.getAttribute("data-widget")] || { w: 180, h: 140 };
        var w = clamp(rs.w + (ev.clientX - rs.sx), def.w, window.innerWidth - 40);
        var h = clamp(rs.h + (ev.clientY - rs.sy), def.h, window.innerHeight - 80);
        n.style.width = Math.round(w) + "px";
        n.style.height = Math.round(h) + "px";
        sizeTier(n);
      });
      var endResize = function () {
        if (!rs) return;
        rs = null;
        root.classList.remove("dragging");
        persistWidget(n);
        if (window.sbBus) window.sbBus.emit("widget:resize", { id: n.getAttribute("data-widget") });
      };
      grip.addEventListener("pointerup", endResize);
      grip.addEventListener("pointercancel", endResize);
    }
  }

  window.sbTidyWidgets = function () {
    if (window.sbDB) window.sbDB.remove(LAYOUT_KEY);
    widgetNodes().forEach(function (n) { placeWidget(n, true); });
    if (window.sbBus) window.sbBus.emit("widgets:tidied", {});
    toast2("toast.tidied", "toast.tidiedBody");
  };

  window.sbSaveCurrentWidgetLayout = function (name) {
    var nm = String(name || "").trim();
    if (!nm) return false;
    var snap = {};
    widgetNodes().forEach(function (n) {
      if (n.hidden) return;
      snap[n.getAttribute("data-widget")] = { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight };
    });
    var list = readJSON(SAVED_KEY, []);
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (L) { return L && L.name !== nm; });
    list.unshift({ name: nm, snap: snap });
    writeJSON(SAVED_KEY, list.slice(0, 6));
    if (window.showToast) window.showToast(tr("toast.layoutSaved"), tr("toast.layoutSavedBody", { name: nm }), "");
    return true;
  };
  window.sbGetSavedWidgetLayouts = function () {
    var v = readJSON(SAVED_KEY, []);
    return Array.isArray(v) ? v : [];
  };
  window.sbApplyNamedLayout = function (snap) {
    if (!snap) return false;
    Object.keys(snap).forEach(function (id) {
      var n = widgetNode(id);
      if (!n) return;
      var s = snap[id];
      n.style.left = num(s.x, n.offsetLeft) + "px";
      n.style.top = num(s.y, n.offsetTop) + "px";
      n.style.width = num(s.w, n.offsetWidth) + "px";
      n.style.height = num(s.h, n.offsetHeight) + "px";
      sizeTier(n);
      persistWidget(n);
    });
    toast2("toast.layoutRestored", "toast.layoutRestoredBody");
    return true;
  };

  /* ------------------------------------------------- Quick Capture (§4.4) */
  function mountCapture() {
    var body = window.sbWidgetHost("capture");
    if (!body) return;
    body.innerHTML = '<form class="cap-form" method="post"><input type="text" id="sbCaptureInput" maxlength="500" autocomplete="off" placeholder="' + esc(tr("capture.placeholder")) + '" aria-label="' + esc(tr("capture.aria")) + '" /></form>' +
      '<ul class="cap-recent" id="sbCaptureRecent"></ul>';
    var form = body.querySelector(".cap-form");
    var input = body.querySelector("#sbCaptureInput");
    paintRecent();
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var text = String(input.value || "").trim().slice(0, 500);
      if (!text) return;
      input.value = "";
      if (!window.sbAddQuickNote) return;
      window.sbAddQuickNote(text);                          /* FIX: straight into the shared store */
      var list = readJSON("sysbaby.capture.recent", []);
      if (!Array.isArray(list)) list = [];
      list.unshift(text);
      writeJSON("sysbaby.capture.recent", list.slice(0, 8));
      paintRecent();
      if (window.showToast) window.showToast(tr("toast.captured"), tr("toast.capturedBody", { app: appTitleOf("notes") }), "");
    });
    function paintRecent() {
      var host = body.querySelector("#sbCaptureRecent");
      if (!host) return;
      var list = readJSON("sysbaby.capture.recent", []);
      if (!Array.isArray(list)) list = [];
      host.innerHTML = list.slice(0, 4).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    }
  }

  /* ============================================ desktop sticky notes §4.3 */
  var noteLayer = null;
  var invite = null;
  var saveTimers = Object.create(null);

  function notesLayer() { return noteLayer || (noteLayer = $("#sbNoteLayer")); }

  /* ── СРОК ЗАМЕТКИ — ЭТО ЕЁ СОБСТВЕННЫЕ СЛОВА (v71) ────────────────────────
     ПОВОД — просьба основателя развивать приложения. В очереди стояли «Срок
     на заметках» и «Сегодня»; дойдя до них, Совет пересмотрел собственное
     предложение и не стал строить ни поля даты, ни приложения.

     Заголовок заметки уже оказался её первой строкой — не заведённым полем,
     а ПРОЧИТАННЫМ (D-111). Срок устроен так же: дата читается в самом
     тексте. «Позвонить завтра», «сдать 1 сентября», «через 3 дня» — человек
     и так пишет это, когда пишет о деле; заводить рядом поле значило бы
     просить сказать одно и то же дважды. Отсюда то, чего у поля не бывает:
     срок появляется у ВСЕХ уже написанных заметок без переноса данных,
     меняется правкой текста, и хранить его не нужно — в записи по-прежнему
     одна строка.

     ГРАНИЦЫ, И ОНИ ЗДЕСЬ ГЛАВНОЕ:
       · Прошедшая дата сроком НЕ становится. «Встретились 20 мая» — рассказ
         о прошлом, а не дело.
       · Понятое ПОКАЗЫВАЕТСЯ меткой: человек видит, что именно вычитала
         система. Молча угаданный срок — худший из всех.
       · Относительное («через 3 дня») считается от времени ЗАПИСИ, а не от
         мига, когда на заметку посмотрели: иначе срок уезжал бы каждый день.
       · Заметка НЕ ДВИГАЕТСЯ. Место заметки — решение человека (D-098,
         D-109): меняется вид, а не положение.

     Охраняется tools/note-due-check.mjs. */

  var MONTHS = ["январ", "феврал", "март", "апрел", "ма", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"];
  var WEEKDAYS = ["воскресен", "понедельник", "вторник", "сред", "четверг", "пятниц", "суббот"];
  var DAY = 86400000;

  function startOfDay(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }

  /* Ближайшая НЕ прошедшая дата, названная в тексте. writtenAt — когда
     заметку записали: от него считается всё относительное. */
  /* Чистая функция: и «когда записали», и «когда смотрим» приходят снаружи.
     Так закон может пройти любой день, не трогая часов машины, — тем же
     приёмом, которым проверяется ход краски (D-107). */
  window.sbNoteDue = function (text, writtenAt, nowAt) {
    var src = String(text == null ? "" : text).toLowerCase();
    if (!src) return null;
    var from = startOfDay(typeof writtenAt === "number" ? writtenAt : Date.now());
    var todayAt = startOfDay(typeof nowAt === "number" ? nowAt : Date.now());
    var found = [];

    if (/(^|[^а-яё])сегодня([^а-яё]|$)/.test(src)) found.push({ at: from, said: "today" });
    if (/(^|[^а-яё])завтра([^а-яё]|$)/.test(src)) found.push({ at: from + DAY, said: "tomorrow" });
    if (/(^|[^а-яё])послезавтра([^а-яё]|$)/.test(src)) found.push({ at: from + 2 * DAY, said: "after" });

    var rel = src.match(/через\s+(\d{1,3})\s*(дн|недел|месяц)/);
    if (rel) {
      var n = parseInt(rel[1], 10);
      var mult = rel[2] === "недел" ? 7 : (rel[2] === "месяц" ? 30 : 1);
      found.push({ at: from + n * mult * DAY, said: "in" });
    }

    /* «1 сентября», «1 сент», «15 марта» */
    var named = src.match(/(\d{1,2})\s+([а-яё]{3,})/);
    if (named) {
      var mi = -1;
      for (var i = 0; i < MONTHS.length; i++) {
        if (named[2].indexOf(MONTHS[i]) === 0) { mi = i; break; }
      }
      if (mi >= 0) {
        var dd = parseInt(named[1], 10);
        var y = new Date(from).getFullYear();
        var at = startOfDay(new Date(y, mi, dd, 12).getTime());
        /* ── ГОД ПЕРЕНОСИТСЯ ТОЛЬКО ЧЕРЕЗ ГРАНИЦУ ГОДА ────────────────────
           «1 сентября», написанное в июне, — сентябрь этого года. «20 мая»,
           написанное в июне, — рассказ о прошлом, а не дело: переносить его
           на будущий май значило бы придумать человеку намерение. А вот «5
           января», написанное 30 декабря, отстоит почти на год назад — так
           далеко назад пишут только про следующий год. Отсюда правило:
           перенос ТОЛЬКО если названная дата отстала больше чем на 300
           дней. Это не подгонка, а единственный случай, который иначе не
           различить. */
        if (at < from && (from - at) > 300 * DAY) at = startOfDay(new Date(y + 1, mi, dd, 12).getTime());
        found.push({ at: at, said: "date" });
      }
    }

    /* «25.12» и «25.12.2026» */
    var dot = src.match(/(^|[^\d])(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{2,4}))?([^\d]|$)/);
    if (dot) {
      var d2 = parseInt(dot[2], 10), m2 = parseInt(dot[3], 10) - 1;
      var y2 = dot[4] ? parseInt(dot[4].length === 2 ? "20" + dot[4] : dot[4], 10) : new Date(from).getFullYear();
      if (d2 >= 1 && d2 <= 31 && m2 >= 0 && m2 <= 11) {
        var at2 = startOfDay(new Date(y2, m2, d2, 12).getTime());
        if (!dot[4] && at2 < from && (from - at2) > 300 * DAY) at2 = startOfDay(new Date(y2 + 1, m2, d2, 12).getTime());
        found.push({ at: at2, said: "date" });
      }
    }

    /* «в пятницу» — ближайший такой день, начиная с завтрашнего. */
    var wd = src.match(/в[оо]?\s+([а-яё]{4,})/);
    if (wd) {
      for (var w = 0; w < WEEKDAYS.length; w++) {
        if (wd[1].indexOf(WEEKDAYS[w]) === 0) {
          var cur = new Date(from).getDay();
          var delta = (w - cur + 7) % 7;
          if (delta === 0) delta = 7;
          found.push({ at: from + delta * DAY, said: "weekday" });
          break;
        }
      }
    }

    /* ── ЧТО ОТСЕИВАЕТСЯ, И ЭТО ДВА РАЗНЫХ ПРОШЛОГО ──────────────────────
       Дата, которая была в прошлом УЖЕ КОГДА ЗАМЕТКУ ПИСАЛИ, — рассказ, а
       не дело: «встретились 20 мая», написанное в июне. Такое отсеивается.
       Дата, которая была впереди в миг записи, но с тех пор прошла, — это
       ПРОСРОЧЕННОЕ ДЕЛО, и его нельзя прятать: именно о нём человеку нужно
       знать больше всего. Поэтому отбор идёт по времени ЗАПИСИ, а «поздно
       или нет» считается по сегодняшнему дню. */
    var live = found.filter(function (f) { return f.at >= from; });
    if (!live.length) return null;
    live.sort(function (a, b) { return a.at - b.at; });
    var best = live[0];
    return {
      at: best.at,
      said: best.said,
      late: best.at < todayAt,
      today: best.at === todayAt,
      days: Math.round((best.at - todayAt) / DAY)
    };
  };

  /* Как срок называется человеку. Метка обязана СКАЗАТЬ понятое: молча
     угаданный срок хуже отсутствующего. */
  window.sbNoteDueLabel = function (due) { return dueLabel(due); };

  function dueLabel(due) {
    if (!due) return "";
    if (due.late) return tr("note.due.late");
    if (due.today) return tr("note.due.today");
    if (due.days === 1) return tr("note.due.tomorrow");
    var d = new Date(due.at);
    return tr("note.due.on", { date: d.getDate() + "." + String(d.getMonth() + 1).padStart(2, "0") });
  }

  /* ─────────────────────── ЧАС ЧИТАЕТСЯ В ТЕХ ЖЕ СЛОВАХ (v93) ──────────
     ПОВОД, дословно от основателя 29.08.2026: «если пользователь пишет
     время формата 24:00 в заметках и только на рабочем столе и расширь и
     сделай максимально гениально и концептуально».

     ЭТО ПРОДОЛЖЕНИЕ ОДНОЙ МЫСЛИ, А НЕ НОВАЯ ФУНКЦИЯ. Срок в этой системе
     не заводят полем, его ЧИТАЮТ в написанном (D-111, D-158). День уже
     читается. Час — то же самое, только точнее: «19:30 позвонить» человек
     пишет и так, когда пишет о деле.

     И ГЛАВНОЕ — 24:00. Основатель назвал именно этот формат, и он не
     случайный: по ISO 8601 «24:00» существует и означает НЕ то же, что
     «00:00». 00:00 — начало суток. 24:00 — их КОНЕЦ. Один и тот же миг,
     разный смысл: «сдать к 24:00» значит «до конца сегодня», а «встреча в
     00:00» значит «в полночь, которая открывает завтра». Почти ни одна
     система этого не различает. Эта — различает, и говорит вслух, что
     поняла: метка показывает «до конца сегодня», а не «сегодня 24:00».

     ГРАНИЦЫ, И ОНИ ЗДЕСЬ ГЛАВНОЕ:
       · Минуты обязаны быть ДВУЗНАЧНЫМИ. Так «19:30» — час, а «3:2» — счёт
         матча, «4:3» — соотношение сторон. Одно правило снимает почти все
         ложные срабатывания.
       · Часы 0–24, минуты 00–59. «24:30» не существует и отвергается.
       · Голый час без дня: если названная минута в день записи уже прошла,
         человек говорил про завтра. Догадка ОБЪЯВЛЯЕТСЯ меткой — молча
         угаданный срок хуже отсутствующего.
       · Час НЕ ЗВЕНИТ. Система не будит, не шлёт уведомлений и не просит
         разрешений. Последний час метка считает минуты, в названную минуту
         говорит «сейчас», потом — «просрочено». Приближение вместо звонка.
       · Только на рабочем столе: в окне приложения «Заметки» этого нет.
       · Заметка НЕ ДВИГАЕТСЯ (D-098, D-109): меняется вид, а не место.

     Охраняется tools/note-hour-check.mjs. */

  var MIN = 60000, HOUR = 3600000;

  /* Первый настоящий час в тексте. Чистая функция — ни часов машины, ни
     хранилища; закон может прогнать любую строку. */
  window.sbNoteHour = function (text) {
    var src = String(text == null ? "" : text);
    var re = /(^|[^\d.,:])([01]?\d|2[0-4]):([0-5]\d)(?![\d.,:])/g;
    var m;
    while ((m = re.exec(src))) {
      var h = parseInt(m[2], 10), mi = parseInt(m[3], 10);
      if (h === 24 && mi !== 0) continue;   /* 24:30 не существует */
      return { h: h, m: mi, endOfDay: h === 24, raw: m[2] + ":" + m[3] };
    }
    return hourWords(src);
  };

  /* ── ЧАС СЛОВАМИ (D-896, баг основателя 12.11, видео с планшета) ─────────
     Человек пишет «25 ноября в 11», «в 11 часов утра», «завтра в 9»,
     «в 7 вечера», «at 9 pm», «kell 9» — и это час, хотя двоеточия нет.
     Границы: «в 11» — час только когда за числом нет другого слова (кроме
     «час/часов/утра/дня/вечера/ночи», am/pm): «в 11 классе», «в 3 раза» —
     не час; за числом не стоит «:» или цифра (иначе это «в 25:00», и его
     разбор выше уже отверг); «дня/вечера» — после полудня, «ночи» у 12 — ноль.
     Охраняется tools/notes-type-time-check.mjs. */
  var HW = /(^|[\s,(])(?:в|во|at|kell)\s+(\d{1,2})(?:\s+(час(?:а|ов)?|o'clock))?(?:\s+(утра|дня|вечера|ночи|am|pm|hommikul|päeval|õhtul|öösel))?(?=$|[\s,.;!?)])/i;
  var HW2 = /(^|[\s,(])(\d{1,2})\s+(час(?:а|ов)?)(?:\s+(утра|дня|вечера|ночи))?(?=$|[\s,.;!?)])/i;
  var HW3 = /(^|[\s,(])(\d{1,2})\s*(am|pm)(?=$|[\s,.;!?)])/i;
  function hourWords(src) {
    var m = HW.exec(src), w;
    if (m) {
      var after = src.slice(m.index + m[0].length).replace(/^\s+/, "");
      /* «в 11 классе» — за числом своё слово: это не час */
      if (!m[3] && !m[4] && /^[A-Za-zА-Яа-яЁёÕÄÖÜõäöü]/.test(after)) m = null;
    }
    if (!m) m = HW2.exec(src);
    if (!m) { var p = HW3.exec(src); if (p) m = [p[0], p[1], p[2], null, p[3]]; }
    if (!m) return null;
    var h = parseInt(m[2], 10); w = String(m[4] || "").toLowerCase();
    if (h > 23) return null;
    if ((w === "pm" || w === "дня" || w === "вечера" || w === "päeval" || w === "õhtul") && h < 12) h += 12;
    if ((w === "am" || w === "ночи" || w === "öösel") && h === 12) h = 0;
    return { h: h, m: 0, endOfDay: false, raw: m[0].replace(/^[\s,(]/, ""), words: true };
  }

  /* День (sbNoteDue) плюс час (sbNoteHour) — названный МИГ. */
  window.sbNoteMoment = function (text, writtenAt, nowAt) {
    var hour = window.sbNoteHour(text);
    if (!hour) return null;
    var wrote = typeof writtenAt === "number" ? writtenAt : Date.now();
    var now = typeof nowAt === "number" ? nowAt : Date.now();
    var due = window.sbNoteDue(text, wrote, now);
    var base = due ? due.at : startOfDay(wrote);
    var said = due ? due.said : "bare";
    var at = hour.endOfDay ? base + DAY - 1 : base + hour.h * HOUR + hour.m * MIN;
    if (!due && at < wrote) { at += DAY; base += DAY; said = "next"; }
    var left = at - now;
    return {
      at: at, h: hour.h, m: hour.m, endOfDay: hour.endOfDay, said: said,
      dayOffset: Math.round((base - startOfDay(now)) / DAY),
      late: left < 0,
      strike: left >= 0 && left < MIN,
      soonMin: (left >= MIN && left < HOUR) ? Math.floor(left / MIN) : null
    };
  };

  window.sbNoteMomentLabel = function (mo) { return momentLabel(mo); };

  function two(n) { return (n < 10 ? "0" : "") + n; }

  function momentLabel(mo) {
    if (!mo) return "";
    if (mo.late) return tr("note.due.late");
    if (mo.strike) return tr("note.due.rightNow");
    if (mo.soonMin !== null) return tr("note.due.inMin", { n: mo.soonMin });
    var d = new Date(mo.at);
    var day = mo.dayOffset === 0 ? tr("note.due.today")
            : mo.dayOffset === 1 ? tr("note.due.tomorrow")
            : (d.getDate() + "." + two(d.getMonth() + 1));
    if (mo.endOfDay) return tr("note.due.endOf", { day: day });
    return day + " " + two(mo.h) + ":" + two(mo.m);
  }

  /* ─────────── ЧИСЛО УХОДИТ ИЗ ТЕКСТА, КОГДА СТАЛО МЕТКОЙ (v94) ─────────
     ПОВОД, дословно от основателя 29.08.2026: «после того как пользователь
     указал в заметках на рабочем столе дату или время в таком виде дата
     xx.xx.xxxx и время xx:xx, то всё остаётся как есть, только в самой
     заметке из текста дата и время должны уходить... речь об оптимизации
     места и о бессмысленных дубликатов».

     ОДНА МЫСЛЬ: ЧИСЛО ЖИВЁТ В ОДНОМ МЕСТЕ. Пока «13:00» — просто текст,
     это текст. Как только система его ПРОЧИТАЛА и показала меткой, в двух
     местах стоит одно и то же, и одно из них лишнее. Уходит текст, потому
     что метка знает больше: она умеет сказать «завтра», сосчитать минуты
     и покраснеть.

     ГРАНИЦЫ, И ОНИ ЗДЕСЬ ГЛАВНОЕ:
       · Уходит только ЧИСЛОВАЯ запись — 31.08, 31.08.2026, 11:00. Слова
         «завтра», «31 августа», «в пятницу» остаются: они часть речи
         человека, а не дубликат.
       · Уходит только то, что система ДЕЙСТВИТЕЛЬНО прочитала. Не прочитала
         — не трогает.
       · НИКОГДА НЕ ОСТАВЛЯЕТ ПУСТО. Заметка «13:00» и есть свой час:
         вычеркнуть его значило бы стереть заметку. Остаётся как есть.
       · Не во время письма, а КОГДА ЗАМЕТКУ ОТПУСТИЛИ. Строка, исчезающая
         под пальцами, — не забота, а испуг.
       · Только на рабочем столе.

     Охраняется tools/note-strip-check.mjs. */

  var DATE_LIT = /(^|[^\d])\d{1,2}[.\/]\d{1,2}(?:[.\/]\d{2,4})?(?!\d)/;
  var TIME_LIT = /(^|[^\d.,:])(?:[01]?\d|2[0-4]):[0-5]\d(?![\d.,:])/;

  /* ГДЕ ЧИСТКА РАБОТАЕТ, А ГДЕ НЕТ (v95).
     Основатель, дословно, со снимком развёрнутой заметки: «в полноэкранном
     режиме время и дата не должны фиксироваться и исчезать. иначе будет не
     возможно оставлять там текста».
     Он прав, и причина глубже опечатки. НА СТОЛЕ заметка — предмет: её видно
     целиком, место дорого, и метка говорит больше строки. РАЗВЁРНУТАЯ заметка
     — ЛИСТ: человек пишет, перечитывает, ставит время внутри фразы.
     Вычёркивать числа из-под руки пишущего — значит отнимать у него текст.
     Чистка живёт только на столе. */
  window.sbNoteStripOn = function (el) {
    var host = el && el.closest ? el.closest(".sticky-note") : null;
    return !!host && !host.classList.contains("full");
  };

  /* ОТКАТ: ЧИСЛО ОСТАЁТСЯ В ТЕКСТЕ — метка читается из текста, и вычеркнутое
     число уносило с собой метку («25.11 11:00» становилось «25.11» без часа;
     основатель, 12.11, видео с планшета: «время не вписывается / съедается»).
     Решение D-896 отменяет D-196: текст заметки остаётся ровно набранным.
     Слушатели blur остаются (вызов безвреден), прежний разбор — ниже, для
     отката одной строкой. */
  window.sbNoteStrip = function (text) { return String(text == null ? "" : text); };
  window.sbNoteStripV94 = function (text) {
    var out = String(text == null ? "" : text);
    if (window.sbNoteHour(out)) out = out.replace(TIME_LIT, "$1");
    if (window.sbNoteDue(out)) out = out.replace(DATE_LIT, "$1");
    out = out.replace(/[ \t]{2,}/g, " ")
             .replace(/\s+([,.;:!?])/g, "$1")
             .replace(/^[\s,;:–—-]+/, "")
             .replace(/[\s,;:–—-]+$/, "");
    /* Заметка, от которой осталось пусто, была ЦЕЛИКОМ про этот час.
       Тогда число — не дубликат, а вся заметка. Возвращается как было. */
    return out.trim() ? out : String(text == null ? "" : text);
  };

  function appMentionChips(text) {
    var reg = (window.SysBaby && window.SysBaby.apps) || {};
    var low = String(text || "").toLowerCase();
    var hits = Object.keys(reg).filter(function (id) {
      var def = reg[id];
      if (def.hidden) return false;
      var names = [def.title, def.label, def.brand].filter(Boolean).map(function (s) { return String(s).toLowerCase(); });
      return names.some(function (nm) { return nm.length > 2 && low.indexOf(nm) !== -1; });
    }).slice(0, 4);
    if (!hits.length) return "";
    return '<div class="note-chips">' + hits.map(function (id) {
      var def = reg[id];
      var live = (window.openWindows || {})[id] ? " live" : "";
      return '<button class="note-chip' + live + '" type="button" data-app="' + esc(id) + '">' +
        '<span class="chip-tile" style="background:' + esc(def.color || "#334") + '"></span>' + esc(appTitleOf(id)) + "</button>";
    }).join("") + "</div>";
  }

  /* Where a note can actually sit.

     Unlike an icon this does NOT snap to the application grid — a note is a
     thing you put somewhere, not a thing that belongs in a slot. It keeps the
     position it was given whenever that position is free, and only when it
     is not does it walk outward in small steps until it finds room. The
     search is a spiral rather than a scan so the note lands near where the
     hand left it, not at the start of a row. */
  /* ── СЕРЕДИНА — ДЛЯ «МЫСЛИ» (D-1020-CENTRE-KEPT, правило основателя 12.11.2026) ─────────
     Система никогда не кладёт сама (приветствие, раскладка, перенос в кадр) заметку или вещь в
     середину экрана: касание середины отдано «мысли», иначе человек учится жать в центр, а
     открывается заметка. Геометрия — та же, что у касания (desktools inCenter): центр W/2, H·0,5,
     радиус max(64, 0,17·min(W,H)); поле 12 px — запас на прижим к кадру. Рука вправе положить
     заметку куда угодно: правило судит только места, которые выбирает система.
     Охраняется tools/centre-for-thought-check.mjs. */
  /* в координатах слоя заметок (он начинается под шапкой): place-координаты заметки — от него */
  function centreZone() {
    var W = window.innerWidth, H = window.innerHeight, L = notesLayer(), b = L ? L.getBoundingClientRect() : { left: 0, top: 0 };
    return { x: W / 2 - b.left, y: H * 0.5 - b.top, r: Math.max(64, Math.min(W, H) * 0.17) };
  }
  function touchesCentre(px, py, w, h) {
    var c = centreZone(), qx = Math.max(px, Math.min(c.x, px + w)), qy = Math.max(py, Math.min(c.y, py + h));
    var d = c.r + 12;
    return (c.x - qx) * (c.x - qx) + (c.y - qy) * (c.y - qy) < d * d;
  }
  window.sbCentreZone = centreZone;
  window.sbTouchesCentre = touchesCentre;
  /* место, оставленное рукой (перенос, касание пустого места), помечается hand: раскладка его не
     судит по середине. Всё без пометки — место выбрала система. */
  function markHand(id, el) {
    if (el) el.setAttribute("data-hand", "1");
    var S = window.sbNotesStore; if (!S || !id) return;
    var all = S.load(), hit = false;
    for (var i = 0; i < all.length; i++) if (all[i].id === id && !all[i].hand) { all[i].hand = true; hit = true; }
    if (hit) S.save(all);
  }

  function noteSpotNear(x, y, w, h, exceptEl, keepCentre) {
    var pad = 10;
    var maxX = Math.max(4, window.innerWidth - w - 4);
    var maxY = Math.max(48, window.innerHeight - h - 12);
    var others = (window.sbDesktopObstacles ? window.sbDesktopObstacles(exceptEl) : []);
    function free(px, py) {
      if (keepCentre && touchesCentre(px, py, w, h)) return false;
      for (var i = 0; i < others.length; i++) {
        var o = others[i];
        if (!(px + w + pad <= o.x || o.x + o.w + pad <= px ||
              py + h + pad <= o.y || o.y + o.h + pad <= py)) return false;
      }
      return true;
    }
    var sx = clamp(Math.round(x), 4, maxX), sy = clamp(Math.round(y), 48, maxY);
    if (free(sx, sy)) return { x: sx, y: sy };
    var step = 18, rings = keepCentre ? 40 : 14, squash = keepCentre ? 1 : 0.7;
    for (var ring = 1; ring <= rings; ring++) {
      for (var a = 0; a < 12; a++) {
        var ang = (a / 12) * Math.PI * 2;
        var px = clamp(Math.round(sx + Math.cos(ang) * ring * step), 4, maxX);
        var py = clamp(Math.round(sy + Math.sin(ang) * ring * step * squash), 48, maxY);
        if (free(px, py)) return { x: px, y: py };
      }
    }
    /* места без помех нет — середина всё равно не отдаётся: только её и обходим */
    if (keepCentre && touchesCentre(sx, sy, w, h)) {
      for (var r2 = 1; r2 <= rings; r2++) {
        for (var a2 = 0; a2 < 12; a2++) {
          var g = (a2 / 12) * Math.PI * 2;
          var qx = clamp(Math.round(sx + Math.cos(g) * r2 * step), 4, maxX), qy = clamp(Math.round(sy + Math.sin(g) * r2 * step), 48, maxY);
          if (!touchesCentre(qx, qy, w, h)) return { x: qx, y: qy };
        }
      }
    }
    return { x: sx, y: sy };
  }

  /* Where the note sits in the room decides how much of the wallpaper's light
     falls on it. Written once, on placement — a static value costs nothing,
     and the desktop is already paying for a moving wallpaper. */
  /* ЗАГОЛОВОК — ПЕРВАЯ СТРОКА, ТЕЛО — ВСЁ ОСТАЛЬНОЕ. Хранится по-прежнему
     одна строка: заголовок не заводился как поле, он был всегда, просто его
     не читали. Данные, которые не пришлось переносить, невозможно потерять
     при переносе. */
  function splitNote(text) {
    var s = String(text == null ? "" : text);
    var i = s.indexOf("\n");
    return i === -1 ? { title: s, body: "" } : { title: s.slice(0, i), body: s.slice(i + 1) };
  }
  function joinNote(title, body) {
    var t = String(title == null ? "" : title);
    var b = String(body == null ? "" : body);
    return b ? t + "\n" + b : t;
  }

  function lightNote(el) {
    var nx = (el.offsetLeft + el.offsetWidth / 2) / Math.max(1, window.innerWidth);
    var ny = (el.offsetTop + el.offsetHeight / 2) / Math.max(1, window.innerHeight);
    el.style.setProperty("--nx", nx.toFixed(3));
    el.style.setProperty("--ny", ny.toFixed(3));
    /* Ряд огней висит НАД заметкой. У заметки, прижатой к верху стола, над
       ней ничего нет, кроме полосы, — там ряд переворачивается вниз. */
    if (el.classList && el.classList.contains("sticky-note")) {
      el.classList.toggle("lights-below", el.offsetTop < 32);
    }
  }

  /* The note's position, or nothing at all. Reads the inline style rather
     than the layout box so it is still right while the element is detached,
     and refuses to answer when there is nothing trustworthy to say. */
  function notePos(el) {
    if (!el) return null;
    /* РАЗВЁРНУТАЯ ЗАМЕТКА НЕ ИМЕЕТ МЕСТА НА СТОЛЕ (v64). Пока она на весь
       экран, её собственные координаты сняты, а рамка показывает экран, а не
       стол. Ответить здесь значило бы записать в хранилище координаты
       полноэкранного окна — тот же дефект, что чинили с клавиатурой: чужое
       решение, записанное как решение человека. Молчание тут — правильный
       ответ: место заметки не изменилось, его просто сейчас не спрашивают. */
    if (el.classList && el.classList.contains("full")) return null;
    var l = parseFloat(el.style.left), t = parseFloat(el.style.top);
    if (isFinite(l) && isFinite(t)) return { x: Math.round(l), y: Math.round(t) };
    if (!el.isConnected) return null;
    return { x: el.offsetLeft, y: el.offsetTop };
  }

  function buildNote(rec) {
    var host = notesLayer();
    if (!host) return null;
    var el = doc.createElement("div");
    el.className = "sticky-note";
    el.setAttribute("data-id", rec.id);
    /* стол заметки (D-1358): своё — у своих столов, без отметки — первый стол */
    el.setAttribute("data-desk", rec.desk || "main");
    el.style.left = num(rec.x, 120) + "px";
    el.style.top = num(rec.y, 140) + "px";
    if (rec.hand) el.setAttribute("data-hand", "1");
    /* ── ЗАМЕТКА — ЭТО ОКНО, У КОТОРОГО ЗАГОЛОВОК СВОЙ ПЕРВЫЙ РЯД (v64) ────
     *
     * ПОВОД, дословно от основателя 24.08.2026: «если начинаешь печатать
     * заметку или переносишь её по рабочему столу, в блоке у заметки должны
     * появиться такие же пункты управления, как и у окон - закрыть, свернуть,
     * развернуть. в режиме развернуть показываетсяя не только заголов
     * заметки, но ещё и тело заметки, тело можно изменять и дополнять только
     * в полноэкранном режиме».
     *
     * ЗАГОЛОВОК НЕ ЗАВОДИЛСЯ — ОН БЫЛ ВСЕГДА. Заголовок заметки — её первая
     * строка, тело — всё остальное. Ни нового поля, ни переноса данных: у
     * каждой уже написанной заметки заголовок появился в ту минуту, когда её
     * написали. Хранится по-прежнему одна строка, и это важнее удобства:
     * данные, которые не пришлось переносить, невозможно потерять при
     * переносе.
     *
     * Охраняется tools/note-window-check.mjs.
     */
    /* Огни — ТЕ ЖЕ КНОПКИ, ЧТО У ОКНА: те же классы .lights/.light, тот же
       рисунок. Основатель, дословно, 25.08.2026: «сделай кнопки у заметок
       точной копией кнопок как у окон (без багов) ... в случае с заметками
       развернуть и свернуть это одна кнопку». Поэтому огня два: закрыть и
       качель — растянуть, пока заметка маленькая, вернуть, когда во весь
       экран. Обе картинки лежат в одной кнопке, показывается одна — какую
       выбирает состояние заметки, а не перерисовка. */
    el.innerHTML =
      '<div class="lights note-lights">' +
        '<button class="light close" type="button" aria-label="' + esc(tr("note.delete")) + '">' +
          sbZnak("close") + '</button>' +
        '<button class="light max" type="button" aria-label="' + esc(tr("note.maximize")) + '">' +
          sbZnak("max", "ic-max") +
          sbZnak("min", "ic-min") + '</button>' +
      '</div>' +
      '<textarea class="note-text" rows="1" autocomplete="off" placeholder="' + esc(tr("note.placeholder")) + '" aria-label="' + esc(tr("note.aria")) + '"></textarea>' +
      '<textarea class="note-body" autocomplete="off" placeholder="' + esc(tr("note.bodyPlaceholder")) + '" aria-label="' + esc(tr("note.body")) + '"></textarea>' +
      '<div class="note-chip-host"></div>';
    var ta = el.querySelector(".note-text");
    var bodyEl = el.querySelector(".note-body");
    /* ЧИСТЫЙ ЛИСТ (D-260): спокойная заметка с одним вопросом вместо
       приглашения писать. Поле — то же; иной только вид и вопрос. */
    if (rec.sheet) {
      el.classList.add("sheet");
      ta.setAttribute("placeholder", tr("note.sheetQ"));
    }
    var parts = splitNote(rec.text);
    ta.value = parts.title;
    bodyEl.value = parts.body;
    el.classList.toggle("has-body", !!parts.body.trim());
    el.title = parts.body.trim() ? tr("note.more") : "";
    host.appendChild(el);
    autoGrow(ta);
    lightNote(el);
    paintChips(el, wholeText(), rec);

    function wholeText() { return joinNote(ta.value, bodyEl.value); }

    var lastNonEmpty = wholeText();

    function persist() {
      /* ── УБРАННАЯ ЗАМЕТКА НЕ ВОСКРЕСАЕТ (v78) ──────────────────────────
         Ниже есть строка «не нашли в живых — добавим». Она нужна, пока
         заметка живая: хранилище могло не успеть узнать о ней. Но после
         удаления заметки в живых её и НЕ ДОЛЖНО быть, и та же строка
         возвращала её обратно — потому что blur от закрытия вызывает
         сохранение уже ПОСЛЕ softDelete. Прибор показал это в лоб: заметка
         оставалась в живых и не попадала в Эхо.
         Метка ставится в самом начале удаления, до всякого blur. */
      if (el._sbRemoved) return;
      var live = window.sbNotesStore ? window.sbNotesStore.load() : [];
      var found = false;
      var value = wholeText();
      if (!value.trim() && lastNonEmpty.trim() && doc.activeElement !== ta && doc.activeElement !== bodyEl) value = lastNonEmpty;  /* Android blur glitch guard */
      for (var i = 0; i < live.length; i++) {
        if (live[i].id === rec.id) {
          live[i].text = value;
          live[i].updatedAt = Date.now();
          live[i].onDesktop = true;
          /* Never take geometry from a node that is not on screen. A save can
             land mid-rebuild — the debounced write fires 250ms after a
             keystroke, and a store notification rebuilds the layer — and a
             detached element reports 0,0 for both offsets. That is how a note
             ended up in the top-left corner having never been dragged there:
             it was not moved, it was measured while it was nowhere. */
          var pos = notePos(el);
          if (pos) { live[i].x = pos.x; live[i].y = pos.y; }
          found = true;
        }
      }
      if (!found) {
        var np = notePos(el) || { x: num(rec.x, 120), y: num(rec.y, 140) };
        var nr = { id: rec.id, text: value, pinned: false, updatedAt: Date.now(), onDesktop: true, x: np.x, y: np.y };
        if (rec.desk) nr.desk = rec.desk;
        live.unshift(nr);
      }
      if (window.sbNotesStore) window.sbNotesStore.save(live);
    }
    el._sbPersist = persist;

    /* Принять правку, пришедшую не отсюда (из приложения «Записи», из другой
       вкладки), не уничтожая предмет: значения меняются, узел остаётся тем
       же, и всё, что человек с ним сделал, остаётся при нём. */
    el._sbAdopt = function (next) {
      var p = splitNote(next.text);
      var moved = false;
      if (ta.value !== p.title) { ta.value = p.title; moved = true; }
      if (bodyEl.value !== p.body) { bodyEl.value = p.body; moved = true; }
      if (!el.classList.contains("full")) {
        var nx = num(next.x, NaN), ny = num(next.y, NaN);
        if (isFinite(nx) && el.style.left !== nx + "px") { el.style.left = nx + "px"; moved = true; }
        if (isFinite(ny) && el.style.top !== ny + "px") { el.style.top = ny + "px"; moved = true; }
      }
      if (!moved) return;
      el.classList.toggle("has-body", !!p.body.trim());
      el.title = p.body.trim() ? tr("note.more") : "";
      autoGrow(ta);
      lightNote(el);
      paintChips(el, next.text || "", next);
    };

    function noteChanged() {
      var whole = wholeText();
      if (whole.trim()) lastNonEmpty = whole;
      el.classList.toggle("has-body", !!bodyEl.value.trim());
      el.title = bodyEl.value.trim() ? tr("note.more") : "";
      autoGrow(ta);
      paintChips(el, whole, rec);
      if (saveTimers[rec.id]) clearTimeout(saveTimers[rec.id]);
      /* Кого штамповать, решает не догадка, а последнее касание руки. */
      if (window.sbDeskTouched) window.sbDeskTouched(rec.id);
      saveTimers[rec.id] = setTimeout(function () { persist(); if (window.sbNotesStore) window.sbNotesStore.notify(); }, 250);
    }
    ta.addEventListener("input", noteChanged);
    bodyEl.addEventListener("input", noteChanged);
    /* Отпустили заметку — прочитанное число уходит из текста. */
    function stripOnLeave(el) {
      return function () {
        if (!window.sbNoteStripOn(el)) return;
        var next = window.sbNoteStrip(el.value);
        if (next !== el.value) { el.value = next; noteChanged(); }
      };
    }
    ta.addEventListener("blur", stripOnLeave(ta));
    bodyEl.addEventListener("blur", stripOnLeave(bodyEl));
    /* Перевод строки в заголовке — это не перевод строки, а переход к телу:
       у заголовка ровно одна строка, и заводить вторую ему нечем. */
    ta.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" || ev.shiftKey) return;
      ev.preventDefault();
      if (!el.classList.contains("full")) setFull(true);
      setTimeout(function () { try { bodyEl.focus(); } catch (e) { /* ignore */ } }, 60);
    });
    bodyEl.addEventListener("focus", function () {
      el.classList.add("focused");
      if (isTouch()) keyboardWatch(el);
    });
    bodyEl.addEventListener("blur", function () {
      if (isTouch()) keyboardStop();
      persist();
      if (window.sbNotesStore) window.sbNotesStore.notify();
    });
    ta.addEventListener("focus", function () {
      el.classList.add("focused");
      dropHold();          /* правка сама держит огни — задержке нечего добавить */
      if (isTouch()) keyboardWatch(el);
    });
    ta.addEventListener("blur", function () {
      el.classList.remove("focused");
      if (isTouch()) keyboardStop();
      if (!ta.value.trim() && !bodyEl.value.trim() && !el.classList.contains("full")) {
        removeNote(el, rec.id, false); return;
      }
      persist();
      if (window.sbNotesStore) window.sbNotesStore.notify();
    });
    /* Три огня, те же и в том же порядке, что у окна. Закрыть — в Эхо, а не
       в небытие: закрытое окно тоже возвращается. Свернуть — обратно на
       стол. Развернуть — на весь экран, и только там правится тело. */
    function setFull(on) {
      if (on) {
        if (el.classList.contains("full")) return;
        $$(".sticky-note.full").forEach(function (n) { if (n !== el && n._sbSetFull) n._sbSetFull(false); });
        liftNotes(0);                          /* см. keyboardFollow: fixed и transform несовместимы */
        /* Место на столе объявлено в самом предмете (style.left/top/width) —
           значит из стилей его не перекрыть ничем, кроме !important, а
           !important в таблице означал бы, что правило спорит с предметом.
           Место снимается на время и возвращается точно тем же, чем было:
           тогда «свернуть» возвращает не «примерно туда», а туда. */
        el._sbGeom = { left: el.style.left, top: el.style.top, width: el.style.width };
        el.style.left = ""; el.style.top = ""; el.style.width = "";
        el.classList.add("full");
        fullNoteId = rec.id;
        doc.documentElement.classList.add("sb-note-full");
      } else {
        if (!el.classList.contains("full")) return;
        el.classList.remove("full");
        if (el._sbGeom) {
          el.style.left = el._sbGeom.left;
          el.style.top = el._sbGeom.top;
          el.style.width = el._sbGeom.width;
          el._sbGeom = null;
        }
        lightNote(el);
        if (fullNoteId === rec.id) fullNoteId = null;
        if (!doc.querySelector(".sticky-note.full")) doc.documentElement.classList.remove("sb-note-full");
      }
    }
    /* ── ОГНИ НЕ ГАСНУТ В ТОТ ЖЕ МИГ, КОГДА ОТПУСТИЛИ (v66) ─────────────────
       ПОВОД, дословно от основателя 25.08.2026: «при перемещении заметок,
       кнопки видны только во время переноса и нажать на них пользователь не
       успевает - нужно сделать так, чтобы они не сразу исчезали и чтобы
       пользователь мог успеть нажать на кнопку закрыть или развернуть».

       Признак «dragging» кончается в миг отпускания — а разговор с заметкой
       в этот миг не кончается: рука ещё над ней и тянется к кнопке. Поэтому
       после переноса заметка остаётся В РУКАХ ещё немного: столько, чтобы
       поднять палец, увидеть ряд и попасть в кнопку, и мало, чтобы стол
       успел засориться. Задержка снимается сама и снимается заново при каждом
       новом касании этой заметки — держат её не часы, а внимание.

       СРОК УКОРОЧЕН ПО СЛОВУ ОСНОВАТЕЛЯ 27.08.2026 (D-176): «кнопки закрытия
       и развертывания у заметок должны исчезать через 1-2 секунды, а не через
       5». Было четыре секунды и они читались как пять. Стало полторы: этого
       хватает на движение руки к кнопке, которая уже под пальцем, и не хватает,
       чтобы ряд начал жить своей жизнью поверх стола. */
    var holdTimer = 0;
    function holdLights(ms) {
      if (holdTimer) clearTimeout(holdTimer);
      el.classList.add("lights-held");
      holdTimer = setTimeout(function () {
        holdTimer = 0;
        el.classList.remove("lights-held");
      }, ms || 1500);
    }
    function dropHold() {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; }
      el.classList.remove("lights-held");
    }
    el._sbHoldLights = holdLights;

    el._sbSetFull = setFull;
    function syncMaxLabel() {
      var b = el.querySelector(".light.max");
      if (b) b.setAttribute("aria-label", esc(tr(el.classList.contains("full") ? "note.minimize" : "note.maximize")));
    }
    /* ── РЯД ОГНЕЙ НЕ ОТБИРАЕТ НАВОДКУ (v67) ────────────────────────────────
       ПОВОД, дословно от основателя 25.08.2026: «во время редактирования
       заметок, я не могу нажать на кнопку развернуть и закрыть».

       ЧТО ПРОИСХОДИЛО, и это цепочка, а не один промах. Палец опускается на
       кнопку → текстовое поле теряет наводку → уходит клавиатура → слой
       заметок едет обратно вниз (это его работа: см. «клавиатура не двигает
       заметку») → а вместе со слоем едет и кнопка. К мигу, когда палец
       поднимается, её под пальцем уже нет: нажатие достаётся пустому месту.
       Кнопка убегала ровно от того, кто в неё целился.

       ЛЕЧЕНИЕ В ОДНУ СТРОКУ, И ОНО В КОРНЕ ЦЕПОЧКИ: preventDefault на
       pointerdown не даёт наводке уйти вовсе. Клавиатура остаётся, слой не
       едет, кнопка стоит на месте — и обычный click срабатывает как везде.
       Чинить хвост (ловить палец, откладывать спуск слоя) значило бы
       городить сторожей над дефектом, которого не должно быть. */
    el.querySelector(".note-lights").addEventListener("pointerdown", function (ev) {
      if (!ev.target || !ev.target.closest(".light")) return;
      try { ev.preventDefault(); } catch (e) { /* ignore */ }
    });

    el.querySelector(".light.close").addEventListener("click", function (ev) {
      ev.stopPropagation();
      setFull(false);
      removeNote(el, rec.id, true);
    });
    el.querySelector(".light.max").addEventListener("click", function (ev) {
      ev.stopPropagation();
      holdLights(4000);
      setFull(!el.classList.contains("full"));
      syncMaxLabel();
      if (el.classList.contains("full")) setTimeout(function () { try { bodyEl.focus(); } catch (e2) { /* ignore */ } }, 80);
      else persist();
    });

    /* ЗАМЕТКА ПЕРЕТАСКИВАЕТСЯ КАК ЗНАЧОК (v47).
     *
     * Прежде перетаскивание начиналось где угодно, КРОМЕ текста, — а текст
     * занимает почти всю заметку. Ухватить её было не за что, и основатель
     * написал прямо: заметки не перемещаются.
     *
     * Правило теперь такое же, как у значков приложений и как у виджетов на
     * телефоне: пока заметку НЕ ПРАВЯТ, вся она — ручка. Нажатие без движения
     * ставит курсор и открывает правку; нажатие с движением двигает. Когда
     * заметка в правке, она не двигается вовсе: там человек работает с
     * текстом, и увести из-под него лист было бы худшим из решений.
     */
    var drag = null;
    el.addEventListener("pointerdown", function (ev) {
      if (ev.target && ev.target.closest(".light, .note-chip")) return;
      if (el.classList.contains("full")) return;         /* на весь экран — не двигаем */
      /* ── ПИШУЩУЮ ЗАМЕТКУ МОЖНО УНЕСТИ ЗА КРАЙ (v66) ─────────────────────
         Повод, дословно от основателя 25.08.2026: «когда пишешь в заметку,
         то её нельзя взять и перенести, пока не нажмёшь в другое место».
         Прежнее правило v47 «правят — не двигаем» защищало текст от того,
         чтобы лист уехал из-под руки, — но заодно требовало лишнего
         нажатия в пустоту. Граница теперь проходит не по состоянию, а по
         МЕСТУ ХВАТКИ: сам текст принадлежит письму (курсор, выделение,
         прокрутка), а кромка листа и ряд огней — руке. Клавиатура при
         переносе не прячется: отпустил — пишешь дальше. */
      var onText = !!(ev.target && ev.target.closest(".note-text, .note-body"));
      if (el.classList.contains("focused") && onText) return;   /* текст — письму */
      drag = {
        sx: ev.clientX, sy: ev.clientY,
        ox: el.offsetLeft, oy: el.offsetTop,
        moved: false, onText: onText
      };
      /* Текст не должен перехватить жест: без этого браузер ставит курсор и
         начинает выделение прежде, чем станет ясно, тащат заметку или нет. */
      if (onText) { try { ev.preventDefault(); } catch (e) { /* ignore */ } }
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    });
    el.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      var dx = ev.clientX - drag.sx, dy = ev.clientY - drag.sy;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      drag.moved = true;
      el.classList.add("dragging");
      /* The note follows the hand, always. Refusing to move whenever the path
         crossed an icon is what made notes feel stuck: on a desktop with ten
         icons most of the screen is a wall. Room is found on release instead,
         which is the moment the visitor actually means a position. */
      var nx = clamp(drag.ox + dx, 4, Math.max(4, window.innerWidth - el.offsetWidth - 4));
      var ny = clamp(drag.oy + dy, 48, Math.max(48, window.innerHeight - 60));
      el.style.left = nx + "px"; el.style.top = ny + "px";
    });
    function endDrag() {
      if (!drag) return;
      var moved = drag.moved;
      var wasOnText = drag.onText;
      drag = null;
      el.classList.remove("dragging");
      if (!moved && wasOnText) {
        /* Нажали и не повели — значит хотели писать. */
        try { ta.focus(); } catch (e) { /* ignore */ }
        return;
      }
      if (!moved) return;   /* нажали кромку и не повели — ничего не значит */
      if (moved) {
        holdLights(4000);   /* рука ещё над заметкой — см. запись выше */
        var spot = noteSpotNear(el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight, el);
        if (spot.x !== el.offsetLeft || spot.y !== el.offsetTop) {
          el.classList.add("settling");
          el.style.left = spot.x + "px";
          el.style.top = spot.y + "px";
          setTimeout(function () { el.classList.remove("settling"); }, 320);
        }
        lightNote(el);
        if (window.sbPersistNotePosition) window.sbPersistNotePosition(rec.id, spot.x, spot.y);
        markHand(rec.id, el);
      }
    }
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    return el;
  }

  function paintChips(el, text, rec) {
    var host = el.querySelector(".note-chip-host");
    if (!host) return;
    /* Срок читается из тех же слов и показывается рядом с упоминаниями
       приложений: и то и другое — то, что система ВЫЧИТАЛА в заметке, а не
       завела отдельно. */
    var due = window.sbNoteDue(text, rec && rec.updatedAt);
    var mo = window.sbNoteMoment(text, rec && rec.updatedAt);
    el.classList.toggle("is-due", mo ? (mo.dayOffset === 0 && !mo.late) : (!!due && due.today));
    el.classList.toggle("is-late", mo ? mo.late : (!!due && due.late));
    /* Час живёт: тик ниже пересчитывает метку по этим двум полям. */
    el._sbChipText = text; el._sbChipRec = rec;
    var state = mo
      ? (mo.late ? " late" : (mo.strike ? " strike" : (mo.soonMin !== null ? " soon" : (mo.dayOffset === 0 ? " now" : ""))))
      : (due ? (due.late ? " late" : (due.today ? " now" : "")) : "");
    /* ── БУДИЛЬНИК СТАВИТСЯ НАЖАТИЕМ НА МЕТКУ ЧАСА (D-198) ─────────────────
       Тем же жестом, каким открывается календарь на метке дня. Метка часа
       становится кнопкой ТОЛЬКО когда час назван и миг ещё впереди: будить
       в прошлое незачем, а кнопка, которая ничего не делает, врёт видом. */
    var armed = (mo && window.sbAlarms && !mo.late)
      ? !!window.sbAlarms.at(rec && rec.id, mo.at) : false;
    var canArm = !!(mo && window.sbAlarms && !mo.late);
    var bell = sbZnak("bell", "note-bell");
    var dueMark = (mo || due)
      ? (canArm ? '<button type="button" class="note-due' + state + (armed ? " armed" : "") +
                  '" data-arm="' + esc(String(mo.at)) + '" title="' + esc(tr("alarm.arm")) + '">'
                : '<span class="note-due' + state + '">') +
        sbZnak("clock") +
        esc(mo ? momentLabel(mo) : dueLabel(due)) + (armed ? bell : "") +
        (canArm ? "</button>" : "</span>")
      : "";
    host.innerHTML = dueMark + appMentionChips(text);
    var armBtn = host.querySelector("[data-arm]");
    if (armBtn) {
      armBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var at = parseInt(armBtn.getAttribute("data-arm"), 10);
        var id = rec && rec.id;
        if (!window.sbAlarms || !id || !at) return;
        if (window.sbAlarms.at(id, at)) {
          window.sbAlarms.clear(id, at);
          if (window.showToast) window.showToast(tr("alarm.title"), tr("alarm.off"), null, false, "", "confirm");
        } else {
          window.sbAlarms.set(id, at, String(text || "").slice(0, 60));
          if (window.showToast) window.showToast(tr("alarm.title"), tr("alarm.set"), null, false, "", "confirm");
        }
        paintChips(el, text, rec);
      });
    }
    $$(".note-chip", host).forEach(function (b) {
      b.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (window.toggleApp) window.toggleApp(b.getAttribute("data-app"));
      });
    });
  }

  /* ── ПЕЧАТЬ ВИДНА В МИГ, КОГДА ОНА СТАВИТСЯ (D-219) ──────────────────────
   *
   * ПОВОД. Основатель: «пользователи должны это понимать и осозновать».
   * Понимать — это не прочитать абзац в окне, а увидеть своими глазами, что
   * СЕЙЧАС произошло с твоими словами.
   *
   * ЧТО ПРОИСХОДИТ НА САМОМ ДЕЛЕ. Человек дописал строку, отпустил клавишу —
   * и через мгновение заметки уходят в носитель: в ту же ячейку, что лежит
   * на диске, с новыми случайными числами. До сих пор это было СОВЕРШЕННО
   * НЕВИДИМО. Система делала самое важное молча, и человеку оставалось
   * верить на слово.
   *
   * ЧТО СДЕЛАНО. На заметке, которую правили последней, на полторы секунды
   * проступает ПЕЧАТЬ — лицо той самой плитки носителя, выведенное из её новых
   * байтов. Не значок «сохранено»: значок нарисовал бы кто угодно. Рисунок
   * меняется каждый раз, потому что меняются байты, и это видно глазом.
   *
   * ЧЕГО ЗДЕСЬ НЕТ. Печати нет, когда замка нет: тогда слова ложатся на диск
   * открытыми, и рисовать печать было бы враньём. Молчание в этом случае —
   * тоже сообщение, и оно правдивое.
   *
   * Охраняется tools/desk-seal-check.mjs.
   */
  var lastTouched = null;
  var NOTES_KEY = "sysbaby.notes.v2";
  window.sbDeskTouched = function (id) { lastTouched = id == null ? null : String(id); };

  function stampSeal(env) {
    if (!window.sbSeals || !lastTouched) return null;
    var el = doc.querySelector('.sticky-note[data-id="' + String(lastTouched).replace(/"/g, '\\"') + '"]');
    if (!el) return null;
    var f = window.sbSeals.face(window.sbSeals.cipher(env));
    var old = el.querySelector(".note-seal");
    if (old) old.remove();
    var box = doc.createElement("span");
    box.className = "note-seal";
    box.setAttribute("aria-hidden", "true");
    box.setAttribute("data-face", f.d.length ? String(f.hue) : "0");
    box.style.setProperty("--h", f.hue);
    box.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + f.d + '"/></svg>';
    el.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, 1500);
    return box;
  }

  /* «След» (D-1363): пока правленая заметка уходит в носитель, она ждёт — ожидание названо aria-busy, и по её
     кромке бежит искра; печать легла (vault:sealed) или запись не ушла (12 с) — ожидание снимается. */
  var sealingEl = null, sealingT = 0;
  function sealingOff() {
    clearTimeout(sealingT); sealingT = 0;
    if (sealingEl) { sealingEl.removeAttribute("aria-busy"); sealingEl = null; }
  }
  if (window.sbBus && window.sbBus.on) {
    window.sbBus.on("vault:sealing", function (d) {
      if (!d || !d.keys || d.keys.indexOf(NOTES_KEY) < 0 || !lastTouched) return;
      var el = doc.querySelector('.sticky-note[data-id="' + String(lastTouched).replace(/"/g, '\\"') + '"]');
      if (!el) return;
      if (sealingEl && sealingEl !== el) sealingEl.removeAttribute("aria-busy");
      sealingEl = el; el.setAttribute("aria-busy", "true");
      clearTimeout(sealingT); sealingT = setTimeout(sealingOff, 12000);
    });
  }
  if (window.sbBus && window.sbBus.on) {
    window.sbBus.on("vault:sealed", function (d) {
      if (!d || d.key !== NOTES_KEY) return;
      sealingOff();
      try {
        var env = window.sbSeals && window.sbSeals.bytes(d.name);
        if (env) stampSeal(env);
      } catch (e) { /* ignore */ }
    });
  }

  /* ЧАС ПРИБЛИЖАЕТСЯ САМ. Полминуты — шаг, при котором «через 12 мин»
     не врёт больше чем на полминуты, а стол не пересчитывается зря:
     трогаются только те заметки, в которых час вообще написан. */
  setInterval(function () {
    $$(".sticky-note").forEach(function (el) {
      if (el._sbChipText == null) return;
      if (!window.sbNoteHour(el._sbChipText)) return;
      paintChips(el, el._sbChipText, el._sbChipRec);
    });
  }, 30000);

  /* РАЗМЕР ЗАМЕТКИ ИДЁТ ЗА ТЕКСТОМ С ПЕРВОГО СЛОВА (v47).
   *
   * Прежде за текстом шла только высота, а ширина стояла намертво — 196px из
   * стилей. Слово «Hi» получало лист размером с ладонь, почти пустой, и
   * основатель сказал об этом так: подстраивается, но не с первого слова.
   *
   * Теперь ширина считается по самой длинной строке, измеренной ТЕМ ЖЕ
   * шрифтом, которым текст нарисован: короткая заметка становится маленькой
   * сразу, длинная растёт до предела и дальше переносит строки. Измеряется
   * настоящим замером в холсте, а не оценкой «примерно семь пикселей на
   * букву»: буквы разной ширины, а кириллица шире латиницы.
   */
  var MEASURE = null;
  function textWidth(ta, line) {
    if (!MEASURE) MEASURE = doc.createElement("canvas").getContext("2d");
    var cs = window.getComputedStyle(ta);
    MEASURE.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " / " + cs.lineHeight + " " + cs.fontFamily;
    return MEASURE.measureText(line).width;
  }

  var NOTE_MIN_W = 118, NOTE_MAX_W = 320;

  function autoGrow(ta) {
    var el = ta.closest ? ta.closest(".sticky-note") : null;
    if (el) {
      var lines = String(ta.value || ta.placeholder || "").split("\n");
      var widest = 0, i;
      for (i = 0; i < lines.length; i++) widest = Math.max(widest, textWidth(ta, lines[i]));
      var pad = el.offsetWidth - ta.offsetWidth + 2;           /* поля самой заметки */
      if (!(pad > 0)) pad = 24;
      /* ── МЕСТА ПОД КРЕСТИК БОЛЬШЕ НЕ НУЖНО (D-146) ────────────────────
         Здесь к ширине прибавлялось 18 пикселей «под крестик». Крестика
         внутри заметки давно нет: огни переехали НАРУЖУ, они висят над
         заметкой (.note-lights, bottom: 100% + 5px). Прибавка осталась и
         легла целиком на правую сторону — поэтому справа поле было на 18
         пикселей шире, чем слева, и основатель говорил об этом ЧЕТЫРЕЖДЫ.
         Ошибка держалась не потому, что её не видели, а потому, что закон о
         поле сверял только верх, лево и низ, а про право был написан
         ОПРАВДАНИЕМ в комментарии вместо замера. Оправдание снято, замер
         добавлен, прибавка убрана. */
      var want = Math.ceil(widest) + pad;
      el.style.width = Math.round(Math.min(NOTE_MAX_W, Math.max(NOTE_MIN_W, want))) + "px";
    }
    ta.style.height = "auto";
    ta.style.height = Math.min(260, Math.max(20, ta.scrollHeight)) + "px";
  }

  /* ── КЛАВИАТУРА НЕ ДВИГАЕТ ЗАМЕТКУ (v64) ────────────────────────────────
   *
   * ПОВОД, дословно от основателя 25.08.2026, с тремя снимками подряд:
   * «выбираю заметку и хочу в ней написать, но появляется клавиатура и
   * сдвигает заметку - так быть не должно».
   *
   * ЧТО БЫЛО. Здесь стоял keyboardClamp, и он писал НАСТОЯЩУЮ координату:
   * el.style.top. А persist() читает координату оттуда же — и сохраняет её.
   * То есть заметка не просто прыгала под пальцем: она прыгала НАВСЕГДА.
   * Два дефекта в одной строке — телепорт под рукой и чужое решение,
   * записанное как решение человека. Измерено законом: top 640 → 388, и в
   * хранилище y 640 → 388.
   *
   * ЧТО СТАЛО. Клавиатура — не событие в жизни заметки. Заметка лежит там,
   * куда её положили. Если написанное закрыто клавиатурой, сдвигается
   * ВЗГЛЯД: весь слой заметок целиком и только зрительно, преобразованием.
   * Преобразование не координата — его не видит ни notePos, ни хранилище,
   * и когда клавиатура уходит, всё стоит там же, где стояло.
   *
   * Высота клавиатуры не угадывается долей экрана, а берётся у самого
   * браузера через visualViewport: угаданная доля — это тот же телепорт,
   * просто в другую сторону.
   *
   * Охраняется tools/note-keyboard-check.mjs.
   */
  var kbLift = 0;
  function liftNotes(px) {
    var host = notesLayer();
    if (!host) return;
    px = Math.max(0, Math.round(px || 0));
    if (px === kbLift) return;
    kbLift = px;
    host.style.transition = "transform var(--t-touch) var(--ease-enter)";
    host.style.transform = px ? "translateY(" + (-px) + "px)" : "";
  }
  window.sbLiftNotes = liftNotes;

  function keyboardFollow(el) {
    var vv = window.visualViewport;
    if (!vv || !el || !el.isConnected) return;
    var seen = vv.height + vv.offsetTop;      /* сколько экрана осталось видно */
    var hidden = Math.max(0, Math.round(window.innerHeight - seen));

    /* РАЗВЁРНУТАЯ ЗАМЕТКА НЕ ПОДНИМАЕТСЯ — ОНА УКОРАЧИВАЕТСЯ. Поднимать её
       нечем и незачем: она уже занимает экран. И поднимать слой в этот
       момент было бы прямо вредно — преобразование на предке делает
       position: fixed относительным ему, и развёрнутая заметка перестала бы
       быть развёрнутой. Поэтому здесь не сдвиг, а высота: сколько экрана
       осталось, столько заметка и занимает. */
    doc.documentElement.style.setProperty("--kb-inset", hidden + "px");
    if (el.classList.contains("full")) { liftNotes(0); return; }

    var r = el.getBoundingClientRect();
    var natural = r.bottom + kbLift;          /* где низ заметки БЕЗ подъёма */
    liftNotes(natural + 14 - seen);
  }

  var kbWatch = null;
  function keyboardWatch(el) {
    keyboardStop();
    if (!window.visualViewport) return;
    kbWatch = function () { keyboardFollow(el); };
    window.visualViewport.addEventListener("resize", kbWatch);
    window.visualViewport.addEventListener("scroll", kbWatch);
    keyboardFollow(el);
    /* Клавиатура выезжает не мгновенно, и первый замер часто застаёт экран
       ещё целым. Три взгляда вдогонку дешевле таймера на глазок. */
    setTimeout(kbWatch, 120);
    setTimeout(kbWatch, 320);
    setTimeout(kbWatch, 620);
  }
  function keyboardStop() {
    doc.documentElement.style.setProperty("--kb-inset", "0px");
    if (kbWatch && window.visualViewport) {
      window.visualViewport.removeEventListener("resize", kbWatch);
      window.visualViewport.removeEventListener("scroll", kbWatch);
    }
    kbWatch = null;
    liftNotes(0);
  }

  function removeNote(el, id, soft) {
    /* ── ПОРЯДОК ЗДЕСЬ И ЕСТЬ ВСЁ ЛЕКАРСТВО (v78) ───────────────────────
       На телефоне основателя система переставала запускаться с сообщением,
       которое само назвало причину: «The node to be removed is no longer a
       child of this node. Perhaps it was moved in a "blur" event handler?»
       Так и было. Удаление заметки, в которой стоит курсор, синхронно вызывает
       blur; обработчик blur сохраняет текст, хранилище оповещает, слой заметок
       пересобирается — и к моменту, когда исходное removeChild доходит до
       дела, его узла в слое уже нет. Проверка el.parentNode от этого не
       спасала: она сделана ДО того, как всё это случилось.

       ПЕРВАЯ ПОПЫТКА чинила это так: снять фокус, а потом убрать узел. Падение
       ушло — и заметка ВОСКРЕСАЛА: пересборка после blur успевала создать
       новый узел, а убирался старый, уже отцепленный. Лечить надо было не
       момент, а порядок.

       ПОРЯДОК ТАКОЙ. Сперва снимок для полёта — он рисуется с живого. Потом
       снимаем фокус, чтобы blur отработал сейчас, а не посреди уборки. Потом
       меняем ДАННЫЕ — и слой пересобирается сам, уже без этой заметки. И
       только в конце убираем то, что могло остаться: el.remove() к
       отцепленному узлу равнодушен. Данные ведут, картинка идёт следом
       (D-132). */
    if (el) el._sbRemoved = true;      /* с этой метки сохранения молчат */
    if (soft && el && window.sbFlyToEchoes) { try { window.sbFlyToEchoes(el); } catch (e) { } }
    if (el) {
      try { var ae = doc.activeElement; if (ae && el.contains(ae) && ae.blur) ae.blur(); }
      catch (e) { /* ignore */ }
    }
    if (soft && window.sbNotesStore) {
      window.sbNotesStore.softDelete(id);
      if (window.showToast) window.showToast(tr("toast.toEchoes", { app: appTitleOf("echoes") }), tr("toast.toEchoesNote"), "");
    } else if (window.sbNotesStore) {
      /* empty note: never persist an invisible ghost */
      var live = window.sbNotesStore.load().filter(function (n) { return n.id !== id; });
      window.sbNotesStore.save(live);
      window.sbNotesStore.notify();
    }
    if (el) { try { el.remove(); } catch (e) { /* узла уже нет — это и требовалось */ } }
  }


  /* ПЕРЕСБОРКА СЛОЯ НЕ ОТМЕНЯЕТ ТОГО, ЧТО СДЕЛАЛ ЧЕЛОВЕК (v64).
     Слой заметок пересобирается целиком на каждое изменение хранилища — а
     хранилище пишется на каждое слово. Развёрнутая заметка при этом
     уничтожалась вместе со слоем и рождалась заново обычной: человек
     развернул её, написал букву — и она свернулась сама. Тот же род дефекта,
     что «телепорт» (D-098): система вправе заменить содержимое, но не
     вправе отменить чужое решение. Здесь решение — «эта заметка сейчас на
     весь экран», и его надо пронести через пересборку. */
  var fullNoteId = null;

  function loadDesktopNotes() {
    var host = notesLayer();
    if (!host || !window.sbNotesStore) return;

    var want = window.sbNotesStore.load().filter(function (n) {
      /* empty restored notes never appear — кроме ЧИСТОГО ЛИСТА (D-260): он
         и есть пустая заметка с вопросом, и ждёт, пока человек его коснётся;
         оставленный пустым после касания, он уходит сам (blur ниже). */
      return n.onDesktop && (String(n.text || "").trim() || n.sheet);
    });
    var have = $$(".sticky-note", host);
    var same = have.length === want.length;
    for (var i = 0; same && i < have.length; i++) {
      if (have[i].getAttribute("data-id") !== want[i].id) same = false;
    }

    /* ── СОСТАВ ТОТ ЖЕ — ЗНАЧИТ ПЕРЕСОБИРАТЬ НЕЧЕГО (v64) ──────────────────
       Слой пересобирался через innerHTML на КАЖДОЕ изменение хранилища, а
       хранилище пишется на каждое слово. Отсюда целое семейство дефектов
       одного рода: предмет, с которым человек прямо сейчас работает,
       уничтожался под рукой и рождался заново без всего, что человек с ним
       сделал. Измерено: нажатие на огонь «развернуть» не срабатывало
       НИКОГДА — между нажатием и щелчком успевали пройти потеря наводки,
       запись и пересборка, и щелчок доставался кнопке, уже выброшенной из
       документа.

       Пересборка теперь только тогда, когда изменился СОСТАВ: заметка
       появилась, исчезла или переехала в другом порядке. Если состав тот
       же, менялся текст — а текст уже на экране, его туда набрали руками.
       Чужую правку (из приложения «Записи») переносим значением, не трогая
       ту заметку, в которой сейчас пишут. */
    if (same) {
      want.forEach(function (rec) {
        var el = host.querySelector('.sticky-note[data-id="' + rec.id + '"]');
        if (!el || el.classList.contains("focused")) return;
        if (typeof el._sbAdopt === "function") el._sbAdopt(rec);
      });
      fitDeskNotes();
      return;
    }

    var wasFull = fullNoteId;
    host.innerHTML = "";
    want.forEach(function (n) { buildNote(n); });
    if (wasFull) {
      var back = host.querySelector('.sticky-note[data-id="' + wasFull + '"]');
      if (back && back._sbSetFull) back._sbSetFull(true);
      else { fullNoteId = null; doc.documentElement.classList.remove("sb-note-full"); }
    }
    fitDeskNotes();
    setTimeout(fitDeskNotes, 300);   /* шрифт и рост заголовка улеглись — размеры заметок окончательные */
  }

  /* ── ЗАМЕТКИ В КАДРЕ И НЕ ДРУГ НА ДРУГЕ (D-858-NOTES-IN-FRAME, глубокий аудит Б-12) ───────
     Место заметки хранится в пикселях того экрана, где её положили: на телефоне она уезжала за
     край (313…478 при ширине 390), на столе ложилась одна на другую. Показ — не хранение: при
     раскладке каждая заметка встаёт в кадр с полем 16 px, а пересекающаяся — на ближайшее
     свободное место против уже уложенных заметок. Записанное место не переписывается —
     вернётся широкий экран, вернётся и место. Развёрнутую и ту, которую тянут, раскладка не
     двигает; ту, в которой пишут, только возвращает в кадр. */
  /* Одна раскладка заметок шагом кольца step: места не ставит, а возвращает (out) и говорит, всем ли
     нашлось место вне середины (miss) — решает fitDeskNotes (D-1682). */
  function layDeskNotes(list, home, W, H, M, step) {
    var placed = [], out = [], miss = false;
    list.forEach(function (el) {
      if (el.classList.contains("full") || el.classList.contains("dragging") || el.hidden) return;
      var w = el.offsetWidth || 196, h = el.offsetHeight || 96;
      var hm = el.classList.contains("focused") ? null : home[el.getAttribute("data-id")];
      var x = hm ? +hm.x : parseFloat(el.style.left), y = hm ? +hm.y : parseFloat(el.style.top);
      if (!isFinite(x) || !isFinite(y)) return;
      var nx = clamp(x, M, Math.max(M, W - w - M)), ny = clamp(y, 52, Math.max(52, H - h - M));
      var hit = function (px, py) {
        for (var i = 0; i < placed.length; i++) {
          var o = placed[i];
          if (!(px + w + 12 <= o.x || o.x + o.w + 12 <= px || py + h + 12 <= o.y || o.y + o.h + 12 <= py)) return true;
        }
        return false;
      };
      /* место, которое выбирает система (прижим к кадру, уход от соседки, место без руки — приветствие,
         заметка дня, заметка без места — и после поворота экрана), не бывает в середине (D-1020);
         место, оставленное рукой и не тронутое раскладкой, — её право */
      var moved = nx !== x || ny !== y, blocked = hit(nx, ny);
      var sysPlaced = moved || el.getAttribute("data-hand") !== "1";
      if ((blocked || (sysPlaced && touchesCentre(nx, ny, w, h))) && !el.classList.contains("focused")) {
        var spot = null;
        var bad = function (px, py) { return hit(px, py) || touchesCentre(px, py, w, h); };
        for (var ring = 1; ring * step <= 720 && !spot; ring++) {
          for (var k = 0; k < 16 && !spot; k++) {
            var ang = (k / 16) * Math.PI * 2;
            var px = clamp(Math.round(nx + Math.cos(ang) * ring * step), M, Math.max(M, W - w - M));
            var py = clamp(Math.round(ny + Math.sin(ang) * ring * step), 52, Math.max(52, H - h - M));
            if (!bad(px, py)) spot = { x: px, y: py };
          }
        }
        if (spot) { nx = spot.x; ny = spot.y; } else miss = true;
      }
      out.push({ el: el, x: nx, y: ny });
      placed.push({ x: nx, y: ny, w: w, h: h });
    });
    return { out: out, miss: miss };
  }
  function fitDeskNotes() {
    var host = notesLayer(); if (!host) return;
    /* кадр — сам слой заметок (под шапкой), а не окно: низ заметки не уходит за край экрана на высоту шапки */
    var W = host.clientWidth || window.innerWidth, H = host.clientHeight || window.innerHeight, M = 16;
    /* порядок раскладки: сперва места руки (они стоят), затем крупные — им труднее найти место в
       обход середины на низком экране (844×390), мелкие найдут щель и после */
    var list = Array.prototype.slice.call(host.querySelectorAll(".sticky-note")).map(function (el, i) {
      return { el: el, i: i, hand: el.getAttribute("data-hand") === "1", a: (el.offsetWidth || 196) * (el.offsetHeight || 96) };
    }).sort(function (p, q) { return (q.hand - p.hand) || (q.a - p.a) || (p.i - q.i); }).map(function (o) { return o.el; });
    /* раскладка считает от ЗАПИСАННОГО места, а не от показанного: иначе каждый поворот экрана
       сдвигал заметку от прошлого сдвига, и «вернётся широкий экран — вернётся и место» не сбывалось */
    var home = {};
    if (window.sbNotesStore) window.sbNotesStore.load().forEach(function (n) { if (isFinite(n.x) && isFinite(n.y)) home[n.id] = n; });
    /* Раскладка — прежним шагом кольца 18 px (охват 720 px). Если хоть одной заметке не нашлось места
       вне середины, вся раскладка идёт заново шагом 6 px: с Onest (D-1670) приветствие на узком экране
       выше на строку, и при шаге 18 заметки ложились с лишним зазором — пятой не хватало ряда вне
       середины (D-1682). Где прежний шаг справился, места заметок те же, что были до Onest. */
    var lay = layDeskNotes(list, home, W, H, M, 18);
    if (lay.miss) lay = layDeskNotes(list, home, W, H, M, 6);
    lay.out.forEach(function (o) {
      if (o.el.style.left !== o.x + "px") o.el.style.left = o.x + "px";
      if (o.el.style.top !== o.y + "px") o.el.style.top = o.y + "px";
    });
  }
  window.sbFitDeskNotes = fitDeskNotes;
  /* поворот экрана приходит несколькими resize подряд, а слой под шапкой садится не сразу: ещё одна
     раскладка, когда экран успокоился (D-1020) */
  var fitTmo = 0;
  window.addEventListener("resize", function () { fitDeskNotes(); clearTimeout(fitTmo); fitTmo = setTimeout(fitDeskNotes, 250); });

  function forceSaveNotes() {
    $$(".sticky-note").forEach(function (el) { if (typeof el._sbPersist === "function") el._sbPersist(); });
    if (window.sbDB) window.sbDB.flushSync();
  }
  doc.addEventListener("visibilitychange", function () { if (doc.visibilityState === "hidden") forceSaveNotes(); });
  window.addEventListener("pagehide", forceSaveNotes);

  function createNoteAt(x, y) {
    if (!window.sbNotesStore) return null;
    var id = window.sbNotesStore.uid();
    /* Born where it was asked for, unless something is already there — then
       as close to it as there is room for. A note that lands on top of an
       icon reads as a bug even when it is exactly where you clicked. */
    var spot = noteSpotNear(x, y, 196, 96, null);
    var rec = { id: id, text: "", pinned: false, updatedAt: Date.now(), onDesktop: true, hand: true, x: spot.x, y: spot.y };
    /* заметка ложится на тот стол, где её попросили (D-1358) */
    var dk = window.sbDesks && window.sbDesks.curId ? window.sbDesks.curId() : null; if (dk) rec.desk = dk;
    var live = window.sbNotesStore.load();
    live.unshift(rec);
    window.sbNotesStore.save(live);
    var el = buildNote(rec);
    if (el) {
      var ta = el.querySelector(".note-text");
      setTimeout(function () { try { ta.focus(); } catch (e) { /* ignore */ } }, 30);
    }
    return id;
  }
  window.sbCreateDesktopNote = createNoteAt;

  /* invitation on empty-desktop click */
  function closeInvite() {
    if (invite && invite.parentNode) invite.parentNode.removeChild(invite);
    invite = null;
  }
  window.sbNoteInviteOpen = function () { return !!invite; };
  window.sbCloseNoteInvite = closeInvite;

  function showInvite(x, y) {
    closeInvite();
    invite = doc.createElement("div");
    invite.className = "note-invite";
    invite.style.left = clamp(x, 12, window.innerWidth - 190) + "px";
    invite.style.top = clamp(y, 60, window.innerHeight - 90) + "px";
    /* точка света без знака «+» (D-852): знака нет в разметке, а не спрятан кеглем 0 (type-scale, доска H4) */
    invite.innerHTML = '<span class="invite-plus" aria-hidden="true"></span><span class="invite-word">' + esc(tr("note.invite")) + "</span>";
    invite.setAttribute("role", "button");
    invite.setAttribute("tabindex", "0");
    invite.setAttribute("aria-label", esc(tr("note.inviteAria")));
    doc.body.appendChild(invite);
    /* ПРИГЛАШЕНИЕ — ЭТО ЗАМЕТКА ДО ПЕРВОГО СЛОВА (v64). Свет от обоев
       проводится к нему тем же счётом и по тому же месту, что и к заметке:
       иначе оно осталось бы предметом из другой системы, случайно попавшим
       на этот стол. */
    lightNote(invite);
    /* ТОЧКА СВЕТА С ПОДПИСЬЮ (D-852): приглашение теперь не карточка шириной
       196, а точка 5 px и слова рядом — их длина зависит от языка. У правого
       края точка с подписью сдвигается внутрь, а не уходит за экран. */
    var inv0 = invite;
    requestAnimationFrame(function () {
      if (invite !== inv0) return;
      var r = inv0.getBoundingClientRect(), over = r.right - (window.innerWidth - 10);
      if (over > 0) inv0.style.left = Math.max(10, parseFloat(inv0.style.left) - over) + "px";
    });
    var px = x, py = y;
    function accept(ev) {
      ev.stopPropagation();
      closeInvite();
      createNoteAt(px, py);
    }
    invite.addEventListener("click", accept);
    invite.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); accept(ev); }
    });
    setTimeout(function () { if (invite === inv0) closeInvite(); }, isTouch() ? 5000 : 4200);   /* только своё: срок прежнего приглашения не гасит новое */
  }

  /* ── ПУСТОЕ МЕСТО СТОЛА = «ПОКАЖИ СТОЛ» (v47) ───────────────────────────
   *
   * Основатель попросил кнопку, которая одним нажатием сворачивает все окна.
   * Совет предложил двадцать мест, куда её поставить, и выбрал единственное,
   * где её не надо ставить вовсе: САМО ПУСТОЕ МЕСТО. Ноль новых предметов на
   * экране, ноль объяснений — пустота и означает «убери всё, покажи стол».
   *
   * Место занято приглашением завести заметку, и это разрешается порядком
   * смыслов, а не спором: пока на экране есть хоть одно НЕ свёрнутое окно,
   * нажатие по пустоте значит «убери их». Когда убирать нечего — та же
   * пустота предлагает заметку. Второй смысл наступает ровно тогда, когда
   * первый становится бессмысленным.
   *
   * Охраняется tools/desktop-drag-check.mjs.
   */
  function visibleWindows() {
    var open = window.openWindows || {};
    return Object.keys(open).filter(function (id) {
      var w = open[id];
      return w && !w.minimized;
    });
  }

  function onDesktopClick(ev) {
    if (ev.button !== 0) return;
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest(window.sbEmptyDesktopSkipSelector || ".window")) { closeInvite(); return; }
    if (invite) { closeInvite(); return; }

    var shown = visibleWindows();
    if (shown.length) {
      closeInvite();
      shown.forEach(function (id) { if (window.sbMinimizeWindow) window.sbMinimizeWindow(id); });
      if (window.showToast) {
        window.showToast(tr("desk.allMinimized"), tr("desk.allMinimizedSub"), "");
      }
      return;
    }
    showInvite(ev.clientX, ev.clientY);
  }
  window.sbMinimizeAll = function () {
    var shown = visibleWindows();
    shown.forEach(function (id) { if (window.sbMinimizeWindow) window.sbMinimizeWindow(id); });
    return shown.length;
  };

  /* ============================================== marquee multi-select §4.2 */
  function clearSelection() { $$(".selected").forEach(function (n) { n.classList.remove("selected"); }); }

  /* ── РАМКИ ВЫДЕЛЕНИЯ НА СЕНСОРНОМ ЭКРАНЕ НЕТ ВОВСЕ (v47) ────────────────
   *
   * Основатель поставил диагноз точнее Совета: «если просто нажимаю — точек
   * не остаётся, но если зажимаю и провожу пальцем — остаются такие же
   * оранжевые выделения». Это не следы выделения текста, которые Совет
   * чинил накануне, а РАМКА ГРУППОВОГО ВЫДЕЛЕНИЯ: палец, проведённый по
   * пустому месту, тянет её, помечает всё, чего коснулся, и метки остаются
   * до следующего нажатия. На пальце это к тому же неотличимо от попытки
   * что-то перетащить или прокрутить.
   *
   * Его же предложение и принято: на сенсорном вводе рамки нет совсем, и
   * переносится ровно один предмет за раз. Групповое выделение остаётся
   * мыши, где протягивание — однозначный жест и где оно действительно
   * экономит время.
   *
   * Проверка идёт по ТИПУ УКАЗАТЕЛЯ конкретного события, а не по типу
   * устройства: на планшете с мышью рамка работает, тем же пальцем на том
   * же планшете — нет. Устройство бывает и тем и другим; событие — нет.
   */
  function wireMarquee() {
    var scene = $("#desktop");
    if (!scene) return;
    var band = null, start = null;

    function dropBand() {
      if (band && band.parentNode) band.parentNode.removeChild(band);
      band = null; start = null;
    }

    scene.addEventListener("pointerdown", function (ev) {
      if (ev.button !== 0) return;
      if (ev.pointerType && ev.pointerType !== "mouse") { clearSelection(); return; }
      var t = ev.target;
      if (t && t.closest && t.closest(window.sbEmptyDesktopSkipSelector || ".window")) return;
      clearSelection();
      start = { x: ev.clientX, y: ev.clientY };
      band = doc.createElement("div");
      band.className = "marquee";
      doc.body.appendChild(band);
    });
    /* Прерванный жест обязан убирать за собой так же, как законченный:
       на телефоне браузер забирает указатель себе чаще, чем отпускает. */
    doc.addEventListener("pointercancel", dropBand);
    window.addEventListener("blur", dropBand);
    doc.addEventListener("touchend", function () { clearSelection(); }, { passive: true });
    doc.addEventListener("pointermove", function (ev) {
      if (!band || !start) return;
      var x = Math.min(start.x, ev.clientX), y = Math.min(start.y, ev.clientY);
      var w = Math.abs(ev.clientX - start.x), h = Math.abs(ev.clientY - start.y);
      band.style.left = x + "px"; band.style.top = y + "px";
      band.style.width = w + "px"; band.style.height = h + "px";
      var box = { x: x, y: y, w: w, h: h };
      $$("#sbIconLayer .desk-icon, #sbNoteLayer .sticky-note").forEach(function (n) {
        var r = n.getBoundingClientRect();
        var hit = !(box.x + box.w < r.left || r.right < box.x || box.y + box.h < r.top || r.bottom < box.y);
        n.classList.toggle("selected", hit);
      });
    });
    doc.addEventListener("pointerup", dropBand);

    /* group drag: capture-phase so the single-item handlers stay out of it */
    [$("#sbIconLayer"), $("#sbNoteLayer")].forEach(function (layerEl) {
      if (!layerEl) return;
      layerEl.addEventListener("pointerdown", function (ev) {
        /* Группового переноса на пальце не бывает по построению: выделять
           нечем. Условие оставлено явным, чтобы это читалось здесь, а не
           выводилось из отсутствия рамки этажом выше. */
        if (ev.pointerType && ev.pointerType !== "mouse") return;
        var member = ev.target && ev.target.closest ? ev.target.closest(".desk-icon.selected, .sticky-note.selected") : null;
        var members = $$(".desk-icon.selected, .sticky-note.selected");
        if (!member || members.length < 2) return;
        ev.stopPropagation();
        var startX = ev.clientX, startY = ev.clientY;
        var origins = members.map(function (n) { return { n: n, x: n.offsetLeft, y: n.offsetTop }; });
        function move(e2) {
          var dx = e2.clientX - startX, dy = e2.clientY - startY;
          origins.forEach(function (o) {
            o.n.style.left = Math.round(o.x + dx) + "px";
            o.n.style.top = Math.round(o.y + dy) + "px";
          });
        }
        /* Второй конец жеста — pointercancel (D-144). Без него оборванный
           групповой перенос продолжал ехать за указателем: замер поймал
           274 пикселя ПОСЛЕ того, как жест забрали. */
        function up() {
          doc.removeEventListener("pointermove", move);
          doc.removeEventListener("pointerup", up);
          doc.removeEventListener("pointercancel", up);
          origins.forEach(function (o) {
            if (o.n.classList.contains("sticky-note") && window.sbPersistNotePosition) {
              window.sbPersistNotePosition(o.n.getAttribute("data-id"), o.n.offsetLeft, o.n.offsetTop);
              markHand(o.n.getAttribute("data-id"), o.n);
            }
            if (o.n.classList.contains("desk-icon")) o.n.setAttribute("data-dragged", "1");
          });
        }
        doc.addEventListener("pointermove", move);
        doc.addEventListener("pointerup", up);
        doc.addEventListener("pointercancel", up);
      }, true);
    });
  }

  /* ================================================== context menus §4.5 */
  var menuEl = null;
  window.sbContextMenuOpen = function () { return !!(menuEl && menuEl.classList.contains("open")); };
  /* общее меню для чужих модулей (столы, D-1358): те же пункты и тот же вид, что у «+» */
  window.sbMenu = function (items, x, y) { buildMenu(items, x, y); };
  window.sbCloseContextMenu = function () {
    if (menuEl) { menuEl.classList.remove("open"); menuEl.setAttribute("hidden", ""); menuEl.innerHTML = ""; }
  };

  function menuHost() {
    if (menuEl) return menuEl;
    menuEl = $("#sbCtxMenu");
    return menuEl;
  }

  function buildMenu(items, x, y) {
    var host = menuHost();
    if (!host) return;
    items = items.filter(Boolean);   /* пункт, которого здесь нет (null), — просто не показан */
    host.innerHTML = items.map(function (it) {
      if (it === "-") return '<div class="ctx-sep" aria-hidden="true"></div>';
      /* 27/5a (раунд 17): знак пункта слева, клавиша — тихо справа (только у мыши; вид — themes.css). */
      var kbd = it.kbd ? (window.sbKeys ? window.sbKeys(it.kbd) : it.kbd) : "";
      return '<button class="ctx-item" type="button"' + (it.disabled ? " disabled" : "") + ">" +
        (it.icon && window.sbZnak ? '<span class="ctx-ic" aria-hidden="true">' + sbZnak(it.icon) + "</span>" : "") +
        '<span class="ctx-lb">' + esc(it.label) + "</span>" +
        (kbd ? '<kbd class="ctx-kbd" aria-hidden="true">' + esc(kbd) + "</kbd>" : "") +
        (it.check ? '<span class="ctx-check">' + sbZnak("check") + "</span>" : "") + "</button>";
    }).join("");
    host.removeAttribute("hidden");
    host.classList.add("open");
    /* measure before animating, then clamp into the viewport */
    var w = host.offsetWidth, h = host.offsetHeight;
    host.style.left = clamp(x, 8, Math.max(8, window.innerWidth - w - 8)) + "px";
    host.style.top = clamp(y, 8, Math.max(8, window.innerHeight - h - 8)) + "px";
    var buttons = $$(".ctx-item", host);
    var n = 0;
    items.forEach(function (it) {
      if (it === "-") return;
      var b = buttons[n++];
      if (!b) return;
      b.addEventListener("click", function () {
        window.sbCloseContextMenu();
        try { it.run(); } catch (e) { if (window.console) console.error("[ctx]", e); }
      });
    });
  }

  /* ── МЕНЮ КНОПКИ ОТВЕЧАЕТ ЗА ЭТОТ СТОЛ, А НЕ ЗА СПИСОК ПАНЕЛЕЙ (D-133) ──
     ПОВОД, дословно: «меню бывшего плюсика нужно переработать концептуально».

     ЧТО БЫЛО. Шесть пунктов, всегда одни и те же. Это список ПАНЕЛЕЙ, которые
     в системе существуют, а не список того, что человек может сделать здесь и
     сейчас. «Переключить окна» при одном окне ничего не сделает. «Горячие
     клавиши» на телефоне некому нажать. «Выровнять виджеты», когда виджетов не
     трогали, — работа без повода.

     ПРАВИЛО. Кнопка — рука самого стола: на телефоне другого пути к его
     действиям нет. Она отвечает на один вопрос — «что я могу сделать с этим
     столом прямо сейчас» — и молчит обо всём, что сейчас ничего не сделает.
     Меню от этого КОРОЧЕ прежнего, а не длиннее: пункт, появившийся по поводу,
     стоит больше трёх, висящих всегда.

     ПОРЯДОК ТОЖЕ СМЫСЛОВОЙ, а не алфавитный: сперва то, что кладут НА стол,
     потом то, что делают СО столом, потом всё остальное, и последней —
     уборка самой кнопки. */
  function panel(name) { if (window.sbPanels && window.sbPanels[name]) window.sbPanels[name].open(); }
  function openWindowCount() {
    return doc.querySelectorAll(".window:not(.minimized)").length;
  }
  function desktopMenuItems(x, y) {
    var items = [
      /* НА СТОЛ. Единственное, что стол умеет без всякого повода, и ради чего
         кнопку чаще всего и нажимают. */
      /* заметка ложится на тот стол, где её попросили — стол инструментов тоже (основатель 25.11.2026) */
      { label: tr("menu.newNote"), icon: "notes", kbd: "N", run: function () { createNoteAt(x, y); } }
    ];
    /* «ДОБАВИТЬ ИНСТРУМЕНТ» (основатель 25.11.2026): выбрать, какой инструмент закрепить на ЭТОМ столе; закреплённый —
       отмечен, выбрать его ещё раз — снять. На столе инструментов не нужно: там весь ряд. Только где есть мышь («правой кнопкой мыши»): на телефоне
       меню «+» короче шести, а закрепить можно в самом инструменте */
    var DTo = window.sbDeskTools;
    if (DTo && DTo.pinHere && DTo.pinnable && window.matchMedia && window.matchMedia("(pointer: fine)").matches && !(window.sbDesks && window.sbDesks.onTools && window.sbDesks.onTools())) {
      items.push({ label: tr("menu.addTool"), icon: "desktop", run: function () {
        var now = DTo.pinned ? DTo.pinned() : null;
        var list = DTo.pinnable().map(function (o) { return { label: o.word, check: o.tool === now, run: function () { DTo.pinHere(o.tool === now ? null : o.tool); } }; });
        setTimeout(function () { buildMenu(list, x, y); }, 0);
      } });
    }
    /* НЕСКОЛЬКО СТОЛОВ (D-1358, показ zvezdy-temy6): «новый стол»; на третьем — «столов уже три», недоступно */
    if (window.sbDesks) {
      var full = window.sbDesks.full();
      items.push({ label: window.sbDesks.words(full ? "desks.full" : "desks.new"), icon: "desktop", disabled: full, run: function () { window.sbDesks.add(); } });
    }
    if (typeof window.sbVaultBring === "function") {
      items.push({ label: tr("menu.bringThing"), icon: "upload", run: function () {
        var inp = doc.createElement("input");
        inp.type = "file"; inp.multiple = true;
        inp.addEventListener("change", function () { window.sbVaultBring(inp.files); });
        inp.click();
      } });
    }

    /* СО СТОЛОМ. Каждый пункт — по поводу. */
    var deskBits = [];
    if (window.sbIconPlaces && Object.keys(window.sbIconPlaces()).length) {
      deskBits.push({ label: tr("menu.tidyDesk"), run: function () { if (window.sbTidyDesk) window.sbTidyDesk(); } });
    }
    /* «Виджеты трогали» — это ровно то, что записано в раскладке: пусто
       значит нечего выравнивать и нечего сохранять. Отдельного признака не
       заводим: он был бы вторым знанием об одном и том же (урок D-127). */
    var wl = layoutAll();
    if (Object.keys(wl).filter(function (k) { return k !== "__v"; }).length) {
      deskBits.push({ label: tr("menu.tidyWidgets"), run: function () { if (window.sbTidyWidgets) window.sbTidyWidgets(); } });
      deskBits.push({ label: tr("menu.saveWidgets"), run: function () {
        /* Имя спрашивается своим голосом (D-335), а не плашкой браузера. */
        if (!window.sbAsk) return;
        window.sbAsk({ title: tr("menu.nameLayout"), field: {}, ok: tr("ask.save") }).then(function (nm) {
          if (nm && window.sbSaveCurrentWidgetLayout) window.sbSaveCurrentWidgetLayout(nm);
        });
      } });
    }
    (window.sbGetSavedWidgetLayouts ? window.sbGetSavedWidgetLayouts() : []).forEach(function (L) {
      deskBits.push({ label: tr("menu.restoreLayout", { name: L.name }),
        run: function () { if (window.sbApplyNamedLayout) window.sbApplyNamedLayout(L.snap); } });
    });
    if (openWindowCount() >= 2) {
      deskBits.push({ label: tr("menu.switchWindows"), run: function () { panel("sbTaskOverlay"); } });
    }
    if (deskBits.length) { items.push("-"); deskBits.forEach(function (b) { items.push(b); }); }

    /* И ЕЩЁ. Только то, чему есть чем воспользоваться. */
    var rest = [];
    rest.push({ label: tr("menu.clipboard"), icon: "file", kbd: "⌘⇧V", run: function () { panel("sbClipOverlay"); } });
    /* Клавиши — там, где есть клавиши. Тот же приём, что у подсказки .win-kbd. */
    if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
      rest.push({ label: tr("menu.shortcuts"), icon: "info", kbd: "?", run: function () { panel("sbShortcutsOverlay"); } });
    }
    rest.push({ label: tr("menu.hideFab"), icon: "close", run: function () {
      var fab = $("#sbFab");
      if (fab && window.sbFlyToEchoes) { try { window.sbFlyToEchoes(fab); } catch (e) { } }
      if (window.sbSetDeskPartHidden) window.sbSetDeskPartHidden("fab", true);
    } });
    if (rest.length) { items.push("-"); rest.forEach(function (b) { items.push(b); }); }
    return items;
  }

  function openMenu(ev, kind, target) {
    ev.preventDefault();
    ev.stopPropagation();
    var x = ev.clientX, y = ev.clientY, items;
    if (kind === "widget") {
      items = [
        { label: tr("menu.resetPosition"), run: function () {
          var w = target.offsetWidth, h = target.offsetHeight;
          target.style.left = Math.round((window.innerWidth - w) / 2) + "px";
          target.style.top = Math.round((window.innerHeight - h) / 2) + "px";
          persistWidget(target);
        } },
        { label: tr("menu.hideWidget"), run: function () { if (window.sbSetWidgetHidden) window.sbSetWidgetHidden(target.getAttribute("data-widget"), true); } },
        "-",
        /* гость — всегда в тёмной комнате (D-326; осмотр H4e4, п.13): переключатель, который ничего не делает, гостю не показан */
        window.sbIncognitoActive ? null : { label: tr("menu.toggleTheme"), run: function () { if (window.setTheme) window.setTheme(window.sbGetTheme() === "light" ? "dark" : "light"); } },
        { label: tr("menu.shortcuts"), run: function () { if (window.sbPanels && window.sbPanels.sbShortcutsOverlay) window.sbPanels.sbShortcutsOverlay.open(); } }
      ];
    } else if (kind === "icon") {
      var id = target.getAttribute("data-app");
      var def = ((window.SysBaby && window.SysBaby.apps) || {})[id] || {};
      items = [
        { label: tr("menu.open", { app: appLabelOf(id) }), run: function () { if (window.toggleApp) window.toggleApp(id); } },
        /* D-613: своё имя значка — только подпись значка */
        { label: tr("menu.rename"), run: function () { renameIcon(target, id); } }
      ].concat(window.sbIconName && window.sbIconName(id) ? [
        { label: tr("menu.renameBack", { name: window.sbAppBaseLabel(id) }), run: function () { window.sbSetIconName(id, ""); } }
      ] : []).concat([
        { label: tr("menu.removeIcon"), run: function () { if (window.sbSetIconHidden) window.sbSetIconHidden(id, true); } },
        "-",
        { label: tr("menu.manageDesktop"), run: function () { if (window.sbPanels && window.sbPanels.sbWidgetsOverlay) window.sbPanels.sbWidgetsOverlay.open(); } }
      ]);
    } else {
      items = desktopMenuItems(x, y);
    }
    buildMenu(items, x, y);
  }

  /* Долгое касание значка (D-612) открывает то же меню, что правая кнопка. */
  window.sbOpenIconMenu = function (node, x, y) { openMenu({ clientX: x, clientY: y, preventDefault: function () {}, stopPropagation: function () {} }, "icon", node); };
  /* «Переименовать» (D-613): поле прямо на подписи значка; Enter или уход — сохранить, Escape — отменить. */
  function renameIcon(node, id) {
    var lbl = node && node.querySelector(".icon-label");
    if (!lbl || node.querySelector("input.icon-rename")) return;
    var inp = document.createElement("input");
    inp.className = "icon-rename"; inp.type = "text"; inp.maxLength = 48; inp.autocomplete = "off"; inp.spellcheck = false;
    /* в поле — ровно то, что стоит на подписи (D-621: строчная по умолчанию),
       чтобы «Enter» без правки не превращал подпись в своё имя с прописной */
    inp.value = (window.sbDeskLabel ? window.sbDeskLabel(id) : (window.sbAppLabel && window.sbAppLabel(id))) || "";
    inp.setAttribute("aria-label", tr("menu.renameField", { name: window.sbAppBaseLabel ? window.sbAppBaseLabel(id) : id }));
    lbl.hidden = true; lbl.after(inp); inp.focus(); inp.select();
    var done = false;
    function finish(keep) {
      if (done) return; done = true;
      var v = inp.value; inp.remove(); lbl.hidden = false;
      if (keep && window.sbSetIconName) window.sbSetIconName(id, v);
    }
    ["pointerdown", "pointerup", "click", "contextmenu"].forEach(function (k) { inp.addEventListener(k, function (e) { e.stopPropagation(); }); });
    inp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); finish(true); node.focus && node.focus({ preventScroll: true }); }
      else if (e.key === "Escape") { e.preventDefault(); finish(false); node.focus && node.focus({ preventScroll: true }); }
    });
    inp.addEventListener("blur", function () { finish(true); });
  }
  window.sbRenameIcon = renameIcon;

  function wireContextMenus() {
    var scene = $("#desktop");
    if (scene) {
      scene.addEventListener("contextmenu", function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest(".desk-icon")) {
          var ic = t.closest(".desk-icon");
          /* D-612: меню уже открыто долгим касанием — второй раз его не открывать */
          if (ic.__sbLongPress && (window.performance || Date).now() - ic.__sbLongPress < 2000) { ev.preventDefault(); return; }
          openMenu(ev, "icon", ic); return;
        }
        if (t && t.closest && t.closest(".sb-widget")) return;    /* header handles its own */
        if (t && t.closest && t.closest(window.sbEmptyDesktopSkipSelector || ".window")) return;
        openMenu(ev, "desktop", null);
      });
    }
    doc.addEventListener("pointerdown", function (ev) {
      if (!window.sbContextMenuOpen()) return;
      /* #sbFab исключён намеренно: общий сторож ловит pointerdown в фазе
         перехвата, то есть ДО обработчика самой кнопки. Закрой он меню
         здесь — кнопка увидела бы уже закрытое меню и открыла его снова,
         и повторное нажатие никогда бы не закрывало. Пусть решает кнопка. */
      if (ev.target && ev.target.closest && ev.target.closest("#sbCtxMenu, #sbFab")) return;
      window.sbCloseContextMenu();
    }, true);
    window.addEventListener("scroll", function () { window.sbCloseContextMenu(); }, true);
    window.addEventListener("blur", function () { window.sbCloseContextMenu(); });
  }

  /* ================================================ quick actions orb §4.5 */
  /* ── КНОПКА ДЕЙСТВИЯ НЕ ХОДИТ ПО ЭКРАНУ (v54) ───────────────────────────
     ПОВОД, дословно от основателя 21.08.2026, со снимком: «бывший плюсик не
     должен иметь возможность перемещения по экрану - он должен быть
     зафиксирован как подсказки и зафиксирован относительно подсказок очень
     красиво и гениально».

     ЧТО БЫЛО. Кнопку можно было утащить пальцем куда угодно, и место
     запоминалось в sysbaby.fab.pos. На снимке она висела посреди экрана —
     сама по себе, ни к чему не привязанная. Перетаскивание задумывалось как
     свобода, а вышло как поломка: единственный способ вернуть кнопку домой
     был поворот экрана (orientationchange стирал ключ). На настольной машине
     повернуть экран нельзя — значит, обратной дороги не было вовсе.

     ЧТО СТАЛО. Перетаскивания нет. Кнопка стоит там же, где подсказка, и
     их общая линия задана ОДНИМ значением --desk-row-b (см. core.css §8):
     не «96 тут и 22 там», а одно число на двоих. Место больше не хранится —
     хранить нечего.

     ЧИСТКА ПРИ ЧТЕНИИ. Ключ прошлой версии стирается на входе, а не ждёт,
     пока человек догадается почистить хранилище: у кого кнопка уже утащена,
     тот получает её на месте сразу после обновления. Тот же приём, что у
     извещений в notifList().

     И ПОБОЧНО — КЛАВИАТУРА. Раньше открытие висело на pointerup: кнопка,
     объявленная <button>, не отзывалась на Enter и Tab вообще. Теперь это
     click, и она открывается с клавиатуры, как всякая кнопка. */
  function wireFab() {
    var fab = $("#sbFab");
    if (!fab) return;
    /* след прошлой версии: место утащенной кнопки. Стираем при чтении. */
    if (window.sbDB) { try { window.sbDB.remove("sysbaby.fab.pos"); } catch (e) { /* ignore */ } }
    fab.style.left = ""; fab.style.top = ""; fab.style.right = ""; fab.style.bottom = "";

    fab.addEventListener("click", function () {
      if (window.sbContextMenuOpen()) { window.sbCloseContextMenu(); return; }
      var r = fab.getBoundingClientRect();
      buildMenu(desktopMenuItems(r.left, r.top - 12), r.left - 150, Math.max(60, r.top - 320));
      /* меню «+» растёт из своей кнопки: низ меню — над кнопкой на 8 px, а не висит в 188 px над ней
         (обход п.5, глубокий аудит; D-910) */
      var m = menuHost();
      if (m && m.classList.contains("open")) {
        var mw = m.offsetWidth, mh = m.offsetHeight;
        m.style.top = clamp(Math.round(r.top - mh - 8), 8, Math.max(8, window.innerHeight - mh - 8)) + "px";
        m.style.left = clamp(Math.round(r.right - mw), 8, Math.max(8, window.innerWidth - mw - 8)) + "px";
      }
    });
  }

  /* ===================================================== initialisation */
  function init() {
    applyWidgetVisibility();
    widgetNodes().forEach(function (n) { placeWidget(n, false); wireWidget(n); });
    mountCapture();
    loadDesktopNotes();
    if (window.sbNotesStore) window.sbNotesStore.onChange(function () {
      /* another surface changed the notes — refresh unless the user is typing here */
      var ae = doc.activeElement;
      if (ae && ae.closest && ae.closest(".sticky-note")) return;
      loadDesktopNotes();
    });
    var scene = $("#desktop");
    if (scene) scene.addEventListener("click", onDesktopClick);
    wireMarquee();
    wireContextMenus();
    wireFab();
    /* widget modules that load after the shell can mount on this signal */
    try { doc.dispatchEvent(new CustomEvent("sysbaby:widgets-ready")); } catch (e) { /* ignore */ }
    window.addEventListener("resize", function () {
      widgetNodes().forEach(function (n) {
        if (n.hidden) return;
        var w = n.offsetWidth, h = n.offsetHeight;
        n.style.left = clamp(n.offsetLeft, 8, Math.max(8, window.innerWidth - w - 8)) + "px";
        n.style.top = clamp(n.offsetTop, 50, Math.max(50, window.innerHeight - h - 8)) + "px";
        sizeTier(n);
      });
    });
  }

  /* ── ПРИВЕТСТВЕННАЯ ЗАМЕТКА · решение D-851 (основатель 10–11.11.2026) ──
     После первого слова на столе одна НАСТОЯЩАЯ заметка — из того же
     хранилища, её двигают, правят и убирают, как любую. Фраза — одна из
     пяти (№1, 3, 8, 23, 9 plan/PRIVETSTVIE-FRAZY.md), под ней тихая строка
     «коснитесь пустого места, чтобы оставить свою».
     ПАМЯТЬ — слово мира (sbDB, под замком вместе с заметками):
       pending — первое слово сказано, заметка ждёт, пока стол освободится
                 (ни двери, ни занавеса, ни окна знакомства поверх);
       shown   — лежит на столе как приветствие;
       own     — фразу переписали: заметка стала своей, строка ушла;
       gone    — убрали: больше не возвращается никогда.
     Состояние пишется ДО заметки: прерванная запись даёт «gone», а не
     вторую заметку. На воротах её не видно: заметки за дверью не читаются,
     а сама фраза живёт только в записи мира.
     Охраняется tools/welcome-note-once-check.mjs. */
  var WELCOME_KEY = "sysbaby.welcome.v1";
  var WELCOME_P = ["welcome.p1", "welcome.p3", "welcome.p8", "welcome.p23", "welcome.p9"];
  function wT(k, v) { return window.sbDeskT ? window.sbDeskT(k, v) : tr(k, v); }
  function wState() { var v = readJSON(WELCOME_KEY, null); return v && typeof v === "object" ? v : null; }
  function wPut(v) { writeJSON(WELCOME_KEY, v); if (window.sbDB && window.sbDB.flushSync) window.sbDB.flushSync(); }
  function wClosed() { return !!(window.sbDB && window.sbDB.closed && window.sbDB.closed()); }
  /* Фраза на любом из языков системы — всё ещё приветствие. */
  function wIsPhrase(t) {
    t = String(t || "").trim();
    if (!t) return true;
    var D = window.sbDeskStrings || {}, out = false;
    /* D-808: фраза с формами {V:ты|вы} — приветствие в любой из форм. */
    var A = window.sbAddr;
    Object.keys(D).forEach(function (l) { WELCOME_P.forEach(function (k) {
      var raw = D[l] && D[l][k]; if (!raw) return;
      if (raw === t || (A && A.fill && (A.fill(raw, { ty: "ty" }) === t || A.fill(raw, { ty: "vy" }) === t))) out = true;
    }); });
    WELCOME_P.forEach(function (k) { if (wT(k) === t) out = true; });
    return out;
  }
  function wRec(id) {
    if (!window.sbNotesStore) return null;
    var all = window.sbNotesStore.load();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function wDeskFree() {
    if (wClosed() || !notesLayer() || !window.sbNotesStore) return false;
    if (doc.getElementById("sbVaultGate") || doc.getElementById("sbCurtain")) return false;
    var ow = window.openWindows || {};
    if (ow.meet && !ow.meet.minimized) return false;
    /* окно знакомства первого слова (П2) — сначала разговор, потом заметка */
    if (doc.getElementById("sbMeetFirst") || doc.getElementById("sbMeetScrim")) return false;
    return true;
  }
  var wTry = 0;
  function wBirth() {
    clearTimeout(wTry);
    var st = wState();
    if (!st || st.state !== "pending") return;
    if (!wDeskFree()) { wTry = setTimeout(wBirth, 700); return; }
    var S = window.sbNotesStore, id = S.uid();
    var p = (st.p >= 0 && st.p < WELCOME_P.length) ? st.p : 0;
    var vw = window.innerWidth, vh = window.innerHeight;
    /* фраза длиннее обычной заметки: место считается по её будущей ширине (до 320), чтобы на телефоне она не ушла за край */
    var wd = Math.min(NOTE_MAX_W, vw - 24);
    /* середина отдана «мысли» (D-1020): место ищется в обход круга касания середины */
    var spot = noteSpotNear(Math.round(Math.max(16, (vw - wd) / 2)), Math.round(Math.max(110, Math.min(vh * 0.36, vh - 320))), wd, 124, null, true);
    spot.x = Math.max(16, Math.min(spot.x, vw - wd - 16));
    wPut({ state: "shown", id: id, p: p, at: st.at || Date.now() });
    var live = S.load();
    live.unshift({ id: id, text: wT(WELCOME_P[p]), pinned: false, updatedAt: Date.now(), onDesktop: true, welcome: true, x: spot.x, y: spot.y });
    S.save(live);
    S.notify();
    setTimeout(function () {
      var el = $('#sbNoteLayer .sticky-note[data-id="' + id + '"]');
      if (el && !reduced()) { el.classList.add("nv-born"); setTimeout(function () { el.classList.remove("nv-born"); }, 1000); }
      wDress();
    }, 40);
  }
  function wOwn(st) {
    st.state = "own"; wPut(st);
    var el = $('#sbNoteLayer .sticky-note[data-id="' + st.id + '"]');
    if (el) { el.classList.remove("nv-welcome"); var h = el.querySelector(".nv-hint"); if (h) h.remove(); var t2 = el.querySelector(".note-text"); if (t2) autoGrow(t2); }
  }
  function wDress() {
    var st = wState();
    if (!st || st.state !== "shown" || wClosed()) return;
    var el = $('#sbNoteLayer .sticky-note[data-id="' + st.id + '"]');
    if (!el) return;
    var ta = el.querySelector(".note-text");
    /* язык сменили — приветствие говорит на новом, пока оно приветствие */
    /* ОТКАТ: номер фразы приветствия из старой записи вне списка — берётся первая фраза; слов «из ниоткуда» не бывает. */
    if (ta && !el.classList.contains("focused") && wIsPhrase(ta.value) && ta.value !== wT(WELCOME_P[st.p] || WELCOME_P[0])) {
      var rec = wRec(st.id);
      if (rec) {
        var live = window.sbNotesStore.load();
        live.forEach(function (n) { if (n.id === st.id) n.text = wT(WELCOME_P[st.p] || WELCOME_P[0]); });
        window.sbNotesStore.save(live);
        ta.value = wT(WELCOME_P[st.p] || WELCOME_P[0]);
      }
    }
    el.classList.add("nv-welcome");
    var hint = el.querySelector(".nv-hint");
    if (!hint) {
      hint = doc.createElement("div");
      hint.className = "nv-hint";
      hint.setAttribute("aria-hidden", "true");
      var host = el.querySelector(".note-chip-host");
      el.insertBefore(hint, host || null);
    }
    /* глагол по вводу (обход п.38): касание — «коснитесь», мышь — «нажмите» */
    hint.textContent = wT(root.classList.contains("is-touch") ? "welcome.hint" : "welcome.hintPointer");
    /* у приветствия шрифт чуть крупнее — размер заметки перемеряется тем же замером */
    if (ta) autoGrow(ta);
    if (ta && !ta._sbWelcome) {
      ta._sbWelcome = 1;
      ta.addEventListener("input", function () {
        var s2 = wState();
        if (!s2 || s2.state !== "shown" || s2.id !== st.id || wIsPhrase(ta.value)) return;
        wOwn(s2);
      });
    }
  }
  function wWatch() {
    var st = wState();
    if (!st || wClosed()) return;
    if (st.state === "pending") { wBirth(); return; }
    if (st.state !== "shown" && st.state !== "own") return;
    var rec = wRec(st.id);
    if (!rec) { st.state = "gone"; wPut(st); return; }      /* убрали — больше не возвращается */
    if (st.state === "shown" && !wIsPhrase(rec.text)) { wOwn(st); return; }
    wDress();
  }
  window.addEventListener("sb:first-word", function (ev) {
    if (wClosed()) return;
    if (wState()) { wWatch(); return; }                       /* одна на мир: второе событие ничего не рождает */
    var p = Math.floor(Math.random() * WELCOME_P.length);
    wPut({ state: "pending", p: p, at: (ev && ev.detail && ev.detail.at) || Date.now() });
    setTimeout(wBirth, 900);
  });
  function wInit() {
    if (window.sbNotesStore) window.sbNotesStore.onChange(function () { setTimeout(wWatch, 0); });
    var layer = notesLayer();
    if (layer && window.MutationObserver) new MutationObserver(function () { wDress(); }).observe(layer, { childList: true });
    if (window.sbBus && window.sbBus.on) window.sbBus.on("translate:done", function () { setTimeout(wDress, 0); });
    window.addEventListener("sb:strings", wDress);
    /* мир открыли дверью — дочитать, что ждало (pending после перезагрузки) */
    var tries = 0, iv = setInterval(function () {
      if (++tries > 600) { clearInterval(iv); return; }
      if (wClosed() || doc.getElementById("sbVaultGate")) return;
      clearInterval(iv); wWatch();
    }, 500);
  }
  window.sbWelcomeNote = { state: function () { var s = wState(); return s ? { state: s.state, id: s.id, p: s.p } : null; } };

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", function () { init(); wInit(); });
  else { init(); wInit(); }
})();
