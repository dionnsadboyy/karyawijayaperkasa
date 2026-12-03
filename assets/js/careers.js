(() => {
 'use strict';
 const list=document.querySelector('#job-list'),heading=document.querySelector('#job-title');
 if(!list&&!heading){window.KWP_CAREERS_READY=Promise.resolve();return;}
 const esc=window.KWPView.esc;
 const date=value=>value?new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'}).format(new Date(value+'T00:00:00+07:00')):'Sampai posisi ditutup';
 window.KWP_CAREERS_READY=(async()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
   const response=await fetch('/api/public/lowongan',{cache:'no-store',signal:controller.signal});if(!response.ok)throw new Error('Lowongan belum dapat dimuat. Silakan coba kembali.');
   const data=await response.json();if(!Array.isArray(data.lowongan))throw new Error('Data lowongan belum tersedia.');
   if(list){
    document.querySelector('#jobs-count').textContent=data.lowongan.length+' lowongan terbuka';
    list.innerHTML=data.lowongan.length?data.lowongan.map(job=>`<article class="job-card" data-p1-reveal><div class="job-card-top"><span>${esc(job.tipe)}</span><small>${esc(job.lokasi||'Lokasi mengikuti informasi posisi')}</small></div><h3><a href="detail-lowongan.html?id=${encodeURIComponent(job.id)}">${esc(job.posisi)}</a></h3>${job.deskripsi?`<p>${esc(job.deskripsi.slice(0,200))}${job.deskripsi.length>200?'…':''}</p>`:''}<div class="job-card-bottom"><span>Batas lamaran<br><strong>${esc(date(job.batas_lamaran))}</strong></span><a class="button secondary-button" href="detail-lowongan.html?id=${encodeURIComponent(job.id)}">Lihat posisi</a></div></article>`).join(''):'<div class="career-empty"><h3>Saat ini belum ada lowongan yang dibuka.</h3><p>Silakan kunjungi kembali halaman ini untuk informasi berikutnya.</p></div>';
    return;
   }
   const requested=new URLSearchParams(location.search).get('id'),job=data.lowongan.find(item=>String(item.id)===requested);
   if(!job){unavailable('Lowongan tidak tersedia','Posisi ini sudah ditutup atau tidak ditemukan. Lihat lowongan lain yang masih terbuka.');return;}
   window.KWP_CURRENT_JOB=String(job.id);heading.textContent=job.posisi;document.title=job.posisi+' | Karier KWP';
   document.querySelector('link[rel="canonical"]').href='https://karyawijayaperkasa.pages.dev/detail-lowongan?id='+encodeURIComponent(job.id);
   const description=job.deskripsi||'Informasi posisi '+job.posisi+' di PT. Karya Wijaya Perkasa.';document.querySelector('meta[name="description"]').content=description.slice(0,180);
   document.querySelector('#job-meta').innerHTML=[job.lokasi,job.tipe,'Batas lamaran: '+date(job.batas_lamaran)].filter(Boolean).map(value=>`<span>${esc(value)}</span>`).join('');
   document.querySelector('#job-description').innerHTML=[['Tentang posisi',job.deskripsi],['Tanggung jawab',job.tanggung_jawab],['Persyaratan',job.persyaratan]].filter(([,value])=>value?.trim()).map(([label,value])=>`<section class="job-copy"><h2>${label}</h2><p>${esc(value)}</p></section>`).join('')+'<a class="job-mobile-apply button" href="#lamar">Lamar posisi ini</a>';
   document.querySelector('#job-layout').hidden=false;bindApplication(job);
  }catch(error){if(list){list.innerHTML='<div class="career-empty"><h3>Lowongan belum dapat dimuat</h3><p>Periksa koneksi lalu <a href="karier.html">muat ulang halaman</a>.</p></div>';document.querySelector('#jobs-count').textContent='';}else unavailable('Lowongan belum dapat dimuat','Periksa koneksi lalu muat ulang halaman.');}
  finally{clearTimeout(timer);}
 })();
 function unavailable(title,text){heading.textContent=title;document.querySelector('#job-layout').hidden=true;const box=document.querySelector('#job-unavailable');box.hidden=false;box.innerHTML='<p>'+esc(text)+'</p><a class="button secondary-button" href="karier.html">Lihat semua lowongan</a>';const robots=document.createElement('meta');robots.name='robots';robots.content='noindex,follow';document.head.append(robots);}
 function bindApplication(job){
  const form=document.querySelector('#application-form'),button=document.querySelector('#application-submit'),status=document.querySelector('#application-status');let busy=false,code=crypto.randomUUID();
  const fileInput=document.querySelector('#application-cv');
  form.addEventListener('input',event=>event.target.setCustomValidity?.(''));
  fileInput.addEventListener('change',()=>{const file=fileInput.files?.[0];fileInput.setCustomValidity(file&&(!/\.pdf$/i.test(file.name)||file.size>1500000)?'Pilih CV PDF maksimal 1,5 MB.':'');});
  form.addEventListener('submit',async event=>{
   event.preventDefault();if(busy)return;
   const phone=form.elements.whatsapp;phone.setCustomValidity(/^\+?[\d\s().-]{10,30}$/.test(phone.value)?'':'Nomor WhatsApp tidak valid.');
   for(const key of ['nama','email'])if(!form.elements[key].value.trim())form.elements[key].setCustomValidity('Kolom ini wajib diisi.');
   if(!form.reportValidity())return;const file=fileInput.files?.[0];if(!file||file.size>1500000||!/\.pdf$/i.test(file.name)){fileInput.setCustomValidity('Pilih CV PDF maksimal 1,5 MB.');fileInput.reportValidity();return;}
   busy=true;button.disabled=true;button.textContent='Mengirim lamaran...';status.textContent='';status.className='';form.setAttribute('aria-busy','true');
   const loading=window.KWPLoader?.start({label:'mengirim lamaran',maxDuration:35000});
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
   try{
    const cv=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('CV belum dapat dibaca. Pilih ulang berkas.'));reader.readAsDataURL(file);});
    const payload={kode_kirim:code,lowongan_id:String(job.id),nama:form.elements.nama.value.trim(),email:form.elements.email.value.trim(),whatsapp:phone.value,domisili:form.elements.domisili.value.trim(),catatan:form.elements.catatan.value.trim(),cv_nama:file.name,cv_base64:cv,persetujuan:form.elements.persetujuan.checked,website:form.elements.website.value};
    const response=await fetch('/api/public/lamaran',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});let result;try{result=await response.json();}catch{throw new Error('Konfirmasi server belum diterima. Isian tetap tersedia untuk diperiksa.');}
    if(!response.ok)throw new Error(result.error||'Lamaran belum berhasil dikirim.');if(!result.ok||!/^\d+$/.test(String(result.id)))throw new Error('Konfirmasi penyimpanan belum diterima.');
    status.className='quote-success';status.textContent=`Lamaran #${result.id} berhasil diterima untuk posisi ${job.posisi}. Tim KWP akan menghubungi Anda jika diperlukan proses berikutnya.`;form.reset();code=crypto.randomUUID();
   }catch(error){status.className='quote-error';status.textContent=error.name==='AbortError'?'Konfirmasi belum diterima. Anda dapat mencoba lagi dengan isian yang sama; pengiriman ulang tidak membuat lamaran ganda.':error.message;}
   finally{clearTimeout(timer);loading?.finish();await loading?.finished;busy=false;button.disabled=false;button.textContent='Kirim lamaran';form.removeAttribute('aria-busy');status.focus({preventScroll:true});}
  });
 }
})();
