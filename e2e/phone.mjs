// Walks through the app on an emulated phone, against a real Kept server on this machine:
// first launch, server address, sign-in, notes both ways, restart, offline, server update.
// NEXT_SERVER is the image the server is updated to.
//   node phone.mjs <debug.apk> <release.apk> [older debug.apk]
// With an older APK it starts on that one and updates to the new one halfway through.
// Screenshots go to ./shots
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { _android as android } from 'playwright';

const [apk, release, olderApk] = process.argv.slice(2);
// The name and ID come from ../app.env.
const appId = readFileSync(new URL('../app.env', import.meta.url), 'utf8').match(/^APP_ID=(.+)$/m)[1].trim();
const pkg = `${appId}.debug`;
const server = 'http://localhost:6767';   // as seen from here
const fromPhone = 'http://10.0.2.2:6767'; // the same server as seen from the emulator
const login = { username: 'tester', password: 'only-for-this-test-1' };
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const step = text => console.log(`\n== ${text}`);
mkdirSync('shots', { recursive: true });

async function until(what, check, ms = 30000) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try { const value = await check(); if (value) return value; } catch (error) { last = error; }
    await sleep(500);
  }
  throw new Error(`Timed out: ${what}${last ? ` (${last.message})` : ''}`);
}

let token;
async function api(path, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(`${server}/api${path}`, {
    method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
  return response.status === 204 ? null : response.json();
}
const note = (noteTitle, extra) => api('/notes', { noteTitle, noteBody: '', bgColor: '', bgImage: '', isCbox: false,
  checkBoxes: [], images: [], labels: [], pinned: false, archived: false, trashed: false, ...extra });

step('Server with an account and two notes');
await until('server', async () => (await fetch(`${server}/api/setup/status`)).ok, 60000);
await api('/setup/admin', login);
token = (await api('/auth/login', login)).token;
await api('/users/me/mark-demo-notes-created', {});
await note('Shopping list', { isCbox: true, checkBoxes: ['Milk', 'Eggs', 'Coffee'].map((data, id) => ({ id: id + 1, data, done: id === 2 })) });
await note('Hello from the server', { noteBody: 'Made on the server before the phone connected.' });

const [device] = await android.devices();
if (!device) throw new Error('No emulator');
// The emulator's own launcher sometimes hangs, and its "isn't responding" dialog covers the app.
const calm = setInterval(() => {
  try {
    if (/Application Not Responding: com\.android\.launcher3/.test(adb('shell', 'dumpsys', 'window', 'windows'))) {
      console.log('(closing the hung launcher)');
      adb('shell', 'am', 'force-stop', 'com.android.launcher3');
    }
  } catch { /* try again next time */ }
}, 4000);
const shot = name => device.screenshot({ path: `shots/${name}.png` });
let page;
async function openWebView() {
  const view = await device.webView({ pkg }, { timeout: 60000 });
  page = await view.page();
  page.on('pageerror', error => console.log('[page error]', error.message));
  page.on('console', message => message.type() === 'error' && console.log('[console]', message.text()));
}
// Android may restart the window right after an install, which closes the page: reconnect then.
const see = (what, find, ms = 60000) => until(what, async () => {
  try { if (await find().isVisible()) return true; } catch { await openWebView(); }
}, ms);
const start = (id = pkg) => adb('shell', 'am', 'start', '-W', '-n', `${id}/self.hosted.kept.MainActivity`);
const version = () => adb('shell', 'dumpsys', 'package', pkg).match(/versionName=(\S+)/)[1];

try {
  await sleep(20000);
  step('The release build starts');
  adb('install', '-r', release);
  start(appId);
  await sleep(25000); // the first start after booting is slow; the picture shows what came up
  await shot('0-release-build');
  if (!adb('shell', 'pidof', appId).trim()) throw new Error('The release build is not running');
  adb('uninstall', appId);

  step(`Install and first launch${olderApk ? ' (older version)' : ''}`);
  adb('install', '-r', olderApk || apk);
  console.log(version());
  start();
  await openWebView();
  await see('opening screen', () => page.locator('.server-option'), 90000);
  await sleep(3000);
  await shot('1-first-launch');

  step('A wrong address is refused');
  await page.locator('.server-option').click();
  const field = { clazz: 'android.widget.EditText' };
  await device.wait(field, { timeout: 20000 });
  await device.fill(field, 'http://10.0.2.2:1');
  await device.tap({ text: 'Connect' });
  await device.tap({ text: 'Connect anyway' });
  await device.wait({ text: /.*cannot be reached.*/ }, { timeout: 30000 });
  await shot('2-wrong-address');

  step('Right address');
  await device.fill(field, fromPhone);
  await shot('3-server-address');
  await device.tap({ text: 'Connect' });
  await device.tap({ text: 'Connect anyway' });

  step('Sign in');
  await see('sign-in form', () => page.locator('input[name=username]'));
  await page.fill('input[name=username]', login.username);
  await page.fill('input[name=password]', login.password);
  await shot('4-sign-in');
  await page.locator('form.auth-form button[type=submit]').click();
  await see('notes', () => page.locator('app-notes', { hasText: 'Hello from the server' }));
  await sleep(3000);
  adb('shell', 'pm', 'grant', pkg, 'android.permission.POST_NOTIFICATIONS');
  await shot('5-notes');

  if (olderApk) {
    step('Update over the older version');
    const before = version();
    adb('install', '-r', apk);
    console.log(`${before} -> ${version()}`);
    if (before === version()) throw new Error('The version did not change');
  }

  step('Still signed in after a restart; a note made on the phone reaches the server');
  adb('shell', 'am', 'force-stop', pkg);
  start();
  await openWebView();
  await see('notes', () => page.locator('app-notes', { hasText: 'Hello from the server' }));
  await sleep(2000);
  await shot('6-notes-after-restart');
  await page.locator('.mobile-compose-fab').click();
  await sleep(1500);
  await page.keyboard.type('Typed on the phone');
  await sleep(1000);
  await shot('7-new-note');
  await page.locator('.mobile-compose-mode .mobile-icon.back').first().click();
  await until('note on the server', async () => JSON.stringify(await api('/notes')).includes('Typed on the phone'));

  step('A note made elsewhere shows up on the phone');
  await note('Added from another device');
  await see('notes', () => page.locator('app-notes', { hasText: 'Added from another device' }));

  step('Menu and settings');
  await page.locator('app-navbar .menu-icon').first().click();
  await sleep(1000);
  await shot('8-menu');

  step('Notes stay readable without the server');
  execFileSync('docker', ['stop', 'kept']);
  adb('shell', 'am', 'force-stop', pkg);
  start();
  await openWebView();
  await see('notes', () => page.locator('app-notes', { hasText: 'Added from another device' }));
  await sleep(5000);
  await shot('9-offline');

  if (process.env.NEXT_SERVER) {
    step(`The server is updated to ${process.env.NEXT_SERVER}, with the same data`);
    execFileSync('docker', ['rm', 'kept']);
    execFileSync('docker', ['run', '-d', '--name', 'kept', '-p', '6767:6767', '-e', 'PORT=6767', '-v', 'kept-data:/app/data', process.env.NEXT_SERVER], { stdio: 'inherit' });
    await until('server', async () => (await fetch(`${server}/api/setup/status`)).ok, 60000);
    await note('Made after the server update');
    await see('new note', () => page.locator('app-notes', { hasText: 'Made after the server update' }));
    await page.locator('.mobile-compose-fab').click();
    await sleep(1500);
    await page.keyboard.type('Typed after the server update');
    await sleep(1000);
    await page.locator('.mobile-compose-mode .mobile-icon.back').first().click();
    await until('note on the server', async () => JSON.stringify(await api('/notes')).includes('Typed after the server update'));
    if (!JSON.stringify(await api('/notes')).includes('Typed on the phone')) throw new Error('An old note is gone');
    await sleep(2000);
    await shot('10-after-server-update');
  }
  console.log('\nAll good.');
} catch (error) {
  await shot('failed').catch(() => {});
  if (page) writeFileSync('shots/failed.html', await page.content().catch(() => ''));
  throw error;
} finally {
  clearInterval(calm);
  const log = adb('logcat', '-d');
  writeFileSync('shots/logcat.txt', log);
  console.log(log.split('\n').filter(line => /FATAL|AndroidRuntime|has died|Killing|lowmemory|chromium|cr_|Capacitor|WebViewFactory|DEBUG  :|am_crash|hosted\.kept/.test(line)).slice(-160).join('\n'));
}
process.exit(0); // closing the device connection can hang
