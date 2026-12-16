/* v48x (founder 11.12): on a phone the address bar comes and goes while the page scrolls, and the window's height with it.
   The road, its doors and the background must not move: on a touch screen the height is taken once and changes only with
   the width (turning the device); with a mouse it follows the window as before. */
var KVH = (function () { var w = window.innerWidth, h = window.innerHeight, touch = false;
  try { touch = window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
  return function () { if (!touch || window.innerWidth !== w) { w = window.innerWidth; h = window.innerHeight; } return h; }; })();
/* ===========================================================================
   KAHJUABI24 — progressive enhancement. The site is complete without this
   file: every effect below is additive, and every one of them is disabled
   under prefers-reduced-motion.
   =========================================================================== */
/* v30 (founder 08.12): the big logo — on the home page it first stands large on the road scene, then, as the page
   scrolls, it travels into its place in the top bar. This first part only reserves the room (before rw-core lays out). */
/* v37 (founder 09.12): on a wide screen the firm line and «Kuidas saame aidata?» stand right on the horizon */
window.__kahHz=function(hero,h){var e=hero&&hero.querySelector('.hero__eyebrow'); if(!e||!e.offsetHeight)return Math.max(150,h*.3);
  var y=e.getBoundingClientRect().bottom-hero.getBoundingClientRect().top+6; return y>60?y:Math.max(150,h*.3);};
(function(){
  var d=document, root=d.documentElement;
  /* v51 (founder 14.12): the dock runs on every page — the home page (logo stands on the road scene) and every inner
     page (logo stands at the top of the page head). Reduced motion: no dock at all — the bar is in its final state. */
  var home=!!d.querySelector('.hero .hgates--onroad'), pg=!home&&!!d.querySelector('main .pagehead');
  if(!(home||pg)||!d.querySelector('.masthead .brand img'))return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var v=(location.search.match(/[?&]dock=(\w+)/)||[])[1]||root.getAttribute('data-dock')||'menu';
  root.setAttribute('data-dock',v); root.classList.add('has-dock'); if(pg)root.classList.add('dock-page');
  function size(){var vw=root.clientWidth, wide=vw>=1000||(innerWidth>KVH()*1.2&&KVH()>=560);
    var w=Math.round(wide?Math.min(vw*.36,620):Math.min(vw*.84,440)), h=Math.round(w*208/813), gap=wide?28:16;   /* v53: inner pages start with the home page's logo */
    window.__dock={w:w,h:h,w0:w,gap:gap,wide:wide}; root.style.setProperty('--dockH',(h+2*gap)+'px');}
  size(); addEventListener('resize',size,{passive:true});
})();
(function () {
  document.documentElement.classList.remove('no-js');   /* was an inline <script>; the guest CSP runs no inline code */
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var d = document;

  /* ── drawer ─────────────────────────────────────────────────────────── */
  var drawer = d.getElementById('drawer'),
      openBtn = d.getElementById('menu-btn'),
      closeBtn = d.getElementById('menu-close'),
      lastFocus = null;

  function setOpen(open) {
    if (!drawer) return;
    if (open) { drawer.hidden = false; void drawer.offsetWidth; }
    drawer.classList.toggle('is-open', open);
    if (openBtn) openBtn.setAttribute('aria-expanded', String(open));
    d.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) {
      lastFocus = d.activeElement;
      var first = drawer.querySelector('a, button');
      if (first) first.focus();
    } else {
      setTimeout(function () {
        if (!drawer.classList.contains('is-open')) drawer.hidden = true;
      }, 320);
      if (lastFocus) lastFocus.focus();
    }
  }
  if (openBtn) openBtn.addEventListener('click', function () { setOpen(true); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });
  d.addEventListener('keydown', function (e) {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key !== 'Tab') return;
    var f = drawer.querySelectorAll('a[href], button:not([disabled])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ── the shield closes ──────────────────────────────────────────────────
     Hero-local scroll progress drives --seal from 0 (open, exposed) to 1
     (closed, protected). The whole geometry of the site is this one move. */
  (function seal() {
    var hero = d.querySelector('.hero');
    if (!hero) return;
    if (reduce) { hero.style.setProperty('--seal', '1'); return; }
    var t = false;
    var run = function () {
      if (t) return;
      t = true;
      requestAnimationFrame(function () {
        var r = hero.getBoundingClientRect();
        var span = Math.max(1, r.height * 0.72);
        if (r.bottom < 0) { t = false; return; }   /* hero off-screen: nothing to draw */
        var p = Math.min(1, Math.max(0, -r.top / span));
        hero.style.setProperty('--seal', p.toFixed(3));   /* v12: on the hero, not :root — no full-page style recalc per frame */
        t = false;
      });
    };
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run, { passive: true });
    run();
  })();

  /* ── live open / closed, computed in Europe/Tallinn ─────────────────── */
  (function hours() {
    var chips = d.querySelectorAll('[data-fx="hours"]');
    var nows = d.querySelectorAll('[data-fx="now"]');   /* v40 (founder 09.12): under the buttons «We're open / closed», the tow line always right below */
    if (!chips.length && !nows.length) return;
    /* Подписи приходят из разметки, а не живут здесь.
       Раньше они были вписаны в этот файл, и языков было ровно два: английская
       страница показывала «Avatud». Строка, существующая в двух местах, рано
       или поздно расходится — и расходится молча. Источник один: ui.json →
       build.mjs → data-атрибуты. */

    var now;
    try {
      var f = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Tallinn', weekday: 'short', hour: '2-digit',
        minute: '2-digit', hour12: false
      }).formatToParts(new Date());
      var g = {};
      f.forEach(function (p) { g[p.type] = p.value; });
      now = { day: g.weekday, h: parseInt(g.hour, 10), m: parseInt(g.minute, 10) };
    } catch (e) { return; }

    var weekend = (now.day === 'Sat' || now.day === 'Sun');
    var mins = now.h * 60 + now.m;
    var state = weekend ? 'weekend' : (mins >= 540 && mins < 1080 ? 'open' : 'closed');

    /* v38 (founder 09.12, 03:12): the «Tow truck 24/7» chip is removed. Weekdays 9–18 the chip says «Open until 18:00»;
       nights and weekends there is no chip at all (never «closed»; the tow number stays in the hero and the call bar). */
    /* v40 (founder 09.12): never «closed» — say when we open: today 9:00 / tomorrow 9:00 / Monday 9:00 */
    var when = state === 'open' ? 'open' : (weekend || (now.day === 'Fri' && mins >= 1080)) ? 'monday' : (mins < 540 ? 'today' : 'tomorrow');
    nows.forEach(function (n) { var s = n.getAttribute('data-' + when); if (s) n.textContent = s; });
    /* v40 (founder 09.12): no status chip anywhere — «open until 18:00» could make someone think the tow truck is off too */
    chips.forEach(function (c) { c.hidden = true; c.removeAttribute('data-state'); });
    if (false) chips.forEach(function (c) {
      if (state !== 'open') { c.hidden = true; c.removeAttribute('data-state'); return; }
      c.hidden = false;
      c.setAttribute('data-state', 'open');
      var t = c.querySelector('.chip__t');
      if (t) t.textContent = c.getAttribute('data-open') || '';
    });
  })();

  /* ── reveal ─────────────────────────────────────────────────────────── */
  var els = d.querySelectorAll('.reveal');
  if (els.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var ro = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-in');
          ro.unobserve(e.target);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      els.forEach(function (el) { ro.observe(el); });
    }
  }



  /* ── v12 magic: steps road. (The first-screen scene lives in hero-fog.js, appended at build.) */
  (function stepsRoad() {
    var list = d.querySelector('.steps');
    var road = list && list.querySelector('.steps__road');
    if (!road) return;
    var steps = list.querySelectorAll('.step');
    if (reduce) {
      list.style.setProperty('--p', '1');
      steps.forEach(function (s) { s.classList.add('is-reached'); });
      return;
    }
    var busy = false;
    function run() {
      busy = false;
      var vh = KVH(), r = list.getBoundingClientRect();
      var line = vh * 0.62;
      var p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height)));
      list.style.setProperty('--p', p.toFixed(4));
      list.style.setProperty('--h', road.offsetHeight + 'px');
      steps.forEach(function (s) {
        s.classList.toggle('is-reached', s.getBoundingClientRect().top + 26 < line);
      });
    }
    function req() { if (!busy) { busy = true; requestAnimationFrame(run); } }
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req, { passive: true });
    run();
  })();

  /* ── request form (v52) ─────────────────────────────────────────────────
     Our own code, no third-party relay: the form posts (multipart) to the site's own address /api/zayavka, where the
     kahjuabi24.ee Worker turns it into an e-mail to info@kahjuabi24.ee. Without JS the browser validates and posts
     it as it is; the Worker answers with a redirect back here (?sent=1 or ?sent=0).
     With JS: validation in the page's language, photos (up to 7) shrunk in the browser to at most 1280×1024
     (JPEG .8; re-encoding drops EXIF and location), sent with fetch; honest states: «sending» while it posts,
     «sent» only when the Worker says the mail was accepted, «failed» (phone + prefilled mailto) otherwise.
     On any other host (the preview copy on sys.baby has no Worker behind /api) it goes straight to «failed».
     All strings come from the markup, per language. */
  var form = d.getElementById('claim');
  if (form) {
    form.noValidate = true;   /* JS validates in the page's language; without JS the browser's own check runs */
    var done = d.getElementById('claim-done');
    var status = d.getElementById('claim-status');
    var btn = form.querySelector('button[type="submit"]');
    var btnText = btn.textContent;
    var phone = d.getElementById('f-phone');
    var cc = d.getElementById('f-cc');
    var pin = d.getElementById('f-photos'), plist = d.getElementById('f-photos-list');
    var MAXP = 7, LONG = 1280, SHORT = 1024, Q = 0.8, WAIT = 90000;
    var photos = [], busy = 0, waiters = [];
    var canFetch = !!(window.fetch && window.FormData);
    var canAttach = !!(pin && canFetch && window.File && HTMLCanvasElement.prototype.toBlob);
    var ownHost = /^(www\.)?kahjuabi24\.ee$/.test(location.hostname);
    var A = function (k) { return form.getAttribute(k) || ''; };

    /* preselect reason from #teata / #hinnang / #muu */
    function fromHash() {
      var id = (location.hash || '').slice(1);
      var lab = id && d.getElementById(id);
      if (lab && lab.classList.contains('choice')) {
        var r = lab.querySelector('input'); r.checked = true;
        setTimeout(function () {
          var top = d.getElementById('paring') || lab;
          top.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }, 60);
      }
    }
    fromHash();
    window.addEventListener('hashchange', fromHash);

    /* phone: digits and spaces only, a pasted +CODE moves into the select */
    if (phone) phone.addEventListener('input', function () {
      var v = phone.value;
      var m = v.replace(/\s/g, '').match(/^(?:\+|00)(\d{1,3})/);
      if (m && cc) {
        for (var i = 0; i < cc.options.length; i++) {
          var code = cc.options[i].value.slice(1);
          if (m[1].indexOf(code) === 0) {
            cc.selectedIndex = i;
            v = v.replace(/\s/g, '').replace(/^(?:\+|00)/, '').slice(code.length);
            break;
          }
        }
      }
      v = v.replace(/[^\d ]/g, '').replace(/ {2,}/g, ' ');
      if (v !== phone.value) phone.value = v;
    });
    if (phone) phone.addEventListener('blur', function () {
      var n = phone.value.replace(/\D/g, '');
      if (n.length >= 7 && n.length <= 8) phone.value = n.length === 8 ? n.slice(0, 4) + ' ' + n.slice(4) : n.slice(0, 3) + ' ' + n.slice(3);
    });

    function digits(v) { return (v || '').replace(/\D/g, ''); }
    function setErr(field, msg) {
      var box = field.closest('.field');
      if (!box) return;
      var e = box.querySelector('.field__err');
      box.classList.toggle('is-bad', !!msg);
      if (e) { e.hidden = !msg; e.textContent = msg || ''; }
      if (field.setAttribute) field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    function check() {
      var firstBad = null;
      function bad(el, msg) { setErr(el, msg); if (msg && !firstBad) firstBad = el; }
      var reason = form.querySelector('input[name="reason"]:checked');
      bad(form.querySelector('input[name="reason"]'), reason ? '' : A('data-err-reason'));
      var name = form.elements.name;
      bad(name, name.value.trim() ? '' : A('data-err-req'));
      var n = digits(phone.value);
      bad(phone, !n ? A('data-err-req') : (n.length < 6 || n.length > 13 ? A('data-err-phone') : ''));
      var em = form.elements.email;
      bad(em, em.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em.value.trim()) ? A('data-err-email') : '');
      return firstBad;
    }
    form.addEventListener('change', function (e) { if (e.target.name === 'reason') setErr(e.target, ''); });
    form.addEventListener('blur', function (e) {
      var f = e.target;
      if (!f.closest || !f.closest('.field.is-bad') || f === pin) return;
      check();
    }, true);

    function labelOf(el) {
      var l = form.querySelector('label[for="' + el.id + '"]');
      return l ? l.textContent.replace('*', '').trim() : el.name;
    }
    function compose() {
      var lines = [];
      var reason = form.querySelector('input[name="reason"]:checked');
      var lg = form.querySelector('[data-field="reason"] legend');
      if (reason) lines.push(lg.textContent.replace('*', '').trim() + ': ' + reason.value);
      ['name', 'phone', 'email', 'plate', 'message'].forEach(function (k) {
        var el = form.elements[k];
        var v = el.value.trim();
        if (!v) return;
        if (k === 'phone') v = cc.value + ' ' + v;
        lines.push((k === 'message' ? '\n' : '') + labelOf(el) + ': ' + v);
      });
      return lines.join('\n');
    }

    /* ── photos: decode → fit in 1280×1024 (either orientation) → JPEG .8. A preview is a data: picture (the
       guest CSP allows data:, not blob:). Files that are not pictures, or that this browser cannot decode,
       are named in the field's error instead of being sent half-done. */
    function decode(file) {
      if (window.createImageBitmap) {
        return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); }).catch(viaImg);
      }
      return viaImg();
      function viaImg() {
        return new Promise(function (ok, no) {
          var fr = new FileReader();
          fr.onload = function () { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = fr.result; };
          fr.onerror = no; fr.readAsDataURL(file);
        });
      }
    }
    function shrink(file, i) {
      return decode(file).then(function (bm) {
        var w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight;
        var k = Math.min(1, (w >= h ? LONG : SHORT) / w, (w >= h ? SHORT : LONG) / h);
        var cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
        var cv = d.createElement('canvas'); cv.width = cw; cv.height = ch;
        var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.drawImage(bm, 0, 0, cw, ch);
        if (bm.close) bm.close();
        var tk = 112 / Math.max(cw, ch), tv = d.createElement('canvas'); tv.width = Math.round(cw * tk); tv.height = Math.round(ch * tk);
        tv.getContext('2d').drawImage(cv, 0, 0, tv.width, tv.height);
        var thumb = tv.toDataURL('image/jpeg', .7);
        return new Promise(function (ok, no) {
          cv.toBlob(function (b) {
            if (!b) return no(new Error('encode'));
            ok({ file: new File([b], 'foto-' + i + '.jpg', { type: 'image/jpeg', lastModified: Date.now() }), thumb: thumb, w: cw, h: ch });
          }, 'image/jpeg', Q);
        });
      });
    }
    function drawList() {
      plist.textContent = '';
      plist.hidden = !photos.length;
      photos.forEach(function (p, i) {
        var li = d.createElement('li'); li.className = 'photos__i';
        if (p.thumb) { var im = d.createElement('img'); im.src = p.thumb; im.alt = ''; li.appendChild(im); }
        else li.classList.add('is-busy');
        if (p.thumb) {
          var b = d.createElement('button'); b.type = 'button'; b.className = 'photos__x';
          b.setAttribute('aria-label', A('data-photo-rm') + ' ' + (i + 1)); b.textContent = '×';
          b.addEventListener('click', function () { photos.splice(photos.indexOf(p), 1); drawList(); setErr(pin, ''); });
          li.appendChild(b);
        }
        plist.appendChild(li);
      });
    }
    function settle() { if (!busy) { var w = waiters; waiters = []; w.forEach(function (f) { f(); }); } }
    if (canAttach) {
      pin.removeAttribute('name');   /* the originals never leave the phone: only the shrunk copies are attached */
      pin.addEventListener('change', function () {
        var list = [].slice.call(pin.files || []), msg = '';
        pin.value = '';
        list.forEach(function (f) {
          if (!/^image\//.test(f.type || '') && !/\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(f.name || '')) { msg = A('data-err-photos-type') + ': ' + f.name; return; }
          if (photos.length >= MAXP) { msg = A('data-err-photos-max'); return; }
          var p = { thumb: '' }; photos.push(p); busy++;
          shrink(f, photos.length).then(function (r) { p.file = r.file; p.thumb = r.thumb; p.w = r.w; p.h = r.h; },
            function () { photos.splice(photos.indexOf(p), 1); setErr(pin, A('data-err-photos-type') + ': ' + f.name); })
            .then(function () { busy--; drawList(); settle(); });
        });
        setErr(pin, msg); drawList();
      });
    }

    function showDone(variant) {
      form.hidden = true;
      done.hidden = false;
      done.querySelectorAll('[data-v]').forEach(function (p) { p.hidden = p.getAttribute('data-v') !== variant; });
      if (variant === 'fail') {
        var subj = A('data-subject');
        var r = form.querySelector('input[name="reason"]:checked');
        if (r) subj += ' — ' + r.value;
        done.querySelector('[data-act="mail"]').setAttribute('href', 'mailto:' + A('data-mailto') +
          '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(compose()));
      }
      done.focus();
      done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }
    function say(state, text) {
      if (!status) return;
      status.hidden = !text; status.setAttribute('data-state', state); status.textContent = text || '';
    }
    function idle() { btn.disabled = false; btn.textContent = btnText; form.removeAttribute('aria-busy'); }

    /* back from the no-JS redirect (or an old browser's plain post): ?sent=1 went through, ?sent=0 did not */
    var back = (location.search.match(/[?&]sent=([01])(?:&|$)/) || [])[1];
    if (back) {
      showDone(back === '1' ? 'sent' : 'fail');
      try { history.replaceState(null, '', location.pathname + '#claim-done'); } catch (x) {}
    }

    function post() {
      var fd = new FormData(form);
      if (form.elements.page) fd.set('page', location.pathname);
      if (canAttach) { fd.delete('photos'); photos.forEach(function (p, i) { if (p.file) fd.append('photos', p.file, 'foto-' + (i + 1) + '.jpg'); }); }
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, WAIT) : 0;
      return fetch(form.action, { method: 'POST', body: fd, headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j && j.ok === true; }); },
              function () { return false; })
        .then(function (ok) { clearTimeout(timer); return ok; });
    }

    var sending = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      var bad = check();
      if (bad) { say('error', form.querySelector('.form__req').textContent); bad.focus(); return; }
      say('', '');
      sending = true; btn.disabled = true; form.setAttribute('aria-busy', 'true');
      btn.textContent = busy ? A('data-photos-busy') : (A('data-sending') || btnText);
      (busy ? new Promise(function (ok) { waiters.push(ok); }) : Promise.resolve()).then(function () {
        if (navigator.onLine === false) { sending = false; idle(); say('error', A('data-offline')); showDone('fail'); return; }
        /* not on kahjuabi24.ee: nothing behind /api here — the honest way is the phone and a ready e-mail */
        if (!ownHost) { sending = false; idle(); showDone('fail'); return; }
        btn.textContent = A('data-sending') || btnText;
        say('busy', A('data-sending'));
        if (!canFetch) { HTMLFormElement.prototype.submit.call(form); return; }   /* very old browser: plain post, the Worker redirects back */
        post().then(function (ok) {
          sending = false; idle(); say('', '');
          showDone(ok ? 'sent' : 'fail');
        });
      });
    });
    /* coming back to this page (browser «back» after a plain post) never leaves a frozen «sending» */
    window.addEventListener('pageshow', function (e) {
      if (e.persisted && sending) { sending = false; idle(); say('error', A('data-back')); }
    });

    done.addEventListener('click', function (e) {
      var a = e.target.closest('[data-act]');
      if (!a || a.getAttribute('data-act') !== 'new') return;
      form.reset(); photos = []; if (plist) drawList(); form.hidden = false; done.hidden = true; say('', '');
      form.querySelector('input:not([type="hidden"]):not([tabindex="-1"])').focus();
    });
  }
})();

/* v24: road writing for the three doors — demo D4e (demo-kartochki/_src/D4e.js = RW_CFG + rw-core.js) */
window.RW_CFG={rows:[[9.85,0,-3.1,3.1,true,{mul:1.13}],[0,0,-3.1,3.1,false],[0,0,-3.1,3.1,false,{mul:1.12}]],chain:.3,headFog:22,uniform:620,base:{fl:30,fn:13,fg:17,pic:34,gap:10,padX:28,padT:9,padB:18,stop:8},tall:1.08};
/* Road writing core (D3–D5): project blocks of road writing onto the hero's road with the scene's own camera
   (same maths as hero-fog.js: horizon .3h, vanishing x .66w, camera height from a 3.5 m half-road, F = .8w, slight bend).
   Config comes from window.RW_CFG. Emits 'rw:layout' on the hero with the geometry for effects. */
