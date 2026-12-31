
var KVH = (function () { var w = window.innerWidth, h = window.innerHeight, touch = false;
  try { touch = window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
  return function () { if (!touch || window.innerWidth !== w) { w = window.innerWidth; h = window.innerHeight; } return h; }; })();
window.__kahHz=function(hero,h){var e=hero&&hero.querySelector('.hero__eyebrow'); if(!e||!e.offsetHeight)return Math.max(150,h*.3);
  var y=e.getBoundingClientRect().bottom-hero.getBoundingClientRect().top+6; return y>60?y:Math.max(150,h*.3);};
(function(){
  var d=document, root=d.documentElement;
  var home=!!d.querySelector('.hero .hgates--onroad'), pg=!home&&!!d.querySelector('main .pagehead');
  if(!(home||pg)||!d.querySelector('.masthead .brand img'))return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var v=(location.search.match(/[?&]dock=(\w+)/)||[])[1]||root.getAttribute('data-dock')||'menu';
  root.setAttribute('data-dock',v); root.classList.add('has-dock'); if(pg)root.classList.add('dock-page');
  function size(){var vw=root.clientWidth, wide=vw>=1000||(innerWidth>KVH()*1.2&&KVH()>=560);
    var w=Math.round(wide?Math.min(vw*.36,620):Math.min(vw*.84,440)), h=Math.round(w*208/813), gap=wide?28:16;   
    window.__dock={w:w,h:h,w0:w,gap:gap,wide:wide}; root.style.setProperty('--dockH',(h+2*gap)+'px');}
  size(); addEventListener('resize',size,{passive:true});
})();
(function () {
  document.documentElement.classList.remove('no-js');   
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var d = document;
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
        if (r.bottom < 0) { t = false; return; }   
        var p = Math.min(1, Math.max(0, -r.top / span));
        hero.style.setProperty('--seal', p.toFixed(3));   
        t = false;
      });
    };
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run, { passive: true });
    run();
  })();
  (function hours() {
    var chips = d.querySelectorAll('[data-fx="hours"]');
    var nows = d.querySelectorAll('[data-fx="now"]');   
    if (!chips.length && !nows.length) return;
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
    var when = state === 'open' ? 'open' : (weekend || (now.day === 'Fri' && mins >= 1080)) ? 'monday' : (mins < 540 ? 'today' : 'tomorrow');
    nows.forEach(function (n) { var s = n.getAttribute('data-' + when); if (s) n.textContent = s; });
    chips.forEach(function (c) { c.hidden = true; c.removeAttribute('data-state'); });
    if (false) chips.forEach(function (c) {
      if (state !== 'open') { c.hidden = true; c.removeAttribute('data-state'); return; }
      c.hidden = false;
      c.setAttribute('data-state', 'open');
      var t = c.querySelector('.chip__t');
      if (t) t.textContent = c.getAttribute('data-open') || '';
    });
  })();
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
  var form = d.getElementById('claim');
  if (form) {
    form.noValidate = true;   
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
      pin.removeAttribute('name');   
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
        if (!ownHost) { sending = false; idle(); showDone('fail'); return; }
        btn.textContent = A('data-sending') || btnText;
        say('busy', A('data-sending'));
        if (!canFetch) { HTMLFormElement.prototype.submit.call(form); return; }   
        post().then(function (ok) {
          sending = false; idle(); say('', '');
          showDone(ok ? 'sent' : 'fail');
        });
      });
    });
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
window.RW_CFG={rows:[[9.85,0,-3.1,3.1,true,{mul:1.13}],[0,0,-3.1,3.1,false],[0,0,-3.1,3.1,false,{mul:1.12}]],chain:.3,headFog:22,uniform:620,base:{fl:30,fn:13,fg:17,pic:34,gap:10,padX:28,padT:9,padB:18,stop:8},tall:1.08};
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
  function kBusy(){var k=window.__kload2,s=k&&k.state;return s==='wait'||s==='prep'||s==='run';}
  function place(){ if(placed&&kBusy()){ if(!plT)plT=setInterval(function(){if(!kBusy()){clearInterval(plT);plT=0;place0();}},100); return; } placed=1; place0(); }
  window.__kahFlushPlace=function(){ if(plT){clearInterval(plT);plT=0;} if(!placed){placed=1;} place0(); };   
  function place0(){return window.__bez?window.__bez(place1):place1();}
  function place1(){
    var w=hero.clientWidth, wide=w>=1000||(LAND.matches&&KVH()>=560), tall=!wide;   
    box.classList.add('is-road'); box.classList.toggle('is-road--tall',tall); var rows=box.querySelectorAll('.rw');
    var TXT=hero.querySelectorAll('.hero__in>:not(.hgates)');
    [].forEach.call(TXT,function(el){el.style.maxWidth='';});
    var h, hy, vx, camH, F;
    function P(X,z){var s=F/z;return [vx+(X+.00018*z*z)*s, hy+camH*s];}
    function cam(){
      if(tall){var S=box.clientHeight, ox=box.getBoundingClientRect().left-hero.getBoundingClientRect().left;
        var lsc=innerWidth>KVH()*1.2;   
        h=S; hy=lsc?-1.1*S:(C.tallHz||Math.round(14+(C.headFog||22)+((box.querySelector('.gates__h')||{}).offsetHeight||16)/2));       vx=w/2-ox; F=.8*w; camH=Math.max(1.2,Math.min(60,3.5*(h-hy)/((lsc?.5:(C.tallHalf||.61))*w))); box.dataset.hy=hy.toFixed(1); return;}
      h=hero.clientHeight; hy=window.__kahHz(hero,h); vx=w*.66; camH=Math.max(1.2,Math.min(6,3.5*(h-hy)/(.3*w))); F=.8*w;}
    hero.classList.toggle('hero--roadtall',tall);
    if(tall){box.style.left='';box.style.top='';
      var cb0=document.querySelector('.callbar'), cbh0=0;
      if(cb0&&getComputedStyle(cb0).display!=='none'&&getComputedStyle(cb0).position==='fixed')cbh0=cb0.getBoundingClientRect().height;
      var top0=box.getBoundingClientRect().top-hero.getBoundingClientRect().top;
      var low=Math.max(220,Math.min(300,KVH()-75-cbh0-(C.foldGap||18)));
      if(fitS){box.style.height=fitS+'px';} else   
      box.style.height=Math.round(Math.max(low,Math.min(w*(C.tallK||1.0),KVH()-top0-cbh0-(C.foldGap||18))))+'px';}
    else box.style.height='';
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
      var UW=C.uniform, B=BASE, u, n;
      var z0=ROWS[0][0], cb=document.querySelector('.callbar'), cbH=0;
      if(cb&&getComputedStyle(cb).display!=='none'&&getComputedStyle(cb).position==='fixed')cbH=cb.getBoundingClientRect().height;
      var foldY=KVH()-(window.__bez?0:hr.top+(window.scrollY||0))-cbH-(C.foldGap||18);   
      var tailY=foldY-(C.tailGap||40);   
      if(!tall&&innerWidth>=1000&&KVH()>=560&&tailY-hy>40)z0=Math.min(C.zMax||16,Math.max(z0,camH*F/(tailY-hy)));
      if(tall)z0=camH*F/(h-hy-Math.max(44,h*.14)); box.dataset.z0=z0.toFixed(3);   
      var kFar=tall?(C.tallFar||1.55):Math.min(1.3,z0/ROWS[0][0]);   
      var kT=tall?Math.max(1,Math.min(1.2,360/(h-hy))):1;   
      function mulOf(i,k){return ((ROWS[i][5]&&ROWS[i][5].mul)||1)*(i&&(k==='fg'||k==='fn')?kFar:1)*(i&&(k==='fl'||k==='pic')?kT:1);}
      function setAll(u){[].forEach.call(rows,function(r,i){r.style.width=UW+'px';r.style.height='auto';r.style.transform='none';
        for(var k in B)r.style.setProperty('--'+k,(B[k]*u*(k==='padX'?1:mulOf(i,k))).toFixed(2)+'px');});}
      [].forEach.call(rows,function(r,i){r.classList.toggle('rw--short',!ROWS[i][4]);});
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
        z2=z1+(z2-z1)*Math.max(i?.85:.5,need/H);   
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
      if(!tall){var ebq=hero.querySelector('.hero__eyebrow'); if(ebq){var erq=ebq.getBoundingClientRect(), brq=box.getBoundingClientRect(); hd.style.top=(erq.top+erq.height/2-brq.top-hd.offsetHeight/2)+'px';}}}   
    else{hd.style.left=(far[0][0]+(C.headDx||40))+'px'; hd.style.top=(far[0][1]-30)+'px';}
    var zN=F*camH/(h-hy)*1.01;
    [].forEach.call(box.querySelectorAll('.rw-plane'),function(el){var a=el.getAttribute('data-q').split(',').map(Number),
      z1=a[0]||zN, z2=a[1], X1=a[2], X2=a[3], W=Math.round((X2-X1)*100), H=Math.round((z2-z1)*100);
      el.style.width=W+'px'; el.style.height=H+'px'; el.style.transform=homo(W,H,[P(X1,z2),P(X2,z2),P(X2,z1),P(X1,z1)]);});
    function band(X0,X1,za,zb){var a=[],b=[],z,st=Math.min(.5,(zb-za)/4);for(z=za;z<zb+st*.5;z+=st){a.push(P(X0,Math.min(z,zb)));b.unshift(P(X1,Math.min(z,zb)));}
      return 'M'+a.concat(b).map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}).join('L')+'Z';}
    [].forEach.call(box.querySelectorAll('svg[data-road]'),function(svg){svg.setAttribute('width',w);svg.setAttribute('height',h);
      [].forEach.call(svg.querySelectorAll('[data-band]'),function(p){var a=p.getAttribute('data-band').split(',').map(Number);
        if(p.classList.contains('rw__wet'))a[0]=-3.27,a[1]=3.27;   
        p.setAttribute('d',band(a[0],a[1],a[2]||zN,a[3]||34));});});
    box.dataset.zf=(zPrev||0).toFixed(3);   
    if(tall&&!fitS&&hy<0){   
      var far0=quads[quads.length-1], topY=Math.min(far0[0][1],far0[1][1]), S0=box.clientHeight, gapT=C.tallTop||10;
      if(topY>gapT+4){fitS=Math.max(200,Math.round(S0-(topY-gapT))); place0(); fitS=null; return;}
    }
    hero.dispatchEvent(new CustomEvent('rw:layout',{detail:{P:P,w:w,h:h,hy:hy,vx:vx,camH:camH,F:F,zN:zN,quads:quads,rows:ROWS,box:box}}));
  }
  place(); addEventListener('resize',place); addEventListener('load',place); setTimeout(place,400); if(document.fonts)document.fonts.ready.then(place);
})();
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
(function(){
  var d=document, root=d.documentElement; if(!root.classList.contains('has-dock'))return;
  var brand=d.querySelector('.masthead .brand'), img=brand.querySelector('img'), mh=d.querySelector('.masthead');
  var fly=d.createElement('div'); fly.className='dockfly'; fly.setAttribute('aria-hidden','true');
  var im=img.cloneNode(); im.removeAttribute('fetchpriority'); im.alt=''; im.removeAttribute('width'); im.removeAttribute('height');
  fly.appendChild(im); var pg=root.classList.contains('dock-page'), iml=null;
  if(pg){iml=im.cloneNode(); iml.className='dk-l'; iml.src=(img.currentSrc||img.src).replace('logo-2026-dark.svg','logo-2026-light.svg'); fly.appendChild(iml);}
  var sh=brand.querySelector('.sheen'); if(sh)fly.appendChild(sh.cloneNode(true)); d.body.appendChild(fly);   
  root.style.setProperty('--logoUrl','url("'+(img.currentSrc||img.src)+'")');
  var S,E,D,tx,lastFit=null,txDoc=1e4,lastDp=-1,barH=0;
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
    if(!khF&&d.fonts&&d.fonts.status!=='loaded'){khF=1; d.fonts.ready.then(function(){dispatchEvent(new Event('resize'));});}   
    return Math.round(((rr>sx+100)?Math.min(g.w0,rr-sx):g.w0)*.8);}
  function measure(){var g=window.__dock, vw=root.clientWidth, er=img.getBoundingClientRect(), top=mh.offsetHeight; fly.style.width=g.w+'px';
    var eb=g.wide&&d.querySelector('.hero__eyebrow'), sx=(vw-g.w)/2; if(eb&&getComputedStyle(eb).textAlign!=='center')sx=eb.getBoundingClientRect().left;
    var phd=pg&&d.querySelector('main .pagehead'); if(phd){var h1=phd.querySelector('h1')||phd; sx=h1.getBoundingClientRect().left;}      
    if(eb&&getComputedStyle(eb).textAlign!=='center'){   
      var rr=0, rg=d.createRange();
      [d.querySelector('.hero .hero__t-rest'),d.querySelector('.hero .hero__sub')].forEach(function(el){if(!el)return; rg.selectNodeContents(el); [].forEach.call(rg.getClientRects(),function(q){rr=Math.max(rr,q.right);});});
      var cw=(rr>sx+100)?Math.min(g.w0,rr-sx):g.w0; g.w=Math.round(cw*.8); g.h=Math.round(g.w*208/813);   
      root.style.setProperty('--dockH',(g.h+2*g.gap)+'px'); fly.style.width=g.w+'px';}
    if(pg&&g.wide){var hw=homeW(g); if(hw>0){g.w=hw; g.h=Math.round(g.w*208/813); root.style.setProperty('--dockH',(g.h+2*g.gap)+'px'); fly.style.width=g.w+'px';}}   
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
    if(!(nv&&nv.offsetWidth)){nv=mh.querySelector('#menu-btn'); a0=nv; if(nv&&nv.offsetWidth)root.style.setProperty('--menuW',(nv.offsetWidth+(parseFloat(getComputedStyle(nv.parentNode).columnGap)||12))+'px');}               
    if(a0&&root.getAttribute('data-dock')==='menu'&&nv.offsetWidth){nv.classList.add('dockmove');nv.style.animation='none';nv.style.transform='none'; var sh=a0.getBoundingClientRect().left-er.left; nv.style.transform='';nv.style.animation='';
      root.style.setProperty('--navShift',Math.max(0,sh).toFixed(1)+'px');} E={x:er.left,y:er.top,w:er.width,h:er.height};
    tx=d.querySelector('.hero__eyebrow')||(pg&&d.querySelector('main .pagehead h1'));    var t0=tx?tx.getBoundingClientRect().top+(window.scrollY||0):1e4; txDoc=t0;   
    D=Math.max(80,Math.min((S.y+S.h)*.9,t0-top-8));
    var maxS=(root.scrollHeight||0)-KVH(); if(pg&&maxS<D)D=Math.max(1,maxS);   
    if(pg&&maxS<24){root.classList.remove('has-dock','dock-page'); return;}
    buildSD(); frame();}
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
  var raf=0;
  var cur=-1, last=0;   
  function frame(ts){raf=0; var tgt=Math.max(0,Math.min(1,(window.scrollY||0)/D)), now=ts||performance.now(), dt=Math.min(1/30,Math.max(0,(now-last)/1000)); last=now;   
    if(cur<0||SD)cur=tgt; else cur+=(tgt-cur)*(1-Math.exp(-dt/.14));   
    if(Math.abs(tgt-cur)<.0015)cur=tgt; else raf=requestAnimationFrame(frame);
    render();}
  function geomN(p,sy){
    var ex=1-Math.pow(1-p,3), ey=p*p;   
    var x=S.x+(E.x-S.x)*ex, w=S.w+(E.w-S.w)*ex, y=S.y+(E.y-S.y)*ey, k=w/S.w;
    if(tx&&p<1){var tt=txDoc-sy-10;   
      if(y+S.h*k>tt)y=Math.max(E.y,tt-S.h*k);
      if(y+S.h*k>tt){var w2=Math.max(E.w,(tt-y)/S.h*S.w); if(w2<w){var f=(w2-S.w)/((E.w-S.w)||-1); w=w2; k=w/S.w; x=S.x+(E.x-S.x)*f;}}}
    return {x:x,y:y,k:k};}
  function geom(p,sy){var q=geomN(p,sy); return 'translate3d('+q.x.toFixed(2)+'px,'+q.y.toFixed(2)+'px,0) scale('+q.k.toFixed(4)+')';}
  var SD=!!(window.CSS&&CSS.supports&&CSS.supports('animation-timeline: scroll()')), sdSt=null;
  function buildSD(){if(!SD||!S||!E)return; if(!sdSt){sdSt=d.createElement('style'); sdSt.id='dock-sd'; d.head.appendChild(sdSt);}
    var kf='', n=40; for(var i=0;i<=n;i++){var q=i/n; kf+=(q*100).toFixed(2)+'%{transform:'+geom(q,q*D)+'}';}
    var ns=parseFloat(getComputedStyle(root).getPropertyValue('--navShift'))||0;
    sdSt.textContent='@keyframes dockfly{'+kf+'}@keyframes docknav{from{transform:translateX('+(-ns).toFixed(1)+'px)}to{transform:translateX(0)}}'+
      '.has-dock .dockfly{animation:dockfly linear both;animation-timeline:scroll(root block);animation-range:0px '+D.toFixed(0)+'px}'+
      '[data-dock="menu"] .masthead .dockmove{animation:docknav linear both;animation-timeline:scroll(root block);animation-range:0px '+D.toFixed(0)+'px}';}
  var lastCut=-1;
  function render(){if(!S||!E)return; var p=Math.max(0,cur);
    if(!SD)fly.style.transform=geom(p,window.scrollY||0);
    if(iml){var q=geomN(p,SD?p*D:(window.scrollY||0)), cut=Math.max(0,Math.min(S.h,(barH-q.y)/q.k));   
      if(Math.abs(cut-lastCut)>.25){lastCut=cut; fly.style.setProperty('--cut',cut.toFixed(1)+'px');}}
    if(Math.abs(p-lastDp)>.0005||(p>=1)!==(lastDp>=1)){lastDp=p; mh.style.setProperty('--dp',p.toFixed(4)); root.classList.toggle('is-docked',p>=1);}}
  addEventListener('scroll',function(){if(!raf){last=performance.now(); raf=requestAnimationFrame(frame);}},{passive:true});   
  addEventListener('resize',function(){requestAnimationFrame(measure);},{passive:true});
  fly.style.width=window.__dock.w+'px';
  if(img.complete)measure(); else img.addEventListener('load',measure);
  addEventListener('load',measure);
})();
(function(){var d=document, sc=d.querySelector('script[src*="assets/app.js"]'), m=sc&&/[?&]v=(\d+)/.exec(sc.getAttribute('src')||'');
  if(m)[].forEach.call(d.querySelectorAll('[data-born]'),function(el){el.textContent='Born v'+m[1];});})();
