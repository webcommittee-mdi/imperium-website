// Behaviour shared by every page. Bundled into one cached file by Astro.
// Loops run only while their element is on screen and the tab is visible.

// Menu: the button opens and closes it. Esc, a tap outside or following a link closes it.
(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('nav'); if (!btn || !nav) return;
  function set(open, focus) { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Close' : 'Menu'); if (focus) btn.focus(); }
  btn.addEventListener('click', function () { set(!nav.classList.contains('open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) set(false, true); });
  document.addEventListener('pointerdown', function (e) { if (nav.classList.contains('open') && !e.target.closest('.site-header .bar')) set(false); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
})();

// Runs fn 12 times a second, only while the element is on screen and the tab is visible.
function filmClock(el, fn) {
  var t0 = performance.now(), timer = 0, seen = false;
  function update() { var run = seen && !document.hidden; if (run && !timer) timer = setInterval(function () { fn(performance.now() - t0); }, 1000 / 12); if (!run && timer) { clearInterval(timer); timer = 0; } }
  new IntersectionObserver(function (es) { seen = es[0].isIntersecting; update(); }).observe(el);
  document.addEventListener('visibilitychange', update);
}
function timecode(ms) {
  var f = Math.floor(ms / (1000 / 12)), s = Math.floor(f / 12), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  return p2(Math.floor(s / 3600) % 100) + ':' + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60) + ':' + p2(f % 12);
}

(function () {
  var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  // Hero timecode ticks at 12 fps. Static under reduced motion.
  var tcEl = document.getElementById('tc');
  if (tcEl && !rm) filmClock(tcEl, function (ms) { tcEl.textContent = timecode(ms); });
  // Day panels: first tap opens a panel, second follows the link (digital skin).
  if (document.documentElement.dataset.skin === 'digital') document.querySelectorAll('.reel a.frame').forEach(function (f, i, all) {
    if (i === 1 || all.length === 1) f.classList.add('open');
    f.addEventListener('click', function (e) { if (!f.classList.contains('open')) { e.preventDefault(); e.stopImmediatePropagation(); all.forEach(function (x) { x.classList.toggle('open', x === f); }); } }, true);
    f.addEventListener('mouseenter', function () { if (fine) all.forEach(function (x) { x.classList.toggle('open', x === f); }); });
    f.addEventListener('focus', function () { all.forEach(function (x) { x.classList.toggle('open', x === f); }); });
  });
  function follow(el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }
  if (fine && !rm) document.querySelectorAll('a.ev, a.frame').forEach(follow);

  // Drag-to-scrub the film strip (mouse). Pinned reel: drag maps to page scroll. Plain strip: drag scrolls sideways.
  document.querySelectorAll('.reel .frames').forEach(function (fr) {
    fr.querySelectorAll('a').forEach(function (a) { a.draggable = false; });
    fr.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      var x0 = e.clientX, y0 = window.scrollY, l0 = fr.scrollLeft, on = false;
      var stick = document.querySelector('.reel-stick');
      var pinned = stick && getComputedStyle(stick).position === 'sticky';
      function mv(ev) {
        var dx = ev.clientX - x0;
        if (!on && Math.abs(dx) > 6) { on = true; fr.classList.add('dragging'); }
        if (!on) return;
        if (pinned) window.scrollTo(0, y0 - dx * 2.2); else fr.scrollLeft = l0 - dx;
      }
      function up() {
        document.removeEventListener('pointermove', mv);
        document.removeEventListener('pointerup', up);
        fr.classList.remove('dragging');
        // A drag is not a click: swallow the click that follows it.
        if (on) fr.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true });
      }
      document.addEventListener('pointermove', mv);
      document.addEventListener('pointerup', up);
    });
  });

  // Nautica film counter follows the round in view.
  var fc = document.querySelector('.film-counter .fc-n');
  if ('IntersectionObserver' in window && fc) {
    var rounds = [].slice.call(document.querySelectorAll('.rounds .round'));
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { var n = rounds.indexOf(en.target) + 1; fc.textContent = '0' + n; fc.classList.remove('tick'); void fc.offsetWidth; fc.classList.add('tick'); }
      });
    }, { rootMargin: '-35% 0px -35% 0px' });
    rounds.forEach(function (r) { io.observe(r); });
  }

  // Contact sheet loupe on gallery photos. The full photo loads on first hover; the one already on the page fills in until it arrives.
  if (fine) document.querySelectorAll('.photos button').forEach(function (b) {
    var im = b.querySelector('img'); if (!im) return;
    var lp = document.createElement('i'); lp.className = 'loupe'; lp.setAttribute('aria-hidden', 'true');
    b.appendChild(lp);
    b.addEventListener('pointerenter', function () {
      lp.style.backgroundImage = [b.dataset.full, im.currentSrc || im.src].filter(Boolean).map(function (u) { return 'url("' + u + '")'; }).join(', ');
    }, { once: true });
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      lp.style.left = x + 'px'; lp.style.top = y + 'px';
      lp.style.backgroundPosition = (x / r.width * 100) + '% ' + (y / r.height * 100) + '%';
    });
  });
})();

