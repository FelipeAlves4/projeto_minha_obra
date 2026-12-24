const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const {expo} = JSON.parse(fs.readFileSync(path.join(root,'app.json')));
const eas = JSON.parse(fs.readFileSync(path.join(root,'eas.json')));
const pkg = JSON.parse(fs.readFileSync(path.join(root,'package.json')));

assert.equal(expo.name,'MinhaObra');
assert.equal(expo.android.package,'com.felipealves.minhaobra','Do not change package identity after installation.');
assert.ok(Number.isInteger(expo.android.versionCode) && expo.android.versionCode > 0);
assert.equal(expo.version,pkg.version,'Bump the application and package versions together.');
assert.equal(expo.android.allowBackup,false,'Manual backup is the explicit data recovery method.');
assert.equal(expo.android.adaptiveIcon.backgroundColor,'#FAF7F2');
assert.equal(eas.cli.appVersionSource,'local');
assert.equal(eas.build.preview.distribution,'internal');
assert.equal(eas.build.preview.android.buildType,'apk');
assert.notEqual(eas.build.preview.developmentClient,true);

function png(relative, width, colorType) {
  const file=fs.readFileSync(path.resolve(root,relative));
  assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a',relative);
  assert.equal(file.subarray(12,16).toString(),'IHDR');
  assert.equal(file.readUInt32BE(16),width,relative);
  assert.equal(file.readUInt32BE(20),width,relative);
  assert.equal(file[25],colorType,relative);
}
png(expo.icon,1024,2); // opaque RGB
png(expo.ios.icon,1024,2);
png(expo.android.adaptiveIcon.foregroundImage,1024,6); // RGBA
png(expo.android.adaptiveIcon.monochromeImage,1024,6);
png(expo.web.favicon,64,2);
const splash=expo.plugins.find(p=>Array.isArray(p)&&p[0]==='expo-splash-screen')[1];
assert.equal(splash.backgroundColor,'#FAF7F2');
png(splash.image,512,6);
console.log('Release config, APK profile, package ID and 5 branded PNG assets verified.');
