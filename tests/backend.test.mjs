import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const source=fs.readFileSync(new URL('../_worker.js',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const schema=fs.readFileSync(new URL('../database/schema.sql',import.meta.url),'utf8');
function setup(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(schema);
 const DB={prepare(sql){return {bind(...args){return {async all(){return {results:sqlite.prepare(sql).all(...args)};},async first(){return sqlite.prepare(sql).get(...args)||null;},async run(){const result=sqlite.prepare(sql).run(...args);return {meta:{changes:Number(result.changes),last_row_id:Number(result.lastInsertRowid)}};}};}};}};
 const env={DB,SESSION_SECRET:'local-test-only-'+crypto.randomUUID(),SETUP_TOKEN:'local-test-setup-token',ASSETS:{fetch:async()=>new Response('<h1>Local test</h1>',{headers:{'Content-Type':'text/html'}})}};
 const pending=[];
 async function request(path,{method='GET',data,cookie,origin='https://kwp.example',headers={},bytes}={}){const h={...headers};if(method!=='GET')h.Origin=origin;if(data!==undefined)h['Content-Type']='application/json';if(cookie)h.Cookie=cookie;return worker.fetch(new Request('https://kwp.example'+path,{method,headers:h,body:data!==undefined?JSON.stringify(data):bytes}),env,{waitUntil:p=>pending.push(p)});}
 return {sqlite,env,request,pending};
}
const admin={nama:'Pengelola Uji',email:'admin@example.invalid',password:'hanya-kata-sandi-pengujian',setupKey:'local-test-setup-token'};
async function initialized(){const app=setup();const response=await app.request('/api/auth/setup',{method:'POST',data:admin});assert.equal(response.status,201);const cookie=response.headers.get('Set-Cookie').split(';')[0];return {...app,cookie};}
const service={nama:'Survei',judul:'Pra-Konstruksi',deskripsi:'Layanan survei',urutan:1,aktif:true,rincian:[{icon:'map',judul:'Pemetaan',deskripsi:'Pengukuran lahan'}],foto:[]};
const project={nama:'Proyek uji',deskripsi:'Deskripsi uji',lokasi:'Lokasi uji',klien:'Klien uji',periode:'2026',peran_kwp:'Survei',foto:[],aktif:true};

test('schema has exactly seven business tables and starts empty',async()=>{const app=setup();assert.deepEqual(app.sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(r=>r.name),['lamaran','layanan','lowongan','permintaan_penawaran','proyek','statistik_event','users']);const status=await (await app.request('/api/status')).json();assert.equal(status.initialized,false);assert.equal(status.setupEnabled,true);});
test('database binding and signing key are required',async()=>{const app=setup();delete app.env.DB;assert.equal((await app.request('/api/status')).status,503);});
test('setup rejects a wrong claim key and short password',async()=>{const app=setup();assert.equal((await app.request('/api/auth/setup',{method:'POST',data:{...admin,setupKey:'wrong'}})).status,403);assert.equal((await app.request('/api/auth/setup',{method:'POST',data:{...admin,password:'short'}})).status,400);assert.equal(app.sqlite.prepare('SELECT count(*) n FROM users').get().n,0);});
test('bootstrap creates one user, hashes password, and sets secure HttpOnly cookie',async()=>{const app=setup();const res=await app.request('/api/auth/setup',{method:'POST',data:admin});assert.equal(res.status,201);const cookie=res.headers.get('Set-Cookie');for(const attribute of ['HttpOnly','Secure','SameSite=Strict','Path=/','Max-Age=28800'])assert.ok(cookie.includes(attribute));const row=app.sqlite.prepare('SELECT * FROM users').get();assert.ok(row.password_hash.startsWith('pbkdf2-sha256$100000$'));assert.ok(!row.password_hash.includes(admin.password));assert.equal((await res.json()).user.email,admin.email);});
test('bootstrap cannot create a second account',async()=>{const app=await initialized();assert.equal((await app.request('/api/auth/setup',{method:'POST',data:{...admin,email:'other@example.invalid'}})).status,409);assert.equal(app.sqlite.prepare('SELECT count(*) n FROM users').get().n,1);});
test('unsafe cross-origin requests are denied before writes',async()=>{const app=await initialized();const res=await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,origin:'https://other.example',data:service});assert.equal(res.status,403);assert.equal(app.sqlite.prepare('SELECT count(*) n FROM layanan').get().n,0);});
test('admin HTML redirects and APIs deny access without a valid session',async()=>{const app=await initialized();assert.equal((await app.request('/admin/dashboard.html')).status,303);assert.equal((await app.request('/api/admin/data')).status,401);assert.equal((await app.request('/api/admin/layanan',{method:'POST',data:service})).status,401);});
test('valid login works and incorrect credentials have the same generic response',async()=>{const app=await initialized();const bad=await app.request('/api/auth/login',{method:'POST',data:{email:admin.email,password:'wrong'}});assert.equal(bad.status,401);const missing=await app.request('/api/auth/login',{method:'POST',data:{email:'missing@example.invalid',password:'wrong'}});assert.equal((await bad.json()).error,(await missing.json()).error);const good=await app.request('/api/auth/login',{method:'POST',data:{email:admin.email.toUpperCase(),password:admin.password}});assert.equal(good.status,200);assert.ok(good.headers.get('Set-Cookie'));});
test('tampered session signatures are rejected',async()=>{const app=await initialized();const parts=app.cookie.split('.');const last=parts[1].slice(-1);const cookie=parts[0]+'.'+parts[1].slice(0,-1)+(last==='A'?'B':'A');assert.equal((await app.request('/api/admin/data',{cookie})).status,401);});
test('changing password hash invalidates an existing session',async()=>{const app=await initialized();app.sqlite.prepare("UPDATE users SET password_hash='invalidated'").run();assert.equal((await app.request('/api/admin/data',{cookie:app.cookie})).status,401);});
test('admin responses never include password hash and disable caching',async()=>{const app=await initialized();const response=await app.request('/api/admin/data',{cookie:app.cookie});const content=await response.text();assert.ok(!content.includes('password_hash'));assert.equal(response.headers.get('Cache-Control'),'no-store');assert.equal((await app.request('/admin/dashboard.html',{cookie:app.cookie})).headers.get('Cache-Control'),'no-store');});
test('service validation and CRUD use real SQLite prepared statements',async()=>{const app=await initialized();assert.equal((await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,data:{...service,judul:''}})).status,400);const created=await (await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,data:service})).json();assert.equal(created.record.id,'1');assert.equal(created.record.rincian[0].judul,'Pemetaan');const edited=await app.request('/api/admin/layanan/1',{method:'PUT',cookie:app.cookie,data:{...service,nama:"Survei ' OR 1=1 --",aktif:false}});assert.equal(edited.status,200);assert.equal(app.sqlite.prepare('SELECT count(*) n FROM layanan').get().n,1);assert.equal(app.sqlite.prepare('SELECT nama FROM layanan').get().nama,"Survei ' OR 1=1 --");});
test('project requires an existing service and preserves every agreed field',async()=>{const app=await initialized();assert.equal((await app.request('/api/admin/proyek',{method:'POST',cookie:app.cookie,data:{...project,layanan_id:'1'}})).status,400);await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,data:service});const res=await app.request('/api/admin/proyek',{method:'POST',cookie:app.cookie,data:{...project,layanan_id:'1'}});assert.equal(res.status,201);const record=(await res.json()).record;for(const key of ['nama','deskripsi','lokasi','klien','periode','peran_kwp','aktif'])assert.equal(record[key],project[key]);assert.equal(record.layanan_id,'1');});
test('FK protection rejects deleting a service with projects',async()=>{const app=await initialized();await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,data:service});await app.request('/api/admin/proyek',{method:'POST',cookie:app.cookie,data:{...project,layanan_id:'1'}});assert.equal((await app.request('/api/admin/layanan/1',{method:'DELETE',cookie:app.cookie})).status,409);assert.throws(()=>app.sqlite.prepare('DELETE FROM layanan WHERE id=1').run(),/FOREIGN KEY/);assert.equal((await app.request('/api/admin/proyek/1',{method:'DELETE',cookie:app.cookie})).status,200);assert.equal((await app.request('/api/admin/layanan/1',{method:'DELETE',cookie:app.cookie})).status,200);});
test('public data excludes inactive services and their projects',async()=>{const app=await initialized();await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,data:service});await app.request('/api/admin/proyek',{method:'POST',cookie:app.cookie,data:{...project,layanan_id:'1'}});let content=await (await app.request('/api/public/content')).json();assert.equal(content.layanan.length,1);assert.equal(content.proyek.length,1);await app.request('/api/admin/layanan/1',{method:'PUT',cookie:app.cookie,data:{...service,aktif:false}});content=await (await app.request('/api/public/content')).json();assert.equal(content.configured,true);assert.equal(content.layanan.length,0);assert.equal(content.proyek.length,0);});
test('upload verifies image bytes and persists inline photo JSON without R2',async()=>{const app=await initialized();const bytes=fs.readFileSync(new URL('../assets/images/e02.webp',import.meta.url));const res=await app.request('/api/admin/upload',{method:'POST',cookie:app.cookie,headers:{'Content-Type':'image/webp'},bytes});assert.equal(res.status,201);const photo=await res.json();assert.ok(photo.path.startsWith('data:image/webp;base64,'));const saved=await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,data:{...service,foto:[{path:photo.path,caption:'Foto uji'}]}});assert.equal(saved.status,201);assert.equal((await saved.json()).record.foto[0].caption,'Foto uji');const invalid=await app.request('/api/admin/upload',{method:'POST',cookie:app.cookie,headers:{'Content-Type':'image/png'},bytes:Buffer.from('<svg onload=alert(1)>')});assert.equal(invalid.status,415);});
test('unsafe photo URLs, invalid galleries, invalid order, and oversized text fail',async()=>{const app=await initialized();for(const data of [{...service,foto:[{path:'javascript:alert(1)'}]},{...service,rincian:[] ,urutan:0},{...service,deskripsi:'a'.repeat(6001)},{...service,foto:new Array(13).fill({path:'/assets/images/e02.webp'})}])assert.equal((await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,data})).status,400);});
test('optional R2 media uses opaque keys and preserves content type',async()=>{const app=await initialized();const media=new Map();app.env.MEDIA={put:async(key,value,meta)=>media.set(key,{body:value,httpMetadata:meta.httpMetadata}),get:async key=>media.get(key),delete:async key=>media.delete(key)};const bytes=fs.readFileSync(new URL('../assets/images/e02.webp',import.meta.url));const uploaded=await (await app.request('/api/admin/upload',{method:'POST',cookie:app.cookie,headers:{'Content-Type':'image/webp'},bytes})).json();assert.match(uploaded.path,/^\/api\/media\/[a-f0-9-]+\.webp$/);const image=await app.request(uploaded.path);assert.equal(image.status,200);assert.equal(image.headers.get('Content-Type'),'image/webp');assert.equal((await image.arrayBuffer()).byteLength,bytes.length);});
test('non-JSON mutations, unknown methods, and unknown record IDs fail safely',async()=>{const app=await initialized();assert.equal((await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,bytes:'not json'})).status,415);assert.equal((await app.request('/api/admin/layanan/999',{method:'DELETE',cookie:app.cookie})).status,404);assert.equal((await app.request('/api/admin/layanan',{cookie:app.cookie})).status,405);});
test('logout clears the browser session cookie',async()=>{const app=await initialized();const response=await app.request('/api/auth/logout',{method:'POST',cookie:app.cookie});assert.equal(response.status,200);assert.ok(response.headers.get('Set-Cookie').includes('Max-Age=0'));});
test('development-only SQL and launcher files are not served',async()=>{const app=setup();assert.equal((await app.request('/database/schema.sql')).status,404);assert.equal((await app.request('/admin/buka_admin.py')).status,404);assert.equal((await app.request('/tests/backend.test.mjs')).status,404);});
test('login throttle caps repeated attempts within a single isolate',async()=>{const app=await initialized();let status;for(let i=0;i<9;i++)status=(await app.request('/api/auth/login',{method:'POST',data:{email:'rate-limit-only@example.invalid',password:'wrong'}})).status;assert.equal(status,429);});

