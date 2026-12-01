/* sys.baby — «РОЖДЕНИЕ» НА ВОРОТАХ · решение D-1362-BIRTH-VIDEO.
 *
 * Основатель 23.11.2026 утвердил загрузку Г5 «Рождение» (эталон zagruzka-G5-ETALON.html) в виде заранее отрисованного
 * видео: отдельный слой поверх ворот (с H4e6 — живой рисунок, только для нового дома: D-1446; с H4e7 — сразу после
 * нажатия, основатель 30.11.2026). Видимого слова «готово» нет: для экранного
 * чтения оно остаётся скрытым живым статусом и говорится только тогда, когда ворота и правда открылись.
 *
 * КАК УСТРОЕНО
 *   · Слой встаёт только для нового дома, сразу после нажатия «сказать новое слово» (H4e7, основатель 30.11.2026;
 *     прежде — после принятого слова, D-1447): shell.js зовёт sbBirth.begin() одинаково на обоих путях и sbBirth.end()
 *     в миг ответа. Ни одна строка входа его не дожидается, финала «готово» нет (закон login-responsive-check и одна
 *     минута ответа D-1357 те же). Вход словом — без слоя (D-1446).
 *   · Видео — обычные файлы того же источника (core/birth/*.webm, запасной *.mp4 H.264): никаких blob-адресов и
 *     потоков (CSP media-src 'self' и так это позволяет). Вступление «рождение» → бесшовная петля, пока работа идёт.
 *   · Слой — сосед ворот в <body>, а не их часть: вес ворот (gate-weight-check) не растёт; заводится лениво, в простое
 *     после того, как открыт лист первого слова (D-1446), и уходит вместе с воротами.
 *   · Меньше движения (data-motion="reduced" или prefers-reduced-motion) — неподвижный кадр петли, видео не грузится.
 *   · Слабое устройство: видео не успело пойти за 1,5 с — до конца этого ожидания стоит тот же неподвижный кадр; ни
 *     холста, ни кадров главного потока — только прозрачность слоя.
 * Охраняется tools/birth-video-check.mjs.
 *
 * ЖИВОЙ РИСУНОК (D-1430-BIRTH-LIVE, основатель 25.11.2026): загрузка — живой рисунок по эталону Г5 (core/birth-live.js:
 * диск, знак из света, искры из строки слова, звёзды по кругу), без «готово» и без видео. Закон birth-video-check
 * (D-1362) требовал в слое идущее видео; 27.11.2026 основатель подтвердил эталон — закон переведён (D-1446), живой вид
 * стал видом по умолчанию (строка MODE ниже; ?birth=live и html[data-birth="live"] по-прежнему его же и включают).
 *
 * H4e6 (D-1446-GATE-BIRTH-LIVE-NEW-HOME, основатель 27.11.2026): «при авторизации, когда нажимаешь «Войти», это видео не
 * должно отображаться» и «сравни, какое я видео … утверждал, и то, что сейчас, по-прежнему все точно так же». Живой рисунок
 * эталона Г5 — вид по умолчанию (MODE = "live"), видео не играет нигде; слой встаёт только для нового дома (лист первого
 * слова). Вход словом и переезд прежнего замка — без слоя: ворота думают сами. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  /* папка роликов — рядом с этим файлом (core/birth/), от адреса самого сценария: система открывается и из /os/, и из
     корня (root-is-os), и относительный путь от страницы вёл бы не туда. Адреса сценария нет (ковчег — один файл) —
     путь от страницы, как прежде */
  var BASE = "core/birth/";
  try { var selfSrc = doc.currentScript && doc.currentScript.src; if (selfSrc) BASE = new URL("birth/", selfSrc).href; } catch (e) { /* старый браузер — путь от страницы */ }
  var MODE = "live";
  function liveWanted() {
    if (root.getAttribute("data-birth") === "live") return true;
    /* адрес чистится до первого кадра (index.html) — сказанное в нём хранит window.__sbEntry */
    try { return new URLSearchParams(window.__sbEntry || window.location.search).get("birth") === "live" || MODE === "live"; } catch (e) { return MODE === "live"; }
  }
  var build = (function () { var m = doc.querySelector('meta[name="sysbaby-build"]'); return m ? m.getAttribute("content") : ""; })();
  function src(name) { return BASE + name + (build ? "?b=" + encodeURIComponent(build) : ""); }
  function reduced() {
    if (root.getAttribute("data-motion") === "reduced") return true;
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
  }
  function orient() { return window.innerWidth >= window.innerHeight ? "land" : "port"; }

  var gate = null, layer = null, still = null, say = null, vids = null, built = "", state = "idle", calmNow = false;
  var hideTimer = 0, slowTimer = 0, playWait = false, playTok = 0, obs = null, live = null, liveLoading = false;
  /* живой рисунок подключён самой страницей (тег defer id="sbBirthLiveJs"): код в страницу сам себя
     не дописывает (закон no-foreign-code). Здесь — только дождаться его и прогреть один раз */
  /* D-1447: ворота думают — прогрев рисунка ждёт (birth-live.js pause) */
  /* H4e7: прогрев стоит и пока слой на экране, и ещё миг после ответа ворот (шаг прогрева на слабом телефоне — до 200 мс:
     он не должен лечь между ответом и его кадром, D-1357); ворота ушли — прогрев больше не нужен (2 — бросить) */
  var calmUntil = 0;
  function gateBusy() { if (!gate) return 2; return !!(gate.classList.contains("vg-work") || state === "on" || performance.now() < calmUntil); }
  /* H4e7: слой встаёт с нажатия — рисунок должен быть прогрет к нему: прогрев идёт сразу, как открыт лист слова, шаг за
     шагом своими задачами (warm(null, false, true)), а не в редкие простои, пока сцена двери живёт; пока ворота думают —
     стоит (pause), как и прежде; одинаково на обоих путях */
  function loadLive(then) {
    if (window.sbBirthLive) { if (window.sbBirthLive.pause) window.sbBirthLive.pause(gateBusy); window.sbBirthLive.warm(null, false, true); then(); return; }
    var s = doc.getElementById("sbBirthLiveJs");
    if (!s) return;
    if (liveLoading) { s.addEventListener("load", function () { if (window.sbBirthLive) then(); }); return; }
    liveLoading = true;
    s.addEventListener("load", function () { liveLoading = false; if (window.sbBirthLive) { if (window.sbBirthLive.pause) window.sbBirthLive.pause(gateBusy); window.sbBirthLive.warm(null, false, true); then(); } });
    s.addEventListener("error", function () { liveLoading = false; });
  }

  function mkVideo(name, loop) {
    var v = doc.createElement("video");
    v.className = "sbb-v";
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = !!loop; v.preload = "auto"; v.disablePictureInPicture = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.setAttribute("aria-hidden", "true");
    var a = doc.createElement("source"); a.src = src(name + ".webm"); a.type = 'video/webm; codecs="vp9"';
    var b = doc.createElement("source"); b.src = src(name + ".mp4"); b.type = "video/mp4";
    b.addEventListener("error", function () { v._broken = true; });
    v.appendChild(a); v.appendChild(b);
    return v;
  }
  /* Слой заводится один раз на ворота; видео — только когда движение разрешено. */
  function ensure() {
    /* H4e7: рисунок не прогрет к нажатию (слабое устройство, слово набрано быстро) — слой встаёт тьмой эталона без рисунка:
       догревать его посреди работы замка нельзя (поток работы, D-1357) */
    var o = orient(), calm = reduced(), wantLive = liveWanted(), isLive = wantLive && !!window.sbBirthLive && (!window.sbBirthLive.ready || window.sbBirthLive.ready());
    var key = isLive ? "live" + (calm ? ":calm" : "") : wantLive ? "wait" : o + (calm ? ":calm" : "");
    if (layer && built === key) return;
    drop();
    built = key;
    layer = doc.createElement("div");
    layer.id = "sbBirth"; layer.setAttribute("aria-hidden", "true");
    var dim = doc.createElement("div"); dim.className = "sbb-dim"; layer.appendChild(dim);
    if (isLive) {
      /* живой рисунок: холст по эталону Г5, без видео и без кадра; меньше движения — один неподвижный кадр рисунка */
      layer.classList.add("sbb-live");
      vids = null; still = null;
      live = window.sbBirthLive.mount(layer, { reduced: calm });
      doc.body.appendChild(layer);
      ensureSay();
      return;
    }
    if (wantLive) {
      /* живой вид, а рисунок ещё не пришёл — одна тьма эталона, без ролика; пришёл — слой пересобирается живым */
      layer.classList.add("sbb-live");
      vids = null; still = null;
      doc.body.appendChild(layer);
      ensureSay();
      loadLive(function () { if (state === "on" && built === "wait") { var was = layer; ensure(); if (layer !== was && layer) { live.start(); layer.classList.add("on"); layer.setAttribute("data-state", "on"); } } });
      return;
    }
    still = doc.createElement("img"); still.className = "sbb-still"; still.alt = ""; still.decoding = "async"; still.src = src(o + "-still.webp");
    layer.appendChild(still);
    if (!calm) {
      vids = { intro: mkVideo(o + "-intro", false), loop: mkVideo(o + "-loop", true) };
      layer.appendChild(vids.intro); layer.appendChild(vids.loop);
      /* вступление кончилось — петля продолжает с того же кадра; показ меняется, когда петля уже идёт */
      vids.intro.addEventListener("ended", function () { if (state === "on" && !calmNow) play(vids.loop); });
      vids.intro.addEventListener("playing", function () { if (state === "on" && !calmNow) { clearTimeout(slowTimer); vids.intro.classList.add("on"); } });
      vids.loop.addEventListener("playing", function () { if (state === "on" && !calmNow) { vids.loop.classList.add("on"); vids.intro.classList.remove("on"); } });
    } else vids = null;
    doc.body.appendChild(layer);
    ensureSay();
  }
  function ensureSay() {
    if (!say) {
      say = doc.createElement("p");
      say.id = "sbBirthSay"; say.className = "sbb-say"; say.setAttribute("role", "status"); say.setAttribute("aria-live", "polite");
      doc.body.appendChild(say);
    }
  }
  function drop() {
    if (live) { live.destroy(); live = null; }
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    if (vids) { [vids.intro, vids.loop].forEach(function (v) { try { v.pause(); v.removeAttribute("src"); while (v.firstChild) v.removeChild(v.firstChild); v.load(); } catch (e) { /* уже снято */ } }); }
    layer = null; still = null; vids = null; built = "";
  }
  function play(v) {
    try { var p = v.play(); if (p && p.catch) p.catch(function () { useStill(); }); } catch (e) { useStill(); }
  }
  function useStill() {
    if (state !== "on") return;
    calmNow = true;
    if (still) still.classList.add("on");
    if (vids) { vids.intro.classList.remove("on"); vids.loop.classList.remove("on"); try { vids.intro.pause(); vids.loop.pause(); } catch (e) { /* стоит */ } }
  }
  /* D-1446: новый дом — открыт лист первого слова или нового слова по коду; «Войти» словом (и переезд) — без слоя */
  function shown(id) {
    var e = doc.getElementById(id);
    if (!e || !e.getClientRects().length) return false;
    for (var n = e; n && n.nodeType === 1; n = n.parentElement) { if (n.hidden) return false; var c = getComputedStyle(n); if (c.display === "none" || c.visibility === "hidden") return false; }
    return true;
  }
  function newHome() { return shown("sbFirstWord") || shown("sbVaultNew"); }
  function start(force) {
    if (state === "on") return;
    if (!force && !newHome()) return;
    clearTimeout(hideTimer);
    ensure();
    state = "on"; calmNow = !vids && !live && !!still;
    if (say) say.textContent = "";
    layer.classList.remove("out"); layer.classList.remove("cut");
    if (live) { live.start(); rest(true); }
    else if (calmNow) still.classList.add("on");
    else if (vids) {
      still.classList.remove("on");
      if ((vids.intro._broken && vids.loop._broken)) useStill();
      else {
        try { vids.intro.currentTime = 0; vids.loop.currentTime = 0; } catch (e) { /* ещё не загружено */ }
        play(vids.intro);
        /* слабое устройство или сеть: видео не пошло за 1,5 с — неподвижный кадр до конца этого ожидания */
        slowTimer = setTimeout(function () { if (state === "on" && vids && !vids.intro.classList.contains("on") && !vids.loop.classList.contains("on")) useStill(); }, 1500);
      }
    }
    /* H4e8 (основатель 30.11.2026: «как только нажимаешь на кнопку сказать новое слово, сразу же должен появиться видео
       слой загрузки»): слой встаёт в том же кадре, что и нажатие, сразу непрозрачным — без перехода появления (now);
       уход (out / cut) — прежними переходами */
    layer.classList.add("now"); layer.classList.add("on");
    layer.setAttribute("data-state", "on");
  }
  function stop() {
    if (state !== "on") return;
    state = "off";
    clearTimeout(slowTimer);
    if (!layer) return;
    /* D-1425 (осмотр H4e4, п.1): отказ виден сразу — слой не тает поверх «это слово не открывает», а снимается в
       том же кадре: ни полсекунды «рождения» после неверного слова. Удача — тает, как прежде.
       D-1430: ключ готов — живой рисунок не дожидается своего финала, мягко тает за время сцены. */
    var refused = !!gate && (gate.classList.contains("vg-wrong") || ["sbVaultErr", "sbFirstErr", "sbVaultRecErr"].some(function (id) {
      var e = doc.getElementById(id); return !!(e && !e.hidden && e.textContent.trim() && !e.classList.contains("vg-note"));
    }));
    /* H4e7: ответ ворот — рисунок больше не рисует кадров (на обоих путях одинаково), слой тает прозрачностью: последний
       кадр стоит, ответ (лист «Защита мира» или строка отказа) рисуется без кадров рисунка между ним и экраном (D-1357) */
    if (live) live.stop();
    layer.classList.remove("now"); layer.classList.remove("on"); layer.classList.add(refused ? "cut" : "out"); layer.setAttribute("data-state", "off");
    if (refused && vids) { try { vids.intro.pause(); vids.loop.pause(); } catch (e) { /* стоит */ } }
    /* ворота открылись (или встал лист «Защита мира») — экранному чтению говорится «готово»; отказ молчит */
    setTimeout(function () {
      var opened = (gate && gate.classList.contains("vg-open")) || !!doc.getElementById("sbGuardGo");
      if (opened && say) say.textContent = gateWord("lock.birth.done");
    }, 0);
    hideTimer = setTimeout(function () {
      if (state === "on" || !layer) return;
      if (vids) { try { vids.intro.pause(); vids.loop.pause(); vids.intro.classList.remove("on"); vids.loop.classList.remove("on"); } catch (e) { /* стоит */ } }
      if (still) still.classList.remove("on");
      if (live) live.stop();
      rest(false);
      calmNow = false;
      layer.classList.remove("out"); layer.classList.remove("cut");
    }, 700);
  }
  /* D-1447: сцена двери под рисунком стоит (doors.js sbScenes.rest) — кадры слабого телефона уходят рисунку */
  function rest(on) { try { if (window.sbScenes && window.sbScenes.rest) window.sbScenes.rest(on); } catch (e) { /* без сцены */ } }
  function gateWord(key) {
    var lang = (gate && gate.getAttribute("lang")) || "";
    var l = lang.indexOf("ru") === 0 ? "ru" : lang.indexOf("et") === 0 || lang.indexOf("ee") === 0 ? "ee" : lang ? "en" : "";
    try { if (l && typeof window.sbTIn === "function") return window.sbTIn(l, key); } catch (e) { /* словаря нет */ }
    try { if (typeof window.sbT === "function") return window.sbT(key); } catch (e) { /* словаря нет */ }
    return "";
  }
  function gone() {
    clearTimeout(slowTimer); clearTimeout(hideTimer); playWait = false;
    state = "idle";
    if (obs) { obs.disconnect(); obs = null; }
    gate = null;
    /* слой тает и уходит вместе с воротами; статус чтения живёт ещё миг, чтобы «готово» успело прозвучать */
    var l = layer, s = say, lv = live;
    layer = null; vids = null; still = null; built = ""; say = null; live = null;
    if (lv) { setTimeout(function () { lv.destroy(); }, 700); rest(false); }
    /* снятие видео — в простое, не в задаче раскладки стола */
    if (l) { l.classList.remove("on"); l.classList.add("out"); setTimeout(function () { var rm = function () { if (l.parentNode) l.parentNode.removeChild(l); }; if (window.requestIdleCallback) window.requestIdleCallback(rm, { timeout: 3000 }); else rm(); }, 700); }
    if (s) setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 4000);
  }

  window.sbBirth = {
    /* shell.js зовёт, когда ворота встали. */
    watch: function (g) {
      if (!g || g === gate) return;
      if (gate) gone();
      gate = g;
      obs = new MutationObserver(function () {
        if (!gate) return;
        if (!gate.isConnected) { gone(); return; }
        /* H4e7: рисунок встаёт в миг нажатия, пока лист со строкой слова ещё виден, — знаки строки он берёт сам
           (LD.signs); снимок в простое (D-1447) больше не нужен */
      });
      obs.observe(gate, { attributes: true, attributeFilter: ["class"] });
      doc.addEventListener("sysbaby:door-gone", function () { if (gate === g) gone(); }, { once: true });
      /* слой и видео — в простое, когда ворота уже стоят: загрузка не отнимает кадров у их появления */
      var warm = function () { if (gate === g && state === "idle") { if (liveWanted()) loadLive(function () { if (gate === g && state === "idle") ensure(); }); else ensure(); } };
      var later = function () { if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 2500 }); else setTimeout(warm, 1200); };
      /* D-1446: слой нужен только новому дому — рисунок греется, когда открыт лист первого слова (пока человек пишет
         слово), а не у каждой двери: вход словом не платит за него ни одной задачей главного потока */
      var first = g.querySelector("#sbVaultFirst");
      /* H4e7: лист слова встал — прогрев через миг сцены листа (не ждёт редкого простоя: слой нужен уже к нажатию) */
      if (first) first.addEventListener("click", function () { setTimeout(warm, 450); }, { once: true }); else later();
    },
    /* H4e7 (основатель 30.11.2026: «При регистрации видео слой загрузки должен показываться сразу после нажатия»;
       отменяет «только когда слово принято» D-1447): shell.js зовёт begin() в миг нажатия «сказать новое слово» — сразу
       за строкой «Считаю…» и одинаково на обоих путях (пустое устройство и устройство с домом), до развилки: ни миг, ни
       способ появления слоя не говорят, есть ли здесь дом (D-1357). Рисунок идёт, пока ворота думают; ответ — end():
       принято — рисунок тает за время сцены и под ним уже стоит «Защита мира»; отказ — слой гаснет коротко (--t-touch)
       в тот же миг, когда встаёт «Не получилось запереть…» (отказ виден сразу, D-1425). Вход словом — без слоя (D-1446). */
    begin: function () {
      if (!gate || state === "on" || playWait || !newHome()) return;
      ++playTok;
      /* H4e8: слой — в самой задаче нажатия, до тяжёлой работы замка: первый кадр после нажатия уже несёт слой (тьма
         эталона и первый кадр рисунка — в том же кадре, rAF рисунка идёт до отрисовки). Одинаково на обоих путях (D-1357);
         недогретый рисунок посреди работы не догревается (слой — тьмой эталона, см. ensure) */
      start(true);
    },
    /* ответ ворот лёг в разметку (лист «Защита мира» или строка отказа) — слой уходит в том же миге */
    end: function () {
      playTok++; playWait = false; calmUntil = performance.now() + 2000;
      stop();
    },
    state: function () { return { state: state, calm: calmNow, layer: !!layer, built: built, live: !!live }; }
  };
})();