(function(){
  var C=window.RW_CFG||{}, hero=document.querySelector('.hero'), box=document.querySelector('.hgates--onroad'); if(!hero||!box)return;
  var LAND=matchMedia('(orientation:landscape) and (min-width:640px)');
  var ROWS=C.rows, BASE=C.base||{fl:28,fn:16,fg:16.5,pic:56,gap:16,padX:12,padT:2,padB:14,stop:8};
  function solve(A,b){var n=b.length,i,j,k;for(i=0;i<n;i++){var p=i;for(j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;
    var t=A[i];A[i]=A[p];A[p]=t;t=b[i];b[i]=b[p];b[p]=t;for(j=i+1;j<n;j++){var f=A[j][i]/A[i][i];for(k=i;k<n;k++)A[j][k]-=f*A[i][k];b[j]-=f*b[i];}}
    var x=new Array(n);for(i=n-1;i>=0;i--){var s=b[i];for(k=i+1;k<n;k++)s-=A[i][k]*x[k];x[i]=s/A[i][i];}return x;}
  function homo(w,h,q){var s=[[0,0],[w,0],[w,h],[0,h]],A=[],b=[];
    for(var i=0;i<4;i++){var x=s[i][0],y=s[i][1],u=q[i][0],v=q[i][1];
      A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v);}
    var m=solve(A,b);
    return 'matrix3d('+[m[0],m[3],0,m[6],m[1],m[4],0,m[7],0,0,1,0,m[2],m[5],0,1].map(function(v){return v.toFixed(8);}).join(',')+')';}
  var fitS=null, placed=0, plT=0;
  /* v48c: while the overture flies, the page does not re-lay its road writing (each pass is a forced layout that froze the flight
     on slower devices); the first layout runs at once, the rest is coalesced into one pass when the overture is done */
  function kBusy(){var k=window.__kload2,s=k&&k.state;return s==='wait'||s==='prep'||s==='run';}
  function place(){ if(placed&&kBusy()){ if(!plT)plT=setInterval(function(){if(!kBusy()){clearInterval(plT);plT=0;place0();}},100); return; } placed=1; place0(); }
  window.__kahFlushPlace=function(){ if(plT){clearInterval(plT);plT=0;} if(!placed){placed=1;} place0(); };   /* v48d: the plate asks for the final layout first, so it paints once */
  function place0(){
    var w=hero.clientWidth, wide=w>=1000||(LAND.matches&&KVH()>=560), tall=!wide;   /* v28: a phone on its side gets the stage too — doors stay big */
    /* v28: the doors lie on the road on EVERY screen. A tall screen (phone, upright tablet) gets its own stage under the
       headline — the box itself, in the flow (CSS .is-road--tall) — with the road's vanishing point centred; the same
       perspective, the same uniform blocks. The hero scene reads the same stage, so its road and the doors coincide. */
    box.classList.add('is-road'); box.classList.toggle('is-road--tall',tall); var rows=box.querySelectorAll('.rw');
    var TXT=hero.querySelectorAll('.hero__in>:not(.hgates)');
    [].forEach.call(TXT,function(el){el.style.maxWidth='';});
    var h, hy, vx, camH, F;
    function P(X,z){var s=F/z;return [vx+(X+.00018*z*z)*s, hy+camH*s];}
    function cam(){
      if(tall){var S=box.clientHeight, ox=box.getBoundingClientRect().left-hero.getBoundingClientRect().left;
        /* v29: the vanishing point sits ABOVE the stage, hidden behind the headline: the road enters the stage already
           wide, so every door is wide and easy to tap, and no empty fog stands between the headline and the doors */
        var lsc=innerWidth>KVH()*1.2;   /* a landscape phone: too short for a horizon — the road enters from above, doors stay big */
        h=S; hy=lsc?-1.1*S:(C.tallHz||Math.round(14+(C.headFog||22)+((box.querySelector('.gates__h')||{}).offsetHeight||16)/2));   /* v37: lines stand just above the horizon */   /* room for «Kuidas saame aidata?» in the fog above the horizon */ vx=w/2-ox; F=.8*w; camH=Math.max(1.2,Math.min(60,3.5*(h-hy)/((lsc?.5:(C.tallHalf||.61))*w))); box.dataset.hy=hy.toFixed(1); return;}
      h=hero.clientHeight; hy=window.__kahHz(hero,h); vx=w*.66; camH=Math.max(1.2,Math.min(6,3.5*(h-hy)/(.3*w))); F=.8*w;}
    hero.classList.toggle('hero--roadtall',tall);
    if(tall){box.style.left='';box.style.top='';
      /* the stage fills the first screen from under the headline down to the call bar */
      var cb0=document.querySelector('.callbar'), cbh0=0;
      if(cb0&&getComputedStyle(cb0).display!=='none'&&getComputedStyle(cb0).position==='fixed')cbh0=cb0.getBoundingClientRect().height;
      var top0=box.getBoundingClientRect().top+(window.scrollY||0);
      var low=Math.max(220,Math.min(300,KVH()-75-cbh0-(C.foldGap||18)));
      if(fitS){box.style.height=fitS+'px';} else   /* a short screen: the whole stage fits between the bars when scrolled to */
      box.style.height=Math.round(Math.max(low,Math.min(w*(C.tallK||1.0),KVH()-top0-cbh0-(C.foldGap||18))))+'px';}
    else box.style.height='';
    /* v27: no hero text on the road. Each text block must end before the road's left side line at the height of its
       lowest line (outer edge X = -3.14 m plus a margin); a block that would reach it is narrowed and wraps.
       Narrowing can make the hero taller, which moves the road, so repeat until the hero height holds. */
    for(var pass=0;pass<(tall?0:4);pass++){
      cam(); var hr0=hero.getBoundingClientRect(), h0=h;
      [].forEach.call(TXT,function(el){
        for(var k=0;k<4;k++){var rg=document.createRange();rg.selectNodeContents(el);var tr=rg.getBoundingClientRect(),er=el.getBoundingClientRect();
          var y=tr.bottom-hr0.top; if(y<=hy+2)break;
          var lim=P(-3.14,camH*F/(y-hy))[0]-(C.clear||24)+hr0.left; if(tr.right<=lim)break;
          el.style.maxWidth=Math.max(160,Math.floor(lim-er.left))+'px';}
      });
      if(hero.clientHeight===h0)break;
    }
    cam();
    var hr=hero.getBoundingClientRect(), br=box.getBoundingClientRect();
    if(!tall){box.style.left=((parseFloat(box.style.left)||0)+hr.left-br.left)+'px'; box.style.top=((parseFloat(box.style.top)||0)+hr.top-br.top)+'px';}
    var quads=[];
    var zPrev=null;
    if(C.uniform){
      /* strict perspective: every block is the same design (one type scale, one width in metres) laid on the road;
         its depth is whatever its writing needs, so apparent size falls exactly with the road width */
      var UW=C.uniform, B=BASE, u, n;
      /* v24: framing for short screens — the nearest block slides further down the road (same scene, same perspective)
         until its painted stop line ends above the fold, so all three doors are seen on opening (call item 1) */
      var z0=ROWS[0][0], cb=document.querySelector('.callbar'), cbH=0;
      if(cb&&getComputedStyle(cb).display!=='none'&&getComputedStyle(cb).position==='fixed')cbH=cb.getBoundingClientRect().height;
      var foldY=KVH()-(hr.top+(window.scrollY||0))-cbH-(C.foldGap||18);   /* fold, in hero coordinates */
      var tailY=foldY-(C.tailGap||40);   /* v29: room under the nearest door — the centre line runs on after the doors */
      if(!tall&&innerWidth>=1000&&KVH()>=560&&tailY-hy>40)z0=Math.min(C.zMax||16,Math.max(z0,camH*F/(tailY-hy)));
      if(tall)z0=camH*F/(h-hy-Math.max(44,h*.14)); box.dataset.z0=z0.toFixed(3);   /* v29: the nearest block ends above the stage's bottom: the centre line runs on below it */
      /* the two far blocks keep their action line readable when the road is framed further away */
      var kFar=tall?(C.tallFar||1.55):Math.min(1.3,z0/ROWS[0][0]);   /* v28: on a tall stage the far doors' lines stay readable */
      var kT=tall?Math.max(1,Math.min(1.2,360/(h-hy))):1;   /* v28: a short stage lifts the far doors' titles as well */
      function mulOf(i,k){return ((ROWS[i][5]&&ROWS[i][5].mul)||1)*(i&&(k==='fg'||k==='fn')?kFar:1)*(i&&(k==='fl'||k==='pic')?kT:1);}
      function setAll(u){[].forEach.call(rows,function(r,i){r.style.width=UW+'px';r.style.height='auto';r.style.transform='none';
        for(var k in B)r.style.setProperty('--'+k,(B[k]*u*(k==='padX'?1:mulOf(i,k))).toFixed(2)+'px');});}
      [].forEach.call(rows,function(r,i){r.classList.toggle('rw--short',!ROWS[i][4]);});
      /* v48r (founder 11.12: «сократи зависание в начале»): the same first fitting step of 3·0.97ⁿ, found by halving (≈7 layouts, not up to 80) */
      function fits(u){setAll(u); var ok=true;
        [].forEach.call(rows,function(r){if(!ok)return;var bb=r.querySelector('.rw__b'),rb=r.getBoundingClientRect(),bq=bb.getBoundingClientRect();
          if(bq.left<rb.left-1||bq.right>rb.right+1)ok=false;
          [].forEach.call(bb.children,function(c){if(c.getBoundingClientRect().width>rb.width-2*B.padX*u+1)ok=false;});
          [].forEach.call(bb.children,function(c){if(getComputedStyle(c).position==='absolute')return;if(c.scrollWidth>c.clientWidth+1||c.offsetWidth>bb.clientWidth+1)ok=false;});});
        return ok;}
      var nlo=0,nhi=79; if(fits(3))nhi=0; else { while(nlo<nhi-1){var nm=(nlo+nhi)>>1; if(fits(3*Math.pow(.97,nm)))nhi=nm; else nlo=nm;} }
      u=3*Math.pow(.97,nhi); setAll(u);
      var nearW=null;
      [].forEach.call(rows,function(r,i){
        var R=ROWS[i], X1=R[2], X2=R[3], z1=(i&&zPrev!=null)?zPrev+(C.chain||0):z0;
        var bb=r.querySelector('.rw__b'), pic=r.querySelector('.rw__pic'), ph=pic&&pic.offsetParent?pic.offsetHeight:0;
        var mu=mulOf(i), need=Math.max(bb.offsetHeight,ph)+(B.padT+B.padB)*u*mu, z2=z1+2, q, topW, botW, H, k;
        for(k=0;k<40;k++){q=[P(X1,z2),P(X2,z2),P(X2,z1),P(X1,z1)]; topW=q[1][0]-q[0][0]; botW=q[2][0]-q[3][0];
          H=(q[3][1]-q[0][1])*UW/((topW+botW)/2)*(C.tall||1.08); if(Math.abs(H-need)<.5)break; z2=z1+(z2-z1)*need/H;}
        r.style.height=need+'px'; r.style.transform=homo(UW,need,q); quads.push(q); zPrev=z2;
        var avg=(topW+botW)/2, sc=avg/UW; if(nearW==null)nearW=avg;
        r.dataset.z=z1.toFixed(2)+'-'+z2.toFixed(2); r.dataset.roadW=Math.round(avg); r.dataset.scale=(avg/nearW).toFixed(3);
        r.dataset.apparentTitle=(B.fl*u*mu*sc).toFixed(1); r.dataset.apparentGo=(B.fg*u*mu*sc).toFixed(1); r.dataset.apparentNote=(B.fn*u*mu*sc).toFixed(1);
      });
    } else
    [].forEach.call(rows,function(r,i){
      var R=ROWS[i], z1=R[0], z2=R[1], X1=R[2], X2=R[3];
      if(C.chain!=null&&zPrev!=null){z2=zPrev+C.chain+(z2-z1); z1=zPrev+C.chain;}
      r.classList.toggle('rw--short',!R[4]);
      var B={},k0;for(k0 in BASE)B[k0]=BASE[k0];if(R[5])for(k0 in R[5])B[k0]=R[5][k0];
      function setU(u){for(var k in B)r.style.setProperty('--'+k,(B[k]*u).toFixed(1)+'px');}
      var n, bb=r.querySelector('.rw__b'), pic=r.querySelector('.rw__pic'), q,topW,botW,W,H,u,need;
      function content(){var ph=pic&&pic.offsetParent?pic.offsetHeight:0;return Math.max(bb.offsetHeight,ph);}
      for(var pass=0;pass<(C.chain!=null?7:1);pass++){
        q=[P(X1,z2),P(X2,z2),P(X2,z1),P(X1,z1)];
        topW=q[1][0]-q[0][0]; botW=q[2][0]-q[3][0]; var ht=q[3][1]-q[0][1];
        W=Math.round(botW); H=Math.round(ht*botW/((topW+botW)/2)*(C.tall||1.08));
        r.style.width=W+'px'; r.style.height=H+'px'; r.style.transform='none';
        for(u=Math.min(W/300,H/60),n=0;n<60;n++,u*=.97){setU(u); var fit=content()+(B.padT+B.padB+2)*u<=H&&bb.scrollWidth<=bb.clientWidth+1;
          [].forEach.call(bb.children,function(c){if(getComputedStyle(c).position==='absolute')return;if(c.scrollWidth>c.clientWidth+1||c.offsetWidth>bb.clientWidth+1)fit=false;});
          var rb=r.getBoundingClientRect(), bq=bb.getBoundingClientRect(); if(bq.left<rb.left-1||bq.right>rb.right+1)fit=false;
          if(fit)break;}
        need=content()+(B.padT+B.padB)*u;
        if(C.chain==null||need>H*.97)break;
        z2=z1+(z2-z1)*Math.max(i?.85:.5,need/H);   /* the block hugs its writing: the same rhythm above and below in every block */
      }
      quads.push(q); zPrev=z2;
      r.style.transform=homo(W,H,q);
      r.dataset.apparentNote=(B.fn*u*(topW+botW)/2/W).toFixed(1);
      r.dataset.apparentGo=(B.fg*u*(topW+botW)/2/W).toFixed(1);
      r.dataset.apparentTitle=(B.fl*u*(topW+botW)/2/W).toFixed(1);
      r.dataset.z=z1.toFixed(2)+'-'+z2.toFixed(2);
    });
    var far=quads[quads.length-1], hd=box.querySelector('.gates__h');
    if(C.headFog){hd.classList.add('is-fog'); var vp=[vx,0]; hd.style.left=(vp[0]-hd.offsetWidth/2)+'px'; hd.style.top=(hy-(C.headFog)-hd.offsetHeight/2)+'px';
      if(!tall){var ebq=hero.querySelector('.hero__eyebrow'); if(ebq){var erq=ebq.getBoundingClientRect(), brq=box.getBoundingClientRect(); hd.style.top=(erq.top+erq.height/2-brq.top-hd.offsetHeight/2)+'px';}}}   /* v29e: on a wide screen the question stands level with the company line */
    else{hd.style.left=(far[0][0]+(C.headDx||40))+'px'; hd.style.top=(far[0][1]-30)+'px';}
    var zN=F*camH/(h-hy)*1.01;
    /* textured road planes (asphalt, patches, puddles): metres -> px at 100 px/m, perspective-correct */
    [].forEach.call(box.querySelectorAll('.rw-plane'),function(el){var a=el.getAttribute('data-q').split(',').map(Number),
      z1=a[0]||zN, z2=a[1], X1=a[2], X2=a[3], W=Math.round((X2-X1)*100), H=Math.round((z2-z1)*100);
      el.style.width=W+'px'; el.style.height=H+'px'; el.style.transform=homo(W,H,[P(X1,z2),P(X2,z2),P(X2,z1),P(X1,z1)]);});
    function band(X0,X1,za,zb){var a=[],b=[],z,st=Math.min(.5,(zb-za)/4);for(z=za;z<zb+st*.5;z+=st){a.push(P(X0,Math.min(z,zb)));b.unshift(P(X1,Math.min(z,zb)));}
      return 'M'+a.concat(b).map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}).join('L')+'Z';}
    [].forEach.call(box.querySelectorAll('svg[data-road]'),function(svg){svg.setAttribute('width',w);svg.setAttribute('height',h);
      [].forEach.call(svg.querySelectorAll('[data-band]'),function(p){var a=p.getAttribute('data-band').split(',').map(Number);
        if(p.classList.contains('rw__wet'))a[0]=-3.27,a[1]=3.27;   /* v29: the lit asphalt reaches the painted side lines */
        p.setAttribute('d',band(a[0],a[1],a[2]||zN,a[3]||34));});});
    box.dataset.zf=(zPrev||0).toFixed(3);   /* v29: the door group's far edge: no centre line under the doors */
    if(tall&&!fitS&&hy<0){   /* the stage hugs the doors: the far door's top sits just under the stage's top edge */
      var far0=quads[quads.length-1], topY=Math.min(far0[0][1],far0[1][1]), S0=box.clientHeight, gapT=C.tallTop||10;
      if(topY>gapT+4){fitS=Math.max(200,Math.round(S0-(topY-gapT))); place0(); fitS=null; return;}
    }
    hero.dispatchEvent(new CustomEvent('rw:layout',{detail:{P:P,w:w,h:h,hy:hy,vx:vx,camH:camH,F:F,zN:zN,quads:quads,rows:ROWS,box:box}}));
  }
  place(); addEventListener('resize',place); addEventListener('load',place); setTimeout(place,400); if(document.fonts)document.fonts.ready.then(place);
})();



