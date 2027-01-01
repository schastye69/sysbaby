/* sys.baby — core/timeline.js · 1. ПАМЯТЬ ШАГОВ линии откатов; 2. САМА ЛИНИЯ (ниже). D-1942-REWIND-REAL-STEPS.
   Основатель 19.12.2026: «200 шагов, и всегда 200 последних шагов сохраняются. Всегда. Независимо, закрыл ты систему, не
   закрыл»; 30.12.2026: «там можно отменять действие или возвращаться вперёд… она должна работать идеально, полноценно».

   ЧТО ТАКОЕ ШАГ. Одно дело человека: окно открыто или закрыто; запись создана, изменена, убрана в Эхо, возвращена;
   файл или папка — то же самое; значок передвинут, убран, переименован; тема сменена. Шаг хранит не копию мира, а
   РАЗНИЦУ: что было на этом месте и что стало. Откат кладёт прежнее, ход вперёд — новое.

   ОДНА ДВЕРЬ. Всё, что система запоминает, проходит через sbDB.set / sbDB.remove; здесь эта дверь слушается, и только
   для мест из описи ROOMS. Переписка, ключи, письма, карточки клиентов и всё отправленное в опись не входят и войти не
   должны: отправленное не отматывается.

   НИЧЕГО НЕ ТЕРЯЕТСЯ. (1) Разница ложится, только если на месте лежит ровно то, что ожидалось: правка из другой вкладки
   или с другого устройства новее — и шаг её не трогает. (2) Когда после отката человек делает новое дело, «будущее»
   кончается; всё, что в нём было создано или написано, уходит в Эхо и возвращается оттуда. (3) «Стереть навсегда» —
   навсегда: стёртое уходит и из памяти шагов.

   ГДЕ ЛЕЖИТ. Одно место sysbaby.steps.v1 в хранилище владельца, под его замком; гость видит только своё посещение.
   Выключатель — в Настройках (у него спрашивается слово, если стоит замок). Закон: tools/rewind-real-steps-check.mjs. */
