/* ОПИСЬ ВЫХОДОВ НАРУЖУ — ЕДИНСТВЕННЫЙ ИСТОЧНИК (D-221).
 *
 * Лежит в shared/, потому что её читают ДВОЕ: окно «Наружу» в системе и
 * закон tools/outward-check.mjs. Держать её в spec/ было нельзя — spec не
 * публикуется, и окну пришлось бы иметь вторую копию. Две копии описи
 * расходятся, и обе продолжают называться описью.
 *
 * Правила полей — в поле _ ниже. Опись не может вырасти молча: прибор
 * обходит дерево и требует, чтобы каждое место, откуда код ходит наружу,
 * было здесь названо.
 */
window.SB_OUTWARD = {
  "_": [
    "ОПИСЬ ВЫХОДОВ НАРУЖУ. Единственный источник для окна «Наружу» и предмет",
    "закона tools/outward-check.mjs.",
    "",
    "side: self — к своему же адресу; third — к чужому хозяину; hand — адрес",
    "называет сам человек. byHand: false значит «система ходит сама».",
    "Самоходная дверь обязана иметь toggle ИЛИ noToggleWhy с настоящей причиной.",
    "",
    "Опись охраняет ЗАПРОСЫ, которые делает код. Обычная ссылка <a href> сюда",
    "не входит: её адрес виден до нажатия и она ничего не уносит.",
    "",
    "default: 'on'/'off' — с чем дверь живёт, пока человек не трогал выключатель.",
    "Самоходная дверь К ЧУЖОМУ ХОЗЯИНУ обязана быть 'off' — это закон, а не вкус.",
    "",
    "what / who — на каждом языке ОС, как и title (D-253). Раньше они были только",
    "по-русски и выходили на английский и эстонский экран как есть."
  ],
  "doors": [
    {
      "id": "browser-frame",
      "title": {
        "ru": "Браузер — страница в рамке",
        "en": "Browser — a page in the frame",
        "ee": "Brauser — leht raamis"
      },
      "where": [
        "os/apps/browser/browser.js:237"
      ],
      "side": "hand",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "Адрес, который вы сами назвали, и всё, что обычно уходит при открытии страницы: ваш адрес в сети, вид браузера, размер экрана, ваши cookies того сайта.",
        "en": "The address you typed yourself, and everything that normally leaves when a page opens: your network address, your browser type, your screen size, your cookies for that site.",
        "ee": "Aadress, mille ise sisestasid, ja kõik, mis lehe avamisel tavaliselt lahkub: sinu võrguaadress, brauseri tüüp, ekraani suurus, sinu küpsised sellel saidil."
      },
      "who": {
        "ru": "Тот сайт и его хозяева. sys.baby не видит ничего: рамка чужая, читать её изнутри страницы нельзя.",
        "en": "That site and its owners. sys.baby sees nothing: the frame belongs to them, and a page cannot read inside it.",
        "ee": "See sait ja selle omanikud. sys.baby ei näe midagi: raam on võõras ja lehe seest seda lugeda ei saa."
      }
    },
    {
      "id": "browser-tab",
      "title": {
        "ru": "Браузер — открыть настоящей вкладкой",
        "en": "Browser — open in a real tab",
        "ee": "Brauser — ava päris vahekaardil"
      },
      "where": [
        "os/apps/browser/browser.js"
      ],
      "side": "hand",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "То же самое, что и при обычном переходе по ссылке: адрес, который вы назвали, уходит вашему браузеру и дальше тому сайту.",
        "en": "The same as following any link: the address you typed goes to your browser and on to that site.",
        "ee": "Sama mis tavalise lingi avamisel: sinu sisestatud aadress läheb sinu brauserile ja edasi sellele saidile."
      },
      "who": {
        "ru": "Тот сайт. Это обычная вкладка вашего браузера, sys.baby к ней отношения не имеет.",
        "en": "That site. It is an ordinary tab of your browser; sys.baby has nothing to do with it.",
        "ee": "See sait. See on sinu brauseri tavaline vahekaart; sys.baby-l pole sellega mingit pistmist."
      }
    },
    {
      "id": "mail-own",
      "title": {
        "ru": "Письма — своей почтой",
        "en": "Letters — your own mail",
        "ee": "Kirjad — oma postiga"
      },
      "where": [
        "os/apps/mail/mail.js"
      ],
      "side": "hand",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "Адрес получателя, тема и текст письма — открытым текстом — уходят вашей почтовой программе, а через неё вашей почтовой службе.",
        "en": "The recipient's address, the subject and the letter's text — as plain text — go to your mail app, and through it to your mail service.",
        "ee": "Saaja aadress, teema ja kirja tekst — avatud tekstina — lähevad sinu postiprogrammile ja selle kaudu sinu postiteenusele."
      },
      "who": {
        "ru": "Ваша почтовая служба и получатель письма. sys.baby в этом пути не участвует и не знает, дошло ли письмо.",
        "en": "Your mail service and the recipient. sys.baby takes no part in this path and does not know whether the letter arrived.",
        "ee": "Sinu postiteenus ja kirja saaja. sys.baby selles teekonnas ei osale ega tea, kas kiri kohale jõudis."
      }
    },
    {
      "id": "door-mail",
      "title": {
        "ru": "О системе — письмо в дверь",
        "en": "About — a letter to the door",
        "ee": "Süsteemist — kiri uksele"
      },
      "where": [
        "os/apps/settings/settings.js:496"
      ],
      "side": "hand",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "Если вы нажмёте door@sys.baby в «О системе», ваша почтовая программа откроет письмо с заготовкой: метка сборки, вид браузера и язык системы — только они, и их можно стереть. Уходит то, что вы сами допишете и отправите.",
        "en": "If you press door@sys.baby in About, your mail app opens a letter with a template: the build tag, the browser type and the system's language — only these, and you can erase them. What leaves is what you write and send yourself.",
        "ee": "Kui vajutate jaotises „Süsteemist“ door@sys.baby, avab teie postiprogramm kirja eeltäidetud ridadega: järgu silt, brauseri tüüp ja süsteemi keel — ainult need ja neid võib kustutada. Lahkub see, mille ise kirjutate ja saadate."
      },
      "who": {
        "ru": "Ваша почтовая служба; Cloudflare, через который идёт почта домена sys.baby; и почтовый ящик основателя студии, куда письмо пересылается. Вашей системы в письме нет — она остаётся у вас.",
        "en": "Your mail service; Cloudflare, through which mail for the sys.baby domain passes; and the mailbox of the studio's founder, where the letter is forwarded. Your system is not in the letter — it stays with you.",
        "ee": "Teie postiteenus; Cloudflare, mille kaudu käib sys.baby domeeni post; ja stuudio asutaja postkast, kuhu kiri edasi saadetakse. Teie süsteemi kirjas ei ole — see jääb teile."
      }
    },
    {
      "id": "selfcheck-mail",
      "title": {
        "ru": "Проверка системы — сводка письмом",
        "en": "System check — the summary by e-mail",
        "ee": "Süsteemi kontroll — kokkuvõte e-postiga"
      },
      "where": [
        "os/core/selfcheck.js:450"
      ],
      "side": "hand",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "Если под сводкой «Проверки системы» вы нажмёте «отправить письмом», ваша почтовая программа откроет письмо на door@sys.baby. В нём ровно тот текст сводки, который вы видите: результаты проверок, версия, браузер и устройство в общих чертах. Содержимого заметок, файлов и клиентов там нет. Отправляете вы сами, письмо можно поправить или не отправлять.",
        "en": "If you press “send by e-mail” under the System check summary, your mail app opens a letter to door@sys.baby. It holds exactly the summary text you see: check results, the version, the browser and the device in general terms. No content of notes, files or clients. You send it yourself; you can edit it or not send it.",
        "ee": "Kui vajutate süsteemi kontrolli kokkuvõtte all „saada e-postiga“, avab teie postiprogramm kirja aadressile door@sys.baby. Selles on täpselt see kokkuvõtte tekst, mida näete: kontrollide tulemused, versioon, brauser ja seade üldjoontes. Märkmete, failide ja klientide sisu seal ei ole. Saadate ise; kirja võib muuta või jätta saatmata."
      },
      "who": {
        "ru": "Ваша почтовая служба; Cloudflare, через который идёт почта домена sys.baby; и почтовый ящик основателя студии, куда письмо пересылается.",
        "en": "Your mail service; Cloudflare, through which mail for the sys.baby domain passes; and the mailbox of the studio's founder, where the letter is forwarded.",
        "ee": "Teie postiteenus; Cloudflare, mille kaudu käib sys.baby domeeni post; ja stuudio asutaja postkast, kuhu kiri edasi saadetakse."
      }
    },
    {
      "id": "messenger-sealed",
      "title": {
        "ru": "Разговор — запечатанное сообщение",
        "en": "Whisper — a sealed message",
        "ee": "Sosin — pitseeritud sõnum"
      },
      "where": [
        "os/apps/messenger/messenger.js"
      ],
      "side": "hand",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "Строка «sb1:…», которую вы сами скопировали и отдали любой программе. Внутри — сообщение, запечатанное общим словом; без слова это шум.",
        "en": "The «sb1:…» text you copied yourself and gave to any app. Inside is the message, sealed with your shared word; without the word it is noise.",
        "ee": "Tekst «sb1:…», mille ise kopeerisid ja andsid mis tahes rakendusele. Sees on ühise sõnaga pitseeritud sõnum; ilma sõnata on see müra."
      },
      "who": {
        "ru": "Программа, которой вы доверили строку, видит только шум; прочесть сообщение может лишь тот, кто знает общее слово.",
        "en": "The app you trusted with the text sees only noise; only someone who knows the shared word can read the message.",
        "ee": "Rakendus, millele teksti usaldasid, näeb ainult müra; sõnumit saab lugeda ainult see, kes teab ühist sõna."
      }
    },
    {
      "id": "browser-search",
      "title": {
        "ru": "Браузер — поиск",
        "en": "Browser — search",
        "ee": "Brauser — otsing"
      },
      "where": [
        "os/apps/browser/browser.js:69"
      ],
      "side": "third",
      "byHand": true,
      "host": "duckduckgo.com",
      "what": {
        "ru": "Слова, которые вы набрали, если они не похожи на адрес. Они уходят в строке запроса к поисковой службе.",
        "en": "The words you typed, if they do not look like an address. They leave in the query string to the search service.",
        "ee": "Sinu sisestatud sõnad, kui need ei näe välja nagu aadress. Need lahkuvad päringureana otsinguteenusele."
      },
      "who": {
        "ru": "DuckDuckGo. Служба выбрана за то, что не ведёт истории поиска, но верить в это приходится ей, а не проверять.",
        "en": "DuckDuckGo. Chosen because it keeps no search history — but that is something you have to trust it on, not verify.",
        "ee": "DuckDuckGo. Valitud, sest see ei pea otsinguajalugu — kuid seda tuleb teenusel uskuda, mitte kontrollida."
      }
    },
    {
      "id": "letters",
      "title": {
        "ru": "Письма — отправка",
        "en": "Letters — sending",
        "ee": "Kirjad — saatmine"
      },
      "where": [
        "os/apps/mail/mail.js:947"
      ],
      "side": "self",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "Весь текст письма и его тема, канал и обратный адрес, которые вы вписали, язык системы и метка «Letters · sys.baby personal world». Имя вашего мира не уходит.",
        "en": "The full text of the letter and its subject, the channel and reply address you entered, the system language and the tag “Letters · sys.baby personal world”. The name of your world is not sent.",
        "ee": "Kirja kogu tekst ja teema, sinu sisestatud kanal ja vastusaadress, süsteemi keel ning silt „Letters · sys.baby personal world“. Sinu maailma nime ei saadeta."
      },
      "who": {
        "ru": "Тот, кто держит sys.baby: письмо принимает наш собственный адрес sys.baby/api/send — тот же, что у форм витрины, — и кладёт его в почтовый ящик sys.baby. Чужой службы форм посередине нет.",
        "en": "Whoever hosts sys.baby: the letter is received at our own address, sys.baby/api/send — the same one the showcase forms use — and placed in the sys.baby mailbox. No outside form service in between.",
        "ee": "See, kes sys.baby-d hoiab: kirja võtab vastu meie oma aadress sys.baby/api/send — sama, mida kasutavad vitriini vormid — ja paneb selle sys.baby postkasti. Võõrast vormiteenust vahel pole."
      }
    },
    {
      "id": "landing-form",
      "title": {
        "ru": "Витрина — форма связи",
        "en": "Showcase — contact form",
        "ee": "Esileht — kontaktivorm"
      },
      "where": [
        "index.php:8285"
      ],
      "side": "self",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "То, что вписано в форму на витрине (заявка, звонок, чат): имя, способ связи, текст, язык страницы, раздел, откуда отправлено, и от кого пришли, если это указано.",
        "en": "What was entered in a form on the showcase (order, callback, chat): name, how to reach you, the text, the page language, the section it was sent from, and who introduced you, if that was given.",
        "ee": "Mis vitriini vormi sisestati (tellimus, tagasihelistamine, vestlus): nimi, kontakt, tekst, lehe keel, osa, kust saadeti, ja soovitaja, kui see on märgitud."
      },
      "who": {
        "ru": "Тот, кто держит sys.baby: письмо принимает наш собственный адрес sys.baby/api/send и кладёт его в почтовый ящик sys.baby. Чужой службы форм посередине нет.",
        "en": "Whoever hosts sys.baby: the letter is received at our own address, sys.baby/api/send, and placed in the sys.baby mailbox. No outside form service in between.",
        "ee": "See, kes sys.baby-d hoiab: kirja võtab vastu meie oma aadress sys.baby/api/send ja paneb selle sys.baby postkasti. Võõrast vormiteenust vahel pole."
      }
    },
    {
      "id": "service-worker",
      "title": {
        "ru": "Служебный работник — загрузка системы",
        "en": "Service worker — loading the system",
        "ee": "Teenustööline — süsteemi laadimine"
      },
      "where": [
        "os/sw.js:81",
        "os/sw.js:100"
      ],
      "side": "self",
      "byHand": false,
      "host": "",
      "noToggleWhy": {
        "ru": "Выключателя быть не может: это и есть загрузка самой системы. Он ходит за теми же файлами, за которыми пришёл ваш браузер, и кладёт их в запас, чтобы система открывалась без сети. Выключить его — значит выключить систему; выключатель здесь был бы обманкой.",
        "en": "There can be no switch: this IS the loading of the system itself. It fetches the same files your browser came for and keeps them in reserve so the system opens without a network. Switching it off would mean switching the system off; a switch here would be a decoy.",
        "ee": "Lülitit ei saa olla: see ONGI süsteemi enda laadimine. See toob samad failid, mille järele sinu brauser tuli, ja hoiab neid varuks, et süsteem avaneks ilma võrguta. Selle väljalülitamine tähendaks süsteemi väljalülitamist; lüliti oleks siin pettekuju."
      },
      "what": {
        "ru": "Запрос за файлами самой системы: страница, стили, код приложений. Ровно то, что браузер запросил бы и без него.",
        "en": "A request for the system's own files: the page, the styles, the application code. Exactly what the browser would request without it.",
        "ee": "Päring süsteemi enda failide järele: leht, stiilid, rakenduste kood. Täpselt see, mida brauser küsiks ka ilma selleta."
      },
      "who": {
        "ru": "Тот, кто держит sys.baby, и посредник сети. Ни одного чужого хозяина.",
        "en": "Whoever hosts sys.baby, and the network intermediary. Not a single outside owner.",
        "ee": "See, kes sys.baby-d hoiab, ja võrgu vahendaja. Mitte ühtegi võõrast omanikku."
      },
      "default": "on",
      "defaultWhy": {
        "ru": "Это и есть загрузка самой системы; выключателя нет — см. причину рядом.",
        "en": "On by default: our own address, no outside owners, and a probe switched off would return a card that says “working” without knowing it. A third party would be off by default — there is none here.",
        "ee": "Vaikimisi sees: oma aadress, võõraid omanikke pole, ja väljalülitatud kontroll tagastaks kaardi, mis ütleb „töötab“ seda teadmata. Kolmas osapool oleks vaikimisi väljas — siin seda pole."
      }
    },
    {
      "id": "ark-self",
      "title": {
        "ru": "Ковчег — сборка системы в один файл",
        "en": "Ark — building the system into one file",
        "ee": "Laev — süsteemi kokkupanek ühte faili"
      },
      "where": [
        "os/apps/ark/ark.js:272"
      ],
      "side": "self",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "Когда вы нажимаете «Собрать ковчег», система берёт свои же файлы — страницу, стили, код комнат — там, откуда они уже пришли: у работника, если он их сохранил, иначе у своего адреса. Ничего не уходит: только забирается своё.",
        "en": "When you press “Build the ark”, the system takes its own files — the page, the styles, the rooms' code — from where they already came: from the service worker if it kept them, otherwise from its own address. Nothing leaves: it only fetches its own.",
        "ee": "Kui vajutad «Pane laev kokku», võtab süsteem oma failid — lehe, stiilid, tubade koodi — sealt, kust need juba tulid: teenustöötajalt, kui see need hoidis, muidu oma aadressilt. Midagi ei lähe välja: ainult oma tuuakse ära."
      },
      "who": {
        "ru": "Тот, кто держит sys.baby, — или никто, если файлы уже в запасе. Чужих хозяев нет.",
        "en": "Whoever hosts sys.baby — or nobody, if the files are already in reserve. No outside owners.",
        "ee": "See, kes sys.baby-d hoiab — või mitte keegi, kui failid on juba varus. Võõraid omanikke pole."
      }
    },
    {
      "id": "build-frame",
      "title": {
        "ru": "Build — витрина внутри окна",
        "en": "Build — the showcase inside a window",
        "ee": "Build — esileht akna sees"
      },
      "where": [
        "os/apps/build/build.js:73"
      ],
      "side": "self",
      "byHand": true,
      "host": "",
      "what": {
        "ru": "Витрина sys.baby открывается в рамке внутри окна: тот же сайт, тот же адрес.",
        "en": "The sys.baby showcase opens in a frame inside the window: same site, same address.",
        "ee": "sys.baby vitriin avaneb akna sees raamis: sama sait, sama aadress."
      },
      "who": {
        "ru": "Тот, кто держит sys.baby. Чужих хозяев здесь нет.",
        "en": "Whoever hosts sys.baby. No outside owners here.",
        "ee": "See, kes sys.baby-d hoiab. Võõraid omanikke siin pole."
      }
    },
    {
      "id": "smiles-sets",
      "title": {
        "ru": "Смайлики — свои наборы и окно наборов",
        "en": "Smileys — the system's own sets and the sets window",
        "ee": "Emotikonid — süsteemi enda komplektid ja komplektide aken"
      },
      "where": [
        "os/core/smiles.js:260",
        "os/core/smiles.js:546"
      ],
      "side": "self",
      "byHand": false,
      "host": "",
      "noToggleWhy": {
        "ru": "Выключателя нет: это файлы самой системы — стили наборов смайликов и страница выбора набора с того же адреса. Чужих хозяев здесь нет.",
        "en": "There is no switch: these are the system's own files — the smiley set styles and the set-picking page from the same address. No outside owners here.",
        "ee": "Lülitit pole: need on süsteemi enda failid — emotikonikomplektide stiilid ja komplekti valiku leht samalt aadressilt. Võõraid omanikke siin pole."
      },
      "what": {
        "ru": "Запрос за стилями набора смайликов и за страницей наборов — с того же адреса, что и вся система.",
        "en": "A request for a smiley set's styles and for the sets page — from the same address as the whole system.",
        "ee": "Päring emotikonikomplekti stiilide ja komplektide lehe järele — samalt aadressilt kui kogu süsteem."
      },
      "who": {
        "ru": "Тот, кто держит sys.baby, и посредник сети. Ни одного чужого хозяина.",
        "en": "Whoever hosts sys.baby, and the network intermediary. Not a single outside owner.",
        "ee": "See, kes sys.baby-d hoiab, ja võrgu vahendaja. Mitte ühtegi võõrast omanikku."
      },
      "default": "on",
      "defaultWhy": {
        "ru": "Свой адрес, чужих хозяев нет; выключателя нет — см. причину рядом.",
        "en": "On by default: our own address, no outside owners; there is no switch — see the reason beside it.",
        "ee": "Vaikimisi sees: oma aadress, võõraid omanikke pole; lülitit pole — vaata põhjust kõrval."
      }
    },
    {
      "id": "lazy-code",
      "title": {
        "ru": "Код по требованию — свои файлы системы",
        "en": "Code on demand — the system's own files",
        "ee": "Kood nõudmisel — süsteemi enda failid"
      },
      "where": [
        "os/core/lazy.js:18",
        "os/core/morg.js:19"
      ],
      "side": "self",
      "byHand": false,
      "host": "",
      "noToggleWhy": {
        "ru": "Выключателя нет: загрузчик берёт только файлы самой системы из своей таблицы (сейчас — проверку системы в Настройках), с того же адреса и с той же меткой выпуска.",
        "en": "There is no switch: the loader takes only the system's own files from its table (now the System check in Settings), from the same address and with the same release label.",
        "ee": "Lülitit pole: laadija võtab oma tabelist ainult süsteemi enda faile (praegu süsteemi kontroll seadetes), samalt aadressilt ja sama väljalaske märgisega."
      },
      "what": {
        "ru": "Запрос за файлом кода системы в момент, когда он нужен (например, «Проверка системы» открыта в Настройках), — с того же адреса, что и вся система.",
        "en": "A request for a system code file at the moment it is needed (for example, when the System check is opened in Settings) — from the same address as the whole system.",
        "ee": "Päring süsteemi koodifaili järele hetkel, mil seda vaja on (näiteks kui süsteemi kontroll avatakse seadetes) — samalt aadressilt kui kogu süsteem."
      },
      "who": {
        "ru": "Тот, кто держит sys.baby, и посредник сети. Ни одного чужого хозяина.",
        "en": "Whoever hosts sys.baby, and the network intermediary. Not a single outside owner.",
        "ee": "See, kes sys.baby-d hoiab, ja võrgu vahendaja. Mitte ühtegi võõrast omanikku."
      },
      "default": "on",
      "defaultWhy": {
        "ru": "Свой адрес, чужих хозяев нет; выключателя нет — см. причину рядом.",
        "en": "On by default: our own address, no outside owners; there is no switch — see the reason beside it.",
        "ee": "Vaikimisi sees: oma aadress, võõraid omanikke pole; lülitit pole — vaata põhjust kõrval."
      }
    },
    {
      "id": "birth-video",
      "title": {
        "ru": "«Рождение» — ролик и кадр на воротах",
        "en": "“Birth” — the clip and the still at the gate",
        "ee": "«Sünd» — klipp ja kaader väravas"
      },
      "where": [
        "os/core/birth.js:44",
        "os/core/birth.js:59"
      ],
      "side": "self",
      "byHand": false,
      "host": "",
      "noToggleWhy": {
        "ru": "Выключателя нет: это файлы самой системы — ролик «Рождение» и его неподвижный кадр из папки core/birth с того же адреса. Тише его делает уже существующий выбор «меньше движения»: тогда берётся только кадр, без ролика. Чужих хозяев здесь нет.",
        "en": "There is no switch: these are the system's own files — the “Birth” clip and its still frame from the core/birth folder at the same address. The existing “less motion” choice already makes it quieter: then only the still is taken, without the clip. No outside owners here.",
        "ee": "Lülitit pole: need on süsteemi enda failid — klipp «Sünd» ja selle liikumatu kaader kaustast core/birth samalt aadressilt. Juba olemasolev valik «vähem liikumist» teeb selle vaiksemaks: siis võetakse ainult kaader, ilma klipita. Võõraid omanikke siin pole."
      },
      "what": {
        "ru": "Пока ворота думают при регистрации, входе и переезде дома, система берёт свой ролик «Рождение» и его кадр — с того же адреса, что и вся система. Ничего не уходит: только забирается своё.",
        "en": "While the gate is thinking at sign-up, sign-in and a home move, the system takes its own “Birth” clip and its still — from the same address as the whole system. Nothing leaves: it only fetches its own.",
        "ee": "Kuni värav mõtleb registreerimisel, sisenemisel ja kodu kolimisel, võtab süsteem oma klipi «Sünd» ja selle kaadri — samalt aadressilt kui kogu süsteem. Midagi ei lähe välja: ainult oma tuuakse ära."
      },
      "who": {
        "ru": "Тот, кто держит sys.baby, и посредник сети — или никто, если файлы уже в запасе. Ни одного чужого хозяина.",
        "en": "Whoever hosts sys.baby, and the network intermediary — or nobody, if the files are already in reserve. Not a single outside owner.",
        "ee": "See, kes sys.baby-d hoiab, ja võrgu vahendaja — või mitte keegi, kui failid on juba varus. Mitte ühtegi võõrast omanikku."
      },
      "default": "on",
      "defaultWhy": {
        "ru": "Свой адрес, чужих хозяев нет; выключателя нет — см. причину рядом.",
        "en": "On by default: our own address, no outside owners; there is no switch — see the reason beside it.",
        "ee": "Vaikimisi sees: oma aadress, võõraid omanikke pole; lülitit pole — vaata põhjust kõrval."
      }
    },
    {
      "id": "shepot-postman-1",
      "title": {
        "ru": "Шёпот — почтальон relay.dwadziesciajeden.pl",
        "en": "Whisper — postman relay.dwadziesciajeden.pl",
        "ee": "Sosin — postiljon relay.dwadziesciajeden.pl"
      },
      "where": [
        "os/core/shepot/post.js"
      ],
      "side": "third",
      "byHand": true,
      "host": "relay.dwadziesciajeden.pl",
      "socket": true,
      "what": {
        "ru": "Только после вашего «Выйти на связь» в Шёпоте и пока окно открыто: ровным шагом уходят запечатанные капли одинакового размера (пятая часть конверта, по трём можно собрать письмо, по одной — ничего) и вопросы о каплях для вас. Имён, номеров и счетов в них нет. Уходит и то, что уходит при любом соединении: ваш адрес в сети и вид браузера.",
        "en": "Only after your “Go on the line” in Whisper and while the window is open: sealed drops of one size leave in an even rhythm (a fifth of an envelope; three rebuild a letter, one gives nothing), and questions about drops for you. They carry no names, numbers or accounts. What leaves with any connection leaves too: your network address and browser type.",
        "ee": "Ainult pärast sinu „Mine liinile“ Sosinas ja kuni aken on avatud: ühtlase sammuga lahkuvad ühesuurused pitseeritud tilgad (viiendik ümbrikust; kolmest saab kirja kokku, ühest mitte midagi) ja küsimused sulle mõeldud tilkade kohta. Nimesid, numbreid ega kontosid neis pole. Lahkub ka see, mis lahkub iga ühendusega: sinu võrguaadress ja brauseri tüüp."
      },
      "who": {
        "ru": "Хозяин почтальона relay.dwadziesciajeden.pl (Польша) — сторонний открытый узел сети Nostr, один из пяти утверждённых. Он видит ваш адрес подключения, время и метки капель; письма, собеседника и даже целого конверта он не видит. Для полной анонимности используйте VPN/Tor.",
        "en": "The owner of postman relay.dwadziesciajeden.pl (Poland) — an outside open node of the Nostr network, one of the five approved. It sees your connection address, the time and the drop marks; it does not see letters, your companion, or even a whole envelope. For full anonymity use a VPN or Tor.",
        "ee": "Postiljoni relay.dwadziesciajeden.pl omanik (Poola) — väline avatud Nostri võrgu sõlm, üks viiest kinnitatust. Ta näeb sinu ühenduse aadressi, aega ja tilkade märke; kirju, vestluskaaslast ega isegi tervet ümbrikku ta ei näe. Täieliku anonüümsuse jaoks kasuta VPN-i või Tori."
      }
    },
    {
      "id": "shepot-postman-2",
      "title": {
        "ru": "Шёпот — почтальон nos.lol",
        "en": "Whisper — postman nos.lol",
        "ee": "Sosin — postiljon nos.lol"
      },
      "where": [
        "os/core/shepot/post.js"
      ],
      "side": "third",
      "byHand": true,
      "host": "nos.lol",
      "socket": true,
      "what": {
        "ru": "Только после вашего «Выйти на связь» в Шёпоте и пока окно открыто: ровным шагом уходят запечатанные капли одинакового размера (пятая часть конверта, по трём можно собрать письмо, по одной — ничего) и вопросы о каплях для вас. Имён, номеров и счетов в них нет. Уходит и то, что уходит при любом соединении: ваш адрес в сети и вид браузера.",
        "en": "Only after your “Go on the line” in Whisper and while the window is open: sealed drops of one size leave in an even rhythm (a fifth of an envelope; three rebuild a letter, one gives nothing), and questions about drops for you. They carry no names, numbers or accounts. What leaves with any connection leaves too: your network address and browser type.",
        "ee": "Ainult pärast sinu „Mine liinile“ Sosinas ja kuni aken on avatud: ühtlase sammuga lahkuvad ühesuurused pitseeritud tilgad (viiendik ümbrikust; kolmest saab kirja kokku, ühest mitte midagi) ja küsimused sulle mõeldud tilkade kohta. Nimesid, numbreid ega kontosid neis pole. Lahkub ka see, mis lahkub iga ühendusega: sinu võrguaadress ja brauseri tüüp."
      },
      "who": {
        "ru": "Хозяин почтальона nos.lol (Германия) — сторонний открытый узел сети Nostr, один из пяти утверждённых. Он видит ваш адрес подключения, время и метки капель; письма, собеседника и даже целого конверта он не видит. Для полной анонимности используйте VPN/Tor.",
        "en": "The owner of postman nos.lol (Germany) — an outside open node of the Nostr network, one of the five approved. It sees your connection address, the time and the drop marks; it does not see letters, your companion, or even a whole envelope. For full anonymity use a VPN or Tor.",
        "ee": "Postiljoni nos.lol omanik (Saksamaa) — väline avatud Nostri võrgu sõlm, üks viiest kinnitatust. Ta näeb sinu ühenduse aadressi, aega ja tilkade märke; kirju, vestluskaaslast ega isegi tervet ümbrikku ta ei näe. Täieliku anonüümsuse jaoks kasuta VPN-i või Tori."
      }
    },
    {
      "id": "shepot-postman-3",
      "title": {
        "ru": "Шёпот — почтальон relay.primal.net",
        "en": "Whisper — postman relay.primal.net",
        "ee": "Sosin — postiljon relay.primal.net"
      },
      "where": [
        "os/core/shepot/post.js"
      ],
      "side": "third",
      "byHand": true,
      "host": "relay.primal.net",
      "socket": true,
      "what": {
        "ru": "Только после вашего «Выйти на связь» в Шёпоте и пока окно открыто: ровным шагом уходят запечатанные капли одинакового размера (пятая часть конверта, по трём можно собрать письмо, по одной — ничего) и вопросы о каплях для вас. Имён, номеров и счетов в них нет. Уходит и то, что уходит при любом соединении: ваш адрес в сети и вид браузера.",
        "en": "Only after your “Go on the line” in Whisper and while the window is open: sealed drops of one size leave in an even rhythm (a fifth of an envelope; three rebuild a letter, one gives nothing), and questions about drops for you. They carry no names, numbers or accounts. What leaves with any connection leaves too: your network address and browser type.",
        "ee": "Ainult pärast sinu „Mine liinile“ Sosinas ja kuni aken on avatud: ühtlase sammuga lahkuvad ühesuurused pitseeritud tilgad (viiendik ümbrikust; kolmest saab kirja kokku, ühest mitte midagi) ja küsimused sulle mõeldud tilkade kohta. Nimesid, numbreid ega kontosid neis pole. Lahkub ka see, mis lahkub iga ühendusega: sinu võrguaadress ja brauseri tüüp."
      },
      "who": {
        "ru": "Хозяин почтальона relay.primal.net (США (за Cloudflare)) — сторонний открытый узел сети Nostr, один из пяти утверждённых. Он видит ваш адрес подключения, время и метки капель; письма, собеседника и даже целого конверта он не видит. Для полной анонимности используйте VPN/Tor.",
        "en": "The owner of postman relay.primal.net (the USA (behind Cloudflare)) — an outside open node of the Nostr network, one of the five approved. It sees your connection address, the time and the drop marks; it does not see letters, your companion, or even a whole envelope. For full anonymity use a VPN or Tor.",
        "ee": "Postiljoni relay.primal.net omanik (USA (Cloudflare'i taga)) — väline avatud Nostri võrgu sõlm, üks viiest kinnitatust. Ta näeb sinu ühenduse aadressi, aega ja tilkade märke; kirju, vestluskaaslast ega isegi tervet ümbrikku ta ei näe. Täieliku anonüümsuse jaoks kasuta VPN-i või Tori."
      }
    },
    {
      "id": "shepot-postman-4",
      "title": {
        "ru": "Шёпот — почтальон relay.snort.social",
        "en": "Whisper — postman relay.snort.social",
        "ee": "Sosin — postiljon relay.snort.social"
      },
      "where": [
        "os/core/shepot/post.js"
      ],
      "side": "third",
      "byHand": true,
      "host": "relay.snort.social",
      "socket": true,
      "what": {
        "ru": "Только после вашего «Выйти на связь» в Шёпоте и пока окно открыто: ровным шагом уходят запечатанные капли одинакового размера (пятая часть конверта, по трём можно собрать письмо, по одной — ничего) и вопросы о каплях для вас. Имён, номеров и счетов в них нет. Уходит и то, что уходит при любом соединении: ваш адрес в сети и вид браузера.",
        "en": "Only after your “Go on the line” in Whisper and while the window is open: sealed drops of one size leave in an even rhythm (a fifth of an envelope; three rebuild a letter, one gives nothing), and questions about drops for you. They carry no names, numbers or accounts. What leaves with any connection leaves too: your network address and browser type.",
        "ee": "Ainult pärast sinu „Mine liinile“ Sosinas ja kuni aken on avatud: ühtlase sammuga lahkuvad ühesuurused pitseeritud tilgad (viiendik ümbrikust; kolmest saab kirja kokku, ühest mitte midagi) ja küsimused sulle mõeldud tilkade kohta. Nimesid, numbreid ega kontosid neis pole. Lahkub ka see, mis lahkub iga ühendusega: sinu võrguaadress ja brauseri tüüp."
      },
      "who": {
        "ru": "Хозяин почтальона relay.snort.social (Ирландия) — сторонний открытый узел сети Nostr, один из пяти утверждённых. Он видит ваш адрес подключения, время и метки капель; письма, собеседника и даже целого конверта он не видит. Для полной анонимности используйте VPN/Tor.",
        "en": "The owner of postman relay.snort.social (Ireland) — an outside open node of the Nostr network, one of the five approved. It sees your connection address, the time and the drop marks; it does not see letters, your companion, or even a whole envelope. For full anonymity use a VPN or Tor.",
        "ee": "Postiljoni relay.snort.social omanik (Iirimaa) — väline avatud Nostri võrgu sõlm, üks viiest kinnitatust. Ta näeb sinu ühenduse aadressi, aega ja tilkade märke; kirju, vestluskaaslast ega isegi tervet ümbrikku ta ei näe. Täieliku anonüümsuse jaoks kasuta VPN-i või Tori."
      }
    },
    {
      "id": "shepot-postman-5",
      "title": {
        "ru": "Шёпот — почтальон relay.nostr.wirednet.jp",
        "en": "Whisper — postman relay.nostr.wirednet.jp",
        "ee": "Sosin — postiljon relay.nostr.wirednet.jp"
      },
      "where": [
        "os/core/shepot/post.js"
      ],
      "side": "third",
      "byHand": true,
      "host": "relay.nostr.wirednet.jp",
      "socket": true,
      "what": {
        "ru": "Только после вашего «Выйти на связь» в Шёпоте и пока окно открыто: ровным шагом уходят запечатанные капли одинакового размера (пятая часть конверта, по трём можно собрать письмо, по одной — ничего) и вопросы о каплях для вас. Имён, номеров и счетов в них нет. Уходит и то, что уходит при любом соединении: ваш адрес в сети и вид браузера.",
        "en": "Only after your “Go on the line” in Whisper and while the window is open: sealed drops of one size leave in an even rhythm (a fifth of an envelope; three rebuild a letter, one gives nothing), and questions about drops for you. They carry no names, numbers or accounts. What leaves with any connection leaves too: your network address and browser type.",
        "ee": "Ainult pärast sinu „Mine liinile“ Sosinas ja kuni aken on avatud: ühtlase sammuga lahkuvad ühesuurused pitseeritud tilgad (viiendik ümbrikust; kolmest saab kirja kokku, ühest mitte midagi) ja küsimused sulle mõeldud tilkade kohta. Nimesid, numbreid ega kontosid neis pole. Lahkub ka see, mis lahkub iga ühendusega: sinu võrguaadress ja brauseri tüüp."
      },
      "who": {
        "ru": "Хозяин почтальона relay.nostr.wirednet.jp (Япония) — сторонний открытый узел сети Nostr, один из пяти утверждённых. Он видит ваш адрес подключения, время и метки капель; письма, собеседника и даже целого конверта он не видит. Для полной анонимности используйте VPN/Tor.",
        "en": "The owner of postman relay.nostr.wirednet.jp (Japan) — an outside open node of the Nostr network, one of the five approved. It sees your connection address, the time and the drop marks; it does not see letters, your companion, or even a whole envelope. For full anonymity use a VPN or Tor.",
        "ee": "Postiljoni relay.nostr.wirednet.jp omanik (Jaapan) — väline avatud Nostri võrgu sõlm, üks viiest kinnitatust. Ta näeb sinu ühenduse aadressi, aega ja tilkade märke; kirju, vestluskaaslast ega isegi tervet ümbrikku ta ei näe. Täieliku anonüümsuse jaoks kasuta VPN-i või Tori."
      }
    }
  ]
};
