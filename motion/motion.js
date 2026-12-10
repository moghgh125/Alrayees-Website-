/* Motion layer (GSAP 3.13 + ScrollTrigger). If anything here fails the page falls back to its finished, static state. */
(() => {
  const root = document.documentElement, { $, $$ } = window.AR || {};
  const release = () => root.classList.remove('m-pre');
  if (!window.gsap || !window.ScrollTrigger || !window.AR) return release();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return release();
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- shared timing + helpers ---------- */
  const OUT = 'expo.out', IO = 'expo.inOut', SOFT = 'power3.out';
  const el = (tag, cls, parent, before) => { const n = document.createElement(tag); n.className = cls; if (parent) before ? parent.insertBefore(n, before) : parent.append(n); return n; };
  /* words only: Arabic letters join, so nothing is ever split inside a word */
  const live = new Set();
  const split = node => {
    const html = node.innerHTML, words = [];
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 1) return walk(c);
      if (c.nodeType !== 3) return;
      const f = document.createDocumentFragment();
      c.data.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) return f.append(t);
        const o = el('span', 'w'), i = el('span', '', o); i.textContent = t; words.push(i); f.append(o);
      });
      c.replaceWith(f);
    });
    walk(node);
    const s = { words, revert: () => { if (live.delete(s)) node.innerHTML = html; } };
    live.add(s);
    return s;
  };
  /* groups words into the lines the browser actually laid out */
  const lines = words => { const m = new Map(); words.forEach(w => { const t = w.parentElement.offsetTop; m.set(t, [...(m.get(t) || []), w]); }); return [...m.values()]; };
  const rise = (tl, node, at, o = {}) => { const s = split(node); tl.fromTo(s.words, { yPercent: 128 }, { yPercent: 0, duration: o.d || 1.05, ease: OUT, stagger: o.s || .07, onComplete: s.revert }, at); return s; };
  const byLine = (tl, node, at, o = {}) => { const s = split(node); lines(s.words).forEach((ln, i) => tl.fromTo(ln, { yPercent: o.y || 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .9, ease: SOFT }, at + i * .09)); tl.call(s.revert, null, '>'); return s; };
  const drawIcon = (tl, svg, at) => $$('path,circle,rect,line,polyline', svg).forEach((p, i) => { const L = p.getTotalLength(); tl.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, at + i * .06); });
  const scene = (trigger, start = 'top 74%') => gsap.timeline({ scrollTrigger: { trigger, start } });
  const diamond = (x, y, r) => `polygon(${x}px ${y - r}px, ${x + r}px ${y}px, ${x}px ${y + r}px, ${x - r}px ${y}px)`;

  let introPlayed = false, S;
  const R = {};
  const ready = Promise.race([Promise.all([document.fonts.ready, $('.hero-bg').decode().catch(() => 0)]), new Promise(r => setTimeout(r, 1100))]);

  /* any failure: stop everything and put every inline style and text back exactly as it was authored */
  const authored = new Map($$('#site *').map(n => [n, n.getAttribute('style')]));
  const fail = e => {
    console.error('[motion] falling back to the static page:', e);
    ScrollTrigger.getAll().forEach(t => t.kill());
    gsap.globalTimeline.getChildren().forEach(t => t.kill());
    [...live].forEach(s => s.revert());
    $$('#site *').forEach(n => { const v = authored.get(n); v == null ? n.removeAttribute('style') : n.setAttribute('style', v); });
    $$('.stats-line,.stat-rule,.tab-pill,.nav-ind,.co-dim,.co-glare,.shine,.lit').forEach(n => { n.hidden = true; });
    $('#cards').classList.remove('stack'); AR.stack = null; root.classList.remove('m-on'); release();
  };
  try { buildHero(); buildPhoto(); buildRoutes(); } catch (e) { return fail(e); }      // before first paint, so nothing moves later
  ready.then(() => { try { start(); } catch (e) { fail(e); } });

  function start() {
    root.classList.add('m-on');
    $$('.dd-item').forEach((n, i) => n.style.setProperty('--n', i));
    $$('.op-pin').forEach((n, i) => n.style.setProperty('--n', i));

    const mm = gsap.matchMedia();
    mm.add({ desk: '(min-width:1025px)', mob: '(max-width:1024px)', fine: '(hover:hover) and (pointer:fine)', tall: '(min-height:620px)' }, c => {
      const q = c.conditions, undo = [];
      hero(q, undo); stats(q); companies(q, undo); about(q); presence(q, undo); cta(q, undo); footer();
      tabsPill(undo); navIndicator(q, undo);
      if (q.fine && q.desk) magnetic(undo);
      return () => { undo.forEach(f => f()); [...live].forEach(s => s.revert()); };
    });
    addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* ================= 01 HERO — diamond aperture, the tower lights up ================= */

  function buildHero() {
    const heroEl = $('.hero'), imgs = $$('.hero-bg', heroEl), sc = el('div', 'hero-scene');
    heroEl.prepend(sc);
    const zoom = el('div', 'hero-scene', sc); zoom.append(...imgs);      // entrance scale lives here, scroll offset on sc: never on one element
    const lit = el('div', 'hero-bg lit', zoom), up = el('div', 'lit-up', lit), spot = el('div', 'lit-spot', lit);
    const mk = p => { const i = el('img', 'lit-in', p); i.src = imgs[0].getAttribute('src'); i.alt = ''; return i; };
    const upImg = mk(up), spotImg = mk(spot);
    const shine = el('span', 'shine', $('.hero-mark'));
    S = { heroEl, sc, zoom, lit, up, spot, upImg, spotImg, shine, mark: $('.hero-mark'), polys: $$('.hero-mark polygon'), logo: $('.hero-mark > img'), content: $('.hero-content') };
  }
  function hero(q, undo) {
    const { heroEl, sc, lit, up, spot, spotImg, mark, polys, logo, content } = S;
    gsap.set(lit, { display: q.desk ? 'block' : 'none' });
    if (!introPlayed) {
      introPlayed = true;
      const h = heroEl.getBoundingClientRect(), m = mark.getBoundingClientRect();
      const x = m.left + m.width / 2 - h.left, y = m.top + m.height / 2 - h.top, R = heroEl.offsetWidth + heroEl.offsetHeight, o = { r: m.width * .42 };
      const tl = gsap.timeline({ defaults: { ease: OUT } });
      gsap.set(sc, { clipPath: diamond(x, y, o.r) });
      release();
      /* 1. the brand diamond draws itself, then becomes the aperture that opens on the tower */
      polys.forEach((p, i) => { const L = p.getTotalLength(); tl.fromTo(p, { strokeDasharray: L, strokeDashoffset: i % 2 ? -L : L }, { strokeDashoffset: 0, duration: 1.15, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, i * .05); });
      tl.to(o, { r: R, duration: 1.45, ease: 'power3.inOut', onUpdate: () => { sc.style.clipPath = diamond(x, y, o.r); }, onComplete: () => gsap.set(sc, { clearProps: 'clipPath' }) }, .05);
      tl.fromTo(S.zoom, { scale: 1.07, transformOrigin: '30% 60%' }, { scale: 1, duration: 1.9, ease: 'power3.out', clearProps: 'all' }, .05);
      /* 2. logo is unveiled from its base, light crosses the gold once */
      tl.fromTo(logo, { clipPath: 'inset(100% 0% 0% 0%)', y: 14 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.1, clearProps: 'clipPath,transform' }, .2);
      tl.fromTo(S.shine, { '--shine': '-80%' }, { '--shine': '80%', duration: 1.3, ease: 'power2.inOut' }, 1.05);
      /* 3. words: title rises, subtitle is wiped in reading direction, paragraph follows line by line */
      const [h1, sub, lead, acts] = content.children;
      rise(tl, h1, .25, { d: 1.15, s: .12 });
      tl.fromTo(sub, { clipPath: 'inset(-10% -2% -10% 100%)', x: 18 }, { clipPath: 'inset(-10% -2% -10% -2%)', x: 0, duration: 1.1, clearProps: 'clipPath,transform' }, .5);
      byLine(tl, lead, .65);
      tl.fromTo(acts.children, { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, stagger: .09, clearProps: 'transform,opacity,visibility' }, .85);
      tl.fromTo('.nav-wrap > *', { y: -18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, stagger: .07, clearProps: 'all' }, .15);
      /* 4. twilight: the glass lights floor by floor, then settles back to the photo */
      if (q.desk) {
        tl.fromTo(up, { '--l': '-24%', opacity: .62 }, { '--l': '100%', duration: 1.8, ease: 'power1.inOut' }, .75);
        tl.to(up, { opacity: 0, duration: 1.6, ease: 'power1.inOut' }, 2);
      }
      S.intro = tl;
    }
    /* leaving: the outlines open and pass the viewer, the tower lags behind */
    const out = gsap.timeline({ scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: true } });
    out.fromTo(sc, { y: 0 }, { y: () => heroEl.offsetHeight * (q.desk ? .16 : .08), ease: 'none', duration: 1 }, 0)
      .fromTo(mark, { y: 0 }, { y: -90, ease: 'none', duration: 1 }, 0)
      .fromTo(polys, { scale: 1, opacity: 1, transformOrigin: '50% 50%' }, { scale: i => (i % 2 ? 1.14 : 1.42), opacity: 0, ease: 'none', duration: .8 }, 0)
      .fromTo(content, { y: 0, opacity: 1 }, { y: -50, opacity: .1, ease: 'none', duration: .8 }, .1);
    if (!(q.fine && q.desk)) return;
    /* pointer: the mark turns in depth; a soft light follows the cursor across the glass */
    const rx = gsap.quickTo(mark, 'rotationX', { duration: .9, ease: SOFT }), ry = gsap.quickTo(mark, 'rotationY', { duration: .9, ease: SOFT });
    const px = gsap.quickTo(polys, 'x', { duration: 1.1, ease: SOFT }), py = gsap.quickTo(polys, 'y', { duration: 1.1, ease: SOFT });
    const sx = gsap.quickTo(spot, 'x', { duration: .5, ease: SOFT }), sy = gsap.quickTo(spot, 'y', { duration: .5, ease: SOFT });
    const ix = gsap.quickTo(spotImg, 'x', { duration: .5, ease: SOFT }), iy = gsap.quickTo(spotImg, 'y', { duration: .5, ease: SOFT });
    let box = null;
    const measure = () => { const l = lit.getBoundingClientRect(), h = heroEl.getBoundingClientRect(); box = { x: l.left - h.left, y: l.top - h.top, w: lit.offsetWidth, h: lit.offsetHeight }; gsap.set(spotImg, { width: box.w, height: box.h }); };
    const move = e => {
      const r = heroEl.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
      ry(nx * 16); rx(-ny * 12); px(nx * 8); py(ny * 6);
      if (!box) measure();
      const x = e.clientX - r.left - box.x - 230, y = e.clientY - r.top - box.y - 230;
      sx(x); sy(y); ix(-x); iy(-y);
      const on = e.clientX - r.left > box.x + box.w * .27 && e.clientX - r.left < box.x + box.w * .56;
      gsap.to(spot, { opacity: on ? 1 : 0, duration: .5, overwrite: 'auto' });
    };
    const leave = () => { rx(0); ry(0); px(0); py(0); gsap.to(spot, { opacity: 0, duration: .6, overwrite: 'auto' }); };
    const rs = () => { box = null; };
    heroEl.addEventListener('pointermove', move); heroEl.addEventListener('pointerleave', leave); addEventListener('resize', rs);
    undo.push(() => { heroEl.removeEventListener('pointermove', move); heroEl.removeEventListener('pointerleave', leave); removeEventListener('resize', rs); });
  }

  /* ================= 02 STATS — a ruled line is drawn, figures count along it ================= */
  function stats(q) {
    const row = $('.stats-row'), cells = $$('.stat', row);
    $('.stats-line', row) || el('span', 'stats-line', row);
    cells.slice(1).forEach(c => $('.stat-rule', c) || el('span', 'stat-rule', c));
    const head = scene('.stats .sec-head');
    head.fromTo('.stats .eyebrow', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: .9, ease: OUT, clearProps: 'clipPath' }, 0);
    rise(head, $('.stats h2'), .1); byLine(head, $('.stats .sec-lead'), .35);
    const tl = scene(row, 'top 80%');
    tl.fromTo('.stats-line', { scaleX: 0 }, { scaleX: 1, duration: 1.3, ease: IO }, 0);
    cells.forEach((c, i) => {
      const at = .25 + i * .16, n = $('.stat-n', c), to = +n.dataset.count, pre = n.dataset.prefix || '', o = { v: 0 };
      const w = n.offsetWidth; gsap.set(n, { minWidth: w, textAlign: 'right' });
      const rule = $('.stat-rule', c);
      if (rule && q.desk) tl.fromTo(rule, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: OUT }, at);
      tl.fromTo(n, { clipPath: 'inset(0 0 100% 0)', y: 26 }, { clipPath: 'inset(0 -10% -10% -10%)', y: 0, duration: 1, ease: OUT, clearProps: 'clipPath,transform' }, at);
      tl.to(o, { v: to, duration: 1.2 + to / 40, ease: 'power3.out', onStart: () => { n.textContent = pre + 0; }, onUpdate: () => { n.textContent = pre + Math.round(o.v); }, onComplete: () => { n.textContent = pre + to; gsap.set(n, { clearProps: 'minWidth,textAlign' }); } }, at);
      tl.fromTo($$('.stat-l,.stat-c', c), { autoAlpha: 0, x: 16 }, { autoAlpha: 1, x: 0, duration: .8, ease: SOFT, stagger: .08, clearProps: 'transform,opacity,visibility' }, at + .2);
    });
  }

  /* ================= 03 COMPANIES — a deck you scroll through (native sticky, no scroll lock) ================= */
  function companies(q, undo) {
    const cardsEl = $('#cards'), slots = $$('.card-slot'), cards = slots.map(s => $('.co-card', s));
    const head = scene('.companies .sec-head');
    head.fromTo('.companies h2', { clipPath: 'inset(-10% -2% -10% 100%)' }, { clipPath: 'inset(-10% -2% -10% -2%)', duration: 1.1, ease: 'power3.out', clearProps: 'clipPath' }, .05)
      .fromTo('.companies .eyebrow', { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: .8, ease: SOFT, clearProps: 'all' }, 0);
    byLine(head, $('.companies .sec-lead'), .5);
    head.fromTo('.tab', { autoAlpha: 0, x: -26 }, { autoAlpha: 1, x: 0, duration: .7, ease: OUT, stagger: .05, clearProps: 'opacity,visibility,transform' }, .6);

    /* each card has its own entrance, played once when it is actually in view */
    const tls = cards.map(c => {
      const tl = gsap.timeline({ paused: true }), path = $('.co-index > path', c), L = path.getTotalLength();
      tl.fromTo($('.co-photo', c), { clipPath: q.desk ? 'inset(0% 0% 0% 100%)' : 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'power3.inOut', clearProps: 'clipPath' }, 0)
        .fromTo($('.co-photo', c), { '--z': 1.16 }, { '--z': 1, duration: 1.7, ease: 'power3.out' }, 0)
        .fromTo(path, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, .45)
        .fromTo($('.co-pill', c), { clipPath: 'inset(0 0 0 100% round 99px)' }, { clipPath: 'inset(0 0 0 0% round 99px)', duration: .8, ease: OUT, clearProps: 'clipPath' }, .3)
        .fromTo($('.co-count', c), { autoAlpha: 0 }, { autoAlpha: 1, duration: .8, clearProps: 'all' }, .5);
      rise(tl, $('h3', c), .32, { s: .1 });
      tl.fromTo($('.co-en', c), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% -2% 0% 0%)', duration: 1, ease: OUT, clearProps: 'clipPath' }, .5);
      const sp = split($('.co-desc', c)); tl.fromTo(sp.words, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .6, ease: SOFT, stagger: { amount: .45 }, onComplete: sp.revert }, .5);
      tl.fromTo($$('.fact', c), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: .8, ease: OUT, stagger: .09, clearProps: 'all' }, .7)
        .fromTo($$('.co-foot > *', c), { autoAlpha: 0, x: i => (i ? -18 : 18) }, { autoAlpha: 1, x: 0, duration: .8, ease: OUT, clearProps: 'opacity,visibility,transform' }, .9);
      return tl;
    });
    const play = i => { if (tls[i].progress() === 0 && !tls[i].isActive()) tls[i].play(); };
    const dims = cards.map(c => $('.co-dim', c) || el('span', 'co-dim', c));

    const stackOn = q.desk && q.tall;
    if (stackOn) {
      let H, G, base, peek, top0, tops = [];
      cardsEl.classList.add('stack');
      const measure = () => {
        const vh = innerHeight; H = cards[0].offsetHeight; G = 32;
        base = Math.max(14, Math.min(vh - H - 14, (vh - H) / 2 - 20)); peek = Math.max(0, Math.min(10, (vh - H - base - 14) / 5));
        top0 = cardsEl.getBoundingClientRect().top + scrollY; tops = slots.map((s, i) => base + i * peek);
        slots.forEach((s, i) => s.style.setProperty('--t', tops[i] + 'px'));
      };
      const nat = i => top0 + i * (H + G);
      const draw = () => {
        const y = scrollY, p = slots.map((_, i) => (i ? Math.min(1, Math.max(0, 1 - (nat(i) - y - tops[i]) / (H * .92))) : 0));
        let active = 0;
        slots.forEach((s, i) => {
          if (nat(i) - y <= tops[i] + H * .45) active = i;
          let d = 0; for (let j = i + 1; j < 6; j++) d += p[j];
          gsap.set(s, { scale: 1 - .034 * Math.min(d, 4) }); dims[i].style.opacity = Math.min(.62, .46 * d).toFixed(3);
          if (nat(i) - y < innerHeight * .72) play(i);
        });
        AR.mark(y + innerHeight * .6 > top0 ? active : 0);
      };
      measure();
      const st = ScrollTrigger.create({ trigger: '.companies', start: 'top bottom', end: 'bottom top', onUpdate: draw, onRefresh: () => { measure(); draw(); }, onLeave: () => tls.forEach(t => t.progress(1)) });
      AR.stack = { yFor: i => nat(i) - tops[i] };
      const foc = e => { if (!e.target.matches(':focus-visible')) return; const i = slots.findIndex(s => s.contains(e.target)); if (i >= 0) scrollTo({ top: AR.stack.yFor(i) }); };
      cardsEl.addEventListener('focusin', foc);
      undo.push(() => { st.kill(); AR.stack = null; cardsEl.classList.remove('stack'); cardsEl.removeEventListener('focusin', foc); slots.forEach(s => { s.style.removeProperty('--t'); gsap.set(s, { clearProps: 'transform' }); }); dims.forEach(d => { d.style.opacity = 0; }); });
    } else {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) play(slots.indexOf(e.target)); }), { threshold: .18 });
      slots.forEach(s => io.observe(s));
      /* swipe: photos drift slightly against the finger */
      const drift = () => { const c = cardsEl.getBoundingClientRect(); cards.forEach(k => { const r = k.getBoundingClientRect(), pd = parseFloat(getComputedStyle(cardsEl).paddingRight), d = (document.documentElement.dir === 'ltr' ? -(r.left - c.left - pd) : r.right - c.right + pd) / c.width; $('.co-photo', k).style.setProperty('--k', (1 + Math.min(1, Math.abs(d)) * .08).toFixed(3)); }); };
      if (q.mob) document.addEventListener('ar:swipe', drift);
      undo.push(() => { io.disconnect(); document.removeEventListener('ar:swipe', drift); });
    }
    undo.push(() => { tls.forEach(t => t.progress(1).kill()); });

    if (!(q.fine && q.desk)) return;
    cards.forEach(c => {                                       // depth on hover: card turns, photo moves opposite, light follows
      const glare = $('.co-glare', c) || el('span', 'co-glare', c), ph = $('.co-photo', c);
      gsap.set(c, { transformPerspective: 1400 });
      const rx = gsap.quickTo(c, 'rotationX', { duration: .8, ease: SOFT }), ry = gsap.quickTo(c, 'rotationY', { duration: .8, ease: SOFT });
      const gx = gsap.quickTo(glare, 'x', { duration: .5, ease: SOFT }), gy = gsap.quickTo(glare, 'y', { duration: .5, ease: SOFT });
      const mv = e => { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, nx = x / r.width - .5, ny = y / r.height - .5; ry(nx * 3.2); rx(-ny * 2.6); gx(x); gy(y); ph.style.setProperty('--dx', (nx * -10).toFixed(1) + 'px'); ph.style.setProperty('--dy', (ny * -8).toFixed(1) + 'px'); };
      const en = () => gsap.to(glare, { opacity: .55, duration: .5 }), lv = () => { rx(0); ry(0); gsap.to(glare, { opacity: 0, duration: .6 }); ph.style.setProperty('--dx', '0px'); ph.style.setProperty('--dy', '0px'); };
      c.addEventListener('pointermove', mv); c.addEventListener('pointerenter', en); c.addEventListener('pointerleave', lv);
      undo.push(() => { c.removeEventListener('pointermove', mv); c.removeEventListener('pointerenter', en); c.removeEventListener('pointerleave', lv); gsap.set(c, { clearProps: 'transform' }); });
    });
  }

  /* ================= 04 ABOUT — frame drawn, picture lifted into it, statement inked by scroll ================= */
  function buildPhoto() { const img = $('.media .photo'), w = el('div', 'photo'); img.replaceWith(w); img.className = ''; w.append(img); }
  function about(q) {
    const tl = scene('.about-content', 'top 72%');
    tl.fromTo('.about-content .eyebrow', { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: .8, ease: SOFT, clearProps: 'all' }, 0);
    const h2 = $('.about h2'), s = split(h2);
    lines(s.words).forEach((ln, i) => tl.fromTo(ln.map(w => w.parentElement), { x: i % 2 ? -70 : 70, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.1, ease: OUT, stagger: .06 }, .1 + i * .08));   // the two lines arrive from opposite sides and never cross
    tl.call(s.revert, null, '>');
    byLine(tl, $('.about-lead'), .45);
    /* scroll-linked emphasis on the key sentence */
    const hl = $('.highlight'), hs = split(hl);
    gsap.fromTo(hs.words, { opacity: .28 }, { opacity: 1, ease: 'none', stagger: .12, duration: .3, scrollTrigger: { trigger: hl, start: 'top 84%', end: 'top 46%', scrub: .4 } });
    ScrollTrigger.create({ trigger: hl, start: 'top 40%', onEnter: () => gsap.delayedCall(.5, () => { ScrollTrigger.getAll().filter(t => t.trigger === hl && t.vars.scrub).forEach(t => t.kill(true)); if (live.has(hs)) hs.revert(); }) });
    gsap.fromTo(hl, { '--bar': 0 }, { '--bar': 1, duration: 1, ease: OUT, scrollTrigger: { trigger: hl, start: 'top 80%' } });
    $$('.pillar').forEach(p => { const t = scene(p, 'top 88%'); t.fromTo($('.ibox', p), { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .7, ease: 'back.out(1.5)', clearProps: 'all' }, 0); drawIcon(t, $('svg', p), .15); t.fromTo($('.ptxt', p), { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: .8, ease: OUT, clearProps: 'all' }, .1); });
    scene('.about-actions', 'top 92%').fromTo('.about-actions > *', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .7, ease: OUT, stagger: .1, clearProps: 'opacity,visibility,transform' });
    const m = scene('.media', q.desk ? 'top 72%' : 'top 88%');
    m.fromTo('.media .frame', { clipPath: 'polygon(100% 0,100% 0,100% 0,100% 0,100% 0)' }, { keyframes: { clipPath: ['polygon(100% 0%,100% 0%,100% 0%,100% 0%,100% 0%)', 'polygon(100% 0%,100% 100%,100% 100%,98% 100%,98% 0%)', 'polygon(100% 0%,100% 100%,0% 100%,0% 0%,0% 0%)'] }, duration: 1.5, ease: 'power2.inOut', clearProps: 'clipPath' }, 0)
      .fromTo('.media .photo', { clipPath: 'inset(100% 0% 0% 0% round 14px)' }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath' }, .05)
      .fromTo('.media .photo > img', { scale: 1.18 }, { scale: 1, duration: 1.9, ease: 'power3.out' }, .1)
      .fromTo('.media .tint', { autoAlpha: 0 }, { autoAlpha: 1, duration: .9, clearProps: 'all' }, .9)
      .fromTo('.lic', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: OUT, clearProps: 'all' }, .8)
      .fromTo('.lic .chips > *', { autoAlpha: 0, scale: .8 }, { autoAlpha: 1, scale: 1, duration: .5, ease: 'back.out(1.6)', stagger: .07, clearProps: 'all' }, 1.2);
    const v = scene('.vmv', 'top 80%'), cards = $$('.vcard');       // three panels unfold from the reading side
    if (q.desk) { gsap.set('.vmv', { perspective: 1400 }); v.fromTo(cards, { rotationY: 52, transformOrigin: '100% 50%', autoAlpha: 0 }, { rotationY: 0, autoAlpha: 1, duration: 1.25, ease: OUT, stagger: .14, clearProps: 'transform,opacity,visibility' }, 0); }
    else cards.forEach(c => scene(c, 'top 88%').fromTo(c, { rotationX: -24, transformPerspective: 900, transformOrigin: '50% 0%', autoAlpha: 0 }, { rotationX: 0, autoAlpha: 1, duration: 1, ease: OUT, clearProps: 'transform,opacity,visibility' }));
    cards.forEach((c, i) => drawIcon(q.desk ? v : scene(c, 'top 82%'), $('.ibox svg', c), q.desk ? .5 + i * .14 : .2));
    (q.desk ? v : scene('.vchips', 'top 92%')).fromTo('.vchips > *', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .5, ease: OUT, stagger: .07, clearProps: 'all' }, .9);
  }

  /* ================= 05 PRESENCE — the same diamond opens the map, routes are traced, cargo travels ================= */

  function buildRoutes() {
    const K = 1.184, P = (lo, la) => [(215 + lo * 4.73) * K, (380 - 271 * Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360))) * K];
    const C = { davao: [125.6, 7.1], aqaba: [35, 29.5], manila: [121, 14.6], jakarta: [106.8, -6.2], kampala: [32.6, .3], riyadh: [46.7, 24.7] };
    const d = (a, b, l) => { const [x1, y1] = P(...C[a]), [x2, y2] = P(...C[b]); return `M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * l} ${x2} ${y2}`; };
    const ds = [d('davao', 'aqaba', .28), d('manila', 'riyadh', .22), d('jakarta', 'riyadh', .18), d('kampala', 'riyadh', .2)];
    const old = $$('.map-land')[1], box = document.createElement('div');
    box.innerHTML = `<svg class="route-svg" viewBox="0 0 1184 616" preserveAspectRatio="none" aria-hidden="true"><defs><mask id="routeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1184" height="616">${ds.map(p => `<path d="${p}" fill="none" stroke="#fff" stroke-width="10"/>`).join('')}</mask></defs><image href="assets/svg/routes.svg" width="1184" height="616" mask="url(#routeMask)"/>${ds.map(() => '<circle class="ship" r="3.4" opacity="0"/>').join('')}</svg>`;
    const svg = box.firstChild; old.replaceWith(svg);
    Object.assign(R, { svg, paths: $$('mask path', svg), ships: $$('.ship', svg) });
  }
  function presence(q, undo) {
    const head = scene('.presence .sec-head');
    head.fromTo('.presence .eyebrow', { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: .8, ease: SOFT, clearProps: 'all' }, 0);
    const hs = split($('.presence h2')); head.fromTo(hs.words.map(w => w.parentElement), { autoAlpha: 0, x: 46 }, { autoAlpha: 1, x: 0, duration: 1.1, ease: OUT, stagger: .09, onComplete: hs.revert }, .1);   // words travel east to west
    byLine(head, $('.presence .sec-lead'), .5);

    const map = $('#map'), land = $('.map-land', map), pins = $$('.op-pin', map), tip = $('#tip'), line = $('#tipLine');
    const tl = gsap.timeline({ scrollTrigger: { trigger: map, start: q.desk ? 'top 70%' : 'top 92%' } });
    const k = map.clientWidth / 1184, cx = 455 * k, cy = 260 * k, o = { r: 0 };
    gsap.set(land, { clipPath: diamond(cx, cy, 0) });
    tl.to(o, { r: map.clientWidth * 1.1, duration: 1.5, ease: 'power2.inOut', onUpdate: () => { land.style.clipPath = diamond(cx, cy, o.r); }, onComplete: () => { land.style.clipPath = ''; } }, 0);
    const dist = n => Math.abs(parseFloat(n.style.left) / 100 * 1184 - 455) / 560;
    pins.forEach(p => tl.fromTo(p, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .8, ease: 'back.out(2)', clearProps: 'opacity,visibility,scale' }, .5 + dist(p) * .9));
    $$('.map-label', map).forEach(l => tl.fromTo(l, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .7, ease: OUT, clearProps: 'opacity,visibility,transform' }, .9 + dist(l) * .9));
    R.paths.forEach((p, i) => { const L = p.getTotalLength(); tl.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, 1.25 + i * .16); });
    $$('.exp-dot', map).forEach(d => tl.fromTo(d, { scale: 0 }, { scale: 1, duration: .5, ease: 'back.out(2)', clearProps: 'scale' }, 2.1 + Math.random() * .4));
    if (innerWidth > 640) tl.fromTo([tip, line], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .8, ease: OUT, stagger: .12, clearProps: 'opacity,visibility,transform' }, 1.9);

    /* cargo and people move along the routes, only while the map is on screen */
    const loop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: .6 });
    R.ships.forEach((c, i) => { const p = R.paths[i], L = p.getTotalLength(), s = { t: 0 }, dur = 3 + L / 260, at = i * 1.1; loop.to(s, { t: 1, duration: dur, ease: 'sine.inOut', onUpdate: () => { const a = p.getPointAtLength(L * s.t); c.setAttribute('cx', a.x); c.setAttribute('cy', a.y); } }, at).fromTo(c, { opacity: 0 }, { opacity: 1, duration: .4 }, at).to(c, { opacity: 0, duration: .4 }, at + dur - .4); });
    let drawn = false; tl.eventCallback('onComplete', () => { drawn = true; if (map.classList.contains('in-view')) loop.play(); });
    const st = ScrollTrigger.create({ trigger: map, start: 'top 90%', end: 'bottom 10%', onToggle: s => { map.classList.toggle('in-view', s.isActive); s.isActive && drawn ? loop.play() : loop.pause(); } });
    const vis = () => { document.hidden ? loop.pause() : st.isActive && drawn && loop.play(); };
    document.addEventListener('visibilitychange', vis);
    const onPin = e => { if (tl.isActive()) tl.progress(1); gsap.fromTo(tip, { autoAlpha: 0, y: 12, scale: .97, transformOrigin: '80% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: .45, ease: OUT, overwrite: true, clearProps: 'opacity,visibility,transform' }); gsap.fromTo($$('.co', tip), { autoAlpha: 0, x: 12 }, { autoAlpha: 1, x: 0, duration: .4, stagger: .05, ease: OUT, delay: .08 }); gsap.fromTo(line, { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: .4, ease: OUT, overwrite: true, clearProps: 'transform' }); };
    document.addEventListener('ar:pin', onPin);
    undo.push(() => { loop.kill(); st.kill(); document.removeEventListener('visibilitychange', vis); document.removeEventListener('ar:pin', onPin); land.style.clipPath = ''; });
    const ls = scene('.lists', 'top 88%');
    ls.fromTo('.lists .list-head', { autoAlpha: 0, x: 16 }, { autoAlpha: 1, x: 0, duration: .7, ease: OUT, clearProps: 'all' }, 0);
    $$('.list .chips').forEach(g => ls.fromTo([...g.children].reverse(), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .55, ease: OUT, stagger: .04, clearProps: 'opacity,visibility,transform' }, .15));
  }

  /* ================= 06 CTA — the panel widens into place, the great seal rises behind it ================= */
  function cta(q, undo) {
    const p = $('.panel'), logo = $('.panel-decor img'), d = $$('.panel-decor span');
    gsap.fromTo(p, { clipPath: q.desk ? 'inset(10% 9% 10% 9% round 28px)' : 'inset(5% 4% 5% 4% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: p, start: 'top 98%', end: 'top 48%', scrub: .5 } });
    gsap.fromTo(logo, { y: 120 }, { y: 0, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'center center', scrub: .6 } });
    gsap.fromTo(d, { '--s': i => (i ? .72 : .86), opacity: 0 }, { '--s': 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 90%', end: 'center center', scrub: .6 } });
    const tl = scene(p, 'top 62%');
    tl.fromTo('.cta .eyebrow', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: .9, ease: OUT, clearProps: 'clipPath' }, 0);
    rise(tl, $('.cta h2'), .1, { s: .08 }); byLine(tl, $('.cta p'), .4);
    tl.fromTo('.cta-actions > *', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .8, ease: OUT, stagger: .1, clearProps: 'opacity,visibility,transform' }, .6);
    if (!(q.fine && q.desk)) return;
    const glow = $('.panel-glow') || el('span', 'panel-glow', p, $('.cta-content')), gx = gsap.quickTo(glow, 'x', { duration: .8, ease: SOFT }), gy = gsap.quickTo(glow, 'y', { duration: .8, ease: SOFT });
    const mv = e => { const r = p.getBoundingClientRect(); gx(e.clientX - r.left); gy(e.clientY - r.top); }, en = () => gsap.to(glow, { opacity: 1, duration: .6 }), lv = () => gsap.to(glow, { opacity: 0, duration: .8 });
    p.addEventListener('pointermove', mv); p.addEventListener('pointerenter', en); p.addEventListener('pointerleave', lv);
    undo.push(() => { p.removeEventListener('pointermove', mv); p.removeEventListener('pointerenter', en); p.removeEventListener('pointerleave', lv); });
  }

  /* ================= 07 FOOTER — quiet close ================= */
  function footer() {
    const tl = scene('.footer', 'top 86%');
    tl.fromTo('.f-logo img', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1, ease: OUT, clearProps: 'clipPath' }, 0)
      .fromTo('.f-logo > span, .f-tag', { autoAlpha: 0, x: 18 }, { autoAlpha: 1, x: 0, duration: .9, ease: OUT, stagger: .1, clearProps: 'all' }, .15);
    $$('.f-col').forEach((c, i) => tl.fromTo(c.children, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .6, ease: OUT, stagger: .035, clearProps: 'opacity,visibility,transform' }, .2 + i * .1));
  }

  /* ================= shared controls ================= */
  function tabsPill(undo) {
    const wrap = $('.tabs'), pill = $('.tab-pill') || el('span', 'tab-pill', wrap, wrap.firstChild);
    const set = (i, d) => { const t = $$('.tab')[i]; gsap.to(pill, { x: t.offsetLeft, y: t.offsetTop, width: t.offsetWidth, height: t.offsetHeight, duration: d, ease: OUT, overwrite: 'auto' }); };
    const cur = () => Math.max(0, $$('.tab').findIndex(t => t.classList.contains('is-active')));
    set(cur(), 0);
    const on = e => set(e.detail, .6), rs = () => set(cur(), 0);
    document.addEventListener('ar:company', on); addEventListener('resize', rs);
    gsap.fromTo(pill, { autoAlpha: 0 }, { autoAlpha: 1, duration: .5, delay: .7, scrollTrigger: { trigger: '.companies .sec-head', start: 'top 74%' } });
    undo.push(() => { document.removeEventListener('ar:company', on); removeEventListener('resize', rs); });
  }
  function navIndicator(q, undo) {
    const wrap = $('.links'), ind = $('.nav-ind') || el('span', 'nav-ind', wrap);
    if (!q.desk) return gsap.set(ind, { autoAlpha: 0 });
    const x = a => { const r = a.getBoundingClientRect(), w = wrap.getBoundingClientRect(); return r.left - w.left + r.width / 2 - 10; };
    const to = (a, d = .55) => (a ? gsap.to(ind, { x: x(a), autoAlpha: 1, scaleX: 1, duration: d, ease: OUT, overwrite: true }) : gsap.to(ind, { scaleX: 0, autoAlpha: 0, duration: .3, overwrite: true }));
    const home = () => to($('.nl.is-active')), hov = e => { const a = e.target.closest('.nl'); if (a) to(a); };
    const y = () => { const i = $('.nl i').getBoundingClientRect(), w = wrap.getBoundingClientRect(); gsap.set(ind, { top: i.top - w.top, bottom: 'auto' }); };
    y(); to($('.nl.is-active'), 0);
    const rs = () => { y(); to($('.nl.is-active'), 0); };
    wrap.addEventListener('pointerover', hov); wrap.addEventListener('focusin', hov); wrap.addEventListener('pointerleave', home); wrap.addEventListener('focusout', home); document.addEventListener('ar:nav', home); addEventListener('resize', rs);
    undo.push(() => { wrap.removeEventListener('pointerover', hov); wrap.removeEventListener('focusin', hov); wrap.removeEventListener('pointerleave', home); wrap.removeEventListener('focusout', home); document.removeEventListener('ar:nav', home); removeEventListener('resize', rs); });
  }
  function magnetic(undo) {
    $$('.hero-actions > a, .cta-actions > a, .nav .btn-nav, .btn-navy, .to-top').forEach(b => {
      const x = gsap.quickTo(b, 'x', { duration: .5, ease: SOFT }), y = gsap.quickTo(b, 'y', { duration: .5, ease: SOFT });
      const mv = e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .12); y((e.clientY - r.top - r.height / 2) * .22); }, lv = () => { x(0); y(0); };
      b.addEventListener('pointermove', mv); b.addEventListener('pointerleave', lv);
      undo.push(() => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerleave', lv); gsap.set(b, { clearProps: 'transform' }); });
    });
  }
})();