(function () {
  "use strict";
  var doc = document, KEY = "sysbaby.steps.v1", TOGGLE = "steps", MAX = 200, CAP = 600000, SAME = 8000, LONG = 60000;
  var ROOMS = { "sysbaby.notes.v2": "note", "sysbaby.notes.stacks": "stack", "sysbaby.files.v1": "file", "sysbaby.icons.pos": "icon", "sysbaby.icons.hidden": "icon", "sysbaby.icons.names": "icon", "sysbaby.theme.mode": "theme" };
  var WORDS = {
    open: ["открыто", "opened", "avatud"], close: ["закрыто", "closed", "suletud"],
    "note+": ["новая запись", "new note", "uus märge"], "note~": ["запись", "note", "märge"], "note-": ["запись в Эхо", "note to Echoes", "märge Kajadesse"], "note^": ["запись вернулась", "note is back", "märge tagasi"],
    "file+": ["в Хранилище", "in Storage", "Hoidlas"], "file~": ["файл", "file", "fail"], "file-": ["файл в Эхо", "file to Echoes", "fail Kajadesse"], "file^": ["файл вернулся", "file is back", "fail tagasi"], "file=": ["новое имя", "new name", "uus nimi"],
    "icon~": ["значки", "icons", "ikoonid"], "stack~": ["стопки записей", "note stacks", "märkmevirnad"], "theme~": ["тема", "theme", "teema"], start: ["начало истории", "start of history", "ajaloo algus"]
  };
  function lang() { var l = window.sbLang ? window.sbLang() : "en"; return l === "ru" ? 0 : l === "ee" ? 2 : 1; }
  /* ОТКАТ: дела нет в словаре — подпись «начало истории», а не пустое место. */
  function word(k) { return (WORDS[k] || WORDS.start)[lang()]; }
  function warn(what, e) { if (window.console) console.error("[steps] " + what, e); }
  function copy(v) {
    if (!v || typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map(copy);
    var o = {}; Object.keys(v).forEach(function (k) { o[k] = copy(v[k]); }); return o;
  }
  function plain(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function same(a, b) {   /* по содержанию: порядок полей у вещи значения не имеет */
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    var ka = Object.keys(a).filter(function (k) { return a[k] !== undefined; }), kb = Object.keys(b).filter(function (k) { return b[k] !== undefined; });
    return ka.length === kb.length && ka.every(function (k) { return same(a[k], b[k]); });
  }

  /* ── РАЗНИЦА ДВУХ СОСТОЯНИЙ ОДНОГО МЕСТА ── путь: «.имя» — поле, «#кто» — вещь списка по её имени, а не по номеру. */
  function idOf(v) { return plain(v) ? (v.id ? String(v.id) : v.type && v.name ? v.type + ":" + v.name : "") : ""; }
  function keyed(list) { var seen = {}; return list.every(function (v) { var k = idOf(v); if (!k || seen["#" + k]) return false; seen["#" + k] = 1; return true; }); }
  function spot(list, k) { for (var i = 0; i < list.length; i++) if (idOf(list[i]) === k) return i; return -1; }
  function diffText(a, b, path, out) {
    var h = 0, t = 0, m = Math.min(a.length, b.length);
    while (h < m && a.charCodeAt(h) === b.charCodeAt(h)) h++;
    while (t < m - h && a.charCodeAt(a.length - 1 - t) === b.charCodeAt(b.length - 1 - t)) t++;
    out.push({ p: path, h: h, t: t, x: a.slice(h, a.length - t), y: b.slice(h, b.length - t) });
  }
  function diffList(a, b, path, out) {
    a.forEach(function (v, i) { var k = idOf(v), j = spot(b, k); if (j < 0) out.push({ p: path, k: k, i: i, x: v }); else diff(v, b[j], path.concat("#" + k), out); });
    b.forEach(function (v, i) { var k = idOf(v); if (spot(a, k) < 0) out.push({ p: path, k: k, i: i, y: v }); });
    /* Порядок: если вставка и уход по местам не дают ровно того же ряда ни туда, ни обратно, ряд имён хранится целиком. */
    var from = a.map(idOf), to = b.map(idOf), gone = from.filter(function (k) { return to.indexOf(k) < 0; }), came = to.filter(function (k) { return from.indexOf(k) < 0; });
    function play(row, del, add, full) { row = row.filter(function (k) { return del.indexOf(k) < 0; }); add.forEach(function (k) { row.splice(Math.min(full.indexOf(k), row.length), 0, k); }); return row; }
    if (!same(play(from, gone, came, to), to) || !same(play(to, came, gone.slice().reverse(), from), from)) out.push({ p: path, r: 1, x: from, y: to });
  }
  function row(host, names) {   /* ряд — как был; чего в нём не было, остаётся рядом со своим соседом */
    var at = {}, last = -1; names.forEach(function (k, i) { at["#" + k] = i; });
    var tagged = host.map(function (v, i) { var n = at["#" + idOf(v)]; if (n !== undefined) last = n; return { v: v, n: n === undefined ? last + 0.5 : n, i: i }; });
    tagged.sort(function (a, b) { return a.n - b.n || a.i - b.i; });
    var moved = tagged.some(function (t, i) { return t.i !== i; });
    if (moved) tagged.forEach(function (t, i) { host[i] = t.v; });
    return moved;
  }
  function diff(a, b, path, out) {
    if (same(a, b)) return;
    if (Array.isArray(a) && Array.isArray(b) && keyed(a) && keyed(b) && a.length + b.length) { diffList(a, b, path, out); return; }
    if (plain(a) && plain(b)) {
      Object.keys(a).concat(Object.keys(b).filter(function (k) { return !(k in a); })).forEach(function (k) { diff(a[k], b[k], path.concat("." + k), out); });
      return;
    }
    if (typeof a === "string" && typeof b === "string" && a.length + b.length > 80) { diffText(a, b, path, out); return; }
    out.push({ p: path, x: a, y: b });
  }
  function reach(root, path) {
    var v = root;
    for (var i = 0; i < path.length && v != null; i++) { var s = path[i], n = s.slice(1); v = s.charAt(0) === "." ? v[n] : Array.isArray(v) ? v[spot(v, n)] : undefined; }
    return v;
  }
  function put(root, op, back) {   /* вернуло false — на месте лежит не то, что ожидалось: чужая правка новее, не трогаем */
    var from = back ? op.y : op.x, to = back ? op.x : op.y, host, at, now;
    if (op.r) { host = reach(root, op.p); return Array.isArray(host) && row(host, to); }
    if (op.k) {
      host = reach(root, op.p); if (!Array.isArray(host)) return false;
      at = spot(host, op.k);
      if (to === undefined) { if (at < 0) return false; host.splice(at, 1); return true; }
      if (at >= 0) return false;
      host.splice(Math.min(op.i, host.length), 0, copy(to)); return true;
    }
    host = reach(root, op.p.slice(0, -1)); at = op.p[op.p.length - 1].slice(1);
    if (!plain(host)) return false;
    now = host[at];
    if (op.h !== undefined) {
      if (typeof now !== "string" || now.length !== op.h + from.length + op.t || now.substr(op.h, from.length) !== from) return false;
      host[at] = now.slice(0, op.h) + to + now.slice(op.h + from.length); return true;
    }
    if (!same(now, from)) return false;
    if (to === undefined) delete host[at]; else host[at] = copy(to);
    return true;
  }
  function read(key, raw) { if (raw === null || raw === undefined || raw === "") return { v: undefined }; if (ROOMS[key] === "theme") return { v: raw }; try { return { v: JSON.parse(raw) }; } catch (e) { return null; } }
  function write(key, root) { return root.v === undefined ? null : ROOMS[key] === "theme" ? root.v : JSON.stringify(root.v); }

  /* ── СПИСОК ШАГОВ ── */
  var list = [], cur = 0, owner = null, epoch = -1, busy = false, quiet = 0, hand = 0, rawSet = null, rawRemove = null, subs = [], saveT = 0, back = {};
  function db() { return window.sbDB || null; }
  function shut() { var d = db(); return !d || !!(d.closed && d.closed()); }
  function kept() { return !window.sbGetControlToggle || window.sbGetControlToggle(TOGGLE); }
  function tell() { subs.forEach(function (fn) { try { fn(); } catch (e) { warn("listener", e); } }); }
  var MINE = { was: 1, whole: 1, tail: 1, part: 1, u: 1 };   /* живёт только в этой вкладке */
  function slim(s) { var o = {}; Object.keys(s).forEach(function (k) { if (!MINE[k]) o[k] = s[k]; }); return o; }
  function save() {
    clearTimeout(saveT); saveT = 0;
    if (!rawSet || shut() || !kept() || owner !== db().activeProfile()) return;
    var from = 0, text;
    do { text = JSON.stringify({ v: 1, cur: Math.max(0, cur - from), list: list.slice(from).map(slim) }); from += 20; } while (text.length > CAP && from < list.length);
    rawSet(KEY, text);
  }
  function later() { if (!saveT) saveT = setTimeout(save, 3000); }
  function load() {   /* мир за дверью сменился (вошли, заперли, сменили владельца) — память перечитывается целиком */
    var d = db(), o = null;
    if (!d) return;
    var who = d.activeProfile(), ep = d.epoch();
    if (who === owner && ep === epoch) return;
    owner = who; epoch = ep; list = []; cur = 0; back = {}; clearTimeout(saveT); saveT = 0;
    if (!shut() && kept()) { try { o = JSON.parse(d.get(KEY) || "null"); } catch (e) { warn("память шагов не прочлась — начата заново", e); } }
    if (o && o.v === 1 && Array.isArray(o.list)) { list = o.list.slice(-MAX); cur = Math.max(0, Math.min(list.length, o.cur - (o.list.length - list.length))); }
    tell();
  }
  function push(s, fresh) {
    if (cur < list.length) { rescue(list.slice(cur), fresh || {}); list = list.slice(0, cur); }
    if (cur && list[cur - 1].whole) { delete list[cur - 1].whole; delete list[cur - 1].tail; }
    s.at = Date.now(); list.push(s);
    if (list.length > MAX) list = list.slice(-MAX);
    cur = list.length; later(); tell();
  }

  /* ── ЧТО ЗА ДЕЛО ── имя шага человеческое: что случилось и с чем. */
  function titleOf(v) { var s = String((v && (v.name || v.title || v.text)) || "").split("\n").filter(function (x) { return x.trim(); })[0] || ""; s = s.trim(); return s.length > 24 ? s.slice(0, 23).trim() + "\u2026" : s; }
  function whole(p) { for (var i = p.length; i > 0; i--) if (p[i - 1].charAt(0) === "#") return p.slice(0, i).join("/"); return ""; }   /* имя вещи: путь до неё самой */
  function inEcho(op) { return op.p[op.p.length - 1] === ".__gone"; }
  function naming(kind, ops, a, b) {
    var add = ops.filter(function (o) { return o.k && o.y !== undefined && !inEcho(o); }), del = ops.filter(function (o) { return o.k && o.x !== undefined && !inEcho(o); });
    var echo = ops.filter(function (o) { return o.k && inEcho(o); }), who = whole(ops[0].p), rec;
    if (kind === "theme") return { k: "theme~", n: "", th: String(b.v || "") };
    if (kind === "icon" || kind === "stack") return { k: kind + "~", n: "" };
    if (echo.length) { var g = echo[0].y || echo[0].x; return { k: kind + (echo[0].y ? "-" : "^"), n: titleOf(g && g.node) }; }
    if (add.length) return { k: kind + (del.length ? "=" : "+"), n: titleOf(add[0].y), to: whole(add[0].p.concat("#" + add[0].k)) };
    if (del.length) return { k: kind + "-", n: titleOf(del[0].x) };
    var bin = ops.filter(function (o) { return o.p[o.p.length - 1] === ".deletedAt"; })[0];
    for (var i = ops[0].p.length; i > 1 && !titleOf(rec); i--) rec = reach(b, ops[0].p.slice(0, i));
    return { k: kind + (bin ? (bin.y === undefined ? "^" : "-") : "~"), n: titleOf(rec), to: bin ? "" : who };
  }
  /* «Навсегда»: вещь ушла из Эха и никуда не вернулась — её след уходит и отсюда. */
  function forever(ops) {
    if (ops.some(function (o) { return o.k && o.y !== undefined; })) return [];
    var out = [];
    ops.forEach(function (o) { if (!o.k || o.x === undefined || !(inEcho(o) || (o.x && o.x.deletedAt))) return; out.push(o.k); if (o.x.node) { out.push(idOf(o.x.node)); if (o.x.node.thingId) out.push(String(o.x.node.thingId)); } });
    return out.filter(Boolean);
  }
  function forget(names) {
    function held(op) { var t = JSON.stringify(op); return names.some(function (n) { return t.indexOf(JSON.stringify(n).slice(1, -1)) !== -1; }); }
    function other(k) { return names.indexOf(k) < 0; }
    var keep = [], shift = 0;
    list.forEach(function (s, i) {
      delete s.whole; delete s.tail; delete s.u;
      if (s.d) {
        s.d.forEach(function (part) { part.o.forEach(function (op) { if (op.r) { op.x = op.x.filter(other); op.y = op.y.filter(other); } }); part.o = part.o.filter(function (op) { return !held(op); }); });
        s.d = s.d.filter(function (part) { return part.o.length; });
        if (!s.d.length) { if (i < cur) shift++; return; }
      }
      keep.push(s);
    });
    list = keep; cur -= shift; save(); tell();
  }

  /* ── ПО БУКВАМ ── деление на линии — одно дело, но сам текст помнит, как его писали: каждую букву и каждое стирание.
     Ход пера — ряд правок [место, стёрто, набрано, 1 — вставлено куском]; он лежит у разницы текста (op.w) и сверяется с
     ней: не сошёлся (правка пришла не с клавиш) — текст разматывается от конца изменённого места. */
  var pen = null;
  function sheet(el) {
    if (el && el.id === "fvEditArea") return { host: el, kind: "file", v: el.value, runs: [] };
    if (!el || (el.id !== "noteTitleInput" && el.id !== "noteBodyInput")) return null;
    var h = el.closest(".notes-sheet"), a = h && h.querySelector("#noteTitleInput"), b = h && h.querySelector("#noteBodyInput");
    return a && b ? { host: h, kind: "note", v: a.value + "\n" + b.value, runs: [] } : null;
  }
  function edit(a, b) { var o = []; diffText(a, b, null, o); return [o[0].h, o[0].x, o[0].y]; }
  function wrote(e) {
    var n = sheet(e.target), r;
    if (!n) return;
    if (!pen || pen.host !== n.host) { pen = n; return; }
    if (e.type === "beforeinput") { if (pen.v !== n.v) pen = n; return; }
    r = edit(pen.v, n.v); pen.v = n.v;
    if (!r[1] && !r[2]) return;
    if (r[1].length + r[2].length > 3) r.push(1);
    grow(pen.runs, r);
  }
  function grow(runs, r) {   /* соседние буквы одной руки лежат одной правкой */
    var last = runs[runs.length - 1];
    if (last && !last[3] && !r[3] && !last[1] && !r[1] && r[0] === last[0] + last[2].length) last[2] += r[2];
    else if (last && !last[3] && !r[3] && !last[2] && !r[2] && r[0] + r[1].length === last[0]) { last[0] = r[0]; last[1] = r[1] + last[1]; }
    else runs.push(r.slice());
    return runs;
  }
  function textOp(s) {
    var o = s && s.t === "data" && s.d && /^(note|file)[+~]$/.test(s.k) ? s.d[0].o : [], f = field(s), i;
    for (i = 0; i < o.length; i++) if (o[i].k ? o[i].x === undefined && o[i].y && typeof o[i].y[f] === "string" && !inEcho(o[i]) : !o[i].r && o[i].p[o[i].p.length - 1] === "." + f && typeof o[i].x === "string" && typeof o[i].y === "string") return o[i];
    return null;
  }
  function field(s) { return s && s.k && s.k.charAt(0) === "f" ? "content" : "text"; }
  function attach(ops, k, w) { var op = textOp({ t: "data", k: k, d: [{ o: ops }] }); if (op && w && w.length) op.w = w; }
  function units(r) { var n = r[1].length + r[2].length; return r[3] ? Math.min(24, n) : n; }
  function sum(runs) { return runs.reduce(function (n, r) { return n + units(r); }, 0); }
  function start(s, t) { var i = t.indexOf("\n"); return field(s) !== "text" ? "" : i < 0 ? t : t.slice(0, i + 1); }   /* с чего началась вещь, если ход пера неизвестен: у записи — с имени */
  function size(s) {   /* сколько букв в деле; 0 — дело не о тексте */
    if (s.u !== undefined) return s.u;
    var op = textOp(s), n = 0;
    if (op) n = op.w ? sum(op.w) : op.k ? op.y[field(s)].length - start(s, op.y[field(s)]).length : op.h !== undefined ? op.x.length + op.y.length : units(edit(op.x, op.y));
    return (s.u = n > 1 ? n : 0);
  }
  function snap(t, i) { var c = t.charCodeAt(i), b = i ? t.charCodeAt(i - 1) : 0; return c >= 0xDC00 && c <= 0xDFFF && b >= 0xD800 && b <= 0xDBFF ? i + 1 : i; }   /* знак из двух половин не режется */
  function part(r, n) {   /* сколько стёрто и набрано в правке после n её букв: сначала стирается с конца, потом набирается */
    var len = r[1].length + r[2].length, c = r[3] ? Math.round(n / units(r) * len) : n, del = Math.min(c, r[1].length), ins = c - del;
    return { left: snap(r[1], r[1].length - del), ins: snap(r[2], ins) };
  }
  function ink(s) {   /* хранилище стоит сразу ПОСЛЕ этого дела */
    var op = size(s) ? textOp(s) : null, d = db(), key = op && s.d[0].k, f = field(s), root, id, B, A, t, i, runs, r, total;
    if (!op || shut()) return null;
    root = read(key, d.get(key)); if (!root) return null;
    if (op.k) { id = op.k; r = reach(root, op.p); r = Array.isArray(r) ? r[spot(r, id)] : null; B = r && r[f]; if (B !== op.y[f]) return null; }
    else {
      id = op.p[op.p.length - 2].slice(1); B = reach(root, op.p); if (typeof B !== "string") return null;
      if (op.h !== undefined) { if (B.substr(op.h, op.y.length) !== op.y || B.length !== op.h + op.y.length + op.t) return null; A = B.slice(0, op.h) + op.x + B.slice(op.h + op.y.length); }
      else { if (B !== op.y) return null; A = op.x; }
    }
    runs = op.w || []; t = B;
    for (i = runs.length - 1; i >= 0 && t !== null; i--) { r = runs[i]; t = t.substr(r[0], r[2].length) === r[2] ? t.slice(0, r[0]) + r[1] + t.slice(r[0] + r[2].length) : null; }
    if (!runs.length || t === null || (A !== undefined && t !== A && t !== A + "\n")) { if (A === undefined) A = start(s, B); runs = A === B ? [] : [edit(A, B)]; } else if (A === undefined) A = t;
    total = sum(runs); if (total < 2) return null;
    return { id: id, kind: ROOMS[key], key: key, op: op, A: A, B: B, runs: runs, total: total, at: function (c) {
      var t = B, rest = total - c, i, r, u, p, at = B.length;
      for (i = runs.length - 1; i >= 0 && rest > 0; i--) {
        r = runs[i]; u = units(r); p = part(r, Math.max(0, u - rest)); rest -= u; at = r[0] + p.left + p.ins;
        t = t.slice(0, r[0]) + r[1].slice(0, p.left) + r[2].slice(0, p.ins) + t.slice(r[0] + r[2].length);
      }
      return { t: t, at: at };
    } };
  }
  function halves(runs, c) {
    var a = [], b = [];
    runs.forEach(function (r) {
      var u = units(r), p; if (c >= u) a.push(r); else if (c <= 0) b.push(r); else {
        p = part(r, c);
        if (p.left) { a.push([r[0] + p.left, r[1].slice(p.left), ""]); b.push([r[0], r[1].slice(0, p.left), r[2]]); }
        else { a.push([r[0], r[1], r[2].slice(0, p.ins)]); b.push([r[0] + p.ins, "", r[2].slice(p.ins)]); }
      }
      c -= u;
    });
    return [a.filter(units), b.filter(units)];
  }
  function textStep(path, a, b, w) { var o = []; diff(a, b, path, o); o[0].w = w; return o[0]; }
  /* Палец отпущен посреди текста: дело делится надвое ровно на этой букве — до неё и после. Ничего не пропадает: вторая
     половина ждёт справа. Возвращает −1 / 1, если буква ничем не отличается от начала или конца дела. */
  function cut(i, c) {
    var s = list[i], k = ink(s), T, w, path, one, two;
    if (!k) return 1;
    T = k.at(c).t; if (T === k.A) return -1; if (T === k.B) return 1;
    w = halves(k.runs, c); path = k.op.k ? k.op.p.concat("#" + k.op.k, "." + field(s)) : k.op.p;
    one = slim(s); two = { t: "data", at: s.at, k: k.kind + "~", n: k.kind === "note" ? titleOf({ text: k.B }) : s.n, to: whole(path), d: [{ k: k.key, o: [textStep(path, T, k.B, w[1])] }] };
    one.n = (k.kind === "note" && titleOf({ text: T })) || s.n;
    one.d = [{ k: k.key, o: s.d[0].o.map(function (o) { if (o !== k.op) return o; if (!o.k) return textStep(path, k.A, T, w[0]); var n = slim(o); n.y = copy(o.y); n.y[field(s)] = T; n.w = w[0]; return n; }) }].concat(s.d.slice(1));
    one.whole = s; one.tail = two; one.part = c / k.total;
    list.splice(i, 1, one, two); cur = i + 1;
    if (list.length > MAX) { list.shift(); cur--; }
    later(); return 0;
  }
  function join() {   /* палец снова на линии, а разрез не тронут — половины срастаются, линия едет с той же буквы */
    var one = list[cur - 1], two = list[cur], s;
    if (!one || !one.whole || !two || one.tail !== two) return null;
    s = one.whole; move([two], false);
    if (!ink(s)) { move([two], true); return null; }
    list.splice(cur - 1, 2, s); later();
    return cur - 1 + one.part;
  }

  /* ── СЛУШАЕМ ДВЕРЬ ── подряд идущие записи одного места складываются (человек печатает — это одно дело). */
  var wait = {}, waitT = 0;
  function heard(key, before, after) {
    if (busy || !ROOMS[key] || before === after) return;
    var now = Date.now(), mine = now > quiet && now - hand < 5000;
    if (!wait[key]) wait[key] = { a: before, mine: mine };
    if (pen && pen.kind === ROOMS[key]) { pen.runs.forEach(grow.bind(null, wait[key].w = wait[key].w || [])); pen.runs = []; }
    wait[key].b = after; wait[key].mine = wait[key].mine || mine;
    clearTimeout(waitT); waitT = setTimeout(settle, 350);
  }
  function merge(s, key, p) {   /* то же место, та же вещь, человек не отрывался — прежний шаг растёт, а не множится */
    var last = list[cur - 1], now = Date.now(), old = last && last.was;
    if (cur !== list.length || !old || last.d.length !== 1 || last.d[0].k !== key || !s.to || last.to !== s.to || s.k.slice(-1) !== "~" || now - last.at > SAME || now - old.t > LONG) return false;
    var a = read(key, old.a), b = read(key, p.b), ops = [];
    if (!a || !b) return false;
    diff(a, b, [], ops);
    if (!ops.length) { list.pop(); cur = list.length; later(); tell(); return true; }
    var n = naming(ROOMS[key], ops, a, b);
    if (old.w && p.w) p.w.forEach(function (r) { grow(old.w, r); }); else old.w = null; attach(ops, n.k, old.w); delete last.u;
    last.d[0].o = ops; last.k = n.k; last.n = n.n; last.at = now; later(); tell();
    return true;
  }
  function shelves(t) { var o = {}; Object.keys(t).forEach(function (k) { if (k === "children") o[k] = (t[k] || []).filter(function (c) { return c && c.type === "folder"; }).map(shelves); else if (k !== "__gone") o[k] = copy(t[k]); }); return o; }
  function settle() {
    clearTimeout(waitT); waitT = 0;
    var todo = wait, made = null; wait = {};
    Object.keys(todo).forEach(function (key) {
      var p = todo[key], a = read(key, p.a), b = read(key, p.b), ops = [], names, s;
      if (!a || !b) return;
      if (ROOMS[key] === "file" && a.v === undefined && plain(b.v)) { a.v = shelves(b.v); p.a = write(key, a); }   /* Хранилище открыто впервые и завело свои полки — это не дело человека */
      diff(a, b, [], ops);
      if (!ops.length) return;
      names = forever(ops);
      if (names.length) { forget(names); return; }
      if (!p.mine) return;
      s = naming(ROOMS[key], ops, a, b); s.t = "data"; s.d = [{ k: key, o: ops }]; attach(ops, s.k, p.w); s.was = { a: p.a, t: Date.now(), w: p.w && p.w.map(function (r) { return r.slice(); }) };
      if (made) { made.d.push(s.d[0]); made.was = null; return; }   /* одно дело тронуло два места — это один шаг */
      if (merge(s, key, p)) return;
      push(s, todo); made = s;
    });
  }

  /* ── ХОД ПО ШАГАМ ── */
  function refresh(keys) {
    keys.forEach(function (key) {
      if (ROOMS[key] === "theme" && window.setTheme) { var th = db().get(key); window.setTheme(th || (window.SB_EDITION && window.SB_EDITION.mode) || undefined); if (!th) rawRemove(key); }   /* тема ещё не выбиралась — «не выбрана» и остаётся */
      if ((ROOMS[key] === "note" || ROOMS[key] === "stack") && window.sbNotesStore) window.sbNotesStore.notify();
    });
    if (window.sbBus && window.sbBus.emit) window.sbBus.emit("steps:moved", { keys: keys });
  }
  function calm(fn) { busy = true; try { fn(); } catch (e) { warn("шаг не лёг", e); } busy = false; quiet = Date.now() + 700; }
  function inLine(ops, isBack) {   /* порядок ряда ставится последним: сначала вещи на месте, потом их места */
    var things = ops.filter(function (o) { return !o.r; }), rows = ops.filter(function (o) { return o.r; });
    return (isBack ? things.reverse() : things).concat(rows);
  }
  function move(steps, isBack) {   /* много шагов разом — каждое место читается и пишется один раз */
    var roots = {}, d = db(), did = [];
    if (!d || shut()) return;
    steps.forEach(function (s) {
      (s.d || []).forEach(function (part) {
        if (!roots[part.k]) roots[part.k] = { r: read(part.k, d.get(part.k)), hit: false };
        var w = roots[part.k];
        if (w.r) inLine(part.o, isBack).forEach(function (op) { if (put(w.r, op, isBack)) w.hit = true; });
      });
    });
    calm(function () {
      Object.keys(roots).forEach(function (key) {
        if (!roots[key].hit) return;
        var text = write(key, roots[key].r); did.push(key);
        if (text === null) rawRemove(key); else rawSet(key, text);
      });
      if (did.length) refresh(did);
    });
  }
  /* Будущее кончилось: созданное и написанное в нём — в Эхо, а не в никуда. Будущее складывается из того, что лежало ДО
     нового дела (fresh): только там шаги ложатся точно. */
  function rescue(future, fresh) {
    var keys = ["sysbaby.notes.v2", "sysbaby.files.v1"], d = db();
    if (!d || shut()) return;
    keys.forEach(function (key) {
      var now = read(key, d.get(key)), then = read(key, fresh[key] ? fresh[key].a : d.get(key)), hit = false;
      if (!now || !then) return;
      future.forEach(function (s) { (s.d || []).forEach(function (part) { if (part.k === key) part.o.forEach(function (op) { put(then, op, false); }); }); });
      if (key === "sysbaby.notes.v2" && Array.isArray(then.v)) {
        if (!Array.isArray(now.v)) now.v = [];
        then.v.forEach(function (n) {
          var at = spot(now.v, idOf(n)), c;
          if (!n || !String(n.text || "").trim() || (at >= 0 && now.v[at].text === n.text)) return;
          c = copy(n); c.deletedAt = Date.now(); if (at >= 0) c.id = c.id + "s" + Date.now().toString(36);
          now.v.push(c); hit = true;
        });
      }
      if (key === "sysbaby.files.v1" && plain(then.v)) {
        if (!plain(now.v)) { now.v = {}; Object.keys(then.v).forEach(function (k) { if (typeof then.v[k] !== "object") now.v[k] = then.v[k]; }); now.v.children = []; }
        hit = rescueFiles(now.v, then.v, []);
        if (rescueEcho(now.v, then.v.__gone || [])) hit = true;
      }
      if (hit) calm(function () { rawSet(key, write(key, now)); refresh([key]); });
    });
  }
  function rescueEcho(now, gone) {   /* в «будущем» вещь уже лежала в Эхе — там и остаётся; но если она снова на своём месте, второй не нужно */
    var mine = Array.isArray(now.__gone) ? now.__gone : [], add = gone.filter(function (g) {
      if (!g || !g.node || spot(mine, idOf(g)) >= 0) return false;
      var host = now; (g.path || []).forEach(function (n) { host = host && (host.children || []).filter(function (c) { return c && c.type === "folder" && c.name === n; })[0]; });
      return !(host && (host.children || []).some(function (c) { return same(c, g.node); }));
    });
    if (add.length) now.__gone = add.map(copy).concat(mine);
    return add.length > 0;
  }
  function rescueFiles(now, then, path) {
    var hit = false, top = now, here = now;
    path.forEach(function (n) { here = here && (here.children || []).filter(function (c) { return c && c.type === "folder" && c.name === n; })[0]; });
    (then.children || []).forEach(function (c) {
      if (!c) return;
      var twin = here && (here.children || []).filter(function (x) { return x && x.type === c.type && x.name === c.name; })[0];
      if (twin && c.type === "folder") { if (rescueFiles(top, c, path.concat(c.name))) hit = true; return; }
      if (twin && same(twin, c)) return;
      if (twin && twin.content === c.content && twin.thingId === c.thingId) return;
      if (c.type === "folder" && !(c.children || []).length) return;
      if (!Array.isArray(top.__gone)) top.__gone = [];
      top.__gone.unshift({ id: "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: Date.now(), path: path.slice(), node: copy(c) }); hit = true;
    });
    return hit;
  }

  function hook() {
    var d = db();
    if (!d || d._steps) return !!d;
    rawSet = d.set; rawRemove = d.remove; d._steps = 1;
    d.set = function (key, value) { var was = ROOMS[key] && !busy ? d.get(key) : null, r = rawSet(key, value); heard(key, was, ROOMS[key] ? d.get(key) : null); return r; };
    d.remove = function (key) { var was = ROOMS[key] && !busy ? d.get(key) : null, r = rawRemove(key); heard(key, was, null); return r; };
    ["pointerdown", "keydown", "input", "change", "drop"].forEach(function (n) { window.addEventListener(n, function () { hand = Date.now(); }, { capture: true, passive: true }); });
    ["beforeinput", "input"].forEach(function (n) { window.addEventListener(n, wrote, { capture: true, passive: true }); });
    window.addEventListener("pagehide", function () { settle(); save(); if (d.flushSync) d.flushSync(); });
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) { settle(); if (saveT) save(); } });
    if (window.sbBus && window.sbBus.on) { window.sbBus.on("store:epoch", load); window.sbBus.on("vault:change", function () { setTimeout(load, 0); }); }
    load();
    return true;
  }
  window.sbSteps = {
    MAX: MAX, hook: hook, word: word, settle: settle, move: move, size: size, ink: ink, cut: cut, join: join,
    list: function () { load(); return list; },
    at: function (n) { if (n !== undefined) { cur = Math.max(0, Math.min(list.length, n)); later(); } return cur; },
    window: function (t, id) { settle(); load(); push({ t: t, id: id }); },
    onChange: function (fn) { subs.push(fn); },
    label: function (s) { if (s.t !== "data") return word(s.t) + ": " + (window.sbAppTitle ? window.sbAppTitle(s.id) : s.id); var n = s.th ? (window.sbT ? window.sbT("theme." + s.th) : s.th) : s.n; return word(s.k) + (n ? ": " + n : ""); },
    /* Выключили — память стирается сразу и больше не пишется; линия работает, пока открыта вкладка. */
    keep: function (on) { if (window.sbSetControlToggle) window.sbSetControlToggle(TOGGLE, !!on); if (on) save(); else { clearTimeout(saveT); saveT = 0; if (rawRemove) rawRemove(KEY); } return kept(); }
  };
  /* ОТКАТ: хранилище поднимается раньше этого файла; если нет — ждём до 15 секунд, без него линия помнит только окна. */
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 60) clearInterval(iv); }, 250); }
})();

