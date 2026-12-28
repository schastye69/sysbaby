/*
 * selfcheck.js — ПРОВЕРКА СИСТЕМЫ. Один модуль ядра для обоих домов (D-1738-SELF-CHECK).
 *
 * ПОВОД (основатель 18.12.2026): «проверка системы… в personal home внутри настроек. И в бизнес home пускай она тоже
 * будет внутри настроек. И именно чтобы это была полноценная проверка… сама себя проверяет максимально сильно. И при
 * желании человек может нам напрямую отправить… сводку». Прежняя кнопка в песочнице «ничего не делала» — здесь каждая
 * проверка пишет свою строку по мере прохождения.
 *
 * КАК ГРУЗИТСЯ. os/index.html его не знает (personal-unchanged): модуль поднимают Настройки (apps/settings/settings.js,
 * sbSelfCheckLoad — тем же путём, что core/shell.js) при открытии раздела «Проверка системы». Живёт проверка ТОЛЬКО в
 * Настройках (D-1739, основатель 18.12.2026): в «Рядом» её нет; в business Настройки кладут сводку в нить «Рядом».
 * Код один — путей исполнения по изданию нет (закон self-check-shared-same-code).
 *
 * ЧТО ПРОВЕРЯЕТСЯ (11 групп): целостность кода (sha256 файлов полки против описи работника, её печать; метка сборки =
 * верхняя версия), полка и офлайн, хранилище (квота, persisted, проба записи-чтения во ВРЕМЕННЫЙ ключ localStorage и во
 * временную базу IndexedDB — и удаление; переполнение ловится), замок (запись читается и разбирается; порча → «восстановить
 * по бумажной копии»; под замком нет записей вне конверта — по именам ключей, без чтения и без расшифровки), криптография
 * (известные ответы: SHA-256 «abc», Argon2id RFC 9106 §5.3 в потоке; AES-256-GCM — ход туда и обратно со случайными ключом и iv и отказ на испорченной печати; getRandomValues),
 * приватность (ни одного запроса на чужой адрес за сессию; нарушения CSP), копии, время, приложения и ошибки сессии,
 * браузер, скорость.
 *
 * ЧЕГО ЗДЕСЬ НЕТ — И ЭТО ГЛАВНОЕ. Только чтение: пишет проверка лишь во временный ключ TMP_KEY и временную базу TMP_DB и
 * удаляет их в той же пробе (закон self-check-read-only). Содержимого нет: ни значений хранилища (кроме записи замка —
 * она разбирается только на поля), ни имён файлов и адресов полки, ни заметок, клиентов, разговоров, ни имени папки копий;
 * в сводку идут только итоги и числа (закон self-check-no-content). Сети нет, кроме чтения собственного работника
 * (sw.js — та же опись, по которой он сам сверяет полку). Своей криптографии нет: проверяется то, что уже есть.
 */
