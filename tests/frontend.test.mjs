import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const {Window}=await import(process.env.KWP_DOM_TEST_MODULE||'happy-dom');
const root=new URL('../',import.meta.url);
const read=file=>fs.readFileSync(new URL(file,root),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(read('_worker.js')).toString('base64'));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function app(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(read('database/schema.sql'));
 const DB={prepare(sql){return{bind(...args){return{all:async()=>({results:sqlite.prepare(sql).all(...args)}),first:async()=>sqlite.prepare(sql).get(...args)||null,run:async()=>{const r=sqlite.prepare(sql).run(...args);return{meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}};}};}};}};
 const env={DB,SESSION_SECRET:'test-only-'+crypto.randomUUID(),SETUP_TOKEN:'test-only-claim-key',ASSETS:{fetch:async()=>new Response('test')}};
 let cookie='';const windows=[],pending=new Set();
 async function request(path,options={}){if(String(path).startsWith('data:'))return fetch(path,options);const h=new Headers(options.headers);h.set('Cookie',cookie);if(options.method&&options.method!=='GET')h.set('Origin','https://kwp.test');const response=await worker.fetch(new Request(new URL(path,'https://kwp.test'),{...options,headers:h}),env,{waitUntil(){}});const c=response.headers.get('set-cookie');if(c)cookie=c.split(';')[0];return response;}
 async function json(path,data,method='POST'){return request(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});}
 async function mount(file,query='',publicPage=false){
  const w=new Window({url:'https://kwp.test/'+file+query,settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true,enableJavaScriptEvaluation:true,suppressInsecureJavaScriptEnvironmentWarning:true}});windows.push(w);
  w.structuredClone=structuredClone;w.AbortController=AbortController;w.AbortSignal=AbortSignal;w.fetch=(path,options)=>{const p=request(path,options);pending.add(p);p.then(()=>pending.delete(p),()=>pending.delete(p));return p;};
  w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
  w.document.write(read(file));
  if(publicPage){w.matchMedia=()=>({matches:false,addEventListener(){}});delete w.IntersectionObserver;w.eval(read('assets/js/data.js'));w.eval(read('assets/js/cms.js'));await w.KWP_CMS_READY;await w.eval(read('assets/js/main.js'));if(file==='detail-proyek.html')await w.eval(read('assets/js/detail.js'));}
  else{w.eval(read('admin/assets/js/store.js'));await w.eval(read('admin/assets/js/admin.js'));}
  return w;
 }
 async function flush(){for(let i=0;i<15;i++){await Promise.all([...pending]);await tick();}}
 async function initialize(){const r=await json('/api/auth/setup',{nama:'Admin Uji',email:'qa@example.invalid',password:'kata-sandi-untuk-pengujian',setupKey:'test-only-claim-key'});assert.equal(r.status,201);}
 async function close(){await Promise.all(windows.map(w=>w.happyDOM.abort()));sqlite.close();}
 return{sqlite,request,json,mount,flush,initialize,close};
}
const fill=(w,id,value)=>{const field=w.document.getElementById(id);field.value=value;field.dispatchEvent(new w.Event('input',{bubbles:true}));};
const submit=w=>w.document.querySelector('#record-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
const service={nama:'Survei',judul:'Pra-Konstruksi',deskripsi:'Layanan uji',urutan:1,rincian:[],foto:[],aktif:true};

test('unauthenticated client redirects to login instead of exposing data',async()=>{const a=await app();try{const w=await a.mount('admin/dashboard.html');assert.equal(w.location.pathname,'/admin/login.html');assert.equal(w.sessionStorage.length,0);}finally{await a.close();}});
test('dashboard loads empty D1 data without creating seed rows',async()=>{const a=await app();try{await a.initialize();const w=await a.mount('admin/dashboard.html');assert.equal(w.document.querySelector('#stat-services').textContent,'0');assert.equal(w.document.querySelector('#stat-projects').textContent,'0');assert.ok(w.document.querySelector('.topbar-user').textContent.includes('Admin Uji'));assert.equal(a.sqlite.prepare('SELECT count(*) n FROM layanan').get().n,0);}finally{await a.close();}});
test('service form awaits actual API persistence and supports repeatable details',async()=>{const a=await app();try{await a.initialize();const w=await a.mount('admin/layanan-form.html');fill(w,'nama','Layanan <script>uji</script>');fill(w,'judul','Judul layanan');w.document.querySelector('#add-detail').click();const title=w.document.querySelector('[data-detail-title]');title.value='Rincian pertama';submit(w);await a.flush();assert.match(w.location.href,/layanan.html\?saved=1$/);const row=a.sqlite.prepare('SELECT * FROM layanan').get();assert.equal(row.nama,'Layanan <script>uji</script>');assert.equal(JSON.parse(row.rincian)[0].judul,'Rincian pertama');assert.equal(w.sessionStorage.length,0);}finally{await a.close();}});
test('project form saves all agreed fields and editing preserves the row ID',async()=>{const a=await app();try{await a.initialize();await a.json('/api/admin/layanan',service);let w=await a.mount('admin/proyek-form.html');for(const [key,value] of Object.entries({layanan_id:'1',nama:'Proyek uji',deskripsi:'Deskripsi',lokasi:'Lokasi',klien:'Klien',periode:'2026',peran_kwp:'Peran'}))fill(w,key,value);submit(w);await a.flush();assert.match(w.location.href,/proyek.html\?saved=1$/);w=await a.mount('admin/proyek-form.html','?id=1');assert.equal(w.document.querySelector('#peran_kwp').value,'Peran');fill(w,'nama','Proyek revisi');submit(w);await a.flush();const rows=a.sqlite.prepare('SELECT * FROM proyek').all();assert.equal(rows.length,1);assert.equal(rows[0].nama,'Proyek revisi');}finally{await a.close();}});
test('project cannot be saved until a service exists',async()=>{const a=await app();try{await a.initialize();const w=await a.mount('admin/proyek-form.html');assert.equal(w.document.querySelector('#save-record').disabled,true);assert.match(w.document.querySelector('#form-notice').textContent,/Tambahkan layanan/);}finally{await a.close();}});
test('list filters, read modal, and deletion work against D1',async()=>{const a=await app();try{await a.initialize();await a.json('/api/admin/layanan',service);const w=await a.mount('admin/layanan.html');fill(w,'search','missing');assert.match(w.document.querySelector('#list-empty').textContent,/Tidak ada hasil/);fill(w,'search','');w.document.querySelector('[data-view]').click();assert.match(w.document.querySelector('#modal-content').textContent,/Pra-Konstruksi/);w.document.querySelector('[data-close-modal]').click();w.document.querySelector('[data-delete]').click();w.document.querySelector('#confirm-delete').click();await a.flush();assert.equal(a.sqlite.prepare('SELECT count(*) n FROM layanan').get().n,0);assert.match(w.document.querySelector('#list-empty').textContent,/Belum ada layanan/);}finally{await a.close();}});
test('API failure keeps the form available and displays an actionable error',async()=>{const a=await app();try{await a.initialize();await a.json('/api/admin/layanan',service);const w=await a.mount('admin/proyek-form.html');fill(w,'layanan_id','1');fill(w,'nama','Proyek uji');a.sqlite.prepare('DELETE FROM layanan').run();submit(w);await a.flush();assert.equal(w.document.querySelector('#save-record').disabled,false);assert.match(w.document.querySelector('.toast').textContent,/layanan tidak ditemukan/);assert.equal(w.document.querySelector('#nama').value,'Proyek uji');}finally{await a.close();}});
test('public CMS renders saved services, safely escapes markup, and links to projects',async()=>{const a=await app();try{await a.initialize();await a.json('/api/admin/layanan',{...service,nama:'Survei <img src=x>',rincian:[{icon:'map',judul:'Pemetaan',deskripsi:'Pengukuran lahan'}]});await a.json('/api/admin/proyek',{nama:'Dokumentasi uji',deskripsi:'Deskripsi uji',layanan_id:'1',foto:[],aktif:true});const w=await a.mount('index.html','',true);assert.equal(w.KWP_DATA.cms,true);assert.equal(w.document.querySelectorAll('.service-panel').length,1);assert.equal(w.document.querySelector('.service-tab').textContent,'Survei <img src=x>');assert.equal(w.document.querySelectorAll('.service-tab img').length,0);assert.equal(w.document.querySelector('.service-card h3').textContent,'Pemetaan');assert.match(w.document.querySelector('[data-nav="proyek"]').href,/id=1$/);}finally{await a.close();}});
test('public project page uses persisted metadata and photo paths',async()=>{const a=await app();try{await a.initialize();await a.json('/api/admin/layanan',service);await a.json('/api/admin/proyek',{nama:'Dokumentasi uji',deskripsi:'Deskripsi uji',lokasi:'Lokasi',klien:'Klien',periode:'2026',peran_kwp:'Pengukuran',layanan_id:'1',foto:[{path:'/assets/images/e02.webp',caption:'Foto lapangan'}],aktif:true});const w=await a.mount('detail-proyek.html','?id=1',true);assert.equal(w.document.querySelector('#project-title').textContent,'Dokumentasi uji');assert.match(w.document.querySelector('.project-metadata').textContent,/Pengukuran/);assert.match(w.document.querySelector('.project-gallery img').src,/\/assets\/images\/e02.webp$/);assert.equal(w.document.querySelector('.placeholder-note').hidden,true);}finally{await a.close();}});
test('all inactive services show an intentional empty public state',async()=>{const a=await app();try{await a.initialize();await a.json('/api/admin/layanan',{...service,aktif:false});const w=await a.mount('index.html','',true);assert.equal(w.KWP_DATA.services.length,0);assert.match(w.document.querySelector('#layanan').textContent,/sedang diperbarui/);}finally{await a.close();}});
test('deleting all services never restores old static placeholders after setup',async()=>{const a=await app();try{await a.initialize();await a.json('/api/admin/layanan',service);await a.json('/api/admin/layanan/1',undefined,'DELETE');const w=await a.mount('index.html','',true);assert.equal(w.KWP_DATA.services.length,0);assert.equal(w.document.querySelectorAll('.service-tab').length,0);}finally{await a.close();}});
test('service and project ID collisions cannot show documentation for the wrong service',async()=>{const a=await app();try{await a.initialize();await a.json('/api/admin/layanan',service);await a.json('/api/admin/layanan',{...service,nama:'Konstruksi',urutan:2});await a.json('/api/admin/proyek',{nama:'Proyek kategori kedua',layanan_id:'2',foto:[],aktif:true});let w=await a.mount('index.html','?kategori=1',true);assert.match(w.document.querySelector('[data-nav="proyek"]').href,/layanan=1$/);w=await a.mount('detail-proyek.html','?layanan=1',true);assert.equal(w.document.querySelector('#project-title').textContent,'Dokumentasi Belum Tersedia');assert.match(w.document.querySelector('#back-service').href,/kategori=1$/);}finally{await a.close();}});

test('P0 admin form persists both permit choices and renders them in list and read modal',async()=>{
 const a=await app();try{
  await a.initialize();let w=await a.mount('admin/layanan-form.html');
  assert.equal(w.document.querySelector('#status_legal').value,'menunggu izin');
  assert.deepEqual([...w.document.querySelector('#status_legal').options].map(o=>o.value),['menunggu izin','legal']);
  fill(w,'nama','Layanan izin');fill(w,'judul','Judul');submit(w);await a.flush();
  assert.equal(a.sqlite.prepare('SELECT status_legal FROM layanan').get().status_legal,'menunggu izin');
  w=await a.mount('admin/layanan-form.html','?id=1');fill(w,'status_legal','legal');submit(w);await a.flush();
  assert.equal(a.sqlite.prepare('SELECT status_legal FROM layanan').get().status_legal,'legal');
  w=await a.mount('admin/layanan.html');assert.equal(w.document.querySelector('.permit-status.legal').textContent,'Legal');
  w.document.querySelector('[data-view]').click();assert.match(w.document.querySelector('#modal-content').textContent,/Status perizinanLegal/);
  w=await a.mount('admin/layanan-form.html','?id=1');assert.equal(w.document.querySelector('#status_legal').value,'legal');
  fill(w,'status_legal','menunggu izin');submit(w);await a.flush();
  assert.equal(a.sqlite.prepare('SELECT aktif FROM layanan').get().aktif,1,'changing permit status must not hide the service');
 }finally{await a.close();}
});
test('P0 public badges track saved status per panel in both public pages',async()=>{
 const a=await app();try{
  await a.initialize();await a.json('/api/admin/layanan',service);
  await a.json('/api/admin/layanan',{...service,nama:'Layanan legal',urutan:2,status_legal:'legal'});
  for(const file of ['index.html','layanan.html']){
   const w=await a.mount(file,'',true);const badges=[...w.document.querySelectorAll('.service-footer [data-legal-status]')];
   assert.equal(badges.length,2);assert.equal(badges[0].textContent,'Menunggu izin');assert.equal(badges[1].textContent,'Legal');
   assert.equal(badges[0].classList.contains('is-pending'),true);assert.equal(badges[1].classList.contains('is-legal'),true);
   w.document.querySelector('[data-category="2"]').click();assert.equal(w.document.querySelector('#panel-2').hidden,false);
   assert.equal(w.document.querySelector('#panel-2 [data-legal-status]').textContent,'Legal');
  }
 }finally{await a.close();}
});
test('P0 contact and all WhatsApp CTAs use final number while keeping internal division in profile',async()=>{
 const a=await app();try{
  await a.initialize();await a.json('/api/admin/layanan',service);
  for(const file of ['index.html','layanan.html','detail-proyek.html']){
   const w=await a.mount(file,'',true);const opened=[];w.open=(...args)=>opened.push(args);
   const buttons=[...w.document.querySelectorAll('[data-contact]')];assert.ok(buttons.length);
   for(const button of buttons)button.click();
   assert.equal(opened.length,buttons.length);for(const [url,target] of opened){assert.match(url,/^https:\/\/wa\.me\/6283865639264\?text=/);assert.equal(target,'_blank');}
   if(file!=='detail-proyek.html'){
    assert.equal(w.document.querySelector('[data-phone-display]').textContent,'083865639264');
    assert.ok(!w.document.querySelector('.contact-table').textContent.includes('Divisi Teknis'));
    assert.equal(w.document.querySelector('[data-website-display]').href,'https://karyawijayaperkasa.pages.dev/');
    assert.ok(w.document.body.textContent.includes('polaruang.studio'));
   }
  }
 }finally{await a.close();}
});
