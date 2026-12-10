/* sys.baby OS — Echoes (the recovery layer).
 *
 * Spec: os-apps.md section 8.
 * Owns no storage of its own: soft-deleted notes come from the shared notes
 * store, hidden desktop icons from the shell's icon-visibility API.
 *
 * Retention is INDEFINITE. Nothing auto-expires, ever — the fade is cosmetic
 * honesty about time passing, never a deadline. Items leave only by Restore
 * or Silence (which always asks first).
 */
(function () {
  "use strict";

  var FADE_SPAN = 14 * 86400000;   // 14 days — cosmetic only, never a purge deadline

  var ICON = sbZnak("echoes");
  /* «5 отзвуков» строкой, а не «Эхо: 5» (обход п.51): русская форма числа —
     одна · несколько · много; у остальных языков «несколько» = «много». */
/* Категория числа — по правилам CLDR (Intl.PluralRules), а не самодельной формулой: «один · несколько · много». */
  function pluralCat(L, n) {
    var c = "other";
    try { c = new Intl.PluralRules(L === "ru" ? "ru" : (L === "ee" ? "et" : "en")).select(n); } catch (e) { c = n === 1 ? "one" : "other"; }
    return c === "one" ? "one" : (c === "few" ? "few" : "many");
  }
  function countForm(n) {
    var L = window.sbLang ? window.sbLang() : "en";
    return pluralCat(L, n);
  }

  /* Trace content — the system's memory of itself, resting where removed
   * things rest. The shell spec (os-shell.md §12) originally DROPPED the
   * traces seeder; that decision was REVERSED in v21, when the desktop grew
   * its journal layer (Terminal `log`, Vault/Journal, this): a system that
   * remembers how it was built is the product speaking for itself, and Echoes
   * — the app that never forgets — is exactly where its own past belongs.
   * Seeded once per profile (guard key below); restore or silence them like
   * anything else, and they never come back on their own. */
  var TRACE_GUARD = "sysbaby.traces.seeded";
  /* Тексты засеянных эх живут в STRINGS ядра (ключи ec.seed.*): это голос
     студии, и он должен звучать на языке того, кто открыл систему. После
     засева это обычные данные профиля — перевод к ним больше не возвращается. */
  /* ── СИСТЕМА ПРИХОДИТ ПУСТОЙ (D-142) ────────────────────────────────────
     ПОВОД, дословно от основателя 26.08.2026: «прошу полностью очистить
     содержимое приложений от всяких примеров и мусора. Система должна
     выглядеть чистой».
     Засеянные примеры были нужны, пока систему показывали. Теперь ею
     пользуются — и чужие письма, чужие папки и чужие разговоры в своей
     системе выглядят ровно тем, чем являются: мусором. Приложение, которому
     нечего показать, теперь ГОВОРИТ с человеком (D-140), а не притворяется
     занятым. */
  var TRACE_NOTES = [];

  /* (The former TRACE_DOCUMENTS file moved to the Vault's Journal folder in
   * v21 — documents belong with documents; echoes hold what was let go.) */

  /* One living note rides along into Scribble: the door to the journal.
   * Pinned so it is seen once, deletable so it is never in the way — and when
   * deleted it arrives here, which is its own small lesson. */
  function t(key, vars) { return typeof window.sbT === "function" ? window.sbT(key, vars) : key; }
  function appName(id) { return window.sbAppTitle ? window.sbAppTitle(id) : id; }
  function journalNote() {
    return t("nt.journalNote", {
      terminal: appName("terminal"), files: appName("files"), echoes: appName("echoes")
    });
  }

  function seedTraces() {
    var s = store();
    var db = window.sbDB;
    if (!s || !db) return;
    try {
      if (db.get(TRACE_GUARD) === "1") return;
      var now = Date.now();
      var live = s.load();
      var deleted = s.loadDeleted();
      var have = {};
      live.concat(deleted).forEach(function (n) { if (n && n.id) have[n.id] = true; });

      var batch = live.slice();
      /* Имя параметра НЕ t: так зовут функцию перевода в этом файле, и
         затенение её здесь молча превратило бы t("ec.seed.0") в обращение к
         объекту следа. */
      TRACE_NOTES.forEach(function (trace) {
        if (have[trace.id]) return;
        batch.push({
          id: trace.id,
          text: t(trace.key),
          pinned: false,
          updatedAt: now - Math.round(trace.ageDays * 86400000),
          deletedAt: now - Math.round(trace.ageDays * 86400000)
        });
      });
      /* Приколотой заметки-путеводителя тоже больше нет (D-142): система
         приходит пустой, и первая заметка на столе — та, которую напишет
         человек, а не мы. */
      s.save(batch);
      db.set(TRACE_GUARD, "1");
      s.notify();
    } catch (err) { console.error("[echoes] trace seeding failed", err); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", seedTraces);
  else seedTraces();

  /* -------------------------------------------------------------- helpers */

  function esc(value) {
    if (typeof window.escapeHtml === "function") return window.escapeHtml(value == null ? "" : String(value));
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function bodyOf(win) { return win && win.el ? win.el.querySelector(".window-body") : null; }

  function store() { return window.sbNotesStore || null; }

  function toast(title, text) {
    if (typeof window.showToast !== "function") return;
    try { window.showToast(title, text, ICON); } catch (err) { console.error("[echoes] toast failed", err); }
  }

  function timeAgo(ts) {
    var diff = Date.now() - (Number(ts) || 0);
    if (diff < 60000) return t("time.now");
    var m = Math.floor(diff / 60000);
    if (m < 60) return t("time.m", { n: m });
    var h = Math.floor(m / 60);
    if (h < 24) return t("time.h", { n: h });
    var d = Math.floor(h / 24);
    if (d < 14) return t("time.d", { n: d });
    return t("time.w", { n: Math.floor(d / 7) });
  }

  function fadeOf(deletedAt) {
    var age = Date.now() - (Number(deletedAt) || 0);
    return Math.min(1, Math.max(0, age / FADE_SPAN));
  }

  function snippetOf(text) {
    var lines = String(text == null ? "" : text).split("\n");
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line !== "") return line.length > 72 ? line.slice(0, 72) + "…" : line;
    }
    return "(empty note)";
  }

  /* ---------------------------------------------------------------- data */

  function deletedNotes() {
    var s = store();
    if (!s || typeof s.loadDeleted !== "function") return [];
    var list;
    try { list = s.loadDeleted() || []; } catch (err) { console.error("[echoes] loadDeleted failed", err); return []; }
    return list.slice().sort(function (a, b) { return (b.deletedAt || 0) - (a.deletedAt || 0); });
  }

  function hiddenApps() {
    if (typeof window.sbGetHiddenIcons !== "function") return [];
    var ids;
    try { ids = window.sbGetHiddenIcons() || []; } catch (err) { console.error("[echoes] hidden icons failed", err); return []; }
    var apps = (window.SysBaby && window.SysBaby.apps) || {};
    return ids.filter(function (id) { return !!apps[id]; }).map(function (id) {
      return { id: id, title: window.sbAppTitle ? window.sbAppTitle(id) : (apps[id].title || id), color: apps[id].color || "", icon: apps[id].icon || ICON };
    });
  }

  /* -------------------------------------------------------------- markup */

  /* Вместо оранжевых псевдо-волн — знак комнаты, откуда пришло эхо, 14 px
     (обход п.51); чем старше эхо, тем он тише. */
  function waveMarkup(note, fade) {
    var id = note && note.app && window.sbZnakIds && window.sbZnakIds().indexOf(note.app) !== -1 ? note.app : "notes";
    return '<span class="ec-wave" style="opacity:' + (1 - fade * 0.45).toFixed(2) + '">' + sbZnak(id) + "</span>";
  }

  function echoRowMarkup(note) {
    var fade = fadeOf(note.deletedAt);
    return '<div class="ec-row" style="opacity:' + (1 - fade * 0.5).toFixed(3) + '" data-id="' + esc(note.id) + '">' +
      waveMarkup(note, fade) +
      '<span class="ec-row-text">' +
        /* Текст эха — то, что посетитель когда-то написал или получил. */
        '<span class="ec-snippet" data-sb-userdata>' + esc(snippetOf(note.text)) + "</span>" +
        '<span class="ec-time">' + esc(timeAgo(note.deletedAt)) + "</span>" +
      "</span>" +
      '<span class="ec-actions">' +
        '<button type="button" class="ec-btn" data-restore="' + esc(note.id) + '">' + esc(t("ec.restore")) + "</button>" +
        '<button type="button" class="ec-btn x" data-silence="' + esc(note.id) + '" title="' + esc(t("ec.silenceTitle")) + '" aria-label="' + esc(t("ec.silenceAria")) + '">' + sbZnak("close") + '</button>' +
      "</span>" +
    "</div>";
  }

  function appRowMarkup(app) {
    return '<div class="ec-row app">' +
      '<span class="ec-app-tile" style="background:' + esc(app.color) + '">' + app.icon + "</span>" +
      '<span class="ec-row-text">' +
        '<span class="ec-snippet">' + esc(app.title) + "</span>" +
        '<span class="ec-time">' + esc(t("ec.appRemoved")) + "</span>" +
      "</span>" +
      '<span class="ec-actions">' +
        '<button type="button" class="ec-btn" data-restore-app="' + esc(app.id) + '">' + esc(t("ec.restore")) + "</button>" +
      "</span>" +
    "</div>";
  }

  /* Части стола — не приложения (кнопка действия и всё, что появится дальше).
     Список читается у оболочки: Эхо не знает, из чего стол состоит, оно знает
     только, что убранное лежит здесь. */
  function hiddenParts() {
    if (typeof window.sbDeskParts !== "function") return [];
    try { return window.sbDeskParts().filter(function (p) { return p.hidden; }); }
    catch (err) { console.error("[echoes] desk parts failed", err); return []; }
  }
  function partRowMarkup(part) {
    return '<div class="ec-row app">' +
      '<span class="ec-app-tile part">' + ICON + "</span>" +
      '<span class="ec-row-text">' +
        '<span class="ec-snippet">' + esc(part.title) + "</span>" +
        '<span class="ec-time">' + esc(t("ec.appRemoved")) + "</span>" +
      "</span>" +
      '<span class="ec-actions">' +
        '<button type="button" class="ec-btn" data-restore-part="' + esc(part.id) + '">' + esc(t("ec.restore")) + "</button>" +
      "</span>" +
    "</div>";
  }

  /* ── ВЫБРОШЕННЫЕ ФАЙЛЫ ОТДЫХАЮТ ЗДЕСЬ ЖЕ (D-224) ───────────────────────
     «Эхо» задумано как место, где лежит удалённое. До сих пор в нём лежали
     только заметки — а файлы, то есть ровно то, что человек считает
     документами, удалялись насовсем. Теперь они здесь, и возвращаются тем же
     жестом. Приложение по-прежнему не заводит своего хранилища: список
     спрашивается у Файлов. */
  function deletedFiles() {
    try { return (window.sbFilesDeleted && window.sbFilesDeleted()) || []; }
    catch (err) { console.error("[echoes] deleted files failed", err); return []; }
  }
  function fileRowMarkup(f) {
    var where = (f.path || []).join(" / ");
    return '<div class="ec-row" data-file="' + esc(f.id) + '">' +
      '<span class="ec-row-bars" aria-hidden="true"></span>' +
      '<span class="ec-row-text">' +
        '<b>' + esc(f.name || "—") + "</b>" +
        '<i>' + esc(f.type === "folder" ? t("ec.file.folder") : t("ec.file.file")) +
          (where ? " · " + esc(where) : "") + " · " + esc(timeAgo(f.deletedAt)) + "</i>" +
      "</span>" +
      '<button type="button" class="ec-btn" data-restore-file="' + esc(f.id) + '">' + esc(t("ec.restore")) + "</button>" +
      '<button type="button" class="ec-btn x" data-silence-file="' + esc(f.id) + '" title="' + esc(t("ec.silenceTitle")) + '" aria-label="' + esc(t("ec.silenceAria")) + '">' + sbZnak("close") + '</button>' +
    "</div>";
  }

  /* ── УБРАННЫЕ СТОЛЫ (D-1358, основатель: вариант «А») ────────────────────
     Стол лежит здесь ЦЕЛИКОМ одной строкой «Стол «Работа» — 5 заметок»: его заметки отдельно не показываются
     (их нет среди удалённых заметок — они в записи стола, core/desks.js). Открыть — видно, что внутри; вернуть
     можно весь стол (на прежнее место, со всем) или одну заметку. Своего хранилища у Эха по-прежнему нет. */
  function removedDesks() {
    try { return (window.sbDesks && window.sbDesks.removed && window.sbDesks.removed()) || []; }
    catch (err) { console.error("[echoes] removed desks failed", err); return []; }
  }
  function deskRowMarkup(d) {
    var W = window.sbDesks.words, fade = fadeOf(d.at);
    return '<details class="ec-row ec-desk" data-desk="' + esc(d.id) + '" style="opacity:' + (1 - fade * 0.5).toFixed(3) + '">' +
      '<summary class="ec-desk-sum">' + waveMarkup({ app: "desktop" }, fade) +
        '<span class="ec-row-text"><span class="ec-snippet">' + esc(d.line) + "</span>" +
        '<span class="ec-time">' + esc(timeAgo(d.at)) + "</span></span>" +
        '<span class="ec-actions"><button type="button" class="ec-btn" data-restore-desk="' + esc(d.id) + '">' + esc(W("desks.restoreDesk")) + "</button></span>" +
      "</summary>" +
      d.notes.map(function (x) {
        return '<div class="ec-row ec-desk-note"><span class="ec-row-text"><span class="ec-snippet" data-sb-userdata>' + esc(snippetOf(x.text)) + "</span></span>" +
          '<span class="ec-actions"><button type="button" class="ec-btn" data-restore-desk-note="' + esc(x.id) + '" data-of="' + esc(d.id) + '">' + esc(t("ec.restore")) + "</button></span></div>";
      }).join("") +
    "</details>";
  }

  function render(win) {
    var host = bodyOf(win);
    if (!host) return;
    var echoes = deletedNotes();
    var apps = hiddenApps();
    var parts = hiddenParts();
    var files = deletedFiles();
    var desks = removedDesks();

    var markup;
    if (!echoes.length && !apps.length && !parts.length && !files.length && !desks.length) {
      markup = '<div class="ec-empty">' +
        '<div class="ec-empty-glyph">' + ICON + "</div>" +
        '<p class="ec-empty-title">' + esc(t("ec.empty.title")) + "</p>" +
      "</div>";
    } else {
      markup = "";
      if (desks.length) markup += desks.map(deskRowMarkup).join("");
      if (echoes.length) {
        markup += '<div class="ec-head">' +
          "<span>" + esc(t(({ one: "ec.count.one", few: "ec.count.few", many: "ec.count.many" })[countForm(echoes.length)], { n: echoes.length })) + "</span>" +
          '<button type="button" class="ec-btn quiet" id="ecSilenceAll">' + esc(t("ec.silenceAll")) + "</button>" +
        "</div>" + echoes.map(echoRowMarkup).join("");
      }
      if (files.length) {
        markup += '<div class="ec-head second"><span>' +
          esc(t(files.length === 1 ? "ec.files.one" : "ec.files.many", { n: files.length })) + "</span></div>" +
          files.map(fileRowMarkup).join("");
      }
      if (apps.length || parts.length) {
        var n = apps.length + parts.length;
        markup += '<div class="ec-head second"><span>' + esc(t(n === 1 ? "ec.apps.one" : "ec.apps.many", { n: n })) + "</span></div>" +
          apps.map(appRowMarkup).join("") + parts.map(partRowMarkup).join("");
      }
    }

    /* Прокрутка человека переживает перерисовку — средство оболочки,
     общее для всех приложений (D-099). */
    var _sbKeep = window.sbKeepScroll ? window.sbKeepScroll(host) : null;
    host.innerHTML = '<div class="app-echoes">' + markup + "</div>";
    if (_sbKeep) _sbKeep();
    wire(win, host, echoes.length);
  }

  function wire(win, host, echoCount) {
    host.querySelectorAll("[data-restore-desk]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (window.sbDesks && window.sbDesks.restore(btn.getAttribute("data-restore-desk"))) toast(t("ec.toast.restoredTitle"), t("ec.toast.restoredBody"));
        render(win);
      });
    });
    host.querySelectorAll("[data-restore-desk-note]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (window.sbDesks && window.sbDesks.restoreNote(btn.getAttribute("data-of"), btn.getAttribute("data-restore-desk-note"))) toast(t("ec.toast.restoredTitle"), t("ec.toast.restoredBody"));
        var open = {}; host.querySelectorAll("details[open]").forEach(function (d) { open[d.getAttribute("data-desk")] = 1; });
        render(win);
        host.querySelectorAll("details[data-desk]").forEach(function (d) { if (open[d.getAttribute("data-desk")]) d.open = true; });
      });
    });
    host.querySelectorAll("[data-restore-file]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        try { if (window.sbFilesRestore) window.sbFilesRestore(btn.getAttribute("data-restore-file")); }
        catch (err) { console.error("[echoes] file restore failed", err); return; }
        toast(t("ec.toast.restoredTitle"), t("ec.toast.restoredBody"));
        render(win);
      });
    });
    host.querySelectorAll("[data-silence-file]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        /* «Навсегда» спрашивается второй раз: первый был при удалении.
           Своим голосом (D-335), а не плашкой браузера. */
        window.sbAsk({ question: t("ec.silenceAsk"), ok: t("ask.delete"), danger: true }).then(function (yes) {
          if (!yes) return;
          try { if (window.sbFilesSilence) window.sbFilesSilence(btn.getAttribute("data-silence-file")); }
          catch (err) { console.error("[echoes] file silence failed", err); return; }
          render(win);
        });
      });
    });
    host.querySelectorAll("[data-restore]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var s = store();
        if (!s) return;
        try { s.restore(btn.getAttribute("data-restore")); }
        catch (err) { console.error("[echoes] restore failed", err); return; }
        toast(t("ec.toast.restoredTitle"), t("ec.toast.restoredBody"));
        render(win);
      });
    });

    host.querySelectorAll("[data-silence]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var s = store();
        if (!s) return;
        window.sbAsk({ question: t("ec.confirm.one"), ok: t("ask.silence"), danger: true }).then(function (yes) {
          if (!yes) return;
          try { s.purge(btn.getAttribute("data-silence")); }
          catch (err) { console.error("[echoes] purge failed", err); return; }
          render(win);
        });
      });
    });

    var all = host.querySelector("#ecSilenceAll");
    if (all) {
      all.addEventListener("click", function () {
        var s = store();
        if (!s || typeof window.sbAskIrreversible !== "function") return;
        /* Всё разом и навсегда — при замке только словом (D-350). */
        window.sbAskIrreversible({ question: t("ec.confirm.all", { n: echoCount }), ok: t("ask.silence") }).then(function (yes) {
          if (!yes) return;
          /* Touches the notes store only — hidden apps live in shell storage this
           * button cannot reach. There must be no way for it to remove an app. */
          try { s.purgeAllDeleted(); }
          catch (err) { console.error("[echoes] purge-all failed", err); return; }
          render(win);
        });
      });
    }

    host.querySelectorAll("[data-restore-part]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof window.sbSetDeskPartHidden !== "function") return;
        try { window.sbSetDeskPartHidden(btn.getAttribute("data-restore-part"), false); }
        catch (err) { console.error("[echoes] part restore failed", err); return; }
        render(win);
      });
    });

    host.querySelectorAll("[data-restore-app]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof window.sbSetIconHidden !== "function") return;
        try { window.sbSetIconHidden(btn.getAttribute("data-restore-app"), false); }
        catch (err) { console.error("[echoes] icon restore failed", err); return; }
        render(win);
      });
    });
  }

  /* --------------------------------------------------------- live refresh */

  function refreshOpen() {
    var win = typeof window.getOpenWindow === "function" ? window.getOpenWindow("echoes") : null;
    if (win && win.el) render(win);
  }

  /* Subscribed ONCE at module load, never per window open. */
  if (window.sbNotesStore && typeof window.sbNotesStore.onChange === "function") {
    window.sbNotesStore.onChange(refreshOpen);
  } else {
    document.addEventListener("sysbaby:notes-changed", refreshOpen);
  }
  if (window.sbBus && typeof window.sbBus.on === "function") {
    window.sbBus.on("icon:visibility", refreshOpen);
    window.sbBus.on("part:visibility", refreshOpen);
  }
  window.addEventListener("sb:desks", refreshOpen);

  /* ------------------------------------------------- opt-in trace seeding */

  /* ── ХРАНИЛИЩЕ ЧЕРЕЗ СВОЙ ЯЩИК · D-242 ──────────────────────────────────
     Ящик спрашивается, а не запоминается: комната объявляется раньше, чем
     поднимается ядро прав. Что комнате можно — объявлено в registerApp
     ниже и охраняется tools/room-rights-check.mjs. */
  function box() {
    return window.sbRights
      ? window.sbRights.box("echoes")
      : { get: function () { return null; }, set: function () { return false; },
          remove: function () { return false; }, flush: function () { } };
  }

  window.sbSeedTraceContent = function () {
    var guard = TRACE_GUARD;
    var already = null;
    try { already = box().get(guard); }
    catch (err) { console.error("[echoes] trace guard read failed", err); return false; }
    if (already === "1") return false;

    var s = store();
    if (s && typeof s.save === "function") {
      var now = Date.now();
      var list = s.load() || [];
      var existing = {};
      (s.loadDeleted() || []).forEach(function (n) { existing[n.id] = true; });
      TRACE_NOTES.forEach(function (trace) {
        if (existing[trace.id]) return;
        var stamp = now - trace.ageDays * 86400000;
        list.push({ id: trace.id, text: t(trace.key), pinned: false, updatedAt: stamp, deletedAt: stamp, x: 0, y: 0 });
      });
      s.save(list);
      s.notify();
    }
    /* ПЕРЕДАЁТСЯ ОБЩИМ МЕХАНИЗМОМ, А НЕ ЧАСТНЫМ ХОДОМ (D-245). Раньше здесь
       звалась sbFilesSeedDocument — личная дверь Хранилища, заведённая по
       случаю и никому не объявленная. Теперь документ идёт тем же путём,
       которым идёт всякая вещь между комнатами: Хранилище объявило, что
       берёт файлы, и берёт их одинаково от кого угодно. */
    if (window.sbHand && typeof window.sbHand.give === "function") {
      TRACE_DOCUMENTS.forEach(function (doc) {
        try { window.sbHand.give("files", { kind: "файл", name: doc.name, text: doc.body }); }
        catch (err) { console.error("[echoes] trace document failed", err); }
      });
    }
    try { box().set(guard, "1"); }
    catch (err) { console.error("[echoes] trace guard write failed", err); }
    return true;
  };

  /* ------------------------------------------------------- registration */

  if (typeof window.registerApp === "function") {
    window.registerApp("echoes", {
      /* ЧТО НУЖНО, ЧТОБЫ ДЕЛАТЬ РАБОТУ (D-243). Комната НАЗЫВАЕТ нужду;
         есть ли она — измеряет прибор, а не она сама.
         Охраняется tools/alive-check.mjs. */
      needs: ["диск"],
      /* СВОЁ МЕСТО НА ДИСКЕ (D-242): сторож, чтобы не посеять дважды.
         Охраняется tools/room-rights-check.mjs. */
      keeps: [TRACE_GUARD],
      title: "Echoes",
      i18n: {
        ru: { title: "Эхо", label: "Эхо" },
        ee: { title: "Kajad", label: "Kajad" },
      },
      label: "Echoes",
      color: "linear-gradient(160deg,#b3a4ff 0%,#7c63f5 46%,#4526c9 100%)",
      icon: ICON,
      size: { w: 420, h: 520 },
      deskPos: { x: 140, y: 260 },
      render: render
    });
  }
})();
