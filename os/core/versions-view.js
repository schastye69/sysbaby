/* sys.baby OS — core/versions-view.js
 * ОДИН РЕНДЕРЕР ВЕРСИЙ (business home, демо 2, 17.12.2026).
 *
 * ПОВОД (основатель 17.12.2026): «необходимо создать приложение… «Рост». И в этом приложении каждый клиент
 * сможет видеть точно такой же блок как в Born с версиями, с печатями и что там вышло».
 * «Точно такой же» держится не аккуратностью, а тем, что блок рисует ОДНА функция. До сих пор список версий
 * с печатью 4×4 жил внутри Настроек (apps/settings/settings.js, versionsMarkup); «Рост» нарисовал бы вторую
 * копию — и через выпуск печати разошлись бы. Здесь — единственный экземпляр:
 *   sbVersionsView.seal(v, cls)     — печать версии: 4×4 квадратных клеток с горящей серединой (0x0660), как
 *                                     печати ворот; биты — из build|name|date (FNV-1a);
 *   sbVersionsView.day(iso, start)  — «день N» от начала (start по умолчанию — начало дома, core/versions.js);
 *   sbVersionsView.block(list, o)   — блок: заголовок-кнопка (список свёрнут, D-1563), «выпущено: N», «<имя> — день N»,
 *                                     необязательная строка o.extra, раскрывающиеся версии (первая открыта);
 *   sbVersionsView.wire(host, id)   — разводка кнопки «свернуть/развернуть».
 * Данные — core/versions.js (sbVersions) или файл версий клиента того же формата. Слова — sbT (strings-chistota.js).
 * Рисуют: Настройки → «о системе» (оба дома) и «Рост» (business home). Born пока держит свою летопись
 * (index.php ledgerHtml) — переход его на этот файл отдельным шагом.
 * Охраняется tools/versions-one-renderer-check.mjs (печать и разметка st-ver — только здесь).
 * ОТКАТ: вернуть тело versionsMarkup в settings.js, снять этот файл и его тег в os/index.html. */
(function () {
  "use strict";
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function tt(key, vars) { return typeof window.sbT === "function" ? window.sbT(key, vars) : key; }
  function todayIso() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }

  function seal(v, cls) {
    var src = (v.build || "") + "|" + (v.name || "") + "|" + (v.date || ""), h = 2166136261, k, d = "";
    for (k = 0; k < src.length; k++) { h ^= src.charCodeAt(k); h = (h * 16777619) >>> 0; }
    var bits = ((h ^ (h >>> 16)) & 0xffff) | 0x0660;
    for (k = 0; k < 16; k++) if ((bits >>> k) & 1) d += "M" + ((k % 4) * 6 + 1) + " " + (Math.floor(k / 4) * 6 + 1) + "h4v4h-4z";
    return '<svg class="' + (cls || "st-ver-seal") + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  /* день — из одного источника с Born (core/versions.js, D-1679-BORN-VERSIONS-ONE-SOURCE); своё начало — у проекта клиента */
  function day(iso, start) {
    if (!start && window.sbVersionsDay) return window.sbVersionsDay(iso);
    var s = Date.parse((start || window.sbVersionsStart || "2026-06-06") + "T12:00:00"), t = Date.parse(iso + "T12:00:00");
    return isFinite(t) && isFinite(s) ? Math.max(1, Math.floor((t - s) / 86400000) + 1) : 0;
  }

  /* o: { id — приставка id (по умолчанию "stVer"), lang, start, name — «sys.baby», title, count, home — строка «вашему дому
         N дней» (только «о системе»), extra — готовая разметка без классов st-ver,
         open — список раскрыт сразу (в «Росте» версии — главное; в «о системе» список свёрнут, D-1563) } */
  function block(list, o) {
    o = o || {};
    list = list || [];
    if (!list.length) return "";
    var id = o.id || "stVer";
    var l = o.lang || (window.sbLang ? window.sbLang() : "en"), key = l === "ru" ? "ru" : (l === "ee" ? "ee" : "en");
    var count = typeof o.count === "number" ? o.count : list.length;
    /* Build r11 (D-1563, основатель): список версий по умолчанию СВЁРНУТ — раскрывается касанием по заголовку (кнопка с
       aria-expanded, aria-controls); раньше открытый список уводил «открыть build» в самый низ. Счёт и возраст видны всегда. */
    return '<section class="st-versions" aria-labelledby="' + id + 'Title"><h3 id="' + id + 'Title" class="st-ver-h">' +
      '<button type="button" class="st-ver-toggle" id="' + id + 'Toggle" aria-expanded="' + (o.open ? "true" : "false") + '" aria-controls="' + id + 'List">' + esc(o.title || tt("set.about.versions")) + "</button></h3>" +
      /* возраст системы (основатель 30.11.2026): «sys.baby — день N» от начала дома по местной дате устройства */
      '<p class="st-ver-n">' + esc(tt("set.about.versionsCount", { n: count })) + '<span class="st-ver-age">' + esc((o.name || "sys.baby") + " \u2014 " + tt("set.about.versionDay", { n: day(todayIso(), o.start) })) + "</span></p>" +
      (o.home ? '<p class="st-ver-home">' + esc(o.home) + "</p>" : "") + (o.extra || "") +
      '<div class="st-ver-all" id="' + id + 'List"' + (o.open ? "" : " hidden") + ">" + list.map(function (v, i) {
        /* ОТКАТ: запись версии без строк на языке системы — английские строки той же версии (летопись пишется по-английски первой). */
        var lines = v[key] || v.en || [];
        return '<details class="st-ver"' + (i === 0 ? " open" : "") + "><summary>" + seal(v) + '<span class="st-ver-name">' + esc((v.approx ? "\u2248 " : "") + tt("set.about.versionDay", { n: day(v.date, o.start) })) + "</span></summary>" +
          '<ul class="st-ver-list">' + lines.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></details>";
      }).join("") + "</div></section>";
  }
  function wire(host, id) {
    id = id || "stVer";
    var tog = host && host.querySelector("#" + id + "Toggle"), all = host && host.querySelector("#" + id + "List");
    if (tog && all) tog.addEventListener("click", function () {
      var open = tog.getAttribute("aria-expanded") !== "true";
      tog.setAttribute("aria-expanded", open ? "true" : "false");
      all.hidden = !open;
    });
  }
  window.sbVersionsView = { seal: seal, day: day, block: block, wire: wire };
})();