/* ── v13 first screen: an empty road dissolving into a living fog (generated by tools/hero_b.py, mode B1b) ── */
window.__heroFog=function(){
  var d=document, MODE='B1b', B2=MODE==='B2';
  /* B1a / B1b: the same plate pushed far into the dark, with a living fog (dim = veil over the plate, fm = fog strength) */
  var V={B1a:{dim:.8,fm:.7,live:1},B1b:{dim:.64,fm:.5,live:1,flow:1,empty:1}}[MODE]||{dim:0,fm:1,live:0};
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* ── deterministic noise ── */
  var seed;
  function rnd(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646;}
  function reseed(s){seed=s;}
  reseed(B2?911:577);
  var perm=new Uint8Array(512), val=new Float32Array(256), i;
  for(i=0;i<256;i++){perm[i]=i;val[i]=rnd();}
  for(i=255;i>0;i--){var j=(rnd()*(i+1))|0,t=perm[i];perm[i]=perm[j];perm[j]=t;}
  for(i=0;i<256;i++)perm[256+i]=perm[i];
  function vn(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;xi&=255;yi&=255;var x1=(xi+1)&255,y1=(yi+1)&255;
    var a=val[perm[perm[xi]+yi]],b=val[perm[perm[x1]+yi]],c=val[perm[perm[xi]+y1]],e=val[perm[perm[x1]+y1]];
    var u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return a+(b-a)*u+(c-a)*v+(a-b-c+e)*u*v;}
  function fbm(x,y,o){var s=0,a=.5,n=0;for(var k=0;k<o;k++){s+=a*vn(x,y);n+=a;x=x*2.03+17.3;y=y*2.03+9.1;a*=.5;}return s/n;}
  function cl(v){return v<0?0:v>1?1:v;}
  function ss(a,b,v){v=cl((v-a)/(b-a));return v*v*(3-2*v);}
  function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
  function css(c,a){return 'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+(a==null?1:a)+')';}

  /* palettes: B1 neutral cold, B2 purple shadows with an amber haze low on the horizon (diffuse, no source) */
  var C = B2 ? {
      skyTop:[24,16,32], skyHz:[112,92,122], warm:[172,118,86], fogNear:[58,44,70], asph:[25,21,29], gravel:[36,31,37],
      grass:[22,18,25], floor:[12,9,16], ditch:[10,8,14], mark:[200,188,172], tree:[10,7,14], post:[150,140,150],
      fogA:[132,114,152], fogB:[168,128,118], dens:.026, half:3.4
    } : {
      skyTop:[30,34,40], skyHz:[118,128,138], warm:[118,128,138], fogNear:[60,68,77], asph:[28,30,33], gravel:[40,41,40],
      grass:[24,28,25], floor:[15,17,16], ditch:[11,13,13], mark:[182,186,188], tree:[14,17,18], post:[170,174,176],
      fogA:[150,160,172], fogB:[150,160,172], dens:.03, half:3.5
    };

  var hero=d.querySelector('.hero'); if(!hero||!hero.querySelector('.scene'))return;
  var cam=hero.querySelector('.scene__cam'), base=hero.querySelector('.base');
  var fogs=[].slice.call(hero.querySelectorAll('.fogl'));

  /* film grain: a static alpha-noise tile, normal blending (cheap to composite over the moving fog) */
  var gc;try{gc=d.createElement('canvas');gc.width=gc.height=192;var gx=gc.getContext('2d'),gd=gx.createImageData(192,192);
    for(i=0;i<gd.data.length;i+=4){var r=rnd()+rnd()-1,wv=r>0?255:0;gd.data[i]=gd.data[i+1]=gd.data[i+2]=wv;gd.data[i+3]=Math.min(255,Math.abs(r)*(B2?44:34));}
    gx.putImageData(gd,0,0);}catch(e){gc=null;}

  var LAND=matchMedia('(orientation:landscape) and (min-width:640px)');
  function layout(){
    var hb=hero.getBoundingClientRect(), w=hero.clientWidth, h=hero.clientHeight;
    var q=function(s){var r=hero.querySelector(s).getBoundingClientRect();return {t:r.top-hb.top,b:r.bottom-hb.top};};
    var eb=q('.hero__eyebrow'), mk=hero.querySelector('.signature__mk')?q('.signature__mk'):{t:Math.max(75,eb.t-40),b:eb.t-8};  /* v21: no logo in the hero */
    var narrow=w<1000&&!(LAND.matches&&KVH()>=560), L={w:w,h:h,narrow:narrow};   /* v21: a landscape phone gets the wide scene (doors on the right) */
    var bx=hero.querySelector('.hgates--onroad.is-road--tall'), RC=window.RW_CFG||{};
    if(narrow&&bx&&bx.clientHeight>100){      /* v28: the doors' stage under the headline (rw-core, tall screens) */
      var st=bx.getBoundingClientRect().top-hb.top, S=bx.clientHeight;
      L.hy=st+(+bx.dataset.hy||-(RC.tallVp||1.1)*S); L.yb=st+S; L.vx=w/2; L.halfFrac=innerWidth>KVH()*1.2?.5:(RC.tallHalf||.61); L.F=.8*w; L.z0=+bx.dataset.z0||0; L.zf=+bx.dataset.zf||0;
      L.fadeA=L.yb-S*.04; L.fadeB=Math.min(h,L.yb+90); hero.style.setProperty('--stTop',st+'px');
    } else if(narrow){
      L.hy=75+(mk.t-75)*(B2?.5:.4);                // horizon in the band above the logo
      L.fadeA=mk.t+(mk.b-mk.t)*.15; L.fadeB=eb.t-8;  // fully gone before the first line of text
      L.yb=L.fadeB; L.vx=w*(B2?.6:.54);
      L.halfFrac=B2?.62:.52;
    } else {
      var bw=hero.querySelector('.hgates--onroad.is-road'); if(bw){L.z0=+bw.dataset.z0||0; L.zf=+bw.dataset.zf||0;}
      L.hy=B2?Math.max(150,h*.34):window.__kahHz(hero,h); L.fadeA=h*.9; L.fadeB=h*.995;   /* v29: the road stays lit down past the nearest door */ L.yb=h; L.vx=w*(B2?.7:.66);
      L.halfFrac=B2?.36:.3;
    }
    L.H=Math.min(h,Math.ceil(L.fadeB+4));
    return L;
  }

  /* objects on the roadside: spruces, bare birches, delineator posts, wooden poles with wires */
  function spruce(){                       // Nordic spruce: narrow, many drooping ragged tiers with needle tufts
    var n=30+(rnd()*18|0), w0=.14+rnd()*.07, st=.93/n, k, j;
    function side(sg){var o=[];for(k=0;k<n;k++){var t=k/n, y=.06+.93*t;
      var e=w0*Math.pow(1-t,1.08)*(.6+.8*rnd())+.004; if(rnd()<.12)e*=.4;
      var yb=y+st*.5, yt=y-e*.34;                                  // branch root and drooping tip
      o.push([sg*e*.45,yb]);
      for(j=1;j<5;j++){var f=j/5; o.push([sg*e*(.45+.55*f),yb+(yt-yb)*f+(rnd()-.4)*e*.09]);}
      o.push([sg*e,yt]);
      for(j=1;j<3;j++){var f2=j/3; o.push([sg*e*(1-.3*f2),yt+(e*.16)*f2+(rnd()-.5)*e*.07]);}}
      return o;}
    var L=side(-1), R=side(1).reverse(), tw=.01+rnd()*.005;
    return [[-tw,0],[-tw,.06]].concat(L,[[-.003,.985],[0,1],[.003,.985]],R,[[tw,.06],[tw,0]]);}
  function birch(){var segs=[];
    (function br(x,y,a,len,wd,dp){var x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;segs.push([x,y,x2,y2,wd]);
      if(dp<=0)return;var n=dp>3?2:3;for(var k=0;k<n;k++)br(x2,y2,a+(rnd()-.5)*1.3+(k-(n-1)/2)*.35,len*(.62+.2*rnd()),wd*.62,dp-1);})
      (0,0,Math.PI/2+(rnd()-.5)*.12,.34,.022,5);
    return segs;}

  function build(L,P){
    reseed(B2?4242:1313);
    var o=[], z, side, X, edge;
    for(side=-1;side<=1;side+=2){
      edge = B2 ? 7.8 : (side<0 ? 15 : 11.5);                           // B1: open field left, forest right
      for(z=B2?11:8;z<190;z+=B2?1.1+rnd()*1.6:1.6+rnd()*2.6){
        var rows=B2?3:(side<0?1:3);
        for(var r=0;r<rows;r++){
          if(!B2&&side<0&&rnd()<.55)continue;
          X=side*(edge+r*5.5+rnd()*6);
          var dec=rnd()<(B2?.08:(side<0?.6:.2));
          o.push({z:z+rnd()*1.5,X:X,k:dec?'b':'s',h:dec?9+rnd()*7:(B2?14:11)+rnd()*(B2?12:9),g:dec?birch():spruce()});
        }
      }
      for(z=14+(side>0?0:25);z<190;z+=50)o.push({z:z,X:side*(P.half+1.7),k:'p'});   // delineators every 50 m
    }
    if(!B2)for(z=9;z<260;z+=48)o.push({z:z,X:8.6,k:'w',h:9});                      // power line on the right
    o.sort(function(a,b){return b.z-a.z;});
    return o;
  }

  /* ── flowing fog (B1b): periodic multi-octave noise sheets that stream across the road without a seam,
        plus a pair of sheets that keep coming towards the camera (cross-faded, constant total density) ── */
  function vnP(x,y,P){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
    var x0=((xi%P)+P)%P, x1=(x0+1)%P; x0&=255; x1&=255; yi&=255; var y1=(yi+1)&255;
    var a=val[perm[perm[x0]+yi]],b=val[perm[perm[x1]+yi]],c=val[perm[perm[x0]+y1]],e=val[perm[perm[x1]+y1]];
    var u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return a+(b-a)*u+(c-a)*v+(a-b-c+e)*u*v;}
  function fbmP(x,y,o,P){var s=0,a=.5,n=0;for(var k=0;k<o;k++){s+=a*(P?vnP(x,y,P):vn(x,y));n+=a;x=x*2+(P?P*3:17.3);y=y*2.03+9.1;if(P)P*=2;a*=.5;}return s/n;}
  var FLOW=[];
  function genSheet(cv,RW,RH,o){
    cv.width=RW; cv.height=RH; var fx=cv.getContext('2d'), im=fx.createImageData(RW,RH), D=im.data, den=new Float32Array(RW*(RH+2)), xx, yy;
    for(yy=0;yy<RH+2;yy++)for(xx=0;xx<RW;xx++){var u=xx/o.cell, v=(yy-1)/o.cellY+o.off, P=o.P||0;
      var wx=fbmP(u*.5,v*.5+3.7,3,P?P/2:0)*1.4, wy=fbmP(u*.5+(P?0:5.2),v*.5+1.3,3,P?P/2:0)*.9;
      den[yy*RW+xx]=fbmP(u+(P?0:wx),v+wy+(P?wx*.6:0),5,P);}
    for(yy=0;yy<RH;yy++){var vy=yy/(RH-1);
      for(xx=0;xx<RW;xx++){var dn=den[(yy+1)*RW+xx], vv=cl(vy+(fbmP(xx/o.cell*1.7,3.1+o.off,2,o.P?o.P:0)-.5)*.4), env;
        if(o.env)env=ss(0,o.env[0],vv)*(1-ss(o.env[1],1,vv)); else{env=Math.sin(Math.PI*vv); env=env<0?0:env*env;} var a=ss(o.th,.95,dn)*env;
        var lit=1+(den[yy*RW+xx]-den[(yy+2)*RW+xx])*-6; lit=lit<.68?.68:lit>1.3?1.3:lit;
        var k=(yy*RW+xx)*4; D[k]=Math.min(255,o.col[0]*lit); D[k+1]=Math.min(255,o.col[1]*lit); D[k+2]=Math.min(255,o.col[2]*lit); D[k+3]=Math.min(255,a*o.a*255);}}
    fx.putImageData(im,0,0);
  }
  function flowFog(L,w,hy,vx,span,P){
    FLOW=[]; var narrow=L.narrow, k=Math.max(.6,Math.min(1,w/1280)), Pw=Math.round(w), res=Math.max(110,Math.min(230,Math.round(w/5.5)));
    var col=P.fogA;
    // 1: far band at the horizon (narrow screens only) · 2: the main sheet streaming across the road
    var bands=[{n:0,y:hy-span*.36,h:span*.62,cells:3,th:.36,a:.5,speed:9*k,on:narrow},
               {n:1,y:hy-span*.12,h:span*.7, cells:4,th:.4, a:.62,speed:21*k,on:true}];
    bands.forEach(function(b){var cv=fogs[b.n]; if(!b.on){cv.style.display='none';return;} cv.style.display='';
      var RW=res*2, FH=Math.max(40,Math.round(b.h)), RH=Math.max(24,Math.round(RW*FH/(Pw*2)*1.6));
      genSheet(cv,RW,RH,{P:b.cells,cell:res/b.cells,cellY:RH/1.5,off:b.n*41.7,th:b.th,a:b.a*V.fm*1.25,col:col});
      cv.style.width=(Pw*2)+'px'; cv.style.height=FH+'px'; cv.style.transformOrigin='0 0';
      cv.style.transform='translate3d(0px,'+b.y+'px,0)';
      FLOW.push({el:cv,kind:'stream',y:b.y,Pw:Pw,dur:Pw/b.speed});});
    // 5 (v37, founder 09.12): high fog on tall screens — the frame reaches the top bar, no second horizon
    var hb=fogs[4]; if(!hb&&cam){hb=d.createElement('canvas'); hb.className='fogl fogl--5'; cam.appendChild(hb); fogs.push(hb);}
    if(hb){ if(!narrow){hb.style.display='none';} else { hb.style.display='';
      var y5=-24, FH5=Math.max(60,Math.round(hy-span*.36+span*.5-y5)), RW5=res*2, RH5=Math.max(24,Math.round(RW5*FH5/(Pw*2)*1.6));
      genSheet(hb,RW5,RH5,{P:3,cell:res/3,cellY:RH5/1.5,off:7.3,th:.38,a:.42*V.fm*1.25,col:col,env:[.06,.5]});
      hb.style.width=(Pw*2)+'px'; hb.style.height=FH5+'px'; hb.style.transformOrigin='0 0'; hb.style.transform='translate3d(0px,'+y5+'px,0)';
      FLOW.push({el:hb,kind:'stream',y:y5,Pw:Pw,dur:Pw/(6*k)}); } }
    // 3+4: sheets drifting towards the camera from the vanishing point, cross-faded so density stays constant
    var y0=hy-span*.3, FH2=Math.round(span*1.1), FW2=Math.round(w*1.3), x0=-w*.15;
    [2,3].forEach(function(n,i){var cv=fogs[n]; cv.style.display='';
      var RW=Math.max(140,Math.min(300,Math.round(FW2/5))), RH=Math.max(30,Math.round(RW*FH2/FW2*1.4));
      genSheet(cv,RW,RH,{P:0,cell:RW/4.2,cellY:RH/2.2,off:90+i*57.3,th:.42,a:.55*V.fm*1.25,col:col});
      cv.style.width=FW2+'px'; cv.style.height=FH2+'px'; cv.style.transformOrigin=(vx-x0)+'px '+(hy-y0)+'px';
      cv.style.transform='translate3d('+x0+'px,'+y0+'px,0)'; cv.style.opacity=reduce?'.5':(i?'0':'1');
      FLOW.push({el:cv,kind:'approach',x:x0,y:y0,i:i,drift:-14*k});});
  }
  function paint(){
    var L=layout(); if(!L.w)return;
    var w=L.w, H=L.H, hy=L.hy, vx=L.vx, P=C;
    hero.style.setProperty('--fadeA',L.fadeA+'px'); hero.style.setProperty('--fadeB',L.fadeB+'px');
    hero.style.setProperty('--vxp',vx+'px'); hero.style.setProperty('--hyp',hy+'px');
    // camera: the road's half-width at the bottom of the scene sets the camera height (perspective stays physical)
    var camH=Math.max(1.2,Math.min(L.F?60:6,P.half*(L.yb-hy)/(L.halfFrac*w)));   /* v28: a tall stage looks down more steeply */
    var F=L.F||.8*Math.max(w,L.narrow?H*.8:w);
    var bend=B2?function(z){return z>10?-.0042*(z-10)*(z-10):0;}:function(z){return .00018*z*z;};
    var span=Math.max(40,L.yb-hy), dens=P.dens;
    var SKX=B2?1.5:1.25; function skyAt(y){return mix(P.skyTop,P.skyHz,Math.pow(cl(y/hy),SKX));}
    function fogAt(y){return y<=hy?P.skyHz:mix(P.skyHz,P.fogNear,cl((y-hy)/span*1.25));}

    var dpr=Math.min(devicePixelRatio||1,1.5), W=Math.round(w*dpr), HH=Math.round(H*dpr);
    base.width=W; base.height=HH; base.style.width=w+'px'; base.style.height=H+'px';
    var x=base.getContext('2d');
    var hyD=hy*dpr, vxD=vx*dpr, FD=F*dpr;
    var dP=L.z0*.32;   /* v29: a tall stage shows little depth: the same worn dash, its rhythm fitted so it shows before and after the doors */

    /* 1 ─ sky: diffuse, low cloud deck, the fog glows coldly at the horizon */
    var img=x.createImageData(W,HH), D=img.data, px, py, k;
    for(py=0;py<Math.min(HH,Math.ceil(hyD)+1);py++){
      var t=Math.pow(cl(py/hyD),SKX);
      for(px=0;px<W;px++){
        var cn=fbm(px/W*2.4+3,py/hyD*1.1,4), bnd=.86+.28*cn*(.3+t);
        var c=mix(P.skyTop,P.skyHz,t);
        if(B2){var wg=Math.exp(-Math.pow((hyD-py)/(hyD*.3),2))*Math.exp(-Math.pow((px-vxD+W*.18)/(W*.55),2));c=mix(c,P.warm,wg*.62);}
        k=(py*W+px)*4; D[k]=c[0]*bnd; D[k+1]=c[1]*bnd; D[k+2]=c[2]*bnd; D[k+3]=255;
      }
    }

    /* 2 ─ roadside objects, far → near, in depth bins blurred by distance; a copy feeds the wet reflections */
    var objs=V.empty?[]:build(L,P);              // B1b: nothing but the road and flat ground — emptiness
    var bins=[[100,1e9,2.4],[55,100,1.5],[28,55,.8],[0,28,.25]];
    function drawObjs(ctx,lo,hi){
      for(var n=0;n<objs.length;n++){var ob=objs[n]; if(ob.z<lo||ob.z>=hi)continue;
        var s=FD/ob.z, x0=vxD+(ob.X+bend(ob.z))*s, y0=hyD+camH*s, ft=1-Math.exp(-ob.z*dens*.8);
        var fc=fogAt(y0/dpr);
        if(ob.k==='s'||ob.k==='b'){
          var hp=ob.h*s; if(x0+hp*.45<0||x0-hp*.45>W||y0-hp>HH)continue;
          var yt=y0-hp, gr=ctx.createLinearGradient(0,yt,0,y0), fz=ft*.97;
          gr.addColorStop(0,css(mix(P.tree,skyAt(Math.max(0,yt)/dpr),fz)));
          if(yt<hyD){var th=(hyD-yt)/hp; gr.addColorStop(Math.max(0,Math.min(1,th*.5)),css(mix(P.tree,skyAt(Math.max(0,(yt+hyD)/2)/dpr),fz)));
            gr.addColorStop(Math.max(0,Math.min(1,th)),css(mix(P.tree,P.skyHz,fz)));}
          gr.addColorStop(1,css(mix(P.tree,fc,ft+(1-ft)*(B2?.14:.2))));
          if(ob.k==='s'){ctx.fillStyle=gr;ctx.beginPath();var g=ob.g;ctx.moveTo(x0+g[0][0]*hp,y0-g[0][1]*hp);
            for(var q=1;q<g.length;q++)ctx.lineTo(x0+g[q][0]*hp,y0-g[q][1]*hp);ctx.closePath();ctx.fill();}
          else{ctx.strokeStyle=gr;ctx.lineCap='round';var sg=ob.g;
            for(var q2=0;q2<sg.length;q2++){var e=sg[q2];ctx.lineWidth=Math.max(.35,e[4]*hp);ctx.beginPath();
              ctx.moveTo(x0+e[0]*hp,y0-e[1]*hp);ctx.lineTo(x0+e[2]*hp,y0-e[3]*hp);ctx.stroke();}}
        } else if(ob.k==='p'){
          var ph=1.05*s,pw=Math.max(.6,.11*s); if(ph<1)continue;
          ctx.fillStyle=css(mix(P.post,fc,ft)); ctx.fillRect(x0-pw/2,y0-ph,pw,ph);
          ctx.fillStyle=css(mix([20,20,22],fc,ft)); ctx.fillRect(x0-pw/2,y0-ph,pw,ph*.2);
        } else if(ob.k==='w'){
          var wh=ob.h*s, ww=Math.max(.7,.24*s), wc=mix(P.tree,fc,ft*.88);
          ctx.fillStyle=css(wc); ctx.fillRect(x0-ww/2,y0-wh,ww,wh);
          ctx.fillRect(x0-.9*s,y0-wh+.45*s,1.8*s,Math.max(.6,.12*s));
          // three wires sagging to the next pole
          var z2=ob.z+48, s2=FD/z2, x2=vxD+(ob.X+bend(z2))*s2, zm=ob.z+24, sm=FD/zm, xm=vxD+(ob.X+bend(zm))*sm;
          var wg=ctx.createLinearGradient(x0,0,x2,0); wg.addColorStop(0,css(mix(P.tree,fc,ft*.9),.9)); wg.addColorStop(1,css(fogAt(hy),0));ctx.strokeStyle=wg; ctx.lineWidth=Math.max(.45,.025*s);
          for(var a=-1;a<=1;a++){var y1=hyD+(camH-ob.h+.5)*s, y2=hyD+(camH-ob.h+.5)*s2, ym=hyD+(camH-ob.h+.5+.7)*sm;
            var o1=a*.8*s,o2=a*.8*s2,om=a*.8*sm;
            ctx.beginPath();ctx.moveTo(x0+o1,y1);ctx.quadraticCurveTo(2*(xm+om)-(x0+o1+x2+o2)/2,2*ym-(y1+y2)/2,x2+o2,y2);ctx.stroke();}
        }
      }
    }
    var refl=d.createElement('canvas'); refl.width=W; refl.height=Math.max(1,Math.ceil(hyD)+2);
    var rx=refl.getContext('2d'); rx.putImageData(img,0,0); drawObjs(rx,0,1e9);
    var R=rx.getImageData(0,0,W,refl.height).data, RH=refl.height;

    /* 3 ─ ground, per pixel: asphalt with patches, tar seams, ruts and wet sheen; worn markings; gravel; verge; ditch */
    var g0=Math.max(0,Math.floor(hyD)), lc=P.half/2;
    for(py=g0;py<HH;py++){
      var dy=py+.5-hyD; if(dy<=.5){continue;}
      var z=FD*camH/dy, fp=z/FD, ft=1-Math.exp(-z*dens), fc=fogAt(py/dpr), cz=bend(z);
      var cosI=camH/Math.sqrt(camH*camH+z*z), fres=.02+.98*Math.pow(1-cosI,5);
      var near=cl(.035/fp), edgeN=(vn(z*.07,3.3)-.5)*.3+(vn(z*.9,8.1)-.5)*.06, dash=L.z0?((((L.z0*.97-z)%dP)+dP)%dP)<dP*.25:((z+4.2)%12)<3; if(L.zf&&z>L.z0*.985&&z<L.zf+.3)dash=false;   /* v29: never under the doors */
      var aaW=Math.max(fp,1e-4), ry=Math.max(0,Math.min(RH-1,Math.round(hyD-dy*1.02))), spread=1+Math.min(14,dy*.04);
      for(px=0;px<W;px++){
        var X=(px+.5-vxD)*fp-cz, ax=X<0?-X:X, col, wet=0, rough=1, ed=L.z0?3.27:P.half+edgeN;   /* v29d: the asphalt ends exactly at the painted side lines */
        if(ax<ed){
          // asphalt
          var patch=fbm(X*.35+40,z*.1,3), tex=fp<.05?(vn(X*9,z*9)-.5)*.35*near:0, gn=(rnd()-.5)*.55*near;
          var lum=.82+.36*(patch-.5)+tex+gn;
          var seam=Math.abs(fbm(X*.7+3,z*.22+5,3)-.5); if(seam<.0045*(1+fp*25)&&fp<.08){lum*=.72;wet=Math.max(wet,.18);}
          col=[P.asph[0]*lum,P.asph[1]*lum,P.asph[2]*lum];
          var dl=Math.abs(Math.abs(X-(X<0?-lc:lc))-.85), rut=Math.exp(-(dl*dl)/.09);
          wet=Math.max(wet,ss(.44,.66,fbm(X*.3+9,z*.075,4))*.95, rut*.55);
          rough=.55+.45*(1-rut);
          // markings: edge lines + dashed centre line, worn
          var wear=ss(.32,.58,fbm(X*1.6+2,z*.35,3)), m=0; if(L.z0)wear=Math.max(wear,.95);
          /* v29 (founder 08.12): the original worn centre dash stays exactly as it was; no painted white edge lines */
          if(dash)m=Math.max(m,cl((.06-ax)/aaW+.5));
          /* v29c (founder 08.12): solid side lines, painted like the centre dash, just outside the doors' stop lines */
          m=Math.max(m,cl((.06-Math.abs(ax-3.2))/aaW+.5));
          m*=wear*(.55+.45*cl(1.2-fp*8));
          if(m>0)col=mix(col,P.mark,Math.min(1,m*(L.z0?1.25:.8)));
        } else if(false){   /* v29: no light gravel shoulder — it read as thick white stripes beside the road */
          var gl=.8+.4*fbm(X*4,z*4,2)+(rnd()-.5)*.6*near; col=[P.gravel[0]*gl,P.gravel[1]*gl,P.gravel[2]*gl];
          wet=ss(.5,.7,fbm(X*.4,z*.1+3,3))*.5; rough=1.6;
        } else {
          if(L.z0){var fl=.85+.3*fbm(X*.25+5,z*.08,3); col=[P.floor[0]*fl,P.floor[1]*fl,P.floor[2]*fl]; rough=1.6;} else {   /* v29d: plain dark ground beside the road — no shoulder, no verge bands */
          var vg=ax-ed-.9, gt=.62+.6*fbm(X*1.3+5,z*.6,3)+(rnd()-.5)*.5*near;
          col=[P.grass[0]*gt,P.grass[1]*gt,P.grass[2]*gt];
          if(vg>1.3&&vg<3.6){var dd=Math.sin((vg-1.3)/2.3*Math.PI); col=mix(col,P.ditch,dd*.8);
            if(dd>.82){wet=ss(.4,.55,fbm(X*.5,z*.2+11,3))*.95; rough=.4;}}
          if(vg>3.6)col=mix(col,P.floor,ss(3.6,7,vg));}
        }
        var Rf=wet*(.25+.75*fres)*(1-.35*(rough-1>0?rough-1:0)) + .03*fres;
        if(Rf>.004){
          var sx=Math.round(px+(vn(px*.06,py*.4)-.5)*3*rough); if(sx<0)sx=0; if(sx>=W)sx=W-1;
          var r0=0,r1=0,r2=0;
          for(var tp=-1;tp<=1;tp++){var yy=Math.max(0,Math.min(RH-1,Math.round(ry+tp*spread*rough))),kk=(yy*W+sx)*4;r0+=R[kk];r1+=R[kk+1];r2+=R[kk+2];}
          var dark=1-wet*.45; col=[col[0]*dark*(1-Rf)+r0/3*Rf,col[1]*dark*(1-Rf)+r1/3*Rf,col[2]*dark*(1-Rf)+r2/3*Rf];
        }
        k=(py*W+px)*4; D[k]=col[0]+(fc[0]-col[0])*ft; D[k+1]=col[1]+(fc[1]-col[1])*ft; D[k+2]=col[2]+(fc[2]-col[2])*ft; D[k+3]=255;
      }
    }
    x.putImageData(img,0,0);

    /* 2b ─ the objects themselves over the ground, by distance bins: far ones softened by the fog */
    var tmp=d.createElement('canvas'); tmp.width=W; tmp.height=HH; var tx=tmp.getContext('2d');
    bins.forEach(function(b){tx.clearRect(0,0,W,HH); drawObjs(tx,b[0],b[1]);
      x.filter=b[2]?'blur('+(b[2]*dpr)+'px)':'none'; x.drawImage(tmp,0,0); x.filter='none';});

    /* 4 ─ low ground fog hugging the road, vignette, grade */
    var gf=x.createLinearGradient(0,hyD-span*.12*dpr,0,hyD+span*.35*dpr);
    gf.addColorStop(0,css(P.skyHz,0)); gf.addColorStop(.35,css(mix(P.skyHz,P.fogA,.3),B2?.2:.42)); gf.addColorStop(1,css(P.fogNear,0));
    x.fillStyle=gf; x.fillRect(0,hyD-span*.12*dpr,W,span*.47*dpr);
    var vg2=x.createRadialGradient(vxD,hyD,Math.min(W,HH)*.18,vxD,hyD,Math.max(W,HH)*.85);
    vg2.addColorStop(0,'rgba(0,0,0,0)'); vg2.addColorStop(1,B2?'rgba(6,3,10,.62)':'rgba(0,2,4,.4)');
    x.fillStyle=vg2; x.fillRect(0,0,W,HH);
    if(B2){var gxp=vxD+bend(60)*FD/60, wr=x.createRadialGradient(gxp,hyD,0,gxp,hyD,Math.max(W*.42,HH*.3));
      wr.addColorStop(0,'rgba(196,128,84,.30)'); wr.addColorStop(.45,'rgba(150,92,96,.12)'); wr.addColorStop(1,'rgba(120,80,110,0)');
      x.globalCompositeOperation='screen'; x.save(); x.translate(gxp,hyD); x.scale(1,.5); x.translate(-gxp,-hyD); x.fillStyle=wr; x.fillRect(0,-HH*2,W,HH*6); x.restore();
      x.globalCompositeOperation='source-over';}
    if(B2){var lb=x.createLinearGradient(0,0,0,hyD); lb.addColorStop(0,'rgba(8,5,12,.4)'); lb.addColorStop(1,'rgba(8,5,12,0)'); x.fillStyle=lb; x.fillRect(0,0,W,hyD);}

    /* film grain baked into the still plate (no extra composited layer) */
    if(gc){x.globalAlpha=B2?.5:.55; x.fillStyle=x.createPattern(gc,'repeat'); x.fillRect(0,0,W,HH); x.globalAlpha=1;}

    if(V.dim){x.fillStyle='rgba(11,11,14,'+V.dim+')'; x.fillRect(0,0,W,HH);}

    /* 5 ─ moving fog: big billowy sheets, lit from above (volume), wider than the screen, never tiled */
    var specs = B2 ? [
        {y:hy-span*.36, h:span*.7,  sc:1.4, th:.36, a:.2,  col:P.fogB},
        {y:hy-span*.1,  h:span*.5,  sc:2.1, th:.42, a:.36, col:P.fogA},
        {y:hy+span*.22, h:span*.7,  sc:1.7, th:.5,  a:.24, col:P.fogA},
        {y:hy-span*.8,  h:span*.7,  sc:1.2, th:.5,  a:.08, col:P.fogA}
      ] : [
        {y:hy-span*.4,  h:span*.8,  sc:1.3, th:.34, a:.34, col:P.fogA},
        {y:hy-span*.12, h:span*.55, sc:2.0, th:.40, a:.46, col:P.fogA},
        {y:hy+span*.22, h:span*.7,  sc:1.6, th:.48, a:.3,  col:P.fogA}
      ];
    if(V.live)specs=[
        {y:hy-span*.42, h:span*.85, sc:1.2, th:.34, a:.3,  col:P.fogA},
        {y:hy-span*.16, h:span*.6,  sc:1.9, th:.40, a:.4,  col:P.fogA},
        {y:hy+span*.02, h:span*.55, sc:2.4, th:.44, a:.3,  col:P.fogA},
        {y:hy+span*.24, h:span*.7,  sc:1.6, th:.48, a:.26, col:P.fogA}
      ];
    if(V.live&&!L.narrow)specs.splice(2,1);           // wide screens: three sheets are enough (and keep 60 fps)
    reseed(B2?77:55); specs0=specs;
    if(V.flow){flowFog(L,w,hy,vx,span,P);return;}
    fogs.forEach(function(cv,n){
      var sp=specs[n]; if(!sp){cv.style.display='none';return;} cv.style.display='';
      var FW=Math.round(w*(V.live?1.7:1.32)), FH=Math.max(40,Math.round(sp.h)), RW=Math.min(440,Math.max(160,Math.round(FW/5))), RHh=Math.max(20,Math.round(RW*FH/FW));
      cv.width=RW; cv.height=RHh; cv.style.width=FW+'px'; cv.style.height=FH+'px';
      var x0=-w*(V.live?.35:.16); cv.style.transform='translate3d('+x0+'px,'+sp.y+'px,0)'; sp.x0=x0; sp.w=w;
      var fx=cv.getContext('2d'), im=fx.createImageData(RW,RHh), off=n*37.3+rnd()*50, ar=FW/FH;
      var den=new Float32Array(RW*(RHh+2));
      for(var yy=0;yy<RHh+2;yy++)for(var xx=0;xx<RW;xx++){var u=xx/RW*sp.sc*ar*.38+off, v=(yy-1)/RHh*sp.sc+off*.4;
        var wx=fbm(u*.6,v*.6,3)*.9, wy=fbm(u*.6+5.2,v*.6+1.3,3)*.7; den[yy*RW+xx]=fbm(u+wx,v+wy,5);}
      for(yy=0;yy<RHh;yy++){var vy=yy/(RHh-1);
        for(xx=0;xx<RW;xx++){var dn=den[(yy+1)*RW+xx], env=Math.sin(Math.PI*cl(vy+(fbm(xx/RW*6+off,3.1,2)-.5)*.35));
          env=env<0?0:env*env; var a2=ss(sp.th,1,dn)*env;
          var lit=1+(den[yy*RW+xx]-den[(yy+2)*RW+xx])*-5.5;                // brighter tops, darker bellies
          lit=lit<.7?.7:lit>1.25?1.25:lit;
          var kq=(yy*RW+xx)*4; im.data[kq]=Math.min(255,sp.col[0]*lit); im.data[kq+1]=Math.min(255,sp.col[1]*lit); im.data[kq+2]=Math.min(255,sp.col[2]*lit);
          im.data[kq+3]=Math.min(255,a2*sp.a*V.fm*255*1.25);}}
      fx.putImageData(im,0,0);
    });
  }
  /* drift: compositor-only transform animations, long incommensurate periods, parallax by depth */
  var DR = B2 ? [[170,.04,0],[112,-.07,4],[76,.11,-5],[132,-.05,6]] : [[210,-.03,0],[150,.05,-3],[104,-.08,4]];
  var anims=[];
  function animate(){
    var keep=anims.map(function(a){return a.currentTime;}); anims.forEach(function(a){a.cancel();}); anims=[]; if(reduce||!fogs[0].animate)return; setTimeout(function(){anims.forEach(function(a,i){if(keep[i]!=null)a.currentTime=keep[i];});},0);
    if(V.flow){
      FLOW.forEach(function(f){
        if(f.kind==='stream')anims.push(f.el.animate([{transform:'translate3d(0px,'+f.y+'px,0)'},{transform:'translate3d('+(-f.Pw)+'px,'+f.y+'px,0)'}],
          {duration:f.dur*1000,iterations:Infinity,easing:'linear',delay:-f.dur*1000*.37}));
        else{var T=16000, a=f.el.animate([
            {transform:'translate3d('+f.x+'px,'+f.y+'px,0) scale(1)',opacity:0},
            {transform:'translate3d('+(f.x+f.drift*T/2000)+'px,'+f.y+'px,0) scale(1.2)',opacity:1,offset:.5},
            {transform:'translate3d('+(f.x+f.drift*T/1000)+'px,'+f.y+'px,0) scale(1.4)',opacity:0}],
            {duration:T,iterations:Infinity,easing:'linear',delay:-T*(.2+f.i*.5)});
          anims.push(a);}
      });
      return;
    }
    if(V.live){
      /* living fog: steady visible drift (layers cross ~.3–.45 of the width per minute or so, opposite directions
         for neighbouring depths = shear, i.e. soft swirling), a wandering vertical path, and slow, desynchronised
         breathing of density (opacity) */
      var LV=[[72,.24,7,1.03,23],[56,-.28,-9,1.05,17],[46,.27,10,1.04,29],[40,-.32,-8,1.05,19]];
      fogs.forEach(function(cv,n){var sp=specs0[n], l=LV[n]; if(!sp||!l)return;
        var kf=[], k;
        for(k=0;k<=4;k++){var f=k/4, yo=Math.sin(f*Math.PI*2+n)*l[2], s=1+(l[3]-1)*Math.sin(f*Math.PI);
          kf.push({transform:'translate3d('+(sp.x0+l[1]*sp.w*f)+'px,'+(sp.y+yo)+'px,0) scale('+s.toFixed(4)+')'});}
        var tf=Math.max(.55,Math.min(1,sp.w/800)); anims.push(cv.animate(kf,{duration:l[0]*1000*tf,iterations:Infinity,direction:'alternate',easing:'linear',delay:-l[0]*1000*tf*((n*.29+.15)%1)}));
        anims.push(cv.animate([{opacity:1},{opacity:.55},{opacity:.9},{opacity:.65},{opacity:1}],
          {duration:l[4]*1000,iterations:Infinity,easing:'ease-in-out',delay:-l[4]*1000*((n*.41)%1)}));
      });
      return;
    }
    fogs.forEach(function(cv,n){var sp=specs0[n], dr=DR[n]; if(!sp||!dr)return;
      var sc=B2?' scale('+(1+.035+n*.012)+')':'';     // B2: the fog slowly comes towards the low camera
      var a=cv.animate([{transform:'translate3d('+sp.x0+'px,'+sp.y+'px,0)'},{transform:'translate3d('+(sp.x0+dr[1]*sp.w)+'px,'+(sp.y+dr[2])+'px,0)'+sc}],
        {duration:dr[0]*1000,iterations:Infinity,direction:'alternate',easing:'ease-in-out',delay:-dr[0]*1000*((n*.37)%1)});
      anims.push(a);});
  }
  var specs0=[];
  var _paint=paint; paint=function(){_paint();animate();};
  paint();
  var hb0=hero.getBoundingClientRect();if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){var hb=hero.getBoundingClientRect();if(Math.abs(hb.width-hb0.width)>1||Math.abs(hb.height-hb0.height)>40)requestAnimationFrame(paint)});
  /* v28: repaint when the doors' stage moved (fonts, wrapping) so the scene's road stays under the doors */
  var lastHy=null, lastZ=''; hero.addEventListener('rw:layout',function(){var L=layout(), zk=(L.z0||0).toFixed(2)+'/'+(L.zf||0).toFixed(2)+'/'+L.w+'x'+L.h;   /* v29: repaint when the hero changes size too, so the plate never lags the doors */ if(!L.narrow&&zk===lastZ)return; if(lastHy===null||Math.abs(L.hy-lastHy)>1||zk!==lastZ){lastHy=L.hy; lastZ=zk; clearTimeout(rt); rt=setTimeout(paint,60);}});
  var lw=innerWidth, rt; addEventListener('resize',function(){if(innerWidth===lw)return;lw=innerWidth;clearTimeout(rt);rt=setTimeout(function(){paint();},180)},{passive:true});
  if(!reduce&&'IntersectionObserver' in window) new IntersectionObserver(function(e){
    anims.forEach(function(a){e[0].isIntersecting?a.play():a.pause();});
  }).observe(hero);
};
/* kahjuabi24 · hero background «РЕАЛИЗМ» (hero-real.js) — founder 09.12.2026: «максимальный реализм для дороги на главной:
   дорога, туман, освещение — может, деревья, один знак вдали, но без перебора».
   A drop-in alternative to the hero-fog plate (app.js, v13 first screen): the same DOM (.hero .scene .scene__cam), the same
   camera as hero-fog layout() — horizon, vanishing point, focal length, camera height, the doors' dash rhythm — so the
   headline and the road-door CTAs stay exactly where they are, and the same scene the overture R lands in.
   One WebGL frame: the worn wet asphalt with its side lines and centre dash, the verge, the ditch and a meadow, a few
   spruces and three bare birches, one warning sign far off, the sodium lamps of the cross road glowing in the fog ahead,
   the sky with the town's glow — height fog with in-scattering, GGX wet reflections (the trees and the sign mirrored in
   the wet asphalt), ACES, vignette, grain. It is drawn once into a 2D canvas and the GL context is released at once (no
   GPU work while reading); two thin fog sheets drift over it on the compositor (paused off-screen; still under
   prefers-reduced-motion), fading in only after the overture has handed over, so its last frame and this one are one.
   No WebGL → the hero-fog plate (window.__heroFog, wrapped by the demo build). window.__heroReal.set('real'|'old').
   Generated by ld5/mk5.py from hero-real.src.js + the <share> sections of kload5.js (one source for both). */
