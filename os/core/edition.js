/* sys.baby — core/edition.js · ИЗДАНИЕ «business home» поверх того же ядра.
 *
 * ПОВОД (основатель 17.12.2026): «объединять personal home с business home. Они должны работать на
 * едином движке, чтобы, когда мы обновляем personal home, business home тоже обновлялся. Но в business
 * home приложения будут не все те же самые».
 *
 * КАК. Этот файл грузит ТОЛЬКО документ business (его собирает tools/edition-build.mjs из os/index.html;
 * personal-документ о нём не знает). Сразу после core/shell.js он:
 *   1. оборачивает window.registerApp: комната не из набора издания не регистрируется — её нет ни на
 *      полке, ни на столе, ни в поиске, ни в терминале. Код комнаты грузится тем же файлом, что у
 *      personal, — пути исполнения одни (закон edition-shared-same-code);
 *   2. отдаёт window.SB_EDITION (имя, локап «о системе», адрес Born, слоган ворот — D-1735) — ядро читает его там, где
 *      personal держал литерал, и без него ведёт себя ровно как раньше;
 *   3. вливает слова издания (имя в подсказке знака, «ваш рабочий дом», «что это», «кто его делает» — демо 2) через
 *      sbAddStrings; personal этих строк не получает.
 * Данные издания (набор, локап) — core/edition.data.js, его пишет машина из spec/data/os-editions.json и
 * единственного экземпляра локапа (index.php HOME_LOCKUP). Руками не правится.
 * Охраняется tools/edition-apps-check.mjs.
 */
(function () {
  "use strict";
  var D = window.SB_EDITION_DATA;
  if (!D || !D.apps) return;
  var allowed = Object.create(null);
  D.apps.forEach(function (id) { allowed[id] = true; });
  var turnedAway = [];
  /* ИТОГОВЫЙ СТОЛ (основатель 19.12.2026, данные editions.business.desk): снятые со стола комнаты остаются в наборе, но без
     значка (def.hidden — тот же признак, что у скрытых комнат ядра); значки встают в порядке стола. Порядок — сам реестр
     (SysBaby.order), переставленный на месте: стол, док и полка читают его как прежде. */
  var desk = D.desk || {}, rank = Object.create(null), off = Object.create(null);
  (desk.order || []).forEach(function (id, i) { rank[id] = i + 1; });
  (desk.off || []).forEach(function (id) { off[id] = true; });
  function byDesk(order) {
    if (!order || !order.sort) return;
    var was = order.slice();
    order.sort(function (a, b) { return ((rank[a] || 999) - (rank[b] || 999)) || (was.indexOf(a) - was.indexOf(b)); });   /* ОТКАТ: комнаты без места в порядке стола (скрытые ядра) — за последним значком, в прежнем порядке регистрации */
  }

  window.SB_EDITION = { id: D.id, name: D.name, lockup: D.lockup || "", born: D.born || "", apps: D.apps.slice(), mode: D.mode === "light" ? "light" : "dark", claim: D.claim || "",
    /* D-1783: значки стола — размером как у personal: порог считается по значкам этого списка */
    deskSizeAs: Array.isArray(D.deskSizeAs) ? (desk.sizeAs && desk.sizeAs.length ? desk.sizeAs : D.deskSizeAs).slice() : null };

  var reg = window.registerApp;
  if (typeof reg === "function") {
    window.registerApp = function (id, def) {
      if (!allowed[id]) { if (turnedAway.indexOf(id) === -1) turnedAway.push(id); return; }
      if (off[id] && def) def.hidden = true;
      var r = reg.apply(this, arguments);
      byDesk(window.SysBaby && window.SysBaby.order);
      return r;
    };
  }
  /* Что не вошло — видно прибору (закон), а не человеку. */
  window.sbEditionTurnedAway = function () { return turnedAway.slice(); };

  var NAME = D.name;
  if (typeof window.sbAddStrings === "function") {
    window.sbAddStrings({
      en: {
        "set.about.whoBody": "Your business home is made by sys.baby, a systems studio in Tallinn — the same hands that run your project. Write to the studio in Nearby; see how your project grows in Growth. The {build} studio opens as its own page.",
        "aria.minimizeAll": NAME + " — clear the desk: minimise every window",
        "page.home": D.page.en,
        "lock.about.body": "sys.baby business home is your work home in the browser. Client cards, notes and files lie only on this device, locked with your word: without it neither the records nor even their names can be read. Only sealed Whisper drops go out, through the postmen — and whatever you send or hand over yourself."
      },
      ru: {
        "set.about.whoBody": "Ваш рабочий дом делает системная студия sys.baby в Таллине — те же руки, что ведут ваш проект. Писать студии — в «Рядом», как растёт ваш проект — в «Росте». Студия {build} открывается отдельной страницей.",
        "aria.minimizeAll": NAME + " — убрать со стола: свернуть все окна",
        "page.home": D.page.ru,
        "lock.about.body": "Это ваш рабочий дом в браузере. Карточки клиентов, записи и файлы лежат только на этом устройстве и заперты вашим словом: без него не прочитать ни записей, ни даже их названий. Наружу уходят только зашифрованные капли Шёпота через почтальонов — и то, что вы сами отправляете или передаёте."
      },
      ee: {
        "set.about.whoBody": "Teie töökodu teeb süsteemistuudio sys.baby Tallinnas — samad käed, mis veavad teie projekti. Stuudiole kirjutage „Lähedal“, projekti kasvu näete „Kasvus“. Stuudio {build} avaneb eraldi lehena.",
        "aria.minimizeAll": NAME + " — puhasta laud: ahenda kõik aknad",
        "page.home": D.page.ee,
        "lock.about.body": "sys.baby business home on sinu töökodu brauseris. Klientide kaardid, kirjed ja failid on ainult selles seadmes ja lukus sinu sõnaga: ilma selleta ei saa lugeda ei kirjeid ega isegi nende nimesid. Välja lähevad ainult Sosina pitseeritud tilgad postiljonide kaudu — ja see, mida ise saadad või edasi annad."
      }
    });
  }
  /* порядок узлов стола: значок, созданный раньше других (записи, хранилище), стоял первым — после загрузки узлы встают по списку */
  if (desk.order) window.addEventListener("load", function () {
    var h = document.getElementById("sbIconLayer"), o = (window.SysBaby && window.SysBaby.order) || [];
    if (!h) return;
    o.forEach(function (id) { var n = h.querySelector('.desk-icon[data-app="' + id + '"]'); if (n) h.appendChild(n); });
    window.dispatchEvent(new Event("resize"));
  });
})();
