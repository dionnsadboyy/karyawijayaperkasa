/* Shared presentation helpers: text is never interpreted as markup. */
(() => {
 'use strict';
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const known=value=>{const s=String(value??'').trim();return /^(?:belum (?:diisi|dikonfirmasi)|data proyek belum dilengkapi|-|n\/a)$/i.test(s)?'':s;};
 const photo=(source,cms)=>{
  if(!cms&&/^[a-z]\d{2}$/.test(source))return 'assets/images/'+source+'.webp';
  return typeof source==='string'&&(/^(?:\/assets\/images\/[\w.-]+\.(?:webp|png|jpg|jpeg)|\/api\/media\/[a-f0-9-]+\.(?:webp|png|jpg))$/.test(source)||/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(source))?source:'';
 };
 const revealed = new WeakSet();
 function reveal(root){
  if(!root||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const begin=()=>{
   if(!root.isConnected)return;
   const items=[...root.querySelectorAll('[data-p1-reveal]')].filter(item=>!revealed.has(item));
   if(!items.length)return;
   const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('p1-visible');observer.unobserve(entry.target);}},{threshold:.08});
   for(const [i,item] of items.entries()){revealed.add(item);item.style.setProperty('--p1-delay',`${Math.min(i*.16,.64)}s`);item.classList.add('p1-reveal');observer.observe(item);}
   root.addEventListener('focusin',()=>items.forEach(item=>item.classList.add('p1-visible')));
  };
  if(window.KWP_PAGE_READY)window.KWP_PAGE_READY.then(begin);else begin();
 }

 window.KWPView={esc,known,photo,reveal};
 (async()=>{
  await window.KWP_CMS_READY;
  const container=document.querySelector('#project-cards');if(!container)return;
  const data=window.KWP_DATA;
  const filters=document.querySelector('#project-filters');
  let selected=new URLSearchParams(location.search).get('proyek_kategori')||'';selected=data.aliases?.[selected]||selected;
  if(!data.services.some(s=>s.id===selected))selected='';
  if(filters){filters.innerHTML=[['','Semua proyek'],...data.services.map(s=>[s.id,s.label])].map(([id,label])=>`<button type="button" data-project-filter="${esc(id)}" aria-pressed="${id===selected}">${esc(label)}</button>`).join('');
   filters.addEventListener('click',event=>{const button=event.target.closest('[data-project-filter]');if(!button)return;selected=button.dataset.projectFilter;const url=new URL(location.href);if(selected)url.searchParams.set('proyek_kategori',selected);else url.searchParams.delete('proyek_kategori');try{history.replaceState(null,'',url);}catch{}render();});}
  function render(){
  const projects=data.projects.filter(p=>!selected||p.service===selected);
  container.innerHTML=projects.map(p=>{
   const category=data.services.find(s=>s.id===p.service),image=photo(p.photos?.[0]?.[0],data.cms),location=known(p.location);
   return `<article class="portfolio-card" data-p1-reveal><a class="portfolio-photo" href="detail-proyek.html?id=${encodeURIComponent(p.id)}" tabindex="-1" aria-hidden="true">${image?`<img src="${esc(image)}" alt="" loading="lazy" decoding="async">`:'<span class="portfolio-no-photo">Dokumentasi KWP</span>'}<span class="portfolio-photo-label">${esc(category?.label||'Dokumentasi proyek')}</span></a><div class="portfolio-copy"><h3><a href="detail-proyek.html?id=${encodeURIComponent(p.id)}">${esc(p.title)}</a></h3>${location?`<p class="portfolio-location">${esc(location)}</p>`:''}${known(p.subtitle)?`<p>${esc(p.subtitle)}</p>`:''}<a class="portfolio-detail" href="detail-proyek.html?id=${encodeURIComponent(p.id)}">Lihat detail <span aria-hidden="true">↗</span></a></div></article>`;
  }).join('');
  const section=document.querySelector('.portfolio');
  if(!projects.length){container.innerHTML=`<p class="portfolio-empty">${data.backendUnavailable?'Dokumentasi belum dapat dimuat. Silakan coba kembali.':selected?'Belum ada dokumentasi pada kategori ini. Pilih kategori lain atau Semua proyek.':'Dokumentasi proyek sedang diperbarui.'}</p>`;}
  filters?.querySelectorAll('[data-project-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.projectFilter===selected)));
  const status=document.querySelector('#project-filter-status');if(status)status.textContent=projects.length+' dokumentasi ditampilkan';
  reveal(section);
  }render();
 })();
})();
