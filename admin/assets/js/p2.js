window.KWP_ADMIN_P2_READY=(async()=>{
 'use strict';await window.KWP_ADMIN_READY;
 const page=document.body.dataset.page,S=window.KWPAdminStore,$=selector=>document.querySelector(selector);
 if(!['dashboard','lowongan','lowongan-form','lamaran','statistik'].includes(page)||location.pathname.endsWith('/login.html'))return;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const labels={baru:'Baru',ditinjau:'Ditinjau',wawancara:'Wawancara',diterima:'Diterima',ditolak:'Ditolak'};
 const date=value=>value?new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeZone:'Asia/Jakarta'}).format(new Date(value+'T00:00:00+07:00')):'Tanpa batas tanggal';
 const time=value=>new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'}).format(new Date(value.replace(' ','T')+'Z'));
 const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const open=job=>job.aktif&&(!job.batas_lamaran||job.batas_lamaran>=today());
 const toast=(text,error=false)=>{const node=$('.toast');if(!node)return;node.textContent=text;node.classList.toggle('error',error);node.hidden=false;};
 let returnFocus;
 function modal(title,body,actions){returnFocus=document.activeElement;$('#modal-content').innerHTML=`<div class="modal-heading"><h2 id="modal-title">${title}</h2><button class="icon-btn" type="button" data-close-modal aria-label="Tutup dialog">×</button></div>${body}<div class="modal-actions">${actions}</div>`;$('#modal').showModal();}
 $('#modal')?.addEventListener('close',()=>returnFocus?.focus());
 const fields=(values)=>'<dl class="modal-details p2-modal-details">'+values.map(([key,value])=>`<div><dt>${key}</dt><dd>${esc(value||'Tidak diisi')}</dd></div>`).join('')+'</dl>';
 if(page==='statistik'){
  let sequence=0;
  async function load(){const loading=window.KWPLoader?.start({label:'memuat statistik'});const current=++sequence;$('#statistics-error').hidden=true;$('#statistics-data').setAttribute('aria-busy','true');$('#statistics-refresh').disabled=true;$('#statistics-period').disabled=true;
   try{const data=await S.request('/api/admin/statistik?days='+$('#statistics-period').value);if(current!==sequence)return;
    const metrics={'metric-visitors':'pengunjung','metric-views':'tayangan','metric-whatsapp':'whatsapp','metric-inquiries':'penawaran','metric-downloads':'unduh_pdf','metric-applications':'lamaran'};
    for(const [id,key]of Object.entries(metrics))$('#'+id).textContent=new Intl.NumberFormat('id-ID').format(data.overview[key]);
    const days=[];for(let i=data.days-1;i>=0;i--){const d=new Date(data.today+'T12:00:00+07:00');d.setUTCDate(d.getUTCDate()-i);const key=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);const found=data.daily.find(row=>row.tanggal===key);days.push({tanggal:key,tayangan:found?.tayangan||0,pengunjung:found?.pengunjung||0});}
    const max=Math.max(1,...days.map(day=>day.tayangan));$('#statistics-range').textContent=date(days[0].tanggal)+' – '+date(days.at(-1).tanggal);
    $('#statistics-chart').innerHTML=days.map((day,index)=>`<div class="stat-column" title="${esc(date(day.tanggal))}: ${day.tayangan} tayangan"><span class="stat-column-value">${day.tayangan||''}</span><div class="stat-bar-track"><div class="stat-bar" style="height:${Math.max(1,day.tayangan/max*100)}%" aria-label="${esc(date(day.tanggal))}: ${day.tayangan} tayangan"></div></div><small>${data.days<=7||index%5===0?esc(day.tanggal.slice(5).split('-').reverse().join('/')):''}</small></div>`).join('');
    $('#statistics-daily').innerHTML=days.map(day=>`<tr><td>${esc(date(day.tanggal))}</td><td>${day.tayangan}</td><td>${day.pengunjung}</td></tr>`).join('');
    const names={'/':'Beranda','/layanan':'Layanan','/detail-proyek':'Detail proyek','/karier':'Karier','/detail-lowongan':'Detail lowongan'};
    $('#statistics-pages').innerHTML=data.pages.length?data.pages.map(row=>{const project=row.halaman==='/detail-proyek'&&S.get('proyek',row.target_id);return `<div class="category-row"><span>${esc(project?.nama||names[row.halaman]||row.halaman)}${row.target_id&&!project?' #'+esc(row.target_id):''}</span><strong>${row.tayangan} tayangan</strong></div>`;}).join(''):'<p class="field-help">Belum ada tayangan yang tercatat pada periode ini.</p>';
    $('#statistics-data').hidden=false;
   }catch(error){$('#statistics-error').textContent=error.message;$('#statistics-error').hidden=false;$('#statistics-data').hidden=true;}
   finally{loading?.finish();if(current===sequence){$('#statistics-data').removeAttribute('aria-busy');$('#statistics-refresh').disabled=false;$('#statistics-period').disabled=false;}}
  }
  $('#statistics-period').addEventListener('change',load);$('#statistics-refresh').addEventListener('click',load);await load();return;
 }
 let data;
 try{data=await S.request('/api/admin/karier');}catch(error){if(page==='dashboard'){toast('Ringkasan karier belum dapat dimuat. Periksa migrasi P2.',true);return;}const errorBox=$('#job-form-notice')||$('#career-empty');if(errorBox){errorBox.textContent=error.message;errorBox.classList.add('field-error');}$('#save-job')?.setAttribute('disabled','');return;}
 if(page==='dashboard'){$('#new-applications-count').textContent='('+data.lamaran.filter(a=>a.status==='baru').length+' baru)';return;}
 if(page==='lowongan-form'){
  const requested=new URLSearchParams(location.search).get('id'),job=requested?data.lowongan.find(j=>j.id===requested):null,form=$('#job-form');let dirty=false;
  if(requested&&!job){form.hidden=true;$('#job-form-notice').textContent='Lowongan tidak ditemukan. Kembali ke daftar lowongan.';return;}
  if(job){$('#job-form-title').textContent='Edit lowongan';document.title='Edit lowongan | Admin KWP';for(const key of ['posisi','lokasi','tipe','deskripsi','tanggung_jawab','persyaratan','batas_lamaran'])$('#'+key).value=job[key];$('#aktif').checked=job.aktif;}
  form.addEventListener('input',()=>dirty=true);form.addEventListener('change',()=>dirty=true);window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
  $('#cancel-job').addEventListener('click',event=>{if(!dirty)return;event.preventDefault();modal('Batalkan perubahan?','<p>Perubahan lowongan belum disimpan.</p>','<button class="button secondary" type="button" data-close-modal>Lanjut mengisi</button><button class="button" type="button" id="discard-job">Batalkan perubahan</button>');$('#discard-job').addEventListener('click',()=>{dirty=false;location.href='lowongan.html';});});
  form.addEventListener('submit',async event=>{event.preventDefault();if(!form.reportValidity())return;$('#save-job').disabled=true;$('#job-save-error').textContent='';
   const payload={};for(const key of ['posisi','lokasi','tipe','deskripsi','tanggung_jawab','persyaratan','batas_lamaran'])payload[key]=$('#'+key).value;payload.aktif=$('#aktif').checked;
   try{await S.request('/api/admin/lowongan'+(job?'/'+job.id:''),{method:job?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});dirty=false;location.href='lowongan.html?saved=1';}catch(error){$('#job-save-error').textContent=error.message;$('#save-job').disabled=false;}
  });return;
 }
 function render(){
  if(page==='lowongan'){
   const term=$('#job-search').value.trim().toLowerCase(),filter=$('#job-filter').value,items=data.lowongan.filter(job=>(!filter||open(job)===(filter==='aktif'))&&[job.posisi,job.lokasi].join(' ').toLowerCase().includes(term));
   $('#job-records').innerHTML=items.map(job=>`<tr><td><strong>${esc(job.posisi)}</strong></td><td>${esc(job.lokasi||'Tidak diisi')}<small>${esc(job.tipe)}</small></td><td>${esc(date(job.batas_lamaran))}</td><td><span class="badge ${open(job)?'':'off'}">${open(job)?'Terbuka':job.aktif?'Lewat batas waktu':'Nonaktif'}</span></td><td><div class="row-actions"><button class="button secondary small" type="button" data-job-view="${job.id}">Detail</button><a class="button secondary small" href="lowongan-form.html?id=${job.id}">Edit</a><button class="button secondary small" type="button" data-career-delete="lowongan" data-id="${job.id}">Hapus</button></div></td></tr>`).join('');
   $('#career-count').textContent=items.length+' dari '+data.lowongan.length+' lowongan';$('#career-empty').innerHTML=items.length?'':`<div class="empty compact"><h3>${data.lowongan.length?'Tidak ada hasil yang cocok':'Belum ada lowongan'}</h3><p>${data.lowongan.length?'Ubah pencarian atau filter.':'Tambahkan lowongan sesuai kebutuhan KWP. Belum ada posisi yang dipublikasikan.'}</p></div>`;
  }else{
   const term=$('#application-search').value.trim().toLowerCase(),job=$('#application-job-filter').value,status=$('#application-status-filter').value,items=data.lamaran.filter(a=>(!job||a.lowongan_id===job)&&(!status||a.status===status)&&[a.nama,a.email,a.whatsapp,a.posisi].join(' ').toLowerCase().includes(term));
   $('#application-records').innerHTML=items.map(a=>`<tr><td><strong>${esc(a.nama)}</strong><small>${esc(a.email)}</small></td><td>${esc(a.posisi)}</td><td>${esc(time(a.dibuat_pada))}</td><td><span class="badge application-badge ${a.status}">${labels[a.status]}</span></td><td><div class="row-actions"><button class="button secondary small" type="button" data-application-view="${a.id}">Detail</button><button class="button secondary small" type="button" data-career-delete="lamaran" data-id="${a.id}">Hapus</button></div></td></tr>`).join('');
   $('#career-count').textContent=items.length+' dari '+data.lamaran.length+' lamaran';$('#career-empty').innerHTML=items.length?'':`<div class="empty compact"><h3>${data.lamaran.length?'Tidak ada hasil yang cocok':'Belum ada lamaran'}</h3><p>${data.lamaran.length?'Ubah pencarian atau filter.':'Lamaran dari halaman Karier akan muncul di sini.'}</p></div>`;
  }
 }
 if(page==='lowongan'){$('#job-search').addEventListener('input',render);$('#job-filter').addEventListener('change',render);if(new URLSearchParams(location.search).get('saved')==='1')toast('Lowongan berhasil disimpan.');}
 else{$('#application-job-filter').insertAdjacentHTML('beforeend',data.lowongan.map(job=>`<option value="${job.id}">${esc(job.posisi)}</option>`).join(''));$('#application-search').addEventListener('input',render);$('#application-job-filter').addEventListener('change',render);$('#application-status-filter').addEventListener('change',render);}
 $('#career-refresh').addEventListener('click',async event=>{event.currentTarget.disabled=true;try{data=await S.request('/api/admin/karier');if(page==='lamaran'){$('#application-job-filter').innerHTML='<option value="">Semua posisi</option>'+data.lowongan.map(job=>`<option value="${job.id}">${esc(job.posisi)}</option>`).join('');}render();toast('Daftar diperbarui.');}catch(error){toast(error.message,true);}finally{$('#career-refresh').disabled=false;}});
 document.addEventListener('click',event=>{
  const view=event.target.closest('[data-job-view]'),application=event.target.closest('[data-application-view]'),del=event.target.closest('[data-career-delete]');
  if(view){const job=data.lowongan.find(j=>j.id===view.dataset.jobView);if(!job)return;modal('Detail lowongan',fields([['Posisi',job.posisi],['Lokasi',job.lokasi],['Tipe',job.tipe],['Tentang posisi',job.deskripsi],['Tanggung jawab',job.tanggung_jawab],['Persyaratan',job.persyaratan],['Batas lamaran',date(job.batas_lamaran)],['Status',open(job)?'Terbuka':'Ditutup']]),`<button class="button secondary" type="button" data-close-modal>Tutup</button><a class="button" href="lowongan-form.html?id=${job.id}">Edit lowongan</a>`);}
  if(application){const row=data.lamaran.find(a=>a.id===application.dataset.applicationView);if(!row)return;modal('Detail lamaran',fields([['Referensi','#'+row.id],['Nama',row.nama],['Email',row.email],['WhatsApp',row.whatsapp],['Domisili',row.domisili],['Posisi',row.posisi],['Catatan',row.catatan],['Diterima (WIB)',time(row.dibuat_pada)],['CV',row.cv_nama+' ('+Math.ceil(row.cv_bytes/1000)+' KB)']])+`<label class="inquiry-status-label" for="application-status">Status seleksi</label><select id="application-status">${Object.entries(labels).map(([key,label])=>`<option value="${key}" ${key===row.status?'selected':''}>${label}</option>`).join('')}</select><p id="application-save-error" class="field-error" role="alert"></p>`,`<button class="button secondary" type="button" data-close-modal>Tutup</button><a class="button secondary" href="/api/admin/lamaran/${row.id}/cv" download>Unduh CV</a><button class="button" type="button" id="save-application-status">Simpan status</button>`);
   $('#save-application-status').addEventListener('click',async()=>{$('#save-application-status').disabled=true;try{const result=await S.request('/api/admin/lamaran/'+row.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:$('#application-status').value})});data.lamaran[data.lamaran.findIndex(a=>a.id===row.id)]=result.record;$('#modal').close();render();toast('Status lamaran diperbarui.');}catch(error){$('#application-save-error').textContent=error.message;$('#save-application-status').disabled=false;}});
  }
  if(del){const kind=del.dataset.careerDelete,id=del.dataset.id,row=data[kind].find(r=>r.id===id);if(!row)return;modal('Hapus '+kind,`<p>Hapus <strong>${esc(row.nama||row.posisi)}</strong>? ${kind==='lamaran'?'Data dan CV pelamar akan dihapus.':'Lowongan yang masih memiliki lamaran harus dinonaktifkan.'}</p><p class="field-error" id="career-delete-error" role="alert"></p>`,`<button class="button secondary" type="button" data-close-modal>Batal</button><button class="button danger" type="button" id="confirm-career-delete">Hapus ${kind}</button>`);
   $('#confirm-career-delete').addEventListener('click',async()=>{$('#confirm-career-delete').disabled=true;try{await S.request('/api/admin/'+kind+'/'+id,{method:'DELETE'});data[kind]=data[kind].filter(r=>r.id!==id);$('#modal').close();render();toast('Data dihapus.');}catch(error){$('#career-delete-error').textContent=error.message;$('#confirm-career-delete').disabled=false;}});
  }
 });render();
})();
