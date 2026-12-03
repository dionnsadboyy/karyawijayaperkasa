/* Script klasik agar tetap berjalan saat index.html dibuka langsung. */
(async () => {
  'use strict';
  await window.KWP_CMS_READY;
  const data = window.KWP_DATA;
  const tabs = [...document.querySelectorAll('[data-category]')];
  const panels = [...document.querySelectorAll('.service-panel')];
  const nav = document.querySelector('#site-nav');
  const menu = document.querySelector('.menu-toggle');
  const validServices = new Set(data.services.map(service => service.id));

  // HTML awal tetap dapat dibaca. Data.js menjadi sumber isi saat JavaScript aktif.
  data.services.forEach(service => {
    const panel = document.getElementById(`panel-${service.id}`);
    if (!panel) return;
    const tab = document.getElementById(`tab-${service.id}`);
    if (tab) tab.textContent = service.label;
    const legalBadge = panel.querySelector('[data-legal-status]');
    if (legalBadge) {
      const legal = service.status_legal === 'legal';
      legalBadge.textContent = legal ? 'Legal' : 'Menunggu izin';
      legalBadge.classList.toggle('is-legal', legal);
      legalBadge.classList.toggle('is-pending', !legal);
    }
    panel.querySelector('.service-heading-row p').textContent = service.label;
    panel.querySelector('h2').textContent = service.title;
    // Hanya format penekanan yang dipakai oleh materi asli, tanpa markup bebas.
    const support = panel.querySelector('.service-support');
    support.replaceChildren();
    if (service.support) {
      const parsed = new DOMParser().parseFromString(service.support, 'text/html');
      [...parsed.body.childNodes].forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) support.append(document.createTextNode(node.textContent));
        else {
          const emphasis = document.createElement('strong');
          emphasis.textContent = node.textContent;
          support.append(emphasis);
        }
      });
    }
    [...panel.querySelectorAll('.service-card')].forEach((card, index) => {
      const item = service.cards[index];
      if (!item) return;
      card.querySelector('h3').textContent = item[1];
      card.querySelector('p').textContent = item[2];
      card.querySelector('.icon').src = `assets/icons/${item[0]}.svg`;
    });
  });

  function closeMenu() {
    nav?.classList.remove('is-open');
    menu?.setAttribute('aria-expanded', 'false');
    menu?.setAttribute('aria-label', 'Buka menu');
  }
  menu?.addEventListener('click', () => {
    const isOpen = menu.getAttribute('aria-expanded') !== 'true';
    nav.classList.toggle('is-open', isOpen);
    menu.setAttribute('aria-expanded', String(isOpen));
    menu.setAttribute('aria-label', isOpen ? 'Tutup menu' : 'Buka menu');
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
      closeMenu(); menu.focus();
    }
  });
  nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('click', event => {
    if (!event.target.closest('.site-header')) closeMenu();
  });

  function activateService(id, options = {}) {
    if (!tabs.length || !validServices.has(id)) return false;
    tabs.forEach(tab => {
      const selected = tab.dataset.category === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && options.focus) tab.focus({preventScroll: true});
    });
    const target = document.getElementById(`panel-${id}`);
    const showPanel = () => panels.forEach(panel => { panel.hidden = panel !== target; });
    if (window.KWP_MOTION && options.updateURL) window.KWP_MOTION.switchService(target, showPanel);
    else showPanel();
    const service = data.services.find(item => item.id === id);
    const projectLink = document.querySelector('[data-nav="proyek"]');
    if (projectLink && service) {
      projectLink.href = service.project ? `detail-proyek.html?id=${encodeURIComponent(service.project)}` : `detail-proyek.html?layanan=${encodeURIComponent(service.id)}`;
    }
    if (options.updateURL) {
      const url = new URL(location.href);
      url.searchParams.set('kategori', id);
      try { history.replaceState(null, '', url); } catch (_) { /* file:// tetap dapat memakai tab */ }
    }
    return true;
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateService(tab.dataset.category, {updateURL: true}));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) {
        event.preventDefault();
        activateService(tabs[next].dataset.category, {focus: true, updateURL: true});
      }
    });
  });
  document.querySelectorAll('[data-select-service]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (activateService(link.dataset.selectService, {updateURL: true})) {
        event.preventDefault();
        document.querySelector('#layanan').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
      }
    });
  });
  const requestedService=new URLSearchParams(location.search).get('kategori');
  activateService(data.aliases?.[requestedService] || (validServices.has(requestedService)?requestedService:data.services[0]?.id));

  const contactNumber = () => {
    let number = String(data.config.whatsappNumber || '').replace(/[\s()+.-]/g, '');
    if (number.startsWith('0')) number = `62${number.slice(1)}`;
    return /^\d{10,15}$/.test(number) ? number : '';
  };
  document.querySelectorAll('[data-phone-display]').forEach(node => {
    const display = data.config.whatsappDisplay;
    node.textContent = contactNumber() && (!display || /x/i.test(display)) ? `+${contactNumber()}` : display;
  });
  document.querySelectorAll('[data-website-display]').forEach(link => {
    link.textContent = data.config.websiteDisplay;
    link.href = data.config.websiteUrl || 'https://karyawijayaperkasa.pages.dev/';
  });
  document.querySelectorAll('[data-contact]').forEach(button => {
    button.addEventListener('click', () => {
      const number = contactNumber();
      if (!number) {
        const status = button.closest('section')?.querySelector('.contact-status');
        if (status) status.textContent = 'Nomor WhatsApp resmi belum tersedia. Informasi kontak akan diperbarui.';
        const row = document.querySelector('#phone-row');
        row?.classList.add('contact-focus');
        return;
      }
      const selectedId = document.querySelector('[data-category][aria-selected="true"]')?.dataset.category;
      const service = data.services.find(item => item.id === selectedId);
      const context = document.querySelector('#project-title')?.textContent || service?.label || 'kebutuhan proyek';
      const message = `Halo tim KWP, saya ingin berkonsultasi mengenai ${context}.`;
      window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    });
  });

  if (document.body.dataset.page === 'home' && 'IntersectionObserver' in window) {
    const map = {beranda:'beranda',profil:'profil',nilai:'profil',ekosistem:'layanan',layanan:'layanan',kemitraan:'kemitraan',tahapan:'tahapan',kontak:null};
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const current = map[visible.target.id];
      document.querySelectorAll('[data-nav]').forEach(link => {
        if (link.dataset.nav === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, {rootMargin:'-100px 0px -40% 0px',threshold:[0,.15,.4]});
    document.querySelectorAll('.site-main > section[id]').forEach(section => observer.observe(section));
  }
})();
