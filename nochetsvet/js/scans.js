// Сканы настоящих материалов (Poly Haven, CC0). Чего нет или что не загрузилось, рисует textures.js.
import * as THREE from '../vendor/three.min.js';
const LIST = ['brick', 'wood', 'soil', 'sand', 'stone', 'iron', 'bark'];
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => no(new Error(src)); i.src = src; });
export async function loadScans(size = 1024, aniso = 8) {
  const out = {}, tex = (i, srgb) => {
    let s = i; if (i.width > size) { s = document.createElement('canvas'); s.width = s.height = size; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, size, size); }
    const t = new THREE.Texture(s); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  await Promise.all(LIST.map(async (k) => {
    try { const [c, n, m] = await Promise.all(['c', 'n', 'm'].map((p) => img(new URL(`../scans/${k}-${p}.webp`, import.meta.url).href))); out[k] = { map: tex(c, true), normalMap: tex(n), orm: tex(m) }; } catch (e) { console.warn('скан не загрузился:', e.message); }
  }));
  return out;
}
