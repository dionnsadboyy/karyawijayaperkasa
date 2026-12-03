/* One public form per page. Personal data stays out of browser storage. */
(async()=>{
 'use strict';
 await window.KWP_CMS_READY;
 const form=document.querySelector('#quote-form');if(!form)return;
 const data=window.KWP_DATA,select=form.querySelector('#quote-layanan'),fields=form.querySelector('#quote-fields'),button=form.querySelector('#quote-submit'),status=form.querySelector('#quote-status');
 const protocol=/^https?:$/.test(location.protocol),ready=protocol&&data.cms&&!data.backendUnavailable&&data.services.length>0;
 const option=(label,value)=>{const node=document.createElement('option');node.textContent=label;node.value=value;return node;};
 select.replaceChildren(option('Pilih kategori layanan',''));
 for(const service of data.services)select.append(option(service.label,service.id));
 fields.disabled=!ready;
 status.textContent=ready?'':!protocol?'Formulir tersedia di website online. Gunakan WhatsApp untuk berkonsultasi.':data.backendUnavailable?'Formulir belum dapat dimuat. Coba muat ulang atau hubungi WhatsApp KWP.':'Layanan penawaran belum tersedia. Silakan hubungi WhatsApp KWP.';
 const retry=document.querySelector('#quote-retry');retry.hidden=!data.backendUnavailable;retry.addEventListener('click',()=>location.reload());
 function choose(id){const mapped=data.aliases?.[id]||id;if(data.services.some(s=>s.id===mapped))select.value=mapped;}
 document.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-request-quote]');if(!trigger||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  const panel=trigger.closest('.service-panel'),service=trigger.dataset.requestQuote||panel?.id.replace('panel-','');
  if(service)choose(service);
  // Keep the native anchor so browser history and mobile scrolling continue to work.
  if(ready)setTimeout(()=>select.focus({preventScroll:true}),300);
 });
 const query=new URLSearchParams(location.search);if(query.get('penawaran')==='1')choose(query.get('kategori'));
 let busy=false;
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy||!ready)return;
  const phone=form.elements.whatsapp;phone.setCustomValidity('');
  const normalized=phone.value.replace(/[\s()+.-]/g,'');
  if(!/^\d{10,15}$/.test(normalized))phone.setCustomValidity('Masukkan nomor WhatsApp 10 sampai 15 digit.');
  if(!form.reportValidity())return;
  const payload=Object.fromEntries(new FormData(form));
  for(const key of ['nama','deskripsi_kebutuhan']){if(!payload[key].trim()){form.elements[key].setCustomValidity('Kolom ini wajib diisi.');form.elements[key].reportValidity();return;}}
  busy=true;button.disabled=true;form.setAttribute('aria-busy','true');button.textContent='Mengirim permintaan...';status.textContent='';status.className='';
  const loading=window.KWPLoader?.start({label:'mengirim permintaan',maxDuration:18000});
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch('/api/public/penawaran',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
   let result;try{result=await response.json();}catch{throw new Error('Jawaban server belum dapat dibaca. Periksa koneksi atau hubungi WhatsApp KWP.');}
   if(!response.ok)throw new Error(result.error||'Permintaan belum terkirim. Silakan coba kembali.');
   if(!result.ok||!/^\d+$/.test(String(result.id)))throw new Error('Konfirmasi pengiriman belum diterima. Silakan hubungi tim KWP.');
   form.reset();status.className='quote-success';status.textContent=`Permintaan #${result.id} berhasil diterima. Tim KWP akan menghubungi nomor WhatsApp Anda.`;
  }catch(error){status.className='quote-error';status.textContent=error.name==='AbortError'?'Konfirmasi pengiriman belum diterima. Hubungi WhatsApp KWP sebelum mengirim ulang.':error.message||'Jaringan bermasalah. Isi formulir tetap tersimpan di halaman ini.';}
  finally{clearTimeout(timer);loading?.finish();await loading?.finished;busy=false;button.disabled=false;button.textContent='Kirim permintaan penawaran ↗';form.removeAttribute('aria-busy');status.focus({preventScroll:true});}
 });
 form.addEventListener('input',event=>event.target.setCustomValidity?.(''));
})();
