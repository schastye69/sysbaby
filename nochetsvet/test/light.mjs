// Входит в игру как игрок, касанием, и следит, чтобы кадр не погас. Нужен Playwright и сервер с корнем сайта.
// node test/light.mjs [адрес] [режим: kill или plague] [роль: gardener или monster]
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/')('playwright'), [, , url = 'http://localhost:8123/nochetsvet/', kind = 'kill', role = 'gardener'] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 640, height: 440 }, hasTouch: true })).newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
// худший случай: первый кадр ночи помечен временем раньше нажатия, как бывает на планшете под нагрузкой
await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let late = 3; window.requestAnimationFrame = (f) => raf((t) => f(window.__game?.mode === 'play' && late-- > 0 ? t - 700 : t)); });
await p.goto(`${url}?role=${role}`); await p.waitForFunction(() => window.__game && !document.getElementById('go').disabled, null, { timeout: 60000 });
if (await p.locator('#fMode').isVisible()) await p.locator(`#fMode label:nth-of-type(${kind === 'plague' ? 2 : 1})`).tap(); await p.locator('#go').tap(); await p.waitForFunction(() => __game.mode === 'play', null, { timeout: 30000 });
let bad = 0;
for (let i = 0; i < 4; i++) {
  await p.waitForTimeout(3000); const shot = (await p.screenshot({ clip: { x: 130, y: 110, width: 330, height: 220 } })).toString('base64');
  const r = await p.evaluate(async (s) => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let a = 0, n = 0; for (let k = 0; k < d.length; k += 4) { const l = d[k] * 0.3 + d[k + 1] * 0.6 + d[k + 2] * 0.1; a += l; if (l > 12) n++; } const g = __game.gfx; return { mean: a / (d.length / 4), lit: n / (d.length / 4), torch: g.torch.intensity, y: g.cam.position.y, t: __game.S.t }; }, shot);
  const ok = Number.isFinite(r.torch) && r.mean > 3 && r.lit > 0.05 && r.y < 6; if (!ok) bad++; console.log(ok ? '  да ' : '  НЕТ', kind, role, `${r.t.toFixed(0)} с, яркость ${r.mean.toFixed(1)}, видно ${(r.lit * 100).toFixed(0)}% кадра, фонарик ${r.torch}, глаза на ${r.y.toFixed(1)} м`);
}
console.log(bad ? 'кадр гаснет' : 'кадр не гаснет', JSON.stringify(err)); await b.close(); process.exit(bad ? 1 : 0);
