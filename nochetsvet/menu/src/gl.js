// Общая часть трёх меню: WebGL 2 без библиотек, палец, время, подстройка чёткости под планшет
export const $ = (i) => document.getElementById(i), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const VS = '#version 300 es\nprecision highp float;const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 uv;void main(){vec2 p=P[gl_VertexID];uv=p*.5+.5;gl_Position=vec4(p,0,1);}';
export class GL {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keep }); if (!gl) throw new Error('нет WebGL 2'); this.cv = cv;
    this.float = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear'); gl.getExtension('EXT_float_blend'); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); this.list = [];
  }
  // программа: uniform-ы находятся сами, sampler-ы получают номера по порядку
  prog(fs, vs = VS) {
    const gl = this.gl, mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + '\n' + s.split('\n').map((l, i) => i + 1 + ' ' + l).slice(0, 400).join('\n').slice(0, 3000)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs.startsWith('#') ? fs : '#version 300 es\nprecision highp float;precision highp int;in vec2 uv;out vec4 o;\n' + fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const U = {}; let k = 0; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''), tex = a.type === gl.SAMPLER_2D; U[nm] = { l: gl.getUniformLocation(p, a.name), t: a.type, n: a.size, u: tex ? k++ : -1 }; } return { p, U };
  }
  use(P, v = {}) {
    const gl = this.gl; gl.useProgram(P.p); for (const k in v) { const u = P.U[k], x = v[k]; if (!u) continue; if (u.u >= 0) { gl.activeTexture(gl.TEXTURE0 + u.u); gl.bindTexture(gl.TEXTURE_2D, x.tex || x); gl.uniform1i(u.l, u.u); } else if (u.t === gl.FLOAT) u.n > 1 ? gl.uniform1fv(u.l, x) : gl.uniform1f(u.l, x); else if (u.t === gl.FLOAT_VEC2) gl.uniform2fv(u.l, x); else if (u.t === gl.FLOAT_VEC3) gl.uniform3fv(u.l, x); else if (u.t === gl.FLOAT_VEC4) gl.uniform4fv(u.l, x); else if (u.t === gl.INT) gl.uniform1i(u.l, x); }
  }
  // нарисовать на весь холст или в цель
  draw(P, v, to = null, clear = false) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, to ? to.w : this.cv.width, to ? to.h : this.cv.height); if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } this.use(P, v); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  target(w, h, { half = true, wrap = 'CLAMP_TO_EDGE', near = false, one = false } = {}) {
    const gl = this.gl, f = half && this.float, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); if (f) gl.texImage2D(gl.TEXTURE_2D, 0, one ? gl.R16F : gl.RGBA16F, w, h, 0, one ? gl.RED : gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [['MIN_FILTER', near ? 'NEAREST' : 'LINEAR'], ['MAG_FILTER', near ? 'NEAREST' : 'LINEAR'], ['WRAP_S', wrap], ['WRAP_T', wrap]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { tex, fb, w, h };
  }
  pair(w, h, o) { const s = this, a = [this.target(w, h, o), this.target(w, h, o)]; return { w, h, get r() { return a[0]; }, get w_() { return a[1]; }, swap() { a.reverse(); }, free() { for (const t of a) { s.gl.deleteTexture(t.tex); s.gl.deleteFramebuffer(t.fb); } } }; }
  texture(src, { wrap = 'CLAMP_TO_EDGE', mip = false, flip = true } = {}) {
    const gl = this.gl, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [['MIN_FILTER', mip ? 'LINEAR_MIPMAP_LINEAR' : 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', wrap], ['WRAP_T', wrap]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); return { tex, w: src.width, h: src.height };
  }
  refill(t, src) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  // четырёхугольники из массива чисел: капли, кости. vs получает at0..atN по 4 числа
  sprites(max, rows) { const gl = this.gl, vao = gl.createVertexArray(), buf = gl.createBuffer(), data = new Float32Array(max * rows * 4); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < rows; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, rows * 16, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(this.vao); return { vao, buf, data, rows }; }
  many(P, v, S, n, to, blend) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, to ? to.w : this.cv.width, to ? to.h : this.cv.height); if (!n) return; this.use(P, v); gl.bindVertexArray(S.vao); gl.bindBuffer(gl.ARRAY_BUFFER, S.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.data, 0, n * S.rows * 4); if (blend) { gl.enable(gl.BLEND); gl.blendFunc(...blend.map((k) => gl[k])); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao); }
}
export const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
export const FILM = `vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
export const load = (u) => new Promise((r, e) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => e(new Error('картинка ' + u.slice(0, 40))); i.src = u; });
// палец: x, y в долях экрана (y вверх), дрожь скорости, сколько держат
export class Finger {
  constructor(el) {
    Object.assign(this, { x: 0.5, y: 0.5, px: 0.5, py: 0.5, on: false, held: 0, idle: 0, v: 0, moved: false, seg: [] });
    const at = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; };
    addEventListener('pointerdown', (e) => { const [x, y] = at(e); this.x = this.px = x; this.y = this.py = y; this.on = true; this.held = 0; this.idle = 0; this.tap = [x, y]; this.seg.push([x, y, x, y]); });
    addEventListener('pointermove', (e) => { const [x, y] = at(e); if (this.on || e.pointerType === 'mouse') { if (this.on) this.seg.push([this.x, this.y, x, y]); this.x = x; this.y = y; this.idle = 0; this.moved = true; } }); const up = () => { this.on = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
  }
  step(dt) { const d = Math.hypot(this.x - this.px, this.y - this.py); this.v += ((d / Math.max(dt, 1e-3)) - this.v) * Math.min(1, dt * 10); this.px = this.x; this.py = this.y; if (this.on) this.held += dt; else this.held = 0; this.idle += dt; }
  take() { const s = this.seg; this.seg = []; return s; }
}