test('P0 service status defaults to waiting and changes independently of visibility',async()=>{
 const a=await initialized();try{
  const create=await a.request('/api/admin/layanan',{method:'POST',cookie:a.cookie,data:service});
  assert.equal(create.status,201);assert.equal((await create.json()).record.status_legal,'menunggu izin');
  let saved=await a.request('/api/admin/layanan/1',{method:'PUT',cookie:a.cookie,data:{...service,status_legal:'legal'}});
  assert.equal(saved.status,200);assert.equal((await saved.json()).record.status_legal,'legal');
  let content=await (await a.request('/api/public/content')).json();assert.equal(content.layanan[0].status_legal,'legal');
  saved=await a.request('/api/admin/layanan/1',{method:'PUT',cookie:a.cookie,data:{...service,nama:'Judul berubah'}});
  assert.equal((await saved.json()).record.status_legal,'legal','older form payload must not reset a saved status');
  await a.request('/api/admin/layanan/1',{method:'PUT',cookie:a.cookie,data:{...service,status_legal:'menunggu izin',aktif:false}});
  assert.equal(a.sqlite.prepare('SELECT status_legal FROM layanan').get().status_legal,'menunggu izin');
  assert.equal((await (await a.request('/api/public/content')).json()).layanan.length,0);
 }finally{a.sqlite.close();}
});
test('P0 rejects every legal-status value outside the two agreed choices',async()=>{
 const a=await initialized();try{
  for(const status of ['',null,'belum diisi','LEGAL','legal<script>',true,1]){
   const response=await a.request('/api/admin/layanan',{method:'POST',cookie:a.cookie,data:{...service,status_legal:status}});
   assert.equal(response.status,400,String(status));
  }
  assert.equal(a.sqlite.prepare('SELECT COUNT(*) n FROM layanan').get().n,0);
  assert.equal((await a.request('/api/admin/layanan',{method:'POST',data:{...service,status_legal:'legal'}})).status,401);
 }finally{a.sqlite.close();}
});

