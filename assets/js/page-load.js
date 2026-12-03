/* One welcome per tab. Real loading uses a grace period and overlaps the page reveal. */
(() => {
  'use strict';
  const domReady = document.readyState === 'loading'
    ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true}))
    : Promise.resolve();
  const loaded = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise(resolve => addEventListener('load', resolve, {once:true}));
  const introKey = 'kwp.home.intro.seen.v2';
  const home = document.body?.dataset.page === 'home';
  let seen = false;
  try { seen = sessionStorage.getItem(introKey) === '1'; } catch { /* Storage is optional. */ }
  const intro = home && !seen && scrollY < 100 && (!location.hash || /^(#beranda|#top)$/.test(location.hash));
  window.KWP_HOME_INTRO = intro;
  if (intro) document.documentElement.classList.add('kwp-home-intro-pending');
  const loading = window.KWPLoader?.start({intro});
  loading?.ready?.then(shown => {
    if (intro && shown) try { sessionStorage.setItem(introKey, '1'); } catch {}
  });
  if (loading) document.documentElement.classList.add('kwp-page-loading');
  const photo = domReady.then(async () => {
    const image = document.querySelector('.cover-photo > img');
    if (image?.decode) try { await image.decode(); } catch { /* Keep the page usable on image failure. */ }
  });
  // Deferred scripts still run while readyState is "interactive". Read their
  // readiness promises after load, rather than capturing undefined promises early.
  const content = loaded.then(() => Promise.allSettled([
    photo, window.KWP_CMS_READY, window.KWP_CAREERS_READY,
    window.KWP_ADMIN_READY, window.KWP_ADMIN_P2_READY
  ]));
  window.KWP_PAGE_READY = (loading?.revealed || loading?.finished || content).then(() => {
    document.documentElement.classList.remove('kwp-page-loading', 'kwp-home-intro-pending');
    window.KWP_PAGE_VISIBLE = true;
    dispatchEvent(new CustomEvent('kwp:page:ready'));
  });
  content.finally(() => loading?.finish());
})();
