/* Careers use the same measured entrance tempo as home, on desktop and phone. */
(async () => {
  'use strict';
  await Promise.allSettled([window.KWP_CAREERS_READY, window.KWP_PAGE_READY]);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const intro = document.querySelector('.career-intro');
  const detail = document.querySelector('.job-detail-heading');
  if ((!intro && !detail) || reduced.matches || !Element.prototype.animate) return;
  const live = new Set(), played = new WeakSet();
  const ease = 'cubic-bezier(.22,1,.36,1)';
  function animate(element, transform, delay = 0, duration = 1200) {
    if (!element) return;
    const animation = element.animate([
      {opacity:0, transform}, {opacity:1, transform:'none'}
    ], {duration, delay, easing:ease, fill:'backwards'});
    live.add(animation);
    const clear = () => live.delete(animation);
    animation.finished.then(clear, clear);
  }
  function complete() { live.forEach(animation => animation.cancel()); live.clear(); }
  reduced.addEventListener('change', () => { if (reduced.matches) complete(); });
  document.addEventListener('focusin', complete);
  addEventListener('pagehide', complete, {once:true});
  if (intro) {
    const title = intro.querySelector('h1');
    const lines = title.innerHTML.split(/<br\s*\/?>/i);
    const label = lines.map(line => new DOMParser().parseFromString(line, 'text/html').body.textContent).join(' ');
    title.setAttribute('aria-label', label);
    title.replaceChildren(...lines.map(line => {
      const span = document.createElement('span');
      span.className = 'career-title-line'; span.setAttribute('aria-hidden', 'true');
      span.textContent = new DOMParser().parseFromString(line, 'text/html').body.textContent;
      return span;
    }));
    animate(intro.querySelector('.section-tag'), 'translateX(-26px)', 100, 900);
    title.querySelectorAll('.career-title-line').forEach((line, i) => animate(line, 'translateY(38px)', 450 + i * 450, 1400));
    animate(intro.querySelector('p:not(.career-account-note)'), 'translateX(-32px)', 1250, 1300);
    animate(intro.querySelector('.button'), 'translateY(24px)', 2000, 1050);
    animate(intro.querySelector('.career-account-note'), 'translateY(14px)', 2350, 1000);
  }
  const cards = [...document.querySelectorAll('.job-card, .career-empty')];
  const jobHeading = document.querySelector('.career-list-heading');
  function revealGroup(root, elements, baseDelay = 0) {
    if (!root) return;
    const play = () => {
      if (played.has(root) || reduced.matches) return;
      played.add(root);
      elements.forEach((element, i) => animate(element, 'translateY(30px)', baseDelay + Math.min(i, 4) * 260, 1200));
    };
    if (!('IntersectionObserver' in window)) { play(); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { play(); observer.disconnect(); }
    }, {threshold:.08});
    observer.observe(root);
    root.addEventListener('focusin', () => { observer.disconnect(); complete(); }, {once:true});
  }
  revealGroup(jobHeading, jobHeading ? [...jobHeading.children] : [], intro ? 500 : 0);
  cards.forEach((card, i) => revealGroup(card, [card], Math.min(i % 2, 1) * 260));
  if (detail) {
    animate(document.querySelector('.job-back'), 'translateX(-20px)', 100, 900);
    animate(detail.querySelector('h1'), 'translateY(32px)', 350, 1350);
    animate(detail.querySelector('.job-meta'), 'translateX(-24px)', 900, 1100);
    revealGroup(document.querySelector('#job-description'), [...document.querySelectorAll('.job-copy')], 350);
    revealGroup(document.querySelector('.application-panel'), [document.querySelector('.application-panel')], 850);
  }
})();
