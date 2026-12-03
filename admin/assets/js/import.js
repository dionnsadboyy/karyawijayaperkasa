/* One-time import of the approved website content and its existing photo bytes.
   Runs only with the private setup code, before the first admin account exists. */
(() => {
 'use strict';
 const placeholders=new Set(['Belum diisi','Belum dikonfirmasi','Data proyek belum dilengkapi']);
 const clean=value=>typeof value==='string'&&!placeholders.has(value.trim())?value.trim():'';
 const plain=value=>clean(value).replace(/<[^>]*>/g,'');
 async function defaultImageReader(imageId){
  if(!/^[a-zA-Z0-9_-]+$/.test(imageId))throw new Error('Nama aset foto tidak valid.');
  const response=await fetch(`/assets/images/${imageId}.webp`,{cache:'no-store'});
  if(!response.ok)throw new Error(`Foto ${imageId} belum dapat dimuat.`);
  const bytes=new Uint8Array(await response.arrayBuffer());let binary='';
  for(let offset=0;offset<bytes.length;offset+=8192)binary+=String.fromCharCode(...bytes.slice(offset,offset+8192));
  return `data:image/webp;base64,${btoa(binary)}`;
 }
 async function prepare(source,imageReader=defaultImageReader){
  if(!source||!Array.isArray(source.services)||!Array.isArray(source.projects))throw new Error('Sumber konten website belum tersedia.');
  const cache=new Map(),serviceIds=new Map(),records=[];
  const photo=async(imageId,caption='')=>{if(!cache.has(imageId))cache.set(imageId,imageReader(imageId));return {path:await cache.get(imageId),caption:clean(caption),nama:`${imageId}.webp`};};
  for(const [index,item] of source.services.entries()){
   const id=index+1;serviceIds.set(item.id,id);const foto=[];
   for(const imageId of item.photos||[])foto.push(await photo(imageId));
   records.push({kind:'layanan',record:{id,nama:clean(item.label),judul:clean(item.title),deskripsi:plain(item.support),rincian:(item.cards||[]).map(card=>({icon:card[0],judul:clean(card[1]),deskripsi:clean(card[2])})),foto,urutan:id,status_legal:'menunggu izin',aktif:true}});
  }
  for(const [index,item] of source.projects.entries()){
   const layananId=serviceIds.get(item.service);if(!layananId)throw new Error('Layanan untuk dokumentasi proyek tidak ditemukan.');const foto=[];
   for(const [imageId,caption] of item.photos||[])foto.push(await photo(imageId,caption));
   records.push({kind:'proyek',record:{id:index+1,layanan_id:layananId,nama:clean(item.name)||clean(item.title),deskripsi:clean(item.subtitle),lokasi:clean(item.location),klien:clean(item.client),periode:clean(item.date),peran_kwp:clean(item.role),foto,aktif:true}});
  }
  return records;
 }
 async function run(setupKey,onProgress=()=>{}){
  const records=await prepare(window.KWP_DATA);let done=0;onProgress({done,total:records.length});
  for(const payload of records){await window.KWPAdminStore.request('/api/bootstrap/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,setupKey})});onProgress({done:++done,total:records.length});}
  return {records:done};
 }
 window.KWPImportExisting=Object.freeze({prepare,run});
})();