const quote={nama:'Pemohon Uji',perusahaan:'Perusahaan Uji',whatsapp:'0838 6563 9264',layanan_id:'1',lokasi_proyek:'Lokasi uji',deskripsi_kebutuhan:'Kebutuhan pekerjaan struktur.'};
let testIp=0;
async function submitQuote(app,data=quote,options={}){return app.request('/api/public/penawaran',{method:'POST',data,headers:{'CF-Connecting-IP':'198.51.100.'+(++testIp),...options.headers},...options});}
async function withService(){const app=await initialized();await app.request('/api/admin/layanan',{method:'POST',cookie:app.cookie,data:service});return app;}
test('P1 public quotation creates an inquiry without visitor login and returns only a reference',async()=>{
 const app=await withService();try{
  const response=await submitQuote(app,{...quote,status:'selesai',id:999,dibuat_pada:'1900-01-01'});assert.equal(response.status,201);
  const result=await response.json();assert.deepEqual(result,{ok:true,id:'1'});const row=app.sqlite.prepare('SELECT * FROM permintaan_penawaran').get();
  assert.equal(row.nama,quote.nama);assert.equal(row.whatsapp,'6283865639264');assert.equal(row.status,'baru');assert.notEqual(row.dibuat_pada,'1900-01-01');assert.equal(row.layanan_id,1);
  const publicData=await (await app.request('/api/public/content')).text();assert.ok(!publicData.includes(quote.nama));assert.ok(!publicData.includes(quote.whatsapp));assert.ok(!publicData.includes('penawaran'));
  assert.equal((await app.request('/api/admin/data')).status,401);
 }finally{app.sqlite.close();}
});
test('P1 rejects missing/oversized fields, invalid phone and inactive/missing services before persistence',async()=>{
 const app=await withService();try{
  for(const bad of [null,[],{...quote,nama:'  '},{...quote,nama:'a'.repeat(121)},{...quote,whatsapp:'abc1234567890'},{...quote,whatsapp:'123'},{...quote,deskripsi_kebutuhan:' '},{...quote,deskripsi_kebutuhan:'x'.repeat(6001)},{...quote,layanan_id:999},{...quote,website:'bot'},{...quote,perusahaan:'a'.repeat(241)}])assert.equal((await submitQuote(app,bad)).status,400);
  await app.request('/api/admin/layanan/1',{method:'PUT',cookie:app.cookie,data:{...service,aktif:false}});assert.equal((await submitQuote(app)).status,400);assert.equal(app.sqlite.prepare('SELECT count(*) n FROM permintaan_penawaran').get().n,0);
 }finally{app.sqlite.close();}
});
test('P1 optional quotation fields may be empty and do not require an account',async()=>{
 const app=await withService();try{const result=await submitQuote(app,{nama:'Tamu',whatsapp:'+62 838-6563-9264',layanan_id:1,deskripsi_kebutuhan:'Survei lahan'});assert.equal(result.status,201);const row=app.sqlite.prepare('SELECT * FROM permintaan_penawaran').get();assert.equal(row.perusahaan,'');assert.equal(row.lokasi_proyek,'');}finally{app.sqlite.close();}
});
test('P1 public writes enforce same-origin JSON and bounded request body',async()=>{
 const app=await withService();try{
  assert.equal((await submitQuote(app,quote,{origin:'https://attacker.test'})).status,403);
  assert.equal((await app.request('/api/public/penawaran',{method:'POST',bytes:'plain'})).status,415);
  assert.equal((await submitQuote(app,{...quote,deskripsi_kebutuhan:'x'.repeat(17000)})).status,413);
  assert.equal(app.sqlite.prepare('SELECT count(*) n FROM permintaan_penawaran').get().n,0);
 }finally{app.sqlite.close();}
});
test('P1 limits repeated quotation submissions within the Worker isolate',async()=>{
 const app=await withService();try{const options={headers:{'CF-Connecting-IP':'192.0.2.50'}};for(let i=0;i<5;i++)assert.equal((await submitQuote(app,quote,options)).status,201);assert.equal((await submitQuote(app,quote,options)).status,429);assert.equal(app.sqlite.prepare('SELECT count(*) n FROM permintaan_penawaran').get().n,5);}finally{app.sqlite.close();}
});
test('P1 inquiry inbox protects private fields and permits only status changes',async()=>{
 const app=await withService();try{
  await submitQuote(app);for(const method of ['PUT','DELETE'])assert.equal((await app.request('/api/admin/penawaran/1',{method,data:{status:'selesai'}})).status,401);
  const all=await (await app.request('/api/admin/data',{cookie:app.cookie})).json();assert.equal(all.penawaran[0].nama,quote.nama);assert.equal(all.penawaran[0].layanan_nama,service.nama);
  for(const status of ['diproses','selesai','baru']){const r=await app.request('/api/admin/penawaran/1',{method:'PUT',cookie:app.cookie,data:{status,nama:'tampered'}});assert.equal(r.status,200);assert.equal((await r.json()).record.status,status);}
  assert.equal(app.sqlite.prepare('SELECT nama FROM permintaan_penawaran').get().nama,quote.nama);
  assert.equal((await app.request('/api/admin/penawaran/1',{method:'PUT',cookie:app.cookie,data:{status:'arsip'}})).status,400);
  assert.equal((await app.request('/api/admin/penawaran/999',{method:'DELETE',cookie:app.cookie})).status,404);
  assert.equal((await app.request('/api/admin/layanan/1',{method:'DELETE',cookie:app.cookie})).status,409);
  assert.equal((await app.request('/api/admin/penawaran/1',{method:'DELETE',cookie:app.cookie})).status,200);
  assert.equal((await app.request('/api/admin/layanan/1',{method:'DELETE',cookie:app.cookie})).status,200);
 }finally{app.sqlite.close();}
});
test('P1 sitemap includes only published projects and current pages.dev domain',async()=>{
 const app=await withService();try{
  await app.request('/api/admin/proyek',{method:'POST',cookie:app.cookie,data:{...project,layanan_id:1}});await app.request('/api/admin/proyek',{method:'POST',cookie:app.cookie,data:{...project,layanan_id:1,aktif:false}});
  const res=await app.request('/sitemap.xml');assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/application\/xml/);const xml=await res.text();assert.match(xml,/detail-proyek\?id=1/);assert.ok(!xml.includes('?id=2'));assert.ok(!xml.includes('.com'));assert.ok(!xml.includes('/admin'));
  await app.request('/api/admin/layanan/1',{method:'PUT',cookie:app.cookie,data:{...service,aktif:false}});assert.ok(!(await (await app.request('/sitemap.xml')).text()).includes('detail-proyek'));
 }finally{app.sqlite.close();}
});

