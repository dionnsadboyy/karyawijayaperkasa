/* Animasi sesuai storyboard ACC. HTML tetap terbaca tanpa JavaScript. */
(async () => {
  'use strict';
  await window.KWP_CMS_READY;
  await window.KWP_PAGE_READY;
  const desktop = matchMedia('(min-width: 1101px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22,1,.36,1)';
  const scopes = new Set();
  const live = new Set();
  let cover;
  const canMove = () => desktop.matches && !reduced.matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  function animate(el, frames, options) {
    if (!el || !canMove() || !el.animate) return null;
    const animation = el.animate(frames, {easing: ease, fill: 'both', ...options});
    live.add(animation);
    animation.onfinish = () => { live.delete(animation); animation.cancel(); };
    animation.oncancel = () => live.delete(animation);
    return animation;
  }
  function reveal(el, kind = 'up', delay = 0, duration = 1) {
    if (!el) return;
    el.style.setProperty('--reveal-opacity', getComputedStyle(el).opacity);
    el.dataset.reveal = kind;
    el.style.setProperty('--delay', `${delay}s`);
    el.style.setProperty('--duration', `${duration}s`);
  }
  function heading(root) {
    const head = $('.section-heading', root);
    if (!head) return;
    reveal($('.section-tag', head), 'up', 0, .75);
    reveal($('h2', head), 'up', .12, .78);
    const line = document.createElement('span');
    line.className = 'motion-heading-line';
    line.setAttribute('aria-hidden', 'true');
    head.append(line);
    reveal(line, 'draw', .05, .85);
  }
  function complete(root) {
    root.classList.add('motion-complete');
    root.dataset.motionStarted = 'true';
  }
  function start(root) {
    if (root.dataset.motionStarted) return;
    root.dataset.motionStarted = 'true';
    root.classList.add('is-revealed');
  }
  function scope(root, prepare) {
    if (!root || !canMove() || !('IntersectionObserver' in window)) return;
    prepare(root);
    root.classList.add('motion-scope', 'motion-ready');
    scopes.add(root);
    root.addEventListener('focusin', () => complete(root));
  }
  const footnote = (root, delay) => reveal($('.sheet-footnote', root), 'fade', delay, .5);

  scope($('.profile'), root => {
    heading(root);
    reveal($('.profile-image', root), 'left', .45, 1.45);
    $$('.info-card', root).forEach((el, i) => reveal(el, 'right', 1.1 + i * .6, 1.1));
    footnote(root, 4);
  });
  scope($('.values'), root => {
    heading(root);
    reveal($('.watermark-image', root), 'fade', 0, 1);
    $$('.value-arrow', root).forEach((el, i) => reveal(el, 'left', .6 + i * .9, 1.1));
    $$('.value-card', root).forEach((el, i) => reveal(el, 'up', .95 + i * .9, 1.15));
    footnote(root, 4);
  });
  scope($('.ecosystem'), root => {
    heading(root);
    $$('.ecosystem-card', root).forEach((el, i) => reveal(el, 'up', .5 + i * .6, 1.2));
    $$('.ecosystem-images img', root).forEach((el, i) => reveal(el, 'wipe-right', .8 + i * .6, 1.6));
    reveal($('.core-work', root), 'up', 2.6, 1.3);
    footnote(root, 4);
  });
  const services = $('.services');
  scope(services, root => {
    reveal($('.service-tabs', root), 'up', 0, .9);
    $$('.service-panel', root).forEach(panel => {
      reveal($('.service-background', panel), 'zoom', .3, 1.3);
      reveal($('.service-heading', panel), 'left', .8, 1.4);
      $$('.service-card', panel).forEach((el, i) => reveal(el, 'up', 1.4 + i * .6, 1.1));
      reveal($('.service-actions', panel), 'up', 3.6, 1);
      footnote(panel, 4);
    });
  });
  scope($('.partnership'), root => {
    heading(root);
    reveal($('.partnership-image', root), 'wipe-left', .4, 1.5);
    reveal($('.partnership-intro', root), 'left', 1.2, 1);
    $$('.scheme-card', root).forEach((el, i) => reveal(el, 'up', 1.6 + i * .6, 1.2));
    footnote(root, 4.1);
  });
  scope($('.process'), root => {
    heading(root);
    reveal($('.watermark-image', root), 'fade', 0, 1);
    $$('.process-grid li', root).forEach((el, i) => {
      const delay = .6 + i * .8;
      el.style.setProperty('--step-color', getComputedStyle(el).borderTopColor);
      el.style.setProperty('--step-delay', `${delay}s`);
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.classList.add('process-border');
      svg.setAttribute('aria-hidden', 'true');
      const rect = document.createElementNS(ns, 'rect');
      for (const [key, val] of Object.entries({x:'1',y:'1',rx:'22',pathLength:'1'})) rect.setAttribute(key, val);
      svg.append(rect); el.prepend(svg);
      reveal(el, 'up', delay, 1.1);
      reveal(rect, 'border', delay, 1.1);
      reveal($('.process-icon', el), 'fade', delay + .1, .7);
      reveal($('.step-number', el), 'pop', delay + .18, .7);
      reveal($('h3', el), 'up', delay + .25, .7);
      reveal($('p', el), 'up', delay + .3, .8);
    });
    footnote(root, 4.9);
  });
  scope($('.contact'), root => {
    reveal($('.contact-image, .contact-visual', root), 'left', 0, 1.6);
    reveal($('.quote-wrap', root), 'right', .7, 1.4);
    reveal($('.section-tag', root), 'up', .4, 1);
    reveal($('h2', root), 'up', .55, 1.1);
    reveal($('.contact-intro', root), 'up', .75, 1.05);
    $$('.contact-table > div', root).forEach((el, i) => reveal(el, 'right', 1.2 + i * .4, .9));
    reveal($('.contact-button', root), 'button', 3.6, 1.2);
  });
  scope($('.site-footer'), root => {
    reveal($('.footer-topline', root), 'draw', 0, .9);
    reveal($('.footer-identity', root), 'up', .3, 1.5);
    $$('.footer-navigation nav a', root).forEach((el, i) => reveal(el, 'up', 1 + i * .18, .85));
    reveal($('.back-top', root), 'fade', 1.65, .9);
    reveal($('.footer-bottom', root), 'fade', 2.1, 1.1);
  });

  if (scopes.size) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) start(entry.target);
        else if (entry.target.dataset.motionStarted && entry.boundingClientRect.bottom < 0) complete(entry.target);
      });
    }, {threshold: [.12], rootMargin: '0px 0px -6% 0px'});
    scopes.forEach(root => observer.observe(root));
  }

  // Satu urutan pembuka: foto naik, huruf tampil satu per satu, subtitle dari kiri.
  cover = $('.cover');
  function finishIntro() {
    cover?.classList.add('intro-complete');
    $('.site-header')?.classList.remove('header-enter');
  }
  if (cover && window.KWP_HOME_INTRO !== false && canMove() && scrollY < 100 && (!location.hash || /^(#beranda|#top)$/.test(location.hash))) {
    const title = $('h1', cover);
    const lines = [...title.childNodes].map(node => node.nodeName === 'BR' ? '\n' : node.textContent).join('').split('\n');
    title.setAttribute('aria-label', lines.join(' '));
    title.replaceChildren();
    lines.forEach((text, row) => {
      const line = document.createElement('span');
      line.className = 'title-line'; line.setAttribute('aria-hidden', 'true');
      [...text].forEach((char, index) => {
        const span = document.createElement('span');
        span.className = 'type-char'; span.textContent = char;
        const delay = row === 0 ? .65 + (index + 1) * .115 : .65 + lines[0].length * .115 + .28 + (index + 1) * (2.9 - lines[0].length * .115 - .28) / text.length;
        span.style.setProperty('--char-delay', `${delay}s`);
        line.append(span);
      });
      title.append(line);
    });
    cover.classList.add('cover-play');
    $('.site-header')?.classList.add('header-enter');
    cover.addEventListener('focusin', finishIntro, {once:true});
  }

  // Navbar tetap utuh di atas; menyusut menjadi satu logo setelah scroll.
  const header = $('.site-header');
  const orb = $('.nav-orb', header);
  const nav = $('nav', header);
  const brand = $('.brand', header);
  const cta = $('.nav-cta', header);
  let rolled = false, expanded = false, frame = 0;
  function paintNav() {
    const active = desktop.matches;
    const folded = active && rolled && !expanded;
    header.classList.toggle('motion-nav', active);
    header.classList.toggle('nav-rolled', active && rolled);
    header.classList.toggle('nav-expanded', active && rolled && expanded);
    orb.hidden = !active;
    orb.tabIndex = active && rolled ? 0 : -1;
    orb.setAttribute('aria-hidden', String(!active || !rolled));
    orb.setAttribute('aria-expanded', String(active && rolled && expanded));
    orb.setAttribute('aria-label', expanded ? 'Tutup navigasi' : 'Buka navigasi');
    nav.inert = folded; cta.inert = folded; brand.inert = active && rolled;
  }
  function closeNav(focus = false) {
    if (!expanded) return;
    expanded = false; paintNav();
    if (focus && rolled && desktop.matches) orb.focus({preventScroll:true});
  }
  function updateNav() {
    frame = 0;
    const next = desktop.matches && (rolled ? scrollY > 24 : scrollY > 100);
    if (next === rolled) return;
    const inMenu = nav.contains(document.activeElement) || document.activeElement === brand || document.activeElement === cta;
    const inOrb = document.activeElement === orb;
    rolled = next; expanded = false; paintNav();
    if (rolled) {
      finishIntro();
      if (inMenu) orb.focus({preventScroll:true});
    } else if (inOrb) brand.focus({preventScroll:true});
  }
  orb.addEventListener('click', () => { if (desktop.matches && rolled) { expanded = !expanded; paintNav(); } });
  header.addEventListener('click', event => { if (event.target.closest('nav a,.nav-cta')) closeNav(); });
  document.addEventListener('click', event => { if (!header.contains(event.target)) closeNav(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) { event.preventDefault(); closeNav(true); }
  });
  header.addEventListener('focusout', event => {
    if (expanded && event.relatedTarget && !header.contains(event.relatedTarget)) closeNav();
  });
  addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(updateNav); }, {passive:true});
  paintNav(); updateNav();
  addEventListener('pageshow', updateNav);

  // Tinggi panel diukur dari seluruh kategori sehingga tab tidak menggeser konten bawah.
  const stage = $('.service-stage');
  const tablist = $('.service-tabs');
  let indicator;
  if (tablist) {
    indicator = document.createElement('span');
    indicator.className = 'tab-indicator'; indicator.setAttribute('aria-hidden', 'true');
    tablist.append(indicator); tablist.classList.add('has-indicator');
  }
  function positionIndicator() {
    const tab = $('[role="tab"][aria-selected="true"]', tablist || document);
    if (!tab || !indicator) return;
    indicator.style.width = `${tab.offsetWidth}px`;
    indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
  }
  function measurePanels() {
    if (!stage) return;
    stage.style.removeProperty('--service-height');
    let height = 0;
    $$('.service-panel', stage).forEach(panel => {
      if (panel.hidden) panel.classList.add('service-measure');
      height = Math.max(height, panel.getBoundingClientRect().height);
      panel.classList.remove('service-measure');
    });
    stage.style.setProperty('--service-height', `${Math.ceil(height)}px`);
    positionIndicator();
  }
  measurePanels();
  document.fonts?.ready.then(measurePanels);
  let sizeTimer;
  addEventListener('resize', () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(measurePanels, 100); });

  let switchToken = 0;
  let tabAnimations = [];
  function switchService(target, show) {
    if (!target) return;
    const token = ++switchToken;
    tabAnimations.forEach(animation => animation?.cancel()); tabAnimations = [];
    positionIndicator();
    const old = $('.service-panel:not([hidden])', stage || document);
    if (old === target) { show(); return; }
    if (!canMove() || !services?.dataset.motionStarted || !old) { show(); measurePanels(); return; }
    old.classList.add('tab-visited');
    const out = animate(old, [{opacity:1},{opacity:0}], {duration:200});
    const enter = () => {
      if (token !== switchToken) return;
      show(); out?.cancel(); target.classList.add('tab-visited');
      const add = (el, keyframes, options) => tabAnimations.push(animate(el, keyframes, options));
      add($('.service-background', target), [{opacity:0,transform:'scale(1.035)'},{opacity:1,transform:'scale(1)'}], {duration:900});
      add($('.service-heading', target), [{opacity:0,transform:'translateX(20px)'},{opacity:1,transform:'translateX(0)'}], {duration:850,delay:50});
      $$('.service-card', target).forEach((el,i) => add(el, [{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'translateY(0)'}], {duration:650,delay:150+i*100}));
      add($('.sheet-footnote', target), [{opacity:0},{opacity:1}], {duration:600,delay:400});
    };
    if (out) { tabAnimations.push(out); out.finished.then(enter, () => {}); }
    else enter();
  }
  window.KWP_MOTION = Object.freeze({switchService});

  $$('[data-back-top]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    scrollTo({top:0, behavior:reduced.matches ? 'auto' : 'smooth'});
  }));
  function stopMotion() {
    finishIntro(); scopes.forEach(complete); live.forEach(animation => animation.finish());
  }
  reduced.addEventListener('change', () => { if (reduced.matches) stopMotion(); });
  desktop.addEventListener('change', () => {
    rolled = false; expanded = false; paintNav(); updateNav();
    if (!desktop.matches) stopMotion();
    measurePanels();
  });
  addEventListener('pagehide', stopMotion);
})();
