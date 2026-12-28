/*
 * gate-exit.js — «НЕ МОГУ ВОЙТИ» НА ВОРОТАХ BUSINESS (D-1737-HELP-ROOM-REMOVED; прежде часть комнаты «Поддержка», D-1734).
 *
 * ПОВОД (основатель 18.12.2026 о «Поддержке»: «вопросительный знак в верхней панели… абсолютно неуместен… вообще это
 * приложение смотрится ужасно»; решение Совета: комнату и «?» убрать из обоих домов, оставить «не могу войти» на воротах).
 * Грузит ТОЛЬКО документ business (add.core в spec/data/os-editions.json); os/index.html personal его не знает, у personal
 * на воротах прежнее «Забыли слово?». Комнатой не регистрируется.
 * Шаги — данные издания (editions.business.help.exit → SB_EDITION_DATA.help): код восстановления (путь ворот «Забыли
 * слово?»), «стереть и начать заново» (два подтверждения; стирает браузер, страница запертый мир не стирает — D-353),
 * «написать студии» (в демо без сети). Ни один шаг не открывает данных без кода восстановления, замка не трогает, сети
 * нет (закон help-gate-exit-no-bypass).
 * СЛОВА ССЫЛКИ (основатель 18.12.2026, D-1739): «Проблема со входом» / «Trouble signing in» / «Probleem sisselogimisega»
 * вместо «не могу войти» — с большой буквы, как соседнее «Забыли слово?». У personal на воротах по-прежнему «Забыли слово?».
 */
