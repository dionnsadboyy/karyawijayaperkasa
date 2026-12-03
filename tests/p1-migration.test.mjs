import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
test('P1 migration is idempotent on the exact table already created in live D1 and preserves all existing data',()=>{
 const db=new DatabaseSync(':memory:');try{
  db.exec(read('database/schema.sql').split('CREATE TABLE IF NOT EXISTS lowongan')[0]);db.exec("INSERT INTO users VALUES(7,'Admin uji','qa@example.invalid','existing-test-hash'); INSERT INTO layanan(id,nama,judul,status_legal) VALUES(3,'Layanan asli','Judul asli','legal'); INSERT INTO proyek(id,layanan_id,nama) VALUES(9,3,'Dokumentasi asli'); INSERT INTO permintaan_penawaran(id,nama,whatsapp,layanan_id,deskripsi_kebutuhan,status) VALUES(5,'Tamu','628123456789',3,'Permintaan asli','diproses');");
  const tables=['users','layanan','proyek','permintaan_penawaran'],before=tables.map(t=>db.prepare('SELECT * FROM '+t).all());
  db.exec(read('database/migrations/002_p1_permintaan_penawaran.sql'));db.exec(read('database/migrations/002_p1_permintaan_penawaran.sql'));
  assert.deepEqual(tables.map(t=>db.prepare('SELECT * FROM '+t).all()),before);assert.equal(db.prepare("SELECT count(*) n FROM sqlite_master WHERE type='table'").get().n,4);
  assert.deepEqual(db.prepare('PRAGMA table_info(permintaan_penawaran)').all().map(c=>c.name),['id','nama','perusahaan','whatsapp','layanan_id','lokasi_proyek','deskripsi_kebutuhan','status','dibuat_pada']);
  assert.throws(()=>db.exec('DELETE FROM layanan WHERE id=3'),/FOREIGN KEY/);
 }finally{db.close();}
});
