// Draws icon.svg into the app's launcher icons:  node icon/render.mjs <Roboto.woff2>  (needs Playwright and Chromium)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const at = path => new URL(path, import.meta.url);
const res = '../shell/android/app/src/main/res';
const background = readFileSync(at(`${res}/values/ic_launcher_background.xml`), 'utf8').match(/#\w{6}/)[0];
const font = readFileSync(process.argv[2]).toString('base64'); // Roboto.woff2 from Kept's src/assets/fonts
const svg = readFileSync(at('icon.svg'), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
async function draw(file, size, zoom, style = '') {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>@font-face{font-family:Roboto;src:url(data:font/woff2;base64,${font});font-weight:100 900}
    body{margin:0;background:transparent}div{width:${size}px;height:${size}px;overflow:hidden;position:relative;${style}}
    svg{position:absolute;left:${(size - size * zoom) / 2}px;top:${(size - size * zoom) / 2}px;width:${size * zoom}px;height:${size * zoom}px}</style><div>${svg}</div>`);
  await page.evaluate(() => document.fonts.load('800 20px Roboto').then(() => document.fonts.ready));
  await page.screenshot({ path: at(`${res}/${file}`).pathname, omitBackground: true });
}
for (const [dpi, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await draw(`mipmap-${dpi}/ic_launcher_foreground.png`, 108 * scale, 1);
  await draw(`mipmap-${dpi}/ic_launcher.png`, 48 * scale, 1.5, `background:${background};border-radius:22%`);
  await draw(`mipmap-${dpi}/ic_launcher_round.png`, 48 * scale, 1.5, `background:${background};border-radius:50%`);
}
await browser.close();
