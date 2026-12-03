(async()=>{
 'use strict';
 await window.KWP_CMS_READY;
 const {esc,known,photo,reveal}=window.KWPView,data=window.KWP_DATA,query=new URLSearchParams(location.search),requested=query.get('id');
 const requestedService=data.aliases?.[query.get('layanan')]||query.get('layanan')||(!data.projectAliases?.[requested]&&data.aliases?.[requested]);
 const id=requestedService?null:data.projectAliases?.[requested]||requested||data.projects[0]?.id,project=requestedService?null:data.projects.find(p=>p.id===id);
 const body=document.querySelector('#project-body'),title=document.querySelector('#project-title'),subtitle=document.querySelector('#project-subtitle'),cover=document.querySelector('#project-cover'),back=document.querySelector('#back-service');
 const meta=(selector,value)=>{const element=document.querySelector(selector);if(element)element.setAttribute('content',value);};
 if(!project){
  title.textContent=data.backendUnavailable?'Dokumentasi belum dapat dimuat':'Dokumentasi Belum Tersedia';subtitle.textContent='Kembali ke daftar dokumentasi proyek atau hubungi tim KWP.';
  cover.hidden=true;document.querySelector('.project-hero-button').hidden=true;document.querySelector('.project-detail').classList.add('project-unavailable');
  body.innerHTML='<div class="empty-project"><h2>Data proyek belum tersedia</h2><p>Telusuri dokumentasi lain melalui tautan di bawah.</p></div>';
  const service=data.services.find(s=>s.id===(requestedService||id));if(service)back.href='layanan.html?kategori='+encodeURIComponent(service.id);
  document.title=title.textContent+' | KWP';const robots=document.createElement('meta');robots.name='robots';robots.content='noindex,follow';document.head.append(robots);return;
 }
 window.KWP_CURRENT_PROJECT=project.id;
 const service=data.services.find(s=>s.id===project.service),photos=project.photos.map(([source,caption])=>({path:photo(source,data.cms),caption:known(caption)||project.title})).filter(p=>p.path);
 title.textContent=project.title;subtitle.textContent=known(project.subtitle);subtitle.hidden=!known(project.subtitle);
 document.querySelector('#project-category').textContent=service?.label||'';
 if(photos.length){cover.src=photos[0].path;cover.alt=photos[0].caption;}else cover.hidden=true;
 back.href='layanan.html?kategori='+encodeURIComponent(project.service);document.querySelector('#project-quote').href='index.html?kategori='+encodeURIComponent(project.service)+'&penawaran=1#kontak';
 document.title=project.title+' | PT. Karya Wijaya Perkasa';
 const description=known(project.subtitle)||'Dokumentasi '+project.title+' dari PT. Karya Wijaya Perkasa.',canonical='https://karyawijayaperkasa.pages.dev/detail-proyek?id='+encodeURIComponent(project.id);
 document.querySelector('link[rel="canonical"]').href=canonical;meta('meta[name="description"]',description.slice(0,180));meta('meta[property="og:title"]',document.title);meta('meta[property="og:description"]',description.slice(0,180));meta('meta[property="og:url"]',canonical);
 if(photos[0]&&!photos[0].path.startsWith('data:'))meta('meta[property="og:image"]',new URL(photos[0].path,location.href).href);
 const info=[['Lokasi',project.location],['Klien',project.client],['Periode',project.date],['Peran KWP',project.role]].filter(([,v])=>known(v));
 const summary=known(project.subtitle)?`<div class="project-overview" data-p1-reveal><h2>Tentang proyek</h2><p>${esc(project.subtitle)}</p></div>`:'';
 const metadata=info.length?`<dl class="project-metadata">${info.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(known(value))}</dd></div>`).join('')}</dl>`:'';
 body.innerHTML=summary+metadata+`<div id="dokumentasi" class="project-gallery-heading" data-p1-reveal><span aria-hidden="true"></span><h2>Dokumentasi lapangan</h2><p>${photos.length?'Klik foto untuk melihat ukuran penuh.':'Dokumentasi foto sedang diperbarui.'}</p></div><div class="project-gallery project-gallery-modern">${photos.map((p,i)=>`<figure data-p1-reveal><button class="gallery-open" type="button" data-photo="${i}" aria-label="Lihat foto ${i+1}: ${esc(p.caption)}"><img src="${esc(p.path)}" alt="${esc(p.caption)}" loading="lazy" decoding="async"><span class="gallery-expand" aria-hidden="true">↗</span><span class="gallery-photo-caption" aria-hidden="true">${esc(p.caption)}</span></button><figcaption class="visually-hidden">${esc(p.caption)}</figcaption></figure>`).join('')}</div>`;
 reveal(document.querySelector('.project-detail-content'));
 const dialog=document.querySelector('#photo-lightbox'),image=document.querySelector('#lightbox-image');let selected=0,opener;
 function display(index){selected=(index+photos.length)%photos.length;image.src=photos[selected].path;image.alt=photos[selected].caption;document.querySelector('#lightbox-caption').textContent=photos[selected].caption;document.querySelector('#lightbox-count').textContent=`${selected+1} / ${photos.length}`;for(const side of ['prev','next'])document.querySelector('#lightbox-'+side).disabled=photos.length<2;}
 body.addEventListener('click',event=>{const trigger=event.target.closest('[data-photo]');if(!trigger)return;opener=trigger;display(Number(trigger.dataset.photo));dialog.showModal();document.documentElement.classList.add('lightbox-open');document.querySelector('#lightbox-close').focus();});
 const close=()=>{dialog.close();document.documentElement.classList.remove('lightbox-open');opener?.focus({preventScroll:true});};
 document.querySelector('#lightbox-close').addEventListener('click',close);
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
 document.querySelector('#lightbox-prev').addEventListener('click',()=>display(selected-1));document.querySelector('#lightbox-next').addEventListener('click',()=>display(selected+1));
 dialog.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();display(selected-1);}if(event.key==='ArrowRight'){event.preventDefault();display(selected+1);}});
})();
