// Сцена показа: чудовище и человек под одним и тем же светом. Общая для меню игры и витрины.
import { U, MOON_DIR } from './gfx.js';
export const C = { x: 63.2, z: 38 }, SPOT = C;
export const bare = (x, z) => Math.hypot(x - SPOT.x, z - SPOT.z) < 9;
export class Stage {
  // at - где на карте стоит оранжерея
  constructor(gfx, lf, wv, at = { x: 0, z: 0 }) {
    const C = this.c = { x: SPOT.x + at.x, z: SPOT.z + at.z }; this.gfx = gfx; this.lf = lf; this.wv = wv; this.slot = lf.slot ?? lf.levels.length - 1; this.lt = 0; this.low = lf.map?.ward;
    this.mon = { x: C.x + 0.7, y: 0, z: C.z - 0.35, px: C.x + 0.7, py: 0, pz: C.z - 0.35, vx: 0, vz: 0, yaw: -0.12, pyaw: -0.12, sleep: 0, stun: 0, wind: 0, lunge: 0, eat: 0, sense: 0, act: 0, chasing: false };
    this.man = { id: 1, state: 'free', x: C.x - 1.25, y: 0, z: C.z + 0.95, vx: 0, vy: 0, vz: 0, yaw: 0.35, ground: true, roll: 0, sneak: false, acting: 0, landT: 0, fear: 0 };
  }
  // act: calm | hunt | lunge; m - чудовище, h - человек, set - запись из SETS, b - добавка света 0..1
  draw(dt, t, act, m, h, set, b, showMan = true) {
    const { gfx, mon, man, lf, c: C } = this, c = gfx.cam; this.lt += dt;
    mon.yaw += ((act === 'calm' ? -0.12 : act === 'hunt' ? -0.5 : -0.95) - mon.yaw) * (1 - Math.exp(-dt * 4)); mon.pyaw = mon.yaw; Object.assign(mon, { chasing: act !== 'calm', wind: 0, lunge: 0 });
    if (act === 'lunge') { const q = this.lt % 2.4; if (q < 0.7) mon.wind = 0.2; else if (q < 1.35) mon.lunge = 0.2; }
    man.fear = act === 'calm' ? 0.15 : 1; man.sneak = act === 'lunge'; man.px = man.x; man.py = man.y; man.pz = man.z; man.pyaw = man.yaw; m.update(mon, 1, dt, t, act === 'calm' ? null : man); h.update(man, 1, dt, c, showMan);
    lf.levels[this.slot] = 0.16 + b * 0.6; lf.update();
    gfx.near.position.set(C.x - 4, 2.9, C.z + 3.6); gfx.near.intensity = (9 + b * 34) * (this.low ? 2.4 : 1); gfx.near.distance = 16; gfx.near.color.setRGB(1, 0.66, 0.36);
    gfx.moon.color.setRGB(0.62, 0.76, 1); gfx.focus.set(C.x, 0, C.z); gfx.own = null; gfx.moon.position.copy(MOON_DIR); gfx.moon.intensity = 1.5 + b * 2; gfx.hemi.color.setRGB(0.3, 0.42, 0.62); gfx.hemi.intensity = (0.16 + b) * (this.low ? 2 : 1);
    gfx.torch.position.set(C.x + 3.4, this.low ? 3.7 : 4.2, C.z - 4.8); gfx.torch.target.position.set(C.x + 0.4, 1.7, C.z); gfx.torch.target.updateMatrixWorld(); gfx.torch.color.setRGB(0.55, 0.75, 1); gfx.torch.intensity = (62 + b * 60) * (this.low ? 2.6 : 1); gfx.torch.angle = 0.6;
    gfx.hero.position.set(man.x + 0.3, 0.9, man.z + 0.45); gfx.hero.intensity = this.low ? 1.6 : 0.55; gfx.hero.distance = 8; gfx.hero.color.set(0xffe2c4); gfx.maw.position.copy(m.maw); gfx.maw.color.set(set.glow); gfx.maw.intensity = m.glow() * set.maw;
    const u = gfx.mFog.uniforms; u.uDens.value = 0.055; u.uFog.value.setRGB(0.006, 0.009, 0.014).multiplyScalar(1 + b * 0.6); u.uSun.value.setRGB(0.035, 0.055, 0.09); U.uSky.value.setRGB(0.06, 0.085, 0.125); u.uMawC.value.set(set.glow); gfx.scene.environmentIntensity = 0.9 + b * 1.5;
    for (const p of [this.wv.snow, this.wv.dust]) { p.material.uniforms.uC.value.copy(c.position); p.material.uniforms.uPx.value = gfx.size[1]; } for (const q of U.uPush.value) q.set(0, -99, 0, 1);
  }
}