(function () {
  'use strict';
  var D = document, W = window, H = D.documentElement;
  var hero = D.querySelector('.hero'); if (!hero || !hero.querySelector('.scene')) { if (W.__heroFog) W.__heroFog(); return; }
  var camEl = hero.querySelector('.scene__cam');
  var KEY = 'kahjuabi24.hero', mode = 'real', fogRan = false;
  try { var q0 = (location.search.match(/[?&]hero=(real|old)/) || [])[1]; if (q0 === 'old' || q0 === 'real') mode = q0; } catch (e) {}
  var reduce = false; try { reduce = W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var gl = null, G = null, S = {}, CW = 2, CH = 2, CVX = 0, CVY = 0, TT = 6.4, EXPO = 1, BAS = null, VPM = new Float32Array(16), HPs = { z0: 0, zf: 0, fA: 0, fB: 0, top: 0, left: 0, wd: 0, scr: 0 };
  var cam = { x: 0, y: 4, z: 276, yaw: 0, pitch: 0, roll: 0, F: 1000, PX: 1, PY: 1 };

  /* ── shared with kload5.js (copied by mk5.py from its <share> sections) ── */
  var PI = Math.PI, ZF = 276;
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function S5(x) { x = cl(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); }
  function rnd(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function bend(zr) { return zr > 0 ? .00018 * zr * zr : 0; }            /* the hero road's own slight right bend */
  function mkCanvas(w, h) { var c = D.createElement('canvas'); c.width = w; c.height = h; return c; }
  var PAL = { skyTop: [.0055, .006, .0078], skyHz: [.040, .043, .050], glow: [.016, .0092, .0034], glowDir: [.42, 0, .91],
    fogLow: [.036, .039, .046], fogHigh: [.009, .010, .013], amb: [.075, .082, .10], fog: [.028, 7, 1 / 5000] };
  function spruceShape(r) {             /* hero-fog's Nordic spruce: many drooping, ragged tiers (y: 0 ground … 1 tip) */
    var n = 26 + (r() * 14 | 0), w0 = .15 + r() * .05, st = .93 / n, k, j;
    function side(sg) { var o = []; for (k = 0; k < n; k++) { var t = k / n, y = .06 + .93 * t;
      var e = w0 * Math.pow(1 - t, 1.05) * (.62 + .76 * r()) + .004; if (r() < .12) e *= .45;
      var yb = y + st * .5, yt = y - e * .32; o.push([sg * e * .42, yb]);
      for (j = 1; j < 5; j++) { var f = j / 5; o.push([sg * e * (.42 + .58 * f), yb + (yt - yb) * f + (r() - .4) * e * .09]); }
      o.push([sg * e, yt]); for (j = 1; j < 3; j++) { var f2 = j / 3; o.push([sg * e * (1 - .3 * f2), yt + e * .16 * f2 + (r() - .5) * e * .07]); } }
      return o; }
    var L = side(-1), R = side(1).reverse(), tw = .009 + r() * .004;
    return [[-tw, 0], [-tw, .06]].concat(L, [[-.003, .985], [0, 1], [.003, .985]], R, [[tw, .06], [tw, 0]]);
  }
  function birchSegs(r) { var segs = [];
    (function br(x, y, a, len, wd, dp) { var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; segs.push([x, y, x2, y2, wd, dp]);
      if (dp <= 0) return; var n = dp > 3 ? 2 : 3; for (var k = 0; k < n; k++) br(x2, y2, a + (r() - .5) * 1.0 + (k - (n - 1) / 2) * .3, len * (.64 + .18 * r()), wd * .62, dp - 1); })
      (0, 0, PI / 2 + (r() - .5) * .08, .36, .022, 6);
    return segs; }
  var CELLS = [[0, 0, 200, 512], [200, 0, 200, 512], [400, 0, 200, 512], [600, 0, 180, 512], [780, 0, 180, 512], [960, 0, 64, 170]];
  function mkAtlas() {                  /* 1024 × 512: three spruces, two bare birches, one sign (rgb = shade / colour, a = cover) */
    var c = mkCanvas(1024, 512), g = c.getContext('2d'), r = rnd(1313), k, i;
    for (k = 0; k < 3; k++) { var cc = CELLS[k], P = spruceShape(r), mx = 0; P.forEach(function (p) { mx = Math.max(mx, Math.abs(p[0])); });
      var sx = Math.min(1, .19 / mx), Hh = cc[3] - 6, cx = cc[0] + cc[2] / 2, by = cc[3] - 2;
      var gr = g.createLinearGradient(0, by - Hh, 0, by); gr.addColorStop(0, 'rgb(120,120,120)'); gr.addColorStop(.5, 'rgb(84,84,84)'); gr.addColorStop(1, 'rgb(46,46,46)');
      g.fillStyle = gr; g.beginPath(); P.forEach(function (p, q) { var x = cx + p[0] * sx * Hh, y = by - p[1] * Hh; if (q) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); }
    for (k = 0; k < 2; k++) { var cb = CELLS[3 + k], S = birchSegs(r), Hb = cb[3] - 8, bx = cb[0] + cb[2] / 2, bb = cb[3] - 2, mxb = 0;
      S.forEach(function (s) { mxb = Math.max(mxb, Math.abs(s[0]), Math.abs(s[2])); }); var sb = Math.min(1, .44 / mxb) * Hb / 1.25;
      g.lineCap = 'round';
      for (i = 0; i < S.length; i++) { var s = S[i], v = s[5] >= 5 ? 225 : s[5] >= 4 ? 150 : 92;
        g.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (s[5] >= 2 ? 1 : .55) + ')'; g.lineWidth = Math.max(.7, s[4] * sb);
        g.beginPath(); g.moveTo(bx + s[0] * sb * .8, bb - s[1] * sb); g.lineTo(bx + s[2] * sb * .8, bb - s[3] * sb); g.stroke(); }
      for (i = 0; i < 9; i++) { g.fillStyle = 'rgba(20,20,20,1)'; g.fillRect(bx - s0w(S) * sb / 2, bb - (.03 + r() * .3) * sb, s0w(S) * sb, 1.4 + r() * 2); } }   /* the dark lenticels on the white bark */
    var cs = CELLS[5], ppm = cs[3] / 2.35, sx0 = cs[0] + cs[2] / 2, sb0 = cs[3];
    g.fillStyle = 'rgb(118,118,116)'; g.fillRect(sx0 - .035 * ppm, sb0 - 1.62 * ppm, .07 * ppm, 1.62 * ppm);
    var tb = sb0 - 1.5 * ppm, th = .745 * ppm, hw = .43 * ppm;
    function tri(i0) { g.beginPath(); g.moveTo(sx0, tb - th + i0 * 1.6); g.lineTo(sx0 + hw - i0 * 1.4, tb - i0 * .8); g.lineTo(sx0 - hw + i0 * 1.4, tb - i0 * .8); g.closePath(); }
    tri(0); g.fillStyle = '#c4122c'; g.fill(); tri(.12 * ppm); g.fillStyle = '#f1f1ec'; g.fill();
    g.strokeStyle = '#111'; g.lineWidth = .045 * ppm; g.lineCap = 'butt'; g.beginPath(); g.moveTo(sx0 - .07 * ppm, tb - .12 * ppm); g.lineTo(sx0 - .07 * ppm, tb - .36 * ppm);
    g.quadraticCurveTo(sx0 - .07 * ppm, tb - .5 * ppm, sx0 + .08 * ppm, tb - .5 * ppm); g.stroke();
    g.fillStyle = '#111'; g.beginPath(); g.moveTo(sx0 + .15 * ppm, tb - .5 * ppm); g.lineTo(sx0 + .05 * ppm, tb - .57 * ppm); g.lineTo(sx0 + .05 * ppm, tb - .43 * ppm); g.closePath(); g.fill();
    return c;
    function s0w(S) { return S[0][4] * 1.15; }
  }
  function heroProps() {                /* hero coordinates: X from the road centre (+ right), z ahead of the hero camera (m) */
    var r = rnd(4242), out = [], i;
    for (i = 0; i < 14; i++) out.push({ t: 0, X: 10.5 + r() * 8 + (i % 3) * 3.6, z: 36 + i * 9.5 + r() * 6, h: 11 + r() * 8, c: i % 3 });
    [[-13.5, 27], [-17.5, 42], [-12.6, 58]].forEach(function (b, k) { out.push({ t: 1, X: b[0] + r(), z: b[1] + r() * 3, h: 9 + r() * 4, c: 3 + (k % 2) }); });
    for (i = 0; i < 6; i++) out.push({ t: 0, X: -28 - r() * 16, z: 92 + i * 12 + r() * 6, h: 12 + r() * 7, c: i % 3 });
    out.push({ t: 2, X: 4.35, z: 72, h: 2.35, c: 5 });     /* one sign, far: dangerous bend to the right */
    return out;
  }
  var GLSL_COMMON = `
#define NL 16
#define PI 3.14159265
uniform vec3 uCam;
uniform float uTime;
uniform vec4 uFog;
uniform vec3 uFogCol;
uniform vec3 uGlowCol;
uniform vec3 uGlowDir;
uniform vec3 uSkyTop;
uniform vec3 uSkyHz;
uniform vec3 uAmb;
uniform vec4 uLp[NL];
uniform vec4 uLc[NL];
uniform vec4 uLd[NL];
uniform float uNL;
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vnoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1.,0.)),u.x),mix(hash12(i+vec2(0.,1.)),hash12(i+vec2(1.,1.)),u.x),u.y);}
float fbm3(vec2 p){float s=.5*vnoise(p);p=p*2.03+vec2(17.1,3.7);s+=.25*vnoise(p);p=p*2.01+vec2(9.3,11.9);s+=.125*vnoise(p);return s/.875;}
vec3 skyCol(vec3 rd){
  vec2 hd=normalize(rd.xz+vec2(1e-5,0.));
  float gd=max(dot(hd,normalize(uGlowDir.xz)),0.);
  if(rd.y<0.){return mix(uSkyHz*.92,uFogCol*.55,1.-exp(rd.y*7.))+uGlowCol*.4*pow(gd,3.)*exp(rd.y*12.);}
  float up=rd.y;
  vec3 c=mix(uSkyHz,uSkyTop,1.-exp(-up*4.2));
  c+=uGlowCol*(.25+.75*pow(gd,4.))*exp(-up*6.);
  float cw=smoothstep(.02,.15,up);
  if(cw>0.){vec2 cp=rd.xz/max(up,.02)*1300.;float n=fbm3(cp*.0011+vec2(uTime*.01,0.));c*=1.+cw*(n-.5)*.5;}
  return c;
}
float fogTau(vec3 p){vec3 d=p-uCam;float L=length(d);float k=d.y/uFog.y;
  float f=abs(k)<1e-3?1.-.5*k:(1.-exp(-k))/k;
  return uFog.x*L*exp(-uCam.y/uFog.y)*f+uFog.z*L;}
vec3 fogIn(vec3 rd){vec2 hd=normalize(rd.xz+vec2(1e-5,0.));float gd=max(dot(hd,normalize(uGlowDir.xz)),0.);return (uFogCol+uGlowCol*.5*pow(gd,3.))*mix(1.,.3,smoothstep(0.,.5,-rd.y));}
vec3 airlight(vec3 rd,float L){
  vec3 acc=vec3(0.);
  for(int i=0;i<NL;i++){ if(float(i)>=uNL)break;
    vec3 lp=uLp[i].xyz; vec3 c=uLc[i].rgb;
    if(uLp[i].w>1.5){lp+=uLd[i].xyz*3.5;c*=.5;} if(uLp[i].w<.5)c*=.3;
    vec3 o=lp-uCam; float t0=dot(o,rd); float h=sqrt(max(dot(o,o)-t0*t0,0.)+uLc[i].w*4.);
    float sig=uFog.x*exp(-max(lp.y,0.)/uFog.y)+uFog.z;
    float a=(atan((L-t0)/h)+atan(t0/h))/h;
    float fw=1.+3.*pow(max(dot(o,rd)/max(length(o),1e-3),0.),20.);
    acc+=c*(sig*a*exp(-sig*max(t0,0.))*fw);
  }
  return acc*.0796;
}
vec3 fogApply(vec3 col,vec3 p,vec3 rd){float L=length(p-uCam);float T=exp(-fogTau(p));return col*T+fogIn(rd)*(1.-T)+airlight(rd,L);}
vec3 tonemap(vec3 c){c=max(c*uFog.w,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}
uniform float uSkip;
void lightsAt(vec3 p,vec3 n,vec3 v,float rough,int nmax,out vec3 dif,out vec3 spe){
  dif=vec3(0.);spe=vec3(0.);float a=max(rough*rough,.0025);float a2=a*a;
  for(int i=0;i<NL;i++){ if(i>=nmax||float(i)>=uNL)break; if(float(i)<uSkip)continue;
    vec3 L=uLp[i].xyz-p; float d2=dot(L,L); vec3 l=L*inversesqrt(d2);
    vec3 I=uLc[i].rgb/(d2+uLc[i].w);
    if(uLp[i].w>1.5) I*=smoothstep(uLd[i].w,uLd[i].w+.12,dot(-l,uLd[i].xyz));
    float ndl=max(dot(n,l),0.);
    if(uLp[i].w<.5||uLp[i].w>1.5) dif+=I*ndl;
    vec3 h=normalize(l+v); float ndh=max(dot(n,h),0.); float dd=ndh*ndh*(a2-1.)+1.;
    float lh=max(dot(l,h),.1);
    spe+=I*(ndl*a2/(PI*dd*dd)*(.03+.97*pow(1.-lh,5.))*.25/(lh*lh));
  }
}
`;
  var GLSL_ROAD = `
uniform vec4 uRoad;
vec3 fieldAlb(float f){return f<.4?mix(vec3(.02,.018,.015),vec3(.034,.029,.023),f/.4):(f<.7?mix(vec3(.056,.05,.037),vec3(.074,.066,.047),(f-.4)/.3):mix(vec3(.033,.043,.029),vec3(.045,.058,.038),(f-.7)/.3));}
float dashAt(float z,float pz){
  float P=12.,L=3.,c=-2.7;
  if(uRoad.x>.5){P=uRoad.x*.32;L=P*.25;c=uRoad.x*.97-L*.5;}
  float d=abs(mod(z-c+P*.5,P)-P*.5);
  float a=clamp((L*.5-d)/max(pz,1e-3)+.5,0.,1.);
  a=mix(a,L/P,clamp(pz/L-.5,0.,1.));
  if(uRoad.x>.5&&z>uRoad.x*.985&&z<uRoad.y+.3)a=0.;
  return a;
}
void heroRoad(vec2 P,vec2 pw,out vec3 alb,out float wet,out float rough,out vec2 nt,out float mk){
  float X=P.x, z=P.y, ax=abs(X), pm=max(pw.x,pw.y);
  float fine=clamp(1.-pm*14.,0.,1.);
  vec2 Q=vec2(X,z);
  float edge=3.27+(vnoise(vec2(z*.9,3.3))-.5)*.07;
  float onA=clamp((edge-ax)/max(pw.x,1e-3)+.5,0.,1.);
  float pat=fbm3(Q*vec2(.35,.1)+40.);
  float g1=vnoise(Q*31.)-.5, g2=vnoise(Q*97.+7.)-.5;
  float lum=.84+.34*(pat-.5)+(g1*.30+g2*.22)*fine;
  float lc=X<0.?-1.6:1.6; float dl=abs(abs(X-lc)-.85); float rut=exp(-dl*dl/.06);
  float sm=abs(fbm3(Q*vec2(.62,.21)+5.)-.5);
  float crack=(1.-smoothstep(0.,.005+pw.x*.6,sm))*clamp(1.-pm*5.,0.,1.);
  vec3 asph=vec3(.058,.060,.064)*lum;
  vec2 rp=abs(vec2(X-1.5,mod(z+18.,64.)-20.))-vec2(1.3,7.);
  float rpm=clamp(-max(rp.x,rp.y)/max(pm,1e-3)+.5,0.,1.);
  asph=mix(asph,vec3(.040,.041,.044)*(.9+.2*g1),rpm*.9);
  asph=mix(asph,vec3(.020,.020,.022),crack*.85);
  float wA=smoothstep(.44,.66,fbm3(Q*vec2(.28,.07)+9.));
  wA=max(max(wA*.95,rut*.6),max(crack*.5,.36));
  float rA=mix(.36,.12,max(rut*.75,wA*wA));
  vec2 nA=vec2(vnoise(Q*55.+3.)-.5,vnoise(Q*55.+11.)-.5)*.12*fine*(1.-wA);
  float pxx=max(pw.x,1e-3);
  float m=clamp((.06-ax)/pxx+.5,0.,1.)*dashAt(z,pw.y);
  m=max(m,clamp((.06-abs(ax-3.2))/pxx+.5,0.,1.));
  float wear=smoothstep(.28,.56,fbm3(Q*vec2(1.6,.35)+2.)); if(uRoad.x>.5)wear=max(wear,.9);
  m*=wear*mix(1.,smoothstep(.3,.62,vnoise(Q*36.)),.45*fine);
  vec3 paint=vec3(.48,.48,.46);
  float vg=ax-edge;
  vec3 gv=vec3(.050,.048,.044)*(.7+.6*vnoise(Q*9.))*(1.+(vnoise(Q*41.)-.5)*.7*fine);
  vec3 gr=vec3(.030,.036,.028)*(.6+.7*fbm3(Q*vec2(1.3,.6)+5.))*(1.+(vnoise(Q*13.)-.5)*.8*fine);
  vec3 off=mix(gv,gr,smoothstep(.2,.7,vg));
  float wO=.12,rO=.9;
  float dd=smoothstep(1.9,2.5,vg)*(1.-smoothstep(4.3,4.9,vg));
  off=mix(off,vec3(.016,.018,.015),dd*.8);
  float pool=dd*smoothstep(.42,.58,fbm3(Q*vec2(.5,.15)+11.));
  wO=mix(wO,1.,pool); rO=mix(rO,.05,pool);
  vec3 mead=fieldAlb(.72+.26*fbm3(Q*vec2(.009,.0035)+3.))*(.62+.5*fbm3(Q*.08))*(1.+(vnoise(Q*7.)-.5)*.5*fine);
  off=mix(off,mead,smoothstep(5.,8.,vg));
  alb=mix(off,mix(asph,paint,m*.92),onA);
  wet=mix(wO,mix(wA,wA*.45,m),onA);
  rough=mix(rO,mix(rA,.5,m),onA);
  nt=nA*onA;
  mk=m*onA;
}
`;
  function spline(pts, step) {           /* Catmull-Rom through pts, resampled every `step` metres, with arc lengths */
    var out = [], i, t;
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(2, Math.ceil(len / 3));
      for (t = 0; t < n; t++) { var u = t / n, u2 = u * u, u3 = u2 * u;
        out.push([.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
                  .5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)]); }
    }
    out.push(pts[pts.length - 1]);
    var res = [out[0]], acc = 0, L = [0];
    for (i = 1; i < out.length; i++) { var d = Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); acc += d; if (acc >= step || i === out.length - 1) { res.push(out[i]); L.push(L[L.length - 1] + acc); acc = 0; } }
    res.L = L; return res;
  }
  function onLine(pl, s) { var L = pl.L, n = L.length, lo = 0, hi = n - 2; s = cl(s, 0, L[n - 1] - .01);
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (L[m] <= s) lo = m; else hi = m - 1; }
    var t = (s - L[lo]) / ((L[lo + 1] - L[lo]) || 1), p = pl[lo], q = pl[lo + 1];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, q[0] - p[0], q[1] - p[1]]; }
  var R2L = spline([[-1800, 210], [-900, 420], [-380, 575], [26.5, 660], [420, 780], [780, 900], [1250, 1120], [1800, 1350]], 4);   /* the cross road, lit */
  var LIT = (function () { var pl = R2L, L = pl.L, out = [], a = -1, b = 0, sj = 0, dj = 1e9, i;
    for (i = 0; i < pl.length; i++) { if (a < 0 && pl[i][0] > -470) a = L[i]; if (pl[i][0] < 960) b = L[i];
      var d = Math.hypot(pl[i][0] - 26.5, pl[i][1] - 660); if (d < dj) { dj = d; sj = L[i]; } }
    var s0 = sj + 19 - Math.floor((sj + 19 - a) / 38) * 38;     /* the junction sits midway between two lamps: its mouths stay clear */
    for (var s = s0; s <= b; s += 38) { var q = onLine(pl, s), l = Math.hypot(q[2], q[3]) || 1, nx = -q[3] / l, nz = q[2] / l;
      out.push({ px: q[0] + nx * 5.4, pz: q[1] + nz * 5.4, hx: q[0] + nx * 3.6, hz: q[1] + nz * 3.6, y: 8.5 }); }
    return out; })();
  function addLamps(add, dist2) { for (var i = 0; i < LIT.length; i++) { var l = LIT[i], p = [l.hx, l.y, l.hz], d2 = dist2(p); if (d2 < 9e5) add(p, [260, 118, 33], 1, null, 0, .6, 260 / (d2 + 400)); } }
  var VS_PROP = `attribute vec3 aPos; attribute vec4 aI; attribute vec4 aJ; attribute vec4 aK; uniform mat4 uVP; uniform float uMirror; uniform vec3 uFace;
varying vec2 vUV; varying vec3 vW; varying vec4 vK;
void main(){ vec3 c=vec3(aI.x,0.,aI.y); vec2 tc=uFace.xz-c.xz; tc/=max(length(tc),1e-3); vec2 rt=vec2(-tc.y,tc.x);
  vec3 w=c+vec3(rt.x,0.,rt.y)*aPos.x*aI.w+vec3(0.,aPos.y*aI.z,0.);
  vUV=vec2(mix(aJ.x,aJ.z,aPos.x+.5),mix(aJ.w,aJ.y,aPos.y)); vW=w; vK=aK; gl_Position=uVP*vec4(w.x,w.y*uMirror,w.z,1.); }`;
  var FS_PROP = `varying vec2 vUV; varying vec3 vW; varying vec4 vK; uniform sampler2D uAtlas;
void main(){ vec4 t=texture2D(uAtlas,vUV); if(t.a<.35) discard;
  vec3 V=uCam-vW; float dist=length(V); vec3 v=V/dist; vec3 col;
  vec3 dif; vec3 spe; lightsAt(vW,vec3(0.,1.,0.)*.4+v*.6,v,.7,6,dif,spe);
  if(vK.x<1.5){ vec3 alb=(vK.x<.5?vec3(.016,.023,.018)*(.55+.9*t.r):mix(vec3(.02,.019,.018),vec3(.16,.155,.15),t.r*t.r)); col=alb*(uAmb*(.55+.45*(vW.y/max(vK.y,1.)))+dif*.5); }
  else { vec3 alb=t.rgb*t.rgb; col=alb*(uAmb*2.4+vec3(.003)+dif*.6); }
#ifdef REFL
  gl_FragColor=vec4(sqrt(clamp(col*.125,0.,1.)),1.);
#else
  gl_FragColor=vec4(tonemap(fogApply(col,vW,-v)),t.a);
#endif
}`;
  var VS_SPR = `attribute vec3 aPos; attribute vec4 aI; attribute vec4 aJ; uniform mat4 uVP; uniform vec2 uRes; uniform float uF;
varying vec2 vC; varying vec3 vCol; varying float vK; varying float vG;
void main(){ vec4 c=uVP*vec4(aI.xyz,1.); float zv=max(c.w,.05);
  float rc0=aI.w*uF/zv; float rc=max(rc0,.85); float rg=max(aJ.w*uF/zv,rc*3.5);
  gl_Position=vec4(c.xy+aPos.xy*rg*2./uRes*c.w,c.z,c.w);
  vC=aPos.xy*rg; vK=rc; vG=rg;
  float T=exp(-fogTau(aI.xyz)); vCol=aJ.rgb*pow(T,.7)*min(1.,(rc0*rc0+.15)/(rc*rc)); }`;
  var FS_SPR = `varying vec2 vC; varying vec3 vCol; varying float vK; varying float vG;
void main(){ float r=length(vC); float core=exp(-r*r/(vK*vK)*1.4); float glare=.05*exp(-r/(vK*2.2+1.5))+.035*exp(-r/(vG*.3+.5));
  vec3 c=vCol*(core+glare); c=c/(1.+c); gl_FragColor=vec4(c,1.); }`;
  var FS_DOWN = `varying vec2 vUV; uniform sampler2D uT; uniform vec2 uTx;
void main(){ vec3 c=texture2D(uT,vUV+uTx*vec2(-1.,-1.)).rgb+texture2D(uT,vUV+uTx*vec2(1.,-1.)).rgb+texture2D(uT,vUV+uTx*vec2(-1.,1.)).rgb+texture2D(uT,vUV+uTx*vec2(1.,1.)).rgb;
  c*=.25; c*=c; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.16,.75,l),1.); }`;
  var FS_BLUR = `varying vec2 vUV; uniform sampler2D uT; uniform vec2 uTx;
void main(){ vec3 c=texture2D(uT,vUV).rgb*.25;
  c+=(texture2D(uT,vUV+vec2(uTx.x*1.5,0.)).rgb+texture2D(uT,vUV-vec2(uTx.x*1.5,0.)).rgb+texture2D(uT,vUV+vec2(0.,uTx.y*1.5)).rgb+texture2D(uT,vUV-vec2(0.,uTx.y*1.5)).rgb)*.125;
  c+=(texture2D(uT,vUV+uTx*1.5).rgb+texture2D(uT,vUV-uTx*1.5).rgb+texture2D(uT,vUV+vec2(uTx.x,-uTx.y)*1.5).rgb+texture2D(uT,vUV+vec2(-uTx.x,uTx.y)*1.5).rgb)*.0625;
  gl_FragColor=vec4(c,1.); }`;
  var FS_COMP = `varying vec2 vUV; uniform sampler2D uS; uniform sampler2D uB1; uniform sampler2D uB2; uniform vec4 uP; uniform vec2 uRes2; uniform vec2 uPP; uniform float uVN;
uniform vec4 uOv; uniform vec4 uSc;
float h12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float ramp4(float x,float a,float b,float c,float d,float va,float vb,float vc,float vd){
  if(x<=a)return va; if(x<b)return mix(va,vb,(x-a)/(b-a)); if(x<c)return mix(vb,vc,(x-b)/(c-b)); if(x<d)return mix(vc,vd,(x-c)/(d-c)); return vd;}
void main(){ vec3 c=texture2D(uS,vUV).rgb;
  vec3 b=texture2D(uB1,vUV).rgb*.55+texture2D(uB2,vUV).rgb*.9;
  c=sqrt(c*c+b*uP.x);
  vec2 d=(gl_FragCoord.xy-uPP)/uVN; c*=1.-uP.w*smoothstep(.35,1.3,length(d));
  float g=h12(gl_FragCoord.xy+uP.z*vec2(37.,17.))+h12(gl_FragCoord.xy*1.37+uP.z*vec2(11.,29.))-1.;
  c+=g*(.028*(.3+c)+.0025);
  if(uOv.w>0.){ vec3 pg=vec3(11.,11.,14.)/255.; float y=uRes2.y-gl_FragCoord.y-uOv.z, A=uOv.x, B=uOv.y, Dl=B-A;
    c=mix(c,pg,uOv.w*ramp4(y,A,A+Dl*.35,A+Dl*.7,B,0.,.35,.8,1.));
    if(uSc.x>.5){ float f=(gl_FragCoord.x-uSc.y)/uSc.z; c=mix(c,pg,uOv.w*ramp4(f,0.,.34,.6,.74,.82,.6,.12,0.)); } }
  gl_FragColor=vec4(c*uP.y,1.); }`;

  var VS_POST = `attribute vec3 aPos; varying vec2 vUV; void main(){ vUV=aPos.xy*.5+.5; gl_Position=vec4(aPos.xy,0.,1.); }`;
  var VS_SKY = `attribute vec3 aPos; varying vec2 vP; void main(){ vP=aPos.xy; gl_Position=vec4(aPos.xy,.9999,1.); }`;
  var FS_SKY = `varying vec2 vP; uniform vec3 uBF; uniform vec3 uBR; uniform vec3 uBU; uniform vec4 uLens;
void main(){ vec2 px=vec2(gl_FragCoord.x,uLens.w-gl_FragCoord.y); vec3 rd=normalize(uBF+uBR*((px.x-uLens.x)/uLens.z)-uBU*((px.y-uLens.y)/uLens.z));
  vec3 c=skyCol(rd); vec3 far=uCam+rd*9000.; if(rd.y<0.) far=uCam+rd*min(9000.,uCam.y/max(-rd.y,1e-4));
  gl_FragColor=vec4(tonemap(fogApply(c,far,rd)),1.); }`;
  var VS_GROUND = `attribute vec3 aPos; uniform mat4 uVP; varying vec3 vW; void main(){ vW=aPos; gl_Position=uVP*vec4(aPos,1.); }`;
  var FS_GROUND = `varying vec3 vW;
#ifndef HERO
uniform sampler2D uMA; uniform sampler2D uMB; uniform sampler2D uFA; uniform sampler2D uFB; uniform vec4 uMC; uniform vec4 uMF; uniform vec4 uMoon;
#endif
uniform sampler2D uRefl; uniform vec4 uHero; uniform vec2 uRes; uniform vec3 uBake;
void main(){
  vec3 p=vW; vec3 V=uCam-p; float dist=length(V); vec3 v=V/dist; vec3 rd=-v;
  vec2 ddx=dFdx(p.xz), ddy=dFdy(p.xz);
  vec2 pw=vec2(max(abs(ddx.x),abs(ddy.x)),max(abs(ddx.y),abs(ddy.y)));
  vec3 alb=vec3(.04); float wet=.1, rough=.88, forest=0., water=0., bake=0.; vec2 nt=vec2(0.);
#ifndef HERO
  vec2 uc=vec2((p.x-uMC.x)/uMC.z,(uMC.y-p.z)/uMC.w);
  vec4 A=texture2D(uMA,uc); vec4 B=texture2D(uMB,uc);
  vec2 uf=vec2((p.x-uMF.x)/uMF.z,(uMF.y-p.z)/uMF.w);
  vec2 ef=min(uf,1.-uf); float wf=clamp(min(ef.x,ef.y)*40.,0.,1.);
  if(wf>0.){A=mix(A,texture2D(uFA,uf),wf);B=mix(B,texture2D(uFB,uf),wf);}
  if(abs(uc.x-.5)>.499||abs(uc.y-.5)>.499){A=vec4(fbm3(p.xz*.004),0.,0.,1.);B=vec4(smoothstep(.55,.7,fbm3(p.xz*.0012+3.))*.75,0.,0.,1.);}
  float field=A.r, road=A.g, mark=B.b; bake=A.b; forest=B.r; water=B.g;
  float fn=fbm3(p.xz*.045);
  alb=fieldAlb(field)*(.72+.56*fn)*(.78+.44*fbm3(p.xz*.0065+5.));
  alb=mix(alb,vec3(.016,.02,.016)*(.7+.6*fn),forest);
  if(road>.01){float rl=.82+.36*fbm3(p.xz*.25);alb=mix(alb,vec3(.056,.058,.062)*rl,road);wet=mix(wet,.55,road);rough=mix(rough,.26,road);
    alb=mix(alb,vec3(.45,.45,.43),clamp(mark*1.6,0.,1.)*road);}
  if(water>.01){alb=mix(alb,vec3(.006,.008,.01),water);wet=mix(wet,1.,water);rough=mix(rough,.05,water);}
#endif
  float zr=p.z-uHero.x; float bx=zr>0.?.00018*zr*zr:0.; float X=p.x-bx;
#ifdef HERO
  float k=1.;
#else
  float dj=abs(p.z-660.-.256*(p.x-26.5))*.969;
  float k=smoothstep(10.,8.,abs(X))*step(p.z,uHero.y)*smoothstep(4.2,6.5,dj);
  k=max(k,smoothstep(-24.,-4.,zr)*(1.-smoothstep(262.,300.,zr))*(1.-smoothstep(105.,140.,abs(X))));
#endif
  if(k>0.){
    vec3 ha; float hw; float hr; float hm; vec2 hn;
    heroRoad(vec2(X,zr),pw,ha,hw,hr,hn,hm);
    alb=mix(alb,ha,k);wet=mix(wet,hw,k);rough=mix(rough,hr,k);nt=hn*k;
    forest*=1.-k; water*=1.-k; bake*=1.-k;
  }
  vec3 n=normalize(vec3(nt.x,1.,nt.y));
  if(water>.3){vec2 q=p.xz*.3+vec2(uTime*.11,uTime*.04);n=normalize(n+vec3(vnoise(q)-.5,0.,vnoise(q+7.3)-.5)*.08*water);}
  vec3 E=uAmb*(1.-.6*forest)+uBake*bake*bake;
  vec3 dif; vec3 spe; lightsAt(p,n,v,rough,NL,dif,spe);
  vec3 col=alb*(E+dif);
  vec3 R=reflect(rd,n); vec3 env=skyCol(R);
  if(uHero.z>.5){vec2 su=gl_FragCoord.xy/uRes+n.xz*vec2(.02,.05); float bl=.004+rough*.02;
    vec4 rf=(texture2D(uRefl,su)*2.+texture2D(uRefl,su+vec2(0.,bl))+texture2D(uRefl,su-vec2(0.,bl)))*.25; env=mix(env,rf.rgb*rf.rgb*8.,rf.a);}
  float F=.02+.98*pow(1.-max(dot(n,v),0.),5.);
  col=col*(1.-.4*wet)+(env*F*(1.-.5*rough)+spe)*wet+spe*.05;
#ifndef HERO
  if(uMoon.w>0.){vec2 wq=p.xz*.55+vec2(uTime*.35,-uTime*.21); vec3 Rm=normalize(R+vec3(vnoise(wq)-.5,0.,vnoise(wq+5.7)-.5)*.3*water);
    float mr=max(dot(Rm,uMoon.xyz),0.),m8=pow(mr,8.);col+=uMoon.w*vec3(.55,.63,.8)*(water*(pow(mr,60.)*.45+m8*m8*.05+.006)+wet*(1.-water)*m8*.008);}
#endif
  gl_FragColor=vec4(tonemap(fogApply(col,p,rd)),1.);
}`;
  function glSetup(c) {
    var o = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
    var g = null, v2 = false;
    try { g = c.getContext('webgl2', o); v2 = !!g; } catch (e) {}
    if (!g) try { g = c.getContext('webgl', o) || c.getContext('experimental-webgl', o); } catch (e) {}
    if (!g) throw new Error('no webgl');
    gl = g; var X = { v2: v2 };
    if (!v2) { X.inst = g.getExtension('ANGLE_instanced_arrays'); X.der = g.getExtension('OES_standard_derivatives'); if (!X.inst || !X.der) throw new Error('webgl1 lacks instancing/derivatives'); }
    var hp = g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT); if (!hp || !(hp.precision > 0)) throw new Error('no highp');
    X.aniso = g.getExtension('EXT_texture_filter_anisotropic') || g.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    X.div = v2 ? function (l, d) { g.vertexAttribDivisor(l, d); } : function (l, d) { X.inst.vertexAttribDivisorANGLE(l, d); };
    X.inst2 = v2 ? function (m, f, n, k) { g.drawArraysInstanced(m, f, n, k); } : function (m, f, n, k) { X.inst.drawArraysInstancedANGLE(m, f, n, k); };
    var dbg = g.getExtension('WEBGL_debug_renderer_info'); X.renderer = dbg ? String(g.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(g.getParameter(g.RENDERER));
    X.soft = /swiftshader|llvmpipe|software|basic render/i.test(X.renderer);
    X.samples = v2 ? Math.min(4, g.getParameter(g.MAX_SAMPLES) || 0) : 0;
    X.VP = v2 ? '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\nprecision highp float;\n' : 'precision highp float;\n';
    X.FP = v2 ? '#version 300 es\nprecision highp float;\n#define varying in\n#define texture2D texture\nout vec4 oCol;\n#define gl_FragColor oCol\n' : '#extension GL_OES_standard_derivatives : enable\nprecision highp float;\n';
    return X;
  }
  function prog(vs, fs, defs) {
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s)); return s; }
    var pre = defs || '', p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, G.VP + pre + GLSL_COMMON + vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, G.FP + pre + GLSL_COMMON + GLSL_ROAD + fs));
    ['aPos', 'aNrm', 'aAux', 'aI', 'aJ', 'aK'].forEach(function (n, i) { gl.bindAttribLocation(p, i, n); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
    return { p: p, u: u };
  }
  function buf(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
  function tex(src, mip, wrap) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (G.aniso) gl.texParameterf(gl.TEXTURE_2D, G.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(G.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1)); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t; }
  function rt(w, h, depth) {            /* a render target: RGBA8 texture (+ depth renderbuffer) */
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); var d = null;
    if (depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, G.v2 ? gl.DEPTH_COMPONENT24 : gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo');
    return { t: t, f: f, d: d, w: w, h: h }; }
  function msrt(w, h, s) {             /* WebGL2: a multisampled colour + depth target resolved into a texture target */
    var f = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('msfbo');
    return { f: f, c: c, d: d, w: w, h: h }; }
  function freeRT(r) { if (!r) return; if (r.t) gl.deleteTexture(r.t); if (r.c) gl.deleteRenderbuffer(r.c); if (r.d) gl.deleteRenderbuffer(r.d); gl.deleteFramebuffer(r.f); }
  function attrs(list) { for (var i = 0; i < list.length; i++) { var a = list[i]; gl.bindBuffer(gl.ARRAY_BUFFER, a[1]); gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[2], gl.FLOAT, false, a[3], a[4]); G.div(a[0], a[5] || 0); } return list; }
  function noattrs(list) { for (var i = 0; i < list.length; i++) { G.div(list[i][0], 0); gl.disableVertexAttribArray(list[i][0]); } }
  function meshAttrs(b) { return [[0, b, 3, 40, 0], [1, b, 3, 40, 12], [2, b, 4, 40, 24]]; }
  var LP = new Float32Array(64), LC = new Float32Array(64), LD = new Float32Array(64), NLc = 0, NSELF = 0, CAND = [];
  function addL(p, c, type, d, cs, soft, score, self) { CAND.push({ p: p, c: c, t: type, d: d, cs: cs, k: soft, s: score, self: self }); }
  function dist2(p) { var dx = p[0] - cam.x, dy = p[1] - cam.y, dz = p[2] - cam.z; return dx * dx + dy * dy + dz * dz; }
  function packLights() { var i;
    CAND.sort(function (a, b) { return b.s - a.s; }); NLc = Math.min(16, CAND.length);
    NSELF = 0; for (i = 0; i < Math.min(4, CAND.length); i++) if (CAND[i].self) NSELF = i + 1;
    var s16 = CAND.length > 16 ? CAND[16].s : 0;              /* a light entering the set starts dark: no popping */
    for (i = 0; i < 16; i++) { var L = CAND[i], o = i * 4; if (!L) { LP[o + 3] = 0; LC[o] = LC[o + 1] = LC[o + 2] = 0; continue; }
      var fade = s16 > 0 ? cl((L.s / s16 - 1) * 2.5, 0, 1) : 1;
      LP[o] = L.p[0]; LP[o + 1] = L.p[1]; LP[o + 2] = L.p[2]; LP[o + 3] = L.t; LC[o] = L.c[0] * fade; LC[o + 1] = L.c[1] * fade; LC[o + 2] = L.c[2] * fade; LC[o + 3] = L.k;
      if (L.d) { LD[o] = L.d[0]; LD[o + 1] = L.d[1]; LD[o + 2] = L.d[2]; LD[o + 3] = L.cs; } else { LD[o] = 0; LD[o + 1] = -1; LD[o + 2] = 0; LD[o + 3] = 2; } }
  }
  var SPB = new Float32Array(8 * 360), SPN = 0;
  function sp(p, rc, c, rg) { if (SPN >= 360) return; var o = SPN * 8; SPB[o] = p[0]; SPB[o + 1] = p[1]; SPB[o + 2] = p[2]; SPB[o + 3] = rc; SPB[o + 4] = c[0]; SPB[o + 5] = c[1]; SPB[o + 6] = c[2]; SPB[o + 7] = rg; SPN++; }
  function lampSprites() { for (var i = 0; i < LIT.length; i++) sp([LIT[i].hx, LIT[i].y - .12, LIT[i].hz], .3, [22, 10, 3], 9); }
  function basis(c) { var cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    var f = [sy * cp, -sp, cy * cp], r0 = [cy, 0, -sy], u0 = [f[1] * r0[2] - f[2] * r0[1], f[2] * r0[0] - f[0] * r0[2], f[0] * r0[1] - f[1] * r0[0]];
    var cr = Math.cos(c.roll), sr = Math.sin(c.roll);
    return { f: f, r: [r0[0] * cr + u0[0] * sr, r0[1] * cr + u0[1] * sr, r0[2] * cr + u0[2] * sr], u: [u0[0] * cr - r0[0] * sr, u0[1] * cr - r0[1] * sr, u0[2] * cr - r0[2] * sr] }; }
  function viewProj(c, b, near, far) { var A = (far + near) / (far - near), Bq = -2 * far * near / (far - near), m = VPM;
    var r0 = [2 * c.F / CW * b.r[0] + (2 * c.PX / CW - 1) * b.f[0], 2 * c.F / CW * b.r[1] + (2 * c.PX / CW - 1) * b.f[1], 2 * c.F / CW * b.r[2] + (2 * c.PX / CW - 1) * b.f[2]];
    var r1 = [2 * c.F / CH * b.u[0] + (1 - 2 * c.PY / CH) * b.f[0], 2 * c.F / CH * b.u[1] + (1 - 2 * c.PY / CH) * b.f[1], 2 * c.F / CH * b.u[2] + (1 - 2 * c.PY / CH) * b.f[2]];
    var r2 = [A * b.f[0], A * b.f[1], A * b.f[2]], r3 = b.f;
    function dot(v) { return v[0] * c.x + v[1] * c.y + v[2] * c.z; }
    m[0] = r0[0]; m[4] = r0[1]; m[8] = r0[2]; m[12] = -dot(r0); m[1] = r1[0]; m[5] = r1[1]; m[9] = r1[2]; m[13] = -dot(r1);
    m[2] = r2[0]; m[6] = r2[1]; m[10] = r2[2]; m[14] = -dot(r2) + Bq; m[3] = r3[0]; m[7] = r3[1]; m[11] = r3[2]; m[15] = -dot(r3); }
  function common(p, mirror) { var u = p.u; gl.useProgram(p.p);
    gl.uniform3f(u.uCam, cam.x, mirror ? -cam.y : cam.y, cam.z); gl.uniform1f(u.uTime, TT); gl.uniform4f(u.uFog, PAL.fog[0], PAL.fog[1], PAL.fog[2], EXPO);
    gl.uniform3fv(u.uFogCol, FOGC); gl.uniform3fv(u.uGlowCol, PAL.glow); gl.uniform3fv(u.uGlowDir, PAL.glowDir); gl.uniform3fv(u.uSkyTop, PAL.skyTop); gl.uniform3fv(u.uSkyHz, PAL.skyHz); gl.uniform3fv(u.uAmb, PAL.amb);
    gl.uniform4fv(u.uLp, LP); gl.uniform4fv(u.uLc, LC); gl.uniform4fv(u.uLd, LD); gl.uniform1f(u.uNL, NLc);
    if (u.uSkip) gl.uniform1f(u.uSkip, 0); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, VPM); if (u.uRoad) gl.uniform4f(u.uRoad, HPs.z0, HPs.zf, 0, 0); if (u.uBake) gl.uniform3f(u.uBake, 1.9, .86, .23); }
  function texU(p, name, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[name], unit); }
  function propBuffers() {             /* the hero's roadside: billboards in world metres (z measured from the hero camera at ZF) */
    var pi = []; PROPS.forEach(function (p) { var cc = CELLS[p.c], w = p.h * cc[2] / cc[3];
      pi.push(p.X + bend(p.z), ZF + p.z, p.h, w, (cc[0] + .5) / 1024, (cc[1] + .5) / 512, (cc[0] + cc[2] - .5) / 1024, (cc[1] + cc[3] - .5) / 512, p.t, p.h, 0, 0); });
    S.propI = buf(new Float32Array(pi)); S.propK = PROPS.length;
    S.propQ = buf(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 0, 0, .5, 1, 0, -.5, 1, 0]));
    S.sprQ = buf(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]));
    S.sprI = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, S.sprI); gl.bufferData(gl.ARRAY_BUFFER, SPB.byteLength, gl.DYNAMIC_DRAW);
    S.tri = buf(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]));
    S.ground = buf(new Float32Array([-7000, 0, -7000, 7000, 0, -7000, 7000, 0, 7000, -7000, 0, -7000, 7000, 0, 7000, -7000, 0, 7000]));
    S.tAtlas = tex(mkAtlas(), true); }
  function targets() {
    ['ms', 'sc', 'rf', 'b1', 'b2'].forEach(function (k) { freeRT(S[k]); S[k] = null; });
    S.ms = (G.samples > 1 && !G.soft) || (G.samples > 1 && W.__kl5Hq) ? msrt(CW, CH, G.samples) : null;
    S.sc = rt(CW, CH, !S.ms); S.rf = rt(Math.max(2, CW >> 1), Math.max(2, CH >> 1), true);
    S.b1 = rt(Math.max(2, CW >> 2), Math.max(2, CH >> 2), false); S.b2 = rt(Math.max(2, CW >> 3), Math.max(2, CH >> 3), false);
  }
  function drawProps(p, mirror) {
    common(p, mirror); gl.uniform1f(p.u.uMirror, mirror ? -1 : 1); gl.uniform3f(p.u.uFace, cam.x, cam.y, cam.z); texU(p, 'uAtlas', 0, S.tAtlas);
    var a = attrs([[0, S.propQ, 3, 12, 0], [3, S.propI, 4, 48, 0, 1], [4, S.propI, 4, 48, 16, 1], [5, S.propI, 4, 48, 32, 1]]);
    G.inst2(gl.TRIANGLES, 0, 6, S.propK); noattrs(a); }
  function beginRefl() { gl.bindFramebuffer(gl.FRAMEBUFFER, S.rf.f); gl.viewport(0, 0, S.rf.w, S.rf.h); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); }
  function beginScene() {
    var tgt = S.ms || S.sc; gl.bindFramebuffer(gl.FRAMEBUFFER, tgt.f); gl.viewport(0, 0, CW, CH); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); var p = S.P.sky; common(p); gl.uniform3fv(p.u.uBF, BAS.f); gl.uniform3fv(p.u.uBR, BAS.r); gl.uniform3fv(p.u.uBU, BAS.u); gl.uniform4f(p.u.uLens, cam.PX, cam.PY, cam.F, CH);
    var a = attrs([[0, S.tri, 3, 12, 0]]); gl.drawArrays(gl.TRIANGLES, 0, 3); noattrs(a);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); }
  function drawGround(p, refl) { gl.uniform4f(p.u.uHero, ZF, 900, refl ? 1 : 0, 0); gl.uniform2f(p.u.uRes, CW, CH); texU(p, 'uRefl', 4, S.rf.t);
    var a = attrs([[0, S.ground, 3, 12, 0]]); gl.drawArrays(gl.TRIANGLES, 0, 6); noattrs(a); }
  function endScene() {                /* hero props (alpha to coverage), the lamp glows, resolve, bloom (two tiny passes) */
    if (S.ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); drawProps(S.P.prop, false); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    var p = S.P.spr; common(p); gl.uniform2f(p.u.uRes, CW, CH); gl.uniform1f(p.u.uF, cam.F);
    gl.bindBuffer(gl.ARRAY_BUFFER, S.sprI); gl.bufferSubData(gl.ARRAY_BUFFER, 0, SPB.subarray(0, SPN * 8));
    var a = attrs([[0, S.sprQ, 3, 12, 0], [3, S.sprI, 4, 32, 0, 1], [4, S.sprI, 4, 32, 16, 1]]); G.inst2(gl.TRIANGLES, 0, 6, SPN); noattrs(a);
    gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    if (S.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.sc.f); gl.blitFramebuffer(0, 0, CW, CH, 0, 0, CW, CH, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); }
    a = attrs([[0, S.tri, 3, 12, 0]]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.b1.f); gl.viewport(0, 0, S.b1.w, S.b1.h); p = S.P.down; gl.useProgram(p.p); texU(p, 'uT', 0, S.sc.t); gl.uniform2f(p.u.uTx, 1 / CW, 1 / CH); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.b2.f); gl.viewport(0, 0, S.b2.w, S.b2.h); p = S.P.blur; gl.useProgram(p.p); texU(p, 'uT', 0, S.b1.t); gl.uniform2f(p.u.uTx, 1 / S.b1.w, 1 / S.b1.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    noattrs(a); }
  function composite(fin, seed, vn, ov, k) {   /* bloom back in, vignette round the principal point, grain; ov: the page's own overlays */
    var a = attrs([[0, S.tri, 3, 12, 0]]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, CW, CH); var p = S.P.comp; gl.useProgram(p.p);
    texU(p, 'uS', 0, S.sc.t); texU(p, 'uB1', 1, S.b1.t); texU(p, 'uB2', 2, S.b2.t);
    gl.uniform4f(p.u.uP, .9, fin, seed, .5); gl.uniform2f(p.u.uRes2, CW, CH); gl.uniform2f(p.u.uPP, cam.PX, CH - cam.PY); gl.uniform1f(p.u.uVN, vn);
    gl.uniform4f(p.u.uOv, HPs.fA * k, HPs.fB * k, (HPs.top - CVY) * k, ov); gl.uniform4f(p.u.uSc, HPs.scr, (HPs.left - CVX) * k, HPs.wd * k, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); noattrs(a); }
  /* ── end of the shared code ── */

  var FOGC = PAL.fogLow.slice(), PROPS = heroProps();
  var css = D.createElement('style'); css.id = 'hero-real-css';
  css.textContent = '.hero .scene .base-r,.hero .scene .fogr{display:none}' +
    '.hero.hero--real .scene .base-r{display:block;left:0;top:0}' +
    '.hero.hero--real .scene .fogr{display:block;left:0;top:0;will-change:transform,opacity}' +
    '.hero.hero--real .scene .base,.hero.hero--real .scene .fogl{visibility:hidden}';
  D.head.appendChild(css);
  /* demo v45 (additive): options — trees: false keeps only the sign; tl: the junction's working traffic light (tl8.js keeps its
     overlay just above this plate, cycling); fog2: the old hero-fog's drifting layers over this plate. Initial values come from
     window.__heroOpt; later __heroReal.opt({…}) (true if anything changed) and then set('real') repaints. */
  var OPT = { trees: true, tl: false, fog2: false, plan: false, traffic: false }, PROPS0 = PROPS;   /* v46 (additive): plan, traffic — see below */
  try { var o0 = W.__heroOpt; if (o0) for (var k0 in OPT) if (k0 in o0) OPT[k0] = !!o0[k0]; } catch (e) {}
  css.textContent += '.hero.hero--real.hero--fog2 .scene .fogl{visibility:visible}';
  function extras() {
    hero.classList.toggle('hero--fog2', mode === 'real' && OPT.fog2);
    if (mode === 'real' && OPT.fog2 && !fogRan && W.__heroFog) { fogRan = true; try { W.__heroFog(); } catch (e) {} }
    try { if (W.__kahTL) W.__kahTL.hero(mode === 'real' && OPT.tl && out && W.__heroReal.L ? { cam: camEl, base: out, L: W.__heroReal.L } : null); } catch (e) {}
    try { if (W.__kahTraffic) W.__kahTraffic.hero(mode === 'real' && OPT.traffic && out && W.__heroReal.L ? { cam: camEl, base: out, L: W.__heroReal.L } : null); } catch (e) {}   /* v46: the overture's traffic goes on over the plate */
  }

  /* ── demo v46 (additive, OPT.plan): this road in plan view, for the overture. The plate's own ground shader, lit and shaded as
     seen from this camera, without the fog (the overture lays its own), drawn into world-aligned tiles in the same GL session just
     before the context goes — twice: once as the plate shades it (full) and once without the view-dependent light (the sky and
     the lamps mirrored in the wet: base). Each tile keeps base (c, opaque inside the road's width, a soft edge into the overture's
     land) and the sheen = full − base (s, added on top): the overture adds the sheen as it comes down, all of it from ~14 m, so
     from there on its road is this road (the patches, the pools in the ditch, the paint) and from above the wet road is dark.
     back −150…160 m (40 cm) · middle 160…436 (15 cm) · far 436…616 (40 cm, gone before the junction) · near 240…320 (6 cm, over
     the middle one). window.__heroReal.plan = { v, tiles: [{ c, s, lv, sv (halved in z), za, zb, xa, xb, r, n0, n1, near }] } ── */
  /* v48r (founder 11.12: «максимально сократи зависание в начале»): the plan is drawn, read back and re-packed under the still first
     frame — the bulk of that wait. Middle 15 → 22 cm, near 6 → 9 cm: ~half the pixels; from the heights it is seen at, the same road. */
  var PLAN_T = [{ za: -150, zb: 160, xw: 24, r: .4 }, { za: 160, zb: ZF + 160, xw: 24, r: .22 }, { za: ZF + 160, zb: ZF + 340, xw: 24, r: .4 },
    { za: 240, zb: ZF + 44, xw: 10.5, r: .09, near: 1 }], planV = 0;
  function plan(c) {
    var pad = 3, tiles = [], ax = 0, hm = 0, P = S.P.ground, M = new Float32Array(16), Z3 = [0, 0, 0];
    PLAN_T.forEach(function (T) { var r = T.r, za = T.za - pad * r, b0 = bend(za - ZF), b1 = bend(T.zb + pad * r - ZF);
      var xa = Math.min(b0, b1) - T.xw - pad * r, w = Math.ceil((Math.max(b0, b1) + T.xw + pad * r - xa) / r), h = Math.ceil((T.zb + pad * r - za) / r / 32) * 32;
      tiles.push({ T: T, r: r, za: za, zb: za + h * r, xa: xa, xb: xa + w * r, w: w, h: h, ax: ax, n0: T.za, n1: T.zb, near: !!T.near }); ax += w + 1; hm = Math.max(hm, h); });
    c.width = ax; c.height = hm;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
    function pass(base) { common(P);
      gl.uniform4f(P.u.uFog, 0, PAL.fog[1], 0, EXPO); gl.uniform4f(P.u.uHero, ZF, 900, 0, 0); gl.uniform2f(P.u.uRes, CW, CH); texU(P, 'uRefl', 4, S.rf.t);
      if (base) { gl.uniform1f(P.u.uNL, 0); gl.uniform3fv(P.u.uSkyTop, Z3); gl.uniform3fv(P.u.uSkyHz, Z3); gl.uniform3fv(P.u.uGlowCol, Z3); }   /* no lamps, no sky: nothing that depends on where one looks from */
      var a = attrs([[0, S.ground, 3, 12, 0]]);
      tiles.forEach(function (t) { M.fill(0); M[0] = 2 / (t.xb - t.xa); M[12] = -(t.xb + t.xa) / (t.xb - t.xa); M[9] = 2 / (t.zb - t.za); M[13] = -(t.zb + t.za) / (t.zb - t.za); M[15] = 1;
        gl.uniformMatrix4fv(P.u.uVP, false, M); gl.viewport(t.ax, 0, t.w, t.h); gl.drawArrays(gl.TRIANGLES, 0, 6); });
      noattrs(a);
      return tiles.map(function (t) { var px = new Uint8Array(t.w * t.h * 4); gl.readPixels(t.ax, 0, t.w, t.h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; }); }
    var full = pass(false), base = pass(true), NT = PLAN_T[3];
    function nearA(X, z) { return z < NT.za || z > NT.zb ? 0 : (1 - ss(8.5, 10.5, X)) * ss(NT.za, NT.za + 4, z) * (1 - ss(NT.zb - 4, NT.zb, z)); }   /* where the near tile lies over the middle one */
    function halve(cv, out) { for (var s = cv; s.height >= 64 && s.height % 2 === 0;) { var c2 = mkCanvas(s.width, s.height / 2); c2.getContext('2d').drawImage(s, 0, 0, s.width, s.height, 0, 0, s.width, s.height / 2); out.push(c2); s = c2; } return out; }
    tiles.forEach(function (t, n) {
      var T = t.T, F0 = full[n], B0 = base[n], Xa = T.near ? 8.5 : 12, Xb = T.near ? 10.5 : 24, lut = new Uint8Array(Math.ceil(Xb * 100) + 2), i, j;
      for (i = 0; i < lut.length; i++) lut[i] = Math.round(255 * (1 - ss(Xa, Xb, i / 100)));   /* across: the road's own width, then a soft edge into the overture's land */
      var cb = mkCanvas(t.w, t.h), cs = mkCanvas(t.w, t.h), gb = cb.getContext('2d'), gs = cs.getContext('2d'), ib = gb.createImageData(t.w, t.h), is = gs.createImageData(t.w, t.h), db = ib.data, ds = is.data;
      for (j = 0; j < t.h; j++) { var z = t.zb - (j + .5) * t.r, bx = bend(z - ZF), src = (t.h - 1 - j) * t.w * 4, dst = j * t.w * 4;   /* GL rows run bottom-up: the far end on top */
        var zf = T.near ? ss(T.za, T.za + 4, z) * (1 - ss(T.zb - 4, T.zb, z)) : ss(-150, -110, z) * (1 - ss(ZF + 260, ZF + 340, z));
        for (i = 0; i < t.w; i++) { var o = src + i * 4, q = dst + i * 4, X = Math.abs(t.xa + (i + .5) * t.r - bx) * 100, al = X >= lut.length - 1 ? 0 : Math.round(lut[X | 0] * zf);
          db[q] = B0[o]; db[q + 1] = B0[o + 1]; db[q + 2] = B0[o + 2]; db[q + 3] = al;
          ds[q] = Math.max(0, F0[o] - B0[o]); ds[q + 1] = Math.max(0, F0[o + 1] - B0[o + 1]); ds[q + 2] = Math.max(0, F0[o + 2] - B0[o + 2]);
          ds[q + 3] = T.near ? al : Math.round(al * (1 - nearA(X / 100, z))); } }   /* the sheen is added, not laid over: the middle one leaves the near one's share out */
      gb.putImageData(ib, 0, 0); gs.putImageData(is, 0, 0); t.c = cb; t.s = cs; t.lv = []; t.sv = [];
      if (!T.near) { halve(cb, t.lv); halve(cs, t.sv); }
      delete t.T; delete t.ax; });
    return { v: ++planV, tiles: tiles, camH: cam.y, z0: HPs.z0, zf: HPs.zf };   /* z0/zf: the doors' dash rhythm (and wear) it was drawn with */
  }

  /* ── the hero's camera: hero-fog layout(), line for line (wide · tall doors' stage · narrow) ── */
  var LANDQ = W.matchMedia ? W.matchMedia('(orientation:landscape) and (min-width:640px)') : { matches: false };
  function layout() {
    var hb = hero.getBoundingClientRect(), w = hero.clientWidth, h = hero.clientHeight;
    var q = function (s) { var e = hero.querySelector(s); if (!e) return null; var r = e.getBoundingClientRect(); return { t: r.top - hb.top, b: r.bottom - hb.top }; };
    var eb = q('.hero__eyebrow') || { t: h * .3, b: h * .3 + 20 }, mk = q('.signature__mk') || { t: Math.max(75, eb.t - 40), b: eb.t - 8 };
    var narrow = w < 1000 && !(LANDQ.matches && KVH() >= 560), L = { w: w, h: h, narrow: narrow, z0: 0, zf: 0, top: hb.top, left: hb.left };
    var bx = hero.querySelector('.hgates--onroad.is-road--tall'), RC = W.RW_CFG || {};
    if (narrow && bx && bx.clientHeight > 100) {
      var st = bx.getBoundingClientRect().top - hb.top, Sg = bx.clientHeight;
      L.hy = st + (+bx.dataset.hy || -(RC.tallVp || 1.1) * Sg); L.yb = st + Sg; L.vx = w / 2; L.halfFrac = innerWidth > KVH() * 1.2 ? .5 : (RC.tallHalf || .61); L.F = .8 * w; L.z0 = +bx.dataset.z0 || 0; L.zf = +bx.dataset.zf || 0;
      L.fadeA = L.yb - Sg * .04; L.fadeB = Math.min(h, L.yb + 90); hero.style.setProperty('--stTop', st + 'px');
    } else if (narrow) {
      L.hy = 75 + (mk.t - 75) * .4; L.fadeA = mk.t + (mk.b - mk.t) * .15; L.fadeB = eb.t - 8; L.yb = L.fadeB; L.vx = w * .54; L.halfFrac = .52;
    } else {
      var bw = hero.querySelector('.hgates--onroad.is-road'); if (bw) { L.z0 = +bw.dataset.z0 || 0; L.zf = +bw.dataset.zf || 0; }
      L.hy = W.__kahHz ? W.__kahHz(hero, h) : Math.max(150, h * .3); L.fadeA = h * .9; L.fadeB = h * .995; L.yb = h; L.vx = w * .66; L.halfFrac = .3;
    }
    L.H = Math.min(h, Math.ceil(L.fadeB + 4));
    L.camH = Math.max(1.2, Math.min(L.F ? 60 : 6, 3.5 * (L.yb - L.hy) / (L.halfFrac * w)));
    L.F = L.F || .8 * Math.max(w, L.narrow ? L.H * .8 : w);
    return L;
  }

  /* ── the plate: one frame of the overture's world from the hero camera ── */
  var out = null, fogEls = [], anims = [], lastKey = '', okGL = true;
  function fontsLoading() { try { return !!(D.fonts && D.fonts.status === 'loading'); } catch (e) { return false; } }
  function draw(L, planOnly) {   /* v48t: planOnly — only the overture's road plan (under its still first frame); the plate itself is painted when the camera has landed */
    var dpr = Math.min(W.devicePixelRatio || 1, 1.5);
    CW = Math.max(2, Math.round(L.w * dpr)); CH = Math.max(2, Math.round(L.H * dpr));
    var c = mkCanvas(CW, CH); G = glSetup(c); S = {};
    try {
      S.P = { sky: prog(VS_SKY, FS_SKY), ground: prog(VS_GROUND, FS_GROUND, '#define HERO 1\n'), prop: prog(VS_PROP, FS_PROP), propR: prog(VS_PROP, FS_PROP, '#define REFL 1\n'),
        spr: prog(VS_SPR, FS_SPR), down: prog(VS_POST, FS_DOWN), blur: prog(VS_POST, FS_BLUR), comp: prog(VS_POST, FS_COMP) };
      G.soft = false; PROPS = OPT.trees ? PROPS0 : PROPS0.filter(function (p) { return p.t === 2; }); propBuffers(); targets();   /* one frame: always the best quality (MSAA where there is WebGL2) */
      HPs = { z0: L.z0, zf: L.zf, fA: 0, fB: 0, top: 0, left: 0, wd: L.w, scr: 0 };
      cam = { x: 0, y: L.camH, z: ZF, yaw: 0, pitch: 0, roll: 0, F: L.F * dpr, PX: L.vx * dpr, PY: L.hy * dpr };
      BAS = basis(cam); viewProj(cam, BAS, cl(cam.y * .1, .3, 30), 15000);
      CAND.length = 0; addLamps(addL, dist2); packLights(); NSELF = 0; SPN = 0; lampSprites();
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      beginRefl(); drawProps(S.P.propR, true);
      if (!planOnly) { beginScene(); var p = S.P.ground; common(p); drawGround(p, true);
      endScene(); composite(1, 13, KVH() * dpr, 0, dpr);
      if (!out) { out = D.createElement('canvas'); out.className = 'base-r'; out.setAttribute('aria-hidden', 'true'); camEl.insertBefore(out, camEl.firstChild.nextSibling); }
      out.width = CW; out.height = CH; out.style.width = L.w + 'px'; out.style.height = L.H + 'px';
      out.getContext('2d').drawImage(c, 0, 0); }
      /* v46: the plan (the overture's near road) must carry the same dashes as this plate. While the web fonts are still loading the
         layout is provisional (the doors move when they arrive, and the dash rhythm z0/zf with them), so the plan waits for them;
         once the overture runs, a repaint keeps the plan it has (no second long task mid-flight) unless the dash rhythm changed */
      var hr = W.__heroReal, kl = W.__kload2, pl = hr.plan, same = pl && pl.z0 === L.z0 && pl.zf === L.zf;
      if (OPT.plan && same && kl && (kl.state === 'run' || kl.state === 'done' || kl.state === 'land')) hr.planKept = (hr.planKept || 0) + 1;
      else if (OPT.plan && !pl && fontsLoading()) hr.planWait = (hr.planWait || 0) + 1;
      else if (OPT.plan) { var tp = performance.now(); try { hr.plan = plan(c); hr.planMs = Math.round(performance.now() - tp); hr.plans = (hr.plans || 0) + 1; } catch (e) { hr.plan = null; hr.planErr = String(e && e.message || e); } }
      else hr.plan = null;
    } finally { try { var lc = gl.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); } catch (e) {} gl = null; S = {}; }
  }

  /* ── fog: hero-fog's periodic noise sheets, thinner (the plate already holds the fog), drifting on the compositor ── */
  var seed = 577, perm = new Uint8Array(512), val = new Float32Array(256), i;
  function prnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  for (i = 0; i < 256; i++) { perm[i] = i; val[i] = prnd(); }
  for (i = 255; i > 0; i--) { var j = (prnd() * (i + 1)) | 0, tt = perm[i]; perm[i] = perm[j]; perm[j] = tt; }
  for (i = 0; i < 256; i++) perm[256 + i] = perm[i];
  function vn(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; xi &= 255; yi &= 255; var x1 = (xi + 1) & 255, y1 = (yi + 1) & 255;
    var a = val[perm[perm[xi] + yi]], b = val[perm[perm[x1] + yi]], c = val[perm[perm[xi] + y1]], e = val[perm[perm[x1] + y1]];
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; }
  function vnP(x, y, P) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var x0 = ((xi % P) + P) % P, x1 = (x0 + 1) % P; x0 &= 255; x1 &= 255; yi &= 255; var y1 = (yi + 1) & 255;
    var a = val[perm[perm[x0] + yi]], b = val[perm[perm[x1] + yi]], c = val[perm[perm[x0] + y1]], e = val[perm[perm[x1] + y1]];
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; }
  function fbmP(x, y, o, P) { var s = 0, a = .5, n = 0; for (var k = 0; k < o; k++) { s += a * (P ? vnP(x, y, P) : vn(x, y)); n += a; x = x * 2 + (P ? P * 3 : 17.3); y = y * 2.03 + 9.1; if (P) P *= 2; a *= .5; } return s / n; }
  function sheet(cv, RW, RH, o) {
    cv.width = RW; cv.height = RH; var fx = cv.getContext('2d'), im = fx.createImageData(RW, RH), Dd = im.data, den = new Float32Array(RW * (RH + 2)), xx, yy;
    for (yy = 0; yy < RH + 2; yy++) for (xx = 0; xx < RW; xx++) { var u = xx / o.cell, v = (yy - 1) / o.cellY + o.off, P = o.P || 0;
      var wx = fbmP(u * .5, v * .5 + 3.7, 3, P ? P / 2 : 0) * 1.4, wy = fbmP(u * .5 + (P ? 0 : 5.2), v * .5 + 1.3, 3, P ? P / 2 : 0) * .9;
      den[yy * RW + xx] = fbmP(u + (P ? 0 : wx), v + wy + (P ? wx * .6 : 0), 5, P); }
    for (yy = 0; yy < RH; yy++) { var vy = yy / (RH - 1);
      for (xx = 0; xx < RW; xx++) { var dn = den[(yy + 1) * RW + xx], vv = cl(vy + (fbmP(xx / o.cell * 1.7, 3.1 + o.off, 2, o.P ? o.P : 0) - .5) * .4, 0, 1), env = Math.sin(Math.PI * vv);
        env = env < 0 ? 0 : env * env; var a = ss(o.th, .95, dn) * env, lit = 1 + (den[yy * RW + xx] - den[(yy + 2) * RW + xx]) * -6; lit = lit < .68 ? .68 : lit > 1.3 ? 1.3 : lit;
        var k = (yy * RW + xx) * 4; Dd[k] = Math.min(255, o.col[0] * lit); Dd[k + 1] = Math.min(255, o.col[1] * lit); Dd[k + 2] = Math.min(255, o.col[2] * lit); Dd[k + 3] = Math.min(255, a * o.a * 255); } }
    fx.putImageData(im, 0, 0);
  }
  function fog(L) {                     /* a re-paint (fonts, layout, resize) keeps the sheets' current opacity: no fade restart */
    var op0 = 0; try { op0 = fogEls.length ? Math.min(1, +getComputedStyle(fogEls[0]).opacity || 0) : 0; } catch (e) {}
    anims.forEach(function (a) { a.cancel(); }); anims = [];
    var w = L.w, hy = L.hy, span = Math.max(40, L.yb - hy), k = Math.max(.6, Math.min(1, w / 1280)), Pw = Math.round(w), res = Math.max(110, Math.min(200, Math.round(w / 6)));
    var col = [104, 112, 122], spec = [{ y: hy - span * .14, h: span * .62, cells: 4, th: .42, a: .3, speed: 16 * k }, { y: hy - span * .42, h: span * .7, cells: 3, th: .4, a: .2, speed: 7 * k }];
    while (fogEls.length < spec.length) { var cv = D.createElement('canvas'); cv.className = 'fogr'; cv.setAttribute('aria-hidden', 'true'); camEl.appendChild(cv); fogEls.push(cv); }
    spec.forEach(function (b, n) { var cv = fogEls[n], RW = res * 2, FH = Math.max(40, Math.round(b.h)), RH = Math.max(24, Math.round(RW * FH / (Pw * 2) * 1.6));
      sheet(cv, RW, RH, { P: b.cells, cell: res / b.cells, cellY: RH / 1.5, off: n * 41.7 + 3, th: b.th, a: b.a, col: col });
      cv.style.width = (Pw * 2) + 'px'; cv.style.height = FH + 'px'; cv.style.transformOrigin = '0 0'; cv.style.transform = 'translate3d(0px,' + b.y + 'px,0)';
      cv.style.opacity = String(op0); b.el = cv; b.Pw = Pw; });
    var go = function () {
      spec.forEach(function (b) {
        if (!reduce && b.el.animate) anims.push(b.el.animate([{ transform: 'translate3d(0px,' + b.y + 'px,0)' }, { transform: 'translate3d(' + (-b.Pw) + 'px,' + b.y + 'px,0)' }],
          { duration: b.Pw / b.speed * 1000, iterations: Infinity, easing: 'linear', delay: -b.Pw / b.speed * 370 }));
        if (b.el.animate && !reduce) { var f = b.el.animate([{ opacity: op0 }, { opacity: 1 }], { duration: Math.max(1, 3200 * (1 - op0)), easing: op0 > 0 ? 'ease-out' : 'ease-in-out', fill: 'forwards' }); anims.push(f); }
        else b.el.style.opacity = reduce ? '.6' : '1'; }); };
    var t0 = Date.now();                /* after the overture has gone: its last frame is this plate without the sheets */
    (function wait() { if ((H.classList.contains('kl5-on') || D.getElementById('kl5') || D.getElementById('kl2') || D.getElementById('kl3')) && Date.now() - t0 < 15000) { setTimeout(wait, 200); return; } go(); })();
  }
  if (!reduce && 'IntersectionObserver' in W) new IntersectionObserver(function (e) { anims.forEach(function (a) { try { if (e[0].isIntersecting) a.play(); else a.pause(); } catch (x) {} }); }).observe(hero);

  /* ── paint · switch · fallback ── */
  var deferred = 0, force2 = 0;
  function paint(force, fly) {
    if (mode !== 'real') return;
    /* v48: never a plate render while the overture flies (it froze the flight) — it waits for the landing; and while the fonts
       are still coming and the overture waits, one render after them instead of two (the second one carried the plan anyway) */
    var kl = W.__kload2, kst = kl && kl.state;
    if (!fly && (kst === 'run' || kst === 'prep' || kst === 'wait')) { if (!deferred) deferred = setInterval(function () { var s2 = W.__kload2 && W.__kload2.state; if (s2 !== 'run' && s2 !== 'prep' && s2 !== 'wait') { clearInterval(deferred); deferred = 0; paint(false); } }, 120); return; }
    if (OPT.plan && (kst === 'prep' || kst === 'wait') && fontsLoading() && !force2) { if (!deferred) deferred = setTimeout(function () { deferred = 0; force2 = 1; if (!W.__heroReal.paints) paint(true); }, 1500); return; }
    if (kst === 'hold' && !(D.readyState === 'complete' && !fontsLoading() && W.__kahSettledAt && performance.now() - W.__kahSettledAt > 30)) {   /* v48r: 250 → 30 ms */ if (!W.__kahSettledAt && D.readyState === 'complete' && !fontsLoading()) W.__kahSettledAt = performance.now(); setTimeout(function () { paint(force); }, 20); return; }   /* v48d: on the still frame, one paint with the page's final layout (after load, fonts and their re-fit) */
    if (W.__kahFlushPlace && !W.__kahPlaced) { W.__kahPlaced = 1; W.__kahFlushPlace(); } var L = layout(); if (!L.w) return;
    var key = [L.w, L.H, L.hy.toFixed(1), L.vx.toFixed(1), L.camH.toFixed(3), L.z0, L.zf].join('/');
    if (kst === 'hold' && kl.planFirst && OPT.plan) {   /* v48t: the plan now, the plate after the landing (nothing else paints under the first frame) */
      if (!W.__heroReal.plan && !W.__heroReal.planErr) { var tq = performance.now(); try { draw(L, true); } catch (e) { W.__heroReal.planErr = String(e && e.message || e); } W.__heroReal.planOnlyMs = Math.round(performance.now() - tq); }
      if (!deferred) deferred = setInterval(function () { var s3 = W.__kload2 && W.__kload2.state; if (s3 === 'run' || s3 === 'land' || s3 === 'done') { clearInterval(deferred); deferred = 0; paint(true, s3 === 'run'); } }, 60);   /* v48v: the plate is painted early in the flight, so the landing is the plate itself */
      return; }
    if (key === lastKey && !force && !(OPT.plan && W.__heroReal.planWait && !W.__heroReal.plan && !W.__heroReal.planErr && !fontsLoading())) return; lastKey = key;   /* v46: a plan that waited for the fonts is drawn now */
    hero.style.setProperty('--fadeA', L.fadeA + 'px'); hero.style.setProperty('--fadeB', L.fadeB + 'px');
    hero.style.setProperty('--vxp', L.vx + 'px'); hero.style.setProperty('--hyp', L.hy + 'px');
    try { draw(L); fog(L); hero.classList.add('hero--real'); document.documentElement.classList.remove('kph-wait'); W.__heroReal.ok = true; W.__heroReal.L = L; W.__heroReal.paints = (W.__heroReal.paints || 0) + 1; extras(); }
    catch (e) { W.__heroReal.err = String(e && e.message || e); okGL = false; set('old'); }
  }
  function set(m) {
    mode = m === 'old' || !okGL ? 'old' : 'real'; W.__heroReal.mode = mode;
    
    if (mode === 'old') { hero.classList.remove('hero--real'); document.documentElement.classList.remove('kph-wait'); if (!fogRan && W.__heroFog) { fogRan = true; try { W.__heroFog(); } catch (e) {} } extras(); }
    else { lastKey = ''; paint(true); }
  }
  W.__heroReal = { set: set, mode: mode, ok: false, opt: function (o) { var ch = false; for (var k in OPT) if (o && k in o && OPT[k] !== !!o[k]) { OPT[k] = !!o[k]; ch = true; } return ch; } };
  if (mode === 'old') set('old'); else paint(true);
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { setTimeout(function () { paint(false); }, 30); });
  var rtm = 0, lw = innerWidth;        /* (not «rt»: that is the shared render-target helper) */
  hero.addEventListener('rw:layout', function () { clearTimeout(rtm); rtm = setTimeout(function () { paint(false); }, 80); });
  W.addEventListener('resize', function () { if (innerWidth === lw) return; lw = innerWidth; clearTimeout(rtm); rtm = setTimeout(function () { paint(false); }, 180); }, { passive: true });
})();