/* sys.baby — core/timeline.js · ЛИНИЯ ОТКАТОВ под верхней панелью, вид «Линза 7» (основатель 19.12.2026, принят как окончательный
   30.12.2026: «да, это та перемотка»; D-1942-REWIND-REAL-STEPS, прежде D-1849). Зажми линию (или веди пальцем по верхней
   панели, или крути тачпадом вбок над ней): влево — шаги назад, вправо — вперёд. Шкала — по действиям, не по времени.

   ШАГИ НАСТОЯЩИЕ. Что человек сделал сам: окна, записи, файлы, значки, тема. Что такое шаг, как он хранится и почему при
   откате ничего не теряется — core/steps.js; здесь только линия, палец и плёнка. Выдуманного прошлого нет: окна сами не
   открываются и не закрываются.

   Общий движок — оба дома (personal и business): файл грузит os/index.html, документ business собирается из него же.

   ЖИВОЙ ОТКАТ ПОД ПАЛЬЦЕМ: «закрыть» — окно гаснет (остаётся в памяти), «открыть» — знакомое окно проявляется; настоящее
   закрытие — один раз, когда палец отпущен. Записи, файлы, значки и тема идут следом за пальцем не чаще, чем раз в LIVE
   миллисекунд, одной записью на место. Окна и их значки в панели прячет одно правило стиля, а не класс на окне (класс
   будил наблюдателей стола; замеры раскладки 505 → 9 мс). Каждый кадр трогает только transform и opacity.

   СТОЛ В ПРОШЛОМ: чем дальше откат, тем старее плёнка (понятие не трогать, можно только усилить): сначала стол выцветает
   в ч/б, дальше — старая плёнка: царапины и края. Зерна и пыли нет (сняты словом основателя 19.12). */
