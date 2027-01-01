/* sys.baby OS — core/strings-chistota.js
 * Новые слова архива «Чистота» (v178-H4b, основатель 11.11.2026): через
 * window.sbAddStrings, как у пакетов «Дома» (strings-*.js), — таблица strings.js
 * держит прежние ключи, правки её значений объявлены в tools/strings-text-edits.json.
 *   set.switch.on/off      — тумблер словами «да · нет» (D-840-WORDS-SWITCHES);
 *   set.general.noteTouch  — строка Общего на касании без обещания клавиш (D-842);
 *   clock.cal.hintPointer  — подсказка календаря при мыши: «выберите», а не «коснитесь» (обход п.25);
 *   voice.bell (поверх strings-voice.js) — заголовок подноса выпуска строчными (обход п.27);
 *   meet.win.title/first.skip/first.go и set.tab.meet (поверх strings-meet.js) — знакомство строчными (обход п.37);
 *   welcome.hintPointer    — подсказка приветственной заметки при мыши (обход п.38);
 *   k.everywhere           — «искать везде» в палитре, когда кроме поиска ничего нет (глубокий аудит Б-11, D-878);
 *   ec.count.few           — «2 отзвука» (обход п.51); fv.unitTiny — «меньше килобайта» (п.48).
 *   lock.about.body, tip.privacy, set.privacy.leavesBody, set.about.networkValue, set.about.note — ПРАВДА О ПРИВАТНОСТИ (D-1434-PRIVACY-TRUTH,
 *   основатель 25.11.2026: «переписываем честно»): всё хранится на устройстве; наружу уходят только зашифрованные капли
 *   Шёпота через почтальонов и то, что человек сам отправляет или передаёт; все выходы — раздел «наружу»
 *   (shared/outward.data.js). Прежние «ни одного запроса наружу» / «ничего не покидает эту сессию» спорили с описью.
 *   sc.expose, sc.terminal — без «Экспозе» и «История терминала» (осмотр H4e4 п.13).
 *   note.placeholder, clock.cal.hint — строчными (осмотр оболочки H4e4 п.4, п.18; ee — на «teie», как стол, п.10);
 *   acc.k.password — «слово», а не «пароль» (D-1433, термины основателя 25.11.2026: «„слово“ вместо „пароль“ везде»).
 * Охраняется tools/i18n-chistota-check.mjs (ru/en/ee у каждого ключа). */
