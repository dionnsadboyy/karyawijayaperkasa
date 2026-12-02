/* Temporary preview adapter. Replace this adapter with authenticated API calls later.
   Empty by default. No credentials, database requests, or public-site writes. */
(function(){
 'use strict';
 const KEY='kwp-admin-preview-v1';
 const empty=()=>({layanan:[],proyek:[]});
 let cached=empty();
 let available=true;
 try{const value=JSON.parse(sessionStorage.getItem(KEY)||'null');if(value&&Array.isArray(value.layanan)&&Array.isArray(value.proyek))cached=value;}catch{available=false;}
 const copy=value=>JSON.parse(JSON.stringify(value));
 function commit(next){
  if(!available)throw new Error('Penyimpanan sementara tidak tersedia. Buka lewat server lokal dan izinkan penyimpanan browser.');
  try{sessionStorage.setItem(KEY,JSON.stringify(next));cached=next;}catch{throw new Error('Penyimpanan tab penuh. Kurangi jumlah foto atau pilih gambar yang lebih kecil. Data sebelumnya tetap aman.');}
 }
 function requireKind(kind){if(!['layanan','proyek'].includes(kind))throw new Error('Jenis data tidak dikenal.');}
 function list(kind){requireKind(kind);return copy(cached[kind]);}
 function get(kind,id){return list(kind).find(row=>row.id===id)||null;}
 function save(kind,data){
  requireKind(kind);const next=copy(cached);const record=copy(data);
  if(!record.nama?.trim())throw new Error('Nama wajib diisi.');
  if(kind==='layanan'&&!record.judul?.trim())throw new Error('Judul utama wajib diisi.');
  if(kind==='proyek'&&!next.layanan.some(s=>s.id===record.layanan_id))throw new Error('Pilih kategori layanan yang tersedia.');
  if(record.id){const index=next[kind].findIndex(r=>r.id===record.id);if(index<0)throw new Error('Data tidak ditemukan.');next[kind][index]=record;}
  else{record.id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);next[kind].push(record);}
  commit(next);return copy(record);
 }
 function remove(kind,id){
  requireKind(kind);if(!cached[kind].some(r=>r.id===id))throw new Error('Data tidak ditemukan.');
  if(kind==='layanan'&&cached.proyek.some(p=>p.layanan_id===id))throw new Error('Layanan masih memiliki proyek. Pindahkan atau hapus proyek terkait terlebih dahulu, atau nonaktifkan layanannya.');
  const next=copy(cached);next[kind]=next[kind].filter(r=>r.id!==id);commit(next);
 }
 window.KWPAdminStore=Object.freeze({list,get,save,remove,available:()=>available});
})();
