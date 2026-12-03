/* KWP Pages: authenticated admin, D1 CMS and quotation inbox, optional R2 media.
   Secrets belong to Cloudflare environment settings, never this repository. */
const COOKIE='__Host-kwp_session';
const SESSION_SECONDS=8*60*60;
const MAX_JSON=1900000;
const INLINE_PHOTO_LIMIT=1800000;
const encoder=new TextEncoder();
const attempts=new Map();
const inquiries=new Map(); // Best-effort per-isolate limit. Not a distributed anti-spam service.
class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
function json(value,status=200,headers={}){return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});}
function fail(status,message){throw new HttpError(status,message);}
const htmlEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const b64=bytes=>btoa(String.fromCharCode(...bytes));
const unb64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
const url64=bytes=>b64(bytes).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const from64=value=>unb64(value.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-value.length%4)%4));
const equal=(a,b)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;};
function db(env){if(!env.DB)fail(503,'Database belum terhubung ke website.');return env.DB;}
async function rows(env,sql,...args){return (await db(env).prepare(sql).bind(...args).all()).results;}
async function one(env,sql,...args){return db(env).prepare(sql).bind(...args).first();}
function id(value){const n=Number(value);if(!Number.isSafeInteger(n)||n<1)fail(400,'ID data tidak valid.');return n;}
function text(value,label,max=240,required=false){if(typeof value!=='string')value='';value=value.trim();if((required&&!value)||value.length>max)fail(400,`${label} ${!value?'wajib diisi.':`maksimal ${max} karakter.`}`);return value;}
async function readBytes(request,max){
 if(Number(request.headers.get('content-length')||0)>max)fail(413,'Ukuran data terlalu besar.');
 if(!request.body)return new Uint8Array();const reader=request.body.getReader();let size=0;const chunks=[];
 while(true){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>max){await reader.cancel();fail(413,'Ukuran data terlalu besar.');}chunks.push(next.value);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
async function body(request,max=MAX_JSON){if(!(request.headers.get('content-type')||'').startsWith('application/json'))fail(415,'Gunakan format JSON.');try{return JSON.parse(new TextDecoder().decode(await readBytes(request,max)));}catch(e){if(e instanceof HttpError)throw e;fail(400,'Format data tidak valid.');}}
function sameOrigin(request){const origin=request.headers.get('Origin');if(origin!==new URL(request.url).origin)fail(403,'Permintaan harus berasal dari website ini.');const site=request.headers.get('Sec-Fetch-Site');if(site&&site!=='same-origin'&&site!=='none')fail(403,'Permintaan lintas website ditolak.');}
function authConfig(env){if(typeof env.SESSION_SECRET!=='string'||env.SESSION_SECRET.length<32)fail(503,'Konfigurasi login belum selesai.');}
async function digest(value){return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)));}
async function hmac(secret,value){const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(value)));}
async function hashPassword(password,salt=crypto.getRandomValues(new Uint8Array(16)),iterations=100000){const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);const value=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations,hash:'SHA-256'},key,256);return `pbkdf2-sha256$${iterations}$${b64(salt)}$${b64(new Uint8Array(value))}`;}
async function verifyPassword(password,encoded){try{const [scheme,it,salt,hash]=encoded.split('$');if(scheme!=='pbkdf2-sha256'||Number(it)!==100000)return false;const actual=await hashPassword(password,unb64(salt),Number(it));return equal(encoder.encode(actual.split('$')[3]),encoder.encode(hash));}catch{return false;}}
async function sessionCookie(env,user){authConfig(env);const now=Math.floor(Date.now()/1000);const payload=url64(encoder.encode(JSON.stringify({sub:user.id,iat:now,exp:now+SESSION_SECONDS,v:url64(await digest(user.password_hash)),nonce:crypto.randomUUID()})));const signature=url64(await hmac(env.SESSION_SECRET,payload));return `${COOKIE}=${payload}.${signature}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`;}
const clearCookie=()=>`${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
async function currentUser(request,env){
 if(!env.DB||!env.SESSION_SECRET)return null;
 try{const token=(request.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);if(!token)return null;
  const pieces=token.split('.');if(pieces.length!==2||pieces[0].length>1000)return null;const [payload,signature]=pieces;
  if(!equal(await hmac(env.SESSION_SECRET,payload),from64(signature)))return null;
  const claims=JSON.parse(new TextDecoder().decode(from64(payload)));const now=Math.floor(Date.now()/1000);
  if(!Number.isSafeInteger(claims.sub)||!Number.isInteger(claims.exp)||!Number.isInteger(claims.iat)||claims.exp<=now||claims.iat>now+30||claims.exp<=claims.iat||claims.exp-claims.iat>SESSION_SECONDS)return null;
  const user=await one(env,'SELECT id,nama,email,password_hash FROM users WHERE id=?',claims.sub);
  if(!user||claims.v!==url64(await digest(user.password_hash)))return null;return user;
 }catch{return null;}
}
async function requireUser(request,env){const user=await currentUser(request,env);if(!user)fail(401,'Sesi berakhir. Silakan masuk kembali.');return user;}
function throttle(request,email){
 const now=Date.now();if(attempts.size>2000)for(const [key,item] of attempts)if(item.until<now)attempts.delete(key);
 const key=`${request.headers.get('CF-Connecting-IP')||'local'}:${email.toLowerCase()}`;const entry=attempts.get(key);
 if(entry&&entry.until>now){if(entry.count>=8)fail(429,'Terlalu banyak percobaan. Coba lagi dalam 15 menit.');entry.count++;}
 else attempts.set(key,{count:1,until:now+15*60000});
 return key;
}
const icons=new Set(['layers','map','ruler','building','helmet','file','shield','zap','tool','scan-line','box','drafting-compass','file-check-2','building-2','route','hammer','panels-top-left','trees','paint-roller','key-round','network','pipette','wind','clipboard-check','hard-hat','chart-no-axes-combined','shield-check']);
function imageType(bytes){if(bytes.length>12&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';if(bytes.length>8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';if(bytes.length>12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'image/webp';return null;}
function validatePath(path){
 if(typeof path!=='string')fail(400,'Alamat foto tidak valid.');
 if(/^\/assets\/images\/[a-zA-Z0-9_.-]+\.(webp|png|jpg|jpeg)$/.test(path)||/^\/api\/media\/[a-f0-9-]+\.(webp|png|jpg)$/.test(path))return path;
 if(path.length<INLINE_PHOTO_LIMIT&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(path)){try{const bytes=unb64(path.split(',')[1]);if(imageType(bytes)===path.slice(5,path.indexOf(';')))return path;}catch{}}
 fail(400,'Foto harus berasal dari unggahan gambar website ini.');
}
function cleanPhotos(value){if(!Array.isArray(value)||value.length>12)fail(400,'Maksimal 12 foto per data.');const photos=value.map(p=>({path:validatePath(p.path),caption:text(p.caption||'','Keterangan foto'),nama:text(p.nama||'','Nama file')}));if(encoder.encode(JSON.stringify(photos)).length>INLINE_PHOTO_LIMIT)fail(413,'Gabungan foto terlalu besar. Kurangi foto atau perkecil ukuran gambar.');return photos;}
function cleanRecord(kind,data){
 const result={nama:text(data.nama,'Nama',240,true),deskripsi:text(data.deskripsi,'Deskripsi',6000),foto:cleanPhotos(data.foto||[]),aktif:data.aktif===true||data.aktif===1?1:0};
 if(kind==='layanan'){
  result.status_legal=data.status_legal===undefined?'menunggu izin':data.status_legal;
  if(!['legal','menunggu izin'].includes(result.status_legal))fail(400,'Status perizinan harus legal atau menunggu izin.');
  result.judul=text(data.judul,'Judul utama',240,true);result.urutan=Number(data.urutan);if(!Number.isInteger(result.urutan)||result.urutan<1||result.urutan>999)fail(400,'Urutan kategori harus 1 sampai 999.');
  if(!Array.isArray(data.rincian)||data.rincian.length>40)fail(400,'Maksimal 40 rincian layanan.');
  result.rincian=data.rincian.map(r=>({icon:icons.has(r.icon)?r.icon:'layers',judul:text(r.judul,'Judul rincian',240,true),deskripsi:text(r.deskripsi,'Penjelasan rincian',3000)}));
 }else{result.layanan_id=id(data.layanan_id);for(const key of ['lokasi','klien','periode'])result[key]=text(data[key],key,240);result.peran_kwp=text(data.peran_kwp,'Peran KWP',6000);}
 if(encoder.encode(JSON.stringify(result)).length>MAX_JSON)fail(413,'Ukuran keseluruhan data terlalu besar. Kurangi foto atau rincian.');
 return result;
}
function parseRow(row){const result={...row,id:String(row.id),aktif:Boolean(row.aktif),foto:JSON.parse(row.foto||'[]')};if('rincian'in row){result.rincian=JSON.parse(row.rincian||'[]');result.status_legal=row.status_legal==='legal'?'legal':'menunggu izin';}if('layanan_id'in row)result.layanan_id=String(row.layanan_id);return result;}
async function getContent(env,publicOnly=false){
 const services=await rows(env,`SELECT * FROM layanan${publicOnly?' WHERE aktif=1':''} ORDER BY urutan,id`);
 const projects=await rows(env,publicOnly?'SELECT p.* FROM proyek p JOIN layanan l ON l.id=p.layanan_id WHERE p.aktif=1 AND l.aktif=1 ORDER BY p.id DESC':'SELECT * FROM proyek ORDER BY id');
 return {layanan:services.map(parseRow),proyek:projects.map(parseRow)};
}
function parseInquiry(row){return {...row,id:String(row.id),layanan_id:String(row.layanan_id)};}
async function inquiryList(env){return (await rows(env,'SELECT p.*,l.nama AS layanan_nama FROM permintaan_penawaran p JOIN layanan l ON l.id=p.layanan_id ORDER BY p.id DESC')).map(parseInquiry);}
function inquiryThrottle(request){
 const now=Date.now(),key=request.headers.get('CF-Connecting-IP')||'local';
 for(const [ip,entry] of inquiries)if(entry.until<=now)inquiries.delete(ip);
 const entry=inquiries.get(key);
 if(entry&&entry.count>=5)fail(429,'Batas pengiriman tercapai. Coba lagi dalam 15 menit atau hubungi WhatsApp KWP.');
 if(!entry&&inquiries.size>=10000)fail(429,'Pengiriman sedang sibuk. Silakan coba kembali.');
 inquiries.set(key,entry?{...entry,count:entry.count+1}:{count:1,until:now+15*60000});
}
async function cleanupPhotos(env,photos){
 if(!env.MEDIA)return;
 try{const used=await rows(env,'SELECT foto FROM layanan UNION ALL SELECT foto FROM proyek');const paths=new Set(used.flatMap(row=>JSON.parse(row.foto||'[]').map(f=>f.path)));
  for(const photo of photos){if(/^\/api\/media\/[a-f0-9-]+\.(webp|png|jpg)$/.test(photo.path)&&!paths.has(photo.path))await env.MEDIA.delete(photo.path.split('/').pop());}
 }catch{/* Keep unreferenced media if cleanup fails rather than failing a saved record. */}
}
async function projectPage(request,env,url){
 const response=await env.ASSETS.fetch(request);
 if(!response.ok||!env.DB)return response;
 const requested=url.searchParams.get('id');
 // Old text aliases still resolve in the client. New links use the persisted numeric ID.
 if(url.searchParams.has('layanan')||(requested&&!/^\d+$/.test(requested)))return response;
 const record=await one(env,'SELECT p.id,p.nama,p.deskripsi,json_extract(p.foto,\'$[0].path\') AS cover FROM proyek p JOIN layanan l ON l.id=p.layanan_id WHERE p.aktif=1 AND l.aktif=1'+(requested?' AND p.id=?':' ORDER BY p.id DESC LIMIT 1'),...(requested?[id(requested)]:[]));
 let source=await response.text();const headers=new Headers(response.headers);headers.set('Cache-Control','no-cache');for(const name of ['content-length','etag','last-modified','content-encoding'])headers.delete(name);
 if(!record){headers.set('X-Robots-Tag','noindex,follow');return new Response(source,{status:404,headers});}
 const title=htmlEscape(record.nama+' | PT. Karya Wijaya Perkasa'),description=htmlEscape((record.deskripsi||'Dokumentasi pekerjaan PT. Karya Wijaya Perkasa.').slice(0,180)),canonical='https://karyawijayaperkasa.pages.dev/detail-proyek?id='+record.id;
 source=source.replace(/<title>[^<]*<\/title>/,()=>'<title>'+title+'</title>').replace(/<meta name="description" content="[^"]*">/,()=>'<meta name="description" content="'+description+'">').replace(/<link rel="canonical" href="[^"]*">/,()=>'<link rel="canonical" href="'+canonical+'">');
 for(const [name,value] of [['title',title],['description',description],['url',canonical]])source=source.replace(new RegExp('<meta property="og:'+name+'" content="[^"]*">'),()=>'<meta property="og:'+name+'" content="'+value+'">');
 if(typeof record.cover==='string'&&/^\/assets\/images\/[\w.-]+\.(webp|png|jpg|jpeg)$/.test(record.cover))source=source.replace(/<meta property="og:image" content="[^"]*">/,()=>'<meta property="og:image" content="https://karyawijayaperkasa.pages.dev'+record.cover+'">');
 return new Response(source,{status:200,headers});
}
async function api(request,env,ctx,url){
 const path=url.pathname.replace(/\/$/,'');const method=request.method;
 if(!['GET','HEAD'].includes(method))sameOrigin(request);
 if(path==='/api/status'&&method==='GET'){
  const count=await one(env,'SELECT COUNT(*) AS count FROM users');return json({database:true,initialized:count.count>0,setupEnabled:count.count===0&&Boolean(env.SETUP_TOKEN)&&Boolean(env.SESSION_SECRET),media:env.MEDIA?'r2':'d1',inlinePhotoLimit:INLINE_PHOTO_LIMIT});
 }
 if(path==='/api/bootstrap/import'&&method==='POST'){
  authConfig(env);const payload=await body(request);
  if(!env.SETUP_TOKEN||!equal(await digest(String(payload.setupKey||'')),await digest(env.SETUP_TOKEN)))fail(403,'Kode penyiapan tidak valid.');
  const existingUsers=await one(env,'SELECT COUNT(*) AS count FROM users');if(existingUsers.count)fail(409,'Impor penyiapan sudah ditutup setelah akun admin dibuat.');
  const kind=payload.kind;if(!['layanan','proyek'].includes(kind))fail(400,'Jenis data tidak dikenal.');
  if(!payload.record||typeof payload.record!=='object')fail(400,'Data impor tidak valid.');const recordId=id(payload.record.id),data=cleanRecord(kind,payload.record);
  if(kind==='proyek'&&!await one(env,'SELECT id FROM layanan WHERE id=?',data.layanan_id))fail(400,'Impor layanan terkait terlebih dahulu.');
  const fields=kind==='layanan'?['nama','judul','deskripsi','rincian','foto','urutan','status_legal','aktif']:['layanan_id','nama','deskripsi','lokasi','klien','periode','peran_kwp','foto','aktif'];
  const values=fields.map(key=>['rincian','foto'].includes(key)?JSON.stringify(data[key]):data[key]);
  const result=await db(env).prepare(`INSERT INTO ${kind} (id,${fields.join(',')}) VALUES (?,${fields.map(()=>'?').join(',')}) ON CONFLICT(id) DO NOTHING`).bind(recordId,...values).run();
  const stored=await one(env,`SELECT * FROM ${kind} WHERE id=?`,recordId);
  if(JSON.stringify(cleanRecord(kind,parseRow(stored)))!==JSON.stringify(data))fail(409,'ID impor sudah berisi data berbeda. Data yang ada tidak ditimpa.');
  return json({id:String(recordId),kind,imported:result.meta.changes===1},result.meta.changes===1?201:200);
 }
 if(path==='/api/auth/setup'&&method==='POST'){
  authConfig(env);const data=await body(request,16000);
  if(!env.SETUP_TOKEN||!equal(await digest(String(data.setupKey||'')),await digest(env.SETUP_TOKEN)))fail(403,'Kode penyiapan tidak valid.');
  const existing=await one(env,'SELECT COUNT(*) AS count FROM users');if(existing.count)fail(409,'Akun admin sudah dibuat. Silakan masuk.');
  const nama=text(data.nama,'Nama admin',120,true),email=text(data.email,'Email',254,true).toLowerCase(),password=String(data.password||'');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Format email tidak valid.');if(password.length<14||password.length>128)fail(400,'Gunakan kata sandi 14 sampai 128 karakter.');
  const passwordHash=await hashPassword(password);const result=await db(env).prepare('INSERT INTO users(nama,email,password_hash) SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM users)').bind(nama,email,passwordHash).run();
  if(result.meta.changes!==1)fail(409,'Akun admin sudah dibuat. Silakan masuk.');const user=await one(env,'SELECT * FROM users WHERE email=?',email);
  return json({ok:true,user:{id:String(user.id),nama:user.nama,email:user.email}},201,{'Set-Cookie':await sessionCookie(env,user)});
 }
 if(path==='/api/auth/login'&&method==='POST'){
  authConfig(env);const data=await body(request,16000),email=text(data.email,'Email',254,true).toLowerCase(),password=String(data.password||'');if(password.length>128)fail(400,'Kata sandi terlalu panjang.');const key=throttle(request,email);
  const user=await one(env,'SELECT id,nama,email,password_hash FROM users WHERE email=?',email);
  const valid=await verifyPassword(password,user?.password_hash||'pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=');
  if(!user||!valid)fail(401,'Email atau kata sandi tidak sesuai.');attempts.delete(key);
  return json({ok:true,user:{id:String(user.id),nama:user.nama,email:user.email}},200,{'Set-Cookie':await sessionCookie(env,user)});
 }
 if(path==='/api/auth/logout'&&method==='POST')return json({ok:true},200,{'Set-Cookie':clearCookie()});
 if(path==='/api/public/content'&&method==='GET'){
  const content=await getContent(env,true);const count=await one(env,'SELECT (SELECT COUNT(*) FROM layanan)+(SELECT COUNT(*) FROM users) AS count');return json({...content,configured:count.count>0});
 }
 if(path==='/api/public/penawaran'&&method==='POST'){
  const input=await body(request,16000);
  if(!input||typeof input!=='object'||Array.isArray(input))fail(400,'Format formulir tidak valid.');
  if(input.website)fail(400,'Formulir tidak dapat dikirim.');
  const nama=text(input.nama,'Nama',120,true),perusahaan=text(input.perusahaan,'Perusahaan',240),lokasi=text(input.lokasi_proyek,'Lokasi proyek',240),kebutuhan=text(input.deskripsi_kebutuhan,'Deskripsi kebutuhan',6000,true),serviceId=id(input.layanan_id);
  let phone=text(input.whatsapp,'WhatsApp',30,true);
  if(!/^\+?[\d\s().-]+$/.test(phone))fail(400,'Nomor WhatsApp tidak valid.');
  phone=phone.replace(/\D/g,'');if(phone.startsWith('0'))phone='62'+phone.slice(1);
  if(!/^\d{10,15}$/.test(phone))fail(400,'Gunakan nomor WhatsApp 10 sampai 15 digit.');
  if(!await one(env,'SELECT id FROM layanan WHERE id=? AND aktif=1',serviceId))fail(400,'Kategori layanan tidak tersedia. Muat ulang pilihan layanan.');
  inquiryThrottle(request);
  const result=await db(env).prepare("INSERT INTO permintaan_penawaran(nama,perusahaan,whatsapp,layanan_id,lokasi_proyek,deskripsi_kebutuhan) VALUES (?,?,?,?,?,?)").bind(nama,perusahaan,phone,serviceId,lokasi,kebutuhan).run();
  return json({ok:true,id:String(result.meta.last_row_id)},201);
 }
 if(path.startsWith('/api/media/')&&method==='GET'){
  if(!env.MEDIA)fail(404,'Foto tidak ditemukan.');const key=path.split('/').pop();if(!/^[a-f0-9-]+\.(webp|png|jpg)$/.test(key))fail(404,'Foto tidak ditemukan.');const object=await env.MEDIA.get(key);if(!object)fail(404,'Foto tidak ditemukan.');return new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'application/octet-stream','Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'}});
 }
 const user=await requireUser(request,env);
 if(path==='/api/admin/data'&&method==='GET')return json({...await getContent(env),penawaran:await inquiryList(env),user:{id:String(user.id),nama:user.nama,email:user.email},media:env.MEDIA?'r2':'d1'});
 const inquiry=path.match(/^\/api\/admin\/penawaran\/(\d+)$/);
 if(inquiry){
  const recordId=id(inquiry[1]),previous=await one(env,'SELECT id FROM permintaan_penawaran WHERE id=?',recordId);
  if(!previous)fail(404,'Permintaan penawaran tidak ditemukan.');
  if(method==='PUT'){
   const input=await body(request,1000);
   if(!['baru','diproses','selesai'].includes(input?.status))fail(400,'Pilih status baru, diproses, atau selesai.');
   await db(env).prepare('UPDATE permintaan_penawaran SET status=? WHERE id=?').bind(input.status,recordId).run();
   const row=await one(env,'SELECT p.*,l.nama AS layanan_nama FROM permintaan_penawaran p JOIN layanan l ON l.id=p.layanan_id WHERE p.id=?',recordId);return json({record:parseInquiry(row)});
  }
  if(method==='DELETE'){await db(env).prepare('DELETE FROM permintaan_penawaran WHERE id=?').bind(recordId).run();return json({ok:true});}
  fail(405,'Metode tidak didukung.');
 }
 if(path==='/api/admin/upload'&&method==='POST'){
  const bytes=await readBytes(request,8*1024*1024);const type=imageType(bytes);if(!type||request.headers.get('Content-Type')!==type)fail(415,'Pilih gambar JPG, PNG, atau WebP yang valid.');
  if(env.MEDIA){const extension=type==='image/jpeg'?'jpg':type.split('/')[1];const key=`${crypto.randomUUID()}.${extension}`;await env.MEDIA.put(key,bytes,{httpMetadata:{contentType:type}});return json({path:`/api/media/${key}`},201);}
  if(bytes.length>Math.floor(INLINE_PHOTO_LIMIT*.72))fail(413,'Foto terlalu besar. Perkecil gambar sebelum disimpan.');
  let value='';for(let i=0;i<bytes.length;i+=8192)value+=String.fromCharCode(...bytes.slice(i,i+8192));return json({path:`data:${type};base64,${btoa(value)}`},201);
 }
 const match=path.match(/^\/api\/admin\/(layanan|proyek)(?:\/(\d+))?$/);if(!match)fail(404,'Halaman API tidak ditemukan.');
 const kind=match[1],recordId=match[2]?id(match[2]):null;
 if(method==='POST'&&!recordId||method==='PUT'&&recordId){
  const payload=await body(request);
  const previous=recordId?await one(env,`SELECT * FROM ${kind} WHERE id=?`,recordId):null;if(recordId&&!previous)fail(404,'Data tidak ditemukan.');
  if(kind==='layanan'&&previous&&payload.status_legal===undefined)payload.status_legal=previous.status_legal??'menunggu izin';
  const data=cleanRecord(kind,payload);
  if(kind==='proyek'&&!await one(env,'SELECT id FROM layanan WHERE id=?',data.layanan_id))fail(400,'Kategori layanan tidak ditemukan.');
  const fields=kind==='layanan'?['nama','judul','deskripsi','rincian','foto','urutan','status_legal','aktif']:['layanan_id','nama','deskripsi','lokasi','klien','periode','peran_kwp','foto','aktif'];
  const values=fields.map(key=>['rincian','foto'].includes(key)?JSON.stringify(data[key]):data[key]);
  let result;
  if(recordId)result=await db(env).prepare(`UPDATE ${kind} SET ${fields.map(key=>`${key}=?`).join(',')} WHERE id=?`).bind(...values,recordId).run();
  else result=await db(env).prepare(`INSERT INTO ${kind} (${fields.join(',')}) VALUES (${fields.map(()=>'?').join(',')})`).bind(...values).run();
  const row=await one(env,`SELECT * FROM ${kind} WHERE id=?`,recordId||result.meta.last_row_id);if(previous)ctx.waitUntil(cleanupPhotos(env,JSON.parse(previous.foto||'[]')));return json({record:parseRow(row)},recordId?200:201);
 }
 if(method==='DELETE'&&recordId){
  const previous=await one(env,`SELECT * FROM ${kind} WHERE id=?`,recordId);if(!previous)fail(404,'Data tidak ditemukan.');
  if(kind==='layanan'&&await one(env,'SELECT id FROM proyek WHERE layanan_id=? LIMIT 1',recordId))fail(409,'Layanan masih memiliki proyek. Pindahkan atau hapus proyek terkait, atau nonaktifkan layanan.');
  if(kind==='layanan'&&await one(env,'SELECT id FROM permintaan_penawaran WHERE layanan_id=? LIMIT 1',recordId))fail(409,'Layanan memiliki permintaan penawaran. Nonaktifkan layanan untuk menyimpan riwayatnya.');
  try{await db(env).prepare(`DELETE FROM ${kind} WHERE id=?`).bind(recordId).run();}catch(e){if(String(e).includes('FOREIGN KEY'))fail(409,'Layanan masih memiliki proyek.');throw e;}
  ctx.waitUntil(cleanupPhotos(env,JSON.parse(previous.foto||'[]')));return json({ok:true});
 }
 fail(405,'Metode tidak didukung.');
}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  try{
   if(url.pathname.startsWith('/api/'))return await api(request,env,ctx,url);
   if(url.pathname==='/sitemap.xml'){
    const projects=await rows(env,'SELECT p.id FROM proyek p JOIN layanan l ON l.id=p.layanan_id WHERE p.aktif=1 AND l.aktif=1 ORDER BY p.id');
    const base='https://karyawijayaperkasa.pages.dev',paths=['/','/layanan',...projects.map(p=>'/detail-proyek?id='+p.id)];
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>'<url><loc>'+base+path+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public,max-age=300'}});
   }
   if(request.method==='GET'&&/^\/detail-proyek(?:\.html)?\/?$/.test(url.pathname))return await projectPage(request,env,url);
   if(/^\/(database|tests|quality-check)\//.test(url.pathname)||url.pathname.endsWith('.sql')||url.pathname.endsWith('.py')||url.pathname.endsWith('.bat'))return new Response('Not found',{status:404});
   const admin=url.pathname==='/admin'||url.pathname.startsWith('/admin/');
   if(admin&&!/^\/admin\/(?:login(?:\.html)?\/?$|setup(?:\.html)?\/?$|assets\/)/.test(url.pathname)){
    if(!await currentUser(request,env))return Response.redirect(new URL('/admin/login.html',url),303);
   }
   const response=await env.ASSETS.fetch(request);if(!admin)return response;
   const result=new Response(response.body,response);result.headers.set('Cache-Control','no-store');result.headers.set('X-Robots-Tag','noindex,nofollow');result.headers.set('X-Frame-Options','DENY');result.headers.set('Referrer-Policy','same-origin');result.headers.set('X-Content-Type-Options','nosniff');return result;
  }catch(error){if(error instanceof HttpError)return json({error:error.message},error.status);return json({error:'Layanan sedang tidak tersedia. Silakan coba kembali.'},503);}
 }
};
