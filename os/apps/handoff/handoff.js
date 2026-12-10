/*
 * handoff.js — ПЕРЕДАТЬ. Запечатанная передача по ссылке, без единого сервера
 * (D-222).
 *
 * ПОВОД, дословно от основателя: «прошу совет придумать самое гениальное
 * решение для того, чтобы всё таки внедрить тот же личный чат в системе и
 * другие функции требующие интернет… иначе у sys.baby почти не будет
 * цепляющего функционала».
 *
 * СОВЕТ ПОПРАВИЛ СЕБЯ. Стена, о которой он говорил раньше, — запрет
 * показывать чужие САЙТЫ в рамке. К связи она отношения не имеет. Основатель
 * был прав, и переносить тот отказ на чат было ошибкой.
 *
 * НО ЧАТ БЕЗ ЛЮДЕЙ НЕ ЦЕПЛЯЕТ. Пустая комната не держит никого. Зато есть
 * вещь, которой второй пользователь НЕ НУЖЕН: передача по ссылке. Получателю
 * не нужен ни счёт, ни sys.baby, ни что-либо ещё — только ссылка.
 *
 * ЧТО ДЕЛАЕТ ЭТО ВОЗМОЖНЫМ БЕЗ СЕРВЕРА. Хвост адреса после «#» браузер
 * НИКОГДА не отправляет на сервер — это свойство протокола, а не обещание и
 * не настройка. Значит запечатанное едет в самой ссылке, и держатель сайта
 * не видит переданного никогда, даже если захочет. Это не «мы обещаем не
 * смотреть»: смотреть НЕ НА ЧТО. Закон доказывает это сетью — перехватывает
 * все запросы и требует, чтобы ни в одном не было ни куска переданного.
 *
 * ДВА СПОСОБА, И РАЗНИЦА МЕЖДУ НИМИ ЧЕСТНО НАЗВАНА:
 *   · КЛЮЧ В ССЫЛКЕ — просто. Кто получил ссылку, тот и прочёл. Годится для
 *     того, что вы и так отправили бы обычным сообщением, но не хотите
 *     оставлять в чужой переписке навсегда.
 *   · СЛОВО ОТДЕЛЬНО — по-настоящему. Ссылка идёт письмом, слово говорится
 *     голосом. Перехвативший одно не получает ничего.
 *
 * Охраняется tools/handoff-check.mjs.
 */
