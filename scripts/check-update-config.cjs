const fs=require('node:fs');
const path=require('node:path');
const {expo}=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../app.json'),'utf8'));
const eas=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../eas.json'),'utf8'));
function fail(message) {console.error(message);process.exitCode=1;}
const id=expo.extra?.eas?.projectId;
if(typeof id!=='string'||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(id)||expo.updates?.url!=='https://u.expo.dev/'+id)
 fail('Vincule sua conta: npx eas-cli@latest update:configure. Confira extra.eas.projectId e updates.url antes do APK.');
if(expo.runtimeVersion?.policy!=='fingerprint'||expo.updates?.checkAutomatically!=='NEVER')
 fail('Mantenha runtimeVersion.policy=fingerprint e updates.checkAutomatically=NEVER.');
if(eas.build?.preview?.channel!=='preview'||eas.build?.family?.channel!=='family')
 fail('Confira os canais preview e family no eas.json.');
if(!process.exitCode) console.log('Configuração OTA vinculada e pronta para build.');