test('P1 project metadata is rendered on the server for link previews and indexed detail URLs',async()=>{
 const app=await withService();try{
  app.env.ASSETS.fetch=async()=>new Response(fs.readFileSync(new URL('../detail-proyek.html',import.meta.url),'utf8'),{headers:{'Content-Type':'text/html'}});
  await app.request('/api/admin/proyek',{method:'POST',cookie:app.cookie,data:{...project,nama:'Struktur <script>alert(1)</script>',deskripsi:'Lingkup "uji" & dokumentasi',layanan_id:1,foto:[{path:'/assets/images/i07.webp'}]}});
  let response=await app.request('/detail-proyek?id=1');assert.equal(response.status,200);const html=await response.text();assert.match(html,/<title>Struktur &lt;script&gt;/);assert.ok(!html.includes('<script>alert(1)</script>'));assert.ok(html.includes('content="Lingkup &quot;uji&quot; &amp; dokumentasi"'));assert.ok(html.includes('href="https://karyawijayaperkasa.pages.dev/detail-proyek?id=1"'));assert.ok(html.includes('content="https://karyawijayaperkasa.pages.dev/assets/images/i07.webp"'));
  response=await app.request('/detail-proyek?id=999');assert.equal(response.status,404);assert.equal(response.headers.get('X-Robots-Tag'),'noindex,follow');
  await app.request('/api/admin/proyek/1',{method:'PUT',cookie:app.cookie,data:{...project,layanan_id:1,aktif:false}});assert.equal((await app.request('/detail-proyek?id=1')).status,404);
 }finally{app.sqlite.close();}
});

test('session verification rejects alternate base64url padding bits of an otherwise identical signature',async()=>{
 const app=await initialized();const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
 const [payload,signature]=app.cookie.split('.'),last=alphabet.indexOf(signature.at(-1));
 assert.equal(last%4,0);const alternate=signature.slice(0,-1)+alphabet[last+1];
 assert.deepEqual(Buffer.from(signature,'base64url'),Buffer.from(alternate,'base64url'));
 assert.equal((await app.request('/api/admin/data',{cookie:payload+'.'+alternate})).status,401);
 assert.equal((await app.request('/api/admin/data',{cookie:app.cookie})).status,200);
});