(function () {
  "use strict";

  var doc = document;
  var ED = (window.SB_EDITION_DATA && window.SB_EDITION_DATA.help) || {};

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* D-1829-GATE-EXIT-DOOR-LANG: у двери — язык двери (sbGateLang: выбор на двери или язык браузера), как у всех слов двери;
     язык системы (sbLang) у запертой новой системы — английский, и ссылка говорила по-английски под русской дверью. */
  function lang() {
    try { return (typeof window.sbGateLang === "function" && window.sbGateLang()) || (window.sbLang && window.sbLang()) || "en"; } catch (e) { return "en"; }
  }

  var UI = {
    en: {
      cant: "Trouble signing in", cantH: "Trouble signing in",
      cantLead: "Three ways — from the gentlest. None of them opens your records without the word or the recovery code.",
      s1H: "1. I have the recovery code", s1P: "The code from paper opens the lock and lets you say a new word. Everything stays in place.", s1Go: "enter the recovery code",
      s2H: "2. Erase this device and start again", s2P: "If there is neither the word nor the code, the locked records cannot be opened by anyone — not by us either. What remains is to erase them and start over.",
      s2Go: "erase and start again…", s2Ask1: "Everything on this device will be gone for good: records, files, keys, the lock. This cannot be undone. Continue?", s2Yes1: "yes, I understand", s2No: "cancel",
      s2Ask2: "Once more: nothing can be returned afterwards. Show how to erase?", s2Yes2: "yes, show how",
      s2How: "The page itself does not erase a locked home — otherwise anyone at the gate could. The browser erases it: open the site settings (the lock icon next to the address) → site data → delete, or the browser settings → privacy → site data → sys.baby → delete. Then open the page again: it will be empty, as on the first day.",
      s3studioH: "3. Write to the studio without signing in", s3studioP: "Only the company name and a short text — nothing from your home.", firm: "Company name", firmText: "What happened", send: "send",
      s3studioDemo: "Demo: the letter does not leave — there is no server yet. In the real home it reaches the studio without signing in.",
    },
    ru: {
      cant: "Проблема со входом", cantH: "Проблема со входом",
      cantLead: "Три пути — от самого бережного. Ни один не открывает ваших записей без слова или кода восстановления.",
      s1H: "1. У меня есть код восстановления", s1P: "Код с бумаги открывает замок и даёт сказать новое слово. Всё остаётся на месте.", s1Go: "ввести код восстановления",
      s2H: "2. Стереть это устройство и начать заново", s2P: "Если нет ни слова, ни кода, запертые записи не откроет никто — и мы тоже. Остаётся стереть их и начать сначала.",
      s2Go: "стереть и начать заново…", s2Ask1: "С этого устройства исчезнет всё навсегда: записи, файлы, ключи, замок. Отменить нельзя. Продолжить?", s2Yes1: "да, понимаю", s2No: "отмена",
      s2Ask2: "Ещё раз: вернуть потом ничего нельзя. Показать, как стереть?", s2Yes2: "да, показать",
      s2How: "Сама страница запертый дом не стирает — иначе это мог бы сделать любой у ворот. Стирает браузер: настройки сайта (значок замка рядом с адресом) → данные сайта → удалить; или настройки браузера → конфиденциальность → данные сайтов → sys.baby → удалить. Потом откройте страницу снова: она будет пустой, как в первый день.",
      s3studioH: "3. Написать студии без входа", s3studioP: "Только название фирмы и короткий текст — ничего из вашего дома.", firm: "Название фирмы", firmText: "Что случилось", send: "отправить",
      s3studioDemo: "Демо: письмо никуда не уходит — сервера ещё нет. В настоящем доме оно дойдёт до студии без входа.",
    },
    ee: {
      cant: "Probleem sisselogimisega", cantH: "Probleem sisselogimisega",
      cantLead: "Kolm teed — kõige säästlikumast. Ükski ei ava sinu kirjeid ilma sõna või taastekoodita.",
      s1H: "1. Mul on taastekood", s1P: "Paberil olev kood avab luku ja laseb öelda uue sõna. Kõik jääb alles.", s1Go: "sisesta taastekood",
      s2H: "2. Kustuta see seade ja alusta uuesti", s2P: "Kui pole ei sõna ega koodi, ei ava lukustatud kirjeid keegi — ka meie mitte. Jääb üle need kustutada ja alustada otsast.",
      s2Go: "kustuta ja alusta uuesti…", s2Ask1: "Sellest seadmest kaob kõik jäädavalt: kirjed, failid, võtmed, lukk. Tagasi võtta ei saa. Jätkata?", s2Yes1: "jah, saan aru", s2No: "loobu",
      s2Ask2: "Veel kord: pärast ei saa midagi tagasi. Näidata, kuidas kustutada?", s2Yes2: "jah, näita",
      s2How: "Leht ise lukustatud kodu ei kustuta — muidu saaks seda teha igaüks väravas. Kustutab brauser: saidi seaded (luku ikoon aadressi kõrval) → saidi andmed → kustuta; või brauseri seaded → privaatsus → saitide andmed → sys.baby → kustuta. Siis ava leht uuesti: see on tühi nagu esimesel päeval.",
      s3studioH: "3. Kirjuta stuudiole ilma sisse logimata", s3studioP: "Ainult ettevõtte nimi ja lühike tekst — mitte midagi sinu kodust.", firm: "Ettevõtte nimi", firmText: "Mis juhtus", send: "saada",
      s3studioDemo: "Demo: kiri ei lähe kuhugi — serverit veel pole. Päris kodus jõuab see stuudiosse ilma sisse logimata.",
    }
  };
  function ui() { return UI[lang()] || UI.en; }

  /* ── «НЕ МОГУ ВОЙТИ» НА ВОРОТАХ — без обхода: только код восстановления (путь ворот), браузер и шаг издания ── */
  function exitHtml(u) {
    var ex = ED.exit || [], out = '<p class="vg-sheet-meta hp-g-lead">' + esc(u.cantLead) + "</p>";
    if (ex.indexOf("code") !== -1) out += '<h3 class="vg-sheet-h">' + esc(u.s1H) + "</h3><p>" + esc(u.s1P) + '</p><div class="vg-sheet-acts"><button type="button" class="main" data-hp="code">' + esc(u.s1Go) + "</button></div>";
    if (ex.indexOf("erase") !== -1) out += '<h3 class="vg-sheet-h">' + esc(u.s2H) + "</h3><p>" + esc(u.s2P) + '</p><div class="hp-g-erase" data-step="0"><div class="vg-sheet-acts"><button type="button" data-hp="erase1">' + esc(u.s2Go) + "</button></div></div>";
    if (ex.indexOf("studio") !== -1) out += '<h3 class="vg-sheet-h">' + esc(u.s3studioH) + "</h3><p>" + esc(u.s3studioP) + '</p><form class="hp-g-form" data-hp="studio" method="post"><input type="text" name="firm" maxlength="120" autocomplete="off" placeholder="' + esc(u.firm) + '" aria-label="' + esc(u.firm) + '"><textarea name="t" rows="3" maxlength="1000" autocomplete="off" placeholder="' + esc(u.firmText) + '" aria-label="' + esc(u.firmText) + '"></textarea><div class="vg-sheet-acts"><button type="submit" class="main">' + esc(u.send) + '</button></div><p class="vg-sheet-meta hp-g-said" role="status"></p></form>';
    return '<div class="hp-g">' + out + "</div>";
  }
  function openExit() {
    var u = ui();
    if (!window.sbGateSheet) return;
    var sh = window.sbGateSheet(u.cantH, exitHtml(u), {});
    if (!sh) return;
    sh.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-hp]") : null;
      if (!b || b.tagName === "FORM") return;
      var k = b.getAttribute("data-hp"), box = sh.querySelector(".hp-g-erase");
      if (k === "code") {
        /* существующий путь ворот: «Забыли слово?» — код, новое слово ×2 (shell.js, D-595) */
        if (sh.close) sh.close();
        var f = doc.getElementById("sbVaultForgot"); if (f) f.click();
      } else if (k === "erase1" && box) {
        box.innerHTML = '<p class="vg-sheet-meta">' + esc(u.s2Ask1) + '</p><div class="vg-sheet-acts"><button type="button" class="main" data-hp="erase2">' + esc(u.s2Yes1) + '</button><button type="button" data-hp="eraseNo">' + esc(u.s2No) + "</button></div>";
      } else if (k === "erase2" && box) {
        box.innerHTML = '<p class="vg-sheet-meta">' + esc(u.s2Ask2) + '</p><div class="vg-sheet-acts"><button type="button" class="main" data-hp="erase3">' + esc(u.s2Yes2) + '</button><button type="button" data-hp="eraseNo">' + esc(u.s2No) + "</button></div>";
      } else if (k === "erase3" && box) {
        box.innerHTML = '<p class="hp-g-how">' + esc(u.s2How) + "</p>";
      } else if (k === "eraseNo" && box) {
        box.innerHTML = '<div class="vg-sheet-acts"><button type="button" data-hp="erase1">' + esc(u.s2Go) + "</button></div>";
      }
    });
    var form = sh.querySelector('form[data-hp="studio"]');
    if (form) form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      /* В демо — без сети: письмо студии без входа появится вместе с сервером «Рядом» (план 2 §2). */
      var said = form.querySelector(".hp-g-said"); if (said) said.textContent = u.s3studioDemo;
    });
  }
  function mountGate() {
    var menu = doc.getElementById("sbVaultMenu"), had = doc.getElementById("sbVaultCant");
    /* язык двери сменили на двери — ссылка следует (D-1829) */
    if (had) { if (had.textContent !== ui().cant) had.textContent = ui().cant; return true; }
    if (!menu) return false;
    var u = ui(), br = doc.createElement("i"), b = doc.createElement("button");
    br.className = "vg-menu-br"; br.setAttribute("aria-hidden", "true");
    b.type = "button"; b.id = "sbVaultCant"; b.textContent = u.cant;
    b.addEventListener("click", openExit);
    menu.appendChild(br); menu.appendChild(b);
    return true;
  }

  function watch() {
    mountGate();
    var mo = new MutationObserver(function () { mountGate(); });
    mo.observe(doc.body, { childList: true, subtree: true });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", watch); else watch();

})();
