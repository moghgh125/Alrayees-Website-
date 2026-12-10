/* Motion for company pages (GSAP 3.13 + ScrollTrigger). Same language as the homepage: words rise inside masks,
   photos open with clip reveals, numbers count, and the page's signature is the production line that draws itself.
   If anything fails, every style is put back and the page stays exactly as authored. */
(() => {
  const root = document.documentElement, A = window.AR;
  const release = () => root.classList.remove('m-pre');
  if (!window.gsap || !window.ScrollTrigger || !A) return release();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return release();
  const { $, $$ } = A;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const OUT = 'expo.out', SOFT = 'power3.out', IO = 'power3.inOut';

  /* ---------- helpers (words only: Arabic letters join, nothing is split inside a word) ---------- */
  const live = new Set();
  const el = (tag, cls, parent) => { const n = document.createElement(tag); n.className = cls; if (parent) parent.append(n); return n; };
  const split = node => {
    const html = node.innerHTML, words = [];
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 1) return c.matches('br,svg') ? null : walk(c);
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
    live.add(s); return s;
  };
  const lines = words => { const m = new Map(); words.forEach(w => { const t = w.parentElement.offsetTop; m.set(t, [...(m.get(t) || []), w]); }); return [...m.values()]; };
  const rise = (tl, node, at, o = {}) => { const s = split(node); tl.fromTo(s.words, { yPercent: 128 }, { yPercent: 0, duration: o.d || 1.05, ease: OUT, stagger: o.s || .07, onComplete: s.revert }, at); };
  const byLine = (tl, node, at) => { const s = split(node); lines(s.words).forEach((ln, i) => tl.fromTo(ln, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .9, ease: SOFT }, at + i * .08)); tl.call(s.revert, null, '>'); };
  const draw = (tl, svg, at, d = .9) => $$('path,circle,rect,line,polyline', svg).forEach((p, i) => { const L = p.getTotalLength(); tl.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: d, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, at + i * .05); });
  const scene = (trigger, start = 'top 76%') => gsap.timeline({ scrollTrigger: { trigger, start } });
  const head = (sec, q) => {                                    // shared section heading: eyebrow, title, lead
    const tl = scene($('.sec-head', sec) || sec);
    tl.fromTo($('.eyebrow', sec), { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: .8, ease: SOFT, clearProps: 'all' }, 0);
    rise(tl, $('h2', sec), .08);
    const lead = $('.sec-lead', sec); if (lead && lead.tagName === 'P') byLine(tl, lead, .3);
    const link = $('.sec-head .link-acc', sec); if (link) tl.fromTo(link, { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: .8, ease: OUT, clearProps: 'all' }, .4);
    return tl;
  };

  const authored = new Map($$('#site *').map(n => [n, n.getAttribute('style')]));
  const fail = e => {
    console.error('[company motion] falling back to the static page:', e);
    ScrollTrigger.getAll().forEach(t => t.kill());
    gsap.globalTimeline.getChildren().forEach(t => t.kill());
    [...live].forEach(s => s.revert());
    $$('#site *').forEach(n => { const v = authored.get(n); v == null ? n.removeAttribute('style') : n.setAttribute('style', v); });
    root.classList.remove('m-co'); release();
  };
  const ready = Promise.race([Promise.all([document.fonts.ready, $('.cp-visual-img').decode().catch(() => 0)]), new Promise(r => setTimeout(r, 1100))]);
  ready.then(() => { try { start(); } catch (e) { fail(e); } });

  function start() {
    root.classList.add('m-co');
    const mm = gsap.matchMedia();
    mm.add({ any: '(min-width:0px)', desk: '(min-width:1025px)', fine: '(hover:hover) and (pointer:fine)' }, c => {      // 'any' always matches, so the setup runs on every screen
      const q = c.conditions, undo = [];
      hero(q);
      const parts = [['.cp-facts', facts], ['.cp-intro', intro], ['.cp-products', products], ['.cp-services', services], ['.cp-shapes', shapes], ['.cp-process', process],
        ['.cp-quality', quality], ['.cp-branches', branches], ['.cp-inquiry', inquiry], ['.cp-others', others], ['.footer', footer]];
      parts.forEach(([sel, fn]) => { if ($(sel)) fn(q); });              // each company page has only the sections it has content for
      if (q.fine && q.desk) magnetic(undo);
      return () => { undo.forEach(f => f()); [...live].forEach(s => s.revert()); };
    });
    addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* ================= HERO: the photo opens from the reading side, the name rises ================= */
  let introPlayed = false;
  function hero(q) {
    const h = $('.cp-hero'), vis = $('.cp-visual'), img = $('.cp-visual-img'), c = $('.cp-hero-content');
    if (!introPlayed) {
      introPlayed = true;
      const tl = gsap.timeline({ defaults: { ease: OUT } });
      release();
      tl.fromTo(vis, { clipPath: q.desk ? 'inset(0% 0% 0% 100%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: IO, clearProps: 'clipPath' }, 0)
        .fromTo(vis, { scale: 1.08, transformOrigin: '30% 50%' }, { scale: 1, duration: 2, ease: SOFT, clearProps: 'transform' }, 0)      // zoom on the frame, parallax on the photo: never one element
        .fromTo('.cp-index', { clipPath: 'inset(100% 0% 0% 0%)', y: 20 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.1, clearProps: 'clipPath,transform' }, .7)
        .fromTo('.cp-caption', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .8, clearProps: 'all' }, 1.1)
        .fromTo('.crumbs', { autoAlpha: 0, x: 16 }, { autoAlpha: 1, x: 0, duration: .8, clearProps: 'all' }, .2)
        .fromTo('.cp-meta > *', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .7, stagger: .08, clearProps: 'all' }, .3);
      rise(tl, $('.cp-hero h1'), .35, { d: 1.15, s: .12 });
      tl.fromTo('.cp-en', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% -2% 0% 0%)', duration: 1, clearProps: 'clipPath' }, .6)
        .fromTo('.cp-sub', { clipPath: 'inset(-10% -2% -10% 100%)', x: 18 }, { clipPath: 'inset(-10% -2% -10% -2%)', x: 0, duration: 1.1, clearProps: 'clipPath,transform' }, .65);
      byLine(tl, $('.cp-lead'), .8);
      $$('.cp-checks li').forEach((li, i) => { tl.fromTo(li, { autoAlpha: 0, x: 18 }, { autoAlpha: 1, x: 0, duration: .7, clearProps: 'all' }, 1 + i * .07); draw(tl, $('svg', li), 1.1 + i * .07, .6); });
      tl.fromTo('.cp-actions > *', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .8, stagger: .09, clearProps: 'opacity,visibility,transform' }, 1.15)
        .fromTo('.cp-endorse', { autoAlpha: 0 }, { autoAlpha: 1, duration: .8, clearProps: 'all' }, 1.35)
        .fromTo('.nav-wrap > *', { y: -18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, stagger: .07, clearProps: 'all' }, .1);
    }
    /* leaving: the photo lags behind, the text drifts up */
    gsap.timeline({ scrollTrigger: { trigger: h, start: 'top top', end: 'bottom top', scrub: true } })
      .fromTo(img, { yPercent: 0 }, { yPercent: q.desk ? 10 : 6, ease: 'none' }, 0)
      .fromTo(c, { y: 0, opacity: 1 }, { y: -50, opacity: .15, ease: 'none', duration: .8 }, .15);
  }

  /* ================= FACTS: count along the ruled line ================= */
  function facts() {
    const tl = scene('.cp-facts', 'top 88%');
    $$('.cp-fact').forEach((f, i) => {
      const b = $('b', f), to = +b.dataset.count, pre = b.dataset.prefix || '', at = i * .1;
      tl.fromTo(f, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .9, ease: OUT, clearProps: 'all' }, at);
      if (to) { const o = { v: 0 }, w = b.offsetWidth; tl.set(b, { minWidth: w }, at).to(o, { v: to, duration: 1.4, ease: SOFT, onStart: () => { b.textContent = pre + 0; }, onUpdate: () => { b.textContent = pre + Math.round(o.v); }, onComplete: () => { b.textContent = pre + to; gsap.set(b, { clearProps: 'minWidth' }); } }, at); }
    });
  }

  /* ================= ABOUT THE COMPANY: two title lines meet, photos are set in place ================= */
  function intro(q) {
    const s = $('.cp-intro'), tl = scene('.cp-intro-content', 'top 72%');
    tl.fromTo($('.eyebrow', s), { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: .8, ease: SOFT, clearProps: 'all' }, 0);
    const sp = split($('h2', s));
    lines(sp.words).forEach((ln, i) => tl.fromTo(ln.map(w => w.parentElement), { x: i % 2 ? -70 : 70, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.1, ease: OUT, stagger: .06 }, .1 + i * .08));
    tl.call(sp.revert, null, '>');
    byLine(tl, $('.cp-text', s), .4);
    $$('.cp-points li', s).forEach((li, i) => { tl.fromTo($('.ibox', li), { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .7, ease: 'back.out(1.5)', clearProps: 'all' }, .6 + i * .12); draw(tl, $('svg', li), .7 + i * .12); tl.fromTo(li.lastElementChild, { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: .8, ease: OUT, clearProps: 'all' }, .65 + i * .12); });
    const m = scene('.cp-media', q.desk ? 'top 72%' : 'top 88%');
    m.fromTo('.cp-media-frame', { clipPath: 'inset(0 0 100% 0 round 16px)' }, { clipPath: 'inset(0 0 0% 0 round 16px)', duration: 1.3, ease: IO, clearProps: 'clipPath' }, 0)
      .fromTo('.cp-media-main', { clipPath: 'inset(100% 0% 0% 0% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 1.15, ease: IO, clearProps: 'clipPath' }, .05)
      .fromTo('.cp-media-main img', { scale: 1.18 }, { scale: 1, duration: 1.8, ease: SOFT, clearProps: 'scale' }, .05)
      .fromTo('.cp-media-inset', { autoAlpha: 0, y: 60, rotation: -4 }, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.1, ease: OUT, clearProps: 'all' }, .7)
      .fromTo('.cp-media-cap', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .7, clearProps: 'all' }, 1);
  }

  /* ================= PRODUCTS: three cards rise in sequence, photos open from the top ================= */
  function products(q) {
    head($('.cp-products'));
    const cards = $$('.cp-prod'), tl = scene('.cp-prod-grid', 'top 80%');
    cards.forEach((c, i) => {
      const at = i * .14;
      tl.fromTo(c, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: OUT, clearProps: 'all' }, at)
        .fromTo($('.cp-prod-img', c), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: IO, clearProps: 'clipPath' }, at + .1)
        .fromTo($('.cp-prod-img img', c), { scale: 1.2 }, { scale: 1, duration: 1.6, ease: SOFT, clearProps: 'scale' }, at + .1);
      const tags = $$('.cp-tags span', c);
      if (tags.length) tl.fromTo(tags, { autoAlpha: 0, scale: .8 }, { autoAlpha: 1, scale: 1, duration: .5, ease: 'back.out(1.6)', stagger: .06, clearProps: 'all' }, at + .7);
    });
  }

  /* ================= SERVICES: the index fills in row by row, numbers first ================= */
  function services() {
    head($('.cp-services'));
    $$('.cp-svc li').forEach((li, i) => {
      const t = scene(li, 'top 92%');
      t.fromTo(li, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .8, ease: OUT, clearProps: 'opacity,visibility,transform' }, (i % 2) * .08)
        .fromTo(li.children, { autoAlpha: 0, x: 16 }, { autoAlpha: 1, x: 0, duration: .7, ease: OUT, stagger: .06, clearProps: 'all' }, (i % 2) * .08 + .1);
    });
  }

  /* ================= SHAPES: switching a shape slides the photo and lists the sizes ================= */
  function shapes() {
    head($('.cp-shapes'));
    scene('.cp-shape-tabs', 'top 85%').fromTo('.cp-shape-tabs [role="tab"]', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .7, ease: OUT, stagger: .07, clearProps: 'opacity,visibility,transform' });
    const show = (panel, from = 30) => {
      const tl = gsap.timeline({ defaults: { ease: OUT, overwrite: 'auto' } });
      tl.fromTo($('.cp-shape-img img', panel), { autoAlpha: 0, x: from, rotation: from > 0 ? 6 : -6 }, { autoAlpha: 1, x: 0, rotation: 0, duration: .8, clearProps: 'all' }, 0)
        .fromTo($$('caption, .cp-shape-info > p', panel), { autoAlpha: 0 }, { autoAlpha: 1, duration: .5, clearProps: 'all' }, .05)
        .fromTo($$('tbody tr', panel), { autoAlpha: 0, x: 24 }, { autoAlpha: 1, x: 0, duration: .55, stagger: .05, clearProps: 'all' }, .08);
      return tl;
    };
    const first = $('.cp-shape-panel:not([hidden])');
    const enter = scene('.cp-shape-panel:not([hidden])', 'top 80%');
    enter.fromTo($('.cp-shape-img', first), { clipPath: 'inset(0% 0% 100% 0% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', duration: 1, ease: IO, clearProps: 'clipPath' }, 0).add(show(first), .3);
    let last = 0;
    document.addEventListener('ar:tab', e => { if (!e.detail.list.matches('.cp-shape-tabs')) return; show(e.detail.panel, e.detail.i > last ? -40 : 40); last = e.detail.i; });
  }

  /* ================= PROCESS: the production line draws itself as you scroll, each station lights up ================= */
  function process(q) {
    head($('.cp-process'));
    const list = $('.cp-steps'), steps = $$('.cp-step', list), n = steps.length;
    /* plays once, on its own, as soon as the row enters: every step is complete by the time the section is mid-screen */
    const tl = gsap.timeline({ scrollTrigger: { trigger: list, start: q.desk ? 'top 78%' : 'top 85%', once: true } });
    const total = q.desk ? 1.5 : 1.8;
    tl.fromTo(list, { '--line': 0 }, { '--line': 1, ease: 'power1.inOut', duration: total }, 0);
    steps.forEach((s, i) => {
      const at = i / (n - 1) * total * .85;
      tl.fromTo($('.cp-step-n', s), { scale: .7, autoAlpha: .25 }, { scale: 1, autoAlpha: 1, duration: .4, ease: 'back.out(2)' }, at)
        .fromTo([$('b', s), s.lastElementChild], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .45, stagger: .06, ease: OUT }, at + .05);
      draw(tl, $('.cp-step-n svg', s), at + .05, .7);
    });
  }

  /* ================= QUALITY + SHIPPING ================= */
  function quality() {
    head($('.cp-quality'));
    if ($('.cp-q-grid')) {
    const tl = scene('.cp-q-grid', 'top 82%');
    $$('.cp-q').forEach((c, i) => { tl.fromTo(c, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .9, ease: OUT, clearProps: 'opacity,visibility,transform' }, i * .1); draw(tl, $('.ibox svg', c), .3 + i * .1); });
    }
    if (!$('.cp-ship')) return;
    const s = scene('.cp-ship', 'top 80%');
    s.fromTo('.cp-ship', { clipPath: 'inset(6% 4% 6% 4% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 1.1, ease: IO, clearProps: 'clipPath' }, 0)
      .fromTo('.cp-ship h3, .cp-ship .eyebrow', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .8, ease: OUT, stagger: .06, clearProps: 'all' }, .3)
      .fromTo('.cp-ship dl > div', { autoAlpha: 0, x: 24 }, { autoAlpha: 1, x: 0, duration: .7, ease: OUT, stagger: .08, clearProps: 'all' }, .45)
      .fromTo('.cp-mk span', { autoAlpha: 0, scale: .8 }, { autoAlpha: 1, scale: 1, duration: .5, ease: 'back.out(1.6)', stagger: .05, clearProps: 'all' }, .6);
  }

  /* ================= BRANCHES ================= */
  function branches() {
    head($('.cp-branches'));
    const tl = scene('.cp-br-grid', 'top 82%');
    $$('.cp-br').forEach((c, i) => {
      tl.fromTo(c, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 1, ease: OUT, clearProps: 'opacity,visibility,transform' }, i * .12)
        .fromTo($$('li', c), { autoAlpha: 0, x: 16 }, { autoAlpha: 1, x: 0, duration: .6, ease: OUT, stagger: .06, clearProps: 'all' }, i * .12 + .3);
    });
  }

  /* ================= INQUIRY ================= */
  function inquiry() {
    const tl = scene('.cp-inquiry', 'top 70%');
    tl.fromTo('.cp-inquiry .eyebrow', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: .9, ease: OUT, clearProps: 'clipPath' }, 0);
    rise(tl, $('.cp-inquiry h2'), .1, { s: .08 });
    byLine(tl, $('.cp-inq-text > p'), .35);
    tl.fromTo('.cp-direct li', { autoAlpha: 0, x: 18 }, { autoAlpha: 1, x: 0, duration: .7, ease: OUT, stagger: .08, clearProps: 'all' }, .5)
      .fromTo('.cp-form', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, ease: OUT, clearProps: 'all' }, .2)
      .fromTo('.cp-form > *', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .6, ease: OUT, stagger: .05, clearProps: 'opacity,visibility,transform' }, .4);
    document.addEventListener('ar:inquiry', () => gsap.fromTo('.cp-form', { boxShadow: '0 0 0 0 var(--accent-55)' }, { boxShadow: '0 0 0 14px rgba(0,0,0,0)', duration: .9, ease: 'power2.out', clearProps: 'boxShadow' }));
  }

  /* ================= OTHER COMPANIES: they file in from the reading side ================= */
  function others(q) {
    head($('.cp-others'));
    scene('.cp-oth-row', 'top 86%').fromTo('.cp-oth', { autoAlpha: 0, x: q.desk ? -50 : -24 }, { autoAlpha: 1, x: 0, duration: .9, ease: OUT, stagger: .08, clearProps: 'opacity,visibility,transform' });
  }

  function footer() {
    const tl = scene('.footer', 'top 88%');
    tl.fromTo('.f-logo img', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1, ease: OUT, clearProps: 'clipPath' }, 0)
      .fromTo('.f-logo > span, .f-tag', { autoAlpha: 0, x: 18 }, { autoAlpha: 1, x: 0, duration: .9, ease: OUT, stagger: .1, clearProps: 'all' }, .15);
    $$('.f-col').forEach((c, i) => tl.fromTo(c.children, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .6, ease: OUT, stagger: .035, clearProps: 'opacity,visibility,transform' }, .2 + i * .1));
  }

  function magnetic(undo) {
    $$('.cp-actions > a, .cp-form-actions > button, .nav .btn-nav, .to-top').forEach(b => {
      const x = gsap.quickTo(b, 'x', { duration: .5, ease: SOFT }), y = gsap.quickTo(b, 'y', { duration: .5, ease: SOFT });
      const mv = e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .12); y((e.clientY - r.top - r.height / 2) * .22); }, lv = () => { x(0); y(0); };
      b.addEventListener('pointermove', mv); b.addEventListener('pointerleave', lv);
      undo.push(() => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerleave', lv); gsap.set(b, { clearProps: 'transform' }); });
    });
  }
})();
