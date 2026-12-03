/* Load published D1 content before initializing existing navigation and motion. */
(() => {
 'use strict';
 const original=window.KWP_DATA;
 const iconMap={layers:'box',map:'scan-line',building:'building-2',helmet:'hard-hat',file:'file-check-2',shield:'shield-check',tool:'hammer'};
 const iconNames=new Set(['scan-line','box','drafting-compass','file-check-2','building-2','route','hammer','ruler','panels-top-left','trees','paint-roller','key-round','network','zap','pipette','wind','clipboard-check','hard-hat','chart-no-axes-combined','shield-check']);
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safePhoto=path=>typeof path==='string'&&(/^(\/assets\/images\/[a-zA-Z0-9_.-]+\.(webp|png|jpg|jpeg)|\/api\/media\/[a-f0-9-]+\.(webp|png|jpg))$/.test(path)||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(path))?path:'';
 function imageTag(path,caption=''){return `<img class="service-background-image" src="${esc(safePhoto(path))}" alt="${esc(caption)}" loading="lazy" decoding="async">`;}
 function unavailable(){
  window.KWP_DATA={...original,services:[],projects:[],cms:true,backendUnavailable:true};
  const section=document.querySelector('#layanan');if(section)section.innerHTML='<div class="empty-project"><h2>Informasi layanan belum dapat dimuat</h2><p>Silakan coba kembali atau hubungi tim KWP.</p></div>';
  const picker=document.querySelector('.project-picker');if(picker)picker.replaceChildren();
  const placeholder=document.querySelector('.placeholder-note');if(placeholder)placeholder.hidden=true;
 }
 window.KWP_CMS_READY=(async()=>{
  if(!/^https?:$/.test(location.protocol))return;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
  try{
   const response=await fetch('/api/public/content',{cache:'no-store',signal:controller.signal});if(!response.ok){unavailable();return;}
   const content=await response.json();if(!content.configured)return;
   if(!Array.isArray(content.layanan)||!Array.isArray(content.proyek)){unavailable();return;}
   const services=content.layanan.map(row=>({id:String(row.id),label:row.nama,title:row.judul,support:row.deskripsi,status_legal:row.status_legal==='legal'?'legal':'menunggu izin',photos:row.foto.map(f=>f.path).filter(safePhoto),project:content.proyek.find(p=>String(p.layanan_id)===String(row.id))?.id||null,cards:row.rincian.map(r=>{const icon=iconMap[r.icon]||r.icon;return [iconNames.has(icon)?icon:'box',r.judul,r.deskripsi];})}));
   const projects=content.proyek.map(row=>({id:String(row.id),service:String(row.layanan_id),title:row.nama,subtitle:row.deskripsi,status:'',name:row.nama,location:row.lokasi||'',client:row.klien||'',date:row.periode||'',role:row.peran_kwp||'',photos:row.foto.filter(f=>safePhoto(f.path)).map(f=>[f.path,f.caption||row.nama])}));
   const aliases={};original.services.forEach(old=>{const match=services.find(s=>s.label===old.label);if(match)aliases[old.id]=match.id;});
   const projectAliases={};original.projects.forEach(old=>{const match=projects.find(p=>p.service===aliases[old.service]);if(match)projectAliases[old.id]=match.id;});
   window.KWP_DATA={...original,services,projects,aliases,projectAliases,cms:true};
   const section=document.querySelector('#layanan');
   if(section){
    const tablist=section.querySelector('.service-tabs'),stage=section.querySelector('.service-stage');
    tablist.style.gridTemplateColumns=`repeat(${Math.min(5,Math.max(1,services.length))},minmax(0,1fr))`;
    tablist.innerHTML=services.map((s,i)=>`<button class="service-tab" id="tab-${esc(s.id)}" role="tab" aria-controls="panel-${esc(s.id)}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" type="button" data-category="${esc(s.id)}">${esc(s.label)}</button>`).join('');tablist.hidden=!services.length;
    stage.innerHTML=services.length?services.map((s,i)=>`<section class="service-panel" id="panel-${esc(s.id)}" role="tabpanel" aria-labelledby="tab-${esc(s.id)}" tabindex="0" ${i?'hidden':''}><div class="service-background ${s.photos.length<2?'one-photo':''}" aria-hidden="true">${s.photos.slice(0,2).map(p=>imageTag(p)).join('')}</div><div class="service-shade"></div><div class="service-content"><div class="service-heading"><div><div class="service-heading-row"><span class="section-tag">LAYANAN ${i+1}</span><p>${esc(s.label)}</p></div><h2>${esc(s.title)}</h2><div class="service-support">${esc(s.support)}</div></div><img class="service-logo" src="assets/logos/kwp-logo-primary-white-text.png" alt="Karya Wijaya Perkasa" width="120" height="70"></div><div class="service-cards">${s.cards.map(item=>`<article class="service-card accent-left"><img class="icon" src="assets/icons/${item[0]}.svg" alt="" aria-hidden="true" width="32" height="32"><div><h3>${esc(item[1])}</h3><p>${esc(item[2])}</p></div></article>`).join('')}</div><div class="service-actions"><a class="button" href="#kontak" data-request-quote="${esc(s.id)}">Minta penawaran <span aria-hidden="true">↗</span></a></div><div class="sheet-footnote service-footer"><span class="service-footer-copy">PT. Karya Wijaya Perkasa <span>·</span> Integrated Engineering, Construction &amp; Procurement (with polaruang.studio)</span><span class="permit-badge ${s.status_legal==='legal'?'is-legal':'is-pending'}" data-legal-status>${s.status_legal==='legal'?'Legal':'Menunggu izin'}</span></div></div></section>`).join(''):'<div class="empty-project"><h2>Layanan sedang diperbarui</h2><p>Silakan hubungi tim KWP untuk kebutuhan proyek Anda.</p></div>';
    document.querySelectorAll('[data-select-service]').forEach(link=>{const mapped=aliases[link.dataset.selectService];if(mapped)link.dataset.selectService=mapped;else link.removeAttribute('data-select-service');});
   }
   const picker=document.querySelector('.project-picker');if(picker)picker.innerHTML=projects.map(p=>`<a href="detail-proyek.html?id=${encodeURIComponent(p.id)}">${esc(p.title)}</a>`).join('');
   const placeholder=document.querySelector('.placeholder-note');if(placeholder)placeholder.hidden=true;
  }catch{unavailable();}
  finally{clearTimeout(timer);}
 })();
})();