// Sticker motion: three parallax depths on scroll, pointer tilt, peel-and-drop drag. Mouse and pen only for tilt and drag. Reduced motion: no parallax, no tilt.
(function () {
  var all = [].slice.call(document.querySelectorAll('.stk')); if (!all.length) return;
  var rm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var max = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sticker-max'), 10) || 8;
  all.forEach(function (s, i) { s.dataset.depth = String(1 + (i % 3)); if (i >= max) s.hidden = true; });
  if (!rm) {
    var busy = false;
    var par = function () { busy = false; var h = innerHeight;
      all.forEach(function (s) { if (s.hidden) return; var r = s.getBoundingClientRect(); if (r.bottom < -100 || r.top > h + 100) return;
        var k = [0, .04, .08, .13][+s.dataset.depth], c = r.top + r.height / 2 - h / 2; s.style.setProperty('--py', (-c * k).toFixed(1) + 'px'); }); };
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(par); } }, { passive: true }); par();
  }
  if (!fine) return;
  all.forEach(function (s) {
    var drag = null;
    if (!rm) { s.addEventListener('pointermove', function (e) { if (drag) return; var r = s.getBoundingClientRect();
      s.style.setProperty('--tilty', (((e.clientX - r.left) / r.width - .5) * 24).toFixed(1) + 'deg'); s.style.setProperty('--tiltx', ((.5 - (e.clientY - r.top) / r.height) * 24).toFixed(1) + 'deg'); });
      s.addEventListener('pointerleave', function () { s.style.setProperty('--tiltx', '0deg'); s.style.setProperty('--tilty', '0deg'); }); }
    s.addEventListener('pointerdown', function (e) { e.preventDefault(); s.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, tx: parseFloat(s.style.getPropertyValue('--tx')) || 0, ty: parseFloat(s.style.getPropertyValue('--ty')) || 0 };
      s.classList.remove('dropped'); s.classList.add('peeled', 'dragging'); s.style.setProperty('--tiltx', '0deg'); s.style.setProperty('--tilty', '0deg'); });
    s.addEventListener('pointermove', function (e) { if (!drag) return; s.style.setProperty('--tx', (drag.tx + e.clientX - drag.x) + 'px'); s.style.setProperty('--ty', (drag.ty + e.clientY - drag.y) + 'px'); });
    function up() { if (!drag) return; drag = null; s.classList.remove('peeled', 'dragging'); if (!rm) { void s.offsetWidth; s.classList.add('dropped'); } }
    s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  });
})();