(function () {
  "use strict";
  if (window.sbSelfCheck) return;

  var doc = document;
  var TMP_KEY = "sysbaby.selfcheck.tmp";
  var TMP_DB = "sysbaby-selfcheck-tmp";
  var LOCK_KEY = "sysbaby.lock.v1";
  var CACHE_PREFIX = "sysbaby-shell-";
  /* ПОСТОЯННЫЕ — известные ответы. */
  var KAT_SHA_ABC = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";            /* FIPS 180-2, «abc» */
  var KAT_A2 = "0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659";               /* RFC 9106 §5.3 Argon2id */

  /* Ошибки CSP и чужие запросы — с момента загрузки модуля; запросы — и за всю сессию по журналу браузера. */
  var cspSeen = 0, longSeen = 0, longMax = 0;
  try { doc.addEventListener("securitypolicyviolation", function () { cspSeen++; }); } catch (e) { /* нет события */ }
  try {
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { longSeen++; longMax = Math.max(longMax, e.duration); }); })
      .observe({ type: "longtask", buffered: true });
  } catch (e) { longSeen = -1; }

  function lang() { try { return (window.sbLang && window.sbLang()) || "en"; } catch (e) { return "en"; } }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join(""); }
  function num(n) { n = Number(n); return isFinite(n) ? n : 0; }
  function mb(n) { n = num(n); return n >= 1073741824 ? (n / 1073741824).toFixed(1) + " GB" : Math.max(0, Math.round(n / 1048576)) + " MB"; }
  function sub() { return window.crypto && window.crypto.subtle; }
  function wait(p, ms) { return Promise.race([p, new Promise(function (ok, no) { setTimeout(function () { no(new Error("timeout")); }, ms); })]); }

  var W = {
    ru: {
      title: "Проверка системы", go: "проверить систему", again: "проверить ещё раз", running: "проверяю…",
      lead: "Только чтение: проверка ничего не чинит, никуда не отправляет и не читает ваших записей. Пробы пишутся во временный ключ и сразу стираются.",
      allOk: "Всё в порядке", some: "Есть замечания: {n}", bad: "Есть ошибки: {n}", details: "подробно", fix: "что сделать",
      g: { code: "Код", shelf: "Полка и офлайн", store: "Хранилище", lock: "Замок", crypto: "Криптография", priv: "Приватность", copy: "Копии", time: "Время", apps: "Приложения", browser: "Браузер", speed: "Скорость" },
      summaryH: "Сводка — ровно этот текст уйдёт, если вы её отправите", noContent: "В сводке только итоги проверок, версия, браузер и устройство в общем виде — без содержимого, имён файлов, клиентов и заметок.",
      sendNear: "отправить сводку в «Рядом»", sent: "Сводка ушла в «Рядом».", mail: "отправить письмом", copy: "скопировать", copied: "Скопировано.", copyFail: "Браузер не дал скопировать — выделите текст и скопируйте сами.",
      lv: { ok: "в порядке", warn: "замечание", bad: "ошибка", na: "не проверяется" }
    },
    en: {
      title: "System check", go: "check the system", again: "check again", running: "checking…",
      lead: "Read only: the check fixes nothing, sends nothing and reads none of your records. Its probes write into a temporary key and erase it at once.",
      allOk: "Everything is in order", some: "Remarks: {n}", bad: "Errors: {n}", details: "details", fix: "what to do",
      g: { code: "Code", shelf: "Shelf and offline", store: "Storage", lock: "Lock", crypto: "Cryptography", priv: "Privacy", copy: "Copies", time: "Time", apps: "Apps", browser: "Browser", speed: "Speed" },
      summaryH: "Summary — exactly this text goes if you send it", noContent: "The summary holds only check results, the version, the browser and the device in general terms — no content, file names, clients or notes.",
      sendNear: "send the summary to Nearby", sent: "The summary went to Nearby.", mail: "send by e-mail", copy: "copy", copied: "Copied.", copyFail: "The browser did not allow copying — select the text and copy it yourself.",
      lv: { ok: "in order", warn: "remark", bad: "error", na: "not checked" }
    },
    ee: {
      title: "Süsteemi kontroll", go: "kontrolli süsteemi", again: "kontrolli uuesti", running: "kontrollin…",
      lead: "Ainult lugemine: kontroll ei paranda midagi, ei saada kuhugi ega loe sinu kirjeid. Proovid kirjutatakse ajutisse võtmesse ja kustutatakse kohe.",
      allOk: "Kõik on korras", some: "Märkusi: {n}", bad: "Vigu: {n}", details: "üksikasjad", fix: "mida teha",
      g: { code: "Kood", shelf: "Riiul ja võrguta", store: "Hoidla", lock: "Lukk", crypto: "Krüptograafia", priv: "Privaatsus", copy: "Koopiad", time: "Aeg", apps: "Rakendused", browser: "Brauser", speed: "Kiirus" },
      summaryH: "Kokkuvõte — täpselt see tekst läheb, kui selle saadad", noContent: "Kokkuvõttes on ainult kontrollide tulemused, versioon, brauser ja seade üldjoontes — ei sisu, failinimesid, kliente ega märkmeid.",
      sendNear: "saada kokkuvõte „Lähedale“", sent: "Kokkuvõte läks „Lähedale“.", mail: "saada e-postiga", copy: "kopeeri", copied: "Kopeeritud.", copyFail: "Brauser ei lubanud kopeerida — vali tekst ja kopeeri ise.",
      lv: { ok: "korras", warn: "märkus", bad: "viga", na: "ei kontrollita" }
    }
  };
  /* Строки итогов: шаблоны с числами. Сюда не подставляется ничего, кроме чисел, метки сборки и общих слов. */
  var T = {
    ru: {
      opisOk: "Файлы полки сверены с описью выпуска: {n} совпало, подменённых нет.", opisBad: "Файлы полки не совпали с описью: {n}.", opisBadFix: "перезагрузите страницу при сети: работник возьмёт файлы заново",
      opisSeal: "Опись работника не прошла свою печать.", opisNone: "Описи нет (страница открыта из файла или без работника) — сверить файлы нельзя.", opisNoneFix: "предложение для v187: опись рядом с выпуском, чтобы сверка шла и без работника",
      stampOk: "Метка сборки совпадает с верхней версией: {v}.", stampBad: "Метка сборки ({v}) не совпадает с верхней версией.",
      swOk: "Работник офлайна активен.", swNone: "Работника офлайна нет — без сети страница не откроется.", swNoneFix: "откройте систему по её адресу при сети",
      shelfOk: "Полка выпуска: {n} файлов из {m} в описи.", shelfPart: "Полка неполная: {n} из {m} — без сети может не хватить файлов.", shelfPartFix: "подержите страницу открытой при сети минуту",
      oldOk: "Старых полок нет.", oldSome: "Старых полок: {n} — занимают место.", oldFix: "перезагрузите страницу: работник уберёт их сам",
      quotaOk: "Занято {u} из {q}.", quotaFull: "Хранилище почти полное: {u} из {q}.", quotaFix: "уберите что-то большое или унесите копию", quotaNa: "Браузер не говорит, сколько занято.",
      persOk: "Браузер обещал не стирать данные сам.", persNo: "Браузер может стереть данные сам при нехватке места.", persFix: "установите систему как приложение или включите копии",
      lsOk: "Проба localStorage: записано, прочитано, стёрто.", lsBad: "Проба localStorage не прошла.", lsFull: "localStorage переполнен — запись не удалась (поймано).",
      idbOk: "Проба IndexedDB: записано, прочитано, база стёрта.", idbBad: "Проба IndexedDB не прошла.", idbFix: "проверьте, не запрещено ли хранилище сайта", idbClosed: "IndexedDB закрыта для этой страницы (песочница или открытие из файла) — в настоящем доме она есть.",
      lockNone: "Замка нет — записи лежат на этом устройстве открыто.", lockNoneFix: "поставьте замок", lockOn: "Замок стоит, запись замка читается и разбирается.",
      lockBad: "Запись замка повреждена.", lockBadFix: "восстановить по бумажной копии (код восстановления)",
      sealOk: "Под замком нет записей вне конверта.", sealSome: "Вне конверта лежит записей: {n}.", sealFix: "откройте замок словом и закройте снова",
      carrierOk: "Носитель запечатан: {n} КБ.",
      shaOk: "SHA-256: известный ответ верен.", shaBad: "SHA-256 дал неверный ответ.",
      gcmOk: "AES-256-GCM: шифр и обратный ход верны, испорченная печать отвергнута.", gcmBad: "AES-256-GCM дал неверный ответ.",
      a2Ok: "Argon2id (RFC 9106): известный ответ верен, {ms} мс.", a2Bad: "Argon2id дал неверный ответ.", a2Na: "Argon2id не проверен в этом окне.",
      rndOk: "Случайные числа: не нули, без повторов.", rndBad: "Случайные числа подозрительны.",
      cryptoFix: "обновите браузер; до тех пор не ставьте и не меняйте замок",
      netOk: "Чужих адресов за сессию: 0 (запросов всего {n}).", netBad: "Запросов на чужие адреса: {n}.", netFix: "напишите нам — так быть не должно",
      cspOk: "Нарушений политики безопасности: 0.", cspBad: "Нарушений политики безопасности: {n}.",
      copyOn: "Копии в папку включены; последняя — {d} дн. назад.", copyNever: "Копии включены, но ни одной ещё не было.", copyOff: "Копии в папку выключены.", copyOffFix: "Настройки → ключи и замок → копии",
      copyNa: "Этот браузер не пишет копии в папку; всю систему сохраняет Ковчег одним файлом.", copyHead: "Заголовок последней копии без её открытия здесь не читается.",
      timeOk: "Часы не отстают от даты выпуска.", timeBad: "Часы устройства в прошлом относительно выпуска.", timeFix: "поправьте дату и время устройства",
      appsOk: "Приложений: {n}, все поднялись.", appsBad: "Ошибок этой сессии: {n}.", appsFix: "перезагрузите страницу; если повторится — отправьте сводку",
      brOk: "Есть всё нужное: crypto.subtle, IndexedDB, работник, хранилище.", brMiss: "Не хватает: {n} из 4 возможностей.", brFix: "обновите браузер",
      startOk: "Старт: {ms} мс.", startSlow: "Старт медленный: {ms} мс.", longOk: "Длинных задач: {n}.", longSome: "Длинных задач: {n}, самая долгая {ms} мс.", longNa: "Браузер не считает длинные задачи.", memOk: "Память страницы: {u}."
    },
    en: {
      opisOk: "Shelf files match the release inventory: {n} matched, none replaced.", opisBad: "Shelf files did not match the inventory: {n}.", opisBadFix: "reload the page online: the worker will fetch the files again",
      opisSeal: "The worker's inventory failed its own seal.", opisNone: "No inventory (opened from a file or without the worker) — files cannot be compared.", opisNoneFix: "proposal for v187: an inventory next to the release, so the check works without the worker",
      stampOk: "The build stamp matches the top version: {v}.", stampBad: "The build stamp ({v}) does not match the top version.",
      swOk: "The offline worker is active.", swNone: "There is no offline worker — without the network the page will not open.", swNoneFix: "open the system at its address while online",
      shelfOk: "Release shelf: {n} files of {m} in the inventory.", shelfPart: "The shelf is incomplete: {n} of {m} — offline some files may be missing.", shelfPartFix: "keep the page open online for a minute",
      oldOk: "No old shelves.", oldSome: "Old shelves: {n} — they take space.", oldFix: "reload the page: the worker removes them itself",
      quotaOk: "{u} of {q} used.", quotaFull: "Storage is almost full: {u} of {q}.", quotaFix: "remove something big or carry a copy away", quotaNa: "The browser does not tell how much is used.",
      persOk: "The browser promised not to erase data on its own.", persNo: "The browser may erase data on its own when space runs short.", persFix: "install the system as an app or turn copies on",
      lsOk: "localStorage probe: written, read, erased.", lsBad: "The localStorage probe failed.", lsFull: "localStorage is full — the write failed (caught).",
      idbOk: "IndexedDB probe: written, read, database erased.", idbBad: "The IndexedDB probe failed.", idbFix: "check that site storage is not blocked", idbClosed: "IndexedDB is closed to this page (a sandbox or a file) — the real home has it.",
      lockNone: "There is no lock — records lie open on this device.", lockNoneFix: "put the lock on", lockOn: "The lock is on; its record reads and parses.",
      lockBad: "The lock record is damaged.", lockBadFix: "restore from the paper copy (recovery code)",
      sealOk: "Under the lock no record lies outside the envelope.", sealSome: "Records outside the envelope: {n}.", sealFix: "open the lock with the word and close it again",
      carrierOk: "The carrier is sealed: {n} KB.",
      shaOk: "SHA-256: the known answer is right.", shaBad: "SHA-256 gave a wrong answer.",
      gcmOk: "AES-256-GCM: encryption and the way back are right, a damaged tag is rejected.", gcmBad: "AES-256-GCM gave a wrong answer.",
      a2Ok: "Argon2id (RFC 9106): the known answer is right, {ms} ms.", a2Bad: "Argon2id gave a wrong answer.", a2Na: "Argon2id was not checked in this window.",
      rndOk: "Random numbers: not zeros, no repeats.", rndBad: "Random numbers look suspicious.",
      cryptoFix: "update the browser; until then do not set or change the lock",
      netOk: "Foreign addresses this session: 0 (requests in all: {n}).", netBad: "Requests to foreign addresses: {n}.", netFix: "write to us — this must not happen",
      cspOk: "Security policy violations: 0.", cspBad: "Security policy violations: {n}.",
      copyOn: "Copies to a folder are on; the last one {d} days ago.", copyNever: "Copies are on, but none has been made yet.", copyOff: "Copies to a folder are off.", copyOffFix: "Settings → keys and lock → copies",
      copyNa: "This browser cannot write copies to a folder; the Ark saves the whole system in one file.", copyHead: "The header of the last copy is not read here without opening it.",
      timeOk: "The clock is not behind the release date.", timeBad: "The device clock is in the past relative to the release.", timeFix: "set the device date and time",
      appsOk: "Apps: {n}, all came up.", appsBad: "Errors this session: {n}.", appsFix: "reload the page; if it repeats, send the summary",
      brOk: "Everything needed is here: crypto.subtle, IndexedDB, worker, storage.", brMiss: "Missing: {n} of 4 capabilities.", brFix: "update the browser",
      startOk: "Start: {ms} ms.", startSlow: "Slow start: {ms} ms.", longOk: "Long tasks: {n}.", longSome: "Long tasks: {n}, the longest {ms} ms.", longNa: "The browser does not count long tasks.", memOk: "Page memory: {u}."
    },
    ee: {
      opisOk: "Riiuli failid vastavad väljalaske nimistule: {n} klapib, asendatuid pole.", opisBad: "Riiuli failid ei vastanud nimistule: {n}.", opisBadFix: "laadi leht võrgus uuesti: abiline võtab failid uuesti",
      opisSeal: "Abilise nimistu ei läbinud oma pitserit.", opisNone: "Nimistut pole (avatud failist või abiliseta) — faile võrrelda ei saa.", opisNoneFix: "ettepanek v187 jaoks: nimistu väljalaske kõrval, et kontroll töötaks ka abiliseta",
      stampOk: "Ehitusmärk vastab ülemisele versioonile: {v}.", stampBad: "Ehitusmärk ({v}) ei vasta ülemisele versioonile.",
      swOk: "Võrguta abiline on aktiivne.", swNone: "Võrguta abilist pole — ilma võrguta leht ei avane.", swNoneFix: "ava süsteem selle aadressil võrgus olles",
      shelfOk: "Väljalaske riiul: {n} faili {m}-st nimistus.", shelfPart: "Riiul on poolik: {n} / {m} — võrguta võib faile puududa.", shelfPartFix: "hoia leht minut võrgus avatuna",
      oldOk: "Vanu riiuleid pole.", oldSome: "Vanu riiuleid: {n} — need võtavad ruumi.", oldFix: "laadi leht uuesti: abiline koristab need ise",
      quotaOk: "Kasutatud {u} / {q}.", quotaFull: "Hoidla on peaaegu täis: {u} / {q}.", quotaFix: "eemalda midagi suurt või vii koopia ära", quotaNa: "Brauser ei ütle, palju on kasutatud.",
      persOk: "Brauser lubas andmeid ise mitte kustutada.", persNo: "Brauser võib ruumipuudusel andmed ise kustutada.", persFix: "paigalda süsteem rakendusena või lülita koopiad sisse",
      lsOk: "localStorage proov: kirjutatud, loetud, kustutatud.", lsBad: "localStorage proov ebaõnnestus.", lsFull: "localStorage on täis — kirjutamine ebaõnnestus (püütud).",
      idbOk: "IndexedDB proov: kirjutatud, loetud, andmebaas kustutatud.", idbBad: "IndexedDB proov ebaõnnestus.", idbFix: "kontrolli, et saidi hoidla pole keelatud", idbClosed: "IndexedDB on sellele lehele suletud (liivakast või fail) — päris kodus see on olemas.",
      lockNone: "Lukku pole — kirjed on selles seadmes avatult.", lockNoneFix: "pane lukk", lockOn: "Lukk on peal; luku kirje loetakse ja parsitakse.",
      lockBad: "Luku kirje on rikutud.", lockBadFix: "taasta paberkoopiast (taastekood)",
      sealOk: "Luku all pole ühtegi kirjet ümbrikust väljas.", sealSome: "Ümbrikust väljas kirjeid: {n}.", sealFix: "ava lukk sõnaga ja sulge uuesti",
      carrierOk: "Kandja on pitseeritud: {n} KB.",
      shaOk: "SHA-256: teadaolev vastus on õige.", shaBad: "SHA-256 andis vale vastuse.",
      gcmOk: "AES-256-GCM: šifreerimine ja tagasitee on õiged, rikutud pitser lükatakse tagasi.", gcmBad: "AES-256-GCM andis vale vastuse.",
      a2Ok: "Argon2id (RFC 9106): teadaolev vastus on õige, {ms} ms.", a2Bad: "Argon2id andis vale vastuse.", a2Na: "Argon2id ei kontrollitud selles aknas.",
      rndOk: "Juhuarvud: mitte nullid, kordusi pole.", rndBad: "Juhuarvud tunduvad kahtlased.",
      cryptoFix: "uuenda brauserit; seni ära pane ega muuda lukku",
      netOk: "Võõraid aadresse selles seansis: 0 (päringuid kokku {n}).", netBad: "Päringuid võõrastele aadressidele: {n}.", netFix: "kirjuta meile — nii ei tohi olla",
      cspOk: "Turvapoliitika rikkumisi: 0.", cspBad: "Turvapoliitika rikkumisi: {n}.",
      copyOn: "Koopiad kausta on sees; viimane {d} päeva tagasi.", copyNever: "Koopiad on sees, kuid ühtegi pole veel tehtud.", copyOff: "Koopiad kausta on väljas.", copyOffFix: "Seaded → võtmed ja lukk → koopiad",
      copyNa: "See brauser ei kirjuta koopiaid kausta; kogu süsteemi salvestab Laev ühte faili.", copyHead: "Viimase koopia päist siin ilma avamata ei loeta.",
      timeOk: "Kell ei jää väljalaske kuupäevast maha.", timeBad: "Seadme kell on väljalaske suhtes minevikus.", timeFix: "sea seadme kuupäev ja kellaaeg",
      appsOk: "Rakendusi: {n}, kõik tõusid.", appsBad: "Vigu selles seansis: {n}.", appsFix: "laadi leht uuesti; kui kordub, saada kokkuvõte",
      brOk: "Kõik vajalik on olemas: crypto.subtle, IndexedDB, abiline, hoidla.", brMiss: "Puudub: {n} võimalust 4-st.", brFix: "uuenda brauserit",
      startOk: "Käivitus: {ms} ms.", startSlow: "Aeglane käivitus: {ms} ms.", longOk: "Pikki ülesandeid: {n}.", longSome: "Pikki ülesandeid: {n}, pikim {ms} ms.", longNa: "Brauser ei loe pikki ülesandeid.", memOk: "Lehe mälu: {u}."
    }
  };
  function w() { return W[lang()] || W.en; }
  function line(key, v) {
    var t = (T[lang()] || T.en)[key] || key;
    return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? String(v[k]) : m; });
  }
  function R(group, level, key, v, fixKey) { return { g: group, lv: level, text: line(key, v), fix: fixKey ? line(fixKey) : "" }; }

  /* ── 1–2. КОД, ПОЛКА И ОФЛАЙН ── опись читается из самого работника (тот же текст, по которому он сверяет полку). */
  function swInfo() {
    var sw = navigator.serviceWorker, c = null;
    try { c = sw && sw.controller; } catch (e) { c = null; }
    return c ? { url: c.scriptURL } : null;
  }
  function readOpis(url) {
    /* Срок у запроса (D-1618): работник, который молчит, не держит проверку — по сроку запрос прерывается. */
    var lim = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
    return wait(fetch(url, { cache: "no-store", credentials: "same-origin", signal: lim }).then(function (r) { return r.text(); }), 8000).then(function (src) {
      var b = /var BUILD = "([^"]+)";/.exec(src), s = /var SHELL_SHA = (\{[^\n]*\});/.exec(src), p = /var OPIS_SEAL = "([0-9a-f]{64})";/.exec(src);
      if (!b || !s || !p) return null;
      var o = null;
      try { o = JSON.parse(s[1]); } catch (e) { return null; }
      return sub().digest("SHA-256", new TextEncoder().encode(b[1] + "\n" + JSON.stringify(o))).then(function (h) {
        return { build: b[1], sha: o, sealOk: hex(h) === p[1] };
      });
    }).catch(function () { return null; });
  }
  function shelfCompare(O, swUrl) {
    var root = new URL("./", swUrl).pathname.replace(/os\/$/, "");
    return caches.open(CACHE_PREFIX + O.build).then(function (c) { return c.keys().then(function (reqs) {
      var good = 0, badN = 0;
      return reqs.reduce(function (p, rq) {
        return p.then(function () {
          var k = new URL(rq.url).pathname;
          if (k.indexOf(root) !== 0) return;
          k = decodeURIComponent(k.slice(root.length)) || "index.html";
          if (k.charAt(k.length - 1) === "/") k += "index.html";
          if (!O.sha[k]) return;
          return c.match(rq).then(function (res) { return res ? res.arrayBuffer() : null; }).then(function (buf) {
            if (!buf) return;
            return sub().digest("SHA-256", buf).then(function (h) { if (hex(h) === O.sha[k]) good++; else badN++; });
          });
        });
      }, Promise.resolve()).then(function () { return { good: good, bad: badN, total: Object.keys(O.sha).length }; });
    }); });
  }
  function stampLine(out) {
    var m = doc.querySelector('meta[name="sysbaby-build"]'), st = m ? m.getAttribute("content") : "";
    var top = (window.sbVersions || [])[0];
    if (!st || !top) return;
    var want = "v" + String(top.build || "").split(".").pop() + "-" + (top.name || "");
    out.push(R("code", st === want ? "ok" : "bad", st === want ? "stampOk" : "stampBad", { v: st }));
  }
  function checkCode(out) {
    stampLine(out);
    var sw = swInfo();
    out.push(R("shelf", sw ? "ok" : "warn", sw ? "swOk" : "swNone", null, sw ? "" : "swNoneFix"));
    if (!sw || !sub() || !window.caches) { out.push(R("code", "warn", "opisNone", null, "opisNoneFix")); return Promise.resolve(); }
    return readOpis(sw.url).then(function (O) {
      if (!O) { out.push(R("code", "warn", "opisNone", null, "opisNoneFix")); return; }
      if (!O.sealOk) { out.push(R("code", "bad", "opisSeal", null, "opisBadFix")); return; }
      return shelfCompare(O, sw.url).then(function (r) {
        out.push(r.bad ? R("code", "bad", "opisBad", { n: r.bad }, "opisBadFix") : R("code", "ok", "opisOk", { n: r.good }));
        out.push(R("shelf", r.good >= r.total ? "ok" : "warn", r.good >= r.total ? "shelfOk" : "shelfPart", { n: r.good, m: r.total }, r.good >= r.total ? "" : "shelfPartFix"));
        return caches.keys().then(function (ks) {
          var old = ks.filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_PREFIX + O.build; }).length;
          out.push(R("shelf", old ? "warn" : "ok", old ? "oldSome" : "oldOk", { n: old }, old ? "oldFix" : ""));
        });
      });
    }).catch(function () { out.push(R("code", "warn", "opisNone", null, "opisNoneFix")); });
  }

  /* ── 3. ХРАНИЛИЩЕ ── пробы — только во временный ключ и временную базу; обе стираются здесь же. */
  function probeLocal() {
    var v = "probe-" + Date.now(), ok = false, full = false;
    try {
      try { localStorage.setItem(TMP_KEY, v); } catch (e) { full = !!(e && (e.name === "QuotaExceededError" || e.code === 22)); throw e; }
      ok = localStorage.getItem(TMP_KEY) === v;
    } catch (e) { ok = false; } finally { try { localStorage.removeItem(TMP_KEY); } catch (e) { /* хранилище закрыто */ } }
    var gone = false;
    try { gone = localStorage.getItem(TMP_KEY) === null; } catch (e) { gone = false; }
    return { ok: ok && gone, full: full };
  }
  function probeIdb() {
    if (!window.indexedDB) return Promise.resolve(location.origin === "null" ? "closed" : false);
    var drop = function () { return new Promise(function (ok) { setTimeout(ok, 3000); try { var d = indexedDB.deleteDatabase(TMP_DB); d.onsuccess = d.onerror = d.onblocked = function () { ok(); }; } catch (e) { ok(); } }); };
    return wait(new Promise(function (ok, no) {
      var rq;
      try { rq = indexedDB.open(TMP_DB, 1); } catch (e) { no(e); return; }
      rq.onupgradeneeded = function () { rq.result.createObjectStore("p"); };
      rq.onerror = function () { no(rq.error); };
      rq.onsuccess = function () {
        var db = rq.result, tx = db.transaction("p", "readwrite");
        tx.objectStore("p").put(42, "x");
        tx.oncomplete = function () {
          var g = db.transaction("p").objectStore("p").get("x");
          g.onsuccess = function () { db.close(); ok(g.result === 42); };
          g.onerror = function () { db.close(); no(g.error); };
        };
        tx.onerror = function () { db.close(); no(tx.error); };
      };
    }), 5000).then(function (r) { return drop().then(function () { return r; }); }, function (e) {
      /* Страница без своего хранилища (песочница, файл) — браузер закрывает базу словом SecurityError: это не поломка дома. */
      var closed = !!(e && (e.name === "SecurityError" || e.name === "InvalidStateError")) || location.origin === "null";
      return drop().then(function () { return closed ? "closed" : false; });
    });
  }
  function checkStore(out) {
    var S = navigator.storage;
    var est = S && S.estimate ? S.estimate().catch(function () { return null; }) : Promise.resolve(null);
    var per = S && S.persisted ? S.persisted().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([est, per, probeIdb()]).then(function (a) {
      var e = a[0];
      if (e && e.quota) {
        var full = e.usage / e.quota > 0.9, v = { u: mb(e.usage), q: mb(e.quota) };
        out.push(R("store", full ? "bad" : "ok", full ? "quotaFull" : "quotaOk", v, full ? "quotaFix" : ""));
      } else out.push(R("store", "na", "quotaNa"));
      out.push(R("store", a[1] ? "ok" : "warn", a[1] ? "persOk" : "persNo", null, a[1] ? "" : "persFix"));
      var L = probeLocal();
      out.push(L.ok ? R("store", "ok", "lsOk") : R("store", "bad", L.full ? "lsFull" : "lsBad", null, L.full ? "quotaFix" : "idbFix"));
      out.push(a[2] === true ? R("store", "ok", "idbOk") : a[2] === "closed" ? R("store", "warn", "idbClosed") : R("store", "bad", "idbBad", null, "idbFix"));
    });
  }

  /* ── 4. ЗАМОК ── запись замка — только поля; записи под замком — по именам ключей, без значений и без расшифровки. */
  function checkLock(out) {
    var raw = null, rec = null;
    try { raw = localStorage.getItem(LOCK_KEY); } catch (e) { raw = null; }
    if (!raw) { out.push(R("lock", "warn", "lockNone", null, "lockNoneFix")); return Promise.resolve(); }
    try { rec = JSON.parse(raw); } catch (e) { rec = null; }
    if (!rec || typeof rec !== "object" || !(rec.v || rec.kdf || rec.salt || rec.carrier5 || rec.carrier)) {
      out.push(R("lock", "bad", "lockBad", null, "lockBadFix")); return Promise.resolve();
    }
    out.push(R("lock", "ok", "lockOn"));
    var size = num(rec.carrier5 || rec.carrier);
    if (size) out.push(R("lock", "ok", "carrierOk", { n: Math.max(1, Math.round(size / 1024)) }));
    var V = window.sbVault, open = [];
    try { open = V && V.protectedKeys ? V.protectedKeys() : []; } catch (e) { open = []; }
    var closed = false;
    try { closed = !!(V && V.isLocked() && !V.isOpen()); } catch (e) { closed = false; }
    if (closed) out.push(R("lock", open.length ? "bad" : "ok", open.length ? "sealSome" : "sealOk", { n: open.length }, open.length ? "sealFix" : ""));
    return Promise.resolve();
  }

  /* ── 5. КРИПТОГРАФИЯ — известные ответы ── */
  function checkCrypto(out) {
    var S = sub();
    if (!S) { out.push(R("crypto", "bad", "shaBad", null, "cryptoFix")); return Promise.resolve(); }
    var sha = S.digest("SHA-256", new TextEncoder().encode("abc")).then(function (h) { return hex(h) === KAT_SHA_ABC; }, function () { return false; });
    /* AES-256-GCM: вектор с нулевым iv здесь не берётся — у каждого шифрования свой iv из системного генератора
       (aes-gcm-iv-random). Проверяется сам ход: случайный ключ и iv, шифр → обратный ход даёт исходник, а испорченная
       печать (тег) отвергается. */
    var gcm = S.importKey("raw", crypto.getRandomValues(new Uint8Array(32)), { name: "AES-GCM" }, false, ["encrypt", "decrypt"]).then(function (k) {
      var iv = crypto.getRandomValues(new Uint8Array(12)), pt0 = crypto.getRandomValues(new Uint8Array(32));
      return S.encrypt({ name: "AES-GCM", iv: iv }, k, pt0).then(function (ct) {
        var c = new Uint8Array(ct);
        if (c.length !== pt0.length + 16 || hex(c.subarray(0, 32)) === hex(pt0)) return false;
        return S.decrypt({ name: "AES-GCM", iv: iv }, k, c).then(function (pt) {
          if (hex(pt) !== hex(pt0)) return false;
          var bad = c.slice(); bad[bad.length - 1] ^= 1;
          return S.decrypt({ name: "AES-GCM", iv: iv }, k, bad).then(function () { return false; }, function () { return true; });
        });
      });
    }).catch(function () { return false; });
    return Promise.all([sha, gcm]).then(function (a) {
      out.push(R("crypto", a[0] ? "ok" : "bad", a[0] ? "shaOk" : "shaBad", null, a[0] ? "" : "cryptoFix"));
      out.push(R("crypto", a[1] ? "ok" : "bad", a[1] ? "gcmOk" : "gcmBad", null, a[1] ? "" : "cryptoFix"));
      var r = new Uint8Array(64), r2 = new Uint8Array(64), good = false;
      try { crypto.getRandomValues(r); crypto.getRandomValues(r2); good = r.some(function (b) { return b; }) && hex(r) !== hex(r2); } catch (e) { good = false; }
      out.push(R("crypto", good ? "ok" : "bad", good ? "rndOk" : "rndBad", null, good ? "" : "cryptoFix"));
      var A = window.sbArgon2;
      if (!A || !A.hash) { out.push(R("crypto", "na", "a2Na")); return; }
      var t0 = performance.now();
      return wait(A.hash(new Uint8Array(32).fill(1), new Uint8Array(16).fill(2), { t: 3, m: 32, p: 4, tagLength: 32, secret: new Uint8Array(8).fill(3), ad: new Uint8Array(12).fill(4) }), 30000)
        .then(function (tag) { var okA = hex(tag) === KAT_A2; out.push(R("crypto", okA ? "ok" : "bad", okA ? "a2Ok" : "a2Bad", { ms: Math.round(performance.now() - t0) }, okA ? "" : "cryptoFix")); },
          function () { out.push(R("crypto", "na", "a2Na")); });
    });
  }

  /* ── 6. ПРИВАТНОСТЬ ── адреса считаются, но не записываются. */
  function checkPrivacy(out) {
    var all = [], here = location.origin;
    try { all = performance.getEntriesByType("resource") || []; } catch (e) { all = []; }
    var foreign = all.filter(function (e) {
      var u; try { u = new URL(e.name, location.href); } catch (x) { return false; }
      if (/^(data|blob|file|about):$/.test(u.protocol)) return false;
      return here === "null" ? true : u.origin !== here;
    }).length;
    out.push(R("priv", foreign ? "bad" : "ok", foreign ? "netBad" : "netOk", { n: foreign || all.length }, foreign ? "netFix" : ""));
    out.push(R("priv", cspSeen ? "warn" : "ok", cspSeen ? "cspBad" : "cspOk", { n: cspSeen }, cspSeen ? "netFix" : ""));
    return Promise.resolve();
  }

  /* ── 7–11. КОПИИ, ВРЕМЯ, ПРИЛОЖЕНИЯ, БРАУЗЕР, СКОРОСТЬ ── имени папки копий в итог не берём. */
  function checkCopies(out) {
    var B = window.sbBackup;
    try {
      if (!B || !B.supported()) out.push(R("copy", "na", "copyNa"));
      else if (B.isOn() && B.hasFolder()) {
        var st = B.state() || {}, last = num(st.lastOk);
        out.push(last ? R("copy", "ok", "copyOn", { d: Math.max(0, Math.floor((Date.now() - last) / 864e5)) }) : R("copy", "warn", "copyNever", null, "copyOffFix"));
        out.push(R("copy", "na", "copyHead"));
      } else out.push(R("copy", "warn", "copyOff", null, "copyOffFix"));
    } catch (e) { out.push(R("copy", "na", "copyNa")); }
    return Promise.resolve();
  }
  function checkRest(out) {
    var top = (window.sbVersions || [])[0], d = top && /^\d{4}-\d{2}-\d{2}$/.test(top.date || "") ? Date.parse(top.date + "T00:00:00Z") : 0;
    if (d) out.push(R("time", Date.now() + 864e5 >= d ? "ok" : "bad", Date.now() + 864e5 >= d ? "timeOk" : "timeBad", null, Date.now() + 864e5 >= d ? "" : "timeFix"));
    var ids = []; try { ids = window.sbLaunchableApps ? window.sbLaunchableApps() : []; } catch (e) { ids = []; }
    var errs = (window.__sbDiagErrors || []).length;
    out.push(errs ? R("apps", "bad", "appsBad", { n: errs }, "appsFix") : R("apps", "ok", "appsOk", { n: ids.length }));
    var miss = [!!sub(), !!window.indexedDB, "serviceWorker" in navigator, !!(navigator.storage || window.localStorage)].filter(function (x) { return !x; }).length;
    out.push(R("browser", miss ? "bad" : "ok", miss ? "brMiss" : "brOk", { n: miss }, miss ? "brFix" : ""));
    var nav = null; try { nav = performance.getEntriesByType("navigation")[0]; } catch (e) { nav = null; }
    var ms = nav ? Math.round(nav.domContentLoadedEventEnd || nav.duration || 0) : 0;
    if (ms) out.push(R("speed", ms > 6000 ? "warn" : "ok", ms > 6000 ? "startSlow" : "startOk", { ms: ms }));
    out.push(longSeen < 0 ? R("speed", "na", "longNa") : R("speed", longMax > 1000 ? "warn" : "ok", longSeen ? "longSome" : "longOk", { n: longSeen, ms: Math.round(longMax) }));
    var mem = performance.memory; if (mem && mem.usedJSHeapSize) out.push(R("speed", "ok", "memOk", { u: mb(mem.usedJSHeapSize) }));
    return Promise.resolve();
  }

  var STEPS = [checkCode, checkStore, checkLock, checkCrypto, checkPrivacy, checkCopies, checkRest];
  /* Проверка по шагам: после каждого шага — onStep(все строки к этому мигу). */
  function run(onStep) {
    var out = [];
    return STEPS.reduce(function (p, step) {
      return p.then(function () { return step(out); }).catch(function () { /* шаг упал — остальные идут */ }).then(function () { if (onStep) onStep(out.slice()); });
    }, Promise.resolve()).then(function () { return out; });
  }
  function counts(res) {
    var bad = res.filter(function (r) { return r.lv === "bad"; }).length, warn = res.filter(function (r) { return r.lv === "warn"; }).length;
    return { bad: bad, warn: warn };
  }
  function head(res) { var c = counts(res), u = w(); return c.bad ? u.bad.replace("{n}", c.bad) : c.warn ? u.some.replace("{n}", c.warn) : u.allOk; }
  function device() {
    var ua = navigator.userAgent || "", b = (/(Edg|OPR|Firefox|CriOS|Chrome|Version)\/(\d+)/.exec(ua) || []);
    var name = { Edg: "Edge", OPR: "Opera", Firefox: "Firefox", CriOS: "Chrome", Chrome: "Chrome", Version: "Safari" }[b[1]] || "—";
    var kind = /Mobi|Android|iPhone|iPad/.test(ua) ? "mobile" : "desktop";
    /* Без числа ядер и памяти (no-fingerprinting-apis, анонимность): браузер, его версия и род устройства — и только. */
    return name + (b[2] ? " " + b[2] : "") + " · " + kind;
  }
  /* Сводка — только итоги, метка сборки, браузер и устройство в общем виде. */
  function summary(res) {
    var u = w(), m = doc.querySelector('meta[name="sysbaby-build"]');
    var lines = ["sys.baby — " + u.title, (m ? m.getAttribute("content") : "—") + " · " + device() + " · " + lang(), head(res), ""];
    Object.keys(u.g).forEach(function (g) {
      res.filter(function (r) { return r.g === g; }).forEach(function (r) { lines.push((r.lv === "ok" ? "✓ " : r.lv === "warn" ? "! " : r.lv === "bad" ? "✕ " : "· ") + u.g[g] + ": " + r.text); });
    });
    return lines.join("\n");
  }

  /* ── ВИД: сводка сверху, подробный список раскрывается; строки встают по мере проверки ── */
  function rowsHtml(res) {
    var u = w();
    var order = Object.keys(u.g);
    var sorted = res.slice().sort(function (a, b) { return order.indexOf(a.g) - order.indexOf(b.g); });
    return '<ul class="sc-list">' + sorted.map(function (r) {
      return '<li class="sc-row" data-lv="' + r.lv + '"><span class="sc-dot" aria-label="' + esc(u.lv[r.lv]) + '"></span><span class="sc-g">' + esc(u.g[r.g] || r.g) + '</span><span class="sc-t">' + esc(r.text) +
        (r.fix ? ' <b class="sc-fix">→ ' + esc(r.fix) + "</b>" : "") + "</span></li>";
    }).join("") + "</ul>";
  }
  function viewHtml(st) {
    var u = w(), res = st.res || [], c = counts(res);
    var out = '<div class="sc"><p class="sc-lead">' + esc(u.lead) + '</p><div class="sc-acts"><button type="button" class="sc-btn is-main" data-sc="go"' + (st.busy ? " disabled" : "") + ">" + esc(st.busy ? u.running : (st.done ? u.again : u.go)) + "</button></div>";
    if (res.length) {
      out += '<p class="sc-sum" role="status" data-lv="' + (c.bad ? "bad" : c.warn ? "warn" : "ok") + '">' + esc(st.busy ? u.running + " " + res.length : head(res)) + "</p>" +
        '<details class="sc-more"' + (st.open || st.busy ? " open" : "") + "><summary>" + esc(u.details) + "</summary>" + rowsHtml(res) + "</details>";
    }
    if (st.done) {
      var text = summary(res);
      out += '<h3 class="sc-h">' + esc(u.summaryH) + '</h3><pre class="sc-text">' + esc(text) + '</pre><p class="sc-note">' + esc(u.noContent) + '</p><div class="sc-acts">' +
        (st.send && st.send.studio ? '<button type="button" class="sc-btn is-main" data-sc="studio">' + esc(u.sendNear) + "</button>" : "") +
        (st.send && st.send.mail ? '<a class="sc-btn' + (st.send.studio ? "" : " is-main") + '" data-sc="mail" data-sb-nolang href="mailto:' + esc(st.send.mail) + "?subject=" + encodeURIComponent(u.title) + "&body=" + encodeURIComponent(text) + '">' + esc(u.mail) + "</a>" : "") +
        '<button type="button" class="sc-btn" data-sc="copy">' + esc(u.copy) + '</button></div><p class="sc-note" data-sc="said" role="status">' + esc(st.said || "") + "</p>";
    }
    return out + "</div>";
  }
  /* mount(host, {mail, studio}) — studio: функция, которая кладёт текст в нить студии; mail — адрес поддержки. */
  function mount(host, opt) {
    if (!host) return;
    var st = { res: [], busy: false, done: false, said: "", send: opt || {} };
    var paint = function () { host.innerHTML = viewHtml(st); };
    host.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-sc]") : null;
      if (!b) return;
      var k = b.getAttribute("data-sc"), u = w();
      if (k === "go" && !st.busy) {
        st = { res: [], busy: true, done: false, said: "", send: st.send }; paint();
        run(function (part) { st.res = part; paint(); }).then(function (res) { st.res = res; st.busy = false; st.done = true; st.open = counts(res).bad + counts(res).warn > 0; paint(); });
      } else if (k === "copy") {
        var done = function (ok) { st.said = ok ? u.copied : u.copyFail; paint(); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(summary(st.res)).then(function () { done(true); }, function () { done(false); }); else done(false);
      } else if (k === "studio" && st.send.studio) {
        st.send.studio(summary(st.res)); st.said = u.sent; paint();
      }
    });
    paint();
  }

  window.sbSelfCheck = { run: run, summary: summary, mount: mount, title: function () { return w().title; }, TMP_KEY: TMP_KEY, TMP_DB: TMP_DB };
})();