(function () {
  "use strict";

  var doc = document;
  var ICON = sbZnak("handoff");

  var ITER = 1000000;         /* растяжка слова: одна попытка для подбирающего */
  var MAX = 4000;             /* знаков текста; настоящий предел — длина ссылки, и она меряется */
  var URL_MAX = 6000;         /* ПОСТОЯННАЯ: не состав системы, а осторожная граница длины адреса.
                                 Браузеры держат больше; режут длинные ссылки ПЕРЕСЫЛЩИКИ, и этого
                                 числа Совет не знает — оно проверяется пересылкой, а не арифметикой,
                                 и так и сказано человеку. */

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lang() { try { return (window.sbLang && window.sbLang()) || "en"; } catch (e) { return "en"; } }

  /* base64url: в адресе нет места ни «+», ни «/», ни «=». */
  function b64u(buf) {
    var b = new Uint8Array(buf), s = "", i;
    for (i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return window.btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64u(str) {
    var s = String(str).replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = window.atob(s), out = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function rand(n) { var b = new Uint8Array(n); window.crypto.getRandomValues(b); return b; }

  function keyFromWord(word, salt) {
    var enc = new TextEncoder();
    var subtle = window.crypto.subtle;
    return subtle.importKey("raw", enc.encode(String(word)), { name: "PBKDF2" }, false, ["deriveKey"])
      .then(function (base) {
        return subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: ITER, hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      });
  }
  function keyFromBytes(bytes) {
    return window.crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  }

  /* ── ЗАПЕЧАТАТЬ ─────────────────────────────────────────────────────────
     Формат хвоста: 1.<способ>.<соль>.<номер>.<конверт>[.<ключ>]
     Ключ лежит в хвосте ТОЛЬКО в простом способе — и об этом сказано прямо. */
  /* ── ПЕРЕДАЁТСЯ НЕ ТОЛЬКО ТЕКСТ, НО И ЕГО ИМЯ (D-223) ───────────────────
     Получатель должен видеть, ЧТО ему прислали, а не голый кусок текста без
     начала. Имя едет внутри конверта, а не рядом с ним: снаружи по-прежнему
     не видно ничего. Конверт без имени открывается как раньше — старые
     ссылки продолжают работать. */
  function pack(text, name) {
    if (!name) return String(text);
    return "\u0000sb1\n" + String(name) + "\n" + String(text);
  }
  function unpack(raw) {
    var s = String(raw);
    if (s.indexOf("\u0000sb1\n") !== 0) return { name: null, text: s };
    var rest = s.slice(5);
    var nl = rest.indexOf("\n");
    if (nl < 0) return { name: null, text: s };
    return { name: rest.slice(0, nl), text: rest.slice(nl + 1) };
  }

  function seal(text, word, name) {
    var salt = rand(16), iv = rand(12);
    var body = new TextEncoder().encode(pack(text, name));
    var mode = word ? "w" : "k";
    var keyBytes = word ? null : rand(32);
    return (word ? keyFromWord(word, salt) : keyFromBytes(keyBytes)).then(function (key) {
      return window.crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, body);
    }).then(function (ct) {
      var parts = ["1", mode, b64u(salt), b64u(iv), b64u(ct)];
      if (!word) parts.push(b64u(keyBytes));
      return parts.join(".");
    });
  }

  function parse(payload) {
    var p = String(payload || "").split(".");
    if (p.length < 5 || p[0] !== "1") return null;
    return { mode: p[1], salt: p[2], iv: p[3], ct: p[4], key: p[5] || null };
  }

  function open(payload, word) {
    var r = parse(payload);
    if (!r) return Promise.reject(new Error("shape"));
    if (r.mode === "k" && !r.key) return Promise.reject(new Error("shape"));
    var salt = unb64u(r.salt), iv = unb64u(r.iv), ct = unb64u(r.ct);
    return (r.mode === "w" ? keyFromWord(word || "", salt) : keyFromBytes(unb64u(r.key)))
      .then(function (key) {
        return window.crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, ct);
      })
      .then(function (buf) { return new TextDecoder().decode(buf); });
  }

  window.sbHandoff = { seal: seal, open: open, parse: parse, unpack: unpack, sources: sources, needsWord: function (p) {
    var r = parse(p); return !!r && r.mode === "w";
  } };

  var UI = {
    en: {
      title: "Hand over", label: "Hand over",
      lead: "Seal it and send it as a link — no server will read it.",
      pick: "or take something you already have", pickNone: "nothing here yet",
      note: "note", file: "file", tooBig: "This makes a {n}-character link — too long. Keep the text shorter.",
      linkNote: "Length checked by arithmetic, not by sending. Some messengers cut long links — send yourself one and see.",
      text: "what you are handing over", modeKey: "key in the link",
      modeWord: "word said apart", word: "The word you will say out loud",
      make: "seal it", again: "Seal another", copy: "Copy the link", copied: "Copied",
      share: "Send…", copyFail: "This browser did not let the link be copied. It is selected above — copy it by hand.",
      copyText: "Copy the text", own: "Hand over something of your own",
      leadIn: "Someone sealed this and sent it to you. It was opened here, in your browser — no server saw it on the way.", ready: "Sealed. Send the link — the recipient needs nothing but it.",
      len: "{n} characters in the link", tooLong: "Too long for a link — keep it under {n} characters.",
      needWord: "Say a word — a long one. Whoever has the link can try words against it.",
      gotTitle: "Someone handed this to you", ask: "This one needs the word you were told.",
      openIt: "Open", badTitle: "This link does not open",
      bad: "Either it was damaged on the way, or the word is not the right one. Nothing else can be said — and guessing would be worse than silence.",
      honest: "The link cannot be recalled: it stays in the chat and in the browser history. The server never receives what you hand over — that is how the web works.",
      more: "what this does not give", hintKey: "simpler: whoever gets the link reads it", hintWord: "safer: say the word out loud", textPh: "text, a link or a file"
    },
    ru: {
      title: "Передать", label: "Передать",
      lead: "Запечатайте и отправьте ссылкой — ни один сервер её не прочтёт.",
      pick: "или взять то, что уже есть", pickNone: "пока нечего брать",
      note: "заметка", file: "файл", tooBig: "Выходит ссылка в {n} знаков — это слишком. Сократите текст.",
      linkNote: "Длина проверена арифметикой, а не пересылкой. Часть мессенджеров режет длинные ссылки — пришлите себе одну и посмотрите.",
      text: "что передаёте", modeKey: "ключ в ссылке",
      modeWord: "слово отдельно", word: "Слово, которое вы скажете голосом",
      make: "запечатать", again: "Запечатать ещё", copy: "Скопировать ссылку", copied: "Скопировано",
      share: "Отправить…", copyFail: "Браузер не дал скопировать ссылку. Она выделена выше — скопируйте её сами.",
      copyText: "Скопировать текст", own: "Передать своё",
      leadIn: "Это запечатали и прислали вам. Открыто здесь, в вашем браузере, — по дороге этого не видел ни один сервер.", ready: "Запечатано. Отправьте ссылку — получателю не нужно ничего, кроме неё.",
      len: "{n} знаков в ссылке", tooLong: "Слишком длинно для ссылки — уложитесь в {n} знаков.",
      needWord: "Назовите слово, и лучше длинное: тот, у кого ссылка, может перебирать слова.",
      gotTitle: "Вам передали", ask: "Здесь нужно слово, которое вам сказали.",
      openIt: "Открыть", badTitle: "Эта ссылка не открывается",
      bad: "Либо её повредило по дороге, либо слово не то. Больше сказать нечего — а угадывать было бы хуже, чем молчать.",
      honest: "Ссылку нельзя отозвать: она остаётся в переписке и в истории браузера. Сервер переданного не получает — так устроена сеть.",
      more: "чего это не даёт", hintKey: "проще: кто получил ссылку, тот и прочтёт", hintWord: "надёжнее: слово скажите голосом", textPh: "текст, ссылка или файл"
    },
    ee: {
      title: "Anna edasi", label: "Anna edasi",
      lead: "Pitseeri ja saada lingina — ükski server seda ei loe.",
      pick: "või võta see, mis juba olemas", pickNone: "praegu pole midagi võtta",
      note: "märkmik", file: "fail", tooBig: "Tuleb {n} märgiga link — liiga pikk. Lühenda teksti.",
      linkNote: "Pikkus on kontrollitud arvutusega, mitte saatmisega. Osa sõnumirakendusi lõikab pikki linke — saada endale üks ja vaata.",
      text: "mida annad edasi", modeKey: "võti lingis",
      modeWord: "sõna eraldi", word: "Sõna, mille ütled häälega",
      make: "pitseeri", again: "Pitseeri veel", copy: "Kopeeri link", copied: "Kopeeritud",
      share: "Saada…", copyFail: "Brauser ei lasknud linki kopeerida. See on ülal valitud — kopeeri see ise.",
      copyText: "Kopeeri tekst", own: "Anna edasi midagi oma",
      leadIn: "Keegi pitseeris selle ja saatis sulle. See avati siin, sinu brauseris — teel ei näinud seda ükski server.", ready: "Pitseeritud. Saada link — saajal pole vaja midagi peale selle.",
      len: "{n} märki lingis", tooLong: "Lingi jaoks liiga pikk — mahu {n} märgi sisse.",
      needWord: "Ütle sõna, pikem on parem: kellel on link, võib sõnu proovida.",
      gotTitle: "Sulle anti edasi", ask: "Siin on vaja sõna, mis sulle öeldi.",
      openIt: "Ava", badTitle: "See link ei avane",
      bad: "Kas ta sai teel viga või ei ole sõna õige. Rohkem ei saa öelda — ja arvamine oleks halvem kui vaikimine.",
      honest: "Linki ei saa tagasi võtta: see jääb vestlusesse ja brauseri ajalukku. Server edasiantut kunagi ei saa — nii on võrk ise ehitatud.",
      more: "mida see ei anna", hintKey: "lihtsam: kes lingi saab, see loeb", hintWord: "kindlam: ütle sõna häälega", textPh: "tekst, link või fail"
    }
  };
  function T() { return UI[lang()] || UI.en; }
  function fill(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] == null ? m : o[k]; }); }

  /* ── ОТКУДА БЕРЁТСЯ ПЕРЕДАВАЕМОЕ ────────────────────────────────────────
     Система перестаёт быть набором отдельных окон ровно там, где одно окно
     умеет взять содержимое другого. Заметки и Файлы отдают себя наружу
     давно — тем же протоколом, которым их читает Поиск; «Передать» просто
     спрашивает у них, вместо того чтобы заставлять человека перепечатывать. */
  function sources() {
    var out = [];
    try {
      var notes = (window.sbNotesStore && window.sbNotesStore.load()) || [];
      notes.forEach(function (n) {
        var text = String(n.text || "").trim();
        if (!text) return;
        out.push({ kind: "note", id: n.id, name: text.split("\n")[0].slice(0, 40), text: text });
      });
    } catch (e) { /* ignore */ }
    try {
      var files = (window.sbFilesAll && window.sbFilesAll()) || [];
      files.forEach(function (f) {
        if (f.content == null) return;
        out.push({ kind: "file", id: (f.path || []).join("/") + "/" + f.name, name: f.name, text: String(f.content) });
      });
    } catch (e) { /* ignore */ }
    return out;
  }

  function hashPayload() {
    var h = String(window.location.hash || "");
    return h.indexOf("#t=") === 0 ? h.slice(3) : null;
  }

  /* Принятое из другой комнаты ждёт здесь до ближайшей отрисовки (D-240). */
  var pending = null;

  function render(win) {
    var host = (win && win.el) ? win.el.querySelector(".window-body") : win;
    if (!host) return;
    var t = T();
    var incoming = hashPayload();
    var keep = window.sbKeepScroll ? window.sbKeepScroll(host) : null;

    host.innerHTML =
      '<div class="hf-wrap">' +
        /* Чистота Б (D-843-ONE-ACTION): заголовок, повторявший шапку окна, снят;
           вступление — одна строка; выбор — словами, под ним одна строка про
           выбранное; действие одно — «запечатать»; граница — под «чего это не
           даёт», двумя строками. */
        '<div class="hf-head"><p class="hf-lead">' + esc(incoming ? t.leadIn : t.lead) + '</p></div>' +
        (incoming ? '<section class="hf-in"></section>' +
          /* Кто пришёл ЧИТАТЬ, видит прочитанное, а не форму отправки: она
             свёрнута до его же просьбы (D-279). */
          '<button type="button" class="hf-act hf-own" data-act="hf-own">' + esc(t.own) + '</button>' : '') +
        '<section class="hf-out"' + (incoming ? ' hidden' : '') + '>' +
          /* У каждой ручки есть имя (D-321): подпись над полем и слова перед
             списком видны глазом — и слышны теми же словами. */
          '<label class="hf-lab">' + esc(t.text) + '</label>' +
          '<textarea class="hf-text" rows="5" autocomplete="off" maxlength="' + MAX + '" aria-label="' + esc(t.text) + '" placeholder="' + esc(t.textPh) + '"></textarea>' +
          '<div class="hf-pick"><span class="hf-pick-l">' + esc(t.pick) + '</span>' +
            '<select class="hf-src" aria-label="' + esc(t.pick) + '"><option value="">—</option></select></div>' +
          '<div class="hf-modes" role="radiogroup">' +
            '<label class="hf-mode"><input type="radio" name="hfmode" value="k" checked>' + esc(t.modeKey) + '</label>' +
            '<label class="hf-mode"><input type="radio" name="hfmode" value="w">' + esc(t.modeWord) + '</label>' +
          '</div>' +
          '<p class="hf-mode-hint">' + esc(t.hintKey) + '</p>' +
          '<input type="text" class="hf-sendword" autocomplete="off" placeholder="' + esc(t.word) + '" hidden>' +
          /* 18/31m (раунд 17): «чего это не даёт ›» — тихая кнопка рядом с «запечатать» (в приёме — под разделом, как было) */
          '<div class="hf-row"><button type="button" class="hf-act" data-act="hf-seal">' + esc(t.make) + '</button>' +
            (incoming ? '' : '<details class="sb-more"><summary>' + esc(t.more) + '</summary><p class="hf-honest">' + esc(t.honest) + '</p></details>') + '</div>' +
          '<div class="hf-link" hidden></div>' +
          '<p class="hf-say" role="status"></p>' +
        '</section>' +
        (incoming ? '<details class="sb-more"><summary>' + esc(t.more) + '</summary><p class="hf-honest">' + esc(t.honest) + '</p></details>' : '') +
      '</div>';
    /* Вещь, принятая из другой комнаты, ложится в поле — и забывается:
       второй раз её никто не приносил. */
    if (pending) {
      var box = host.querySelector(".hf-text");
      if (box) { box.value = (pending.name ? pending.name + "\n\n" : "") + pending.text; }
      pending = null;
    }
    if (keep) keep();

    /* Список того, что уже лежит в системе. Пусто — так и сказано, а не
       пустой выпадающий список, который выглядит сломанным. */
    var src = host.querySelector(".hf-src");
    var have = sources();
    if (src) {
      if (!have.length) {
        src.innerHTML = '<option value="">' + esc(t.pickNone) + '</option>';
        src.disabled = true;
        /* «или взять то, что уже есть» не стоит, пока брать нечего (Чистота Б). */
        var pk = host.querySelector(".hf-pick"); if (pk) pk.hidden = true;
      } else {
        src.innerHTML = '<option value="">—</option>' + have.map(function (o, i) {
          return '<option value="' + i + '">' + esc((o.kind === "note" ? t.note : t.file) + " · " + o.name) + '</option>';
        }).join("");
      }
    }
    var picked = null;

    var inBox = host.querySelector(".hf-in");
    if (incoming) showIncoming(inBox, incoming, t);

    host.addEventListener("change", function (ev) {
      if (ev.target.name === "hfmode") {
        host.querySelector(".hf-sendword").hidden = ev.target.value !== "w";
        var hint = host.querySelector(".hf-mode-hint");
        if (hint) hint.textContent = ev.target.value === "w" ? t.hintWord : t.hintKey;
        return;
      }
      if (ev.target.classList && ev.target.classList.contains("hf-src")) {
        var i = ev.target.value;
        picked = (i === "") ? null : have[+i];
        if (picked) host.querySelector(".hf-text").value = picked.text;
      }
    });

    host.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-act]");
      if (!b) return;
      var act = b.getAttribute("data-act");

      if (act === "hf-seal") {
        var text = host.querySelector(".hf-text").value;
        var mode = (host.querySelector('input[name="hfmode"]:checked') || {}).value || "k";
        var word = mode === "w" ? host.querySelector(".hf-sendword").value : null;
        var say = host.querySelector(".hf-say");
        if (!text) return;
        if (mode === "w" && !word) { say.textContent = t.needWord; return; }
        b.disabled = true; say.textContent = "…";
        var name = picked && picked.text === text ? picked.name : null;
        seal(text, word, name).then(function (payload) {
          b.disabled = false;
          /* В КОВЧЕГЕ (D-314) у страницы нет адреса в сети: ссылка ведёт туда,
             откуда ковчег собран, если он собран с защищённого адреса. ОТКАТ:
             такого адреса нет — ссылка на сам файл, и она сработает только
             на этом компьютере (это сказано в ковчеге). */
          var base = window.SB_ARK
            ? (window.SB_ARK.from || window.location.href.split("#")[0].split("?")[0])
            : window.location.origin + window.location.pathname;
          var url = base + "#t=" + payload;
          /* Предел меряется на ГОТОВОЙ ссылке, а не на длине текста: сколько
             займёт конверт, заранее не знает никто. */
          if (url.length > URL_MAX) { say.textContent = fill(t.tooBig, { n: url.length }); return; }
          var box = host.querySelector(".hf-link");
          box.hidden = false;
          /* ОТПРАВИТЬ — ТЕМ, ЧЕМ УСТРОЙСТВО И ТАК ОТПРАВЛЯЕТ (D-279). На
             телефоне это общий лист «Поделиться»: мессенджер, почта, что
             угодно. Кнопка есть только там, где устройство это умеет; копия
             остаётся всегда. */
          var canShare = typeof navigator.share === "function";
          box.innerHTML = '<p class="hf-ready">' + esc(t.ready) + '</p>' +
            '<code class="hf-url"></code>' +
            '<div class="hf-link-acts">' +
              (canShare ? '<button type="button" class="hf-act primary" data-act="hf-share">' + esc(t.share) + '</button>' : '') +
              '<button type="button" class="hf-act" data-act="hf-copy">' + esc(t.copy) + '</button>' +
            '</div>' +
            '<span class="hf-len">' + esc(fill(t.len, { n: url.length })) + '</span>' +
            '<span class="hf-len">' + esc(t.linkNote) + '</span>';
          box.querySelector(".hf-url").textContent = url;
          say.textContent = "";
          /* Ссылка появляется ниже поля — на телефоне это за краем окна, и
             человек не видел, что всё уже готово. Окно само подводит к ней. */
          /* «меньше движения» на устройстве — прокрутка без плавности */
          var reduced = false; try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { reduced = false; }
          try { box.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" }); } catch (e) { /* старый браузер: без прокрутки */ }
        }, function () { b.disabled = false; say.textContent = t.bad; });
        return;
      }

      if (act === "hf-copy") {
        var u = host.querySelector(".hf-url");
        if (!u) return;
        copyOut(u.textContent, u, host.querySelector(".hf-say"), t);
        return;
      }

      if (act === "hf-share") {
        var su = host.querySelector(".hf-url");
        if (!su || typeof navigator.share !== "function") return;
        /* Отказ человека закрыть лист — не ошибка: он передумал. */
        navigator.share({ url: su.textContent, title: t.title }).catch(function () { /* лист закрыли */ });
        return;
      }

      if (act === "hf-own") {
        var out = host.querySelector(".hf-out");
        if (out) { out.hidden = false; b.hidden = true; var ta = out.querySelector(".hf-text"); if (ta) ta.focus(); }
        return;
      }

      if (act === "hf-copytext") {
        var gt = host.querySelector(".hf-got-text");
        if (gt) copyOut(gt.__sbRaw != null ? gt.__sbRaw : gt.textContent, gt, host.querySelector(".hf-got-say"), t);
        return;
      }

      if (act === "hf-open") {
        var w = host.querySelector(".hf-word").value;
        var payload = hashPayload();
        b.disabled = true;
        open(payload, w).then(function (text) {
          b.disabled = false;
          paintGot(inBox, text, t);
        }, function () {
          b.disabled = false;
          paintBad(inBox, t, true);
        });
      }
    });
  }

  /* КОПИЯ ГОВОРИТ ПРАВДУ (D-279). «Скопировано» писалось сразу, до ответа
     браузера, — и тогда, когда он отказал. Теперь слово ждёт ответа буфера;
     отказ назван, а сам текст выделен, чтобы скопировать его рукой. */
  function copyOut(text, el, say, t) {
    function selectIt() {
      try { var rg = doc.createRange(); rg.selectNodeContents(el); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rg); } catch (e) { /* выделить нечем */ }
    }
    function failed() { selectIt(); if (say) say.textContent = t.copyFail; }
    var cb = navigator.clipboard;
    if (!cb || typeof cb.writeText !== "function") { failed(); return; }
    var p;
    try { p = cb.writeText(text); } catch (e) { failed(); return; }
    Promise.resolve(p).then(function () { if (say) say.textContent = t.copied; }, failed);
  }

  function showIncoming(box, payload, t) {
    if (!box) return;
    var r = parse(payload);
    if (!r) { paintBad(box, t, false); return; }
    if (r.mode === "w") {
      box.innerHTML =
        '<div class="hf-ask">' +
          '<h3>' + esc(t.gotTitle) + '</h3>' +
          '<p>' + esc(t.ask) + '</p>' +
          /* one-time-code, а не off: поле пароля без формы Chromium на off считал
             входом на sys.baby и писал соседний набранный текст «логином» в свой
             файл паролей (Р-S2.2, D-358, вариант А основателя). */
          '<input type="password" class="hf-word" autocomplete="one-time-code" placeholder="' + esc(t.word) + '">' +
          '<button type="button" class="hf-act" data-act="hf-open">' + esc(t.openIt) + '</button>' +
        '</div>';
      return;
    }
    open(payload, null).then(function (text) { paintGot(box, text, t); },
                            function () { paintBad(box, t, false); });
  }
  function paintGot(box, raw, t) {
    /* Переданное НЕ кладётся никуда: ни в хранилище, ни в конверт. Оно живёт
       ровно столько, сколько открыто это окно. */
    var got = unpack(raw);
    box.innerHTML = '<div class="hf-got"><h3>' + esc(t.gotTitle) + '</h3>' +
      (got.name ? '<p class="hf-got-name"></p>' : '') +
      '<pre class="hf-got-text"></pre>' +
      '<button type="button" class="hf-act" data-act="hf-copytext">' + esc(t.copyText) + '</button>' +
      '<p class="hf-say hf-got-say" role="status"></p></div>';
    if (got.name) box.querySelector(".hf-got-name").textContent = got.name;
    /* ЖИВЫЕ СМАЙЛИКИ (D-590): переданный текст несёт простые эмодзи — у
       получателя они оживают; копируется по-прежнему сам текст. */
    var gotEl = box.querySelector(".hf-got-text");
    gotEl.__sbRaw = got.text;
    if (window.sbSmiles && window.sbSmiles.has(got.text)) gotEl.innerHTML = window.sbSmiles.render(got.text);
    else gotEl.textContent = got.text;
  }
  function paintBad(box, t, keepAsk) {
    var ask = keepAsk ? box.querySelector(".hf-ask") : null;
    var html = '<div class="hf-bad"><h3>' + esc(t.badTitle) + '</h3><p>' + esc(t.bad) + '</p></div>';
    if (ask) { var old = box.querySelector(".hf-bad"); if (old) old.remove(); ask.insertAdjacentHTML("afterend", html); }
    else box.innerHTML = html;
  }

  if (typeof window.registerApp === "function") {
    window.registerApp("handoff", {
      /* ПРИЁМ ВЕЩЕЙ ИЗ ДРУГИХ КОМНАТ (D-240). «Передать» — единственная
         комната, из которой вещь уходит к ДРУГОМУ ЧЕЛОВЕКУ, и потому она
         обязана уметь принять что угодно из своих же комнат: иначе человек
         снова копирует руками. Приёмник кладёт текст в поле и открывает
         окно — запечатывать или нет, решает человек, а не передача.
         Охраняется tools/hand-check.mjs. */
      takes: ["запись", "файл", "письмо"],
      take: function (thing) {
        if (!thing || typeof thing.text !== "string") return false;
        pending = { name: String(thing.name || ""), text: thing.text };
        var win = typeof window.getOpenWindow === "function" ? window.getOpenWindow("handoff") : null;
        if (!win && typeof window.toggleApp === "function") window.toggleApp("handoff");
        else if (win) { try { render(win); } catch (e) { /* окно перерисуется само */ } }
        return true;
      },
      title: UI.en.title,
      label: UI.en.label,
      i18n: { ru: { title: UI.ru.title, label: UI.ru.label }, ee: { title: UI.ee.title, label: UI.ee.label } },
      color: "linear-gradient(160deg,#a8e6cf 0%,#3f9d7a 52%,#123a2c 100%)",
      icon: ICON,
      size: { w: 680, h: 660 },
      retranslate: true,
      render: render
    });
  }

  /* Пришли по ссылке — окно открывается само: человек не должен искать, куда
     нести то, что ему прислали. */
  function openIfIncoming() {
    if (!hashPayload()) return;
    if (typeof window.toggleApp !== "function") { setTimeout(openIfIncoming, 200); return; }
    /* Спрашивается реестр окон, а не разметка: закрываемое окно ещё живёт в
       разметке на время своего ухода, и ссылка, пришедшая в этот миг,
       считалась «уже открытой» — окно так и не вставало (D-279). */
    var open = typeof window.getOpenWindow === "function" ? window.getOpenWindow("handoff") : null;
    if (open) { if (window.focusWindow) { try { window.focusWindow("handoff"); } catch (e) { /* окно на месте — поднять не удалось, не страшно */ } } return; }
    try { window.toggleApp("handoff"); } catch (e) { setTimeout(openIfIncoming, 300); }
  }
  doc.addEventListener("sysbaby:desktop-ready", function () { setTimeout(openIfIncoming, 120); }, { once: true });
  /* ССЫЛКА, ВСТАВЛЕННАЯ В ТУ ЖЕ ВКЛАДКУ (D-279). Меняется только хвост после
     «#», и страница не перезагружается — раньше «Передать» не замечал этого
     вовсе, и присланная себе ссылка «не работала». Теперь смена хвоста
     открывает окно, а открытое — перерисовывает с новым переданным. */
  window.addEventListener("hashchange", function () {
    if (!hashPayload()) return;
    var win = typeof window.getOpenWindow === "function" ? window.getOpenWindow("handoff") : null;
    if (win) { try { render(win); } catch (e) { /* окно перерисуется само */ } }
    else openIfIncoming();
  });
  setTimeout(openIfIncoming, 1500);
})();
