/* First-party estimates. No names, email, IP, form contents or Google account IDs. */
(() => {
 'use strict';
 const ID_KEY='kwp.analytics.visitor.v1',PREF_KEY='kwp.analytics.enabled.v1';
 let enabled=true,sessionId=null;
 const browserOptOut=()=>navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true;
 try{enabled=localStorage.getItem(PREF_KEY)!=='0';}catch{}
 const allowed=()=>enabled&&!browserOptOut()&&/^https?:$/.test(location.protocol);
 function visitor(){
  if(!allowed())return null;if(sessionId)return sessionId;
  try{const saved=JSON.parse(localStorage.getItem(ID_KEY)||'null');if(saved&&saved.expires>Date.now()&&/^[a-f0-9-]{36}$/i.test(saved.id))return sessionId=saved.id;}catch{}
  if(!crypto.randomUUID)return null;sessionId=crypto.randomUUID();
  try{localStorage.setItem(ID_KEY,JSON.stringify({id:sessionId,expires:Date.now()+90*86400000}));}catch{/* Temporary in-memory ID when storage is blocked. */}
  return sessionId;
 }
 const path=()=>{const raw=location.pathname.replace(/\.html$/,'').replace(/\/$/,'');if(raw===''||raw==='/index')return '/';return raw;};
 function target(){if(path()==='/detail-proyek')return String(window.KWP_CURRENT_PROJECT||'');if(path()==='/detail-lowongan')return String(window.KWP_CURRENT_JOB||'');return '';}
 function send(kind){
  const page=path();if(!['/','/layanan','/detail-proyek','/karier','/detail-lowongan'].includes(page))return;const id=visitor();if(!id)return;
  if(['/detail-proyek','/detail-lowongan'].includes(page)&&!target())return;
  const payload={id:crypto.randomUUID(),visitor_id:id,jenis:kind,halaman:page,target_id:target()};
  fetch('/api/public/statistik',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{});
 }
 function preference(){
  const status=document.querySelector('#analytics-preference-status'),button=document.querySelector('#analytics-preference-toggle');if(!status||!button)return;
  status.textContent=browserOptOut()?'Pencatatan statistik dinonaktifkan mengikuti preferensi privasi browser Anda.':enabled?'Pencatatan statistik aktivitas: aktif.':'Pencatatan statistik aktivitas: nonaktif. Penghentian berlaku untuk aktivitas berikutnya.';
  button.textContent=enabled?'Nonaktifkan statistik':'Aktifkan statistik';button.disabled=browserOptOut();
 }
 document.querySelector('#analytics-preference-toggle')?.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem(PREF_KEY,enabled?'1':'0');if(!enabled)localStorage.removeItem(ID_KEY);}catch{}sessionId=null;preference();});preference();
 window.KWPAnalytics=Object.freeze({track:send,enabled:allowed});
 document.addEventListener('click',event=>{if(event.target.closest('[data-contact]'))send('whatsapp_click');if(event.target.closest('[data-download-profile]'))send('pdf_download');});
 (async()=>{await window.KWP_CMS_READY;await window.KWP_CAREERS_READY;send('page_view');})();
 addEventListener('pageshow',event=>{if(event.persisted)send('page_view');});
})();
