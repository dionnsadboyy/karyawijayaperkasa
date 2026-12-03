import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const schema=read('database/schema.sql');
const legacySchema=schema.split('CREATE TABLE IF NOT EXISTS permintaan_penawaran')[0].split('\n').filter(line=>!line.includes('status_legal TEXT')).join('\n');
const migration=read('database/migrations/001_p0_status_legal.sql');

test('P0 migration adds exactly one column and preserves accounts, projects, photos and IDs',()=>{
 const db=new DatabaseSync(':memory:');try{
  db.exec(legacySchema);const beforeColumns=db.prepare('PRAGMA table_info(layanan)').all().map(c=>c.name);
  db.prepare('INSERT INTO users(id,nama,email,password_hash) VALUES (?,?,?,?)').run(17,'QA account','qa@example.invalid','test-only-password-hash');
  const details=[{icon:'shield',judul:'Kepatuhan Penuh Standar K3 (HSE)',deskripsi:'Penjelasan asli',extra:'preserve'},{icon:'map',judul:'Judul yang sudah disesuaikan admin',deskripsi:'Data khusus'}];
  const custom=JSON.stringify([{icon:'map',judul:'K3 khusus proyek',deskripsi:'Jangan diubah'}]);
  const photos=JSON.stringify([{path:'/assets/images/i01.webp',caption:'Caption asli'}]);
  db.prepare('INSERT INTO layanan(id,nama,judul,rincian,foto,urutan,aktif) VALUES (?,?,?,?,?,?,?)').run(8,'Kategori asli','Judul asli',JSON.stringify(details),photos,2,0);
  db.prepare('INSERT INTO layanan(id,nama,judul,rincian,foto,urutan,aktif) VALUES (?,?,?,?,?,?,?)').run(13,'Kategori kedua','Judul kedua',custom,photos,5,1);
  db.prepare('INSERT INTO proyek(id,layanan_id,nama,lokasi,klien,periode,peran_kwp,foto,aktif) VALUES (?,?,?,?,?,?,?,?,?)').run(44,8,'Proyek asli','Lokasi asli','Klien asli','2026','Peran asli',photos,1);
  const users=db.prepare('SELECT * FROM users').all(),projects=db.prepare('SELECT * FROM proyek').all();
  db.exec(migration);
  const afterColumns=db.prepare('PRAGMA table_info(layanan)').all().map(c=>c.name);
  assert.deepEqual(afterColumns.filter(c=>!beforeColumns.includes(c)),['status_legal']);
  assert.deepEqual(db.prepare('SELECT * FROM users').all(),users);assert.deepEqual(db.prepare('SELECT * FROM proyek').all(),projects);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type='table'").get().n,3);
  const services=db.prepare('SELECT * FROM layanan ORDER BY id').all();
  assert.deepEqual(services.map(s=>s.status_legal),['menunggu izin','menunggu izin']);
  assert.equal(services[0].id,8);assert.equal(services[0].aktif,0);assert.equal(services[0].nama,'Kategori asli');assert.equal(services[0].foto,photos);
  const revised=JSON.parse(services[0].rincian);assert.equal(revised[0].judul,'Penerapan Standar K3 (HSE)');
  assert.deepEqual({...revised[0],judul:details[0].judul},details[0]);assert.deepEqual(revised[1],details[1]);assert.equal(services[1].rincian,custom);
  db.exec("INSERT INTO layanan(nama,judul) VALUES ('Baru','Baru')");assert.equal(db.prepare('SELECT status_legal FROM layanan ORDER BY id DESC LIMIT 1').get().status_legal,'menunggu izin');
  for(const value of ['belum diisi','','LEGAL'])assert.throws(()=>db.prepare('UPDATE layanan SET status_legal=? WHERE id=8').run(value),/CHECK/);
  assert.throws(()=>db.exec('DELETE FROM layanan WHERE id=8'),/FOREIGN KEY/);
 }finally{db.close();}
});
test('P0 migration rerun fails before changing any admin-set status',()=>{
 const db=new DatabaseSync(':memory:');try{
  db.exec(legacySchema);db.exec("INSERT INTO layanan(nama,judul) VALUES ('Kategori','Judul')");db.exec(migration);
  db.exec("UPDATE layanan SET status_legal='legal'");assert.throws(()=>db.exec(migration),/duplicate column/);
  assert.equal(db.prepare('SELECT status_legal FROM layanan').get().status_legal,'legal');
 }finally{db.close();}
});
