/* One page loading cycle. Page animations begin only after the overlay leaves. */
(() => {
  'use strict';
  const domReady = document.readyState === 'loading'
    ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true}))
    : Promise.resolve();
  const loaded = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise(resolve => addEventListener('load', resolve, {once:true}));
  const loading = window.KWPLoader?.start();
  if (loading) document.documentElement.classList.add('kwp-page-loading');
  const content = domReady.then(() => Promise.allSettled([
    loaded, window.KWP_CMS_READY, window.KWP_CAREERS_READY,
    window.KWP_ADMIN_READY, window.KWP_ADMIN_P2_READY
  ]));
  window.KWP_PAGE_READY = (loading ? loading.finished : content).then(() => {
    document.documentElement.classList.remove('kwp-page-loading');
    window.KWP_PAGE_VISIBLE = true;
    dispatchEvent(new CustomEvent('kwp:page:ready'));
  });
  content.finally(() => loading?.finish());
})();
