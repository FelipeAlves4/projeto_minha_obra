const {test, after} = require('node:test');
const assert = require('node:assert/strict');
const {DatabaseSync} = require('node:sqlite');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const build = fs.mkdtempSync(path.join(os.tmpdir(), 'minha-obra-backup-'));
execFileSync(process.execPath, [path.join(root,'node_modules/typescript/bin/tsc'), '--ignoreConfig', '--target','ES2022','--module','commonjs','--strict','--skipLibCheck','--outDir',build,path.join(root,'src/database/backup-core.ts')]);
const {snapshot,restoreEmpty} = require(path.join(build,'backup-core.js'));
const {parseBackup,countBackup} = require(path.join(build,'backup-types.js'));
after(()=>fs.rmSync(build,{recursive:true,force:true}));

function database() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  const source = fs.readFileSync(path.join(root,'src/database/profile.ts'),'utf8');
  const migrations = [...source.matchAll(/db\.execAsync\(\s*`([\s\S]*?)`\s*\)/g)].map(m=>m[1]);
  assert.equal(migrations.length,6);
  db.exec(migrations[0]);
  db.exec('ALTER TABLE local_profile ADD COLUMN protected INTEGER NOT NULL DEFAULT 0 CHECK (protected IN (0,1)); PRAGMA user_version=2;');
  for (const sql of migrations.slice(1)) db.exec(sql);
  const adapter = {
    getAllAsync: async (sql,...args)=>db.prepare(sql).all(...args),
    getFirstAsync: async (sql,...args)=>db.prepare(sql).get(...args)??null,
    runAsync: async (sql,...args)=>db.prepare(sql).run(...args),
  };
  const tx = async fn=>{
    db.exec('BEGIN');
    try { const result=await fn(adapter); db.exec('COMMIT'); return result; }
    catch(e){db.exec('ROLLBACK');throw e;}
  };
  return {db,tx,adapter};
}
function seed(db) {
  db.exec(`
INSERT INTO local_profile VALUES(1,'Origem',1);
INSERT INTO clients VALUES(1,'José','123');
INSERT INTO works VALUES(3,1,'Reforma','Rua A','active');
INSERT INTO purchases VALUES(4,3,'Cimento',12550,'2026-12-11','self',0);
INSERT INTO workers VALUES(7,'João',19999,1);
INSERT INTO shifts VALUES(9,7,3,'2026-12-11',1,19999);
INSERT INTO worker_payments VALUES(10,7,'2026-12-12',5000,'advance');
INSERT INTO service_entries VALUES(11,3,'Serviço',40000,'2026-12-11','charge',0);
INSERT INTO quotes VALUES(12,'José','Instalação','Origem','2026-12-11',15,'','[{"description":"Fio","kind":"material","quantity":2,"unit_cents":1200}]',2400,'sent');
`);
}
async function sample() {
  const src=database();
  try {seed(src.db); return await src.tx(snapshot);}
  finally {src.db.close();}
}
test('round trip all business tables and preserve destination profile',async ()=>{
  const backup=await sample();
  assert.equal(countBackup(backup),8);
  const dest=database();
  try {
    dest.db.exec("INSERT INTO local_profile VALUES(1,'Destino',0)");
    await dest.tx(db=>restoreEmpty(db,parseBackup(JSON.stringify(backup))));
    const restored=await dest.tx(snapshot);
    assert.deepEqual(JSON.parse(JSON.stringify(restored.tables)),JSON.parse(JSON.stringify(backup.tables)));
    assert.equal(dest.db.prepare('SELECT name FROM local_profile').get().name,'Destino');
    assert.equal(dest.db.prepare('SELECT protected FROM local_profile').get().protected,0);
  } finally {dest.db.close();}
});
test('refuse restoration in nonempty destination, even if only one record',async ()=>{
  const backup=await sample(), dest=database();
  try {
    dest.db.exec("INSERT INTO clients VALUES(99,'Existente','')");
    await assert.rejects(dest.tx(db=>restoreEmpty(db,backup)),/Já existem registros/);
    assert.equal(dest.db.prepare('SELECT name FROM clients').get().name,'Existente');
    assert.equal(dest.db.prepare('SELECT COUNT(*) n FROM works').get().n,0);
  } finally {dest.db.close();}
});
test('invalid data, quote totals, versions and broken foreign keys rejected',async ()=>{
  const copy=()=>structuredClone(original);
  const original=await sample();
  for (const modify of [
    b=>b.schema=8,
    b=>b.tables.works[0].client_id=999,
    b=>b.tables.quotes[0].total_cents=1,
    b=>b.tables.purchases[0].cents=0.5,
    b=>b.tables.shifts.push({...b.tables.shifts[0],id:999}),
    b=>b.tables.workers[0].active=7,
    b=>b.tables.clients.push({...b.tables.clients[0]}),
    b=>b.tables.clients[0].unknown='x',
  ]) {
    const b=copy();modify(b);assert.throws(()=>parseBackup(JSON.stringify(b)),/inválido/);
  }
  assert.throws(()=>parseBackup('not-json'),/inválido/);
});
test('rollback on failed insertion preserves empty database',async ()=>{
  const backup=await sample(),dest=database();
  try {
    dest.db.exec("CREATE TRIGGER fail_insert BEFORE INSERT ON purchases BEGIN SELECT RAISE(ABORT,'forced failure'); END");
    await assert.rejects(dest.tx(db=>restoreEmpty(db,backup)),/forced failure/);
    assert.equal(dest.db.prepare('SELECT COUNT(*) n FROM clients').get().n,0);
    assert.equal(dest.db.prepare('SELECT COUNT(*) n FROM works').get().n,0);
  } finally {dest.db.close();}
});
