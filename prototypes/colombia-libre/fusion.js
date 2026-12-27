// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Es divertido infiltrarse, pelear con poco y decidir a quién salvar en una misión corta?
// Date: 2026-12-27
// Fusión: cada figura, con su ropa y sus armas, se dibuja en un solo paso con un material común.
'use strict';
class Laminas { // todas las texturas de las figuras en una sola, por capas
  constructor(t, n) { this.t = t; this.n = n; this.d = new Uint8Array(t * t * 4 * n).fill(255); this.k = new Map(); this.u = 1; this.c = document.createElement('canvas'); this.c.width = this.c.height = t; this.g = this.c.getContext('2d', { willReadFrequently: true });
    const x = this.tex = new THREE.DataArrayTexture(this.d, t, t, n); x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; }
  capa(m) { if (!m) return 0; const k = m.source.uuid + m.flipY; if (this.k.has(k)) return this.k.get(k); if (this.u >= this.n) { console.warn('sin capas libres'); return 0; } const i = this.u++, { g, t } = this; g.save(); g.clearRect(0, 0, t, t); if (m.flipY) { g.translate(0, t); g.scale(1, -1); } g.drawImage(m.image, 0, 0, t, t); g.restore(); const a = g.getImageData(0, 0, t, t).data; for (let j = 3; j < a.length; j += 4) a[j] = 255; this.d.set(a, i * t * t * 4); this.k.set(k, i); this.tex.needsUpdate = true; return i; }
}
let LAM = null; const lam = heroe => { const k = matchMedia('(pointer:coarse)').matches ? 2 : 1; LAM = LAM || { h: new Laminas(1024 / k, 9), o: new Laminas(512 / k, 44) }; return heroe ? LAM.h : LAM.o; }; // en celular, un cuarto de la memoria
const FUNDIDAS = new Map(), PARTE = 10;
function fusionar(f, clave, huesos) {
  f.raiz.updateMatrixWorld(true); const inv = f.raiz.matrixWorld.clone().invert(), id = new Map(huesos.map((h, i) => [h, i])), La = lam(clave === 'guecha'), L = [], quita = [];
  (function ve(o, casco) { casco = casco || o === f.casco || o === f.correa; if (o.isMesh && !o.userData.vivo) { if (o.visible) L.push([o, casco]); quita.push([o, casco]); } o.children.forEach(c => { if (o.visible || o === f.raiz) ve(c, casco); else c.traverse(x => { if (x.isMesh) quita.push([x, casco]); }); }); })(f.raiz, false);
  const esq = new THREE.Skeleton(huesos, huesos.map(h => new THREE.Matrix4().multiplyMatrices(inv, h.matrixWorld).invert()));
  if (!FUNDIDAS.has(clave)) FUNDIDAS.set(clave, [L.filter(a => !a[0].userData.pelo), L.filter(a => a[0].userData.pelo)].map(G => {
    if (!G.length) return null; const A = { position: [], normal: [], uv: [], color: [], skinIndex: [], skinWeight: [], dat: [], c2: [] }, I = []; let base = 0; const v = new V3(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), bl = new THREE.Color('#fff');
    for (const [o, casco] of G) { const g = o.geometry, m = o.material, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = m.vertexColors && g.attributes.color, c0 = m.color || bl, c2 = m.userData.c2 || bl, met = m.metalness > .3 ? m.metalness : 0, sk = o.isSkinnedMesh, dt = [La.capa(m.map), met, m.roughness === undefined ? .9 : m.roughness, (m.userData.tipo || (m.emissiveIntensity > .4 && m.emissive && m.emissive.r > 0 ? 7 : 0)) + (casco ? PARTE : 0)];
      let hu = 0; if (sk) { o.skeleton.update(); const q = [0, 1, 2, 3].map(i => { const w = i ? new V3().setComponent(i - 1, 1) : new V3(); o.applyBoneTransform(0, w); return w; }); M.makeBasis(q[1].sub(q[0]), q[2].sub(q[0]), q[3].sub(q[0])).setPosition(q[0]).premultiply(o.matrixWorld).premultiply(inv); } else { let a = o; while (!id.has(a)) a = a.parent; hu = id.get(a); M.multiplyMatrices(inv, o.matrixWorld); } N.getNormalMatrix(M);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); A.position.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); A.normal.push(v.x, v.y, v.z); A.uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); A.color.push(c0.r * (c ? c.getX(i) : 1), c0.g * (c ? c.getY(i) : 1), c0.b * (c ? c.getZ(i) : 1)); A.dat.push(...dt); A.c2.push(c2.r, c2.g, c2.b);
        for (let k = 0; k < 4; k++) if (sk) { A.skinIndex.push(id.get(o.skeleton.bones[g.attributes.skinIndex.getComponent(i, k)]) || 0); A.skinWeight.push(g.attributes.skinWeight.getComponent(i, k)); } else { A.skinIndex.push(k ? 0 : hu); A.skinWeight.push(k ? 0 : 1); } }
      if (g.index) for (const i of g.index.array) I.push(base + i); else for (let i = 0; i < p.count; i++) I.push(base + i); base += p.count; }
    const g = new THREE.BufferGeometry(); for (const [k, z] of [['position', 3], ['uv', 2], ['color', 3], ['skinWeight', 4], ['dat', 4], ['c2', 3], ['normal', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], z)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(A.skinIndex, 4)); g.setIndex(I); return g; }));
  const Fu = FUNDIDAS.get(clave); if (!Fu[2]) Fu[2] = simplificar(Fu[0], f.b ? .034 : .03);
  for (const [o, casco] of quita) if (casco) o.layers.disableAll(); else if (o.children.length) o.layers.disableAll(); else o.removeFromParent();
  const U = f.golpes = { mar: { value: Array.from({ length: NM }, () => new THREE.Vector4(0, 0, 0, 0)) }, des: { value: 0 }, sin: { value: 0 } };
  f.pelos = []; FUNDIDAS.get(clave).forEach((g, i) => { if (!g) return; const m = new THREE.SkinnedMesh(g, matFigura(U, La.tex, i)); m.bind(esq, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = i !== 1; if (i === 2) { m.castShadow = true; m.material.dispose(); m.material = SOMBRA; f.baja = m; } else if (!i) f.alta = m; else { m.userData.pelo = 1; f.pelos.push(m); } f.raiz.add(m); }); f.esq = esq; return f;
}
function matFigura(U, tex, pelo) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, metalness: 1, roughness: 1, envMapIntensity: .6 }); m.customProgramCacheKey = () => pelo ? 'pelo' : 'figura';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { mar: U.mar, des: U.des, sin: U.sin, capas: { value: tex } });
    s.vertexShader = 'attribute vec4 dat; attribute vec3 c2; varying vec3 vRep; varying vec2 vUvF; flat varying vec4 vDat; flat varying vec3 vC2; uniform float sin_;\n'.replace('sin_', 'sinCasco') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvRep = position; vUvF = uv; vDat = dat; vC2 = c2; if (dat.w >= ${PARTE}.) { vDat.w -= ${PARTE}.; if (sinCasco > .5) transformed = vec3(0., 1.6, 0.); }`);
    s.uniforms.sinCasco = U.sin; const F = s.fragmentShader; if (pelo) { s.fragmentShader = 'flat varying vec4 vDat;\n' + F.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .62;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;'); return; }
    s.fragmentShader = 'uniform mediump sampler2DArray capas; varying vec2 vUvF; flat varying vec4 vDat; flat varying vec3 vC2;\n' + RUIDO + F.replace('#include <map_fragment>', 'diffuseColor *= texture(capas, vec3(vUvF, vDat.x));').replace('#include <color_fragment>', '#include <color_fragment>\nfloat met = step(.3, vDat.y);\n' + CORTES() + PINTA).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vDat.z;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vDat.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (abs(vDat.w - 7.) < .1) totalEmissiveRadiance += vec3(.05, .02, 0.);'); };
  return m;
}
const SOMBRA = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // de cerca la figura simple solo da la sombra
function simplificar(g, c) { // junta los vértices vecinos: de lejos no se nota y pesa mucho menos
  const p = g.attributes.position, sk = g.attributes.skinIndex, dt = g.attributes.dat, n = g.attributes.normal, K = new Map(), id = [], r = [], I = [], vis = new Set();
  for (let i = 0; i < p.count; i++) { const k = [Math.round(p.getX(i) / c), Math.round(p.getY(i) / c), Math.round(p.getZ(i) / c), sk.getX(i), dt.getX(i), dt.getW(i), n.getZ(i) > .2 ? 1 : n.getZ(i) < -.2 ? 2 : 0].join(); if (!K.has(k)) { K.set(k, r.length); r.push(i); } id.push(K.get(k)); }
  const J = g.index.array; for (let i = 0; i < J.length; i += 3) { const t = [id[J[i]], id[J[i + 1]], id[J[i + 2]]]; if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; const k = [...t].sort((a, b) => a - b).join(); if (vis.has(k)) continue; vis.add(k); I.push(...t); }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], z = a.itemSize, d = new a.array.constructor(r.length * z); r.forEach((i, q) => { for (let j = 0; j < z; j++) d[q * z + j] = a.array[i * z + j]; }); o.setAttribute(k, new THREE.BufferAttribute(d, z)); } o.setIndex(I); return o;
}
// Costuras, cuchilladas y dobladillos de cada prenda (1 calzas, 2 y 3 jubón, 4 calzón, 5 botas, 6 guantes)
const CORTES = () => `{ float tp = vDat.w; vec3 q = vec3(abs(vRep.x), vRep.yz) - vec3(${GL(HOM.toArray())}); float t = dot(q, vec3(${GL(BRZ.toArray())})) / ${LBR.toFixed(3)};
  if (tp > .5 && tp < 1.5) { if (vRep.y > 1.42) diffuseColor.rgb = vC2; }
  else if (tp > 1.5 && tp < 3.5) { float br = step(.19, abs(vRep.x)); if (br > .5 && t > .94) discard; vec3 e = q - vec3(${GL(BRZ.toArray())}) * t * ${LBR.toFixed(3)}; float s = abs(fract(atan(e.z, dot(e, vec3(.8, .59, 0.))) * 1.432 + .5) - .5), on = smoothstep(.03, .06, t) * (1. - smoothstep(.36, .4, t)) * br;
    if (tp < 2.5) diffuseColor.rgb = mix(diffuseColor.rgb, vC2, (1. - smoothstep(.09, .13, s)) * on); diffuseColor.rgb *= 1. - .45 * on * (smoothstep(.08, .13, s) - smoothstep(.13, .22, s)); diffuseColor.rgb *= 1. - .4 * br * (smoothstep(.40, .42, t) - smoothstep(.45, .47, t) + smoothstep(.87, .88, t)); }
  else if (tp > 3.5 && tp < 4.5) { if (vRep.y < .6) discard; float s = abs(fract(atan(vRep.z, abs(vRep.x) - .1) * 1.5916 + .5) - .5), k = smoothstep(.635, .66, vRep.y) * (1. - smoothstep(.9, .93, vRep.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vC2, smoothstep(.27, .33, s) * k); diffuseColor.rgb *= 1. - .5 * k * (smoothstep(.2, .3, s) - smoothstep(.3, .4, s)); diffuseColor.rgb *= .55 + .45 * smoothstep(.62, .645, vRep.y); }
  else if (tp > 4.5 && tp < 5.5) { if (vRep.y > .468) discard; diffuseColor.rgb *= 1. - .5 * (smoothstep(.378, .386, vRep.y) - smoothstep(.386, .41, vRep.y)); diffuseColor.rgb *= mix(.35, 1., smoothstep(.012, .02, vRep.y)); }
  else if (tp > 5.5 && tp < 6.5) { if (t < .83) discard; } }
`;
const huesosDe = f => f.b ? Object.values(f.b).map(b => b.o) : [f.c, f.h, f.j, f.q, ...f.p.flatMap(p => [p.a, p.b, p.f])];
function hacerFigura(tipo) { const f = armarFigura(tipo); return fusionar(f, f.clave || tipo, huesosDe(f)); }
// Se arman todas durante la carga para que nada se trabe en plena partida
function prepararFiguras() { for (const t of ['guecha', 'mujer', 'nino', 'anciana', 'anciano', 'perro']) hacerFigura(t); for (const t in GENTE) for (let i = 0; i < GENTE[t].length; i++) hacerFigura(t); }