(function () {
  if (typeof window.sbAddStrings !== "function") return;
  window.sbAddStrings({
    en: {
      "set.tab.app": "get the app",
      "set.app.android": "One tap: the button above, then «Install» in the browser window.",
      "set.app.ios": "In Safari: «Share», then «Add to Home Screen». On newer iPhones tap «⋯» first.",
      "set.app.pc": "Computer",
      "set.app.pcSub": "Chrome or Edge: one tap. Safari on a Mac: «File», then «Add to Dock».",
      "set.privacy.steps": "remember the last 200 steps",
      "set.privacy.stepsSub": "The rewind line under the top bar. On this device only, under your lock.",
      "set.privacy.stepsAsk": "Turn it off? The remembered steps will be erased. Your things stay in place.",
      "set.privacy.stepsOff": "turn off",
      /* D-1843-V187-BOARD-FIXES: что остаётся открытым — копия повреждённой записи замка (D-1823); новое слово — в пакете (D-1832). */
      "lock.stays.sysbaby.lock.v1.damaged": "a copy of a damaged lock record, kept when the lock was restored from the paper copy: the same open lock parameters, never your things — nothing is erased",
      /* v187 (D-1832-NEW-WORDS-IN-PACK): проверка системы в Настройках и «почта занята» — новые слова живут в пакете, не в strings.js */
      "set.tab.check": "system check", "set.check.fail": "The check module did not load. Reload the page.", "ml.fail.busy": "Mail is busy right now — try again in a minute.",
      /* раунд 17 (основатель 30.11.2026): имя «personal home», время B и «показывать дату», «попробовать снова» (28c), «версии» в «о системе» */
      "set.appearance.showDate": "show the date", "set.appearance.showDateSub": "The weekday and the day beside the time in the top bar", "clock.showDate": "show the date in the bar", "win.retry": "try again", "set.about.versions": "versions", "set.about.versionsCount": "versions released: {n}", "set.about.versionDay": "day {n}", "cc.lightTheme": "light and theme", "sk.openKey": "↵ open", "sk.foot": "↑↓ choose · ↵ open · esc close", "set.about.homeAge": "your home: {count} days", "set.about.homeAge.one": "your home: {count} day", "set.about.homeAge.few": "your home: {count} days", "set.about.homeAge.many": "your home: {count} days",
      "acc.k.password": "word",
      "note.placeholder": "write something…", "clock.cal.hint": "touch a date — a note for that day appears on the desk.",
      "sc.expose": "every window at once", "sc.terminal": "earlier terminal commands",
      "lock.about.body": "sys.baby is your personal home in the browser. Everything lies only on this device, locked with your word: without it neither your records nor even their names can be read. Only sealed Whisper drops go out, through the postmen — and whatever you send or hand over yourself.",
      "tip.privacy": "Everything is kept on this device.",
      "set.privacy.leavesBody": "Everything is kept on this device: no server, no sync. Only sealed Whisper drops leave it, through the postmen — and whatever you send or hand over yourself. Every exit is listed under “outward”. A copy of your data is made only by you, below.",
      "set.about.networkValue": "no analytics, no tracking, no calls home. Only sealed Whisper drops go out, through the postmen — and whatever you send or hand over yourself. Pages you open in Browser talk to their own sites. Every exit is listed under “outward”.",
      "set.about.note": "Systems here live in this browser, not on a server. Only what the “outward” list names ever leaves it.",
      "set.switch.on": "on", "set.switch.off": "off",
      "set.general.noteTouch": "open anything — through search; windows — in the top bar",
      "clock.cal.hintPointer": "a date — a note for that day",
      "voice.bell": "evening edition",
      "meet.win.title": "getting acquainted", "meet.first.skip": "skip", "meet.first.go": "enter the home", "set.tab.meet": "getting acquainted",
      "welcome.hintPointer": "click an empty spot to leave your own",
      "ec.count.few": "{n} echoes", "fv.unitTiny": "under a kilobyte",
      "k.everywhere": "search everywhere"
    },
    ru: {
      "set.tab.app": "скачать приложение",
      "set.app.android": "Одно касание: кнопка выше, затем «Установить» в окне браузера.",
      "set.app.ios": "«Поделиться», затем «На экран „Домой“». На новых айфонах сначала «⋯».",
      "set.app.pc": "Компьютер",
      "set.app.pcSub": "Обычно одно нажатие. На «Маке», если кнопка молчит: меню «Файл», затем «Добавить в док».",
      "set.privacy.steps": "помнить последние 200 шагов",
      "set.privacy.stepsSub": "Линия отката под верхней панелью. Только на этом устройстве, под вашим замком.",
      "set.privacy.stepsAsk": "Выключить? Память шагов сотрётся. Сами вещи останутся на месте.",
      "set.privacy.stepsOff": "выключить",
      /* D-1843-V187-BOARD-FIXES: что остаётся открытым — копия повреждённой записи замка (D-1823); новое слово — в пакете (D-1832). */
      "lock.stays.sysbaby.lock.v1.damaged": "копия повреждённой записи замка, сохранённая при восстановлении по бумажной копии: те же открытые параметры замка, а не ваши вещи, — ничего не стирается",
      /* v187 (D-1832-NEW-WORDS-IN-PACK): проверка системы в Настройках и «почта занята» — новые слова живут в пакете, не в strings.js */
      "set.tab.check": "проверка системы", "set.check.fail": "Модуль проверки не загрузился. Перезагрузите страницу.", "ml.fail.busy": "Почта сейчас занята — попробуйте через минуту.",
      /* раунд 17 (основатель 30.11.2026): имя «personal home», время B и «показывать дату», «попробовать снова» (28c), «версии» в «о системе» */
      "set.appearance.showDate": "показывать дату", "set.appearance.showDateSub": "День недели и число рядом со временем в панели", "clock.showDate": "показывать дату в панели", "win.retry": "попробовать снова", "set.about.versions": "версии", "set.about.versionsCount": "выпущено версий: {n}", "set.about.versionDay": "день {n}", "cc.lightTheme": "свет и тема", "sk.openKey": "↵ открыть", "sk.foot": "↑↓ выбрать · ↵ открыть · ⎋ закрыть", "set.about.homeAge": "вашему дому {count} дней", "set.about.homeAge.one": "вашему дому {count} день", "set.about.homeAge.few": "вашему дому {count} дня", "set.about.homeAge.many": "вашему дому {count} дней",
      "acc.k.password": "слово",
      "note.placeholder": "напишите что-нибудь…", "clock.cal.hint": "коснитесь даты — на столе появится заметка на этот день.",
      "sc.expose": "все окна разом", "sc.terminal": "прежние команды терминала",
      "lock.about.body": "Это ваш личный дом в браузере. Всё лежит только на этом устройстве и заперто вашим словом: без него не прочитать ни записей, ни даже их названий. Наружу уходят только зашифрованные капли Шёпота через почтальонов — и то, что вы сами отправляете или передаёте.",
      "tip.privacy": "Всё хранится на этом устройстве.",
      "set.privacy.leavesBody": "Всё хранится на этом устройстве: сервера и синхронизации нет. Наружу уходят только зашифрованные капли Шёпота через почтальонов — и то, что вы сами отправляете или передаёте. Все выходы названы в разделе «наружу». Копию данных делаете только вы, ниже.",
      "set.about.networkValue": "ни аналитики, ни слежения, ни звонков домой. Наружу уходят только зашифрованные капли Шёпота через почтальонов — и то, что вы сами отправляете или передаёте; страницы, открытые в браузере, говорят со своими сайтами. Все выходы — в разделе «наружу».",
      "set.about.note": "Системы здесь живут в этом браузере, а не на сервере. Наружу уходит только то, что названо в разделе «наружу».",
      "set.switch.on": "да", "set.switch.off": "нет",
      "set.general.noteTouch": "открыть что угодно — через поиск; окна — в шапке",
      "clock.cal.hintPointer": "дата — заметка на этот день",
      "voice.bell": "вечерний выпуск",
      "meet.win.title": "знакомство", "meet.first.skip": "пропустить", "meet.first.go": "войти в дом", "set.tab.meet": "знакомство",
      "welcome.hintPointer": "{V:коснись|коснитесь} пустого места, чтобы оставить свою",   /* доска H4b: одна тихая строка «коснитесь» и у мыши (welcome-note-once, D-851) */
      "ec.count.few": "{n} отзвука", "fv.unitTiny": "меньше килобайта",
      "k.everywhere": "искать везде"
    },
    ee: {
      "set.tab.app": "laadi rakendus alla",
      "set.app.android": "Üks puudutus: nupp üleval, seejärel «Installi» brauseri aknas.",
      "set.app.ios": "Safaris: «Jaga», seejärel «Lisa avakuvale». Uuematel iPhone’idel esmalt «⋯».",
      "set.app.pc": "Arvuti",
      "set.app.pcSub": "Chrome või Edge: üks vajutus. Safari Macis: «Fail», seejärel «Lisa Docki».",
      "set.privacy.steps": "mäleta viimast 200 sammu",
      "set.privacy.stepsSub": "Tagasikerimise joon ülariba all. Ainult selles seadmes, teie luku all.",
      "set.privacy.stepsAsk": "Kas lülitada välja? Meeles olevad sammud kustutatakse. Asjad ise jäävad alles.",
      "set.privacy.stepsOff": "lülita välja",
      /* D-1843-V187-BOARD-FIXES: что остаётся открытым — копия повреждённой записи замка (D-1823); новое слово — в пакете (D-1832). */
      "lock.stays.sysbaby.lock.v1.damaged": "rikutud luku kirje koopia, mis jäeti alles luku taastamisel paberkoopiast: samad luku avatud parameetrid, mitte sinu asjad — midagi ei kustutata",
      /* v187 (D-1832-NEW-WORDS-IN-PACK): проверка системы в Настройках и «почта занята» — новые слова живут в пакете, не в strings.js */
      "set.tab.check": "süsteemi kontroll", "set.check.fail": "Kontrollimoodul ei laadinud. Laadi leht uuesti.", "ml.fail.busy": "Post on praegu hõivatud — proovige minuti pärast uuesti.",
      /* раунд 17 (основатель 30.11.2026): имя «personal home», время B и «показывать дату», «попробовать снова» (28c), «версии» в «о системе» */
      "set.appearance.showDate": "näita kuupäeva", "set.appearance.showDateSub": "Nädalapäev ja kuupäev kellaaja kõrval ülaribal", "clock.showDate": "näita ribal kuupäeva", "win.retry": "proovi uuesti", "set.about.versions": "versioonid", "set.about.versionsCount": "välja antud versioone: {n}", "set.about.versionDay": "päev {n}", "cc.lightTheme": "valgus ja teema", "sk.openKey": "↵ ava", "sk.foot": "↑↓ vali · ↵ ava · ⎋ sulge", "set.about.homeAge": "teie kodu: {count} päeva", "set.about.homeAge.one": "teie kodu: {count} päev", "set.about.homeAge.few": "teie kodu: {count} päeva", "set.about.homeAge.many": "teie kodu: {count} päeva",
      "acc.k.password": "sõna",
      "note.placeholder": "kirjutage midagi…", "clock.cal.hint": "puudutage kuupäeva — lauale ilmub selle päeva märge.",
      "sc.expose": "kõik aknad korraga", "sc.terminal": "terminali varasemad käsud",
      "lock.about.body": "sys.baby on sinu isiklik kodu brauseris. Kõik on ainult selles seadmes ja lukus sinu sõnaga: ilma selleta ei saa lugeda ei kirjeid ega isegi nende nimesid. Välja lähevad ainult Sosina pitseeritud tilgad postiljonide kaudu — ja see, mida ise saadad või edasi annad.",
      "tip.privacy": "Kõik hoitakse selles seadmes.",
      "set.privacy.leavesBody": "Kõik hoitakse selles seadmes: serverit ega sünkroonimist pole. Välja lähevad ainult Sosina pitseeritud tilgad postiljonide kaudu — ja see, mida te ise saadate või edasi annate. Kõik väljapääsud on nimetatud jaotises „välja”. Andmete koopia teete ainult teie, allpool.",
      "set.about.networkValue": "ei analüütikat, ei jälgimist, ei kõnet koju. Välja lähevad ainult Sosina pitseeritud tilgad postiljonide kaudu — ja see, mida te ise saadate või edasi annate; Brauseris avatud lehed suhtlevad oma saitidega. Kõik väljapääsud on jaotises „välja”.",
      "set.about.note": "Süsteemid elavad siin selles brauseris, mitte serveris. Välja läheb ainult see, mida nimekiri „välja” nimetab.",
      "set.switch.on": "jah", "set.switch.off": "ei",
      "set.general.noteTouch": "ava ükskõik mida — otsingu kaudu; aknad — päises",
      "clock.cal.hintPointer": "kuupäev — selle päeva märge",
      "voice.bell": "õhtune väljaanne",
      "meet.win.title": "tutvus", "meet.first.skip": "jäta vahele", "meet.first.go": "sisene koju", "set.tab.meet": "tutvus",
      "welcome.hintPointer": "klõpsake tühjal kohal, et jätta oma märge",
      "ec.count.few": "{n} kaja", "fv.unitTiny": "alla kilobaidi",
      "k.everywhere": "otsi kõikjalt"
    }
  });
})();
