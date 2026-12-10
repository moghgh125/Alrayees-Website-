/* Interaction layer for every page. Works on its own: no GSAP, no animation required.
   motion.js (homepage) and company.js (company pages) listen to the "ar:*" events fired here and add movement on top.
   Each block below only runs when its part of the page exists. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 1024px)');
  const fire = (name, detail) => document.dispatchEvent(new CustomEvent('ar:' + name, { detail }));
  const scrollY_ = (y) => scrollTo({ top: Math.max(0, y), behavior: reduceMQ.matches ? 'auto' : 'smooth' });
  const home = !!$('#cards');

  /* the six group companies; `page` is set once a company has its own page */
  const EN = document.documentElement.lang === 'en', t = (ar, en) => EN ? en : ar;
  const COMPANIES = [
    { k: 'charcoal', ar: t('فحم الريس', 'Al Rayees Charcoal'), accent: '#F08A4B', page: 'charcoal.html' },
    { k: 'dana', ar: t('دانا روز', 'Dana Roz'), accent: '#E7A9B0', page: 'dana.html' },
    { k: 'amtech', ar: t('أمتك للأسنان', 'Amtech Dental'), accent: '#5FD3C3', page: 'amtech.html' },
    { k: 'leadwell', ar: t('ليدويل', 'Leadwell'), accent: '#7FB2FF', page: 'leadwell.html' },
    { k: 'mazhar', ar: t('مؤسسة مظهر الريس', 'Mazhar Al Rayees'), accent: '#8FD3A8', page: 'mazhar.html' },
    { k: 'rays', ar: t('الريس للسجّاد', 'Al Rayees Carpet'), accent: '#E3B77A', page: 'rays.html' },
  ];
  const AR = window.AR = { $, $$, fire, mobile, stack: null, scrollTo: scrollY_, COMPANIES, go: () => {}, mark: () => {} };
  root.classList.add('js-on');

  /* ---------- toast for pages that do not exist yet ---------- */
  const toast = Object.assign(document.createElement('div'), { className: 'toast' });
  toast.setAttribute('role', 'status');
  document.body.append(toast);
  let toastT;
  const say = AR.say = msg => { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('is-on'), 2600); };
  const soon = a => a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); say(t('هذه الصفحة ليست جزءاً من النموذج بعد', 'This page is not part of the prototype yet')); });
  $$('.about-actions a, .f-legal a:not(.to-top):not(.en), [data-soon]').forEach(soon);
  $$('.f-link').filter(a => /الملف التعريفي|الأخبار|Company profile|News/.test(a.textContent)).forEach(soon);
  /* company buttons and footer links open the company's page when it exists */
  $$('.co-cta').forEach((a, i) => { const c = COMPANIES[i]; if (c && c.page) a.href = c.page; else soon(a); });
  $$('.f-link[href*="#co-"]').forEach(a => { const c = COMPANIES.find(x => a.getAttribute('href').endsWith('#co-' + x.k)); if (c && c.page) a.href = c.page; });

  /* ---------- real contact links (details already shown in the footer / used by the current site) ---------- */
  const MAIL = 'mailto:AlraiyesCorporation@alrayees.com', WA = 'https://wa.me/962787000185';
  const toLink = (span, href) => {
    const a = document.createElement('a');
    a.className = span.className; a.href = href; a.append(...span.childNodes);
    if (/^https/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    span.replaceWith(a);
  };
  $$('span.f-link').forEach(s => {
    const t = s.textContent;
    if (t.includes('@')) toLink(s, MAIL);
    else if (t.includes('962')) toLink(s, 'tel:+962782990001');
    else if (t.includes('63 961')) toLink(s, 'tel:+639616416818');
    else toLink(s, WA);
  });
  const ctaMain = $('.cta .btn-gold'), ctaWa = $('.cta .btn-line');
  if (ctaMain) ctaMain.href = MAIL;
  if (ctaWa) Object.assign(ctaWa, { href: WA, target: '_blank', rel: 'noopener' });

  /* ---------- menu ---------- */
  const nav = $('#nav'), menuBtn = $('#menuBtn'), panel = $('#menuPanel');
  const setMenu = o => { panel.classList.toggle('is-open', o); nav.classList.toggle('menu-open', o); menuBtn.setAttribute('aria-expanded', o); menuBtn.setAttribute('aria-label', o ? t('إغلاق القائمة', 'Close menu') : t('فتح القائمة', 'Open menu')); };
  menuBtn.addEventListener('click', () => setMenu(!panel.classList.contains('is-open')));
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (panel.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } closeDD(); } });
  mobile.addEventListener('change', () => setMenu(false));

  /* ---------- homepage: companies tabs, dots, swipe ---------- */
  let acc = 0, lastY = scrollY, cards0 = [];
  const cards = $('#cards'), slots = $$('.card-slot');
  if (home) {
    const tabs = $$('.tab'), tabsEl = $('.tabs'), dots = $('#dots');
    cards0 = slots.map(s => s.firstElementChild);
    let cur = -1, seen = 0;
    const mark = i => {
      if (i === cur) return; cur = i;
      tabs.forEach((t, j) => { t.classList.toggle('is-active', i === j); t.setAttribute('aria-selected', i === j); });
      $$('button', dots).forEach((d, j) => d.classList.toggle('is-active', i === j));
      $('#carCount').textContent = '0' + (i + 1) + ' / 06';
      if (seen++ && tabsEl.scrollWidth > tabsEl.clientWidth + 2) {
        const a = tabs[i].getBoundingClientRect(), b = tabsEl.getBoundingClientRect();
        tabsEl.scrollTo({ left: (EN ? Math.max : Math.min)(0, tabsEl.scrollLeft + (a.left + a.right) / 2 - (b.left + b.right) / 2), behavior: reduceMQ.matches ? 'auto' : 'smooth' });
      }
      fire('company', i);
    };
    const go = i => {
      if (mobile.matches) {
        const pad = parseFloat(getComputedStyle(cards).paddingRight);
        const dx = EN ? slots[i].getBoundingClientRect().left - cards.getBoundingClientRect().left - pad : slots[i].getBoundingClientRect().right - cards.getBoundingClientRect().right + pad;
        cards.scrollTo({ left: cards.scrollLeft + dx, behavior: reduceMQ.matches ? 'auto' : 'smooth' });
        const r = cards.getBoundingClientRect();
        if (r.top > innerHeight * .8 || r.bottom < 120) scrollY_(r.top + scrollY - 90);
      } else {
        /* travelling to a card: keep the nav away so it never covers the card's top on short screens */
        AR.lock = performance.now() + 1800;
        addEventListener('scrollend', () => setTimeout(() => { AR.lock = 0; acc = 0; lastY = scrollY; }, 150), { once: true });
        const r = cards0[i].getBoundingClientRect();
        scrollY_(AR.stack ? AR.stack.yFor(i) : r.top + scrollY - Math.max(16, (innerHeight - r.height) / 2));
      }
    };
    AR.go = go; AR.mark = mark;
    slots.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', t('الشركة ', 'Company ') + (i + 1)); b.onclick = () => go(i);
      dots.append(b);
    });
    dots.parentElement.removeAttribute('aria-hidden');
    tabs.forEach((t, i) => {
      t.setAttribute('role', 'tab');
      t.addEventListener('click', () => { go(i); if (!AR.stack && !mobile.matches) mark(i); });
      t.addEventListener('keydown', e => {
        const d = { ArrowLeft: EN ? -1 : 1, ArrowRight: EN ? 1 : -1 }[e.key]; if (!d) return;
        e.preventDefault(); const n = (i + d + 6) % 6; tabs[n].focus({ preventScroll: true }); tabs[n].click();
      });
    });
    let raf = 0;
    cards.addEventListener('scroll', () => {
      if (!mobile.matches || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const c = cards.getBoundingClientRect(), pad = parseFloat(getComputedStyle(cards).paddingRight), m = EN ? c.left + pad : c.right - pad;
        const atEnd = Math.abs(cards.scrollLeft) + cards.clientWidth >= cards.scrollWidth - 4;
        const d = slots.map(s => Math.abs(s.getBoundingClientRect()[EN ? 'left' : 'right'] - m));
        mark(atEnd ? 5 : d.indexOf(Math.min(...d)));
        fire('swipe');
      });
    }, { passive: true });
    mark(0);
  }

  /* ---------- "companies" dropdown ---------- */
  const ddLink = $('.nl[href$="#companies"]');
  const dd = Object.assign(document.createElement('div'), { className: 'dd', id: 'ddCompanies' });
  COMPANIES.forEach((c, i) => {
    const href = c.page || (home ? '#co-' + c.k : 'index.html#co-' + c.k);
    const a = Object.assign(document.createElement('a'), { href, className: 'dd-item' });
    a.style.setProperty('--accent', c.accent);
    a.innerHTML = '<i></i><span></span>'; $('span', a).textContent = c.ar;
    if (document.body.dataset.company === c.k) a.setAttribute('aria-current', 'page');
    if (home && !c.page) a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); closeDD(); AR.go(i); });
    dd.append(a);
  });
  const ddWrap = Object.assign(document.createElement('div'), { className: 'dd-wrap' });
  ddLink.replaceWith(ddWrap); ddWrap.append(ddLink, dd);
  ddLink.setAttribute('aria-haspopup', 'true'); ddLink.setAttribute('aria-controls', 'ddCompanies');
  let ddT;
  const openDD = () => { clearTimeout(ddT); ddWrap.classList.add('is-open'); ddLink.setAttribute('aria-expanded', 'true'); };
  function closeDD() { clearTimeout(ddT); ddWrap.classList.remove('is-open'); ddLink.setAttribute('aria-expanded', 'false'); }
  closeDD();
  ddWrap.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') openDD(); });
  ddWrap.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') ddT = setTimeout(closeDD, 160); });
  ddWrap.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) openDD(); });
  ddWrap.addEventListener('focusout', e => { if (!ddWrap.contains(e.relatedTarget)) closeDD(); });
  let lastTouch = false;
  ddLink.addEventListener('pointerdown', e => { lastTouch = e.pointerType === 'touch'; });
  ddLink.addEventListener('click', e => { if (lastTouch && !ddWrap.classList.contains('is-open')) { e.preventDefault(); e.stopPropagation(); openDD(); } else closeDD(); });
  document.addEventListener('pointerdown', e => { if (!ddWrap.contains(e.target)) closeDD(); });

  /* ---------- in-page links ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute('href').slice(1), el = document.getElementById(id);
    if (!el) return;
    e.preventDefault(); setMenu(false);
    const ci = slots.indexOf(el);
    if (ci >= 0) return AR.go(ci);
    scrollY_(id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY);
    history.replaceState(null, '', '#' + id);
  });

  /* ---------- nav state ---------- */
  const navLinks = $$('.nl'), watch = home ? ['top', 'companies', 'about', 'presence'] : [];
  const contact = home ? $('#contact') : null, bar = Object.assign(document.createElement('span'), { className: 'nav-bar' });
  nav.append(bar);
  let tick = 0;
  const onScroll = () => {
    tick = 0;
    /* read everything first, write after: no forced layout while scrolling */
    const y = scrollY, d = y - lastY, prog = y / Math.max(1, root.scrollHeight - innerHeight), at = innerHeight * .4; lastY = y;
    let id = 'top';
    for (const k of watch) if (document.getElementById(k).getBoundingClientRect().top < at) id = k;
    if (contact && contact.getBoundingClientRect().top < at) id = '';
    /* no deck (very short screens, reduced motion): the tab follows the card nearest the middle */
    let near = -1;
    if (home && !AR.stack && !mobile.matches) { const m = innerHeight / 2, ds = cards0.map(c => { const r = c.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - m); }); near = ds.indexOf(Math.min(...ds)); }
    acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
    if (near >= 0) AR.mark(near);
    nav.classList.toggle('is-solid', y > 60);
    if (y < 200 || nav.classList.contains('menu-open') || nav.matches(':has(:focus-visible)')) nav.classList.remove('is-hidden');
    else if (AR.lock > performance.now()) nav.classList.add('is-hidden');
    else if (acc > 24) { nav.classList.add('is-hidden'); closeDD(); }
    else if (acc < -24) nav.classList.remove('is-hidden');
    if (home) navLinks.forEach(l => { const on = l.getAttribute('href') === '#' + id; if (on !== l.classList.contains('is-active')) { l.classList.toggle('is-active', on); on ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); fire('nav'); } });
    bar.style.transform = 'scaleX(' + prog.toFixed(4) + ')';
  };
  addEventListener('scroll', () => { tick ||= requestAnimationFrame(onScroll); }, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
  onScroll();

  /* ---------- tabs anywhere: [data-tabs] holds role=tab buttons that point at role=tabpanel ids ---------- */
  $$('[data-tabs]').forEach(list => {
    const ts = $$('[role="tab"]', list), panels = ts.map(t => document.getElementById(t.getAttribute('aria-controls')));
    const pick = (i, focus) => {
      ts.forEach((t, j) => { const on = i === j; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; t.classList.toggle('is-active', on); panels[j].hidden = !on; });
      if (focus) ts[i].focus();
      fire('tab', { list, i, panel: panels[i] });
    };
    ts.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', e => {
        const n = { ArrowLeft: i + 1, ArrowRight: i - 1, Home: 0, End: ts.length - 1 }[e.key];
        if (n === undefined) return; e.preventDefault(); pick((n + ts.length) % ts.length, true);
      });
    });
    pick(Math.max(0, ts.findIndex(t => t.getAttribute('aria-selected') === 'true')));
  });

  /* ---------- inquiry form: builds an email or WhatsApp message (a static site cannot send it by itself) ---------- */
  $$('form[data-inquiry]').forEach(form => {
    const err = $('.form-error', form);
    const collect = () => {
      const bad = $$('[required]', form).filter(f => !f.value.trim());
      $$('[aria-invalid]', form).forEach(f => f.removeAttribute('aria-invalid'));
      bad.forEach(f => f.setAttribute('aria-invalid', 'true'));
      if (bad.length) { err.textContent = t('يرجى تعبئة: ', 'Please fill in: ') + bad.map(f => $('label[for="' + f.id + '"]', form).textContent.replace('*', '').trim()).join(t('، ', ', ')); err.hidden = false; bad[0].focus(); return null; }
      err.hidden = true;
      return $$('[name]', form).filter(f => (f.type !== 'radio' || f.checked) && f.value.trim()).map(f => {
        const l = f.type === 'radio' ? $('legend', f.closest('fieldset')) : $('label[for="' + f.id + '"]', form);
        return (l ? l.textContent.replace('*', '').trim() : f.name) + ': ' + f.value.trim();
      }).join('\n');
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const body = collect(); if (!body) return;
      const via = e.submitter && e.submitter.value === 'whatsapp' ? 'wa' : 'mail';
      const subject = form.dataset.subject || t('طلب عرض سعر', 'Quote request');
      const href = via === 'wa' ? 'https://wa.me/' + form.dataset.whatsapp + '?text=' + encodeURIComponent(subject + '\n' + body)
        : 'mailto:' + form.dataset.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      const a = Object.assign(document.createElement('a'), { href });
      if (via === 'wa') { a.target = '_blank'; a.rel = 'noopener'; }
      document.body.append(a); a.click(); a.remove();
      say(via === 'wa' ? t('فُتحت محادثة واتساب بتفاصيل طلبك', 'A WhatsApp chat has opened with your request details') : t('فُتح تطبيق البريد برسالة جاهزة، اضغط إرسال لإتمام الطلب', 'Your email app has opened with a ready message. Press send to complete the request'));
      fire('inquiry', via);
    });
    $$('input,select,textarea', form).forEach(f => f.addEventListener('input', () => { if (f.value.trim()) f.removeAttribute('aria-invalid'); }));
  });

  if (!home) return;

  /* ---------- homepage map ---------- */
  const map = $('#map'), tip = $('#tip'), line = $('#tipLine'), pins = $$('.op-pin', map);
  const small = matchMedia('(max-width: 640px)');
  const slot = Object.assign(document.createElement('div'), { className: 'tip-slot' });
  map.after(slot);
  const homeTip = () => { if (small.matches) { slot.append(tip); slot.classList.toggle('is-open', !!AR.pin); } else { map.append(tip); if (AR.pin) place(AR.pin); } };
  const place = p => {
    const k = map.clientWidth / 1184, w = tip.offsetWidth, h = tip.offsetHeight, x = p.dataset.x * k, y = p.dataset.y * k;
    const top = Math.max(0, y - h - 34), left = Math.max(0, Math.min(map.clientWidth - w, x - w + 60 * k));
    tip.style.left = left / map.clientWidth * 100 + '%'; tip.style.top = top / map.clientHeight * 100 + '%';
    line.style.left = x / map.clientWidth * 100 + '%'; line.style.top = (top + h) / map.clientHeight * 100 + '%';
    line.style.height = Math.max(0, y - top - h - 8) / map.clientHeight * 100 + '%';
  };
  const chips = $$('.chip-count');
  const show = p => {
    if (AR.pin === p) return;
    AR.pin = p; pins.forEach(q => q.classList.toggle('is-on', q === p));
    tip.innerHTML = '<b>' + p.dataset.name + '</b><small>' + p.dataset.sub + '</small>' + p.dataset.cos.split('|').map(s => {
      const [n, c] = s.split('~'); return '<span class="co"><i style="background:' + c + '"></i>' + n + '</span>';
    }).join('');
    if (small.matches) slot.classList.add('is-open'); else place(p);
    chips.forEach(c => { const on = c.dataset.name === p.dataset.name; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
    fire('pin', p);
  };
  chips.forEach(c => {
    c.dataset.name = $('span', c).textContent;
    c.tabIndex = 0; c.setAttribute('role', 'button');
    const p = pins.find(q => q.dataset.name === c.dataset.name), f = () => show(p);
    c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') f(); });
    c.addEventListener('focus', f); c.addEventListener('click', f);
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } });
  });
  pins.forEach(p => { p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(p); }); ['focus', 'click'].forEach(e => p.addEventListener(e, () => show(p))); });
  small.addEventListener('change', homeTip); homeTip();
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (AR.pin && !small.matches) place(AR.pin); }, 120); });
})();
