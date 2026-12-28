/* sys.baby OS — build.
 *
 * ЧТО ЭТО. Наша фирма как приложение в системе пришедшего человека.
 * Решение D-054: sys.baby OS принадлежит тому, кто пришёл; всё, что говорит о
 * НАС — витрина, услуги, заказ, переписка с основателем (работы и окно
 * «Смета» с 03.10.2026 временно сняты, D-354), — не
 * занимает рабочий стол восемью значками, а живёт в одном окне. В этом окне.
 *
 * ПОЧЕМУ ОКНО, А НЕ ВТОРОЙ РЕНДЕРЕР. Содержимое витрины уже написано, уже
 * покрыто пятнадцатью наборами законов и уже берёт копию из единственного
 * источника spec/data/landing-content.json. Написать рядом второй рендерер той
 * же копии значило бы завести второй источник правды — то, чем этот проект
 * платил дважды и о чём в реестре отменённого есть отдельная запись. Поэтому
 * build показывает саму витрину в режиме окна (?in=build) — целиком, со своим
 * меню: приложение build и есть вся наша услуга, а не её обложка.
 * Снимается в этом режиме ровно одно — выбор языка: язык принадлежит системе,
 * выбирается снаружи и приходит в окно готовым.
 *
 * ПОЧЕМУ ЭТО ЗАКРЫВАЕТСЯ. build — единственное приложение системы, которое
 * можно закрыть и продолжить работать. Пока продавец занимает весь рабочий
 * стол покупателя, доктрина «мы строим — владеешь ты» опровергается собой.
 * Когда витрина — одно окно среди прочих и его волен закрыть пришедший,
 * утверждение о владении перестаёт быть строчкой и становится свойством
 * интерфейса. Это самое дешёвое и самое сильное доказательство доктрины,
 * какое у проекта есть.
 *
 * Охраняется tools/os-build-app.mjs.
 */
