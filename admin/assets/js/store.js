/* Same-origin D1 API adapter. No credentials or CMS records in browser storage. */
(function(){
 'use strict';
 let cached={layanan:[],proyek:[],penawaran:[],user:null,media:'d1'};
 const copy=value=>JSON.parse(JSON.stringify(value));
 async function request(path,options={}){
  let response;
  try{response=await fetch(path,{credentials:'same-origin',cache:'no-store',...options});}catch{throw new Error('Koneksi ke server gagal. Periksa jaringan lalu coba kembali.');}
  let data;try{data=await response.json();}catch{throw new Error('Server belum menyediakan API admin. Periksa hasil deployment.');}
  if(!response.ok){const error=new Error(data.error||'Permintaan tidak dapat diproses.');error.status=response.status;throw error;}return data;
 }
 function list(kind){if(!['layanan','proyek','penawaran'].includes(kind))throw new Error('Jenis data tidak dikenal.');return copy(cached[kind]);}
 function get(kind,id){return list(kind).find(row=>row.id===String(id))||null;}
 async function refresh(){cached=await request('/api/admin/data');return copy(cached);}
 async function upload(photo){
  if(!photo.path?.startsWith('data:image/'))return photo;
  const blob=await (await fetch(photo.path)).blob();const result=await request('/api/admin/upload',{method:'POST',headers:{'Content-Type':blob.type},body:blob});return {...photo,path:result.path};
 }
 async function save(kind,data){
  if(!['layanan','proyek'].includes(kind))throw new Error('Jenis data tidak dikenal.');
  const record=copy(data);
  if(cached.media==='d1'&&new TextEncoder().encode(JSON.stringify(record.foto||[])).length>1800000)throw new Error('Gabungan foto terlalu besar. Kurangi jumlah foto atau perkecil gambar.');
  record.foto=await Promise.all((record.foto||[]).map(upload));
  const result=await request(`/api/admin/${kind}${record.id?'/'+encodeURIComponent(record.id):''}`,{method:record.id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)});
  const index=cached[kind].findIndex(row=>row.id===result.record.id);if(index<0)cached[kind].push(result.record);else cached[kind][index]=result.record;return copy(result.record);
 }
 async function remove(kind,id){if(!['layanan','proyek','penawaran'].includes(kind))throw new Error('Jenis data tidak dikenal.');await request(`/api/admin/${kind}/${encodeURIComponent(id)}`,{method:'DELETE'});cached[kind]=cached[kind].filter(row=>row.id!==String(id));}
 async function setInquiryStatus(id,status){
  const result=await request('/api/admin/penawaran/'+encodeURIComponent(id),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});
  const index=cached.penawaran.findIndex(row=>row.id===String(id));if(index>=0)cached.penawaran[index]=result.record;return copy(result.record);
 }
 window.KWPAdminStore=Object.freeze({request,list,get,save,remove,setInquiryStatus,refresh,available:()=>true,user:()=>copy(cached.user),media:()=>cached.media});
})();
