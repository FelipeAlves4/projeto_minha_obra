const {test, after} = require('node:test');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const build = fs.mkdtempSync(path.join(os.tmpdir(), 'minha-obra-ux-'));
execFileSync(process.execPath, [path.join(root,'node_modules/typescript/bin/tsc'), '--ignoreConfig', '--target','ES2022','--module','commonjs','--strict','--skipLibCheck','--rootDir',path.join(root,'src'),'--outDir',build,
  path.join(root,'src/database/purchase-types.ts'),
  path.join(root,'src/utils/form.ts'),
  path.join(root,'src/services/backup-reminder-core.ts')]);
const {maskDate,yesterday,today,parseDate,displayDate} = require(path.join(build,'database/purchase-types.js'));
const {missingText,matchesSearch} = require(path.join(build,'utils/form.js'));
const {backupReminder} = require(path.join(build,'services/backup-reminder-core.js'));
after(()=>fs.rmSync(build,{recursive:true,force:true}));

test('maskDate inserts slashes while typing only digits', ()=>{
  assert.equal(maskDate('2'),'2');
  assert.equal(maskDate('241'),'24/1');
  assert.equal(maskDate('2412'),'24/12');
  assert.equal(maskDate('24122026'),'24/12/2026');
  assert.equal(maskDate('24/12/2026'),'24/12/2026');
  assert.equal(maskDate('241220269999'),'24/12/2026');
});
test('maskDate never leaves a trailing slash, so erasing works', ()=>{
  assert.equal(maskDate('24/'),'24');
  assert.equal(maskDate('24/12/'),'24/12');
});
test('yesterday is a valid date before today, across month and year', (t)=>{
  t.mock.timers.enable({apis:['Date'],now:new Date(2027,0,1,0,30)});
  assert.equal(today(),'2027-01-01');
  assert.equal(yesterday(),'2026-12-31');
  assert.equal(parseDate(displayDate(yesterday())),'2026-12-31');
});
test('missingText lists what is missing in plain Portuguese', ()=>{
  assert.equal(missingText([]),'');
  assert.equal(missingText(['o valor']),'Para salvar, falta: o valor.');
  assert.equal(missingText(['o valor','a obra']),'Para salvar, falta: o valor e a obra.');
  assert.equal(missingText(['o valor','o material','a obra']),'Para salvar, falta: o valor, o material e a obra.');
});
test('backup reminder: silent without records or with a copy under 3 weeks old', ()=>{
  assert.equal(backupReminder(null,'2026-12-24',false,null),null);
  assert.equal(backupReminder('2026-12-04','2026-12-24',true,null),null);
});
test('backup reminder: never saved, corrupted or 3 weeks old', ()=>{
  const never='Você ainda não guardou uma cópia dos seus dados.';
  assert.equal(backupReminder(null,'2026-12-24',true,null),never);
  assert.equal(backupReminder('lixo','2026-12-24',true,null),never);
  assert.equal(backupReminder('2026-12-03','2026-12-24',true,null),'Sua última cópia foi há 21 dias.');
});
test('backup reminder: "later" silences it for 3 weeks, then it returns', ()=>{
  assert.equal(backupReminder(null,'2026-12-24',true,'2026-12-24'),null);
  assert.equal(backupReminder(null,'2026-12-24',true,'2026-12-04'),null);
  assert.notEqual(backupReminder(null,'2026-12-24',true,'2026-12-03'),null);
  assert.notEqual(backupReminder(null,'2026-12-24',true,'lixo'),null);
});
test('matchesSearch ignores case and accents', ()=>{
  assert.equal(matchesSearch('Área de serviço · Antônia','area de SERVICO'),true);
  assert.equal(matchesSearch('Área de serviço','  antonia '),false);
  assert.equal(matchesSearch('Qualquer obra',''),true);
});