// Hero ticket: one ragged edge with two punched notches, shared by the body and the stub. Pressing the button tears the stub off for a moment.
(function () {
  var ticket = document.querySelector('.ticket'); if (!ticket) return;
  var body = ticket.querySelector('.tk-body'), stub = ticket.querySelector('.stub'), R = 11, DEPTH = 6, STEPS = 40, timer = 0;
  var jag = [], seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i <= STEPS; i++) jag.push(i % STEPS ? (i % 2 ? 2.5 : -2.5) + (rnd() * 3 - 1.5) : 0);
  function arc(cx, cy, from, to) {
    var out = [];
    for (var i = 0; i <= 6; i++) { var a = (from + (to - from) * i / 6) * Math.PI / 180; out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    return out;
  }
  function poly(points) { return 'polygon(' + points.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; }).join(',') + ')'; }
  function cut() {
    var w = body.offsetWidth, h = body.offsetHeight, edge = jag.map(function (y, i) { return [R + (w - 2 * R) * i / STEPS, y]; });
    // The body keeps a hair more than the stub takes, so no seam shows between them. The stub runs past its foot to leave room for shadows.
    body.style.clipPath = poly([[0, 0], [w, 0]].concat(arc(w, h - DEPTH, 270, 180), edge.map(function (p) { return [p[0], h - DEPTH + .6 + p[1]]; }).reverse(), arc(0, h - DEPTH, 360, 270)));
    var foot = stub.offsetHeight + 40;
    stub.style.clipPath = poly(arc(0, DEPTH, 90, 0).concat(edge.map(function (p) { return [p[0], DEPTH + p[1]]; }), arc(w, DEPTH, 180, 90), [[w, foot], [0, foot]]));
  }
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(cut); ro.observe(body); ro.observe(stub); }
  stub.querySelector('a').addEventListener('click', function () {
    clearTimeout(timer); ticket.classList.remove('torn'); void ticket.offsetWidth; ticket.classList.add('torn');
    timer = setTimeout(function () { ticket.classList.remove('torn'); }, 2200);
  });
})();

// Nav shrinks once the page scrolls.
(function () { var h = document.querySelector('.site-header'); if (!h) return; var f = function () { h.classList.toggle('scrolled', window.scrollY > 40); }; f(); addEventListener('scroll', f, { passive: true }); })();

// Day reel: while the section is pinned, scroll advances the frames and drives the REC timecode. Not run on phones or with reduced motion.
(function () {
  var pin = document.querySelector('.reel-pin'); if (!pin) return;
  var mq = matchMedia('(min-width:861px) and (prefers-reduced-motion:no-preference)'); if (!mq.matches) return;
  var reel = pin.querySelector('.reel'), frames = [].slice.call(pin.querySelectorAll('a.frame')), tc = pin.querySelector('.rh-tc');
  if (!reel || !frames.length || !tc) return;
  var cur = -1, busy = false, p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  function tick() {
    busy = false; var r = pin.getBoundingClientRect(), span = r.height - innerHeight; if (span <= 0) return;
    var p = Math.max(0, Math.min(1, -r.top / span)); var on = r.top < innerHeight * .5 && r.bottom > innerHeight * .5; document.body.classList.toggle('reel-on', on); if (r.top > innerHeight || r.bottom < 0) return;
    var idx = Math.min(frames.length - 1, Math.floor(p * frames.length));
    var s = Math.floor(p * 72), f = Math.floor((p * 72 - s) * 12);
    tc.textContent = '00:' + p2(Math.floor(s / 60)) + ':' + p2(s % 60) + ':' + p2(f);
    if (idx !== cur) { cur = idx; frames.forEach(function (x, i) { x.classList.toggle('open', i === idx); });
      reel.classList.remove('cut'); void reel.offsetWidth; reel.classList.add('cut'); }
  }
  addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(tick); } }, { passive: true }); tick();
})();

