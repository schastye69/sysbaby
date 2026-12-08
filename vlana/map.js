/* Карта «Как нас найти»: масштаб держит надписи читаемыми на любом экране,
   ориентиры вне кадра становятся стрелками у края. Без сети и трекеров:
   улицы нарисованы заранее по данным OpenStreetMap. */
(() => {
  'use strict';
  const svg = document.querySelector('.vm-svg');
  if (!svg) return;
  const sx = +svg.dataset.sx, sy = +svg.dataset.sy;
  const marks = Array.from(svg.querySelectorAll('.vm-lmk'));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function fit() {
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const s = clamp(r.width / 900, 0.82, 1.2);          // пикселей на метр
    const w = r.width / s, h = r.height / s;
    const x0 = sx - w * (r.width < 620 ? 0.5 : 0.42), y0 = sy - h * 0.52;
    svg.setAttribute('viewBox', `${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    const pad = 30 / s * 0.9;
    marks.forEach(g => {
      const x = +g.dataset.x, y = +g.dataset.y, t = g.querySelector('text'), a = g.querySelector('.vm-arr');
      const inside = x > x0 + pad && x < x0 + w - pad && y > y0 + pad && y < y0 + h - pad;
      g.classList.toggle('is-edge', !inside);
      if (inside) {
        g.setAttribute('transform', `translate(${x} ${y})`);
        t.setAttribute('x', 9); t.setAttribute('y', 4); t.setAttribute('text-anchor', 'start');
        return;
      }
      const dx = x - sx, dy = y - sy, m = 26 / s;
      const tx = dx < 0 ? (x0 + m - sx) / dx : dx > 0 ? (x0 + w - m - sx) / dx : Infinity;
      const ty = dy < 0 ? (y0 + m - sy) / dy : dy > 0 ? (y0 + h - m - sy) / dy : Infinity;
      const k = Math.min(tx, ty), ex = sx + dx * k, ey = sy + dy * k;
      g.setAttribute('transform', `translate(${ex.toFixed(1)} ${ey.toFixed(1)})`);
      a.setAttribute('transform', `rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1)})`);
      const right = ex > x0 + w * 0.62, left = ex < x0 + w * 0.38;
      t.setAttribute('text-anchor', right ? 'end' : left ? 'start' : 'middle');
      t.setAttribute('x', right ? -16 : left ? 16 : 0);
      t.setAttribute('y', ey < y0 + h * 0.3 ? 22 : ey > y0 + h * 0.7 ? -14 : 4);
    });
  }
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(svg);
  else window.addEventListener('resize', fit);
})();
