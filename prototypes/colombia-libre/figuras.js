// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Es divertido infiltrarse, pelear con poco y decidir a quién salvar en una misión corta?
// Date: 2026-12-27
// Las figuras: los modelos muiscas de la persona y los españoles, vestidos sobre el mismo esqueleto.
'use strict';
const mate = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85 }, o));
const MAT = {
  acero: mate('#aab4c0', { metalness: .85, roughness: .34 }), aceroOsc: mate('#6d7682', { metalness: .8, roughness: .42 }), oro: mate('#f0b43a', { metalness: 1, roughness: .3, emissive: '#5a3500', emissiveIntensity: .5 }),
  cuero: mate('#5a3824'), cueroOsc: mate('#2e1d14'), madera: mate('#6b4527'), rojo: mate('#9c2420'), rojoOsc: mate('#5e1517'), crema: mate('#d8c79c'), negro: mate('#1d1a1e'), barba: mate('#3a2417', { roughness: 1 }), cana: mate('#6f655b', { roughness: 1 }), azul: mate('#2c3f63'),
  pelo: mate('#54422f', { roughness: 1 }), peloOsc: mate('#2b2119', { roughness: 1 }), ojo: mate('#ffb52e', { emissive: '#ff8a1a', emissiveIntensity: 1.5 }), diente: mate('#efe6d2'), paño: mate('#7b1d1c', { side: THREE.DoubleSide }),
};
const malla = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const torno = (pts, n = 20) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(a[0], a[1])), n);
const tubo = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const MODELO = {}, avisos = [];
let modelosListos = false, errorModelos = '';
window.createImageBitmap = undefined; // texturas del modelo por <img>: así abre con doble clic
async function cargarModelos(avance) {
  const L = new THREE.GLTFLoader(), N = Object.keys(window.MODELOS || {}); let i = 0;
  for (const n of N) {
    const t = atob(MODELOS[n]), a = new Uint8Array(t.length); for (let j = 0; j < t.length; j++) a[j] = t.charCodeAt(j);
    const G = await L.parseAsync(a.buffer, ''); delete MODELOS[n];
    G.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.material.map) o.material.map.anisotropy = 4; } });
    MODELO[n] = G.scene; avance && avance(++i / N.length);
  }
  // Cuerpo base de los españoles: el mismo esqueleto, sin adornos ni ropa muisca
  const b = clonar(MODELO.guecha), fuera = []; b.traverse(o => { if (o.isMesh && !/^(Cuerpo|Cabeza|Ojos)/.test(o.name) && !/^(Cuerpo|Cabeza|Ojos)/.test(o.parent.name)) fuera.push(o); });
  fuera.forEach(o => o.removeFromParent()); MODELO.cuerpo = b; modelosListos = true;
}
// Tiñe piel, tela, guantes y botas según el lugar del cuerpo en la pose de reposo
function vestir(rig, tela, calza, piel) {
  const cl = h => new THREE.Color(h), T = cl(tela), C = cl(calza), S = cl(piel), G = cl('#3b2719'), Bt = cl('#2a1b12');
  rig.cuerpo.traverse(o => {
    if (!o.isMesh) return; const nom = o.name + '|' + o.parent.name;
    if (/Cabeza/.test(nom)) o.material = new THREE.MeshStandardMaterial({ color: S, roughness: .75, normalMap: o.material.normalMap });
    else if (/Cuerpo/.test(nom)) {
      const g = o.geometry.clone(), p = g.attributes.position, c = [], v = new V3(); o.skeleton.update();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); const x = Math.abs(v.x), y = v.y, k = y < .47 ? Bt : y < .98 && x < .27 ? C : x > .43 && y < 1.02 ? G : y > 1.455 && x < .1 ? S : T; c.push(k.r, k.g, k.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); o.geometry = g; o.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
    }
  });
}
function morrion(m, pluma) { // casco de ala levantada en punta, con cresta
  const g = new THREE.Group(), c = malla(torno([[.122, 0], [.124, .05], [.108, .11], [.066, .155], [0, .172]], 22), m); c.scale.z = 1.12; g.add(c);
  const al = new THREE.RingGeometry(.112, .205, 40, 3).rotateX(-Math.PI / 2), p = al.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.abs(z) / r, q = (r - .112) / .093; p.setXYZ(i, x * (1 - q * .22), q * (Math.pow(a, 3) * .085 - (1 - a) * .035), z * (1.1 + q * .16)); }
  al.computeVertexNormals(); const mm = m.clone(); mm.side = THREE.DoubleSide; g.add(malla(al, mm));
  const cr = malla(new THREE.TorusGeometry(.118, .02, 6, 20, Math.PI), m, 0, .055, 0); cr.rotation.y = Math.PI / 2; cr.scale.set(1.08, 1.12, .45); g.add(cr);
  if (pluma) for (let i = 0; i < 5; i++) { const f = malla(new THREE.SphereGeometry(.04, 8, 6), pluma, 0, .13 + .055 * Math.sin(i * .7 + .6), -.05 - i * .055); f.scale.set(.5, .9 - i * .08, 1.3); g.add(f); }
  return g;
}
function barba(m, larga) { const g = new THREE.Group(), b = malla(new THREE.SphereGeometry(.073, 14, 10, 0, TAU, Math.PI * .42, Math.PI * .58), m, 0, 1.565, .033); b.scale.set(.93, larga ? 1.4 : .95, 1.12); const s = malla(new THREE.CapsuleGeometry(.0095, .05, 3, 8).rotateZ(Math.PI / 2), m, 0, 1.592, .112); g.add(b, s); for (const x of [-1, 1]) { const q = malla(new THREE.CapsuleGeometry(.006, .025, 3, 6).rotateZ(Math.PI / 2 + x * .12), m, x * .033, 1.662, .103); g.add(q); } return g; }
function coraza(m, borde) { // peto con arista y faldar
  const g = new THREE.Group(), t = torno([[.158, 1.0], [.168, 1.08], [.192, 1.2], [.2, 1.3], [.178, 1.4], [.1, 1.475], [.085, 1.485]], 26), p = t.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); p.setZ(i, z * .78 + (z > 0 ? Math.max(0, .05 - Math.abs(x) * .55) : 0) + .008); } t.computeVertexNormals(); g.add(malla(t, m));
  const f = malla(torno([[.165, 1.02], [.2, .95], [.222, .87]], 26), m); f.material = m.clone(); f.material.side = THREE.DoubleSide; f.scale.z = .84; g.add(f);
  const c = malla(new THREE.TorusGeometry(.172, .014, 8, 28).rotateX(Math.PI / 2), borde, 0, 1.015, .006); c.scale.z = .84; g.add(c); return g;
}
function gregüescos(a, b) { const g = new THREE.Group(); for (let i = 0; i < 18; i++) { const an = i / 18 * TAU, s = malla(new THREE.SphereGeometry(.052, 8, 8), i % 2 ? a : b, Math.cos(an) * .15, .84, Math.sin(an) * .115); s.scale.set(1, 2.7, 1); s.rotation.y = -an; g.add(s); } return g; }
const hombrera = (m, s) => { const o = malla(new THREE.SphereGeometry(.088, 14, 8, 0, TAU, 0, Math.PI * .6), m, s * .225, 1.41, -.01); o.rotation.z = -s * .6; o.scale.set(1, .95, 1.05); return o; };
function pica() { const g = new THREE.Group(), h = malla(new THREE.CylinderGeometry(.004, .03, .34, 4).rotateY(Math.PI / 4).scale(1, 1, .3).rotateX(Math.PI / 2), MAT.acero, 0, 0, 1.42), s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.1, .02, .2, .13); s.quadraticCurveTo(.22, 0, .2, -.13); s.quadraticCurveTo(.1, -.04, 0, -.05); const f = malla(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }).rotateX(Math.PI / 2), MAT.acero, .01, 0, 1.16); g.add(malla(tubo(.016, .018, 2.3).rotateX(Math.PI / 2), MAT.madera, 0, 0, .12), h, f, malla(new THREE.ConeGeometry(.022, .16, 5).rotateZ(Math.PI / 2), MAT.acero, -.08, 0, 1.14), malla(tubo(.024, .024, .12).rotateX(Math.PI / 2), MAT.rojo, 0, 0, 1.0)); return g; }
function espada(L, m, guarda) { const g = new THREE.Group(), h = malla(new THREE.CylinderGeometry(.006, .026, L, 4).rotateY(Math.PI / 4).scale(1, 1, .28).rotateX(Math.PI / 2), m, 0, 0, .1 + L / 2); g.add(h, malla(tubo(.013, .013, .2 + L * .05).rotateX(Math.PI / 2), MAT.cueroOsc), malla(tubo(.011, .011, .24 + L * .06).rotateZ(Math.PI / 2), guarda, 0, 0, .1), malla(new THREE.SphereGeometry(.026, 10, 8), guarda, 0, 0, -.11 - L * .03)); const a = malla(new THREE.TorusGeometry(.055, .006, 6, 18), guarda, 0, 0, .12); g.add(a); g.userData.hoja = h; return g; }
function rodela() { const g = new THREE.Group(), d = malla(torno([[0, .07], [.12, .058], [.25, .025], [.31, 0], [.31, -.012]], 30).rotateX(Math.PI / 2), MAT.madera.clone()); d.material.color.set('#7c1f1c'); d.material.side = THREE.DoubleSide; g.add(d, malla(new THREE.TorusGeometry(.308, .016, 8, 32), MAT.acero), malla(new THREE.SphereGeometry(.062, 14, 8, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), MAT.acero, 0, 0, .058)); for (const r of [0, Math.PI / 2]) { const c = malla(new THREE.BoxGeometry(.52, .05, .012), MAT.crema, 0, 0, .046); c.rotation.z = r; g.add(c); } return g; }
function ballesta() { const g = new THREE.Group(); g.add(malla(new THREE.BoxGeometry(.05, .06, .8), MAT.madera, 0, 0, .18), malla(new THREE.BoxGeometry(.06, .1, .24), MAT.madera, 0, -.02, -.2)); const a = malla(new THREE.TorusGeometry(.36, .017, 6, 20, 2.1), MAT.aceroOsc, 0, .02, .2); a.rotation.set(-Math.PI / 2, 0, 0); a.geometry.rotateZ(Math.PI / 2 - 1.05); a.rotation.x = Math.PI / 2; g.add(a); const c = malla(tubo(.005, .005, .62).rotateZ(Math.PI / 2), MAT.crema, 0, .03, .38); g.add(c); const v = malla(tubo(.009, .009, .4).rotateX(Math.PI / 2), MAT.crema, 0, .045, .4); v.userData.suelto = 1; g.add(v); g.userData.virote = v; return g; }
function capa(m) { const g = new THREE.PlaneGeometry(.62, 1.0, 12, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / .31, v = (.5 - p.getY(i)); p.setXYZ(i, u * (.2 + v * .13), 1.45 - v, -.13 - v * .1 + (u * u) * .1 + Math.sin(u * 9) * .018 * v); } g.computeVertexNormals(); return malla(g, m); }