// REC HUD: running timecode (12 fps) and the scene number of the section in view. Static under reduced motion.
(function () {
  var tc = document.getElementById('rec-tc'), sc = document.getElementById('rec-sc'); if (!tc || !sc) return;
  var rm = matchMedia('(prefers-reduced-motion: reduce)').matches, p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  if (!rm) filmClock(tc, function (ms) { tc.textContent = timecode(ms); });
  var hero = document.querySelector('main .hero'); if (hero && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { document.body.classList.toggle('hero-in', es[0].intersectionRatio > .35); }, { threshold: [0, .35, 1] }).observe(hero);
  var scenes = [].slice.call(document.querySelectorAll('main .hero, main .page-hero, main .sec')); if (!scenes.length || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) sc.textContent = p2(scenes.indexOf(e.target) + 1); }); }, { rootMargin: '-45% 0px -50% 0px' });
  scenes.forEach(function (n) { io.observe(n); });
})();

(function(){
  var stks=[].slice.call(document.querySelectorAll('.stk')),bar=document.querySelector('.site-header .bar'),io;
  function watch(){
    if(!stks.length||!bar||!('IntersectionObserver' in window))return;
    if(io)io.disconnect();
    var top=Math.ceil(bar.getBoundingClientRect().bottom+10);
    io=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('nav-hide',e.intersectionRatio<0.98&&e.boundingClientRect.top<top+e.boundingClientRect.height)})},{rootMargin:'-'+top+'px 0px 0px 0px',threshold:[0,.98,1]});
    stks.forEach(function(s){io.observe(s)});
  }
  watch();addEventListener('resize',watch);
})();
(function(){
  var box=document.querySelector('.credits-scroll');
  if(!box||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var set=box.querySelector('.credits-set'),pos=0,hold=0,last=0,visible=false,SPEED=34;
  function hold_(ms){hold=performance.now()+ms}
  // Autoplay by default. Hover, focus (keyboard, click or tap) and manual scrolling hold the roll; it resumes shortly after the visitor moves on.
  box.addEventListener('pointerenter',function(e){if(e.pointerType!=='touch')hold_(1e9)});
  box.addEventListener('pointerleave',function(e){if(e.pointerType!=='touch')hold_(900)});
  box.addEventListener('wheel',function(){hold_(1e9)},{passive:true});
  box.addEventListener('touchstart',function(){hold_(1e9)},{passive:true});
  box.addEventListener('touchend',function(){hold_(1800)},{passive:true});
  box.addEventListener('touchcancel',function(){hold_(1800)},{passive:true});
  box.addEventListener('focusout',function(){hold=performance.now()+800});
  new IntersectionObserver(function(e){var was=visible;visible=e[0].isIntersecting;if(visible&&!was){last=performance.now();requestAnimationFrame(tick)}}).observe(box);
  function tick(t){
    var h=set.offsetHeight,dt=Math.min(.05,(t-last)/1000);last=t;
    if(!visible)return;
    if(h){
      var held=t<hold||box.matches(':focus-within');
      if(held){pos=box.scrollTop}else{pos+=SPEED*dt;box.scrollTop=pos}
      if(pos>=h){pos-=h;box.scrollTop=pos}
      else if(pos<=0&&box.scrollTop<=0&&held){pos=h;box.scrollTop=pos}
    }
    requestAnimationFrame(tick)
  }
})();

// Home hero film: plays once on every load and holds the last frame. Reduced motion, data saver or a
// blocked play show that frame as a still. File addresses are read from the page, not written here.
(function () {
  var v = document.querySelector('.hero-film video'), img = document.querySelector('.hero-film img');
  if (!v || !img) return;
  var still = function () { v.poster = img.src; };
  var net = navigator.connection || {};
  if (net.saveData || /2g/.test(net.effectiveType || '') || matchMedia('(prefers-reduced-motion: reduce)').matches) { still(); return; }
  v.muted = true;
  v.querySelector('source:last-of-type').addEventListener('error', still);
  var start = function () { var p = v.play(); if (p) p.catch(still); };
  if (document.hidden) document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); }, { once: true });
  else start();
})();
