/* sys.baby OS — Settings («Настройки» / «Seaded»; своего бренда у окна нет, D-1686).
 *
 * Spec: os-apps.md section 7.
 * Settings never keeps its own flags: every control reads and writes the same
 * shell global the Control Center/topbar uses (one source of truth per
 * setting). Cloud sync is DROPPED — replaced by JSON export/import built on
 * the shell's export envelope (os-shell.md 1.5). No network of any kind.
 */
(function () {
  "use strict";

  var ICON = sbZnak("settings");

  var AUTHED_KEY = "sysbaby.authed";                 // raw localStorage

  var EXPORT_APP = "sysbaby-os";
  var EXPORT_VERSION = 1;

  /* Строки этого приложения живут в STRINGS ядра (core/topbar.js), а здесь
     стоят только ключи. Причина ровно одна: applyLang() и смена языка на
     лету видят ключ и не видят литерал. Ярлык раздела — labelKey, а не
     label, чтобы «Appearance» физически негде было написать. */
  var SECTIONS = [
    { id: "general", labelKey: "set.tab.general", icon: sbZnak("user") },
    /* «Знакомство» (D-835, архив «Дом — мой»; основатель 10.11, демо dom-moy-A
       сцена 6): что дом узнал о человеке, смена ответов, «пройти разговор
       заново», «на людях» и вид «времени на столе». Знание — у core/meet.js
       (sbAddr, sbMeet); раздел — только двери к нему. */
    { id: "meet", labelKey: "set.tab.meet", icon: sbZnak("people") },
    { id: "appearance", labelKey: "set.tab.appearance", icon: sbZnak("appearance") },
    { id: "sound", labelKey: "set.tab.sound", icon: sbZnak("sound") },
    { id: "desktop", labelKey: "set.tab.desktop", icon: sbZnak("desktop") },
    /* «Ключи и замок» (D-637): всё, что было под ключницей в окне «Аккаунт»
       и не относится к самим ключам, — имя в системе, замок целиком с
       самозапиранием, копии, уход и стирание. Узлы и разводку строит ядро
       (sbAccountDetails), раздел — только место. */
    { id: "account", labelKey: "set.tab.account", icon: sbZnak("keys") },
    { id: "privacy", labelKey: "set.tab.privacy", icon: sbZnak("shield") },
    { id: "advanced", labelKey: "set.tab.advanced", icon: sbZnak("sliders") },
    /* «Наружу» — не приложение, а раздел Настроек (D-723, основатель
       03–04.11, восстановлено 10.11): что и куда выходит из дома. Разметку
       строит сама комната (sbOutwardRender), раздел — только место. */
    { id: "outward", labelKey: "set.tab.outward", icon: sbZnak("outward") },
    /* «Проверка системы» (D-1738-SELF-CHECK, основатель 18.12.2026): модуль ядра core/selfcheck.js — один для обоих домов;
       os/index.html его не знает: раздел поднимает его сам (sbSelfCheckLoad) при первом открытии. */
    { id: "check", labelKey: "set.tab.check", icon: sbZnak("check") },
    /* «Скачать приложение» (D-1944, основатель 30.12.2026): отдельный пункт в обоих домах */
    { id: "app", labelKey: "set.tab.app", icon: sbZnak("download") },
    { id: "about", labelKey: "set.tab.about", icon: sbZnak("info") }
  ];
  /* Адрес поддержки ОС (D-356) — одно объявление: его берут и «О системе», и письмо со сводкой проверки. */
  var SUPPORT_DOOR = "door@sys.baby";
  /* Загрузчик модуля проверки — общий загрузчик ядра sbLazy (core/lazy.js, D-1824): тот же путь и та же метка, что у
     core/shell.js этой страницы. Уже есть (встроен) — просто отдаётся. Ошибка загрузки — честно, без тишины. */
  window.sbSelfCheckLoad = function (done) {
    if (window.sbSelfCheck) { done(window.sbSelfCheck); return; }
    if (typeof window.sbLazy !== "function") { done(null); return; }
    window.sbLazy("selfcheck", function () { done(window.sbSelfCheck || null); });
  };
  function mountCheck(host) {
    if (!host) return;
    window.sbSelfCheckLoad(function (S) {
      if (!S) { host.textContent = t("set.check.fail"); return; }
      /* Куда уйдёт сводка — по тому, что есть в доме: нить студии («Рядом», sbNearSend) или письмо в дверь. */
      S.mount(host, { studio: typeof window.sbNearSend === "function" ? window.sbNearSend : null, mail: typeof window.sbNearSend === "function" ? "" : SUPPORT_DOOR });
    });
  }

  /* -------------------------------------------------------------- helpers */

  function esc(value) {
    if (typeof window.escapeHtml === "function") return window.escapeHtml(value == null ? "" : String(value));
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function bodyOf(win) { return win && win.el ? win.el.querySelector(".window-body") : null; }

  /* Единственная дверь к строкам. Если ядро ещё не загрузилось, вернётся
     сам ключ — это видно глазом и чинится, а не молча пустеет. */
  function t(key, vars) { return typeof window.sbT === "function" ? window.sbT(key, vars) : key; }
  /* Имя другого приложения берётся у оболочки: подстановка «{mail}» обязана
     совпасть с тем, что написано под иконкой в доке. */
  function appName(id) { return typeof window.sbAppTitle === "function" ? window.sbAppTitle(id) : id; }

  /* ── ХРАНИЛИЩЕ ЧЕРЕЗ СВОЙ ЯЩИК · D-242 ──────────────────────────────────
     ЭТА КОМНАТА ОБЪЯВИЛА СЕБЯ ОБХОДЧИКОМ ВСЕГО ДИСКА (sweeps в registerApp),
     и объявление честное: она считает ключи, собирает и переносит профили,
     делает выгрузку и ввоз. Без обхода всего диска этого не сделать.
     Ящик ей поэтому ничего не запрещает — но право названо вслух, и закон
     tools/room-rights-check.mjs печатает имя обходчика КАЖДЫЙ ПРОГОН. Пока
     обходчик один, это устройство системы. Когда их станет двое, человек
     увидит это в тот же день, а не через год. */
  function box() {
    return window.sbRights
      ? window.sbRights.box("settings")
      : { get: function () { return null; }, set: function () { return false; },
          remove: function () { return false; }, flush: function () { } };
  }

  function dbGet(key) {
    try { return box().get(key); }
    catch (err) { console.error("[settings] read failed", err); return null; }
  }

  function dbSet(key, value) {
    var done = false;
    try { done = box().set(key, value); }
    catch (err) { console.error("[settings] write failed", err); done = false; }
    if (!done) toast(t("set.save.failTitle"), t("set.save.failBody"));
    return done;
  }

  function dbFlush() {
    try { if (window.sbDB && typeof window.sbDB.flushSync === "function") window.sbDB.flushSync(); }
    catch (err) { console.error("[settings] flush failed", err); }
  }

  function toast(title, text) {
    if (typeof window.showToast !== "function") return;
    try { window.showToast(title, text, ICON); } catch (err) { console.error("[settings] toast failed", err); }
  }

  function toggleState(key) {
    if (typeof window.sbGetControlToggle !== "function") return false;
    try { return !!window.sbGetControlToggle(key); } catch (err) { console.error("[settings] toggle read failed", err); return false; }
  }

  function setToggle(key, on) {
    if (typeof window.sbSetControlToggle !== "function") return;
    try { window.sbSetControlToggle(key, on); } catch (err) { console.error("[settings] toggle write failed", err); }
  }

  function rowMarkup(label, sub, control) {
    return '<div class="st-row">' +
      '<div class="st-row-text"><div class="st-row-label">' + label + "</div>" +
        (sub ? '<div class="st-row-sub">' + sub + "</div>" : "") + "</div>" +
      '<div class="st-row-control">' + control + "</div>" +
    "</div>";
  }

  /* ── У КАЖДОЙ РУЧКИ ЕСТЬ ИМЯ (D-321) ────────────────────────────────────
     Переключатель, поле и список строки называются подписью своей строки:
     VoiceOver на iPad читает «Системный звук, переключатель, включено», а не
     безымянное «переключатель, включено», за которым человек не знает, что
     включает. Ручка со своими словами («Открыть замок») держит свои.
     Охраняется tools/every-control-named-check.mjs. */
  var rowSeq = 0;
  function nameRowControls(host) {
    host.querySelectorAll(".st-row").forEach(function (row) {
      var label = row.querySelector(".st-row-label");
      if (!label) return;
      if (!label.id) label.id = "stRowLabel" + (++rowSeq);
      row.querySelectorAll(".st-row-control button, .st-row-control input, .st-row-control select, .st-row-control textarea").forEach(function (c) {
        if (c.hasAttribute("aria-label") || c.hasAttribute("aria-labelledby")) return;
        /* слова тумблера «да · нет» спрятаны от чтеца (aria-hidden) — имя ему даёт строка */
        if (c.tagName === "BUTTON" && c.getAttribute("role") !== "switch" && String(c.textContent || "").trim()) return;
        c.setAttribute("aria-labelledby", label.id);
      });
    });
  }

  function switchMarkup(key) {
    var on = toggleState(key);
    return '<button type="button" class="st-switch' + (on ? " on" : "") + '" role="switch" aria-checked="' + (on ? "true" : "false") + '" data-toggle="' + esc(key) + '">' + switchWords() + "</button>";
  }
  /* Тумблер — пара слов «да · нет» в кромке света (Чистота Б, D-840-WORDS-SWITCHES):
     кнопка, её роль и aria-checked прежние; выбранное слово горит. */
  function showDateNow() { return !!(window.sbClockShowDate && window.sbClockShowDate()); }
  function switchWords() {
    return '<span class="st-sw-yes" aria-hidden="true">' + esc(t("set.switch.on")) + '</span><span class="st-sw-no" aria-hidden="true">' + esc(t("set.switch.off")) + "</span>";
  }

  /* ------------------------------------------------------------- sections */

  function currentLang() {
    if (typeof window.sbLang === "function") {
      try { return window.sbLang() || "en"; } catch (err) { console.error("[settings] lang read failed", err); }
    }
    return "en";
  }

  /* Касательный ввод: нет мыши-указателя или стоит отметка касания ядра. */
  function touchInput() {
    var r = document.documentElement;
    if (r.getAttribute("data-input") === "touch" || r.classList.contains("is-touch")) return true;
    return !!(window.matchMedia && window.matchMedia("(any-pointer: coarse)").matches && !window.matchMedia("(pointer: fine)").matches);
  }

  function generalMarkup() {
    /* Пустое имя — пустое поле, а «гость» на языке человека — подсказкой поля
       (D-1000-NAME-FIELD-HONEST): в поле не стоит слово, которое человек не набирал. */
    var name = "", guestPh = "";
    if (typeof window.sbGetUsername === "function") {
      try { name = window.sbGetUsername() || ""; } catch (err) { console.error("[settings] username read failed", err); }
    }
    if (typeof window.sbGuestWord === "function") {
      guestPh = window.sbGuestWord();
      if (name === guestPh && typeof window.sbUsernameStored === "function" && !window.sbUsernameStored()) name = "";
    }
    var langNow = currentLang();
    /* Языки — один вид везде (обход п.19): «eesti · english · русский», строчными,
       каждое имя на своём языке, порядок как в шапке. Выбор — словами со светом;
       сам список остаётся в разметке (его читают законы) и получает значение. */
    var langs = [{ code: "ee", label: "eesti" }, { code: "en", label: "english" }, { code: "ru", label: "русский" }];
    var options = langs.map(function (l) {
      return '<option value="' + esc(l.code) + '"' + (l.code === langNow ? " selected" : "") + ">" + esc(l.label) + "</option>";
    }).join("");
    var words = langs.map(function (l) {
      var on = l.code === langNow;
      return '<button type="button" class="st-seg' + (on ? " active" : "") + '" data-lang-pick="' + esc(l.code) + '" lang="' + (l.code === "ee" ? "et" : l.code) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(l.label) + "</button>";
    }).join("");
    return '<h2 class="st-title">' + esc(t("set.tab.general")) + "</h2>" +
      installRow() +
      rowMarkup(esc(t("set.general.identity")),
        /* «Письма» ушли в Разговор (tekst.md п.10): подпись больше не перечисляет комнаты. */
        esc(t("set.general.identitySub")),
        '<span class="st-username"><input type="text" id="stUsername" maxlength="24" spellcheck="false" autocomplete="off" placeholder="' + esc(guestPh) + '" value="' + esc(name) + '">' +
          '<span class="st-saved" id="stUsernameSaved">' + esc(t("set.general.saved")) + "</span></span>") +
      rowMarkup(esc(t("set.general.language")), esc(t("set.general.languageSub")),
        /* Имена языков — каждое на своём языке, по всеобщему обычаю: человек,
           не читающий по-русски, ищет слово «English», а не «Английский».
           Это единственное место, где кириллица на английском экране
           законна, и оно объявлено вне языка (D-253). */
        '<span class="st-segment" role="group" aria-label="' + esc(t("set.general.language")) + '" data-sb-nolang>' + words + "</span>" +
        '<select class="st-select st-select-quiet" id="stLang" data-sb-nolang tabindex="-1" aria-hidden="true">' + options + "</select>") +
      /* Клавиш на касании нет — и обещания клавиш тоже (Чистота Б, п.6). */
      '<div class="st-note"><p>' + esc(t(touchInput() ? "set.general.noteTouch" : "set.general.note")) + "</p></div>";
  }

  /* ── РЯД КРАСОК СНЯТ ЦЕЛИКОМ (D-141) ───────────────────────────────────
     Основатель: «убрать accent color и сделать их частью wallpapers (они
     должны меняться в зависимости от выбранной темы)». Здесь стояли
     accentSwatches() и currentAccent() — две двери к отдельному выбору
     цвета. Дверей больше нет: цвет приходит от комнаты, и выбор комнаты
     ниже — единственный выбор цвета в системе. Читатели сняты вместе с
     рядом, иначе приложение продолжало бы звать из ядра то, чего там нет. */

  function controlSide() {
    if (typeof window.sbGetControlSide !== "function") return "left";
    try { return window.sbGetControlSide(); } catch (err) { console.error("[settings] side read failed", err); return "left"; }
  }

  function wallpaperMoods() {
    var moods = window.sbWallpaperMoods;
    return Array.isArray(moods) ? moods : [];
  }

  function currentMood() {
    if (typeof window.sbGetWallpaperMood !== "function") return "";
    try { return window.sbGetWallpaperMood() || ""; } catch (err) { console.error("[settings] mood read failed", err); return ""; }
  }

  /* ── РЯД «СВЕТ» ВЕРНУЛСЯ · решение D-326 ────────────────────────────────
     Его сняли (D-168), когда выбирать было не из чего: одна нажатая кнопка
     «Dark» — вид выбора без выбора. Условие возврата стояло здесь же:
     «перевод всех приложений на токены плюс закон, меряющий контраст в обеих
     темах на каждом экране». Выполнено: tools/paint-tokens-check.mjs и
     tools/light-contrast-check.mjs. Кнопки — из объявления системы
     (sbThemes), имена — словами системы на языке человека. В инкогнито
     комната всегда тёмная, и вместо переключателя сказано почему.
     Охраняется tools/theme-choice-check.mjs и tools/one-choice-check.mjs. */
  function themeRowMarkup() {
    var themes = typeof window.sbThemes === "function" ? window.sbThemes() : [];
    if (window.sbIncognitoActive) {
      return rowMarkup(esc(t("set.appearance.theme")), esc(t("set.appearance.themeIncog")),
        '<span class="st-muted" id="stThemeRow">' + esc(t("theme.dark")) + "</span>");
    }
    if (themes.length < 2) return "";
    var now = typeof window.sbGetTheme === "function" ? window.sbGetTheme() : themes[0];
    var seg = themes.map(function (id) {
      var on = id === now;
      return '<button type="button" class="st-seg' + (on ? " active" : "") + '" data-theme="' + esc(id) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(t("theme." + id)) + "</button>";
    }).join("");
    return rowMarkup(esc(t("set.appearance.theme")), esc(t("set.appearance.themeSub")),
      '<span class="st-segment" id="stThemeRow">' + seg + "</span>");
  }

  /* ── ВИД ПУЛЬТА · D-742 (основатель 11.11.2026, «ПУЛЬТ в H3c») ─────────
     «Крупные числа» — по умолчанию, «Световод» (жила, D-619) — по выбору.
     Знание одно — sbGetPultView на ядре; здесь только дверь к нему.
     Охраняется tools/pult-krupno-check.mjs. */
  function pultRowMarkup() {
    if (typeof window.sbGetPultView !== "function") return "";
    var now = window.sbGetPultView();
    var seg = [["krupno", t("set.appearance.pult.krupno")], ["svetovod", t("set.appearance.pult.svetovod")]].map(function (p) {
      var id = p[0], on = id === now;
      return '<button type="button" class="st-seg' + (on ? " active" : "") + '" data-pult-view="' + id + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(p[1]) + "</button>";
    }).join("");
    return rowMarkup(esc(t("set.appearance.pult")), esc(t("set.appearance.pultSub")),
      '<span class="st-segment" id="stPultRow" role="group" aria-label="' + esc(t("set.appearance.pult")) + '">' + seg + "</span>");
  }

  function appearanceMarkup() {
    /* РЯДА КРАСОК ЗДЕСЬ БОЛЬШЕ НЕТ (D-141). Шов приходит от обоев: выбор
       комнаты и есть выбор цвета. Пока выборов было два, они могли встать в
       ссору — и вставали. */

    var moods = wallpaperMoods();
    var mood = currentMood();
    var moodChips = moods.map(function (m) {
      /* Имена настроений обоев уже переведены в ядре (ключи mood.*) — тот же
         список показывает Центр управления. Приложение берёт их оттуда, а не
         печатает английское m.name, иначе два места назвали бы одно разными
         словами. Выбор обоев теперь — единственный выбор цвета в системе:
         шов приходит отсюда же (D-141). */
      /* светлый режим — имена двойников эталона Светлицы (D-1323): Светлица, Зенит, Берег, Лазурь */
      var lightK = (window.sbGetTheme ? window.sbGetTheme() : document.documentElement.getAttribute("data-theme")) === "light" ? "mood.light." + m.id : "";   /* выбранная тема, а не атрибут: ставни надевают её кадром позже */
      var moodName = lightK && t(lightK) !== lightK ? t(lightK) : t("mood." + m.id);
      if (moodName === "mood." + m.id) moodName = m.name || m.label || m.id;
      /* Суточное настроение помечено тем же знаком, что и суточная краска:
         дуга, обошедшая круг. Человек, однажды узнавший этот знак на шве,
         узнаёт его и здесь — и не читает второго пояснения. И оно светится
         цветом ТЕКУЩЕГО часа: среди пяти ровных чипов один живой. */
      /* Плашки тем — нейтральные, как сегменты «Синтеза» (D-634, основатель
         09.11.2026: разноцветные «выглядят несерьёзно»): свет своего часа
         живая тема на плашке больше не несёт, знак суточной остаётся. */
      var live = "";
      var mk = m.session ? " is-session" : (m.drift ? " is-drift" : "");
      return '<button type="button" class="st-chip' + (m.id === mood ? " active" : "") + mk + '" data-mood="' + esc(m.id) + '"' + live + ">" + esc(moodName) + "</button>";
    }).join("");

    var brightness = typeof window.sbGetBrightness === "function" ? window.sbGetBrightness() : 100;

    /* Светлая тема снималась дважды — 12.08 и 27.08 (D-168): 313, а к
       сентябрю 665 голых цветов знали одну тёмную комнату, и светлая давала
       белый текст на белом. Условие возврата было записано здесь: «перевод
       всех приложений на токены плюс закон, меряющий контраст в обеих темах
       на каждом экране». 27.09.2026 оно выполнено (D-322, D-323): комнаты
       говорят словами словаря, Светлица объявлена в ядре, а контраст каждой
       надписи в обеих темах меряет закон. Ряд «Свет» стоит первым. */
    return '<h2 class="st-title">' + esc(t("set.tab.appearance")) + "</h2>" +
      themeRowMarkup() +
      /* Ряд «Тема» из одной кнопки был снят по слову основателя (D-168):
         выбор из одного — не выбор, а его вид. Вернулся рядом «Свет», когда
         выбирать стало из чего (D-326, themeRowMarkup выше). */
      rowMarkup(esc(t("set.appearance.mood")),
        esc(t("set.appearance.moodSub")),
        /* st-chips-wide (D-302): у настроений плашек больше, чем входит в одну
           строку карточки на планшете и даже на столе, — они переносятся под
           описание, слева направо, а не уезжают за правую кромку. */
        '<span class="st-chips st-chips-wide">' + (moodChips || '<span class="st-muted">' + esc(t("set.appearance.moodNone")) + "</span>") + "</span>") +
      pultRowMarkup() +
      rowMarkup(esc(t("set.appearance.brightness")), esc(t("set.appearance.brightnessSub")),
        /* Ползунок собственной постройки (D-162): здесь только место под него,
           узлы строит sbSlider при разводке — родного поля в системе больше нет. */
        '<span class="st-range-host" id="stBrightness" data-range="brightness" data-value="' + brightness + '"></span>') +
      /* Сторона кнопок окон (D-153): основатель просил переключатель в панели
         управления, а паритет требует, чтобы всё, что умеет панель, умели и
         Настройки. Один и тот же выбор, две двери — но знание одно, на документе. */
      rowMarkup(esc(t("set.appearance.controls")), esc(t("set.appearance.controlsSub")),
        '<span class="st-segment">' +
          '<button type="button" class="st-seg' + (controlSide() === "left" ? " active" : "") + '" data-side="left">' + esc(t("cc.controls.left")) + "</button>" +
          '<button type="button" class="st-seg' + (controlSide() === "right" ? " active" : "") + '" data-side="right">' + esc(t("cc.controls.right")) + "</button>" +
        "</span>") +
      /* 48 (раунд 17): «показывать дату» в панели — тот же выбор, что в листе дня (topbar.js sbSetClockShowDate). */
      (window.sbSetClockShowDate ? rowMarkup(esc(t("set.appearance.showDate")), esc(t("set.appearance.showDateSub")),
        '<span class="st-segment">' +
          '<button type="button" class="st-seg' + (showDateNow() ? " active" : "") + '" data-show-date="1">' + esc(t("set.switch.on")) + "</button>" +
          '<button type="button" class="st-seg' + (showDateNow() ? "" : " active") + '" data-show-date="0">' + esc(t("set.switch.off")) + "</button>" +
        "</span>") : "") +
      /* Полный экран (D-163): та же дверь, что и в быстрой панели. Кнопка
         рисуется только там, где полный экран вообще существует. */
      (typeof window.sbFullscreenSupported === "function" && window.sbFullscreenSupported()
        ? rowMarkup(esc(t("set.appearance.fullscreen")), esc(t("set.appearance.fullscreenSub")),
            '<button type="button" class="st-btn" id="stFullscreen" aria-pressed="' +
            (window.sbIsFullscreen && window.sbIsFullscreen() ? "true" : "false") + '">' +
            esc(window.sbIsFullscreen && window.sbIsFullscreen() ? t("set.appearance.fullscreenOff") : t("set.appearance.fullscreenOn")) +
            "</button>")
        : "") +
      rowMarkup(esc(t("set.appearance.turbo")), esc(t("set.appearance.turboSub")), switchMarkup("motion")) +
      rowMarkup(esc(t("set.appearance.transparency")), esc(t("set.appearance.transparencySub")), switchMarkup("transparency"));
  }

  function soundMarkup() {
    var volume = typeof window.sbGetNotifVolume === "function"
      ? Math.round(window.sbGetNotifVolume() * 100)
      : 60;
    return '<h2 class="st-title">' + esc(t("set.tab.sound")) + "</h2>" +
      rowMarkup(esc(t("set.sound.system")), esc(t("set.sound.systemSub")), switchMarkup("sound")) +
      rowMarkup(esc(t("set.sound.volume")), esc(t("set.sound.volumeSub")),
        '<span class="st-range-host" id="stVolume" data-range="volume" data-value="' + volume + '"></span>') +
      rowMarkup(esc(t("set.sound.dnd")), esc(t("set.sound.dndSub")), switchMarkup("dnd")) +
      /* Голос системы можно выключить совсем (D-1441): тихие фразы уходят в колокольчик, вопросы и важное остаются. */
      rowMarkup(esc(t("set.voiceOff")), esc(t("set.voiceOffSub")), switchMarkup("voiceOff")) +
      /* Шёпот: имя собеседника в голосе — только по руке человека, выключено с рождения (D-1414). */
      (window.sbShepotRoom ? rowMarkup(esc(t("sh.set.name")), esc(t("sh.set.nameSub")), switchMarkup("shepotName")) : "");
  }

  function desktopMarkup() {
    return '<h2 class="st-title">' + esc(t("set.tab.desktop")) + "</h2>" +
      rowMarkup(esc(t("set.desktop.autohide")), esc(t("set.desktop.autohideSub")), switchMarkup("autohide")) +
      /* Единственный выключатель системы, за которым стоит выход наружу
         (D-198, слой 3). Он выключен по умолчанию, и подпись рядом говорит
         ровно это, а не «улучшить уведомления». */
      rowMarkup(esc(t("set.desktop.wake")), esc(t("set.desktop.wakeSub")), switchMarkup("wakeOutside")) +
      deskHelpMarkup() +
      desksMarkup();
      /* «Выровнять виджеты» снята (обход п.68): виджетов на столе нет — строка
         обещала то, чего не бывает. Вернётся вместе с виджетами. */
  }

  /* ПОДСКАЗКА, КЛАВИШИ, РАСКЛАДКИ ОКОН — ИЗ ПУЛЬТА СЮДА (вариант «Б», D-1500-PULT-B, основатель 30.11.2026: «я тоже за Б»).
     Под «другое ›» пульта — ровно утверждённое 2a; то, что стояло ниже черты, не потеряно: три тихие строки здесь.
     «подсказка» — кнопка «сказать» (data-tip-now; разводка и знание — у core/topbar.js), строки нет, когда сказать нечего
     (window.sbTipsLeft — та же отставка лампочки, молча). «клавиши» и «раскладки окон» открывают те же панели ядра
     (sbPanels), что открывал пульт; клавиши по-прежнему и по «?», и из меню стола. Диагностика — в «дополнительно»,
     кнопки окон — в «оформлении». Охраняется tools/pult-b-check.mjs. */
  function deskHelpMarkup() {
    var tipLeft = typeof window.sbTipsLeft === "function" ? !!window.sbTipsLeft() : false;
    return (tipLeft ? rowMarkup(esc(t("cc.tip")), esc(t("set.desktop.tipSub")),
        '<button type="button" class="st-btn" id="stTip" data-tip-now>' + esc(t("set.desktop.tipBtn")) + "</button>") : "") +
      rowMarkup(esc(t("cc.shortcuts")), esc(t("set.desktop.keysSub")),
        '<button type="button" class="st-btn" id="stShortcuts" data-st-panel="sbShortcutsOverlay">' + esc(t("set.desktop.open")) + "</button>") +
      rowMarkup(esc(t("cc.layouts")), esc(t("set.desktop.layoutsSub")),
        '<button type="button" class="st-btn" id="stLayouts" data-st-panel="sbLayoutsOverlay">' + esc(t("set.desktop.open")) + "</button>");
  }

  /* СТОЛЫ (D-1358, основатель 23.11.2026): список столов — перейти, переименовать, порядок, «новый стол»;
     те же действия, что у звезды шкалы, в «+» и в пульте (core/desks.js). «Убрать» — следующим шагом. */
  function desksMarkup() {
    var D = window.sbDesks; if (!D || !D.list) return "";
    var W = D.words, b = function (act, i, word, on) { return on ? '<button type="button" class="st-btn" data-desk-act="' + act + '" data-desk="' + i + '">' + esc(word) + "</button>" : ""; };
    return '<h3 class="st-subtitle">' + esc(W("desks.list")) + "</h3>" +
      D.list().map(function (d) {
        return rowMarkup(esc(d.name), d.tools ? esc(W("desks.listSub2")) : "",
          '<span class="st-desk-acts">' + b("go", d.i, W("desks.go"), !d.cur) + b("rename", d.i, W("desks.rename"), d.rename) + b("up", d.i, W("desks.up"), d.up) + b("down", d.i, W("desks.down"), d.down) + b("remove", d.i, W("desks.remove"), d.remove) + "</span>");
      }).join("") +
      rowMarkup(esc(W(D.full() ? "desks.full" : "desks.new")), "", '<button type="button" class="st-btn primary" data-desk-act="new" data-desk="-1" aria-label="' + esc(W("desks.new")) + '"' + (D.full() ? " disabled" : "") + ">+</button>") +
      /* стол инструментов в Эхо — вернуть отсюда (основатель 25.11.2026) */
      (D.toolsGone && D.toolsGone() ? rowMarkup(esc(W("desks.toolsBack")), "", '<button type="button" class="st-btn" data-desk-act="toolsBack" data-desk="-1">' + esc(W("desks.toolsBack")) + "</button>") : "") +
      /* «скрыть шкалу столов» (основатель 25.11.2026): никто не видит, что столов больше одного */
      (D.gaugeHidden ? rowMarkup(esc(W("desks.hideGauge")), esc(W("desks.hideGaugeSub")), '<button type="button" class="st-switch' + (D.gaugeHidden() ? " on" : "") + '" role="switch" aria-checked="' + (D.gaugeHidden() ? "true" : "false") + '" data-desk-act="gauge" data-desk="-1">' + switchWords() + "</button>") : "");
  }

  function profilesApi() { return window.sbProfiles || null; }

  /* «Скачать приложение»: та же карточка, что при первом входе, и пути для каждого устройства (core/install.js). */
  function appMarkup() {
    var I = window.sbInstall;
    if (!I || !I.face) return "";
    var st = I.state();
    return '<h2 class="st-title">' + esc(t("set.tab.app")) + '</h2><div class="of-in" id="stApp">' + I.face(st === "installed" ? "done" : I.platform() === "ios" ? "steps" : "go") + "</div>" +
      '<div class="of-ways"><div><b>Android</b><span>' + esc(t("set.app.android")) + "</span></div><div><b>iPhone, iPad</b><span>" + esc(t("set.app.ios")) + "</span></div><div><b>" + esc(t("set.app.pc")) + "</b><span>" + esc(t("set.app.pcSub")) + "</span></div></div>";
  }
  function wireApp(host) {
    var box = host.querySelector("#stApp"), I = window.sbInstall;
    if (!box) return;
    I.sheet(function () { box.classList.add("on"); });
    box.querySelectorAll('[data-of="no"]').forEach(function (b) { b.remove(); });
    if (I.state() === "installed") return;
    box.addEventListener("click", function (ev) { if (ev.target.closest('[data-of="go"]')) I.go(); });
  }

  /* Поставить систему на экран (D-293). Слова — у модуля install.js: у
     него одного знание, какой браузер что умеет. */
  function installRow() {
    var I = window.sbInstall;
    if (!I) return "";
    var here = I.state() === "installed";
    return rowMarkup(esc(I.t("row")), esc(I.t("rowSub")),
      '<button type="button" class="st-btn' + (here ? "" : " primary") + '" id="stInstall"' + (here ? " disabled" : "") + ">" + esc(here ? I.t("here") : I.t("go")) + "</button>");
  }

  /* Счёт ответов на вопрос эстафеты (D-289) — виден тому, чей он. */
  function batonCounts() {
    var c = null;
    try { c = window.sbBaton && window.sbBaton.counts ? window.sbBaton.counts() : null; } catch (err) { console.error("[settings] baton counts failed", err); }
    if (!c || !(c.go + c.release + c.later)) return "";
    return " " + esc(t("set.privacy.batonCounts", { go: c.go, release: c.release, later: c.later }));
  }

  /* Память последних 200 шагов (core/timeline.js) выключается и включается словом — только в personal home (основатель 19.12.2026). */
  function stepsRowMarkup() {
    if (!window.sbSteps || window.SB_EDITION || window.sbIncognitoActive) return "";
    var on = toggleState("steps");
    return rowMarkup(esc(t("set.privacy.steps")), esc(t("set.privacy.stepsSub")),
      '<button type="button" class="st-switch' + (on ? " on" : "") + '" role="switch" aria-checked="' + (on ? "true" : "false") + '" id="stSteps">' + switchWords() + "</button>");
  }
  function wireSteps(win, host) {
    var btn = host.querySelector("#stSteps");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var on = toggleState("steps");
      var ask = on ? window.sbAskIrreversible({ question: t("set.privacy.stepsAsk"), ok: t("set.privacy.stepsOff") }) : window.sbAskPresence();
      ask.then(function (yes) { if (yes) window.sbSteps.keep(!on); render(win); }, function (err) { console.error("[settings] steps switch failed", err); });
    });
  }

  /* Журнал трения (D-294): выключен по умолчанию. Всё, что он знает, видно
     здесь же — числа и предложения; слова — у модуля friction.js. */
  function frictionMarkup() {
    var F = window.sbFriction;
    if (!F) return "";
    var L = null, offers = [];
    try { L = F.ledger(); offers = F.offers(); } catch (err) { console.error("[settings] friction read failed", err); }
    var sub = esc(F.t("rowSub")) + (L ? " " + esc(F.t("counts", { opens: L.opens, quick: L.quick })) : "");
    var html = rowMarkup(esc(F.t("row")), sub,
      (L ? '<button type="button" class="st-btn" id="stFrictionErase">' + esc(F.t("erase")) + "</button> " : "") + switchMarkup("friction"));
    offers.forEach(function (o) {
      html += '<div class="st-card st-friction" data-friction-offer="' + esc(o.id) + '" data-kind="' + esc(o.kind) + '">' +
        "<p>" + esc(o.text) + "</p>" +
        '<p><button type="button" class="st-btn primary" data-friction-yes="' + esc(o.id) + '">' + esc(F.t("accept")) + "</button> " +
        '<button type="button" class="st-btn" data-friction-no="' + esc(o.id) + '">' + esc(F.t("decline")) + "</button></p></div>";
    });
    return html;
  }

  /* Живучесть (D-299): где живёт система и что пропадёт вместе с этим
     устройством. Слова и знание — у модуля survival.js; здесь только лист. */
  function survivalMarkup() {
    var S = window.sbSurvival;
    if (!S) return "";
    var r = null;
    try { r = S.lines(); } catch (err) { console.error("[settings] survival read failed", err); return ""; }
    return '<div class="st-card st-survival" id="stSurvival">' +
      "<h3>" + esc(S.t("title")) + "</h3>" +
      r.lines.map(function (l) { return '<p class="st-sv" data-sv="' + esc(l[0]) + '">' + esc(l[1]) + "</p>"; }).join("") +
      '<p class="st-sv-bottom">' + esc(r.bottom) + "</p>" +
      (r.canAsk ? '<p><button type="button" class="st-btn" id="stSurvivalAsk">' + esc(S.t("persistAsk")) + "</button></p>" : "") +
      "</div>";
  }

  /* ── ЗАМОК И КОПИИ ВИДНЫ ИЗ НАСТРОЕК (D-305) ─────────────────────────────
     Два самых важных параметра системы жили только в окне Учётной записи, и
     в Настройках их не было вовсе. Строка здесь ГОВОРИТ состояние, спрошенное
     у самой системы (sbVault, sbIdleLock, sbBackup), и ОТКРЫВАЕТ настоящее
     управление на нужном месте. Второго набора кнопок нет — иначе появилась
     бы вторая правда, которая однажды разойдётся с первой.
     Охраняется tools/settings-reach-check.mjs. */
  function whenOf(ts) {
    var l = window.sbLang ? window.sbLang() : "en";
    try { return new Date(ts).toLocaleString(l === "ee" ? "et" : l, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
    catch (err) { return new Date(ts).toISOString().slice(0, 16).replace("T", " "); }
  }
  function reachMarkup() {
    var V = window.sbVault, B = window.sbBackup;
    var can = false, locked = false, idle = 0;
    try { can = !!(V && V.available()); locked = can && V.isLocked(); } catch (err) { can = false; }
    try { idle = window.sbIdleLock ? Number(window.sbIdleLock.minutes()) || 0 : 0; } catch (err) { idle = 0; }
    var lockSub = !can ? t("set.privacy.lockCant")
      : !locked ? t("set.privacy.lockOff")
      : idle > 0 ? t("set.privacy.lockOnIdle", { n: idle }) : t("set.privacy.lockOnNoIdle");
    var copySub, copyCan = false, hasFolder = false, st = {};
    try { copyCan = !!(B && B.supported()); hasFolder = copyCan && B.hasFolder(); st = (B && B.state && B.state()) || {}; } catch (err) { copyCan = false; }
    if (!copyCan) copySub = esc(t("set.privacy.copiesCant"));
    else if (!hasFolder) copySub = esc(t("set.privacy.copiesNone"));
    else {
      /* Имя папки — данные человека, не строка интерфейса. */
      var fname = (B.folderName && B.folderName()) || st.dirName || "—";
      copySub = esc(t("set.privacy.copiesFolder", { name: "\u0000" })).replace("\u0000", '<span data-sb-userdata>' + esc(fname) + "</span>") + " " +
        esc(st.lastOk ? t("set.privacy.copiesLast", { when: whenOf(st.lastOk) }) : t("set.privacy.copiesNever"));
    }
    return '<div id="stLockRow">' + rowMarkup(esc(t("set.privacy.lock")), esc(lockSub),
        can ? '<button type="button" class="st-btn" id="stLockOpen">' + esc(t("set.privacy.lockOpen")) + "</button>" : "") + "</div>" +
      '<div id="stCopiesRow">' + rowMarkup(esc(t("set.privacy.copies")), copySub,
        '<button type="button" class="st-btn" id="stCopiesOpen">' + esc(t("set.privacy.copiesOpen")) + "</button>") + "</div>";
  }

  /* ── ДВЕРЬ НАСОВСЕМ (D-607) ───────────────────────────────────────────
     Основатель 04.11.2026: у ворот смотреть можно любую дверь, насовсем она
     меняется здесь. У двери по умолчанию — пометка «по умолчанию». Выбор
     другой двери один раз честно говорит цену: ворота будут встречать ею, и
     внимательный посторонний догадается, что за ней кто-то живёт. Запись
     одна — sysbaby.door, открытая (VAULT_NEVER); пишет её оболочка
     (событие sysbaby:door-choice — имени про двери на window нет,
     two-doors-check). У гостя выбора нет: его пространство не своё.
     Стережёт tools/door-switch-check.mjs. */
  function doorAsk(set) {
    var d = { set: set || "" };
    try { document.dispatchEvent(new CustomEvent("sysbaby:door-choice", { detail: d })); } catch (e) { /* нет событий — нет и выбора */ }
    if (!d.answered) return null;
    return { def: d.def, now: d.now, ok: d.ok === true, doors: function () { return d.doors; }, get: function () { return d.now; } };
  }
  function doorRowMarkup() {
    var D = doorAsk();
    if (!D) return "";
    /* Дверь одна — выбирать нечего: строки нет (D-739, Собор и Свет временно сняты). */
    if (D.doors().length < 2) return "";
    var now = D.get();
    if (window.sbIncognitoActive) {
      return rowMarkup(esc(t("set.privacy.door")), esc(t("set.privacy.doorSub")),
        '<span class="st-muted" id="stDoorRow">' + esc(t("lock.door." + now)) + "</span>");
    }
    var seg = [D.def].concat(D.doors().filter(function (n) { return n !== D.def; })).map(function (n) {
      var on = n === now;
      return '<button type="button" class="st-seg' + (on ? " active" : "") + '" data-door-pick="' + esc(n) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        esc(t("lock.door." + n)) + (n === D.def ? ' <span class="st-door-def">· ' + esc(t("set.door.default")) + "</span>" : "") + "</button>";
    }).join("");
    return rowMarkup(esc(t("set.privacy.door")), esc(t("set.privacy.doorSub")),
      '<span class="st-segment" id="stDoorRow" role="group" aria-label="' + esc(t("set.privacy.door")) + '">' + seg + "</span>") +
      '<div class="st-card st-door-warn" id="stDoorWarn" role="alertdialog" aria-labelledby="stDoorWarnText" hidden>' +
        '<p id="stDoorWarnText">' + esc(t("set.door.warn")) + "</p>" +
        '<div class="st-actions">' +
          '<button type="button" class="st-btn" id="stDoorAnyway">' + esc(t("set.door.anyway")) + "</button>" +
          '<button type="button" class="st-btn primary" id="stDoorKeep">' + esc(t("set.door.keep")) + "</button>" +
        "</div>" +
      "</div>";
  }

  function privacyMarkup() {
    var api = profilesApi();
    var currentProfileId = "local";
    if (api) {
      try {
        currentProfileId = typeof api.current === "function" ? api.current() : "local";
      } catch (err) { console.error("[settings] profiles read failed", err); }
    }
    /* ── ЧУЖИХ СИСТЕМ ОТСЮДА НЕ ВИДНО (D-306) ───────────────────────────
       Прежде здесь стоял список всех профилей устройства по именам — с
       кнопкой, которая входила в любой из них без пароля, и крестиком,
       который удалял чужой. Основатель: «посторонний даже не мог подозревать
       существует ли вообще аккаунт». Теперь строка говорит правду о том, как
       открыть другую систему: выйти к двери и назвать её имя и пароль. */
    var signedIn = currentProfileId !== "local" && window.sbGetUsername ? window.sbGetUsername() : t("set.privacy.guest");

    /* Почта аккаунта — данные посетителя: data-sb-userdata говорит закону
       покрытия, что эту строку переводить нечем и не нужно. */
    return '<h2 class="st-title">' + esc(t("set.tab.privacy")) + "</h2>" +
      rowMarkup(esc(t("set.privacy.signedIn")), '<span data-sb-userdata>' + esc(signedIn) + "</span>",
        '<button type="button" class="st-btn danger" id="stSignOut">' + esc(t("set.privacy.signOut")) + "</button>") +
      reachMarkup() +
      doorRowMarkup() +
      rowMarkup(esc(t("set.privacy.profiles")),
        esc(t("set.privacy.profilesSub")),
        '<button type="button" class="st-btn" id="stToDoor">' + esc(t("set.privacy.toDoor")) + "</button>") +
      /* Эстафета (D-286): что хранится, где и как забыть — в одной строке. */
      rowMarkup(esc(t("set.privacy.baton")), esc(t("set.privacy.batonSub")) + batonCounts(),
        (window.sbBaton && (window.sbBaton.peek() || batonCounts()) ? '<button type="button" class="st-btn" id="stBatonForget">' + esc(t("set.privacy.batonForget")) + "</button> " : "") +
        switchMarkup("baton")) +
      stepsRowMarkup() +
      frictionMarkup() +
      rowMarkup(esc(t("set.privacy.storage")), "", '<span class="st-value" id="stStorage">' + esc(t("set.storage.measuring")) + "</span>") +
      rowMarkup(esc(t("set.privacy.clear")), esc(t("set.privacy.clearSub")),
        '<button type="button" class="st-btn danger" id="stClearAll">' + esc(t("set.privacy.clearBtn")) + "</button>") +
      survivalMarkup() +
      '<div class="st-card">' +
        "<h3>" + esc(t("set.privacy.leavesTitle")) + "</h3>" +
        "<p>" + esc(t("set.privacy.leavesBody")) + "</p>" +
      "</div>" +
      '<div class="st-card">' +
        "<h3>" + esc(t("set.privacy.backupTitle")) + "</h3>" +
        "<p>" + esc(t("set.privacy.backupBody")) + "</p>" +
        '<div class="st-actions">' +
          '<button type="button" class="st-btn" id="stExport">' + esc(t("set.privacy.export")) + "</button>" +
          '<button type="button" class="st-btn" id="stImport">' + esc(t("set.privacy.import")) + "</button>" +
          '<input type="file" id="stImportFile" accept="application/json,.json" hidden>' +
        "</div>" +
      "</div>" +
      '<div class="st-note"><p>' + esc(t("set.privacy.note")) + "</p></div>";
  }

  function advancedMarkup() {
    return '<h2 class="st-title">' + esc(t("set.tab.advanced")) + "</h2>" +
      rowMarkup(esc(t("set.advanced.diag")), esc(t("set.advanced.diagSub")),
        '<button type="button" class="st-btn" id="stDiag">' + esc(t("set.advanced.diagBtn")) + "</button>") +
      rowMarkup(esc(t("set.advanced.reset")), esc(t("set.advanced.resetSub")),
        '<button type="button" class="st-btn" id="stResetAppearance">' + esc(t("set.advanced.resetBtn")) + "</button>");
  }

  /* About tells the truth. It used to wear invented hardware — "Automation
     Core X1", "64 GB Focus", a fake serial — a costume borrowed from real
     operating systems. A studio whose whole pitch is honesty cannot keep a
     joke spec sheet one click away from its prices: every line below is
     either measured live or verifiable by reading the page source. */
  /* «ВЕРСИИ» (основатель 30.11.2026): сколько выпущено и что изменилось в каждой — список, новые сверху; строка версии
     раскрывается в 3–6 строк. Данные — core/versions.js (три языка). ОТКАТ: снять вызов и эту функцию. */
  /* ВОЗРАСТ ВАШЕГО ДОМА (основатель 30.11.2026). День рождения дома живёт ТОЛЬКО внутри запечатанного мира: ключ
     ключ sysbaby.home.born (под замком — только в запечатанном мире) пишется через sbDB лишь когда замок стоит и открыт, а вкладка — писатель ячейки (иначе только читаем).
     Без замка, у гостя и при неоткрытом мире строки нет: ничего не пишется открытым текстом и не выводится из
     открытых меток. Первый раз дата берётся из самого старого предмета мира (заметки), иначе — сегодня. У второго
     мира свой запечатанный ключ — своя дата. ОТКАТ: снять эту функцию и строку в versionsMarkup. */
  function homeBornIso() {
    try {
      if (window.sbIncognitoActive) return null;
      var V = window.sbVault;
      if (!V || !V.available || !V.available() || !V.isLocked() || !V.isOpen() || !window.sbDB) return null;
      var have = window.sbDB.get("sysbaby.home.born");
      if (have && /^\d{4}-\d{2}-\d{2}$/.test(have)) return have;
      if (!V.writer || !V.writer()) return null;   /* пишет только писатель ячейки ("lock" | "cas") */
      var first = Date.now(), all = [];
      try { all = window.sbNotesStore ? window.sbNotesStore.load().concat(window.sbNotesStore.loadDeleted()) : []; } catch (e) { all = []; }
      all.forEach(function (n) { var c = n && Number(n.createdAt || n.created || 0); if (c > 0 && c < first) first = c; });
      var d = new Date(first), iso = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
      window.sbDB.set("sysbaby.home.born", iso);
      return iso;
    } catch (e) { return null; }
  }
  function versionsMarkup() {
    var list = window.sbVersions || [];
    /* ОДИН РЕНДЕРЕР (core/versions-view.js, D-1731): печать, «день N» и разметка блока — там, общие с «Ростом».
       Здесь — только данные «о системе»: счёт ядра и строка возраста вашего дома. ОТКАТ: без рендерера блока нет. */
    if (!list.length || !window.sbVersionsView) return "";
    var l = window.sbLang ? window.sbLang() : "en";
    var todayIso = function () { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
    return window.sbVersionsView.block(list, {
      lang: l,
      count: window.sbVersionsLatest ? window.sbVersionsLatest(l).count : list.length,
      home: (function () { var b = homeBornIso(); if (!b) return ""; var n = Math.max(1, Math.floor((Date.parse(todayIso() + "T12:00:00") - Date.parse(b + "T12:00:00")) / 86400000) + 1);
        return t("set.about.homeAge", { count: n }); })()
    });
  }
  function aboutMarkup() {
    /* ОТКАТ: печати сборки ещё нет — имя системы у ядра, иначе само слово. */
    var build = (window.sbBuild && window.sbBuild.name) || "sys.baby";
    try {
      if (window.sbBuild && typeof window.sbBuild.stamp === "function") build = window.sbBuild.stamp();
    } catch (err) { console.error("[settings] about read failed", err); }

    var keyCount = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf("sysbaby.") === 0) keyCount++;
      }
    } catch (err) { /* storage blocked — shown as 0 */ }

    /* ── У НАС ТОЖЕ ОДНА ДВЕРЬ (D-356) ─────────────────────────────────
       Основатель, 03.10.2026: «Текст поддержки door@sys.baby — утверждаю как
       есть». Адрес в тексте — ссылка mailto: письмо пишет и отправляет сам
       человек своей почтовой программой; страница не делает ни одного
       запроса. В заготовке — только то, что помогает найти увиденное:
       метка сборки, вид браузера, язык системы, — и сказано, что эти строки
       можно стереть. Ничего с диска человека в письмо не попадает. Дверь
       названа в описи «Наружу» (door-mail). Охраняется
       tools/door-address-check.mjs. */
    var DOOR = SUPPORT_DOOR;
    var doorHref = "mailto:" + DOOR +
      "?subject=" + encodeURIComponent(t("set.about.doorMailSubject")) +
      "&body=" + encodeURIComponent(t("set.about.doorMailBody", {
        build: build, browser: browserName(), lang: (window.sbLang ? window.sbLang() : "en")
      }));
    /* Адрес — имя собственное, а не строка перевода: объявлено атрибутом
       data-sb-nolang, который читает закон переводов. */
    var doorLink = '<a class="st-door-link" href="' + esc(doorHref) + '" data-sb-nolang>' + esc(DOOR) + "</a>";
    var doorText = String(t("set.about.doorBody", { door: "\u0001" })).split("\n").map(function (line) {
      return esc(line).split("\u0001").join(doorLink);
    }).join("<br>");

    var rows = [
      [t("set.about.build"), esc(build)],
      [t("set.about.madeOf"), esc(t("set.about.madeOfValue"))],
      [t("set.about.runsOn"), esc(t("set.about.runsOnValue"))],
      /* Сколько занято — одно место, Приватность (обход п.60); здесь — только своё. */
      [t("set.about.data"), esc(t("set.about.dataValue", { count: keyCount }))],
      [t("set.about.network"), esc(t("set.about.networkValue"))],
      /* Языки называют себя на себе — это не перевод, а имена собственные. */
      [t("set.about.languages"), "eesti · english · русский"]
    ].map(function (pair) {
      return '<div class="st-spec"><span>' + esc(pair[0]) + "</span><span>" + pair[1] + "</span></div>";
    }).join("");

    /* Длинное имя системы стоит ЗДЕСЬ — там, куда приходят спросить «что это
       такое». Оно не набирается шрифтом и не копируется сюда контуром: берётся
       из единственного экземпляра в документе (<template id="sbWordmarkFull">).
       Второй экземпляр однажды разошёлся бы с первым молча. Если шаблона нет —
       остаётся прежний значок, приложение не падает. */
    /* Build r13 (D-1577): в «о системе» — большой логотип «sys.baby personal home» (утверждённый локап «home», знак −3 %), знак
       ГОРИТ «ровным светом» лампы (D-1545 / D-1574: токены --lamp17-*, --f17-*): лампа и имя — один логотип. Основатель может
       выбрать голую лампу или прежнее длинное имя — переключатель ABOUT_LOGO: "home" | "word" (шаблон sbWordmarkFull). */
    var ABOUT_LOGO = "home";
    var HOME_LOCK = "<svg class=\"st-home-lock\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"-10 -10 674.409 155.373\"><g class=\"sb-mk\" transform=\"translate(-16.009 -16.009) scale(1.59132)\"><path class=\"sb-hs\" d=\"M26.04 10.06H70.57V30.03H36.96A6.93 6.93 0 0 0 30.03 36.96V70.57H10.06V26.04A15.98 15.98 0 0 1 26.04 10.06Z\"/><path class=\"sb-hb\" d=\"M73.96 89.94H30.03V70.57H63.64A6.93 6.93 0 0 0 70.57 63.64V30.03H89.94V73.96A15.98 15.98 0 0 1 73.96 89.94Z\"/><path class=\"sb-le\" d=\"M26.04 10.06H70.57V30.03H36.96A6.93 6.93 0 0 0 30.03 36.96V70.57H10.06V26.04A15.98 15.98 0 0 1 26.04 10.06Z\"/><path class=\"sb-l1\" d=\"M26.04 10.06H70.57V30.03H36.96A6.93 6.93 0 0 0 30.03 36.96V70.57H10.06V26.04A15.98 15.98 0 0 1 26.04 10.06Z\"/><path class=\"sb-l2\" d=\"M73.96 89.94H30.03V70.57H63.64A6.93 6.93 0 0 0 70.57 63.64V30.03H89.94V73.96A15.98 15.98 0 0 1 73.96 89.94Z\"/></g><g transform=\"translate(165.249 0)\"><path class=\"sb-ls\" fill-rule=\"evenodd\" d=\"M0 32.393A13.248 13.248 0 0 1 13.248 19.145L60.8 19.145L60.8 30.855L21.172 30.855A4.612 4.612 0 0 0 16.56 35.467L16.56 38.29L47.552 38.29A13.248 13.248 0 0 1 60.8 51.538L60.8 55.897A13.248 13.248 0 0 1 47.552 69.145L0 69.145L0 57.435L39.628 57.435A4.612 4.612 0 0 0 44.24 52.823L44.24 50L13.248 50A13.248 13.248 0 0 1 0 36.752ZM67.954 19.145L84.514 19.145L84.514 57.435L106.482 57.435A4.612 4.612 0 0 0 111.094 52.823L111.094 19.145L127.654 19.145L127.654 75.042A13.248 13.248 0 0 1 114.406 88.29L67.954 88.29L67.954 76.58L106.482 76.58A4.612 4.612 0 0 0 111.094 71.968L111.094 69.145L81.202 69.145A13.248 13.248 0 0 1 67.954 55.897ZM135.346 32.393A13.248 13.248 0 0 1 148.594 19.145L196.146 19.145L196.146 30.855L156.518 30.855A4.612 4.612 0 0 0 151.906 35.467L151.906 38.29L182.898 38.29A13.248 13.248 0 0 1 196.146 51.538L196.146 55.897A13.248 13.248 0 0 1 182.898 69.145L135.346 69.145L135.346 57.435L174.974 57.435A4.612 4.612 0 0 0 179.586 52.823L179.586 50L148.594 50A13.248 13.248 0 0 1 135.346 36.752Z\"/><path class=\"sb-ld\" fill-rule=\"evenodd\" d=\"M202.506 55.458A2.873 2.873 0 0 1 205.379 52.585L219.066 52.585L219.066 66.272A2.873 2.873 0 0 1 216.192 69.145L202.506 69.145Z\"/><path class=\"sb-lb\" fill-rule=\"evenodd\" d=\"M227.706 0L244.266 0L244.266 19.145L274.158 19.145A13.248 13.248 0 0 1 287.406 32.393L287.406 55.897A13.248 13.248 0 0 1 274.158 69.145L227.706 69.145ZM244.266 35.467A4.612 4.612 0 0 1 248.878 30.855L270.846 30.855L270.846 52.823A4.612 4.612 0 0 1 266.234 57.435L244.266 57.435ZM294.023 19.145L340.475 19.145A13.248 13.248 0 0 1 353.723 32.393L353.723 55.897A13.248 13.248 0 0 1 340.475 69.145L307.271 69.145A13.248 13.248 0 0 1 294.023 55.897L294.023 51.538A13.248 13.248 0 0 1 307.271 38.29L332.551 38.29A4.612 4.612 0 0 0 337.163 33.678L337.163 30.855L294.023 30.855ZM310.583 54.612A4.612 4.612 0 0 1 315.195 50L337.163 50L337.163 52.823A4.612 4.612 0 0 1 332.551 57.435L310.583 57.435ZM362.01 0L378.57 0L378.57 19.145L408.462 19.145A13.248 13.248 0 0 1 421.71 32.393L421.71 55.897A13.248 13.248 0 0 1 408.462 69.145L362.01 69.145ZM378.57 35.467A4.612 4.612 0 0 1 383.182 30.855L405.15 30.855L405.15 52.823A4.612 4.612 0 0 1 400.538 57.435L378.57 57.435ZM429.46 19.145L446.02 19.145L446.02 57.435L467.988 57.435A4.612 4.612 0 0 0 472.6 52.823L472.6 19.145L489.16 19.145L489.16 75.042A13.248 13.248 0 0 1 475.912 88.29L429.46 88.29L429.46 76.58L467.988 76.58A4.612 4.612 0 0 0 472.6 71.968L472.6 69.145L442.708 69.145A13.248 13.248 0 0 1 429.46 55.897Z\"/></g><g transform=\"translate(165.249 105.548) scale(0.43134)\"><path class=\"sb-lp2\" fill-rule=\"evenodd\" d=\"M0 13.248A13.248 13.248 0 0 1 13.248 0L46.452 0A13.248 13.248 0 0 1 59.7 13.248L59.7 36.752A13.248 13.248 0 0 1 46.452 50L21.172 50A4.612 4.612 0 0 0 16.56 54.612L16.56 69.145L0 69.145ZM16.56 16.322A4.612 4.612 0 0 1 21.172 11.71L43.14 11.71L43.14 33.678A4.612 4.612 0 0 1 38.528 38.29L16.56 38.29ZM67.438 13.248A13.248 13.248 0 0 1 80.686 0L113.89 0A13.248 13.248 0 0 1 127.138 13.248L127.138 17.607A13.248 13.248 0 0 1 113.89 30.855L88.61 30.855A4.612 4.612 0 0 0 83.998 35.467L83.998 38.29L127.138 38.29L127.138 50L80.686 50A13.248 13.248 0 0 1 67.438 36.752ZM83.998 16.322A4.612 4.612 0 0 1 88.61 11.71L110.578 11.71L110.578 14.533A4.612 4.612 0 0 1 105.966 19.145L83.998 19.145ZM134.821 13.248A13.248 13.248 0 0 1 148.069 0L176.631 0L176.631 11.71L155.993 11.71A4.612 4.612 0 0 0 151.381 16.322L151.381 50L134.821 50ZM181.792 13.248A13.248 13.248 0 0 1 195.04 0L242.592 0L242.592 11.71L202.964 11.71A4.612 4.612 0 0 0 198.352 16.322L198.352 19.145L229.344 19.145A13.248 13.248 0 0 1 242.592 32.393L242.592 36.752A13.248 13.248 0 0 1 229.344 50L181.792 50L181.792 38.29L221.42 38.29A4.612 4.612 0 0 0 226.032 33.678L226.032 30.855L195.04 30.855A13.248 13.248 0 0 1 181.792 17.607ZM249.739 13.248A13.248 13.248 0 0 1 262.987 0L296.191 0A13.248 13.248 0 0 1 309.439 13.248L309.439 36.752A13.248 13.248 0 0 1 296.191 50L262.987 50A13.248 13.248 0 0 1 249.739 36.752ZM266.299 16.322A4.612 4.612 0 0 1 270.911 11.71L292.879 11.71L292.879 33.678A4.612 4.612 0 0 1 288.267 38.29L266.299 38.29ZM317.714 13.248A13.248 13.248 0 0 1 330.962 0L364.166 0A13.248 13.248 0 0 1 377.414 13.248L377.414 50L360.854 50L360.854 11.71L338.886 11.71A4.612 4.612 0 0 0 334.274 16.322L334.274 50L317.714 50ZM385.097 0L431.549 0A13.248 13.248 0 0 1 444.797 13.248L444.797 36.752A13.248 13.248 0 0 1 431.549 50L398.345 50A13.248 13.248 0 0 1 385.097 36.752L385.097 32.393A13.248 13.248 0 0 1 398.345 19.145L423.626 19.145A4.612 4.612 0 0 0 428.237 14.533L428.237 11.71L385.097 11.71ZM401.657 35.467A4.612 4.612 0 0 1 406.269 30.855L428.237 30.855L428.237 33.678A4.612 4.612 0 0 1 423.626 38.29L401.657 38.29ZM453.61 -19.145L470.17 -19.145L470.17 50L453.61 50Z\"/><g transform=\"translate(507.184 0)\"><path class=\"sb-lp3\" fill-rule=\"evenodd\" d=\"M0 -19.145L16.56 -19.145L16.56 0L46.452 0A13.248 13.248 0 0 1 59.7 13.248L59.7 50L43.14 50L43.14 11.71L21.172 11.71A4.612 4.612 0 0 0 16.56 16.322L16.56 50L0 50ZM67.2 13.248A13.248 13.248 0 0 1 80.448 0L113.652 0A13.248 13.248 0 0 1 126.9 13.248L126.9 36.752A13.248 13.248 0 0 1 113.652 50L80.448 50A13.248 13.248 0 0 1 67.2 36.752ZM83.76 16.322A4.612 4.612 0 0 1 88.372 11.71L110.34 11.71L110.34 33.678A4.612 4.612 0 0 1 105.728 38.29L83.76 38.29ZM134.4 13.248A13.248 13.248 0 0 1 147.648 0L215.482 0A13.248 13.248 0 0 1 228.73 13.248L228.73 50L212.17 50L212.17 11.71L194.457 11.71A4.612 4.612 0 0 0 189.845 16.322L189.845 50L173.285 50L173.285 11.71L155.572 11.71A4.612 4.612 0 0 0 150.96 16.322L150.96 50L134.4 50ZM236.23 13.248A13.248 13.248 0 0 1 249.478 0L282.682 0A13.248 13.248 0 0 1 295.93 13.248L295.93 17.607A13.248 13.248 0 0 1 282.682 30.855L257.402 30.855A4.612 4.612 0 0 0 252.79 35.467L252.79 38.29L295.93 38.29L295.93 50L249.478 50A13.248 13.248 0 0 1 236.23 36.752ZM252.79 16.322A4.612 4.612 0 0 1 257.402 11.71L279.37 11.71L279.37 14.533A4.612 4.612 0 0 1 274.758 19.145L252.79 19.145Z\"/></g></g></svg>";
    var wordmark = "";
    /* Издание (core/edition.js, только business home): свой локап и своё имя; без издания — как было. */
    var ED = window.SB_EDITION;
    var homeHero = ABOUT_LOGO === "home" ? '<div class="st-hero has-home"><div class="st-hero-home" role="img" aria-label="' + esc((ED && ED.name) || "sys.baby personal home") + '">' + ((ED && ED.lockup) || HOME_LOCK) + "</div></div>" : "";
    try {
      var tpl = document.getElementById("sbWordmarkFull");
      if (tpl && tpl.content && tpl.content.firstElementChild) {
        wordmark = tpl.content.firstElementChild.outerHTML;
      }
    } catch (err) { console.error("[settings] wordmark read failed", err); }

    return '<h2 class="st-title">' + esc(t("set.tab.about")) + "</h2>" + (homeHero ||
      ('<div class="st-hero' + (wordmark ? " has-wordmark" : "") + '">' +
        (wordmark
          ? '<div class="st-hero-word" role="img" aria-label="sys.baby">' + wordmark + "</div>"
          : '<div class="st-hero-logo">' + ICON + "</div><div class=\"st-hero-name\">sys.baby</div>") +
        /* Строка сборки под знаком СНЯТА: ровно та же строка стоит первой же
           строкой таблицы ниже, в тридцати точках отсюда. Пока в шапке стояло
           слово «sys.baby», повтора не было; со знаком он стал очевиден.
           Дефект внесён этой же правкой и ею же убран. */
        (wordmark ? "" : '<div class="st-hero-version">' + esc(build) + "</div>") + "</div>")) +
      '<div class="st-specs">' + rows + "</div>" +
      versionsMarkup() +
      '<div class="st-card">' +
        "<h3>" + esc(t("set.about.whatTitle")) + "</h3>" +
        /* Текст «о системе» называл приложение портфолио. Оно снято (D-066):
             называем то, что есть, — build. Раньше текст вёл ещё и в раздел
             «Избранные проекты»; с D-354 работы сняты, и он говорит о студии. */
        "<p>" + esc(t("set.about.whatBody", { build: appName("build") })) + "</p>" +
      "</div>" +
      '<div class="st-card">' +
        "<h3>" + esc(t("set.about.whoTitle")) + "</h3>" +
        /* Звало нажать «глиняную плитку в доке» — кнопку, снятую решением
           D-087 больше месяца назад (основатель, 24.09.2026: «это устаревшие
           данные»). Теперь называет то, что есть, и имя комнаты спрашивает у
           системы. Охраняется tools/retired-words-check.mjs (D-278). */
        "<p>" + esc(t("set.about.whoBody", { build: appName("build") })) + "</p>" +
        /* D-615: здесь — один из двух входов в build (второй — поиск по слову «build») */
        '<div class="st-actions"><button type="button" class="st-btn" id="stOpenBuild">' + esc(t("set.about.openBuild")) + "</button></div>" +
      "</div>" +
      '<div class="st-card" id="stDoor">' +
        "<h3>" + esc(t("set.about.doorTitle")) + "</h3>" +
        '<p class="st-door-text">' + doorText + "</p>" +
      "</div>" +
      '<div class="st-note"><p>' + esc(t("set.about.note")) + "</p></div>";
  }

  /* Вид браузера для заготовки письма в дверь: имя и главный номер версии,
     и ничего больше — ни системы, ни устройства. Порядок проверок важен:
     строка Chrome содержит «Safari», строка Edge — «Chrome». */
  function browserName() {
    var ua = (navigator && navigator.userAgent) || "";
    var known = [
      [/Edg(?:A|iOS)?\/(\d+)/, "Edge"], [/OPR\/(\d+)/, "Opera"],
      [/SamsungBrowser\/(\d+)/, "Samsung Internet"], [/FxiOS\/(\d+)/, "Firefox"],
      [/Firefox\/(\d+)/, "Firefox"], [/CriOS\/(\d+)/, "Chrome"], [/Chrome\/(\d+)/, "Chrome"],
      [/Version\/(\d+)[^ ]* (?:Mobile\/\S+ )?Safari\//, "Safari"]
    ];
    for (var i = 0; i < known.length; i++) {
      var m = known[i][0].exec(ua);
      if (m) return known[i][1] + " " + m[1];
    }
    return "—";
  }

  /* ── ЗНАКОМСТВО · D-835 ─────────────────────────────────────────────────
     Ответы знакомства меняются здесь и становятся «задано здесь»; образец
     фразы показывает, как дом теперь скажет. Вопросы, которых в языке нет
     (ты/вы и род в EN, род и «она/он» в ET), здесь не показываются: их нет и
     в разговоре. Охраняется tools/settings-meet-check.mjs. */
  var MEET_ROWS = { ru: { ty: 1, rod: 1, dom: 1 }, ee: { ty: 1 }, en: {} };
  function meetMarkup() {
    var A = window.sbAddr;
    if (!A) return '<h2 class="st-title">' + esc(t("set.tab.meet")) + "</h2>";
    var p = A.get(), lang = currentLang(), rows = MEET_ROWS[lang] || {};
    function stat(k) {
      /* ОТКАТ: ответа на вопрос знакомства ещё нет — «none», строка показывает «не сказано», ничего не выдумывая. */
      var h = p.how[k] || "none";
      return '<span class="st-meet-q' + (h === "none" ? " open" : "") + '">' + esc(t("set.meet.st." + h)) + "</span>";
    }
    function seg(k, opts, now) {
      return '<span class="st-segment" role="group" aria-label="' + esc(t("set.meet." + (k === "ty" ? "addr" : k))) + '">' + opts.map(function (o) {
        var on = o[0] === now;
        return '<button type="button" class="st-seg' + (on ? " active" : "") + '" aria-pressed="' + (on ? "true" : "false") + '" data-meet="' + k + '" data-v="' + o[0] + '">' + esc(t(o[1])) + "</button>";
      }).join("") + "</span>";
    }
    var open = [];
    if (rows.ty && p.how.ty === "none") open.push(t("set.meet.open.addr"));
    if (rows.rod && p.how.rod === "none") open.push(t("set.meet.open.rod"));
    if (rows.dom && p.how.dom === "none") open.push(t("set.meet.open.dom"));
    var sample = A.t("meet.sample.resume") + (lang === "en" ? "" : " · " + A.t("meet.thanks"));
    return '<h2 class="st-title">' + esc(t("set.tab.meet")) + "</h2>" +
      '<div id="stMeet" class="st-meet">' +
      '<div class="st-group">' +
      rowMarkup(esc(t("set.meet.name")), p.name ? "" : '<span class="st-meet-q open">' + esc(t("set.meet.namePh")) + "</span>",
        '<input type="text" class="st-meet-input" id="stMeetName" maxlength="24" spellcheck="false" autocomplete="off" placeholder="' + esc(t("set.meet.namePh")) + '" value="' + esc(p.name) + '" aria-label="' + esc(t("set.meet.name")) + '">') +
      (rows.ty ? rowMarkup(esc(t("set.meet.addr")), stat("ty"), seg("ty", [["vy", "set.meet.addr.optVy"], ["ty", "set.meet.addr.optTy"]], p.ans.ty || "vy")) : "") +
      (rows.rod ? rowMarkup(esc(t("set.meet.rod")), stat("rod") + " · " + esc(t("set.meet.rodSub")), seg("rod", [["none", "set.meet.rod.none"], ["m", "set.meet.rod.m"], ["f", "set.meet.rod.f"]], p.ans.rod || "none")) : "") +
      (rows.dom ? rowMarkup(esc(t("set.meet.dom")), stat("dom"), seg("dom", [["dom", "set.meet.dom.dom"], ["she", "set.meet.dom.she"], ["he", "set.meet.dom.he"]], p.ans.dom || "dom")) : "") +
      rowMarkup(esc(t("set.meet.sys")), esc(t("set.meet.sysSub")),
        '<input type="text" class="st-meet-input" id="stMeetSys" maxlength="24" spellcheck="false" autocomplete="off" value="' + esc(p.sys) + '" aria-label="' + esc(t("set.meet.sys")) + '">') +
      "</div>" +
      '<div class="st-note"><p class="st-meet-sample">' + esc(t("set.meet.sample")) + ' <b id="stMeetSample">«' + esc(sample) + "»</b></p>" +
      (open.length ? '<p class="st-meet-sample">' + esc(t("set.meet.open", { list: open.join(", ") })) + "</p>" : "") + "</div>" +
      (rows.ty || rows.rod || rows.dom ? '<button type="button" class="st-btn st-meet-again" id="stMeetAgain">' + esc(t("set.meet.again")) + "</button>" : "") +
      '<h3 class="st-subtitle">' + esc(t("set.meet.pubTitle")) + "</h3>" +
      '<div class="st-group">' + rowMarkup(esc(t("set.meet.pub")), esc(t("set.meet.pubSub")),
        '<button type="button" class="st-switch' + (p.pub ? " on" : "") + '" role="switch" aria-checked="' + (p.pub ? "true" : "false") + '" id="stMeetPub" aria-label="' + esc(t("set.meet.pub")) + '">' + switchWords() + "</button>") + "</div>" +
      '<div class="st-note"><p>' + esc(t("set.meet.note")) + "</p></div>" +
      "</div>";
  }

  function wireMeet(win, host) {
    var pane = host.querySelector("#stMeet"), A = window.sbAddr;
    if (!pane || !A) return;
    pane.querySelectorAll("[data-meet]").forEach(function (b) {
      b.addEventListener("click", function () {
        var patch = {}; patch[b.getAttribute("data-meet")] = b.getAttribute("data-v");
        A.set(patch); render(win);
      });
    });
    [["#stMeetName", "name"], ["#stMeetSys", "sys"]].forEach(function (f) {
      var i = pane.querySelector(f[0]); if (!i) return;
      var put = function () { var patch = {}; patch[f[1]] = i.value; if (String(A.get()[f[1]]) !== String(i.value).trim()) { A.set(patch); render(win); } };
      i.addEventListener("change", put);
      i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); put(); } });
    });
    var pub = pane.querySelector("#stMeetPub");
    if (pub) pub.addEventListener("click", function () { A.set({ pub: !A.pub() }); render(win); });
    var again = pane.querySelector("#stMeetAgain");
    if (again) again.addEventListener("click", function () {
      if (window.closeWindow) window.closeWindow("settings");
      if (window.sbMeet) window.sbMeet.again();
    });
  }

  var RENDERERS = {
    general: generalMarkup,
    meet: meetMarkup,
    appearance: appearanceMarkup,
    account: function () { return '<h2 class="st-title">' + esc(t("set.tab.account")) + '</h2><div class="st-account" id="stAccountHost"></div>' +
      /* D-1261: бывшее приложение «Замок» — прибор, показывающий настоящий диск, — раскрывается здесь */
      (window.sbVaultRoom ? '<details class="st-vaultroom" id="stVaultRoom"><summary>' + esc(window.sbVaultRoom.title()) + '</summary><div id="stVaultHost"></div></details>' : ""); },
    sound: soundMarkup,
    desktop: desktopMarkup,
    privacy: privacyMarkup,
    advanced: advancedMarkup,
    outward: function () { return '<div class="st-outward" id="stOutwardHost"></div>'; },
    check: function () { return '<h2 class="st-title">' + esc(t("set.tab.check")) + '</h2><div class="st-check" id="stCheckHost"></div>'; },
    app: appMarkup,
    about: aboutMarkup
  };

  /* --------------------------------------------------------------- render */

  /* ── ПОЛОСА РАЗДЕЛОВ НЕ ТЕЛЕПОРТИРУЕТСЯ В НАЧАЛО (v58) ────────────────────
     ПОВОД, дословно от основателя 24.08.2026, со снимками: «в системе не
     должно быть таких "телепортов" - я нажимаю на кнопку about и меню улетает
     в начало».

     ЧТО ПРОИСХОДИЛО. На узком экране полоса разделов лежит горизонтально и
     прокручивается (.st-side, overflow-x: auto). Чтобы дотянуться до «About»,
     человек прокручивает её вправо до конца. Нажатие перерисовывает ВЕСЬ
     корпус окна через innerHTML — вместе с полосой. Новая полоса рождается
     непрокрученной, и она прыгает в начало прямо под пальцем: раздел открылся
     правильный, а кнопка, которую только что нажали, уехала за край.

     ПОЧЕМУ ПРОКРУТКА ЗАПОМИНАЕТСЯ, А НЕ ВЫЧИСЛЯЕТСЯ. Соблазн был «подвести
     полосу к активному разделу» — но это второй телепорт вместо первого:
     человек не просил везти его куда-либо, он просил ничего не трогать.
     Правильное поведение самое скромное: где стояло, там и осталось.

     ── ПЕРЕЕХАЛО В ОБОЛОЧКУ (v60) ────────────────────────────────────────
     Здесь это чинилось для одного приложения, и правило было записано
     словами в шапке закона. Слова не исполняются: «Письма» получили тот же
     телепорт, не нарушив ни строчки, и основатель прислал снимок со словами
     «больше нигде не должно быть телепортов». Теперь восстановление —
     средство оболочки sbKeepScroll (см. os/core/shell.js), одно на все
     приложения; здесь остался только его вызов. */
  function render(win) {
    var host = bodyOf(win);
    if (!host) return;
    if (!win._settingsSection || !RENDERERS[win._settingsSection]) win._settingsSection = "general";
    var section = win._settingsSection;

    var _sbKeep = window.sbKeepScroll ? window.sbKeepScroll(host) : null;

    host.innerHTML =
      '<div class="app-settings">' +
        '<aside class="st-side">' +
          SECTIONS.filter(function (s) { return s.id !== "app" || !window.SB_ARK; }).map(function (s) {   /* в копии одним файлом ставить нечего */
            return '<button type="button" class="st-side-item' + (s.id === section ? " active" : "") + '" data-section="' + esc(s.id) + '">' +
              '<span class="st-side-icon">' + s.icon + "</span><span>" + esc(t(s.labelKey)) + "</span></button>";
          }).join("") +
        "</aside>" +
        '<section class="st-pane">' + RENDERERS[section]() + "</section>" +
      "</div>";

    groupRows(host);
    if (section === "account" && typeof window.sbAccountDetails === "function") window.sbAccountDetails(host.querySelector("#stAccountHost"));
    if (section === "account" && window.sbVaultRoom) {
      var vr = host.querySelector("#stVaultRoom"), vh = host.querySelector("#stVaultHost");
      if (vr && vh) {
        var vfill = function () { var fresh = vh.cloneNode(false); vh.parentNode.replaceChild(fresh, vh); vh = fresh; if (vr.open) window.sbVaultRoom.render(vh); else vh.innerHTML = ""; win._stVaultOpen = vr.open; };
        vr.open = !!win._stVaultOpen; vr.addEventListener("toggle", vfill); vfill();
      }
    }
    if (section === "outward" && typeof window.sbOutwardRender === "function") window.sbOutwardRender(host.querySelector("#stOutwardHost"));
    if (section === "check") mountCheck(host.querySelector("#stCheckHost"));
    if (_sbKeep) _sbKeep();

    nameRowControls(host);
    wire(win, host);
    /* Заполнение ползунков (D-156): разметка приходит готовой, а «input» до
       первого касания не случается. */
    if (window.sbPaintAllRanges) window.sbPaintAllRanges(host);
    if (section === "privacy") measureStorage(win, "#stStorage");
  }

  /* Строки раздела — одной карточкой (D-634): соседние .st-row собираются
     в .st-group, между ними — волосок. */
  function groupRows(host) {
    var pane = host.querySelector(".st-pane");
    if (!pane) return;
    var kids = Array.prototype.slice.call(pane.children), group = null;
    kids.forEach(function (el) {
      if (el.classList.contains("st-row")) {
        if (!group) { group = document.createElement("div"); group.className = "st-group"; pane.insertBefore(group, el); }
        group.appendChild(el);
      } else group = null;
    });
  }

  /* --------------------------------------------------------------- wiring */

  function wire(win, host) {
    host.querySelectorAll("[data-section]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        win._settingsSection = btn.getAttribute("data-section");
        render(win);
      });
    });

    host.querySelectorAll("[data-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-toggle");
        setToggle(key, !toggleState(key));
        render(win);
      });
    });

    if (window.sbVersionsView) window.sbVersionsView.wire(host, "stVer");
    var openBuild = host.querySelector("#stOpenBuild");
    /* D-1672-BORN-OWN-PAGE: студия — отдельный продукт, открывается своей страницей целиком (окно — только дверь для кода) */
    if (openBuild) openBuild.addEventListener("click", function () { if (window.sbGoBuild) window.sbGoBuild(); else if (window.toggleApp) window.toggleApp("build"); });
    /* панели ядра из Настроек: клавиши и раскладки окон (D-1500-PULT-B) */
    host.querySelectorAll("[data-st-panel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var panel = (window.sbPanels || {})[btn.getAttribute("data-st-panel")];
        if (!panel || typeof panel.open !== "function") return;
        try { panel.open(); } catch (err) { console.error("[settings] panel failed", err); }
      });
    });
    host.querySelectorAll("[data-desk-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!window.sbDesks) return;
        window.sbDesks.act(btn.getAttribute("data-desk-act"), +btn.getAttribute("data-desk")).then(function () { render(win); });
      });
    });
    wireGeneral(win, host);
    wireMeet(win, host);
    wireAppearance(win, host);
    wireSound(win, host);
    wirePrivacy(win, host);
    wireAdvanced(win, host);
  }

  /* ------------------------------------------------------------ live sync
   * The other half of "one source of truth per setting": when ANY surface —
   * the Control Center, the terminal, another Settings control — changes a
   * setting, an open Settings window repaints its current section in the same
   * frame. Before this the values only agreed after a manual re-open, which
   * the founder correctly read as "syncs, but not in real time".
   * Sliders are skipped while the visitor is dragging them (they are the
   * source of that very event), and repaints collapse to one per frame. */
  var SECTION_KINDS = {
    general: { lang: 1 },
    meet: {},
    appearance: { mood: 1, brightness: 1, toggle: 1, side: 1, fullscreen: 1, pult: 1, showDate: 1 },
    account: {},
    sound: { toggle: 1, volume: 1 },
    desktop: { toggle: 1 },
    privacy: { toggle: 1 },
    advanced: {},
    app: {},
    about: {}
  };

  var syncScheduled = false;
  function liveSync(ev) {
    var kind = ev && ev.detail && ev.detail.kind;
    if (!kind) return;
    var win = typeof window.getOpenWindow === "function" ? window.getOpenWindow("settings") : null;
    if (!win || !bodyOf(win)) return;
    var section = win._settingsSection || "general";
    var relevant = SECTION_KINDS[section];
    if (!relevant || !relevant[kind]) return;

    /* A slider mid-drag re-rendering itself would fight the pointer. */
    var active = document.activeElement;
    if (active && bodyOf(win).contains(active) && (active.type === "range" || active.type === "color" || active.tagName === "INPUT")) {
      if (kind === "volume" || kind === "brightness") return;
    }

    if (syncScheduled) return;
    syncScheduled = true;
    requestAnimationFrame(function () {
      syncScheduled = false;
      var live = typeof window.getOpenWindow === "function" ? window.getOpenWindow("settings") : null;
      if (live && bodyOf(live)) render(live);
    });
  }
  document.addEventListener("sysbaby:setting-changed", liveSync);
  /* Знакомство изменилось в разговоре (ответ словом, касание стола) — открытый
     раздел «Знакомство» перерисовывается тем же кадром. Поле, в котором
     человек печатает, не выхватывается. */
  window.addEventListener("sb:addr", function () {
    var win = typeof window.getOpenWindow === "function" ? window.getOpenWindow("settings") : null;
    if (!win || !bodyOf(win) || win._settingsSection !== "meet") return;
    var a = document.activeElement;
    if (a && bodyOf(win).contains(a) && a.tagName === "INPUT") return;
    requestAnimationFrame(function () { render(win); });
  });

  function wireGeneral(win, host) {
    wireApp(host);
    var inst = host.querySelector("#stInstall");
    if (inst && window.sbInstall) {
      inst.addEventListener("click", function () {
        /* «След» (D-1363): кнопка ждёт ответа браузера — ожидание названо aria-busy */
        inst.setAttribute("aria-busy", "true");
        var back = function () { inst.removeAttribute("aria-busy"); render(win); };
        Promise.resolve(window.sbInstall.go()).then(back, back);
      });
    }
    var langSel = host.querySelector("#stLang");
    if (langSel) host.querySelectorAll("[data-lang-pick]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (langSel.value === b.getAttribute("data-lang-pick")) return;
        langSel.value = b.getAttribute("data-lang-pick");
        langSel.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
    if (langSel) {
      langSel.addEventListener("change", function () {
        if (typeof window.sbSetLang !== "function") return;
        try { window.sbSetLang(langSel.value); }
        catch (err) { console.error("[settings] setLang failed", err); }
      });
    }

    var input = host.querySelector("#stUsername");
    if (!input) return;
    var savedTag = host.querySelector("#stUsernameSaved");
    var timer = null;
    /* ШИРИНА ПО ИМЕНИ (D-1349): поле не уже 116 px и раздвигается под имя (или подсказку), пока хватает карточки —
       дальше его держит max-width: 100% (settings.css), и только тогда «…» */
    var fitCv = null;
    function fitName() {
      try {
        var cs = getComputedStyle(input), txt = input.value || input.placeholder || "";
        fitCv = fitCv || document.createElement("canvas");
        var g = fitCv.getContext("2d"); g.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
        var w = g.measureText(txt).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) + 4;
        input.style.width = Math.ceil(Math.max(116, w)) + "px";
      } catch (e) { /* ширина по умолчанию — 116 px */ }
    }
    fitName();
    /* шрифт ещё грузится — перемерить, когда догрузится; document.fonts.ready не спрашиваем: его геттер дорог на каждом
       открытии окна (open-cost-check) */
    if (document.fonts && document.fonts.status !== "loaded" && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fitName, { once: true });
    input.addEventListener("input", fitName);
    input.addEventListener("blur", function () { setTimeout(fitName, 0); });

    /* ПОКА ЧЕЛОВЕК ПЕЧАТАЕТ — ПУСТОЕ ОСТАЁТСЯ ПУСТЫМ · D-722 (основатель
       10.11.2026): стёрли имя до пусто — «guest» не возвращается, пока он
       в поле; только когда ушёл из поля пустым (blur, Enter).
       Охраняется tools/name-typing-check.mjs. */
    function commit(typing) {
      if (timer) { clearTimeout(timer); timer = null; }
      if (typeof window.sbSetUsername !== "function") return;
      if (typing === true && !String(input.value || "").replace(/[^\p{L}\p{M}\p{N}_.\-]/gu, "")) return;
      var applied;
      try { applied = window.sbSetUsername(input.value); }
      catch (err) { console.error("[settings] username write failed", err); return; }
      if (typeof applied !== "string" && typeof window.sbGetUsername === "function") {
        try { applied = window.sbGetUsername(); } catch (err) { console.error("[settings] username read failed", err); }
      }
      /* Пока человек печатает, поле не переписывается (D-1000): иначе пробел между
         «Анна» и «Мария» снимался обрезкой краёв через полсекунды паузы — и имя
         склеивалось молча. Как сохранено — видно, когда он ушёл из поля. */
      if (typeof applied === "string" && typing !== true) input.value = applied === (window.sbGuestWord ? window.sbGuestWord() : "") && window.sbUsernameStored && !window.sbUsernameStored() ? "" : applied;
      fitName();
      if (savedTag) {
        savedTag.classList.add("show");
        setTimeout(function () { savedTag.classList.remove("show"); }, 1400);
      }
    }

    input.addEventListener("input", function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { commit(true); }, 500);
    });
    input.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter") return;
      ev.preventDefault();
      commit();
      input.blur();
    });
    input.addEventListener("blur", function () { commit(false); });
  }

  function wireAppearance(win, host) {
    host.querySelectorAll("[data-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof window.setTheme !== "function") return;
        try { window.setTheme(btn.getAttribute("data-theme"), { shutters: true }); }
        catch (err) { console.error("[settings] setTheme failed", err); }
        render(win);
      });
    });

    /* Ползунки Настроек — те же наши узлы (D-162). Строятся при каждой разводке,
       потому что раздел перерисовывается целиком. */
    var fsBtn = host.querySelector("#stFullscreen");
    if (fsBtn) {
      fsBtn.addEventListener("click", function () {
        if (typeof window.sbToggleFullscreen === "function") window.sbToggleFullscreen();
      });
    }

    host.querySelectorAll("[data-range]").forEach(function (slot) {
      if (typeof window.sbSlider !== "function" || slot.firstChild) return;
      var kind = slot.getAttribute("data-range");
      var start = parseInt(slot.getAttribute("data-value"), 10) || 0;
      window.sbSlider(slot, {
        min: 0, max: 100, value: start,
        label: kind === "volume" ? t("set.sound.volume") : t("set.appearance.brightness"),
        onInput: function (v) {
          if (kind === "volume") { if (window.sbSetNotifVolume) window.sbSetNotifVolume(v / 100); }
          else if (window.sbSetBrightness) window.sbSetBrightness(v);
        }
      });
    });

    host.querySelectorAll("[data-pult-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof window.sbSetPultView !== "function") return;
        try { window.sbSetPultView(btn.getAttribute("data-pult-view")); }
        catch (err) { console.error("[settings] pult view failed", err); }
        render(win);
      });
    });

    host.querySelectorAll("[data-show-date]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (window.sbSetClockShowDate) window.sbSetClockShowDate(btn.getAttribute("data-show-date") === "1");
        render(win);
      });
    });

    host.querySelectorAll("[data-side]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof window.sbSetControlSide !== "function") return;
        try { window.sbSetControlSide(btn.getAttribute("data-side")); }
        catch (err) { console.error("[settings] side set failed", err); }
        render(win);
      });
    });

    host.querySelectorAll("[data-mood]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof window.sbSetWallpaperMood !== "function") return;
        try { window.sbSetWallpaperMood(btn.getAttribute("data-mood")); }
        catch (err) { console.error("[settings] setWallpaperMood failed", err); }
        render(win);
      });
    });

    var bright = host.querySelector("#stBrightness");
    if (bright) {
      bright.addEventListener("input", function () {
        if (typeof window.sbSetBrightness !== "function") return;
        try { window.sbSetBrightness(bright.value); }
        catch (err) { console.error("[settings] brightness failed", err); }
      });
    }
  }

  function wireSound(win, host) {
    var vol = host.querySelector("#stVolume");
    if (!vol) return;
    vol.addEventListener("input", function () {
      if (typeof window.sbSetNotifVolume !== "function") return;
      try { window.sbSetNotifVolume(Number(vol.value) / 100); }
      catch (err) { console.error("[settings] volume failed", err); }
    });
    vol.addEventListener("change", function () {
      if (window.SysBaby && typeof window.SysBaby.playNotifSound === "function") {
        try { window.SysBaby.playNotifSound(); } catch (err) { console.error("[settings] chime failed", err); }
      }
    });
  }

  function wireAdvanced(win, host) {
    var diag = host.querySelector("#stDiag");
    if (diag) {
      diag.addEventListener("click", function () {
        var panels = window.sbPanels || {};
        var overlay = panels.sbDiagOverlay;
        if (!overlay || typeof overlay.open !== "function") return;
        try { overlay.open(); } catch (err) { console.error("[settings] diagnostics failed", err); }
      });
    }

    var reset = host.querySelector("#stResetAppearance");
    if (reset) {
      reset.addEventListener("click", function () {
        /* Сброс возвращает КОМНАТУ — вместе с ней возвращается и цвет
           (D-141): отдельного цвета, который можно было бы сбросить, в
           системе больше нет. */
        if (typeof window.sbSetWallpaperMood === "function") {
          try { window.sbSetWallpaperMood("studio"); } catch (err) { console.error("[settings] mood reset failed", err); }
        }
        toast(t("set.advanced.resetDoneTitle"), t("set.advanced.resetDoneBody"));
        render(win);
      });
    }
  }

  /* -------------------------------------------------------------- privacy */

  function wirePrivacy(win, host) {
    /* Дверь (D-607): своя дверь по умолчанию — сразу; другая — после одного честного вопроса. */
    var doorWarn = host.querySelector("#stDoorWarn"), doorWant = "";
    host.querySelectorAll("[data-door-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var D = doorAsk(), n = btn.getAttribute("data-door-pick");
        if (!D || n === D.get()) return;
        if (n === D.def || D.get() !== D.def) { doorAsk(n); render(win); return; }
        doorWant = n;
        if (doorWarn) { doorWarn.hidden = false; var k = doorWarn.querySelector("#stDoorKeep"); if (k) k.focus(); }
      });
    });
    var doorAnyway = host.querySelector("#stDoorAnyway"), doorKeep = host.querySelector("#stDoorKeep");
    if (doorAnyway) doorAnyway.addEventListener("click", function () { if (doorWant) doorAsk(doorWant); doorWant = ""; render(win); });
    if (doorKeep) doorKeep.addEventListener("click", function () { doorWant = ""; if (doorWarn) doorWarn.hidden = true; render(win); });
    /* Замок и копии (D-305): строка ведёт к настоящему управлению. */
    var lockOpen = host.querySelector("#stLockOpen");
    if (lockOpen) lockOpen.addEventListener("click", function () {
      if (window.sbOpenAccountAt) window.sbOpenAccountAt("#sbLockP1, #sbLockCur");
    });
    var copiesOpen = host.querySelector("#stCopiesOpen");
    if (copiesOpen) copiesOpen.addEventListener("click", function () {
      if (window.sbOpenAccountAt) window.sbOpenAccountAt("#sbBkPick, #sbAccExport");
    });
    var survivalAsk = host.querySelector("#stSurvivalAsk");
    if (survivalAsk) {
      survivalAsk.addEventListener("click", function () {
        try { if (window.sbSurvival) window.sbSurvival.ask().then(function () { render(win); }); } catch (err) { console.error("[settings] survival ask failed", err); }
      });
    }
    var frictionErase = host.querySelector("#stFrictionErase");
    if (frictionErase) {
      frictionErase.addEventListener("click", function () {
        try { if (window.sbFriction) window.sbFriction.erase(); } catch (err) { console.error("[settings] friction erase failed", err); }
        render(win);
      });
    }
    host.querySelectorAll("[data-friction-yes], [data-friction-no]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var yes = btn.hasAttribute("data-friction-yes");
        var id = btn.getAttribute(yes ? "data-friction-yes" : "data-friction-no");
        try { if (window.sbFriction) window.sbFriction.answer(id, yes); } catch (err) { console.error("[settings] friction answer failed", err); }
        render(win);
      });
    });
    wireSteps(win, host);
    var batonForget = host.querySelector("#stBatonForget");
    if (batonForget) {
      batonForget.addEventListener("click", function () {
        try { if (window.sbBaton) window.sbBaton.forget(); } catch (err) { console.error("[settings] baton forget failed", err); }
        render(win);
      });
    }
    var signOut = host.querySelector("#stSignOut");
    if (signOut) {
      signOut.addEventListener("click", function () {
        /* Вопрос своим голосом (D-335), а не плашкой браузера. */
        window.sbAsk({ question: t("set.privacy.signOutConfirm"), ok: t("ask.signOut") }).then(function (yes) {
          if (!yes) return;
          /* Выход закрывает сеанс мира во всех вкладках профиля (D-359), как
             и «Выйти» в панели аккаунта (sbSignOut): весть — первым шагом. */
          try { if (window.sbVault && window.sbVault.shutAll) window.sbVault.shutAll(); } catch (e) { /* ignore */ }
          /* Выход закрывает сеанс одним путём: скопированный пароль стёрт до
             ухода (D-360). Порядок сведения H2: комнаты убирают своё в этот же
             такт (sbSessionClose уходит не раньше следующего), затем
             несохранённое ложится и вход снимается, затем — к двери. */
          var bye = function () { location.reload(); };
          if (typeof window.sbSessionClose === "function") window.sbSessionClose(bye); else setTimeout(bye, 0);
          dbFlush();
          try { localStorage.removeItem(AUTHED_KEY); }
          catch (err) { console.error("[settings] sign-out failed", err); }
        });
      });
    }

    var toDoor = host.querySelector("#stToDoor");
    if (toDoor) {
      toDoor.addEventListener("click", function () {
        dbFlush();
        if (typeof window.sbSignOut === "function") { window.sbSignOut(); return; }
        try { localStorage.removeItem(AUTHED_KEY); }
        catch (err) { console.error("[settings] to-door failed", err); }
        location.reload();
      });
    }

    var clearAll = host.querySelector("#stClearAll");
    if (clearAll) {
      clearAll.addEventListener("click", function () {
        if (typeof window.sbAskIrreversible !== "function") return;
        /* Стирать при замке вправе только писатель открытого мира (D-353, шаг 4). */
        var V0 = window.sbVault;
        /* Память вкладки старше лежащего (замок сняли, поставили или стёрли в
           другой вкладке) — стирать она не вправе и не говорит «стёрто». */
        if (V0 && V0.lost && V0.lost()) { toast(t("lock.staleTitle"), t("lock.staleBody")); return; }
        if (V0 && V0.isLocked && V0.isLocked() && V0.mayErase && !V0.mayErase()) { toast(t("lock.readerTitle"), t("set.privacy.clearWriter")); return; }
        /* Навсегда — при замке только словом (D-350), без замка своим голосом. */
        window.sbAskIrreversible({ question: t("set.privacy.clearConfirm"), ok: t("ask.clear") }).then(function (yes) {
          if (!yes) return;
          /* ── ПРИ ЗАМКЕ ОЧИСТКА ЗАКРЫВАЕТ СЕАНС (D-350, нашёл закон) ────────
             Открытый мир живёт в памяти сеанса, а на диске — запечатанным. Прежде
             очистка стирала конверты и запись замка, а память оставалась: вещи
             «удалённого» мира читались дальше, и сеанс писал новые конверты
             без замка — мусор, который никто не откроет. Теперь с этого мига
             система не пишет ничего (sbVanishing, D-174), чтение говорит
             правду диска, и сеанс закрывается: система открывается заново. */
          var V = window.sbVault;
          var sealed = !!(V && V.isLocked && V.isLocked());
          /* ПРИ ЗАМКЕ ОЧИСТКА — ЗАКРЫТИЕ СЕАНСА, И ОНО ИДЁТ ОБЩИМ ПУТЁМ (сведение
             H2, D-360): раскрытое в комнатах прячется, скопированный «Ключами»
             пароль стирается из буфера — первым, до стирания и до ухода. Не
             стёрся — правда сказана (человек здесь: он только что набрал слово),
             и перезагрузка ждёт, пока её прочтут. Без замка сеанс не
             закрывается вовсе: страница живёт, и буфер стирает таймер комнаты. */
          var closed = Promise.resolve();
          if (sealed && typeof window.sbSessionClose === "function") closed = new Promise(function (res) { window.sbSessionClose(res); });
          var reload = function () { location.reload(); };
          /* При замке сперва уходят склады базы — носитель, вещи, снимки — одной
             транзакцией со сверкой своей ячейки (D-353, шаг 4): «удалить все
             локальные данные» должно быть правдой. Отказ — ничего не удалено. */
          /* С этого мига — ещё ДО стирания — система не пишет ничего: снимок
             или печать, вставшие в очередь за стирающей транзакцией, легли бы
             в пустые склады (разбор №3). Отказ — страница поднимается заново
             (ниже): запрет записи снимает только перезагрузка. */
          if (sealed) window.sbVanishing = true;
          /* Сеанс мира закрывается во всех вкладках профиля (D-359) — до
             стирания: весть «стирается» (стирать при замке вправе только
             писатель), соседние уходят, не поднимаясь на стёртом профиле (как
             при «Стереть всё» кнопкой тревоги, D-174). Сказано вслух (рецензия
             s23, круг 4): «до стирания» — порядок кода, законом он не охраняется
             (весть после стирания закон не отличает); право стирать проверено
             выше — в миг клика, до вопроса, а не в миг ответа, как у sbVanish
             (там признак считается в миг вызова). Писатель с Web Lock прав за
             время вопроса не теряет; если бы потерял — eraseAll откажет и не
             сотрёт ничего, а соседние всё равно уйдут на about:blank. */
          if (sealed && V.shutAll) { try { V.shutAll(true); } catch (e) { /* ignore */ } }
          /* Без замка — тоже все склады базы: запасная копия снятия, снимки,
             вещи (разбор №4). */
          var stores = V && V.eraseAll ? V.eraseAll() : Promise.resolve(true);
          stores.then(function () {
            clearNamespace(localStorage);
            clearNamespace(typeof sessionStorage !== "undefined" ? sessionStorage : null);
            toast(t("set.privacy.clearedTitle"), t(sealed ? "set.privacy.clearedLocked" : "set.privacy.clearedBody"));
            /* ПОСТОЯННАЯ: две секунды — прочесть извещение до того, как сеанс закроется. */
            if (sealed) setTimeout(function () { closed.then(reload, reload); }, 2000);
          }, function (e) {
            /* Без Web Locks при замке — не «читает другая вкладка», а «писатель
               здесь не доказан» (A1). */
            if (e && e.message === "nolocks") toast(t("lock.title"), t("lock.noLocks"));
            else toast(t("lock.readerTitle"), t("set.privacy.clearWriter"));
            /* Отказ при замке — страница поднимается заново, а не пишет дальше:
               пока шло стирание, чтение отдавало диск (разбор №4), и память
               модулей могла взять пустоту за правду. Не стёрто ничего. */
            /* ПОСТОЯННАЯ: две секунды — прочесть извещение до того, как сеанс закроется. */
            if (sealed) setTimeout(function () { closed.then(reload, reload); }, 2000);
          });
        });
      });
    }


    var exportBtn = host.querySelector("#stExport");
    if (exportBtn) exportBtn.addEventListener("click", exportProfile);

    var importBtn = host.querySelector("#stImport");
    var importFile = host.querySelector("#stImportFile");
    if (importBtn && importFile) {
      importBtn.addEventListener("click", function () { importFile.click(); });
      importFile.addEventListener("change", function () {
        var file = importFile.files && importFile.files[0];
        if (file) importProfile(file);
        importFile.value = "";
      });
    }
  }

  function clearNamespace(storage) {
    if (!storage) return;
    try {
      var doomed = [];
      for (var i = 0; i < storage.length; i++) {
        var key = storage.key(i);
        if (key && key.indexOf("sysbaby.") === 0) doomed.push(key);
      }
      doomed.forEach(function (key) { storage.removeItem(key); });
    } catch (err) {
      console.error("[settings] clear failed", err);
      toast(t("set.privacy.clearFailTitle"), t("set.privacy.clearFailBody"));
    }
  }

  function measureStorage(win, selector) {
    var sel = selector || "#stStorage";
    var host = bodyOf(win);
    var el = host && host.querySelector(sel);
    if (!el) return;
    if (!navigator.storage || typeof navigator.storage.estimate !== "function") {
      el.textContent = t("set.storage.notExposed");
      return;
    }
    navigator.storage.estimate().then(function (estimate) {
      var live = bodyOf(win) && bodyOf(win).querySelector(sel);
      if (!live) return;
      var used = formatBytes(estimate && estimate.usage);
      if (estimate && estimate.quota) live.textContent = t("set.storage.of", { used: used, total: formatBytes(estimate.quota) });
      else live.textContent = used;
    }).catch(function (err) {
      console.error("[settings] storage estimate failed", err);
      var live = bodyOf(win) && bodyOf(win).querySelector(sel);
      if (live) live.textContent = t("set.storage.unavailable");
    });
  }

  function formatBytes(value) {
    var n = Number(value) || 0;
    if (n >= 1048576) return Math.round(n / 1048576) + " " + t("set.unit.mb");
    return Math.round(n / 1024) + " " + t("set.unit.kb");
  }

  /* ------------------------------------------------------- export/import */

  function activeProfileId() {
    if (window.sbDB && typeof window.sbDB.activeProfile === "function") {
      try { return window.sbDB.activeProfile() || "local"; } catch (err) { console.error("[settings] activeProfile failed", err); }
    }
    try { return localStorage.getItem("sysbaby.activeProfile") || "local"; }
    catch (err) { console.error("[settings] activeProfile read failed", err); return "local"; }
  }

  var EXPORT_DENY = [
    "sysbaby.activeProfile",
    "sysbaby.profiles.v1",
    "sysbaby.authed",
    "sysbaby.sync.url",
    "sysbaby.incognito.pwhash",
    "sysbaby.incognito.timerPref"
  ];

  function isDenied(key) {
    /* Список «что не едет» — одно знание ядра (D-314): там же и машинерия
       устройства (замок, соль входа). ОТКАТ: ядро не поднялось — свой
       прежний список, чтобы окно хотя бы посчитало профиль. */
    if (typeof window.sbExportDenied === "function") return window.sbExportDenied(key);
    if (EXPORT_DENY.indexOf(key) !== -1) return true;
    if (key.indexOf("sysbaby.sync.token::") === 0) return true;
    if (key.indexOf("sysbaby.incognito::") === 0) return true;
    if (key.indexOf("sysbaby.i18n.cache.") === 0) return true;   // regenerable, potentially large
    return false;
  }

  /* The canonical "what constitutes a profile" enumerator (os-shell.md 1.4). */
  function profileKeys(profileId) {
    var out = {};
    var prefix = profileId === "local" ? null : "sysbaby.profile." + profileId + ".";
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (!key) continue;
        if (prefix) {
          if (key.indexOf(prefix) !== 0) continue;
          out[key.slice(prefix.length)] = localStorage.getItem(key);
        } else {
          if (key.indexOf("sysbaby.") !== 0) continue;
          if (key.indexOf("sysbaby.profile.") === 0) continue;
          out[key] = localStorage.getItem(key);
        }
      }
    } catch (err) {
      console.error("[settings] key enumeration failed", err);
    }
    return out;
  }

  function exportProfile() {
    /* The shell owns export/import (os-shell.md §1.5). sbExportProfile() only
     * BUILDS the envelope; sbDownloadExport() is the one that writes the file.
     * Use it when present and fall back to the local writer otherwise. */
    if (typeof window.sbDownloadExport === "function") {
      var res = null;
      try { res = window.sbDownloadExport(); }
      catch (err) { console.error("[settings] shell export failed — using local envelope", err); }
      /* При замке выгрузка запечатана и требует подтверждения (D-307, D-308):
         sbDownloadExport вернёт обещание и, без свежего подтверждения,
         {presence:true}. Тогда спрашиваем и повторяем. */
      if (res && typeof res.then === "function") {
        res.then(function (r) {
          if (r && r.presence && window.sbAskPresence) {
            return window.sbAskPresence().then(function (okp) { return okp ? window.sbDownloadExport() : null; });
          }
          return r;
        }).then(function (r) {
          if (!r) return;
          if (r.ok) toast(t("set.export.readyTitle"), t("set.export.readyBody", { count: r.count }));
          else if (r.error) toast(t("set.export.failTitle"), r.error);
        });
        return;
      }
      if (res && res.ok) {
        toast(t("set.export.readyTitle"), t("set.export.readyBody", { count: res.count }));
        return;
      }
      if (res && res.error) {
        toast(t("set.export.failTitle"), res.error);
        return;
      }
    }

    dbFlush();
    var id = activeProfileId();
    var api = profilesApi();
    var record = null;
    if (api && typeof api.currentRecord === "function") {
      try { record = api.currentRecord(); } catch (err) { console.error("[settings] profile record failed", err); }
    }

    var all = profileKeys(id);
    var keys = {};
    Object.keys(all).forEach(function (key) { if (!isDenied(key)) keys[key] = all[key]; });

    var envelope = {
      app: EXPORT_APP,
      version: EXPORT_VERSION,
      createdAt: new Date().toISOString(),
      /* Имя внутри файла экспорта — это данные, а не интерфейс: файл
         переживёт смену языка, поэтому здесь всегда одна форма. */
      profile: { id: id, name: (record && record.name) || "This computer", email: (record && record.email) || null },
      keys: keys
    };

    try {
      var blob = new Blob([JSON.stringify(envelope, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      var stamp = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = "sysbaby-profile-" + String(envelope.profile.name).replace(/[^a-z0-9]+/gi, "-").toLowerCase() + "-" + stamp + ".json";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast(t("set.export.readyTitle"), t("set.export.readyBody", { count: Object.keys(keys).length }));
    } catch (err) {
      console.error("[settings] export failed", err);
      toast(t("set.export.failTitle"), t("set.export.failBody"));
    }
  }

  function importProfile(file) {
    /* Предел — ДО чтения (tools/import-size-cap-check.mjs): огромный файл заморозил бы вкладку уже в JSON.parse. */
    if (!file || file.size > (window.sbImportMaxChars || 67108864)) { toast(t("set.import.failTitle"), t("set.import.notBackup")); return; }
    var reader = new FileReader();
    reader.onerror = function () {
      console.error("[settings] import read failed", reader.error);
      toast(t("set.import.failTitle"), t("set.import.unreadable"));
    };
    reader.onload = function () {
      var envelope;
      try { envelope = JSON.parse(String(reader.result)); }
      catch (err) {
        console.error("[settings] import parse failed", err);
        toast(t("set.import.failTitle"), t("set.import.notBackup"));
        return;
      }
      /* Запечатанная копия (D-346): её открывает слово мира, где она сделана,
         или код восстановления — в одно поле; состояние сеанса не меняется. */
      if (envelope && envelope.kind === "sealed-export") { importSealed(String(reader.result)); return; }
      if (!envelope || envelope.app !== EXPORT_APP || !envelope.keys || typeof envelope.keys !== "object") {
        toast(t("set.import.failTitle"), t("set.import.notBackup"));
        return;
      }
      if (Number(envelope.version) > EXPORT_VERSION) {
        toast(t("set.import.failTitle"), t("set.import.newer"));
        return;
      }
      /* Замена необратима: при замке — слово (D-350), без замка — вопрос
         своим голосом (D-335), а не плашкой браузера. */
      askReplace(envelope);
    };
    reader.readAsText(file);
  }
  /* ЗАПЕЧАТАННАЯ КОПИЯ ВОССТАНАВЛИВАЕТСЯ (D-346). Копия под замком — конверт
     с тем, из чего выводится ключ мира; открыть его можно словом того мира или кодом
     восстановления. Сперва пробуется слово, затем то же, как код. Неверное —
     ничего не меняет и говорит об этом. Верное — тот же вопрос «заменить?»,
     что у открытой копии. */
  function importSealed(text) {
    var V = window.sbVault;
    if (!V || typeof V.openExport !== "function") { toast(t("set.import.failTitle"), t("set.import.notBackup")); return; }
    window.sbAsk({ question: t("set.import.sealedAsk"), ok: t("ask.open"), field: { secret: true, placeholder: t("set.import.sealedHint") } }).then(function (secret) {
      if (secret == null || !String(secret).length) return;
      V.openExport(text, String(secret)).then(function (plain) {
        return plain || V.openExport(text, { code: String(secret) });
      }).then(function (plain) {
        var envelope = null;
        if (plain) { try { envelope = JSON.parse(plain); } catch (e) { envelope = null; } }
        if (!envelope || envelope.app !== EXPORT_APP || !envelope.keys || typeof envelope.keys !== "object") {
          toast(t("set.import.failTitle"), t("set.import.sealedWrong"));
          return;
        }
        askReplace(envelope);
      }, function () { toast(t("set.import.failTitle"), t("set.import.sealedWrong")); });
    });
  }
  /* Один вопрос «заменить?» для открытой и запечатанной копии (D-350). */
  function askReplace(envelope) {
    if (typeof window.sbAskIrreversible !== "function") return;
    window.sbAskIrreversible({ question: t("set.import.confirm"), ok: t("ask.replace") }).then(function (yes) {
      if (yes) applyImport(envelope);
    });
  }
  function applyImport(envelope) {
    /* Заменяется только после согласия — вопрос задан в askReplace. */
    {
      /* Shell signature is sbImportProfile(textOrObject, {mode, profileId?, reload?})
       * — an options object, not a bare mode string (os-shell.md §1.5). */
      if (typeof window.sbImportProfile === "function") {
        var res = null;
        try { res = window.sbImportProfile(envelope, { mode: "replace" }); }
        catch (err) { console.error("[settings] shell import failed — using local writer", err); }
        if (res && res.ok) return;                    /* the shell reloads for us */
        if (res && res.error) { toast(t("set.import.failTitle"), res.error); return; }
      }

      var id = activeProfileId();
      var prefix = id === "local" ? "" : "sysbaby.profile." + id + ".";
      try {
        Object.keys(profileKeys(id)).forEach(function (key) { localStorage.removeItem(prefix + key); });
        Object.keys(envelope.keys).forEach(function (key) {
          if (isDenied(key)) return;
          localStorage.setItem(prefix + key, String(envelope.keys[key]));
        });
      } catch (err) {
        console.error("[settings] import write failed", err);
        toast(t("set.import.failTitle"), t("set.save.failBody"));
        return;
      }
      location.reload();
    }
  }

  /* ------------------------------------------------------- registration */

  if (typeof window.registerApp === "function") {
    window.registerApp("settings", {
      /* МЕСТО ДЛЯ ЭСТАФЕТЫ (D-290): открытый раздел. */
      where: function () {
        var win = typeof window.getOpenWindow === "function" ? window.getOpenWindow("settings") : null;
        /* «Ключи и замок» (D-637) эстафетой не переносится: поля слов и
           ухода не встают сами при следующем входе. */
        return win && win._settingsSection && win._settingsSection !== "general" && win._settingsSection !== "account" ? { section: win._settingsSection } : null;
      },
      resume: function (win, place) {
        if (!win || !place || !RENDERERS[place.section]) return false;
        win._settingsSection = place.section;
        render(win);
        return true;
      },
      recall: function (place) {
        return place && RENDERERS[place.section] ? { name: t("set.tab." + place.section) } : null;
      },
      /* ЧТО НУЖНО, ЧТОБЫ ДЕЛАТЬ РАБОТУ (D-243). Комната НАЗЫВАЕТ нужду;
         есть ли она — измеряет прибор, а не она сама.
         Охраняется tools/alive-check.mjs. */
      needs: ["диск"],
      /* ОБХОДЧИК ВСЕГО ДИСКА (D-242), и объявление честное: эта комната
         считает ключи, переносит профили, делает выгрузку и ввоз. Без
         обхода всего диска этого не сделать. Право названо вслух и
         печатается в каждом прогоне: tools/room-rights-check.mjs. */
      sweeps: true,
      title: "Settings",
      i18n: {
        ru: { title: "Настройки", label: "Настройки" },
        ee: { title: "Seaded", label: "Seaded" },
      },
      label: "Settings",
      color: "linear-gradient(160deg,#a6aab3 0%,#70737d 48%,#3a3c44 100%)",
      icon: ICON,
      size: { w: 786, h: 572 },
      deskPos: { x: 240, y: 40 },
      /* Окно перерисовывается при смене языка. Единственное поле ввода —
         имя пользователя — читается из хранилища, так что перерисовка
         ничего не теряет: то, что не сохранено, тут и не существует. */
      retranslate: true,
      render: render
    });
  }
})();