/* v38: the top bar never overlaps itself. If the menu does not fit (long words: ru, fi), the status chip steps out first,
   then the call button keeps only its icon. Runs before the dock measures, and again on resize and when the fonts arrive. */
(function(){
  var d=document, mh=d.querySelector('.masthead'), nv=mh&&mh.querySelector('.nav'); if(!nv)return;
  function over(){return nv.offsetWidth>0&&nv.scrollWidth>nv.clientWidth+1;}
  function fit(){var was=mh.className; mh.classList.remove('mh-t1','mh-t2','mh-t3');
    if(over()){mh.classList.add('mh-t1'); if(over())mh.classList.add('mh-t2'); if(over())mh.classList.add('mh-t3');}
    return was!==mh.className;}
  fit();
  addEventListener('resize',fit,{passive:true});
  if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){if(fit())dispatchEvent(new Event('resize'));});
  addEventListener('load',function(){if(fit())dispatchEvent(new Event('resize'));});
})();

/* v30: the big logo flies into the top bar as the page scrolls */
(function(){
  var d=document, root=d.documentElement; if(!root.classList.contains('has-dock'))return;
  var brand=d.querySelector('.masthead .brand'), img=brand.querySelector('img'), mh=d.querySelector('.masthead');
  var fly=d.createElement('div'); fly.className='dockfly'; fly.setAttribute('aria-hidden','true');
  var im=img.cloneNode(); im.removeAttribute('fetchpriority'); im.alt=''; im.removeAttribute('width'); im.removeAttribute('height');
  fly.appendChild(im); var pg=root.classList.contains('dock-page'), iml=null;
  if(pg){iml=im.cloneNode(); iml.className='dk-l'; iml.src=(img.currentSrc||img.src).replace('logo-2026-dark.svg','logo-2026-light.svg'); fly.appendChild(iml);}
  var sh=brand.querySelector('.sheen'); if(sh)fly.appendChild(sh.cloneNode(true)); d.body.appendChild(fly);   /* the sheen plays on the big logo too */
  root.style.setProperty('--logoUrl','url("'+(img.currentSrc||img.src)+'")');
  var S,E,D,tx,lastFit=null,txDoc=1e4,lastDp=-1,barH=0;
  /* v53 (founder 15.12: the logo before it docks is the same size on every page as on the home page): on a wide screen the home
     page's logo is 80 % of its text block (firm line → headline and lead), so an inner page lays out that same block, unseen, and
     reads it the same way. KH: the home pages' own words (tools/mk53.py copies them). */
  var KH={"et": ["INTROX OÜ · Ida-Virumaa", "Aitame lahendada küsimused kindlustusseltsiga ja korraldada auto remondi.", "Professionaalne abi kindlustusjuhtumite lahendamisel, kahju hindamisel ja kvaliteetse autoremondi korraldamisel."], "ru": ["INTROX OÜ · Ида-Вирумаа", "Мы поможем решить вопросы со страховой и ремонтом автомобиля.", "Профессиональная помощь в урегулировании страховых случаев, оценке ущерба и организации качественного ремонта автомобиля."], "en": ["INTROX OÜ · Ida-Viru County", "We'll help you deal with the insurer and get your car repaired.", "Professional help with settling insurance claims, assessing damage and arranging quality car repairs."], "fi": ["INTROX OÜ · Ida-Virumaa", "Autamme hoitamaan asiat vakuutusyhtiön kanssa ja järjestämään auton korjauksen.", "Ammattitaitoista apua vakuutustapausten hoitamisessa, vahinkojen arvioinnissa ja laadukkaan autokorjauksen järjestämisessä."]}, khF=0;
  function homeW(g){var t=KH[(root.getAttribute('lang')||'et').slice(0,2)]||KH.et, m=d.querySelector('main'); if(!m)return 0;
    var box=d.createElement('div'); box.setAttribute('aria-hidden','true'); box.style.cssText='position:absolute;left:0;top:0;width:100%;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
    var hz=d.createElement('div'); hz.className='hero'; var hi=d.createElement('div'); hi.className='shell hero__in hero__in--doors';
    var eb=d.createElement('p'); eb.className='hero__eyebrow mono'; eb.textContent=t[0]; var h1=d.createElement('h1'); h1.className='hero__t';
    var rs=d.createElement('span'); rs.className='hero__t-rest'; rs.textContent=t[1]; h1.appendChild(rs);
    var gt=d.createElement('div'); gt.className='hgates hgates--onroad'; var sb=d.createElement('p'); sb.className='hero__sub'; sb.textContent=t[2];
    hi.appendChild(eb); hi.appendChild(h1); hi.appendChild(gt); hi.appendChild(sb); hz.appendChild(hi); box.appendChild(hz); m.appendChild(box);
    var sx=eb.getBoundingClientRect().left, rr=0, rg=d.createRange();
    [rs,sb].forEach(function(el){rg.selectNodeContents(el); [].forEach.call(rg.getClientRects(),function(q){rr=Math.max(rr,q.right);});});
    m.removeChild(box);
    if(!khF&&d.fonts&&d.fonts.status!=='loaded'){khF=1; d.fonts.ready.then(function(){dispatchEvent(new Event('resize'));});}   /* a face the block needs may only start loading now */
    return Math.round(((rr>sx+100)?Math.min(g.w0,rr-sx):g.w0)*.8);}
  function measure(){var g=window.__dock, vw=root.clientWidth, er=img.getBoundingClientRect(), top=mh.offsetHeight; fly.style.width=g.w+'px';
    var eb=g.wide&&d.querySelector('.hero__eyebrow'), sx=(vw-g.w)/2; if(eb&&getComputedStyle(eb).textAlign!=='center')sx=eb.getBoundingClientRect().left;
    var phd=pg&&d.querySelector('main .pagehead'); if(phd){var h1=phd.querySelector('h1')||phd; sx=h1.getBoundingClientRect().left;}   /* v51: inner pages — above the page title, on its left edge */   /* wide: stands right above the firm line */
    if(eb&&getComputedStyle(eb).textAlign!=='center'){   /* never wider than the text block under it (founder 08.12) */
      var rr=0, rg=d.createRange();
      [d.querySelector('.hero .hero__t-rest'),d.querySelector('.hero .hero__sub')].forEach(function(el){if(!el)return; rg.selectNodeContents(el); [].forEach.call(rg.getClientRects(),function(q){rr=Math.max(rr,q.right);});});
      var cw=(rr>sx+100)?Math.min(g.w0,rr-sx):g.w0; g.w=Math.round(cw*.8); g.h=Math.round(g.w*208/813);   /* and 20% smaller than that (founder 08.12) */
      root.style.setProperty('--dockH',(g.h+2*g.gap)+'px'); fly.style.width=g.w+'px';}
    if(pg&&g.wide){var hw=homeW(g); if(hw>0){g.w=hw; g.h=Math.round(g.w*208/813); root.style.setProperty('--dockH',(g.h+2*g.gap)+'px'); fly.style.width=g.w+'px';}}   /* v53 */
    /* v38 (founder 09.12: the room under the buttons looked right only in English): on a short wide screen the first screen
       fits the screen height in every language, as English does — first the air around the logo gives way, then the hero's
       inner spacing, then the logo itself (at most a quarter smaller). The road and the doors follow (one resize). */
    var hz=d.querySelector('.hero');
    if(g.wide&&hz&&!hz.classList.contains('hero--roadtall')){
      hz.classList.remove('hero--snug'); root.style.setProperty('--dockH',(g.h+2*g.gap)+'px');
      var uk=g.gap+'/'+g.h+'/0', vh=Math.min(KVH(),root.clientHeight||KVH()), O=hz.offsetHeight-vh;
      if(O>0){g.gap=Math.max(14,g.gap-Math.ceil(O/2)); root.style.setProperty('--dockH',(g.h+2*g.gap)+'px'); O=hz.offsetHeight-vh;}
      if(O>0){hz.classList.add('hero--snug'); O=hz.offsetHeight-vh;}
      if(O>0){g.h=Math.max(Math.round(g.h*.75),g.h-O); g.w=Math.round(g.h*813/208); root.style.setProperty('--dockH',(g.h+2*g.gap)+'px'); fly.style.width=g.w+'px';}
      var fk=g.gap+'/'+g.h+'/'+(hz.classList.contains('hero--snug')?1:0);
      if(lastFit===null?fk!==uk:fk!==lastFit)requestAnimationFrame(function(){dispatchEvent(new Event('resize'));});
      lastFit=fk;}
    S={x:sx,y:top+g.gap,w:g.w,h:g.h}; barH=top;
    var nv=mh.querySelector('.nav'), a0=nv&&nv.querySelector('a');
    root.style.setProperty('--menuW','0px');
    if(!(nv&&nv.offsetWidth)){nv=mh.querySelector('#menu-btn'); a0=nv; if(nv&&nv.offsetWidth)root.style.setProperty('--menuW',(nv.offsetWidth+(parseFloat(getComputedStyle(nv.parentNode).columnGap)||12))+'px');}   /* the status keeps close to the languages while the menu stands in the logo's place */   /* v37 (founder 09.12): languages always at the right edge; the menu takes the logo's place */   /* only phones move the languages; larger screens move the menu alone */   /* small screens: the languages stand at the left edge first */   /* «menu» (founder's idea): the menu first stands where the logo will park, then steps aside */
    /* v51 ROOT CAUSE (menu never slid on desktop or in Chrome on phones): from the second measure on, the scroll-driven
       «docknav» animation is already on the menu, and an animation outranks the inline transform:none — so the menu was
       measured where the animation had put it (on the logo's place), the shift came out 0 and the slide vanished.
       Browsers without scroll-driven animations (Safari < 26, Firefox) took the inline style and slid fine. The animation
       is switched off for the reading. */
    if(a0&&root.getAttribute('data-dock')==='menu'&&nv.offsetWidth){nv.classList.add('dockmove');nv.style.animation='none';nv.style.transform='none'; var sh=a0.getBoundingClientRect().left-er.left; nv.style.transform='';nv.style.animation='';
      root.style.setProperty('--navShift',Math.max(0,sh).toFixed(1)+'px');} E={x:er.left,y:er.top,w:er.width,h:er.height};
    tx=d.querySelector('.hero__eyebrow')||(pg&&d.querySelector('main .pagehead h1'));   /* v53: the small title above it is gone */ var t0=tx?tx.getBoundingClientRect().top+(window.scrollY||0):1e4; txDoc=t0;   /* v40: read once here, never per frame */
    D=Math.max(80,Math.min((S.y+S.h)*.9,t0-top-8));
    var maxS=(root.scrollHeight||0)-KVH(); if(pg&&maxS<D)D=Math.max(1,maxS);   /* v51: a short page still ends docked */
    if(pg&&maxS<24){root.classList.remove('has-dock','dock-page'); return;}
    buildSD(); frame();}
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
  var raf=0;
  var cur=-1, last=0;   /* the logo follows the scroll softly: even a jerky scroll gives a smooth glide (founder 08.12) */
  function frame(ts){raf=0; var tgt=Math.max(0,Math.min(1,(window.scrollY||0)/D)), now=ts||performance.now(), dt=Math.min(1/30,Math.max(0,(now-last)/1000)); last=now;   /* v40: a late frame never jumps */
    if(cur<0||SD)cur=tgt; else cur+=(tgt-cur)*(1-Math.exp(-dt/.14));   /* SD: the compositor already follows the finger exactly */
    if(Math.abs(tgt-cur)<.0015)cur=tgt; else raf=requestAnimationFrame(frame);
    render();}
  function geomN(p,sy){
    var ex=1-Math.pow(1-p,3), ey=p*p;   /* it shrinks and slides over first, then rises into its place — never across the menu */
    var x=S.x+(E.x-S.x)*ex, w=S.w+(E.w-S.w)*ex, y=S.y+(E.y-S.y)*ey, k=w/S.w;
    if(tx&&p<1){var tt=txDoc-sy-10;   /* never over the text: the text below pushes the logo up, then makes it smaller */
      if(y+S.h*k>tt)y=Math.max(E.y,tt-S.h*k);
      if(y+S.h*k>tt){var w2=Math.max(E.w,(tt-y)/S.h*S.w); if(w2<w){var f=(w2-S.w)/((E.w-S.w)||-1); w=w2; k=w/S.w; x=S.x+(E.x-S.x)*f;}}}
    return {x:x,y:y,k:k};}
  function geom(p,sy){var q=geomN(p,sy); return 'translate3d('+q.x.toFixed(2)+'px,'+q.y.toFixed(2)+'px,0) scale('+q.k.toFixed(4)+')';}
  /* v40 (founder 09.12: the logo must glide however fast the scroll and however weak the device): where the browser can
     tie an animation to the scroll itself (scroll-driven animations), the flight and the menu's slide run on the compositor,
     frame-exact with the finger, untouched by anything the page is busy with. Elsewhere — the soft rAF follow below. */
  var SD=!!(window.CSS&&CSS.supports&&CSS.supports('animation-timeline: scroll()')), sdSt=null;
  function buildSD(){if(!SD||!S||!E)return; if(!sdSt){sdSt=d.createElement('style'); sdSt.id='dock-sd'; d.head.appendChild(sdSt);}
    var kf='', n=40; for(var i=0;i<=n;i++){var q=i/n; kf+=(q*100).toFixed(2)+'%{transform:'+geom(q,q*D)+'}';}
    var ns=parseFloat(getComputedStyle(root).getPropertyValue('--navShift'))||0;
    sdSt.textContent='@keyframes dockfly{'+kf+'}@keyframes docknav{from{transform:translateX('+(-ns).toFixed(1)+'px)}to{transform:translateX(0)}}'+
      '.has-dock .dockfly{animation:dockfly linear both;animation-timeline:scroll(root block);animation-range:0px '+D.toFixed(0)+'px}'+
      '[data-dock="menu"] .masthead .dockmove{animation:docknav linear both;animation-timeline:scroll(root block);animation-range:0px '+D.toFixed(0)+'px}';}
  var lastCut=-1;
  function render(){var p=Math.max(0,cur);
    if(!SD)fly.style.transform=geom(p,window.scrollY||0);
    if(iml){var q=geomN(p,SD?p*D:(window.scrollY||0)), cut=Math.max(0,Math.min(S.h,(barH-q.y)/q.k));   /* px of the logo (unscaled) above the bar's edge */
      if(Math.abs(cut-lastCut)>.25){lastCut=cut; fly.style.setProperty('--cut',cut.toFixed(1)+'px');}}
    /* --dp lives on the top bar only (a frame restyles the bar, not the page) and is written only when it changes */
    if(Math.abs(p-lastDp)>.0005||(p>=1)!==(lastDp>=1)){lastDp=p; mh.style.setProperty('--dp',p.toFixed(4)); root.classList.toggle('is-docked',p>=1);}}
  addEventListener('scroll',function(){if(!raf){last=performance.now(); raf=requestAnimationFrame(frame);}},{passive:true});   /* v40: frames only from rAF */
  addEventListener('resize',function(){requestAnimationFrame(measure);},{passive:true});
  fly.style.width=window.__dock.w+'px';
  if(img.complete)measure(); else img.addEventListener('load',measure);
  addEventListener('load',measure);
})();

/* v53: the studio credit «Born vN» — N is the site's own version, read from this script's ?v= (one source, never behind) */
(function(){var d=document, sc=d.querySelector('script[src*="assets/app.js"]'), m=sc&&/[?&]v=(\d+)/.exec(sc.getAttribute('src')||'');
  if(m)[].forEach.call(d.querySelectorAll('[data-born]'),function(el){el.textContent='Born v'+m[1];});})();
