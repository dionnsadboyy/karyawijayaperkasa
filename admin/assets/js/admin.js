window.KWP_ADMIN_READY=(async function(){
 'use strict';
 const S=window.KWPAdminStore;
 const page=document.body.dataset.page;
 const $=selector=>document.querySelector(selector);
 const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const paths={
  home:'<path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/>',
  layers:'<path d="m12 3 10 6-10 6L2 9Z"/><path d="m2 13 10 6 10-6M2 17l10 6 10-6"/>',
  helmet:'<path d="M4 15a8 8 0 0 1 5-8m6 0a8 8 0 0 1 5 8M9 11V4h6v7M3 15h18v5H3Z"/>',
  folder:'<path d="M3 7V4h6l3 3h9v13H3Z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',
  logout:'<path d="M10 4H4v16h6m5-12 4 4-4 4m-7-4h12"/>',
  external:'<path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off':'<path d="m3 3 18 18M10 5h2c6 0 10 7 10 7s-1 2-4 4M6 6c-3 2-4 6-4 6s4 7 10 7c2 0 3 0 4-1m-6-8 4 4"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  trash:'<path d="M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3M10 10v7m4-7v7"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  upload:'<path d="M7 17H5a4 4 0 0 1-1-8 8 8 0 0 1 15-2 5 5 0 0 1 1 10h-3m-5-8v13m-4-9 4-4 4 4"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="m21 16-6-6-6 9-3-4-3 5"/>',
  up:'<path d="m5 14 7-7 7 7"/>',
  down:'<path d="m5 10 7 7 7-7"/>',
  map:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  ruler:'<path d="m3 17 14-14 4 4L7 21Zm4-4 2 2m2-6 2 2m2-6 2 2"/>',
  building:'<path d="M5 21V3h14v18M3 21h18M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M10 21v-3h4v3"/>',
  file:'<path d="M14 3H5v18h14V8Zm0 0v5h5M8 12h8M8 16h8"/>',
  check:'<path d="m5 12 4 4L20 5"/>',
  shield:'<path d="m12 3 8 3v6c0 6-8 9-8 9s-8-3-8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
  zap:'<path d="m14 2-11 12h8l-1 8 11-12h-8Z"/>',
  tool:'<path d="M14 6a5 5 0 0 0-7 6L3 19l2 2 7-7a5 5 0 0 0 6-7l-3 3-3-3Z"/>'
 };
 function icon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.layers}</svg>`;}
 function hydrate(scope=document){scope.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));}
 function toast(message,error=false){const el=$('.toast');if(!el)return;el.textContent=message;el.classList.toggle('error',error);el.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.hidden=true,5000);}
 function legalBadge(status){const legal=status==='legal';return `<span class="badge permit-status ${legal?'legal':'pending'}">${legal?'Legal':'Menunggu izin'}</span>`;}
 function badge(active){return `<span class="badge${active?'':' off'}">${active?'Aktif':'Nonaktif'}</span>`;}
 function safePhoto(path){return typeof path==='string'&&(/^(?:\/assets\/images\/[a-zA-Z0-9_.-]+\.(?:webp|png|jpg|jpeg)|\/api\/media\/[a-f0-9-]+\.(?:webp|png|jpg))$/.test(path)||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(path))?path:'';}
 function thumb(row){const src=safePhoto(row.foto?.[0]?.path);return src?`<img class="thumb" src="${src}" alt="" loading="lazy">`:`<span class="thumb-fallback">${icon('image')}</span>`;}
 function empty(title,copy,href='',label='',compact=false){return `<div class="empty${compact?' compact':''}"><span>${icon('folder')}</span><h3>${title}</h3><p>${copy}</p>${href?`<a class="button small" href="${href}">${icon('plus')}${label}</a>`:''}</div>`;}
 function sortedServices(){return S.list('layanan').sort((a,b)=>Number(a.urutan)-Number(b.urutan));}
 function openModal(title,body,actions=''){const dialog=$('#modal');$('#modal-content').innerHTML=`<div class="modal-heading"><h2 id="modal-title">${title}</h2><button class="icon-btn" type="button" data-close-modal aria-label="Tutup dialog">${icon('close')}</button></div>${body}${actions?`<div class="modal-actions">${actions}</div>`:''}`;dialog.showModal();}
 document.addEventListener('click',e=>{if(e.target.closest('[data-close-modal]'))$('#modal').close();});
 $('#modal')?.addEventListener('click',e=>{if(e.target===$('#modal')){const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#modal').close();}});
 hydrate();
 if(page==='login'||page==='setup'){
  $('#toggle-password').addEventListener('click',()=>{const visible=$('#password').type==='password';$('#password').type=visible?'text':'password';$('#toggle-password').setAttribute('aria-pressed',String(visible));$('#toggle-password').setAttribute('aria-label',visible?'Sembunyikan kata sandi':'Tampilkan kata sandi');$('#toggle-password').innerHTML=icon(visible?'eye-off':'eye');});
  const errorBox=$('#login-error');
  const showError=error=>{errorBox.textContent=error.message;errorBox.hidden=false;};
  try{const status=await S.request('/api/status');
   if(page==='login'&&!status.initialized){$('#setup-link').hidden=!status.setupEnabled;showError(new Error(status.setupEnabled?'Akun admin belum dibuat. Lanjutkan penyiapan akun pertama.':'Penyiapan akun admin belum selesai.'));}
   if(page==='setup'&&status.initialized){location.replace('login.html');return;}
   if(page==='setup'&&!status.setupEnabled){showError(new Error('Penyiapan belum diaktifkan oleh pengelola website.'));$('.login-submit').disabled=true;}
  }catch(error){showError(error);}
  $('#login-form').addEventListener('submit',async e=>{e.preventDefault();if(!e.currentTarget.reportValidity())return;errorBox.hidden=true;const button=$('.login-submit');button.disabled=true;
   try{const data={email:$('#email').value.trim(),password:$('#password').value};
    if(page==='setup'){data.nama=$('#nama-admin').value.trim();data.setupKey=$('#setup-key').value;if(data.password!==$('#password-confirm').value)throw new Error('Konfirmasi kata sandi belum sesuai.');
     if(window.KWPImportExisting){const label=button.textContent;await window.KWPImportExisting.run(data.setupKey,progress=>button.textContent=`Memindahkan konten ${progress.done}/${progress.total}...`);button.textContent=label;}
    }
    await S.request('/api/auth/'+(page==='setup'?'setup':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});$('#password').value='';location.replace('dashboard.html');
   }catch(error){showError(error);button.disabled=false;button.textContent=page==='setup'?'Buat akun admin':'Masuk';}
  });return;
 }
 try{await S.refresh();}catch(error){
  if(error.status===401){location.replace('login.html');return;}
  $('#main').innerHTML='<section class="panel"><h1>Data belum dapat dimuat</h1><p class="field-help" id="load-error"></p><button type="button" class="button" id="retry-load" style="margin-top:20px">Coba kembali</button></section>';$('#load-error').textContent=error.message;$('#retry-load').addEventListener('click',()=>location.reload());return;
 }
 const account=S.user();if(account){const sidebarName=$('.admin-id>span:last-child');if(sidebarName?.firstChild)sidebarName.firstChild.textContent=account.nama;const topName=$('.topbar-user');if(topName){const avatar=topName.querySelector('.avatar');topName.replaceChildren(avatar,document.createTextNode(account.nama));}}
 document.querySelectorAll('[data-logout]').forEach(link=>link.addEventListener('click',async e=>{e.preventDefault();try{await S.request('/api/auth/logout',{method:'POST'});location.replace('login.html');}catch(error){toast(error.message,true);}}));
 const sidebar=$('#sidebar'),backdrop=$('.sidebar-backdrop');
 function closeMenu(){sidebar.classList.remove('is-open');backdrop.hidden=true;$('.mobile-menu').setAttribute('aria-expanded','false');}
 $('.mobile-menu').addEventListener('click',()=>{const opened=sidebar.classList.toggle('is-open');backdrop.hidden=!opened;$('.mobile-menu').setAttribute('aria-expanded',String(opened));});
 backdrop.addEventListener('click',closeMenu);document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
 if(page==='dashboard'){
  const services=sortedServices(),projects=S.list('proyek');
  $('#stat-inquiries').textContent=String(S.list('penawaran').filter(row=>row.status==='baru').length);
  $('#stat-services').textContent=String(services.length);$('#stat-projects').textContent=String(projects.length);
  $('#stat-active-services').textContent=`${services.filter(s=>s.aktif).length} aktif`;$('#stat-active-projects').textContent=`${projects.filter(p=>p.aktif).length} aktif`;
  $('#stat-empty').textContent=String(services.filter(s=>!projects.some(p=>p.layanan_id===s.id)).length);
  $('#recent-projects').innerHTML=projects.length?projects.slice(-3).reverse().map(p=>`<div class="recent-row">${thumb(p)}<div><h3>${esc(p.nama)}</h3><p>${esc(services.find(s=>s.id===p.layanan_id)?.nama||'Layanan tidak ditemukan')}</p></div>${badge(p.aktif)}<button class="button secondary small" type="button" data-view="${esc(p.id)}" data-kind="proyek">Lihat</button></div>`).join(''):empty('Belum ada dokumentasi proyek','Tambahkan layanan terlebih dahulu, lalu unggah dokumentasi pekerjaan.','proyek-form.html','Tambah proyek',true);
  $('#category-summary').innerHTML=services.length?services.map(s=>`<div class="category-row"><a href="layanan-form.html?id=${encodeURIComponent(s.id)}">${esc(s.nama)}</a><span>${projects.filter(p=>p.layanan_id===s.id).length} proyek</span></div>`).join(''):empty('Belum ada kategori layanan','Layanan yang ditambahkan akan muncul dalam ringkasan ini.','layanan-form.html','Tambah layanan',true);
 }

 if(page==='penawaran'){
  const statuses={baru:'Baru',diproses:'Diproses',selesai:'Selesai'};
  const date=value=>{const parsed=new Date(value.replace(' ','T')+'Z');return Number.isNaN(parsed.getTime())?'':new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'}).format(parsed);};
  function render(){
   const term=$('#inquiry-search').value.trim().toLowerCase(),status=$('#inquiry-filter').value;
   const all=S.list('penawaran'),items=all.filter(r=>(!status||r.status===status)&&[r.nama,r.perusahaan,r.whatsapp,r.layanan_nama].join(' ').toLowerCase().includes(term));
   $('#inquiry-records').innerHTML=items.map(r=>`<tr><td><strong>${esc(r.nama)}</strong>${r.perusahaan?`<small class="inquiry-company">${esc(r.perusahaan)}</small>`:''}<small>${esc(r.whatsapp)}</small></td><td>${esc(r.layanan_nama)}</td><td>${esc(date(r.dibuat_pada))}</td><td><span class="badge inquiry-status ${r.status}">${statuses[r.status]}</span></td><td><div class="row-actions"><button class="button secondary small" type="button" data-inquiry-view="${r.id}">Detail</button><button class="icon-btn danger" type="button" data-inquiry-delete="${r.id}" aria-label="Hapus permintaan ${esc(r.nama)}">${icon('trash')}</button></div></td></tr>`).join('');
   $('#inquiry-count').textContent=`${items.length} dari ${all.length} permintaan`;
   $('#inquiry-empty').innerHTML=items.length?'':empty(all.length?'Tidak ada hasil':'Belum ada permintaan penawaran',all.length?'Ubah pencarian atau filter status.':'Formulir yang dikirim pengunjung akan muncul di sini.');
  }
  const requested=new URLSearchParams(location.search).get('status');if(statuses[requested])$('#inquiry-filter').value=requested;
  $('#inquiry-search').addEventListener('input',render);$('#inquiry-filter').addEventListener('change',render);
  $('#refresh-inquiries').addEventListener('click',async e=>{e.currentTarget.disabled=true;try{await S.refresh();render();toast('Daftar permintaan diperbarui.');}catch(error){toast(error.message,true);}finally{$('#refresh-inquiries').disabled=false;}});
  document.addEventListener('click',e=>{
   const view=e.target.closest('[data-inquiry-view]'),del=e.target.closest('[data-inquiry-delete]');if(!view&&!del)return;
   const id=view?.dataset.inquiryView||del.dataset.inquiryDelete,row=S.get('penawaran',id);if(!row)return;
   if(del){
    openModal('Hapus permintaan penawaran',`<p>Hapus permintaan <strong>${esc(row.nama)}</strong>? Data ini tidak dapat dikembalikan.</p>`,`<button type="button" class="button secondary" data-close-modal>Batal</button><button type="button" class="button danger" id="delete-inquiry">Hapus permintaan</button>`);
    $('#delete-inquiry').addEventListener('click',async e=>{e.currentTarget.disabled=true;try{await S.remove('penawaran',id);$('#modal').close();render();toast('Permintaan dihapus.');}catch(error){toast(error.message,true);$('#delete-inquiry').disabled=false;}});return;
   }
   const fields=[['Referensi','#'+row.id],['Nama',row.nama],['Perusahaan',row.perusahaan],['WhatsApp',row.whatsapp],['Layanan',row.layanan_nama],['Lokasi proyek',row.lokasi_proyek],['Kebutuhan',row.deskripsi_kebutuhan],['Diterima (WIB)',date(row.dibuat_pada)]];
   openModal('Detail permintaan penawaran','<dl class="modal-details inquiry-details">'+fields.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v||'Tidak diisi')}</dd></div>`).join('')+`</dl><label class="inquiry-status-label" for="inquiry-status">Status tindak lanjut</label><select id="inquiry-status">${Object.entries(statuses).map(([key,label])=>`<option value="${key}" ${key===row.status?'selected':''}>${label}</option>`).join('')}</select><p class="field-help" id="inquiry-save-error" role="alert"></p>`,`<button type="button" class="button secondary" data-close-modal>Tutup</button><a class="button secondary" href="https://wa.me/${encodeURIComponent(row.whatsapp)}" target="_blank" rel="noopener noreferrer">Buka WhatsApp</a><button type="button" class="button" id="save-inquiry">Simpan status</button>`);
   $('#save-inquiry').addEventListener('click',async e=>{e.currentTarget.disabled=true;try{await S.setInquiryStatus(id,$('#inquiry-status').value);$('#modal').close();render();toast('Status permintaan diperbarui.');}catch(error){$('#inquiry-save-error').textContent=error.message;$('#save-inquiry').disabled=false;}});
  });render();
 }

 function showRecord(kind,id){
  const row=S.get(kind,id);if(!row){toast('Data tidak ditemukan.',true);return;}
  const fields=kind==='layanan'?[['Nama kategori',row.nama],['Judul utama',row.judul],['Deskripsi',row.deskripsi],['Urutan',row.urutan],['Status perizinan',row.status_legal==='legal'?'Legal':'Menunggu izin'],['Status',row.aktif?'Aktif':'Nonaktif']]:[['Nama proyek',row.nama],['Kategori layanan',S.get('layanan',row.layanan_id)?.nama],['Deskripsi',row.deskripsi],['Lokasi',row.lokasi],['Nama klien',row.klien],['Periode',row.periode],['Peran KWP',row.peran_kwp],['Status',row.aktif?'Aktif':'Nonaktif']];
  let body='<dl class="modal-details">'+fields.map(([key,value])=>`<div><dt>${key}</dt><dd>${esc(value||'Belum diisi')}</dd></div>`).join('');
  if(kind==='layanan'&&row.rincian?.length)body+=`<div><dt>Rincian layanan</dt><dd><ol class="modal-list">${row.rincian.map(r=>`<li><strong>${esc(r.judul)}</strong><br>${esc(r.deskripsi)}</li>`).join('')}</ol></dd></div>`;
  if(row.foto?.length)body+=`<div><dt>Foto</dt><dd class="modal-gallery">${row.foto.filter(f=>safePhoto(f.path)).map(f=>`<figure><img src="${safePhoto(f.path)}" alt="${esc(f.caption||row.nama)}"><figcaption>${esc(f.caption||'Tanpa keterangan')}</figcaption></figure>`).join('')}</dd></div>`;
  openModal(`Detail ${kind}`,body+'</dl>',`<button type="button" class="button secondary" data-close-modal>Tutup</button><a class="button" href="${kind}-form.html?id=${encodeURIComponent(id)}">Edit ${kind}</a>`);
 }
 document.addEventListener('click',e=>{const view=e.target.closest('[data-view]');if(view)showRecord(view.dataset.kind,view.dataset.view);});
 let refreshList=()=>{};
 if(page==='layanan'||page==='proyek'){
  const kind=page;
  if(kind==='proyek')$('#filter-service').insertAdjacentHTML('beforeend',sortedServices().map(s=>`<option value="${esc(s.id)}">${esc(s.nama)}</option>`).join(''));
  refreshList=function(){
   const query=$('#search').value.trim().toLocaleLowerCase('id'),status=$('#filter-status').value,service=$('#filter-service')?.value||'';
   const all=kind==='layanan'?sortedServices():S.list('proyek').reverse();
   const rows=all.filter(row=>`${row.nama} ${kind==='layanan'?row.judul:row.lokasi||''}`.toLocaleLowerCase('id').includes(query)&&(status===''||Boolean(row.aktif)===(status==='1'))&&(!service||row.layanan_id===service));
   $('#records').innerHTML=rows.map(row=>{const actions=`<div class="row-actions"><button type="button" class="button secondary" data-view="${esc(row.id)}" data-kind="${kind}">Lihat</button><a class="button secondary" href="${kind}-form.html?id=${encodeURIComponent(row.id)}">Edit</a><button type="button" class="icon-btn danger" data-delete="${esc(row.id)}" aria-label="Hapus ${esc(row.nama)}">${icon('trash')}</button></div>`;return kind==='layanan'?`<tr><td>${esc(row.urutan)}</td><td><strong>${esc(row.nama)}</strong></td><td>${esc(row.judul)}</td><td>${legalBadge(row.status_legal)}</td><td>${badge(row.aktif)}</td><td>${actions}</td></tr>`:`<tr><td><div class="cell-name">${thumb(row)}<strong>${esc(row.nama)}</strong></div></td><td>${esc(S.get('layanan',row.layanan_id)?.nama||'Layanan tidak ditemukan')}</td><td>${esc(row.lokasi||'Belum diisi')}</td><td>${badge(row.aktif)}</td><td>${actions}</td></tr>`;}).join('');
   $('.table-scroll').hidden=!all.length;
   $('#record-count').textContent=rows.length===all.length?`${all.length} ${kind}`:`${rows.length} dari ${all.length} ${kind}`;
   $('#list-empty').innerHTML=rows.length?'':all.length?empty('Tidak ada hasil yang cocok','Coba ubah pencarian atau filter yang dipilih.'):empty(`Belum ada ${kind}`,kind==='layanan'?'Tambahkan kategori layanan pertama untuk mulai mengelola isi website.':'Dokumentasikan pekerjaan dan hubungkan dengan layanan yang sesuai.',`${kind}-form.html`,`Tambah ${kind}`);
  };
  $('#search').addEventListener('input',refreshList);$('#filter-status').addEventListener('change',refreshList);$('#filter-service')?.addEventListener('change',refreshList);refreshList();
  if(new URLSearchParams(location.search).get('saved')==='1')toast(`${kind==='layanan'?'Layanan':'Proyek'} berhasil disimpan.`);
  document.addEventListener('click',e=>{const button=e.target.closest('[data-delete]');if(!button)return;const row=S.get(kind,button.dataset.delete);if(!row)return;
   const related=kind==='layanan'?S.list('proyek').filter(p=>p.layanan_id===row.id).length:0;
   if(related){openModal('Layanan masih digunakan',`<p class="modal-copy"><strong>${esc(row.nama)}</strong> memiliki ${related} proyek. Pindahkan atau hapus proyek terkait terlebih dahulu. Layanan juga bisa dinonaktifkan melalui form edit.</p>`,`<button class="button secondary" type="button" data-close-modal>Tutup</button><a class="button" href="layanan-form.html?id=${encodeURIComponent(row.id)}">Edit layanan</a>`);return;}
   openModal(`Hapus ${kind}?`,`<p class="modal-copy">Hapus <strong>${esc(row.nama)}</strong> secara permanen? Data ini juga akan dihapus dari tampilan website.</p>`,`<button class="button secondary" type="button" data-close-modal>Batal</button><button class="button danger" id="confirm-delete" type="button">Hapus ${kind}</button>`);
   $('#confirm-delete').addEventListener('click',async()=>{try{$('#confirm-delete').disabled=true;await S.remove(kind,row.id);$('#modal').close();refreshList();toast(`${kind==='layanan'?'Layanan':'Proyek'} berhasil dihapus.`);}catch(error){if($('#confirm-delete'))$('#confirm-delete').disabled=false;toast(error.message,true);}});
  });
 }
 if(page!=='layanan-form'&&page!=='proyek-form')return;
 const kind=page.split('-')[0],params=new URLSearchParams(location.search),id=params.get('id');
 if(S.media()==='d1')$('.photo-hint').textContent+=(kind==='layanan'?' Dua foto pertama digunakan sebagai latar.':'')+' Gabungan foto maksimal 1,8 MB setelah optimasi.';
 const record=id?S.get(kind,id):null;
 let photos=record?.foto?structuredClone(record.foto):[],details=record?.rincian?structuredClone(record.rincian):[],dirty=false,uploading=false,queue=Promise.resolve();
 const form=$('#record-form');
 if(id&&!record){form.hidden=true;$('.page-heading h1').textContent=`${kind==='layanan'?'Layanan':'Proyek'} tidak ditemukan`;$('#form-notice').innerHTML=`<div class="form-notice">Data ini tidak tersedia di database. <a href="${kind}.html">Kembali ke daftar ${kind}</a>.</div>`;return;}
 if(record){$('.page-heading h1').textContent=`Edit ${kind}`;$('.breadcrumbs>span:last-child').textContent=`${kind==='layanan'?'Layanan':'Proyek'} / Edit`;$('#save-record').textContent='Simpan perubahan';document.title=`Edit ${kind} | Admin KWP`;}
 if(kind==='proyek'){
  const services=sortedServices();$('#layanan_id').insertAdjacentHTML('beforeend',services.map(s=>`<option value="${esc(s.id)}">${esc(s.nama)}${s.aktif?'':' (Nonaktif)'}</option>`).join(''));
  if(!services.length){$('#form-notice').innerHTML='<div class="form-notice">Belum ada layanan. <a href="layanan-form.html">Tambahkan layanan terlebih dahulu</a> agar proyek dapat dikategorikan.</div>';$('#save-record').disabled=true;}
 }
 for(const field of ['nama','judul','deskripsi','urutan','status_legal','layanan_id','lokasi','klien','periode','peran_kwp'])if($('#'+field)&&record?.[field]!=null)$('#'+field).value=record[field];
 if(record)$('#aktif').checked=Boolean(record.aktif);
 if(kind==='layanan'&&!record)$('#urutan').value=Math.max(0,...S.list('layanan').map(s=>Number(s.urutan)||0))+1;
 form.addEventListener('input',()=>dirty=true);form.addEventListener('change',()=>dirty=true);
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 $('#cancel-form').addEventListener('click',e=>{if(!dirty)return;e.preventDefault();openModal('Batalkan perubahan?','<p class="modal-copy">Perubahan pada form ini belum disimpan.</p>','<button class="button secondary" type="button" data-close-modal>Lanjut mengisi</button><button class="button" id="discard" type="button">Batalkan perubahan</button>');$('#discard').addEventListener('click',()=>{dirty=false;location.href=`${kind}.html`;});});
 const iconOptions=[['layers','Layanan'],['map','Survei & pemetaan'],['ruler','Pengukuran'],['building','Bangunan'],['helmet','Konstruksi'],['file','Dokumen'],['shield','Mutu & keselamatan'],['zap','Kelistrikan'],['tool','Teknis']];
 function collectDetails(){if(kind!=='layanan')return;details=[...$('#detail-items').querySelectorAll('.detail-item')].map(row=>({icon:row.querySelector('[data-detail-icon]').value,judul:row.querySelector('[data-detail-title]').value,deskripsi:row.querySelector('[data-detail-copy]').value}));}
 function renderDetails(){
  if(kind!=='layanan')return;
  $('#detail-items').innerHTML=details.length?details.map((item,i)=>`<div class="detail-item"><div class="detail-item-header"><strong>Rincian ${i+1}</strong><div><button class="icon-btn" type="button" data-detail-up="${i}" aria-label="Naikkan rincian ${i+1}" ${i===0?'disabled':''}>${icon('up')}</button><button class="icon-btn" type="button" data-detail-down="${i}" aria-label="Turunkan rincian ${i+1}" ${i===details.length-1?'disabled':''}>${icon('down')}</button><button class="icon-btn danger" type="button" data-detail-remove="${i}" aria-label="Hapus rincian ${i+1}">${icon('trash')}</button></div></div><div class="detail-top"><div class="field"><label for="detail-icon-${i}">Ikon</label><select id="detail-icon-${i}" data-detail-icon>${iconOptions.map(([key,label])=>`<option value="${key}"${key===item.icon?' selected':''}>${label}</option>`).join('')}</select></div><div class="field"><label for="detail-title-${i}">Judul rincian</label><input id="detail-title-${i}" data-detail-title value="${esc(item.judul)}" maxlength="240" required></div></div><div class="field"><label for="detail-copy-${i}">Penjelasan</label><textarea id="detail-copy-${i}" data-detail-copy rows="2" maxlength="3000">${esc(item.deskripsi)}</textarea></div></div>`).join(''):'<p class="field-help" style="margin-bottom:18px">Belum ada rincian. Tambahkan item layanan sesuai kebutuhan.</p>';
 }
 if(kind==='layanan'){
  renderDetails();$('#add-detail').addEventListener('click',()=>{collectDetails();details.push({icon:'layers',judul:'',deskripsi:''});dirty=true;renderDetails();$('#detail-items').lastElementChild.querySelector('[data-detail-title]').focus();});
  $('#detail-items').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;collectDetails();if('detailRemove'in b.dataset)details.splice(Number(b.dataset.detailRemove),1);else{const up='detailUp'in b.dataset,index=Number(up?b.dataset.detailUp:b.dataset.detailDown),other=index+(up?-1:1);if(other<0||other>=details.length)return;[details[index],details[other]]=[details[other],details[index]];}dirty=true;renderDetails();});
  $('#judul').addEventListener('input',updatePreview);$('#deskripsi').addEventListener('input',updatePreview);
 }
 function updatePreview(){if(kind!=='layanan')return;$('#preview-title').textContent=$('#judul').value||'Judul utama layanan';$('#preview-description').textContent=$('#deskripsi').value||'Deskripsi layanan akan tampil di sini.';const path=safePhoto(photos[0]?.path);$('#service-preview').style.backgroundImage=path?`url("${path}")`:'none';}
 function renderPhotos(){
  $('#photo-list').innerHTML=photos.map((p,i)=>`<div class="photo-item"><div class="photo-main"><img src="${safePhoto(p.path)}" alt="Pratinjau foto ${i+1}"><div>${kind==='proyek'?`<label for="caption-${i}">Keterangan foto</label><input id="caption-${i}" data-caption="${i}" value="${esc(p.caption||'')}" placeholder="Tulis keterangan foto" maxlength="240">`:`<span>${esc(p.nama||`Foto ${i+1}`)}</span>`}</div><button type="button" class="icon-btn danger" data-photo-remove="${i}" aria-label="Hapus foto ${i+1}">${icon('trash')}</button></div><div class="photo-tools"><button type="button" class="icon-btn" data-photo-up="${i}" aria-label="Naikkan foto ${i+1}" ${i===0?'disabled':''}>${icon('up')}</button><button type="button" class="icon-btn" data-photo-down="${i}" aria-label="Turunkan foto ${i+1}" ${i===photos.length-1?'disabled':''}>${icon('down')}</button>${i===0?`<span class="cover-badge">${kind==='proyek'?'Sampul':'Latar utama'}</span>`:''}</div></div>`).join('');updatePreview();
 }
 $('#photo-list').addEventListener('input',e=>{if(e.target.matches('[data-caption]'))photos[Number(e.target.dataset.caption)].caption=e.target.value;});
 $('#photo-list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('photoRemove'in b.dataset)photos.splice(Number(b.dataset.photoRemove),1);else{const up='photoUp'in b.dataset,index=Number(up?b.dataset.photoUp:b.dataset.photoDown),other=index+(up?-1:1);if(other<0||other>=photos.length)return;[photos[index],photos[other]]=[photos[other],photos[index]];}dirty=true;renderPhotos();});
 async function compress(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error(`${file.name}: pilih JPG, PNG, atau WebP.`);
  if(file.size>8*1024*1024)throw new Error(`${file.name}: ukuran melebihi 8 MB.`);
  const url=URL.createObjectURL(file);
  try{return await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{const ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve({path:canvas.toDataURL('image/webp',.82),caption:'',nama:file.name});}catch{reject(new Error(`${file.name}: gambar tidak dapat diproses.`));}};img.onerror=()=>reject(new Error(`${file.name}: file gambar tidak dapat dibaca.`));img.src=url;});}finally{URL.revokeObjectURL(url);}
 }
 function addFiles(files){
  const incoming=Array.from(files);if(!incoming.length)return;
  queue=queue.then(async()=>{uploading=true;$('#save-record').disabled=true;$('#photo-error').hidden=true;const errors=[];
   for(const file of incoming){if(photos.length>=12){errors.push('Maksimal 12 foto per layanan atau proyek.');break;}try{photos.push(await compress(file));dirty=true;}catch(error){errors.push(error.message);}}
   renderPhotos();if(errors.length){$('#photo-error').textContent=errors.join(' ');$('#photo-error').hidden=false;}uploading=false;$('#save-record').disabled=kind==='proyek'&&!S.list('layanan').length;$('#photo-input').value='';
  }).catch(error=>{uploading=false;$('#save-record').disabled=false;toast(error.message,true);});
 }
 $('#photo-input').addEventListener('change',e=>addFiles(e.target.files));
 for(const event of ['dragenter','dragover'])$('#dropzone').addEventListener(event,e=>{e.preventDefault();$('#dropzone').classList.add('is-dragging');});
 for(const event of ['dragleave','drop'])$('#dropzone').addEventListener(event,e=>{e.preventDefault();$('#dropzone').classList.remove('is-dragging');if(event==='drop')addFiles(e.dataTransfer.files);});
 renderPhotos();
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(uploading||!form.reportValidity())return;collectDetails();
  const value=name=>$('#'+name).value.trim();
  const data={nama:value('nama'),deskripsi:value('deskripsi'),foto:photos,aktif:$('#aktif').checked};
  if(id)data.id=id;
  if(kind==='layanan'){data.judul=value('judul');data.urutan=Number(value('urutan'));data.status_legal=value('status_legal');data.rincian=details.map(d=>({icon:d.icon,judul:d.judul.trim(),deskripsi:d.deskripsi.trim()}));}
  else for(const key of ['layanan_id','lokasi','klien','periode','peran_kwp'])data[key]=value(key);
  try{$('#save-record').disabled=true;$('#save-record').textContent='Menyimpan...';await S.save(kind,data);dirty=false;location.href=`${kind}.html?saved=1`;}catch(error){$('#save-record').disabled=false;$('#save-record').textContent=record?'Simpan perubahan':`Simpan ${kind}`;toast(error.message,true);}
 });
})();
