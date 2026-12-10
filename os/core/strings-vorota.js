/* sys.baby OS — core/strings-vorota.js · СЛОВА ВОРОТ И ВЫХОДА (архив H4e5, D-1430…D-1433)
 * Вливаются в общий словарь через window.sbAddStrings (D-800); позднее сильнее — строки ниже заменяют прежние
 * значения strings.js, сам strings.js не правится.
 *   Слоган под дверью не переводится (D-1433, уточнение основателя 25.11.2026): «only you and your encrypted system, baby.». Выход из ключницы (D-1432) — прежнее слово cc.signout, нового нет.
 *   page.home — описание в заголовке вкладки и описании страницы (D-1433): «your personal home» / «ваш личный дом» (дом говорит на «вы», D-833) /
 *   «sinu isiklik kodu».
 *   sc.k.tapTwice, sc.k.rightClick — жесты в списке сочетаний словами, а не «tap + tap»/«right-click» (осмотр H4e4 п.13).
 *   Правда о приватности (D-1434) — поверх прежних ключей strings.js, потому в core/strings-chistota.js: его словарь
 *   strings-move-check вливает в ожидаемую таблицу (пакет правок текстов). */
(function () {
  "use strict";
  if (typeof window.sbAddStrings !== "function") return;
  window.sbAddStrings({
    en: {
      "page.home": "your personal home", "sc.k.tapTwice": "tap twice", "sc.k.rightClick": "right mouse button"
    },
    ru: {
      "page.home": "ваш личный дом", "sc.k.tapTwice": "двойное касание", "sc.k.rightClick": "правая кнопка мыши"
    },
    ee: {
      "page.home": "sinu isiklik kodu", "sc.k.tapTwice": "topeltpuudutus", "sc.k.rightClick": "hiire parem nupp"
    }
  });
})();
/* D-1591 — утверждено основателем 07.12: слова приглашения «во весь экран» (topbar.js, блок D-1591). Финский записан
 * полностью: пока финский отдыхает (D-633, у оболочки нет финской таблицы — sbAddStrings молча пропускает язык без неё),
 * система там говорит по-английски, как везде; вернётся финский — слова уже на месте. Обращение — «вы» (D-833),
 * эстонский и финский — вежливая форма. */
(function () {
  "use strict";
  if (typeof window.sbAddStrings !== "function") return;
  window.sbAddStrings({
    en: {
      "fsp.go": "Full screen", "fsp.goAria": "Open the system in full screen", "fsp.install": "Install as an app", "fsp.later": "Not now",
      "fsp.exit": "Exit full screen", "fsp.hint": "To return to the normal view, tap the sys.baby sign at the top. If windows are open, the first tap minimises them."
    },
    ru: {
      "fsp.go": "Во весь экран", "fsp.goAria": "Открыть систему во весь экран", "fsp.install": "Установить как приложение", "fsp.later": "Не сейчас",
      "fsp.exit": "Выйти из полноэкранного режима", "fsp.hint": "Чтобы вернуться в обычный режим, коснитесь знака sys.baby вверху. Если открыты окна, первое касание свернёт их."
    },
    ee: {
      "fsp.go": "Täisekraan", "fsp.goAria": "Avage süsteem täisekraanil", "fsp.install": "Paigaldage rakendusena", "fsp.later": "Mitte praegu",
      "fsp.exit": "Väljuge täisekraanist", "fsp.hint": "Tavavaatesse naasmiseks puudutage üleval sys.baby märki. Kui aknad on avatud, minimeerib esimene puudutus need."
    },
    fi: {
      "fsp.go": "Koko näyttö", "fsp.goAria": "Avatkaa järjestelmä koko näytössä", "fsp.install": "Asentakaa sovelluksena", "fsp.later": "Ei nyt",
      "fsp.exit": "Poistukaa koko näytöstä", "fsp.hint": "Palataksenne tavalliseen näkymään napauttakaa ylhäällä olevaa sys.baby-merkkiä. Jos ikkunoita on auki, ensimmäinen napautus pienentää ne."
    }
  });
})();
/* D-1589 (закон markup-attrs-translated-check): подсказка в поле имени на входе и подпись знака питания
 * переводятся вместе с языком. Английский — прежние слова, вид не меняется. Эстонский — вежливая форма (D-833). */
(function () {
  "use strict";
  if (typeof window.sbAddStrings !== "function") return;
  window.sbAddStrings({
    en: { "auth.namePh": "yourname", "pw.glyph": "Power" },
    ru: { "auth.namePh": "ваше имя", "pw.glyph": "Питание" },
    ee: { "auth.namePh": "teie nimi", "pw.glyph": "Toide" }
  });
})();