(function () {
  "use strict";
  var doc = document, S = null, steps = [], cur = 0, dat = 0, datAt = 0, LIVE = 140, busy = false, tl = null, track = null;
  function winEl(id) { return doc.querySelector('.window[data-app="' + id + '"]'); }
  var hid = {};
  function isOpen(id) { return !hid[id] && !!winEl(id); }
  var hidCss = null, dirty = 0;
  function syncBar() {
    if (!hidCss) { hidCss = doc.createElement("style"); hidCss.id = "sbTLhide"; doc.head.appendChild(hidCss); }
    var ids = Object.keys(hid), t = ids.length ? ids.map(function (id) { return '.window[data-app="' + id + '"]'; }).join(",") + "{opacity:0!important;pointer-events:none!important;transition:none!important}" +
      ids.map(function (id) { return '#topbar .seq-item[data-app="' + id + '"]'; }).join(",") + "{display:none!important}" +
      ids.map(function (id) { return '#sbIconLayer .desk-icon[data-app="' + id + '"] .icon-tile::after'; }).join(",") + "{opacity:0!important}" : "";
    if (hidCss.textContent !== t) hidCss.textContent = t;
  }
  function quiet(fn) { busy = true; try { fn(); } catch (e) { if (window.console) console.error("[timeline] step failed", e); } busy = false; }
  function settle() {
    var ids = Object.keys(hid);
    if (!ids.length) return;
    quiet(function () { ids.forEach(function (id) { delete hid[id]; window.sbCloseWindow(id); }); });
    syncBar();
  }
  function doStep(s, back) {
    var open = (s.t === "open") !== !!back;
    if (s.t === "data") return;
    if (held || loop) {
      if (!open) { if (!hid[s.id] && winEl(s.id)) { hid[s.id] = 1; dirty = 1; } return; }
      if (hid[s.id]) { delete hid[s.id]; dirty = 1; return; }
    }
    quiet(function () { if (open) { if (!isOpen(s.id)) window.sbOpenApp(s.id); } else if (isOpen(s.id)) window.sbCloseWindow(s.id); });
  }
  /* Записи, файлы, значки, тема: dat — до какого шага они уже доведены; догоняем линию одной записью на место. */
  function inside() { var i = Math.floor(pos + 1e-6), s = steps[i]; return s && pos - i > 0.002 && size(s) ? i : -1; }   /* точка внутри написанного */
  function want() { var i = inside(); return i < 0 ? Math.max(0, Math.min(steps.length, Math.round(pos))) : i + 1; }
  function catchUp() {
    var to = want(), isBack = dat > to, part;
    if (dat === to) return;
    part = isBack ? steps.slice(to, dat).reverse() : steps.slice(dat, to);
    part = part.filter(function (s) { return s.t === "data"; });
    dat = to; datAt = performance.now();
    if (part.length) S.move(part, isBack);
  }
  /* ПО БУКВАМ: пока точка идёт внутри написанного, хранилище стоит в конце этого дела, а поле показывает текст до той буквы,
     где палец. В хранилище ложится только то, на чём палец отпустили. */
  function win(id) { var w = window.getOpenWindow && !hid[id] ? window.getOpenWindow(id) : null; return w && w.el ? w : null; }
  function page(name) {   /* открытый в Хранилище файл с этим именем: чтение — текст, правка — поле */
    var w = win("files"), n = w && w.el.querySelector(".fv-preview-name"); return n && n.textContent === name ? w.el.querySelector(".fv-preview-body, #fvEditArea") : null;
  }
  function size(s) { return s.t !== "data" || (s.k.charAt(0) === "f" && !page(s.n)) ? 0 : S.size(s); }
  var quill = null, quillFor = null, quillAt = -1, scrollAt = 0;
  function write(c) {
    var k = quill, w, b, a, r, t, n, body, now;
    if (k.kind === "file") { b = page(k.id.slice(5)); if (b && b.textContent !== (t = k.at(c).t)) { if ("value" in b) b.value = t; else b.textContent = t; } return; }
    w = win("notes"); if (!w) return;
    if (!k.b || !k.b.isConnected) { r = w.el.querySelector(".notes-row.active"); if ((!r || r.getAttribute("data-id") !== k.id) && window.sbNotesOpenResult) window.sbNotesOpenResult(w, k.id); k.b = w.el.querySelector("#noteBodyInput"); k.a = w.el.querySelector("#noteTitleInput"); k.r = w.el.querySelector(".notes-row.active"); k.c = -1; }
    b = k.b; a = k.a; if (!a || !b || k.c === c) return;
    k.c = c; r = k.at(c); t = r.t; n = t.indexOf("\n"); body = n < 0 ? "" : t.slice(n + 1); t = n < 0 ? t : t.slice(0, n);
    if (a.value !== t) { a.value = t; if (k.r && t.trim() && (n = k.r.querySelector(".notes-row-title"))) n.textContent = t; }
    if (b.value === body) return;
    b.value = body; if (k.r && (n = k.r.querySelector(".notes-row-prev"))) n.textContent = body.slice(0, 90);
    if (window.sbSmiles && window.sbSmiles.field && /[\uE000-\uF8FF]/.test(k.B + k.A)) window.sbSmiles.field(b);
    now = performance.now(); if (now - scrollAt < 90) return;
    scrollAt = now; if (b.scrollHeight > b.clientHeight + 4) b.scrollTop = b.scrollHeight * Math.max(0, r.at - t.length) / Math.max(1, body.length) - b.clientHeight * 0.6;
  }
  function letters() {
    var i = inside(), s = i < 0 ? null : steps[i];
    if (quill && quillFor !== s) { if (dat > quillAt) write(quill.total); quill = quillFor = null; }
    if (!s || dat !== i + 1) return;
    if (quillFor !== s) { quillFor = s; quillAt = i; quill = S.ink(s); }
    if (quill) write(Math.max(0, Math.min(quill.total, Math.round((pos - i) * quill.total))));
  }

  function changed() {   /* память шагов изменилась: новое дело, вход, другой владелец */
    steps = S.list(); cur = dat = S.at(); quill = quillFor = null;
    var s = steps[cur - 1];
    if (s && s.t === "open" && hid[s.id]) { delete hid[s.id]; dirty = 1; }   /* открыто сразу после отпускания линии — окно остаётся */
    if (loop && !held) { pos = target = cur; vel = 0; }
    paint();
  }
  function record(t, id) { if (!busy && id) S.window(t, id); }
  function wrap() {   /* окно открылось или закрылось — чем бы его ни открыли: оболочка говорит об этом сама */
    var bus = window.sbBus;
    if (!bus || !bus.on || typeof window.sbOpenApp !== "function" || typeof window.sbCloseWindow !== "function") return false;
    bus.on("window:opened", function (e) { record("open", e && e.id); });
    bus.on("window:returned", function (e) { record("open", e && e.id); });
    bus.on("window:closed", function (e) { record("close", e && e.id); });
    return true;
  }
  function label(i) { return S.label(steps[i]); }

  /* ХОД ПАЛЬЦА. Обычное дело — GAP пикселей. Написанное шире: BUKVA пикселей на букву, поэтому рядом с точкой текст идёт буква
     за буквой, а чем дальше тянешь, тем меньше каждому делу достаётся места — и вся история по-прежнему в одном движении.
     Ширина назначается один раз, когда палец лёг: то же место пальца — всегда та же буква. */
  var BUKVA = 4, WIDE = 240, wide = {}, from = 0, open = 0, INV = [0];
  (function () { for (var m = 1, q = 0; m <= 420; m++) { while (q + Math.pow(Math.max(0, q - 12), 1.35) * 0.35 < m) q += 0.02; INV.push(q); } })();
  function inv(m) { var i = Math.min(419, Math.floor(m)); return INV[i] + (INV[i + 1] - INV[i]) * (m - i); }
  function spread(base) {
    var room = Math.min(560, TW * 0.5), left, i, u; wide = {}; from = base; open = 1;
    for (left = room, i = Math.ceil(base) - 1; i >= 0 && left > 8; i--) if ((u = size(steps[i]))) { wide[i] = Math.min(WIDE, u * BUKVA, left * 0.6); left -= wide[i]; }
    for (left = room, i = Math.floor(base); i < steps.length && left > 8; i++) if ((u = size(steps[i]))) { wide[i] = Math.max(wide[i] || 0, Math.min(WIDE, u * BUKVA, left * 0.6)); left -= wide[i]; }
  }
  function extra(p) {   /* на сколько написанное раздвинуло шкалу между началом жеста и местом p */
    var a = Math.min(from, p), b = Math.max(from, p), v = 0, i;
    if (!open) return 0;
    for (i in wide) v += wide[i] * Math.max(0, Math.min(b, +i + 1) - Math.max(a, +i));
    return p < from ? -v : v;
  }
  function route(dir, px) {
    var p = from, q = 0, used = 0, i, seg, cost;
    for (;;) {
      i = dir < 0 ? Math.ceil(p) - 1 : Math.floor(p);
      if (i < 0 || i >= steps.length) return p + dir * Math.min(6, (px - used) / GAP);
      seg = dir < 0 ? p - i : i + 1 - p; cost = GAP * (inv(q + seg) - inv(q)) + (wide[i] || 0) * seg;
      if (used + cost >= px) return p + dir * seg * (px - used) / (cost || 1);
      used += cost; q += seg; p = dir < 0 ? i : i + 1;
    }
  }
  function begin() {   /* палец лёг на линию */
    var j = S.join();
    if (j !== null) { steps = S.list(); cur = S.at(); dat = cur; pos = target = j; vel = 0; quill = quillFor = null; }
    if (!TW) measure();
    spread(j !== null ? j : cur); return from;
  }
  function stay() {   /* отпустили посреди написанного и не с размаху — остаёмся на этой букве */
    var p = Math.max(0, Math.min(steps.length, target)), i, f, n, k, r, w, m = {}, sh;
    if (Math.abs(vel * 4) > 0.15) return false;
    pos = p; i = inside(); if (i < 0) return false;
    catchUp(); k = S.ink(steps[i]); f = p - i; n = steps.length; if (!k) return false;
    w = wide[i] || 0; r = Math.round(f * k.total); r = r <= 0 || f * w < 7 ? -1 : r >= k.total || (1 - f) * w < 7 ? 1 : S.cut(i, r);
    if (r) { target = r < 0 ? i : i + 1; return true; }
    steps = S.list(); sh = steps.length - n - 1;
    Object.keys(wide).forEach(function (q) { if (+q !== i) m[(+q > i ? +q + 1 : +q) + sh] = wide[q]; });
    m[i + sh] = w * f; m[i + 1 + sh] = w * (1 - f); wide = m;
    from = (from >= i + 1 ? from + 1 : from <= i ? from : from - i <= f ? i + (from - i) / f : i + 1 + (from - i - f) / (1 - f)) + sh;
    cur = S.at(); dat = cur + 1; pos = target = cur; vel = 0; quillFor = null; quill = null;
    return true;
  }

  /* ── ЛИНЗА: деления живут только под точкой и катятся под ней; за краями — резиновое сопротивление ── */
  var pos = 0, target = 0, vel = 0, loop = 0, lastCap = "", held = false;
  var film = null, veil = null, LENS = 16, GAP = 9, TW = 0, shown = -1, lastBuzz = 0, ticksEl = null, parts = null, mctx = null;
  window.addEventListener("resize", function () { TW = 0; });
  function measure() { TW = track ? track.getBoundingClientRect().width : 0; }
  function rubber(x, n) { if (x < 0) return -Math.sqrt(-x) * 0.9; if (x > n) return n + Math.sqrt(x - n) * 0.9; return x; }
  function mount() {
    var h = '<b class="tl-line-a"></b><b class="tl-line-b"></b><b class="tl-lens">', j;
    for (j = -LENS; j <= LENS; j++) h += "<i></i>";
    track.innerHTML = h + '</b><b class="tl-bead"><i></i></b><span class="tl-cap"><em></em><span class="tl-roll"></span></span>';
    parts = { a: track.querySelector(".tl-line-a"), lens: track.querySelector(".tl-lens"), bead: track.querySelector(".tl-bead"), cap: track.querySelector(".tl-cap") };
    ticksEl = parts.lens.children;
    measure();
  }
  function ticks(base, fr) {
    var ex = open ? extra(base + fr) : 0;
    for (var j = 0; j < ticksEl.length; j++) {
      var k = j - LENS, st = base + k, t = ticksEl[j], d = Math.abs(k - fr) / LENS;
      if (st < 0 || st > steps.length) { if (t._o !== 0) { t.style.opacity = 0; t._o = 0; } continue; }
      var ten = st % 10 === 0, sc = ten ? 1 : 0.42 + 0.58 * Math.pow(1 - d, 2.2), o = Math.pow(Math.max(0, 1 - d), 1.6) * (ten ? 1 : 0.7);
      t.style.transform = "translate3d(" + ((k - fr) * GAP + (open ? (extra(st) - ex) * open : 0)).toFixed(2) + "px,0,0) scaleY(" + sc.toFixed(3) + ")";
      t.style.opacity = o.toFixed(3); t._o = o;
      if (t._ten !== ten) { t.className = ten ? "is-ten" : ""; t._ten = ten; }
    }
  }
  function caption() {
    var near = Math.max(0, Math.min(steps.length, Math.round(pos)));
    if (near === shown) return;
    var back = steps.length - near, lbl = near > 0 ? label(near - 1) : S.word("start"), up = near > shown;
    parts.cap.firstChild.textContent = back ? "\u2212" + back : "0";
    parts.cap.lastChild.innerHTML = (lastCap ? '<span class="tl-r-old ' + (up ? "up" : "dn") + '">' + esc(lastCap) + "</span>" : "") + '<span class="tl-r-new ' + (up ? "up" : "dn") + '">' + esc(lbl) + "</span>";
    lastCap = lbl; shown = near; parts.cap._w = capW(lbl, back);
    var now = performance.now();
    if (now - lastBuzz > 35) { lastBuzz = now; buzz(); }
  }
  /* Полная шкала — FULL шагов: до 50 — выцветание в ч/б, дальше — старая плёнка, у истории от FULL шагов вид точка в точку
     как в принятом показе. Пока история короче, шкала равна ей самой: самый дальний шаг — самая старая плёнка; первые FEW
     шагов она чуть длиннее истории, чтобы откат на шаг-другой не гасил цвет разом. Шаг прозрачности 1/25. */
  var FULL = 180, FEW = 40;
  function age(back) { var n = steps.length; return back * FULL / (n < FEW ? 3 * FEW - 2 * n : Math.min(FULL, n)); }
  function filmFrame() {
    if (!veil) return;
    var on = !!(held || loop), bk = age(steps.length - pos);
    var vo = on ? (Math.round(Math.min(1, Math.max(0, bk / 50)) * 25) / 25).toFixed(2) : "";
    var od = on ? (Math.round(Math.min(1, Math.max(0, (bk - 50) / 130)) * 25) / 25).toFixed(2) : "";
    if (veil._v !== on) { veil._v = on; veil.classList.toggle("on", on); film.el.classList.toggle("on", on); }
    if (veil._o !== vo) { veil.style.opacity = vo; film.grain.style.opacity = vo; veil._o = vo; }
    if (veil._d !== od) { film.burn.style.opacity = od; film.scr.forEach(function (e) { e.style.opacity = od; }); veil._d = od; }
  }
  var SPAN = 110;   /* пока шагов меньше, линия не растягивает их на весь экран: точка идёт вровень с пальцем, «сейчас» — справа */
  function frame() {
    if (!parts) mount();
    if (!TW) measure();
    var n = steps.length || 1, dp = rubber(pos, n), Xp = Math.max(-24, Math.min(TW + 24, TW - (n - dp) * TW / Math.max(n, SPAN) + extra(dp) * open)), base = Math.floor(dp);
    parts.a.style.transform = "scaleX(" + Math.max(0, Math.min(1, Xp / (TW || 1))).toFixed(4) + ")";
    parts.lens.style.transform = parts.bead.style.transform = "translate3d(" + Xp.toFixed(2) + "px,0,0)";
    var cw = parts.cap._w || 0, cx = Math.max(cw / 2 - 30, Math.min(TW - cw / 2 + 30, Xp));
    parts.cap.style.transform = "translate3d(" + cx.toFixed(2) + "px,0,0) translateX(-50%)";
    ticks(base, dp - base);
    caption();
    filmFrame();
  }
  function capW(lbl, back) {   /* ширина подписи без замера раскладки: шрифт берётся один раз, дальше — счёт на холсте */
    if (!mctx) { mctx = doc.createElement("canvas").getContext("2d"); var cs = getComputedStyle(parts.cap); mctx.font = cs.fontSize + " " + cs.fontFamily; mctx._ls = parseFloat(cs.letterSpacing) || 0; }
    var a = String(lbl), b = back ? "\u2212" + back : "0";
    return mctx.measureText(a).width + mctx.measureText(b).width + 8 + (a.length + b.length) * mctx._ls;
  }
  function buzz() { try { var ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(3); } catch (e) { /* вибрации нет или она запрещена — щелчок кадра только виден */ } }
  function commit() { var near = Math.max(0, Math.min(steps.length, Math.round(pos))); if (near !== cur) go(near); }
  function filmOff() {
    if (!veil) return;
    veil.style.opacity = ""; veil._o = ""; veil._d = ""; veil._v = false;
    veil.classList.remove("on"); film.el.classList.remove("on");
    film.grain.style.opacity = film.burn.style.opacity = "";
    film.scr.forEach(function (e) { e.style.opacity = ""; });
  }
  function run() {
    if (loop) return;
    var last = performance.now();
    (function tick(now) {
      now = now || performance.now();
      var dt = Math.min(2.5, (now - last) / 16.667); last = now;   /* пружина не зависит от частоты кадров: 60, 90 и 120 Гц — одно ощущение */
      var n = steps.length, tg = held ? target : Math.max(0, Math.min(n, target));
      var k = (held ? 0.30 : 0.17) * dt, damp = Math.pow(held ? 0.50 : 0.66, dt);
      vel = (vel + (tg - pos) * k) * damp; pos += vel;
      commit(); if (dirty) { dirty = 0; syncBar(); }
      if (dat !== want() && now - datAt > LIVE) catchUp();
      letters();
      if (!held && open) { open *= Math.pow(0.84, dt); if (open < 0.004) open = 0; }
      frame();
      if (Math.abs(tg - pos) > 0.001 || Math.abs(vel) > 0.001 || held || open) { loop = requestAnimationFrame(tick); return; }
      pos = tg; commit(); dirty = 0; syncBar(); catchUp(); letters(); frame(); loop = 0; settle(); park(held); filmOff();
    })();
  }
  function paint() { if (!track) return; if (!held && !loop) { pos = target = cur; } shown = -1; frame(); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var hideT = 0, wpMine = false;
  function park(on) {   /* живой фон стола стоит, пока палец держит шкалу: под ч/б плёнкой его движения не видно, а кадр он стоил */
    var r = doc.documentElement;
    if (on && !r.classList.contains("wp-parked")) { r.classList.add("wp-parked"); wpMine = true; }
    else if (!on && wpMine) { wpMine = false; r.classList.remove("wp-parked"); }
  }
  function show() {
    if (!TW) measure();
    doc.documentElement.classList.toggle("tl-held", held);
    park(held || !!loop);
    tl.classList.add("is-on");
    clearTimeout(hideT);
    if (!held) hideT = setTimeout(function () { tl.classList.remove("is-on"); }, 1400);
  }
  function go(to) {
    to = Math.max(0, Math.min(steps.length, to));
    while (cur > to) { cur--; doStep(steps[cur], true); }
    while (cur < to) { doStep(steps[cur], false); cur++; }
    S.at(cur);
    show();
  }
  function layers() {
    veil = doc.createElement("div"); veil.id = "sbTLveil"; doc.body.appendChild(veil);
    var f = doc.createElement("div"); f.id = "sbTLfilm";
    f.innerHTML = '<i class="vg-grain"></i><b class="vg-old"><i class="vg-scr s1"></i><i class="vg-scr s2"></i><i class="vg-scr s3"></i><i class="vg-burn"></i></b>';
    doc.body.appendChild(f);
    film = { el: f, grain: f.querySelector(".vg-grain"), burn: f.querySelector(".vg-burn"), scr: [].slice.call(f.querySelectorAll(".vg-scr")) };
  }
  /* колесо / тачпад: горизонтальная прокрутка над верхней панелью или линией — шаг на каждые 40 px */
  var acc = 0, selfC = 0, barB = -1, bar = null;
  window.addEventListener("resize", function () { barB = -1; });
  function inBar(y) { if (barB < 0) barB = bar.getBoundingClientRect().bottom; return y <= barB + 6; }
  function wheel(e) {
    if (!inBar(e.clientY)) return;
    S.settle(); if (!steps.length) return;
    var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx) return;
    e.preventDefault(); acc += dx;
    while (acc <= -40) { acc += 40; target = Math.max(0, Math.round(target) - 1); }
    while (acc >= 40) { acc -= 40; target = Math.min(steps.length, Math.round(target) + 1); }
    run(); show();
  }
  /* палец: горизонтальный проход по верхней панели или по линии — шаг на каждые 9 px; кнопки не мешают, пока жест не начался */
  function touchOn(el) {
    var x0 = null, y0 = 0, live = false, mine = el === tl;
    el.addEventListener("pointerdown", function (e) {
      if (!mine && (!inBar(e.clientY) || tl.contains(e.target))) return;   /* палец на самой линии — её дело: два слушателя тянули бы шкалу каждый к себе */
      S.settle();   /* только что набранное — тоже шаг, прежде чем линия поедет */
      if (!steps.length) return;
      x0 = e.clientX; y0 = e.clientY; live = mine;
      if (live) { held = true; leave(); begin(); show(); try { el.setPointerCapture(e.pointerId); } catch (er) { /* захват указателя не дали — жест идёт без него, до края линии */ } }
    });
    (mine ? el : window).addEventListener("pointermove", function (e) {
      if (x0 == null) return;
      var dx = e.clientX - x0;
      if (!live && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.5) {
        live = true; held = true; x0 = e.clientX; dx = 0; leave(); begin();
        if (!mine) { selfC = 1; try { doc.dispatchEvent(new Event("pointercancel")); } catch (er) { /* старый браузер без конструктора событий — панель сама отпустит нажатие */ } selfC = 0; }
      }
      if (!live) return;
      e.preventDefault(); if (!mine) e.stopPropagation();
      target = route(dx < 0 ? -1 : 1, Math.abs(dx));
      target = Math.max(-6, Math.min(steps.length + 6, target));   /* дальше края тянется, но не убегает */
      run();
    }, mine ? false : { capture: true, passive: false });
    function end() {
      if (selfC) return;
      if (live && !mine) {   /* жест по панели — не нажатие её кнопки */
        var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); window.removeEventListener("click", stop, true); };
        window.addEventListener("click", stop, true);
        setTimeout(function () { window.removeEventListener("click", stop, true); }, 50);
      }
      x0 = null; live = false;
      if (held) { held = false; if (pos < 0 || pos > steps.length) { pos = Math.max(0, Math.min(steps.length, pos)); vel = 0; } if (!stay()) target = Math.max(0, Math.min(steps.length, Math.round(pos + vel * 4))); run(); show(); }
    }
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  }
  /* Каретка уходит из окна: иначе поле держало бы набранное и положило его поверх возвращённого. */
  function leave() { var a = doc.activeElement; if (a && a.closest && a.closest(".window") && a.blur) a.blur(); }
  /* Стиль линии первому экрану не нужен: его ссылка ждёт в описи офлайна (rel="sb-precache" data-late), здесь она становится
     таблицей стилей, и линия строится одетой. В переносной копии ссылки нет — стиль уже внутри файла (apps/ark/ark.js). */
  function dress(done) {
    var l = doc.querySelector('link[data-late="timeline"]');
    if (!l || l.sheet) { done(); return; }
    l.addEventListener("load", done, { once: true }); l.rel = "stylesheet";
  }
  function build() {
    bar = doc.getElementById("topbar");
    if (doc.getElementById("sbTL") || !bar) return;
    tl = doc.createElement("div"); tl.id = "sbTL"; tl.setAttribute("aria-hidden", "true");
    tl.innerHTML = '<div class="tl-track"></div>';
    layers();
    doc.body.appendChild(tl); track = tl.firstChild;
    doc.addEventListener("wheel", wheel, { passive: false, capture: true });
    touchOn(tl); touchOn(doc);
    S.onChange(changed); changed();
  }
  /* ОТКАТ: оболочка стола ещё не поднялась — ждём её до 30 секунд; не поднялась совсем — линии нет (стол без неё тот же). */
  var tries = 0, iv = setInterval(function () { if (document.hidden) return; S = window.sbSteps; if (S && S.hook() && wrap() && doc.getElementById("topbar")) { clearInterval(iv); dress(build); } if (++tries > 60) clearInterval(iv); }, 500);
})();
