/* sys.baby OS — core/versions.js
 * ВЕРСИИ ДОМА (основатель 30.11.2026: в «о системе» — все выпущенные версии с самой первой и что изменилось в каждой).
 * Только данные, новые сверху. Подпись — как её показывает система: «0.0.<сборка> · <имя выпуска>» (у ранних — только номер).
 * История на русском собрана из журналов сборок (scratchpad/versions/versions.json); en и ee — короткие переводы.
 * approx: дата известна приблизительно (показывается со знаком «≈»).
 * Рисует Настройки → «о системе» (apps/settings/settings.js, versionsMarkup). Новый выпуск — одна запись сверху.
 * ОТКАТ: снять этот файл, тег в os/index.html и раздел в settings.js. */
(function () {
  "use strict";
  /* «печать + день жизни» (основатель 30.11.2026): у каждой версии — своя печать 4×4 и «день N» от начала дома.
     Начало дома — 06.06.2026, это «день 1» (основатель 30.11.2026): N = дней между датами + 1 (13.08.2026 — день 69).
     Имена выпусков (H4e…, 0.0.x) остаются только в данных ниже, на экран не выводятся.
     RELEASE_DATE — день выпуска этой сборки; ставится при упаковке (одно место). */
  var START_DATE = "2026-06-06";
  var RELEASE_DATE = "2026-12-08";
  window.sbVersionsStart = START_DATE;
  window.sbVersions = [
    {
      "build": "0.0.182",
      "name": "H4g",
      "date": "@RELEASE@",
      "approx": false,
      "ru": [
        "Сайты клиентов — своей проверкой."
      ],
      "en": [
        "Client sites: their own checks."
      ],
      "ee": [
        "Klientide saidid: oma kontroll."
      ]
    },
    {
      "build": "0.0.181",
      "name": "H4f",
      "date": "2026-12-10",
      "approx": false,
      "ru": [
        "Текст крупнее и читается легче: одна шкала размеров для всей системы.",
        "Быстрая панель: Очаг и Светлица переключаются прямо в ней, все восемь тем — одним касанием, и ничего не налезает друг на друга.",
        "Светлица получила ту же верхнюю панель, что и Очаг, и ровный свет лампы.",
        "Окна, знак и имя — в одном виде; список версий в «о системе» свёрнут.",
        "Колёса сейфа вращаются вместе; ворота гаснут, только когда прорисованы все печати."
      ],
      "en": [
        "Larger, easier text: one size scale for the whole system.",
        "Control centre: switch between Hearth and Sunroom right there, and every one of the eight themes with a single tap; nothing overlaps any more.",
        "Sunroom now has the same top bar as Hearth, and the lamp glows evenly.",
        "Windows, the mark and the name share one look; the version list in “about” is folded.",
        "The safe’s wheels turn together; the door fades only once every seal is drawn."
      ],
      "ee": [
        "Suurem ja kergemini loetav tekst: üks suuruste skaala kogu süsteemile.",
        "Juhtpaneel: Kolde ja Päikesetoa vahel saab vahetada otse seal ning kõiki kaheksat teemat ühe puudutusega; miski ei kattu enam.",
        "Päikesetoal on nüüd sama ülariba kui Koldel ja lamp põleb ühtlaselt.",
        "Aknad, märk ja nimi on ühes stiilis; versioonide loend „süsteemist“ on kokku volditud.",
        "Seifi rattad pöörlevad koos; uks hääbub alles siis, kui kõik pitserid on joonistatud."
      ]
    },
    {
      "build": "0.0.180",
      "name": "H4e8",
      "date": "2026-12-01",
      "approx": false,
      "ru": [
        "Единый новый вид: окна, меню и подносы с общими скруглениями и одной «плёнкой» внутри; новые кнопки на всех экранах.",
        "Новая верхняя панель: знак-лампа, имя и колокол одной плиткой, время стало тише и чище, а дату можно включить в настройках; новый пульт; ползунки и выбор «да · нет» в одном стиле.",
        "У ворот — те же окна, что на столе; список языков у ворот; новый рисунок «войти без слова».",
        "Исправлено: на телефоне снова все три кнопки окна; после регистрации загрузка появляется сразу; в «Шифре» все печати загораются; «открыть» срабатывает с первого касания.",
        "Исправлено: столы больше не теряются при переходе из пульта в «инструменты»; смайлики на телефоне видны над клавиатурой."
      ],
      "en": [
        "One new look: windows, menus and trays share one rounding and one film inside; new buttons on every screen.",
        "A new top bar: the lamp mark, your name and the bell in one tile; the time is quieter, and you can turn the date on in Settings; a new control centre; sliders and “yes · no” in one style.",
        "At the door, the same windows as on the desk; a language list at the door; a new picture for “enter without a word”.",
        "Fixed: all three window buttons are back on the phone; loading appears right after sign-up; every seal lights up in “Cipher”; “open” works on the first tap.",
        "Fixed: desks are no longer lost when you go from the control centre to “tools”; smileys stay above the keyboard on a phone."
      ],
      "ee": [
        "Üks uus ilme: aknad, menüüd ja kandikud ühiste nurkade ja ühe kilega sees; uued nupud igal ekraanil.",
        "Uus ülariba: lambimärk, teie nimi ja kell ühel plaadil; kellaaeg on vaiksem ja kuupäeva saab sisse lülitada seadetes; uus juhtpaneel; liugurid ja „jah · ei“ ühes stiilis.",
        "Uksel samad aknad mis laual; keelte loend uksel; uus pilt „sisene ilma sõnata“ jaoks.",
        "Parandatud: telefonis on taas kõik kolm aknanuppu; laadimine ilmub kohe pärast registreerimist; „Šifris“ süttivad kõik pitserid; „ava“ töötab esimesest puudutusest.",
        "Parandatud: lauad ei kao enam, kui lähete juhtpaneelist „tööriistadesse“; emotikonid on telefonis klaviatuuri kohal."
      ]
    },
    {
      "build": "0.0.180",
      "name": "H4e6",
      "date": "2026-11-28",
      "approx": false,
      "ru": [
        "Ворота: «Войти» словом — без слоя загрузки; загрузка нового дома — живой рисунок, и только после принятого слова.",
        "Вход «Шифр»: закрашиваются все печати и круги, без приближения.",
        "Калькулятор крупный и по центру; ряд инструментов не просвечивает сквозь окна; одно касание звезды — один перелёт между столами.",
        "Календарь прижат кверху под полосой; быстрое меню компактнее."
      ],
      "en": [
        "The door: signing in with your word has no loading layer; a new home loads with a live drawing, only after your word is accepted.",
        "The “Cipher” entry fills every seal and every ring, with no zoom.",
        "The calculator is large and centred; the tools row no longer shows through windows; one tap on a star means one move between desks.",
        "The calendar sits right under the bar; the quick menu is more compact."
      ],
      "ee": [
        "Uks: sõnaga sisenemisel pole laadimiskihti; uus kodu laadib elava joonisega, alles pärast sõna vastuvõtmist.",
        "„Šifri“ sisenemine värvib kõik pitserid ja ringid, ilma suurenduseta.",
        "Kalkulaator on suur ja keskel; tööriistade rida ei paista akendest läbi; üks puudutus tähel on üks üleminek laudade vahel.",
        "Kalender on otse riba all; kiirmenüü on kompaktsem."
      ]
    },
    {
      "build": "0.0.180",
      "name": "H4e5",
      "date": "2026-11-26",
      "approx": false,
      "ru": [
        "Перелёт «Звёзды» между столами — на всех устройствах; крупное время — на столе инструментов, время в верхней панели всегда.",
        "Вход быстрее: слово растягивается один раз и заранее, ответ ворот виден сразу.",
        "«Шёпот»: живая тень собеседника рядом, голосовые письма, живые смайлики в письмах.",
        "Окна в цвет быстрого меню; правдивые слова о приватности; в Настройках — выключатель голоса дома."
      ],
      "en": [
        "The “Stars” move between desks works on every device; the large clock lives on the tools desk, and the time in the top bar is always there.",
        "Signing in is faster: your word is prepared once and ahead of time, and the door answers at once.",
        "Whisper: a live shadow of the other person beside you, voice letters, living smileys in letters.",
        "Windows in the colour of the quick menu; honest words about privacy; a switch for the home’s voice in Settings."
      ],
      "ee": [
        "„Tähtede“ üleminek laudade vahel töötab igal seadmel; suur kell on tööriistade laual ja kellaaeg ülaribal on alati näha.",
        "Sisenemine on kiirem: sõna valmistatakse ette üks kord ja varakult, uks vastab kohe.",
        "Sosin: vestluskaaslase elav vari kõrval, häälkirjad, elavad emotikonid kirjades.",
        "Aknad kiirmenüü värvi; ausad sõnad privaatsusest; seadetes on kodu hääle lüliti."
      ]
    },
    {
      "build": "0.0.180",
      "name": "H4e4",
      "date": "2026-11-25",
      "approx": false,
      "ru": [
        "Несколько столов: переход «в глубину» со звёздной шкалой справа; инструменты — на отдельном последнем столе.",
        "Вход и первое слово больше не замирают на слабом телефоне.",
        "Открытые приложения — в одном месте: на малом экране полка, на большом — значки в верхней панели.",
        "Новая загрузка при регистрации и тихий индикатор загрузки внутри системы."
      ],
      "en": [
        "Several desks: a move “into depth” with a scale of stars on the right; the tools have their own last desk.",
        "Signing in and the first word no longer freeze on a slow phone.",
        "Open apps are in one place: a shelf on a small screen, icons in the top bar on a large one.",
        "New loading at sign-up and a quiet loading sign inside the system."
      ],
      "ee": [
        "Mitu lauda: üleminek „sügavusse“ ja tähtede skaala paremal; tööriistadel on oma viimane laud.",
        "Sisenemine ja esimene sõna ei hangu enam aeglases telefonis.",
        "Avatud rakendused on ühes kohas: väikesel ekraanil riiul, suurel ikoonid ülaribal.",
        "Uus laadimine registreerimisel ja vaikne laadimismärk süsteemi sees."
      ]
    },
    {
      "build": "0.0.180",
      "name": "H4e3",
      "date": "2026-11-19",
      "approx": false,
      "ru": [
        "«Шёпот» — защищённая переписка (первый шаг); система называется «sys.baby personal world» (позже переименовали в «personal home»).",
        "Светлый режим «Светлица»: четыре темы — Окно, Зенит, Берег, Лазурь; Океан теперь «под водой» и легче на планшете.",
        "Гость видит ту же тему, что и обычный стол; окно во весь экран из того же стекла; пульт открывается под своей кнопкой.",
        "Исправлено: две вкладки больше не стирают разговор; время на столе не прыгает; полоса внизу планшета убрана."
      ],
      "en": [
        "Whisper, private messaging (first step); the system is called “sys.baby personal world” (later renamed “personal home”).",
        "Light mode “Light room”: four themes — Window, Zenith, Shore, Azure; Ocean is now “under water” and lighter on a tablet.",
        "A guest sees the same theme as the usual desk; a full-screen window is made of the same glass; the control centre opens under its own button.",
        "Fixed: two tabs no longer wipe a conversation; the time on the desk no longer jumps; the strip at the bottom of a tablet is gone."
      ],
      "ee": [
        "Sosin, privaatne kirjavahetus (esimene samm); süsteemi nimi on „sys.baby personal world“ (hiljem nimetati ümber „personal home“).",
        "Hele režiim „Valgustuba“: neli teemat — Aken, Seniit, Rand, Taevasina; Ookean on nüüd „vee all“ ja tahvelarvutis kergem.",
        "Külaline näeb sama teemat mis tavaline laud; täisekraanil aken on samast klaasist; juhtpaneel avaneb oma nupu all.",
        "Parandatud: kaks vahekaarti ei kustuta enam vestlust; kellaaeg laual ei hüple; riba tahvelarvuti allservas on kadunud."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H4e",
      "date": "2026-11-16",
      "approx": false,
      "ru": [
        "На столе часы и время заката без касаний; двенадцать инструментов и одна ручка «инструменты» (ручку позже убрали).",
        "Океан и Аврора дышат, у касаний — новые анимации; у Океана нет контура планеты.",
        "«Фонарь» теперь называется «Помощь», знак — сердце.",
        "Убрана полоса внизу экрана; поля окон — тёмное стекло."
      ],
      "en": [
        "The desk shows a clock and the sunset time without a tap; twelve tools and one “tools” handle (the handle was later removed).",
        "Ocean and Aurora breathe, and touches have new animations; Ocean has no planet outline.",
        "“Lantern” is now called “Help”, and its sign is a heart.",
        "The strip at the bottom of the screen is gone; window fields are dark glass."
      ],
      "ee": [
        "Laual on kell ja päikeseloojangu aeg ilma puudutuseta; kaksteist tööriista ja üks „tööriistade“ käepide (käepide eemaldati hiljem).",
        "Ookean ja Aurora hingavad, puudutustel on uued animatsioonid; Ookeanil pole planeedi piirjoont.",
        "„Latern“ on nüüd „Abi“ ja selle märk on süda.",
        "Riba ekraani allservas on kadunud; aknaväljad on tumedast klaasist."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H4d",
      "date": "2026-11-16",
      "approx": false,
      "ru": [
        "Смайлики стали живыми: восемь наборов, четыре размера, в любой строке ввода, без мерцания.",
        "Таймер, секундомер и будильник — в ряду инструментов стола.",
        "«Замок» больше не отдельное приложение: он живёт в Настройках, в разделе «ключи и замок».",
        "Убрана пыль на крупных цифрах и в меню инструментов; убраны вертикальные полосы на фоне Океана и Авроры."
      ],
      "en": [
        "Smileys come alive: eight sets, four sizes, in any text field, without flicker.",
        "The timer, stopwatch and alarm are in the desk’s tools row.",
        "“Lock” is no longer a separate app: it lives in Settings, under “keys and lock”.",
        "No more dust on large digits and in the tools menu; no vertical stripes behind Ocean and Aurora."
      ],
      "ee": [
        "Emotikonid ärkasid ellu: kaheksa komplekti, neli suurust, igas tekstiväljas, ilma värelemiseta.",
        "Taimer, stopper ja äratus on laua tööriistade reas.",
        "„Lukk“ ei ole enam eraldi rakendus: see elab seadetes jaotises „võtmed ja lukk“.",
        "Suurtel numbritel ja tööriistade menüüs pole enam tolmu; Ookeani ja Aurora taustal pole püsttriipe."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H4c",
      "date": "2026-11-14",
      "approx": false,
      "ru": [
        "Тема «Тайник»: поле как на витрине, печати проступают от касания, пыль разлетается.",
        "Верхней полосы нет: знаки лежат прямо на поле во всех темах.",
        "Текст крупнее и контрастнее во всей системе; исправлен сбой фона."
      ],
      "en": [
        "The “Hideaway” theme: a field like the showcase, seals that appear at a touch, dust that scatters.",
        "There is no top strip: the signs lie right on the field in every theme.",
        "Text is larger and clearer across the system; a background glitch is fixed."
      ],
      "ee": [
        "Teema „Peidik“: väli nagu vitriinil, puudutusel ilmuvad pitserid, tolm lendab laiali.",
        "Ülemist riba pole: märgid on otse väljal igas teemas.",
        "Tekst on kogu süsteemis suurem ja selgem; taustaviga on parandatud."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H4b",
      "date": "2026-11-13",
      "approx": false,
      "ru": [
        "Инструменты в центре стола: касание середины — строка «мысль или счёт»; счёт светом, дыхание, ожидание, счётчик, шум, солнце и луна, второй город.",
        "Один шрифт во всей системе, тихие подписи читаются в каждой теме, окна подстраиваются под содержимое.",
        "Исправлено: вопрос «Выйти?» не прячется; в Затмении заметка читается легче; окно копий говорит правду."
      ],
      "en": [
        "Tools in the middle of the desk: a tap in the centre opens a line for a thought or a sum; light sums, breathing, waiting, a counter, noise, sun and moon, a second city.",
        "One font across the system, quiet captions readable in every theme, windows that fit their content.",
        "Fixed: the “Leave?” question no longer hides; a note is easier to read in Eclipse; the copies window tells the truth."
      ],
      "ee": [
        "Tööriistad laua keskel: puudutus keskel avab rea mõtte või arvutuse jaoks; valgusarvutus, hingamine, ootamine, loendur, müra, päike ja kuu, teine linn.",
        "Üks font kogu süsteemis, vaiksed pealdised on loetavad igas teemas, aknad sobituvad sisuga.",
        "Parandatud: küsimus „Lahkuda?“ ei peitu enam; Varjutuses on märget kergem lugeda; koopiate aken räägib tõtt."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H4a",
      "date": "2026-11-12",
      "approx": false,
      "ru": [
        "Голос дома: короткие тёплые фразы светящейся пылью вместо всплывающих плашек; колокольчик — «вечерний выпуск».",
        "Знакомство: дом спрашивает по одному вопросу, обращается на «ты» или «вы»; в Настройках — раздел «Знакомство».",
        "Время на столе — «линии света» или «пыль света» (позже убрали); панель часов: календарь, таймер, секундомер, будильник.",
        "Ровно четыре темы — Тепло (позже его сменил «Тайник»), Океан, Аврора, Затмение; заметка на столе «светом по кромке»."
      ],
      "en": [
        "The home’s voice: short warm phrases in glowing dust instead of pop-ups; the bell is the “evening edition”.",
        "Getting acquainted: the home asks one question at a time and speaks to you formally or informally; a “getting acquainted” section in Settings.",
        "The time on the desk is “lines of light” or “dust of light” (later removed); the clock panel has a calendar, timer, stopwatch and alarm.",
        "Exactly four themes — Warmth (later replaced by “Hideaway”), Ocean, Aurora, Eclipse; a desk note with light along its edge."
      ],
      "ee": [
        "Kodu hääl: lühikesed soojad laused helendava tolmuna hüpikakende asemel; kell on „õhtune väljaanne“.",
        "Tutvumine: kodu küsib ühe küsimuse korraga ja pöördub teie poole sinatades või teietades; seadetes on jaotis „tutvumine“.",
        "Kellaaeg laual on „valguse jooned“ või „valguse tolm“ (hiljem eemaldatud); kellapaneelil on kalender, taimer, stopper ja äratus.",
        "Täpselt neli teemat — Soojus (hiljem asendas selle „Peidik“), Ookean, Aurora, Varjutus; laual olev märge valgusega serval."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H3c",
      "date": "2026-11-11",
      "approx": false,
      "ru": [
        "Новые значки «Свет внутри»; открытое приложение светится по кромке; окно открывается «лампой в окне».",
        "Извещение приходит светом из-под двери; нет яркого белого пятна в самых светлых кадрах тем.",
        "Тепло (позже его сменил «Тайник») по-настоящему тёплое по всему столу; окно — одно плотное стекло на любой ширине.",
        "Ворота пока только «Шифр»; пульт по умолчанию показывает крупные числа."
      ],
      "en": [
        "New “Light inside” icons; an open app glows along its edge; a window opens like a lamp in a window.",
        "A notification arrives as light from under a door; no bright white spot in the lightest frames of the themes.",
        "Warmth (later replaced by “Hideaway”) is truly warm across the desk; a window is one solid glass at any width.",
        "For now the door is “Cipher” only; the control centre shows large numbers by default."
      ],
      "ee": [
        "Uued „Valgus sees“ ikoonid; avatud rakendus helendab serval; aken avaneb nagu lamp aknas.",
        "Teade saabub valgusena ukse alt; teemade kõige heledamates kaadrites pole eredat valget laiku.",
        "Soojus (hiljem asendas selle „Peidik“) on kogu laual tõeliselt soe; aken on igal laiusel üks tihe klaas.",
        "Praegu on uks ainult „Šiffer“; juhtpaneel näitab vaikimisi suuri numbreid."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H3a",
      "date": "2026-11-09",
      "approx": false,
      "ru": [
        "Третья дверь, «Шифр», — по умолчанию для всех; дверь одинакова у каждого; «пароль» теперь везде называется «слово».",
        "«Защита мира» — один экран сразу после первого слова; имя в панели возвращается вместе с домом.",
        "Живые смайлики «Перламутр» в заметках и в «Передать».",
        "Новый вид «Синтез»: стеклянные значки стола, спокойное имя «Тихий жар», знак «Тлеющая черта», окна растягиваются за любой угол.",
        "Гость не оставляет записей на диске — всё остаётся в памяти вкладки."
      ],
      "en": [
        "A third door, “Cipher”, is the default for everyone; the door looks the same for everyone; “password” is now called “word” everywhere.",
        "“Protecting your world” is one screen right after the first word; your name returns to the bar together with your home.",
        "Living “Mother-of-pearl” smileys in notes and in Hand over.",
        "A new “Synthesis” look: glass desk icons, a calm name, a smouldering line sign, windows resize from any corner.",
        "A guest leaves nothing on disk — everything stays in the tab’s memory."
      ],
      "ee": [
        "Kolmas uks, „Šiffer“, on kõigile vaikimisi; uks on kõigil ühesugune; „parool“ on nüüd kõikjal „sõna“.",
        "„Teie maailma kaitse“ on üks ekraan kohe pärast esimest sõna; teie nimi tuleb ribale tagasi koos koduga.",
        "Elavad „Pärlmutri“ emotikonid märkmetes ja „Üleandmises“.",
        "Uus ilme „Süntees“: klaasist lauaikoonid, rahulik nimi, hõõguva joone märk, aknaid saab venitada igast nurgast.",
        "Külaline ei jäta kettale midagi — kõik jääb vahekaardi mällu."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H2e",
      "date": "2026-10-30",
      "approx": false,
      "ru": [
        "Новая дверь со сценами — «Собор» и «Порог»: слово набирается жемчужинами, детали двери лежат на полу сцены на любом экране (позже убрали).",
        "Набранное в системе не попадает в память браузера; раскрытый пароль исчезает вместе с вашим присутствием.",
        "Один поворот ключа закрывает систему во всех вкладках."
      ],
      "en": [
        "New doors with scenes, “Cathedral” and “Threshold”: your word is typed as pearls, and the door’s details lie on the scene floor on any screen (later removed).",
        "What you type in the system does not end up in the browser’s memory; a revealed password disappears when you step away.",
        "One turn of the key closes the system in every tab."
      ],
      "ee": [
        "Uued stseenidega uksed, „Katedraal“ ja „Lävi“: sõna trükitakse pärlitena ja ukse detailid on igal ekraanil stseeni põrandal (hiljem eemaldatud).",
        "Süsteemis trükitu ei jõua brauseri mällu; avatud parool kaob, kui te eemaldute.",
        "Üks võtmepööre sulgeb süsteemi kõigis vahekaartides."
      ]
    },
    {
      "build": "0.0.178",
      "name": "H1",
      "date": "2026-10-02",
      "approx": false,
      "ru": [
        "Хранилище стало одним целым: вещи лежат в общем защищённом складе.",
        "Устаревшая вкладка больше не может затереть свежие записи.",
        "У системы единая метка сборки — одна во всех местах."
      ],
      "en": [
        "Storage became one whole: things lie in one shared protected store.",
        "An old tab can no longer overwrite fresh records.",
        "The system has one build label, the same everywhere."
      ],
      "ee": [
        "Hoidla sai üheks tervikuks: asjad on ühes ühises kaitstud laos.",
        "Vana vahekaart ei saa enam värskeid kirjeid üle kirjutada.",
        "Süsteemil on üks järgu silt, kõikjal sama."
      ]
    },
    {
      "build": "0.0.177",
      "name": "",
      "date": "2026-09-30",
      "approx": false,
      "ru": [
        "Перед каждым необратимым действием система просит ваше слово.",
        "«Одна дверь»: все вещи — в одном защищённом хранилище."
      ],
      "en": [
        "Before any action that cannot be undone, the system asks for your word.",
        "“One door”: all your things are in one protected store."
      ],
      "ee": [
        "Enne iga pöördumatut toimingut küsib süsteem teie sõna.",
        "„Üks uks“: kõik teie asjad on ühes kaitstud hoidlas."
      ]
    },
    {
      "build": "0.0.174",
      "name": "",
      "date": "2026-09-29",
      "approx": false,
      "ru": [
        "«Кто стучался»: неверные попытки входа оставляют след, который виден только вам.",
        "Вход стал надёжнее на любом устройстве.",
        "Поделённое с кем-то остаётся на вашем устройстве; копия под замком восстанавливается на чистом браузере.",
        "Один сеанс — один дом: чужое слово не переключает открытую систему."
      ],
      "en": [
        "“Who knocked”: wrong sign-in attempts leave a trace that only you can see.",
        "Signing in is more reliable on any device.",
        "What you share stays on your device; a locked copy can be restored in a clean browser.",
        "One session, one home: someone else’s word does not switch an open system."
      ],
      "ee": [
        "„Kes koputas“: valed sisselogimiskatsed jätavad jälje, mida näete ainult teie.",
        "Sisenemine on igal seadmel töökindlam.",
        "Jagatu jääb teie seadmesse; lukustatud koopia saab taastada puhtas brauseris.",
        "Üks seanss, üks kodu: võõras sõna ei vaheta avatud süsteemi."
      ]
    },
    {
      "build": "0.0.167",
      "name": "",
      "date": "2026-09-28",
      "approx": false,
      "ru": [
        "Светлица — светлый вид системы, где читается каждая надпись.",
        "Фонарь: ещё шесть ситуаций, «Где я» — координаты для вызова помощи; бумажная копия кода восстановления.",
        "Пустые списки говорят правду; подсказки видны целиком; у каждой кнопки есть имя для чтеца экрана.",
        "Вопросы и подсказки звучат своим голосом системы."
      ],
      "en": [
        "Light room: a light look for the system where every caption is readable.",
        "Lantern: six more situations, “Where am I” gives coordinates for calling help; a paper copy of the recovery code.",
        "Empty lists tell the truth; hints are shown in full; every button has a name for screen readers.",
        "Questions and hints speak in the system’s own voice."
      ],
      "ee": [
        "Valgustuba: süsteemi hele ilme, kus iga pealdis on loetav.",
        "Latern: veel kuus olukorda, „Kus ma olen“ annab abi kutsumiseks koordinaadid; taastekoodi paberkoopia.",
        "Tühjad loendid räägivad tõtt; vihjed on näha tervikuna; igal nupul on nimi ekraanilugeja jaoks.",
        "Küsimused ja vihjed kõlavad süsteemi enda häälega."
      ]
    },
    {
      "build": "0.0.161",
      "name": "",
      "date": "2026-09-27",
      "approx": false,
      "ru": [
        "Первый экран — вход; регистрация называется «Первое слово»; по умолчанию предлагается фраза из шести слов.",
        "Вход открывается быстро и надёжно на любом устройстве.",
        "Опасное действие — только после свежего подтверждения.",
        "Фонарь первым спрашивает «Что случилось?» и ведёт к нужной помощи; в Настройках видно замок и копии."
      ],
      "en": [
        "The first screen is sign-in; sign-up is called “First word”; a six-word phrase is suggested by default.",
        "Sign-in opens quickly and reliably on any device.",
        "A risky action happens only after a fresh confirmation.",
        "Lantern asks “What happened?” first and leads to the right help; the lock and copies are visible in Settings."
      ],
      "ee": [
        "Esimene ekraan on sisenemine; registreerimine on „Esimene sõna“; vaikimisi pakutakse kuuesõnalist fraasi.",
        "Sisenemine avaneb kiiresti ja töökindlalt igal seadmel.",
        "Ohtlik toiming toimub ainult pärast värsket kinnitust.",
        "Latern küsib kõigepealt „Mis juhtus?“ ja juhatab õige abini; seadetes on näha lukk ja koopiad."
      ]
    },
    {
      "build": "0.0.155",
      "name": "",
      "date": "2026-09-26",
      "approx": false,
      "ru": [
        "Записи с тысячами заметок больше не тормозят.",
        "Систему можно поставить на экран одним нажатием там, где браузер это позволяет.",
        "У системы один адрес; полное имя — «sys.baby private OS» (позже переименовали в «personal home»).",
        "«Живучесть»: система честно говорит, где она живёт и что пропадёт вместе с браузером."
      ],
      "en": [
        "Notes with thousands of entries no longer slow down.",
        "You can put the system on your screen with one tap where the browser allows it.",
        "The system has one address; its full name is “sys.baby private OS” (later renamed “personal home”).",
        "“Survival”: the system says honestly where it lives and what would be lost with the browser."
      ],
      "ee": [
        "Tuhandete kirjetega märkmed ei aeglustu enam.",
        "Süsteemi saab ühe puudutusega ekraanile panna, kus brauser seda lubab.",
        "Süsteemil on üks aadress; täisnimi on „sys.baby private OS“ (hiljem nimetati ümber „personal home“).",
        "„Ellujäämine“: süsteem ütleb ausalt, kus ta elab ja mis kaoks koos brauseriga."
      ]
    },
    {
      "build": "0.0.150",
      "name": "",
      "date": "2026-09-25",
      "approx": false,
      "ru": [
        "Вход надёжнее; замок можно привязать к защищённому чипу устройства.",
        "«Эстафета»: система помнит, где вы остановились, и возвращает вас на то же место.",
        "«В дом»: систему можно поставить на экран телефона.",
        "«Свидетель» показывает, что на самом деле ушло наружу; свет Фонаря идёт на весь экран."
      ],
      "en": [
        "Signing in is more reliable; the lock can be tied to your device’s secure chip.",
        "“Relay”: the system remembers where you stopped and brings you back there.",
        "“Home”: you can put the system on your phone’s home screen.",
        "“Witness” shows what actually went outside; Lantern’s light fills the whole screen."
      ],
      "ee": [
        "Sisenemine on töökindlam; luku saab siduda seadme turvakiibiga.",
        "„Teatejooks“: süsteem mäletab, kus te pooleli jäite, ja viib teid sinna tagasi.",
        "„Koju“: süsteemi saab panna telefoni avaekraanile.",
        "„Tunnistaja“ näitab, mis tegelikult välja läks; Laterna valgus täidab kogu ekraani."
      ]
    },
    {
      "build": "0.0.145",
      "name": "",
      "date": "2026-09-23",
      "approx": false,
      "ru": [
        "Код восстановления: забытое слово больше не значит потерю дома.",
        "Живая копия: переданная вещь знает, изменилась ли она.",
        "Сундук пополнился — пятьдесят подарков, в том числе Тихий дождь и Голос.",
        "Одна система выглядит одинаково на любом устройстве; каждая комната во весь экран стоит посередине."
      ],
      "en": [
        "Recovery code: a forgotten word no longer means losing your home.",
        "Live copy: a thing you handed over knows whether it has changed.",
        "The Chest grew to fifty gifts, including Quiet rain and Voice.",
        "One system looks the same on any device; every full-screen room stands in the middle."
      ],
      "ee": [
        "Taastekood: unustatud sõna ei tähenda enam kodu kaotust.",
        "Elav koopia: üleantud asi teab, kas see on muutunud.",
        "Kirst kasvas viiekümne kingini, nende seas Vaikne vihm ja Hääl.",
        "Üks süsteem näeb igal seadmel ühesugune välja; iga täisekraanil tuba on keskel."
      ]
    },
    {
      "build": "0.0.138",
      "name": "",
      "date": "2026-09-22",
      "approx": false,
      "ru": [
        "«Сундук»: раз в сутки система дарит одну вещь; пять слабых подарков заменены живыми.",
        "Вещь можно передать из комнаты в комнату одной кнопкой; любой файл Хранилища можно забрать себе.",
        "Замок бережёт и сеанс: без движения система закрывается сама.",
        "Комнаты входят в окно на телефоне без обрезки."
      ],
      "en": [
        "“Chest”: once a day the system gives you one thing; five weak gifts were replaced with living ones.",
        "A thing can be passed from room to room with one button; any Storage file can be saved to your device.",
        "The lock also guards the session: with no activity the system closes by itself.",
        "Rooms fit the window on a phone without cropping."
      ],
      "ee": [
        "„Kirst“: kord päevas kingib süsteem ühe asja; viis nõrka kinki asendati elavatega.",
        "Asja saab ühe nupuga toast tuppa anda; iga hoidla faili saab endale salvestada.",
        "Lukk hoiab ka seanssi: tegevuseta sulgub süsteem ise.",
        "Toad mahuvad telefonis aknasse ilma kärpimata."
      ]
    },
    {
      "build": "0.0.124",
      "name": "",
      "date": "2026-09-19",
      "approx": false,
      "ru": [
        "«Наружу» — опись всего, что система отправляет за пределы устройства; список нельзя увеличить молча.",
        "«Передать»: запечатанная передача по ссылке, без сервера; брошенный файл уходит в «Эхо», а не в никуда.",
        "Размеры букв и ширина строки приведены к шкале; тусклые надписи стали читаться.",
        "Система стала легче: файл обновления похудел на треть."
      ],
      "en": [
        "“Outward” lists everything the system sends beyond your device; the list cannot grow silently.",
        "“Hand over”: sealed hand-over by link, with no server; a dropped file goes to “Echoes”, not into nowhere.",
        "Letter sizes and line width follow one scale; faint captions became readable.",
        "The system got lighter: the update file shrank by a third."
      ],
      "ee": [
        "„Välja“ loetleb kõik, mida süsteem saadab väljapoole seadet; loendit ei saa vaikselt suurendada.",
        "„Üleandmine“: pitseeritud üleandmine lingiga, ilma serverita; maha visatud fail läheb „Kajadesse“, mitte eikuhugi.",
        "Tähesuurused ja rea laius järgivad ühte skaalat; tuhmid pealdised muutusid loetavaks.",
        "Süsteem muutus kergemaks: uuendusfail kahanes kolmandiku võrra."
      ]
    },
    {
      "build": "0.0.101",
      "name": "",
      "date": "2026-09-15",
      "approx": false,
      "ru": [
        "Фонарь стал прибором, а не справочником: один шаг на весь экран.",
        "Приложение «Ключи»: пароли не хранятся, а выводятся — красть нечего.",
        "Окно «Замок» с живыми плитками (позже «Замок» переехал в Настройки); второй ключ — файл.",
        "На заметке появилась печать: виден миг, когда слова запираются."
      ],
      "en": [
        "Lantern became a tool rather than a handbook: one step fills the screen.",
        "The “Keys” app: passwords are not stored but derived — there is nothing to steal.",
        "A “Lock” window with live tiles (the Lock later moved into Settings); a second key as a file.",
        "A note now shows a seal: you can see the moment your words get locked."
      ],
      "ee": [
        "Latern sai tööriistaks, mitte käsiraamatuks: üks samm täidab ekraani.",
        "Rakendus „Võtmed“: paroole ei hoita, need tuletatakse — midagi pole varastada.",
        "„Luku“ aken elavate plaatidega (lukk kolis hiljem seadetesse); teine võti failina.",
        "Märkmel on nüüd pitser: näete hetke, mil sõnad lukustatakse."
      ]
    },
    {
      "build": "0.0.94",
      "name": "",
      "date": "2026-09-13",
      "approx": false,
      "ru": [
        "Будильник, который не может обмануть: звук отчитывается о себе.",
        "Можно задать второе, запасное слово: оно открывает отдельный дом.",
        "Проигрыватель снят со стола; заметка на столе — предмет, развёрнутая — лист.",
        "Система проверена по всем комнатам: лишнее убрано."
      ],
      "en": [
        "An alarm that cannot deceive: the sound reports on itself.",
        "You can set a second, spare word: it opens a separate home.",
        "The player left the desk; a note on the desk is an object, an open note is a sheet.",
        "Every room was checked: what was unnecessary is gone."
      ],
      "ee": [
        "Äratus, mis ei saa petta: heli annab endast aru.",
        "Saate määrata teise, varusõna: see avab eraldi kodu.",
        "Pleier lahkus laualt; märge laual on ese, avatud märge on leht.",
        "Iga tuba kontrolliti: üleliigne on kadunud."
      ]
    },
    {
      "build": "0.0.93",
      "name": "",
      "date": "2026-08-28",
      "approx": true,
      "ru": [
        "Появился замок: всё написанное запирается по-настоящему; несколько шифров и один пароль.",
        "Можно уйти, не оставив следов, и система честно говорит, что остаётся.",
        "«Интернета нет. Ничего не изменилось» — система работает без сети и говорит об этом.",
        "Фонарь — то, что берут в руки, когда гаснет свет; комната «Угли» (позже — «Затмение»); полный экран — переключателем в панели и в Настройках."
      ],
      "en": [
        "The lock arrived: everything you write is truly locked; several ciphers and one password.",
        "You can leave without a trace, and the system says honestly what stays.",
        "“No internet. Nothing has changed” — the system works offline and says so.",
        "Lantern is what you reach for when the lights go out; the “Embers” room (later “Eclipse”); full screen through a switch in the bar and in Settings."
      ],
      "ee": [
        "Tuli lukk: kõik kirjutatu lukustatakse päriselt; mitu šifrit ja üks parool.",
        "Saate lahkuda jälgi jätmata ja süsteem ütleb ausalt, mis jääb.",
        "„Internetti pole. Midagi ei muutunud“ — süsteem töötab võrguta ja ütleb seda.",
        "Latern on see, mille järele haarate, kui tuled kustuvad; tuba „Söed“ (hiljem „Varjutus“); täisekraan lülitiga ribal ja seadetes."
      ]
    },
    {
      "build": "0.0.75",
      "name": "",
      "date": "2026-08-26",
      "approx": false,
      "ru": [
        "Комнаты живут по кругу суток: обои идут по времени дня; есть праздник — «год света за две минуты» (позже убрали).",
        "Удалённое улетает в «Эхо»: обещание системы стало видно глазами.",
        "Система живёт, когда сети нет; приходит пустой, без чужих примеров.",
        "Заметка — облачко с ровными полями; часы сделаны из того же материала, что и знак; ползунок — это свет, который прибавляют.",
        "Сторону кнопок окна выбираете вы — одна для всех окон."
      ],
      "en": [
        "Rooms follow the day: wallpapers move with the time of day; there is a celebration, “a year of light in two minutes” (later removed).",
        "Deleted things fly to “Echoes”: the system’s promise became visible.",
        "The system lives without a network and arrives empty, without someone else’s examples.",
        "A note is a cloud with even margins; the clock is made of the same material as the mark; a slider is light you turn up.",
        "You choose which side the window buttons are on — one side for all windows."
      ],
      "ee": [
        "Toad järgivad päeva: taustapildid liiguvad päeva ajaga; on pidu, „valguse aasta kahe minutiga“ (hiljem eemaldatud).",
        "Kustutatu lendab „Kajadesse“: süsteemi lubadus sai nähtavaks.",
        "Süsteem elab ilma võrguta ja saabub tühjana, ilma võõraste näideteta.",
        "Märge on ühtlaste veeristega pilv; kell on märgiga samast materjalist; liugur on valgus, mida lisate.",
        "Aknanuppude külje valite teie — üks kõigile akendele."
      ]
    },
    {
      "build": "0.0.66",
      "name": "",
      "date": "2026-08-25",
      "approx": false,
      "ru": [
        "Заметка стала настоящим окном со своим заголовком; клавиатура двигает взгляд, а не заметку.",
        "В Хранилище можно принести файл; просмотр файлов встроен в систему.",
        "Срок заметки пишется словами; первое открытие приложения больше не ощущается.",
        "Удаление спрашивает там, где это уместно, и не мешает полному экрану."
      ],
      "en": [
        "A note became a real window with its own title; the keyboard moves your view, not the note.",
        "You can bring a file into Storage; a file viewer is built into the system.",
        "A note’s due time is written in words; opening an app for the first time no longer feels slow.",
        "Deleting asks where it makes sense and does not get in the way of full screen."
      ],
      "ee": [
        "Märge sai päris aknaks oma pealkirjaga; klaviatuur liigutab vaadet, mitte märget.",
        "Hoidlasse saab faili tuua; failivaatur on süsteemi sisse ehitatud.",
        "Märkme tähtaeg on kirjutatud sõnadega; rakenduse esmakordne avamine ei tundu enam aeglane.",
        "Kustutamine küsib seal, kus see on mõistlik, ega sega täisekraani."
      ]
    },
    {
      "build": "0.0.54",
      "name": "",
      "date": "2026-08-24",
      "approx": false,
      "ru": [
        "Окна открываются быстрее — вровень с самым быстрым движением в системе.",
        "Мебель стола говорит на одном языке оформления; кнопка стола не гуляет по экрану.",
        "Прокрутка не сбрасывается при обновлении панели; на экран не попадает незаконченное — занавес ждёт готового стола.",
        "Живые обои расходуют меньше сил и гаснут, только когда их не видно."
      ],
      "en": [
        "Windows open faster, as fast as the quickest movement in the system.",
        "The desk furniture speaks one design language; the desk button no longer wanders around the screen.",
        "Scrolling is not reset when a panel updates; nothing unfinished reaches the screen — the curtain waits for a ready desk.",
        "Live wallpapers use less power and dim only when they cannot be seen."
      ],
      "ee": [
        "Aknad avanevad kiiremini, nii kiiresti kui süsteemi kiireim liikumine.",
        "Laua mööbel räägib ühte kujunduskeelt; laua nupp ei rända enam ekraanil.",
        "Kerimine ei lähe paneeli uuenedes algusesse; ekraanile ei jõua midagi poolikut — eesriie ootab valmis lauda.",
        "Elavad taustapildid kulutavad vähem jõudu ja tuhmuvad ainult siis, kui neid pole näha."
      ]
    },
    {
      "build": "0.0.47",
      "name": "",
      "date": "2026-08-20",
      "approx": false,
      "ru": [
        "У системы одна настоящая версия — 0.0: она одинакова в «О системе» и везде, где показывается.",
        "Рабочий стол слушается руки: значки стоят там, где вы их поставили, заметка двигается как окно, есть «убрать всё со стола».",
        "На телефоне вернулся док — полка открытых приложений; «Турбо» живёт в верхней панели.",
        "Извещения рассказывают о событиях, а не о вашем же нажатии; окна движутся с одной скоростью."
      ],
      "en": [
        "The system has one real version, 0.0: the same in “About” and everywhere it is shown.",
        "The desk follows your hand: icons stay where you put them, a note moves like a window, and there is “clear the desk”.",
        "The dock is back on the phone — a shelf of open apps; “Turbo” lives in the top bar.",
        "Notifications tell you about events, not about your own taps; windows move at one speed."
      ],
      "ee": [
        "Süsteemil on üks päris versioon, 0.0: sama „Süsteemist“ jaotises ja kõikjal, kus seda näidatakse.",
        "Laud kuulab kätt: ikoonid jäävad sinna, kuhu need panite, märge liigub nagu aken ja on „korista laud“.",
        "Telefonis on dokk tagasi — avatud rakenduste riiul; „Turbo“ elab ülaribal.",
        "Teated räägivad sündmustest, mitte teie enda puudutustest; aknad liiguvad ühe kiirusega."
      ]
    },
    {
      "build": "0.0.45",
      "name": "",
      "date": "2026-08-19",
      "approx": false,
      "ru": [
        "Система получила имя «sys.baby OS» (позже переименовали в «personal home») и слоган «only you and your system, baby».",
        "Вход и регистрация работают по-настоящему, без сервера; есть вход гостем.",
        "Язык принадлежит системе: выбор — две буквы (позже — словом «Язык» и списком).",
        "Первое приложение системы — «Шаблон» (позже убрали). Загрузка стала честным измерением, а не спектаклем."
      ],
      "en": [
        "The system got its name, “sys.baby OS” (later renamed “personal home”), and the slogan “only you and your system, baby”.",
        "Sign-in and sign-up really work, without a server; there is a guest entry.",
        "Language belongs to the system: the choice is two letters (later the word “Language” and a list).",
        "The system’s first app is “Template” (later removed). Loading became an honest measurement, not a show."
      ],
      "ee": [
        "Süsteem sai nime „sys.baby OS“ (hiljem nimetati ümber „personal home“) ja loosungi „only you and your system, baby“.",
        "Sisenemine ja registreerimine töötavad päriselt, ilma serverita; on külalise sissepääs.",
        "Keel kuulub süsteemile: valik on kaks tähte (hiljem sõna „Keel“ ja loend).",
        "Süsteemi esimene rakendus on „Mall“ (hiljem eemaldatud). Laadimine sai ausaks mõõtmiseks, mitte etenduseks."
      ]
    },
    {
      "build": "0.0.44",
      "name": "",
      "date": "2026-08-17",
      "approx": false,
      "ru": [
        "Две главные кнопки первого экрана — одного размера; док не закрывает нижние строки окон: содержимое прокручивается с запасом.",
        "Финский — четвёртый язык сайта (сама система остаётся на трёх).",
        "Подписи и тексты в системе стали правдивее: ничего не обещано сверх того, что есть."
      ],
      "en": [
        "The two main buttons of the first screen are the same size; the dock no longer covers the bottom lines of windows.",
        "Finnish is the site’s fourth language (the system itself stays in three).",
        "Captions and texts became more truthful: nothing is promised beyond what exists."
      ],
      "ee": [
        "Esimese ekraani kaks peamist nuppu on ühesuurused; dokk ei kata enam akende alumisi ridu.",
        "Soome keel on saidi neljas keel (süsteem ise jääb kolmekeelseks).",
        "Pealdised ja tekstid muutusid tõesemaks: midagi ei lubata üle selle, mis on olemas."
      ]
    },
    {
      "build": "0.0.33",
      "name": "",
      "date": "2026-08-16",
      "approx": true,
      "ru": [
        "Исправлен узор на фоне и выделение при касании на телефоне; убран системный выбор цвета.",
        "Система везде называет себя одним именем.",
        "Док больше не прячется с экрана насовсем — он затихает и возвращается."
      ],
      "en": [
        "Fixed the background pattern and the tap highlight on a phone; the system colour picker is gone.",
        "The system calls itself by one name everywhere.",
        "The dock no longer hides from the screen for good — it goes quiet and comes back."
      ],
      "ee": [
        "Parandatud taustamuster ja puudutuse esiletõst telefonis; süsteemi värvivalik on kadunud.",
        "Süsteem nimetab end kõikjal ühe nimega.",
        "Dokk ei peitu enam ekraanilt jäädavalt — see vaikib ja tuleb tagasi."
      ]
    },
    {
      "build": "0.0.25",
      "name": "",
      "date": "2026-08-15",
      "approx": true,
      "ru": [
        "Верхняя панель вернулась на место, а у телефона появился собственный, более удобный вид.",
        "Диалоговые окна снова закрываются, как нужно.",
        "Работающей программе достаётся больше места на экране.",
        "Ничего лишнего не уходит в интернет: внутренние файлы закрыты от отправки."
      ],
      "en": [
        "The top bar is back in place, and the phone got its own, more convenient look.",
        "Dialogs close properly again.",
        "A running program gets more room on the screen.",
        "Nothing extra goes to the internet: internal files are closed to sending."
      ],
      "ee": [
        "Ülariba on tagasi omal kohal ja telefon sai oma, mugavama ilme.",
        "Dialoogid sulguvad taas korralikult.",
        "Töötav programm saab ekraanil rohkem ruumi.",
        "Midagi üleliigset ei lähe internetti: sisemised failid on saatmise eest suletud."
      ]
    },
    {
      "build": "0.0.21",
      "name": "",
      "date": "2026-08-14",
      "approx": false,
      "ru": [
        "Настройки меняются в реальном времени: переключили в одном месте — сразу видно в другом.",
        "Окна и док «собираются светом» из точки касания; под дверью появился свет.",
        "У почты появилась настоящая дверь; режим «во весь экран» стал вести себя как положено.",
        "После обновления система сразу показывает новую версию, а не старые файлы."
      ],
      "en": [
        "Settings change in real time: switch something in one place and you see it in another at once.",
        "Windows and the dock “gather from light” at the point you touch; light appeared under the door.",
        "Mail got a real door; full-screen mode behaves as it should.",
        "After an update the system shows the new version at once, not old files."
      ],
      "ee": [
        "Seaded muutuvad reaalajas: lülitate ühes kohas ja näete seda kohe teises.",
        "Aknad ja dokk „kogunevad valgusest“ puudutuse kohas; ukse alla ilmus valgus.",
        "Postil on päris uks; täisekraani režiim käitub nagu peab.",
        "Pärast uuendust näitab süsteem kohe uut versiooni, mitte vanu faile."
      ]
    },
    {
      "build": "0.0.20",
      "name": "",
      "date": "2026-08-13",
      "approx": true,
      "ru": [
        "Самая ранняя версия с записями; сборки 1–19 не сохранены.",
        "Сайт и рабочий стол в браузере на трёх языках: эстонском, английском и русском.",
        "Если скрипты не загрузились, страница всё равно показывает главное, а не пустой чёрный экран.",
        "Заголовок первого экрана стал обычным читаемым шрифтом; на телефоне всплывающие сообщения уходят вниз, к доку."
      ],
      "en": [
        "The earliest version on record; builds 1–19 were not kept.",
        "The site and the desk in the browser in three languages: Estonian, English and Russian.",
        "If scripts fail to load, the page still shows the essentials, not an empty black screen.",
        "The first screen’s title is in a plain readable font; on a phone, pop-up messages move down to the dock."
      ],
      "ee": [
        "Varaseim versioon, millest on kirjed; järke 1–19 pole säilitatud.",
        "Sait ja laud brauseris kolmes keeles: eesti, inglise ja vene.",
        "Kui skriptid ei laadi, näitab leht ikkagi peamist, mitte tühja musta ekraani.",
        "Esimese ekraani pealkiri on lihtsas loetavas kirjas; telefonis liiguvad hüpikteated alla doki juurde."
      ]
    }
  ];
  window.sbVersions.forEach(function (v) { if (v.date === "@RELEASE@") v.date = RELEASE_DATE; });
})();