(function () {
  "use strict";

  /* ── ИМЕНА МЕСТ СТОЯТ ЗДЕСЬ, А НЕ НИЖЕ, И ЭТО НЕ ВКУС · D-242 ───────────
     Совет объявил права этой комнаты, а сами имена оставил там, где они
     лежали, — ПОСЛЕ registerApp. Объявление прочиталось в миг регистрации,
     имён ещё не было, комната упала на загрузке и ИСЧЕЗЛА ИЗ РЕЕСТРА молча.
     Закон прав поймал это первым же прогоном — витрина просто пропала из
     его списка, — и заодно показал дыру в себе: комната, которой нет,
     закону не видна. Теперь закон сверяет комнаты дерева с живым реестром.
     Правило простое: то, чем комната объявляется, обязано существовать
     РАНЬШЕ, чем комната объявляется. */
  /* ТРИ СВОИХ МЕСТА И ОДНО ЧУЖОЕ (D-242). sysbaby.files.v1 — место
     Хранилища; Витрина смотрит в него, чтобы понять, завёл ли человек своё
     дело. Чтение осмысленное, и теперь оно ОБЪЯВЛЕНО (reads в registerApp),
     а не спрятано в этой строке. Первое чужое чтение, которое система
     назвала вслух. */
  var OWN_KEYS = ["sysbaby.estimates", "sysbaby.templates", "sysbaby.promises"];
  var FILES_KEY = "sysbaby.files.v1";
  var USED_KEYS = OWN_KEYS.concat([FILES_KEY]);
  /* Живёт посещение, а не диск: человек, закрывший витрину, сказал этим всё,
     что нужно ДО конца посещения. Объявлено как visit (D-242). */
  var CLOSED_KEY = "sysbaby.build.closed";

  /* Чистота А: знака этой комнаты в малом наборе нет — значок не рисуется, остаётся слово (имя комнаты). */
  var ICON = "";

  /* Адрес витрины относительно документа, в котором работает оболочка.
     Два места, и оба настоящие:
       · в вебе оболочка лежит в КОРНЕ (v47, D-054), витрина рядом — build.html;
       · в исходниках оболочка открывается по /os/, а витрина — уровнем выше.
     Спрашивается не память, а само расположение документа. */
  /* Раздел, на котором витрину нужно открыть, если её позвали адресно.
     Живёт снаружи render(), потому что просьба приходит ДО того, как окно
     существует: sbOpenBuildAt записывает сюда и открывает окно, а render
     читает при сборке адреса. Одноразовая: следующий обычный запуск витрины
     открывает её первым экраном, как и раньше. */
  var wantSection = null;

  function shopUrl() {
    var inOs = /\/os\/?$|\/os\/index\.html$/.test(location.pathname);
    var base = inOs ? "../" : "build.html";
    var lang = (window.sbLang ? window.sbLang() : "en");
    var url = base + "?in=build&lang=" + encodeURIComponent(lang);
    if (wantSection) url += "&open=" + encodeURIComponent(wantSection);
    return url;
  }

  /* Тот же договор, что у остальных приложений системы: оболочка передаёт
     окно, приложение само берёт из него тело. Ничего своего не изобретается. */
  function bodyOf(win) {
    return win && win.el ? win.el.querySelector(".window-body") : null;
  }

  function render(win) {
    var body = bodyOf(win);
    if (!body) return;
    /* Обёртка стоит и здесь, хотя корпус очищается в пустоту и его тут же
       занимает рамка витрины: восстанавливать будет нечего, ключи просто не
       найдутся. Так сделано нарочно — исключение в законе стало бы дырой,
       а единообразие стоит ноль (D-099). */
    var _sbKeep = window.sbKeepScroll ? window.sbKeepScroll(body) : null;
    body.innerHTML = "";
    if (_sbKeep) _sbKeep();
    body.classList.add("build-body");

    /* В КОВЧЕГЕ (D-314) витрины нет: она живёт на сайте и в файл не входит.
       Пустая рамка с «файл не найден» была бы враньём видом; вместо неё —
       слово о том, где витрина и что ей нужно. */
    if (window.SB_ARK && typeof window.sbArkNoFrame === "function") { window.sbArkNoFrame(body, "build"); return; }

    var frame = document.createElement("iframe");
    frame.className = "build-frame";
    frame.id = "sbBuildFrame";
    frame.setAttribute("title", "sys.baby — Born");
    /* Витрина — наш собственный документ с того же адреса. Песочница не
       ставится: она отрезала бы формы заказа и переписку, то есть ровно то,
       ради чего окно и открывают. */
    frame.src = shopUrl();
    body.appendChild(frame);

    /* ── ЗАПИСКА СНЯТА (v47.3) ─────────────────────────────────────────
       Здесь под витриной висела строка «build — наша услуга. Это
       единственное окно, которое можно закрыть: система останется вашей».
       Она была написана Советом для Совета — и осталась в продукте: по-русски
       поверх финского интерфейса, на снимке основателя. Он назвал это своим
       именем: «там осталась информация от приложения build», мусор.
       Мысль верна и уже сказана делом: окно закрывается, и система живёт —
       это проверяет закон os-build-app. Утверждение, доказанное поведением,
       не нуждается в подписи под собой. */
  }

  /* ── ДВЕРЬ «ОТКРЫТЬ BUILD НА РАЗДЕЛЕ» (v47.3) ──────────────────────────
   *
   * Дверь завели, когда портфолио сняли с рабочего стола (D-066): тогда его
   * карточки жили в разделе «Избранные проекты» витрины, и девять дорог —
   * карта связей, подсказка стола, слова терминала, «назад» окна проекта —
   * вели на этот раздел. С D-354 работ на витрине нет (снято временно), и
   * дверь, названная старым разделом, открывает витрину первым экраном.
   * Сама дверь осталась: раздел витрины по имени — законный вопрос.
   *
   * Уже открытое окно не пересоздаётся: оно выводится вперёд и получает
   * просьбу через postMessage — перезагружать живую витрину ради прокрутки
   * было бы грубо и стоило бы всей её загрузки заново.
   */
  /* С D-354 (03.10.2026) работы временно сняты с витрины: разделов «cases» и
     «product» нет. Старые дороги, что их называют, ведут на первый экран. */
  var WITHDRAWN = { cases: true, product: true };

  /* ── BORN — СВОЕЙ СТРАНИЦЕЙ (D-1672-BORN-OWN-PAGE, основатель 13.12.2026) ──
     Personal Home (система) и Born (студия) — два отдельных продукта. Человек,
     который просит студию из системы («О системе», поиск, слова связей, терминал,
     «назад» окна работы), уходит на её собственную страницу целиком — тот же
     документ, что и в окне, но без ?in=build: со своим выбором языка и своей полосой.
     Язык системы уходит с ним (?lang=). С D-1676-BORN-FULL-PAGE-EVERYWHERE так же
     уходят терминал («open build/born/portfolio…») и «назад» окна project. Окно build
     остаётся дверью для кода (sbOpenBuildAt, toggleApp) — его законы витрины в окне не сняты.
     В Ковчеге (D-314) страницы нет — там окно говорит, где витрина. */
  /* Издание со своим адресом (business home, основатель 17.12.2026: «студия Born не должна быть внутри системы…
     в Business Home… в настройках») знает адрес студии из своих данных (SB_EDITION.born) и уходит туда ВСЕГДА —
     и с диска тоже: окна Born внутри business нет. Без издания — как было. */
  var EDITION_BORN = (window.SB_EDITION && window.SB_EDITION.born) || "";
  function pageUrl(section) {
    var inOs = /\/os\/?$|\/os\/index\.html$/.test(location.pathname);
    var lang = (window.sbLang ? window.sbLang() : "en");
    var url = (EDITION_BORN || (inOs ? "../" : "build.html")) + "?lang=" + encodeURIComponent(lang);
    if (section && !WITHDRAWN[section]) url += "&open=" + encodeURIComponent(section);
    return url;
  }
  window.sbBuildPageUrl = pageUrl;
  window.sbGoBuild = function (section) {
    if (!EDITION_BORN && (window.SB_ARK || location.protocol === "file:")) return window.sbOpenBuildAt(section || null);
    try { location.assign(pageUrl(section)); return true; }
    catch (err) { console.error("[build] page open failed", err); return false; }
  };
  window.sbOpenBuildAt = function (section) {
    if (section && WITHDRAWN[section]) section = null;
    wantSection = section || null;
    var win = (window.openWindows || {}).build;
    if (win) {
      var frame = win.el.querySelector("iframe");
      if (frame && frame.contentWindow && section) {
        /* Адресат назван: свой же адрес. «*» остаётся только копии с диска (file://, origin "null"). */
        try { frame.contentWindow.postMessage({ sysbaby: "open-section", section: section }, location.protocol === "file:" ? "*" : location.origin); }
        catch (err) { console.error("[build] section request failed", err); }
      }
      /* Свёрнутое — вернуть; видимое — вывести вперёд. Обе двери публичные
         и уже существуют; своих копий этих правил здесь нет. */
      if (win.minimized && window.sbRestoreWindow) window.sbRestoreWindow("build");
      else if (window.toggleApp && win.minimized) window.toggleApp("build");
      return true;
    }
    if (typeof window.sbOpenApp === "function") { window.sbOpenApp("build"); return true; }
    if (typeof window.toggleApp === "function") { window.toggleApp("build"); return true; }
    return false;
  };

  if (window.registerApp) {
    window.registerApp("build", {
      /* ЧЕМ ЭТА КОМНАТА ОТКРЫВАЕТСЯ СНАРУЖИ (D-245). Дверь, о которой хозяин
         не сказал, — незваная: ровно из таких выросли шестнадцать частных
         ходов, каждый правый в свой день. Охраняется tools/hand-check.mjs. */
      opens: ["sbOpenBuildAt", "sbGoBuild"],
      /* ЧТО НУЖНО, ЧТОБЫ ДЕЛАТЬ РАБОТУ (D-243). Комната НАЗЫВАЕТ нужду;
         есть ли она — измеряет прибор, а не она сама.
         Охраняется tools/alive-check.mjs. */
      needs: ["диск"],
      /* ПРАВА НА ДИСК (D-242). Три своих места, одно ЧУЖОЕ и одно на
         посещение. sysbaby.files.v1 принадлежит Хранилищу: Витрина смотрит
         в него, чтобы понять, завёл ли человек своё дело. Чужое читается,
         но не пишется — так устроен ящик.
         Охраняется tools/room-rights-check.mjs. */
      keeps: OWN_KEYS.concat([CLOSED_KEY]),
      reads: [FILES_KEY],
      visit: [CLOSED_KEY],
      /* D-615 (основатель 03.11.2026): build — не значок на столе и не в доке; вход — «Настройки» → «О системе»
         и поиск по слову «build». */
      hidden: true,
      offDesk: "отложено решением",
      why: "why.build",
      /* D-1671-BORN-NAME (основатель 10.12.2026): студия теперь «Born». Настоящее имя — Born (заголовок окна, слова),
         подпись — строчными, как у всех комнат (D-621); id комнаты, ключи хранилища и адрес sys.baby/build — прежние. */
      title: "Born",
      label: "born",
      i18n: {
        ru: { title: "Born", label: "born" },
        ee: { title: "Born", label: "born" }
      },
      color: "linear-gradient(160deg,#f0864f 0%,#e0663c 52%,#a63c1c 100%)",
      icon: ICON,
      size: { w: 980, h: 760 },
      deskPos: { x: 120, y: 120 },
      /* Язык меняется снаружи окна — витрина внутри обязана его догнать. */
      retranslate: true,
      render: render
    });
  }

  /* ── АВТООТКРЫТИЕ, И У НЕГО НАЗВАНО УСЛОВИЕ СНЯТИЯ ──────────────────────
   *
   * Основатель: «первое время, когда человек будет туда заходить, будет
   * автоматически открываться приложение build». Слова «первое время» — это
   * условие, а не оговорка вежливости. Условие, которое нигде не записано,
   * становится вечным по умолчанию: через полгода никто не вспомнит, что
   * автооткрытие было временным, и оно останется навсегда — как остаётся
   * всякая временная мера, у которой не назван день окончания.
   *
   * Поэтому условие названо здесь и проверяется машиной, а не памятью:
   * автооткрытие держится, ПОКА в системе нет ни одного пользовательского
   * приложения, которым человек действительно пользовался. Как только в
   * хранилище появляется след настоящей работы — своя смета, свой шаблон,
   * свой файл, — система перестаёт открывать нашу витрину первой, потому что
   * у человека появилось своё дело. Это и есть день, когда «первое время»
   * кончилось, и узнаётся он не спором, а фактом.
   *
   * Закрытое окно не открывается заново в том же посещении: человек, закрывший
   * витрину, сказал этим всё, что нужно.
   */

  /* ── ХРАНИЛИЩЕ ЧЕРЕЗ СВОЙ ЯЩИК · D-242 ──────────────────────────────────
     Ящик спрашивается, а не запоминается: комната объявляется раньше, чем
     поднимается ядро прав. Что комнате можно — объявлено в registerApp
     ниже и охраняется tools/room-rights-check.mjs. */
  function box() {
    return window.sbRights
      ? window.sbRights.box("build")
      : { get: function () { return null; }, set: function () { return false; },
          remove: function () { return false; }, flush: function () { } };
  }

  function personHasOwnWork() {
    try {
      for (var i = 0; i < USED_KEYS.length; i++) {
        var v = box().get(USED_KEYS[i]);
        if (v && String(v).length > 4 && v !== "[]" && v !== "{}") return true;
      }
    } catch (e) { /* хранилище закрыто — считаем, что своего дела ещё нет */ }
    return false;
  }
  /* D-615 (основатель 03.11.2026): build НИКОГДА не открывается сам в начале — ни при первом входе, ни после двери.
     Прежнее автооткрытие (пока у человека нет своего дела) снято; personHasOwnWork остаётся для витрины. */
  window.sbBuildAutoOpenStillOn = function () { return false; };

  if (window.sbBuildAutoOpenStillOn()) document.addEventListener("sysbaby:desktop-ready", function () {
    if (!window.sbBuildAutoOpenStillOn()) return;
    /* Пришедший по ссылке «Передать» пришёл за переданным, а не за нашей
       витриной: окно build вставало ПОВЕРХ присланного, и человек за дверью
       своего замка видел не то, ради чего открыл ссылку (D-279). */
    if (/^#t=/.test(location.hash || "")) return;
    /* В КОВЧЕГЕ (D-314) витрины нет — она на сайте. Окно, которое встало бы
       первым, сказало бы только это, и встало бы поверх Ковчега, который
       спрашивает слово от вещей человека. */
    if (window.SB_ARK) return;
    var open = function () {
      try {
        if (box().get(CLOSED_KEY) === "1") return;
      } catch (e) { /* сессия закрыта — открываем */ }
      if (!window.sbBuildAutoOpenStillOn()) return;
      if (window.sbOpenApp) window.sbOpenApp("build");
    };
    /* ── ТИШИНА У ДВЕРИ (D-584) ───────────────────────────────────────────
       Пока стоит дверь, окно не встаёт и не забирает фокус у поля слова:
       заперто и не открыто — ждём открытия мира; свежая дверь (D-588) или
       дверь на экране — ждём её ухода. Охраняется tools/door-silence-check.mjs. */
    var V = window.sbVault;
    if (V && V.isLocked && V.isLocked() && V.isOpen && !V.isOpen()) {
      var waited = false;
      var wait = function (e) { if (waited || !e || !e.open) return; waited = true; open(); };
      if (window.sbBus && window.sbBus.on) window.sbBus.on("vault:change", wait);
      return;
    }
    if (window.__sbOpenDoor === true || document.getElementById("sbVaultGate")) {
      document.addEventListener("sysbaby:door-gone", open, { once: true });
      return;
    }
    open();
  }, { once: true });

  /* Просьба витрины свернуть окно. Проверяется ПРОИСХОЖДЕНИЕ сообщения: окно
     показывает наш собственный документ с того же адреса, и слушать чужие
     страницы система не должна. */
  window.addEventListener("message", function (ev) {
    if (ev.origin !== location.origin) return;
    if (!ev.data || ev.data.sysbaby !== "minimize-build") return;
    if (window.sbMinimizeWindow) window.sbMinimizeWindow("build");
  });

  if (window.sbBus && typeof window.sbBus.on === "function") {
    window.sbBus.on("window:closed", function (e) {
      if (e && e.id === "build") {
        try { box().set(CLOSED_KEY, "1"); } catch (err) { /* не страшно */ }
      }
    });
  }
})();
