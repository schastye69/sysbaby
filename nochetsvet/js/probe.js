// Проверка скорости на самом планшете: что именно съедает кадр. Каждая часть выключается по очереди, разница и есть её цена.
const raf = () => new Promise((r) => requestAnimationFrame(r)), f1 = (x) => x.toFixed(1).replace('.', ',');
export async function probe(gfx, say) {
  const r = gfx.r, gl = r.getContext(), out = [], q = gfx.q, scale = gfx.scale;
  // сколько кадров приложение вообще отдаёт странице, когда рисовать нечего
  say('Проверяем: пустой кадр'); for (let i = 0; i < 4; i++) await raf(); let t = performance.now(), n = 0; while (performance.now() - t < 700) { await raf(); n++; } const idle = n / (performance.now() - t) * 1000;
  // время процессора: команды отданы, видеокарту не ждём
  say('Проверяем: процессор'); gfx.measure(60); t = performance.now(); n = 0; do { gfx.render(); n++; } while (n < 6 && performance.now() - t < 300); const cpu = (performance.now() - t) / n; gfx.measure(60);
  const full = gfx.measure(300), part = async (name, off, on) => { say('Проверяем: ' + name); await raf(); off(); const ms = gfx.measure(160); on(); out.push([name, full - ms]); await raf(); };
  const kind = (f) => { const L = []; return [() => { gfx.scene.traverse((o) => { if (o.visible && (o.isMesh || o.isPoints || o.isSprite) && f(o)) { L.push([o, o.layers.mask]); o.layers.mask = 0; } }); }, () => { for (const [o, m] of L) o.layers.mask = m; }]; };
  const figure = (o) => { for (let p = o; p; p = p.parent) if (p.isMesh && p.castShadow) return true; return !!o.isSkinnedMesh; }, clear = (o) => !figure(o) && o.material.transparent;
  await part('фигуры', ...kind(figure)); await part('листва', ...kind((o) => o.userData.cull === 'leaf')); await part('стены и пол', ...kind((o) => !figure(o) && o.userData.cull && o.userData.cull !== 'leaf' && !clear(o))); await part('стёкла и дым', ...kind(clear));
  const up = gfx.sh.update; await part('тени', () => { gfx.sh.update = () => {}; }, () => { gfx.sh.update = up; });
  await part('туман', () => { gfx.fogOff = true; }, () => { gfx.fogOff = false; }); const w = gfx.size[0], h = gfx.size[1], [cw, ch] = [innerWidth, innerHeight];
  await part('точки (вчетверо меньше)', () => { gfx.scale = scale / 2; gfx.resize(cw, ch, devicePixelRatio || 1); }, () => { gfx.scale = scale; gfx.resize(cw, ch, devicePixelRatio || 1); });
  const x = gl.getExtension('WEBGL_debug_renderer_info'), name = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)).replace(/^ANGLE \(|\)$/g, '').slice(0, 60) : 'имя скрыто'; gfx.render();
  return { name, idle, cpu, full, out, text: [`Видеокарта: ${name}`, `Набор «${q.name}», ${w}×${h}, ${(gfx.stats.tris / 1000) | 0} тыс. треугольников, ${gfx.stats.calls} вызовов`, `Кадр ${f1(full)} мс, из них процессор ${f1(cpu)} мс. Пустой кадр: ${Math.round(idle)} к/с`, 'Цена частей, мс: ' + out.map(([k, v]) => `${k} ${f1(Math.max(0, v))}`).join(', ')] };
}
