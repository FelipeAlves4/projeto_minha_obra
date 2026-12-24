const {test, after} = require('node:test');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const build = fs.mkdtempSync(path.join(os.tmpdir(), 'minha-obra-finance-'));
execFileSync(process.execPath, [path.join(root,'node_modules/typescript/bin/tsc'), '--ignoreConfig', '--target','ES2022','--module','commonjs','--strict','--skipLibCheck','--rootDir',path.join(root,'src'),'--outDir',build,
  path.join(root,'src/database/finance-types.ts')]);
const {summarize,totalReceivable,settlementMessage,daysTotal} = require(path.join(build,'database/finance-types.js'));
after(()=>fs.rmSync(build,{recursive:true,force:true}));

const work={id:1,title:'Cozinha',client_name:'Ana'};
const purchase=(cents,payer='self',reimbursed=0)=>({work_id:1,description:'Cimento',cents,payer,reimbursed});
const shift=(units,rate_cents,work_id=1)=>({work_id,units,rate_cents});
const entry=(kind,cents,voided=0)=>({work_id:1,kind,cents,voided});
// 600 de material + 500 de ajudantes (2,5 diárias de 200) + 600 do responsável
const purchases=[purchase(60000),purchase(8000,'client')];
const shifts=[shift(2,20000),shift(2,20000),shift(1,20000),shift(2,99999,2)];
const entries=[entry('charge',60000),entry('charge',5000,1)];

test('client total = materials not yet paid + helper days + own labor', ()=>{
  const s=summarize(1,purchases,shifts,entries);
  assert.equal(s.reimbursements,60000);
  assert.equal(s.laborCost,50000);
  assert.equal(s.charges,60000);
  assert.equal(s.due,170000);
  assert.equal(totalReceivable([work],purchases,shifts,entries),170000);
});
test('payments received reduce labor and helpers; leftover is credit, never taken from materials', ()=>{
  assert.equal(summarize(1,purchases,shifts,[...entries,entry('receipt',80000)]).due,90000);
  const paid=summarize(1,purchases,shifts,[...entries,entry('receipt',120000)]);
  assert.equal(paid.due,60000);
  assert.equal(paid.credit,10000);
});
test('helper days alone are already receivable', ()=>{
  assert.equal(summarize(1,[],shifts,[]).due,50000);
});
test('message to the client shows one labor line, without worker rates', ()=>{
  const message=settlementMessage(work,purchases,shifts,entries).replace(/\u00a0/g,' ');
  assert.match(message,/Mão de obra: R\$ 1\.100,00/);
  assert.match(message,/Total a receber: R\$ 1\.700,00/);
  assert.doesNotMatch(message,/200,00|diária/i);
});
test('daysTotal multiplies days (halves allowed) by the daily rate', ()=>{
  assert.equal(daysTotal('3','200'),60000);
  assert.equal(daysTotal('2,5','200,00'),50000);
  assert.equal(daysTotal('0.5','0,03'),2);
  for(const [days,rate] of [['0','200'],['','200'],['1,3','200'],['3',''],['999','9999999']]) assert.equal(daysTotal(days,rate),null);
});