// ---- Desgaste: cada golpe deja su marca en el lugar del cuerpo donde cayó
const NM = 12;
const RUIDO = `varying vec3 vRep; uniform vec4 mar[${NM}]; uniform float des; uniform float met;
float hs(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ru3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const PINTA = `
if (des > .005 || mar[0].w > 0.) {
  float n1 = ru3(vRep * 13.), n2 = ru3(vRep * 37.), g = n1 * .65 + n2 * .35;
  float bajo = 1. - smoothstep(.15, 1., vRep.y); // el barro sube desde los pies
  float mugre = smoothstep(.92 - des * .5 - bajo * .22, 1.08 - des * .5 - bajo * .22, g + .2) * min(1., des * 1.6);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.11, .065, .035), vec3(.05, .05, .055), met), mugre * mix(.4, .72, g));
  float gol = 0., raya = 0.;
  for (int i = 0; i < ${NM}; i++) { if (mar[i].w <= 0.) break; vec3 d = vRep - mar[i].xyz; float q = 1. - smoothstep(.3, 1., (length(d) + (n1 - .5) * .07) / mar[i].w); gol = max(gol, q);
    float an = float(i) * 2.4, k = dot(d, vec3(cos(an) * .8, sin(an), .35)); if (vRep.y > 1.5) q *= .5; raya = max(raya, q * smoothstep(.72, .95, sin(k * 190. + n1 * 3.)) * smoothstep(.35, .6, n1 + .15)); }
  vec3 piel = diffuseColor.rgb * mix(vec3(1.), vec3(.5, .2, .27), gol * .9); piel = mix(piel, vec3(.2, .018, .014), raya * .85);
  vec3 hierro = diffuseColor.rgb * mix(1., .3, gol * (.55 + .45 * n2)); hierro = mix(hierro, vec3(.8, .78, .74), raya * .7);
  diffuseColor.rgb = mix(piel, hierro, met);
}`;
function desgastar(f) {
  f.raiz.updateMatrixWorld(true); const inv = f.raiz.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), v = new V3(), M = new Map(), U = f.golpes = { mar: { value: Array.from({ length: NM }, () => new THREE.Vector4(0, 0, 0, 0)) }, des: { value: 0 } };
  f.raiz.traverse(o => {
    if (!o.isMesh || o.geometry.attributes.position.count < 3) return; const g = o.geometry, p = g.attributes.position;
    if (!g.attributes.reposo) { const a = new Float32Array(p.count * 3); m4.multiplyMatrices(inv, o.matrixWorld); if (o.isSkinnedMesh) o.skeleton.update(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(m4).toArray(a, i * 3); } g.setAttribute('reposo', new THREE.BufferAttribute(a, 3)); }
    const w = o.material; if (!w.isMeshStandardMaterial) return; if (!M.has(w)) { const c = w.clone(), met = { value: w.metalness > .5 && !w.metalnessMap ? 1 : 0 }; c.customProgramCacheKey = () => 'desgaste'; c.onBeforeCompile = s => { s.uniforms.mar = U.mar; s.uniforms.des = U.des; s.uniforms.met = met; s.vertexShader = 'attribute vec3 reposo; varying vec3 vRep;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRep = reposo;'); s.fragmentShader = RUIDO + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + PINTA); }; M.set(w, c); } o.material = M.get(w);
  });
  return f;
}
// Lo que se cae al suelo cuando ya no aguanta más golpes
function soltarCasco(f) { const c = f.casco; if (!c || !c.visible) return null; c.updateWorldMatrix(true, true); const o = c.clone(); c.matrixWorld.decompose(o.position, o.quaternion, o.scale); c.visible = false; return o; }
const hacerFigura = tipo => desgastar(armarFigura(tipo));
function armarFigura(tipo) {
  if (tipo === 'perro') return new Perro();
  if (MODELO[tipo] && tipo !== 'cuerpo') {
    const r = new Rig(MODELO[tipo], tipo === 'guecha' ? 'lanza' : tipo === 'anciano' || tipo === 'anciana' ? 'baston' : 'libre'); r.arma = r.base !== 'libre'; return r;
  }
  const base = { soldado: 'espada', ballestero: 'ballesta', piquero: 'lanza', capitan: 'mandoble' }[tipo], r = new Rig(MODELO.cuerpo, base), m = r.b.handR.p0; r.arma = true;
  const pon = (h, o) => r.fija(h, o), enMano = o => { o.position.copy(m); return pon('handR', o); };
  if (tipo === 'soldado') {
    vestir(r, '#8d2723', '#3a3130', '#c99672'); const c = morrion(MAT.acero); c.position.set(0, 1.69, .0); r.casco = pon('head', c); const pe = malla(new THREE.SphereGeometry(.112, 16, 10), MAT.barba, 0, 1.655, -.022); pe.scale.set(.93, 1.05, .95); pon('head', pe); pon('head', barba(MAT.barba));
    pon('chest', coraza(MAT.acero, MAT.cuero)); pon('hips', gregüescos(MAT.rojo, MAT.crema)); for (const s of [1, -1]) pon('chest', hombrera(MAT.acero, s));
    const e = espada(.82, MAT.acero, MAT.aceroOsc); enMano(e); r.hoja = e; const d = rodela(); d.position.copy(r.b.handL.p0).add(new V3(0, .02, .07)); pon('handL', d); r.escudo = true; r.disco = d;
  } else if (tipo === 'piquero') { // lancero: alabarda larga, sin escudo
    vestir(r, '#3d4a63', '#4a2a22', '#c08d68'); const c = morrion(MAT.aceroOsc); c.scale.set(1, .92, 1); c.position.set(0, 1.69, 0); r.casco = pon('head', c); pon('head', barba(MAT.peloOsc)); const pe = malla(new THREE.SphereGeometry(.112, 16, 10), MAT.peloOsc, 0, 1.655, -.022); pe.scale.set(.93, 1.05, .95); pon('head', pe);
    pon('chest', coraza(MAT.cuero, MAT.aceroOsc)); pon('hips', gregüescos(MAT.azul, MAT.crema)); const e = pica(); enMano(e); r.hoja = e;
  } else if (tipo === 'ballestero') {
    vestir(r, '#6a5a35', '#37452f', '#c4906b'); pon('head', barba(MAT.barba));
    const g = new THREE.Group(), a = malla(torno([[.215, -.012], [.2, 0], [.12, .012], [.118, .06], [.09, .11], [0, .125]], 24), MAT.cuero.clone(), 0, 1.7, 0); a.material.side = THREE.DoubleSide; a.scale.z = 1.08; g.add(a); const pl = malla(new THREE.SphereGeometry(.03, 8, 6), MAT.crema, .1, 1.79, -.06); pl.scale.set(.5, .8, 3.4); pl.rotation.x = .5; g.add(pl); a.position.y = .01; pl.position.y -= 1.69; pl.position.z += .0; g.position.y = 1.69; r.casco = pon('head', g);
    const j = malla(torno([[.215, .82], [.185, .95], [.172, 1.05], [.195, 1.22], [.196, 1.32], [.165, 1.42], [.09, 1.48]], 24), MAT.cuero.clone(), 0, 0, .008); j.material.side = THREE.DoubleSide; j.scale.z = .8; pon('chest', j); const ci = malla(new THREE.TorusGeometry(.18, .017, 8, 24).rotateX(Math.PI / 2), MAT.cueroOsc, 0, 1.02, .008); ci.scale.z = .84; pon('chest', ci);
    pon('hips', gregüescos(MAT.cuero, MAT.cueroOsc)); const pe = malla(new THREE.SphereGeometry(.112, 16, 10), MAT.barba, 0, 1.655, -.022); pe.scale.set(.93, 1.05, .95); pon('head', pe); const ca = new THREE.Group(); ca.add(malla(tubo(.055, .045, .36), MAT.cueroOsc)); for (let i = 0; i < 6; i++) ca.add(malla(tubo(.006, .006, .2), MAT.crema, Math.cos(i) * .03, .24, Math.sin(i) * .03)); ca.position.set(-.13, 1.25, -.2); ca.rotation.z = -.5; pon('chest', ca);
    const b = ballesta(); enMano(b); r.hoja = b;
  } else {
    vestir(r, '#23222b', '#7b1d1c', '#c99a78'); const c = morrion(MAT.oro, MAT.rojo); c.position.set(0, 1.69, 0); r.casco = pon('head', c); const pe = malla(new THREE.SphereGeometry(.112, 16, 10), MAT.cana, 0, 1.655, -.022); pe.scale.set(.93, 1.05, .95); pon('head', pe); pon('head', barba(MAT.cana, true));
    pon('chest', coraza(MAT.aceroOsc, MAT.oro)); pon('hips', gregüescos(MAT.negro, MAT.oro)); for (const s of [1, -1]) { const h = hombrera(MAT.aceroOsc, s); h.scale.multiplyScalar(1.22); pon('chest', h); pon('chest', malla(new THREE.TorusGeometry(.075, .01, 6, 18), MAT.oro, s * .27, 1.36, 0)); }
    pon('chest', capa(MAT.paño)); const gl = malla(new THREE.TorusGeometry(.085, .03, 8, 22).rotateX(Math.PI / 2), MAT.crema, 0, 1.5, .005); pon('neck', gl);
    const e = espada(1.18, MAT.acero, MAT.oro); enMano(e); r.hoja = e; r.raiz.scale.setScalar(1.1);
  }
  return r;
}

// Perro de guerra: cuerpo de piezas, patas con cinemática inversa y galope
class Perro {
  constructor() {
    this.raiz = new THREE.Group(); const c = this.c = new THREE.Group(); this.raiz.add(c); this.fase = 0; this.w = 0; this.t = Math.random() * 9; this.pisa = 0; this.ag = 0; this.cab = 0; this.py = 0; this.rx = 0; this.bo = 0;
    const el = (r, x, y, z, sx, sy, sz, m, rx = 0) => { const o = malla(new THREE.SphereGeometry(r, 14, 10), m, x, y, z); o.scale.set(sx, sy, sz); o.rotation.x = rx; return o; };
    c.add(el(.17, 0, 0, .22, .95, 1.2, 1.35, MAT.pelo), el(.14, 0, .02, -.08, .9, 1.02, 1.9, MAT.pelo), el(.14, 0, .0, -.34, .92, 1.08, 1.15, MAT.pelo), el(.14, 0, .1, .02, .5, .7, 3, MAT.peloOsc));
    const co = malla(new THREE.TorusGeometry(.115, .024, 8, 18), MAT.cueroOsc, 0, .15, .42); co.rotation.x = -.9; c.add(co); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, k = malla(new THREE.ConeGeometry(.013, .06, 6), MAT.acero, Math.cos(a) * .14, .15 + Math.sin(a) * .1, .42 - Math.sin(a) * .09); k.rotation.z = a - Math.PI / 2; c.add(k); }
    const h = this.h = new THREE.Group(); h.position.set(0, .16, .42); c.add(h); h.add(el(.1, 0, .03, .05, .95, 1.05, 1.5, MAT.pelo, -.6), el(.1, 0, .12, .16, 1, .95, 1.1, MAT.pelo), el(.06, 0, .085, .28, .95, .75, 1.7, MAT.peloOsc), el(.022, 0, .11, .385, 1, .8, .8, MAT.negro));
    const j = this.j = new THREE.Group(); j.position.set(0, .06, .2); j.add(el(.045, 0, -.01, .08, .9, .5, 1.8, MAT.peloOsc)); for (const s of [1, -1]) j.add(malla(new THREE.ConeGeometry(.009, .03, 5), MAT.diente, s * .022, .015, .135)); h.add(j);
    for (const s of [1, -1]) { const o = malla(new THREE.ConeGeometry(.035, .11, 6), MAT.peloOsc, s * .07, .22, .12); o.rotation.set(-.3, 0, -s * .5); h.add(o, el(.014, s * .05, .145, .235, 1, 1, 1, MAT.ojo)); }
    const q = this.q = new THREE.Group(); q.position.set(0, .08, -.48); const co2 = malla(tubo(.012, .03, .36), MAT.pelo, 0, .0, -.17); co2.rotation.x = -Math.PI / 2; q.add(co2); c.add(q);
    this.p = [[.1, .26, 0], [-.1, .26, .5], [.1, -.34, .55], [-.1, -.34, .05]].map(([x, z, o], i) => { const a = malla(tubo(.052, .034, .27).translate(0, -.135, 0), MAT.pelo), b = malla(tubo(.033, .022, .27).translate(0, -.135, 0), MAT.pelo), f = el(.042, 0, 0, 0, .85, .55, 1.35, MAT.peloOsc); this.raiz.add(a, b, f); return { x, z, o, a, b, f, tr: i > 1 }; });
    this.raiz.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }
  mover(e, dt) {
    dt = Math.min(dt, .1); this.t += dt; const v = e.v || 0, da = e.dano || 0, g = suave(clamp((v - 2.2) / 2.5, 0, 1)); this.w += (clamp(v / .6, 0, 1) - this.w) * (1 - Math.exp(-9 * dt)); const w = this.w, zc = lerp(.95, 2.1, g), ap = lerp(.6, .36, g);
    const an = this.fase; this.fase = (this.fase + v * dt / zc) % 1; this.pisa = v > .4 && this.fase < an ? 1 : 0; const f = this.fase, A = e.acc, u = A ? clamp(A.t / A.d, 0, 1) : 0;
    let ag = 0, sal = 0, boca = .12 + .06 * Math.sin(this.t * 9), ca = Math.sin(this.t * .8) * .12 * (1 - w); if (A && A.n === 'salto') { ag = u < .5 ? suave(u / .5) : Math.max(0, 1 - (u - .5) / .1); sal = u > .5 ? Math.sin(Math.PI * Math.min(1, (u - .5) / .4)) : 0; boca = .6; } if (A && (A.n.startsWith('golpe') || A.n === 'mareo')) { ca = .7 * Math.sin(Math.PI * u); ag = .3 * Math.sin(Math.PI * u); }
    const k = 1 - Math.exp(-22 * dt); this.ag += (ag - this.ag) * k; this.cab += ((e.guardia ? .25 : 0) + w * g * .2 - sal * .5 + (e.mirar ? 0 : 0) - this.cab) * k; this.bo += (boca - this.bo) * k;
    const y = .56 - .2 * this.ag + sal * .3 + w * (.02 * Math.cos(TAU * 2 * f) * (1 - g) + .06 * Math.sin(TAU * f) * g) + Math.sin(this.t * 2.2) * .004; this.py += (y - this.py) * (this.py ? 1 - Math.exp(-28 * dt) : 1); this.rx += (w * g * .13 * Math.cos(TAU * f) - sal * .3 + this.ag * .12 - this.rx) * k;
    this.c.position.y = this.py; this.c.position.z = -this.ag * .1; this.c.rotation.x = this.rx; this.c.rotation.z = Math.sin(TAU * f) * (.03 + .09 * da) * w; this.c.position.y -= da * (.05 + .05 * w * Math.max(0, Math.sin(TAU * f))); this.h.rotation.set(this.cab + da * .3, ca, 0); this.j.rotation.x = this.bo; this.q.rotation.set(e.guardia ? .1 : -.4, Math.sin(this.t * (e.guardia ? 3 : 7)) * .35, 0);
    for (const p of this.p) {
      const of = lerp(p.o, p.tr ? (p.x > 0 ? .5 : .6) : (p.x > 0 ? 0 : .1), g), q = (f + of) % 1, L = zc * ap; let a, h = 0; if (q < ap) a = L * (.5 - q / ap); else { const s = (q - ap) / (1 - ap); a = L * (-.5 + suave(s)); h = Math.sin(Math.PI * s) * lerp(.09, .2, g); }
      a = a * w * (1 - sal) + sal * (p.tr ? -.32 : .36); h = h * w + sal * .34; const hip = new V3(p.x, -.02, p.z).applyEuler(this.c.rotation).add(this.c.position), pie = new V3(p.x * 1.02, .03 + h, p.z + a + (p.tr ? -.04 : .02)), r = doblar(hip, pie, .27, .275, new V3(0, 0, p.tr ? 1 : -1));
      const ab = new V3(0, -1, 0); p.a.position.copy(hip); p.a.quaternion.setFromUnitVectors(ab, r.m.clone().sub(hip).normalize()); p.b.position.copy(r.m); p.b.quaternion.setFromUnitVectors(ab, r.e.clone().sub(r.m).normalize()); p.f.position.copy(r.e).add(new V3(0, 0, .02));
    }
  }
}
