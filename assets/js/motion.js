/* Gerakan halaman pertama dan navigasi desktop. Tanpa dependensi eksternal. */
(() => {
  'use strict';
  const header = document.querySelector('.site-header');
  const orb = header?.querySelector('.nav-orb');
  if (!header || !orb) return;
  const desktop = matchMedia('(min-width: 981px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = header.querySelector('nav');
  const brand = header.querySelector('.brand');
  const cta = header.querySelector('.nav-cta');
  const symbol = orb.querySelector('img');
  let rolled = false;
  let expanded = false;
  let frame = 0;
  let turn;
  const entrance = [];

  function paint() {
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
    nav.inert = folded;
    cta.inert = folded;
    brand.inert = active && rolled;
  }

  function close(returnFocus = false) {
    if (!expanded) return;
    expanded = false;
    paint();
    if (returnFocus && rolled && desktop.matches) orb.focus({preventScroll: true});
  }

  function updateScroll() {
    frame = 0;
    const next = desktop.matches && (rolled ? scrollY > 24 : scrollY > 100);
    if (next === rolled) return;
    const focusInMenu = nav.contains(document.activeElement) ||
      document.activeElement === cta || document.activeElement === brand;
    const focusInOrb = document.activeElement === orb;
    rolled = next;
    expanded = false;
    paint();
    turn?.cancel();
    if (rolled) {
      entrance.forEach(animation => animation.finish());
      if (!reduced.matches && typeof symbol.animate === 'function') {
        turn = symbol.animate([
          {transform: 'rotate(-360deg)'}, {transform: 'rotate(0deg)'}
        ], {duration: 580, easing: 'cubic-bezier(.22,1,.36,1)'});
      }
      if (focusInMenu) orb.focus({preventScroll: true});
    } else if (focusInOrb) {
      brand.focus({preventScroll: true});
    }
  }

  orb.addEventListener('click', () => {
    if (!desktop.matches || !rolled) return;
    expanded = !expanded;
    paint();
  });
  header.addEventListener('click', event => {
    if (event.target.closest('nav a, .nav-cta')) close();
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      close(true);
    }
  });
  header.addEventListener('focusout', event => {
    if (expanded && event.relatedTarget && !header.contains(event.relatedTarget)) close();
  });
  addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(updateScroll);
  }, {passive: true});
  desktop.addEventListener('change', () => {
    rolled = false;
    expanded = false;
    turn?.cancel();
    paint();
    updateScroll();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      turn?.cancel();
      entrance.forEach(animation => animation.finish());
    }
  });
  paint();
  updateScroll();
  addEventListener('pageshow', updateScroll);

  // Animasi hanya saat membuka beranda dari atas. Tautan langsung tetap segera terbaca.
  const cover = document.querySelector('.cover');
  if (!cover || reduced.matches || scrollY > 24 ||
      (location.hash && location.hash !== '#beranda') || !cover.animate) return;
  const options = {easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both'};
  function reveal(selector, delay, duration, distance = 18) {
    const element = cover.querySelector(selector);
    if (!element) return;
    entrance.push(element.animate([
      {opacity: 0, transform: `translateY(${distance}px)`},
      {opacity: 1, transform: 'translateY(0)'}
    ], {...options, delay, duration}));
  }
  entrance.push(cover.querySelector('.cover-photo > img').animate([
    {transform: 'scale(1.04)'}, {transform: 'scale(1)'}
  ], {...options, duration: 900}));
  reveal('h1', 60, 640, 22);
  reveal('.cover-subtitle', 180, 600);
  reveal('.company-motto', 300, 550, 14);
  reveal('.cover-button', 350, 550, 12);
})();
