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
      "fsp.go": "Full screen", "fsp.goAria": "Open the system in full screen", "fsp.install": "Install sys.baby", "fsp.later": "Not now",
      "fsp.exit": "Exit full screen", "fsp.hint": "To return to the normal view, tap the sys.baby sign at the top. If windows are open, the first tap minimises them."
    },
    ru: {
      "fsp.go": "Во весь экран", "fsp.goAria": "Открыть систему во весь экран", "fsp.install": "Установить sys.baby", "fsp.later": "Не сейчас",
      "fsp.exit": "Выйти из полноэкранного режима", "fsp.hint": "Чтобы вернуться в обычный режим, коснитесь знака sys.baby вверху. Если открыты окна, первое касание свернёт их."
    },
    ee: {
      "fsp.go": "Täisekraan", "fsp.goAria": "Avage süsteem täisekraanil", "fsp.install": "Paigaldage sys.baby", "fsp.later": "Mitte praegu",
      "fsp.exit": "Väljuge täisekraanist", "fsp.hint": "Tavavaatesse naasmiseks puudutage üleval sys.baby märki. Kui aknad on avatud, minimeerib esimene puudutus need."
    },
    fi: {
      "fsp.go": "Koko näyttö", "fsp.goAria": "Avatkaa järjestelmä koko näytössä", "fsp.install": "Asentakaa sys.baby", "fsp.later": "Ei nyt",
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

/* Слова повреждённой записи замка (v187, D-1801-LOCK-CORRUPT-FAILS-CLOSED): дверь не открывает данные и
 * предлагает восстановить запись по бумажной копии. Новые слова — свой словарь, strings.js не правится (D-800). */
(function () {
  "use strict";
  if (typeof window.sbAddStrings !== "function") return;
  window.sbAddStrings({
    en: {
      "lock.damagedSay": "The lock record on this device is damaged. Nothing has been erased: what you wrote is still here, sealed. Restore the record from the paper copy.",
      "lock.damagedRestore": "Restore from the paper copy",
      "lock.damaged": "Enter the recovery code from your printed sheet and a new word. The lock record is rebuilt, the code is used up; the damaged record stays on the device, untouched.",
      "lock.damagedNone": "This device has nothing to rebuild the lock record from. Nothing has been erased."
    },
    ru: {
      "lock.damagedSay": "Запись замка на этом устройстве повреждена. Ничего не стёрто: написанное на месте и запечатано. Восстановите запись по бумажной копии.",
      "lock.damagedRestore": "Восстановить по бумажной копии",
      "lock.damaged": "Введите код восстановления с напечатанного листа и новое слово. Запись замка соберётся заново, код будет израсходован; повреждённая запись останется на устройстве нетронутой.",
      "lock.damagedNone": "На этом устройстве не из чего собрать запись замка. Ничего не стёрто."
    },
    ee: {
      "lock.damagedSay": "Selle seadme luku kirje on kahjustatud. Midagi pole kustutatud: kirjutatu on alles ja pitseeritud. Taasta kirje paberkoopia järgi.",
      "lock.damagedRestore": "Taasta paberkoopia järgi",
      "lock.damaged": "Sisesta prinditud lehelt taastekood ja uus sõna. Luku kirje pannakse uuesti kokku, kood kulub ära; kahjustatud kirje jääb seadmesse puutumata.",
      "lock.damagedNone": "Sellel seadmel pole millestki luku kirjet uuesti kokku panna. Midagi pole kustutatud."
    }
  });
})();
