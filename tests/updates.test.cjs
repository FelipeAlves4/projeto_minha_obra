const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.join(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'minhaobra-update-'));
execFileSync(process.execPath,[path.join(root,'node_modules/typescript/bin/tsc'),'--ignoreConfig','--target','ES2022','--module','commonjs','--strict','--skipLibCheck','--outDir',tmp,path.join(root,'src/features/updates/update-controller.ts')]);
const {UpdateController}=require(path.join(tmp,'update-controller.js'));
after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
function driver(overrides={}) {
 const calls={check:0,download:0,restart:0};
 const d={enabled:true,async check(){calls.check++;return 'new';},async download(){calls.download++;return true;},async restart(){calls.restart++;},...overrides};
 return {calls,d};
}
test('disabled preview never calls native network or restart',async()=>{
 const {d,calls}=driver({enabled:false}),c=new UpdateController(d);
 await c.check();await c.download();await c.restart();
 assert.equal(c.getSnapshot(),'unavailable');assert.deepEqual(calls,{check:0,download:0,restart:0});
});
test('check, download and explicit restart are separate',async()=>{
 const {d,calls}=driver(),c=new UpdateController(d);
 const phases=[];const off=c.subscribe(()=>phases.push(c.getSnapshot()));
 await c.check();assert.equal(c.getSnapshot(),'available');
 await c.download();assert.equal(c.getSnapshot(),'ready');assert.equal(calls.restart,0);
 await c.restart();assert.equal(c.getSnapshot(),'restarting');
 await c.restart();assert.equal(calls.restart,1);off();
 assert.deepEqual(phases,['checking','available','downloading','ready','restarting']);
});
test('throttle automatic checks but allow manual checks',async()=>{
 let count=0;const {d}=driver({async check(){count++;return 'none';}}),c=new UpdateController(d);
 await c.check(true,0);await c.check(true,100);assert.equal(count,1);
 await c.check(false,100);assert.equal(count,2);
 await c.check(true,6*60*60*1000+101);assert.equal(count,3);
});
test('no update, connection failure and retry',async()=>{
 let fail=true;const {d}=driver({async check(){if(fail)throw Error('offline');return 'none';}}),c=new UpdateController(d);
 await c.check();assert.equal(c.getSnapshot(),'check-error');
 fail=false;await c.check();assert.equal(c.getSnapshot(),'current');
});
test('rollback offer is not downloaded',async()=>{
 const {d,calls}=driver({async check(){return 'rollback';}}),c=new UpdateController(d);
 await c.check();await c.download();assert.equal(c.getSnapshot(),'check-error');assert.equal(calls.download,0);
});
test('failed download leaves app running; retry works; reload error recoverable',async()=>{
 let fail=true,reloadFails=true;const {d}=driver({async download(){if(fail)throw Error('offline');return true;},async restart(){if(reloadFails)throw Error('reload');}}),c=new UpdateController(d);
 await c.check();await c.download();assert.equal(c.getSnapshot(),'download-error');
 await c.restart();assert.equal(c.getSnapshot(),'download-error');
 fail=false;await c.download();assert.equal(c.getSnapshot(),'ready');
 await c.restart();assert.equal(c.getSnapshot(),'restart-error');
 reloadFails=false;await c.restart();assert.equal(c.getSnapshot(),'restarting');
});
test('concurrent calls are coalesced during check and download',async()=>{
 let checkCount=0,downloadCount=0,resolveCheck,resolveDownload;
 const {d}=driver({check(){checkCount++;return new Promise(r=>resolveCheck=r);},download(){downloadCount++;return new Promise(r=>resolveDownload=r);}}),c=new UpdateController(d);
 const a=c.check();await c.check();resolveCheck('new');await a;assert.equal(checkCount,1);
 const b=c.download();await c.download();resolveDownload(true);await b;assert.equal(downloadCount,1);assert.equal(c.getSnapshot(),'ready');
});
