// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Es divertido infiltrarse, pelear con poco y decidir a quién salvar en una misión corta?
// Date: 2026-12-27
'use strict';
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
const STEP = 1 / 60, clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 }, CHEAP = params.get('render') === 'cheap';
let seed; function rng() { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const events = [], $ = q => document.querySelector(q), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---- Pantalla ---------------------------------------------------------------------------
const canvas = $('#game'), ren = new THREE.WebGLRenderer({ canvas, antialias: !CHEAP, powerPreference: 'high-performance' });
ren.setPixelRatio(CHEAP ? .5 : Math.min(devicePixelRatio || 1, 1.6)); ren.shadowMap.enabled = !CHEAP; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.25;
const esc = new THREE.Scene(), cam3 = new THREE.PerspectiveCamera(55, 1, .08, 500);
// En un celular en vertical, el juego entero se dibuja girado: siempre se ve horizontal
let tactil = navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches, gira = false, AN = 0, AL = 0; const mapa = (x, y) => gira ? [y, -x] : [x, y];
function fit() { gira = tactil && innerHeight > innerWidth; AN = gira ? innerHeight : innerWidth; AL = gira ? innerWidth : innerHeight; const a = $('#app'); a.classList.toggle('gira', gira); a.style.setProperty('--vw', AN / 100 + 'px'); a.style.setProperty('--vh', AL / 100 + 'px'); a.style.width = AN + 'px'; a.style.height = AL + 'px'; ren.setSize(AN, AL, false); cam3.aspect = AN / AL; cam3.updateProjectionMatrix(); } addEventListener('resize', fit); fit();
function esTactil() { if (!tactil) { tactil = true; fit(); } }
function pantallaCompleta() { if (!tactil) return; try { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) { /* si el navegador no deja, queda el giro por estilo */ } }
hacerMundo(esc, ren, CHEAP);

// ---- Entrada ----------------------------------------------------------------------------
const down = new Set(), hit = new Set(), pressed = c => hit.has(c); let ratonX = 0, ratonY = 0; const eje = { x: 0, y: 0 };
addEventListener('keydown', e => { startAudio(); if (!e.repeat) { down.add(e.code); hit.add(e.code); } if (['Space', 'Tab'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { down.clear(); if (state && state.h) state.h.apunta = false; if (scene === 'play' && !params.get('manual')) scene = 'pause'; });
addEventListener('contextmenu', e => e.preventDefault());
const fijo = () => document.pointerLockElement === canvas;
function capturar() { if (tactil || fijo() || CHEAP) return; try { const p = canvas.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch (e) { /* sin captura, el ratón gira la cámara igual */ } }
canvas.addEventListener('pointerdown', e => { startAudio(); if (e.pointerType === 'touch') return; if (scene === 'play' && !state.modal) { if (!fijo()) capturar(); const c = 'Mouse' + (e.button === 2 ? 2 : e.button === 1 ? 1 : 0); if (e.button === 1) e.preventDefault(); down.add(c); hit.add(c); } });
addEventListener('pointerup', e => { if (e.pointerType !== 'touch') { down.delete('Mouse0'); down.delete('Mouse1'); down.delete('Mouse2'); } });
addEventListener('wheel', e => { if (scene === 'play' && !state.modal) cam.z = clamp((cam.z || 1) * (1 + Math.sign(e.deltaY) * .08), .55, 1.7); }, { passive: true });
addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
addEventListener('mousemove', e => { if (scene === 'play' && !tactil && !(state && state.modal)) { ratonX += clamp(e.movementX, -120, 120); ratonY += clamp(e.movementY, -120, 120); } });
let suelto = 0; const soltar = () => { if (fijo()) { suelto = performance.now(); document.exitPointerLock(); } };
document.addEventListener('pointerlockchange', () => { if (!params.get('manual') && !fijo() && performance.now() - suelto > 600 && scene === 'play' && !state.modal) scene = 'pause'; });
{ // táctil: palanca, botones y arrastrar para mirar
  const palo = $('#palo'), bola = palo.firstElementChild; let id = null; const mv = e => { const r = palo.getBoundingClientRect(); let [x, y] = mapa((e.clientX - r.left - r.width / 2) / 48, (e.clientY - r.top - r.height / 2) / 48); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } eje.x = x; eje.y = y; bola.style.transform = `translate(${x * 44}px,${y * 44}px)`; };
  palo.onpointerdown = e => { id = e.pointerId; palo.setPointerCapture(id); mv(e); }; palo.onpointermove = e => { if (e.pointerId === id) mv(e); }; palo.onpointerup = palo.onpointercancel = () => { id = null; eje.x = eje.y = 0; bola.style.transform = ''; };
  // cada botón se mantiene pulsado mientras el dedo siga encima; arrastrar desde él también mueve la mirada
  document.querySelectorAll('#tactil [data-c]').forEach(b => { let p = null; const c = b.dataset.c, fin = e => { if (p && e.pointerId === p[0]) { p = null; down.delete(c); b.classList.remove('on'); } };
    b.onpointerdown = e => { e.preventDefault(); startAudio(); esTactil(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* puntero simulado */ } p = [e.pointerId, e.clientX, e.clientY]; hit.add(c); down.add(c); b.classList.add('on'); };
    b.onpointermove = e => { if (!p || e.pointerId !== p[0]) return; const [x, y] = mapa(e.clientX - p[1], e.clientY - p[2]); p[1] = e.clientX; p[2] = e.clientY; if (c === 'KeyF' || c === 'KeyL') { ratonX += x * 2.2; ratonY += y * 1.8; } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = fin; });
  let u = null; canvas.addEventListener('touchstart', esTactil, { passive: true }); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') esTactil(); });
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') u = [e.pointerId, e.clientX, e.clientY]; }); canvas.addEventListener('pointermove', e => { if (u && e.pointerId === u[0]) { const [x, y] = mapa(e.clientX - u[1], e.clientY - u[2]); ratonX += x * 2.2; ratonY += y * 1.8; u[1] = e.clientX; u[2] = e.clientY; } }); const fu = e => { if (u && e.pointerId === u[0]) u = null; }; addEventListener('pointerup', fu); addEventListener('pointercancel', fu);
}

// ---- Sonido -----------------------------------------------------------------------------
let audio = null, muted = false, ruidoB = null;
function startAudio() { if (!audio) { try { const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)(), out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume; out.connect(ac.destination); audio = { ac, out }; } catch (e) { return; } } if (audio.ac.state === 'suspended') audio.ac.resume(); }
function setMuted(m) { muted = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; } addEventListener('tune', () => setMuted(muted));
function tone(f, d, type = 'sine', vol = .3, f2 = 0, at = .005) { if (!audio || muted) return; const t = audio.ac.currentTime, o = audio.ac.createOscillator(), g = audio.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0006, t + d); o.connect(g).connect(audio.out); o.start(t); o.stop(t + d); }
function soplo(d, f, vol = .3, q = 1, f2 = 0) { if (!audio || muted || !audio.ac.createBuffer) return; const ac = audio.ac; if (!ruidoB) { ruidoB = ac.createBuffer(1, 48000, 48000); const a = ruidoB.getChannelData(0); let s = 1; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 1073741823 - 1; } } const t = ac.currentTime, b = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = ruidoB; b.loop = true; k.type = 'bandpass'; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (f2) k.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); b.connect(k).connect(g).connect(audio.out); b.start(t); b.stop(t + d); }
const SON = {
  parada: () => { tone(220, .16, 'triangle', .4, 150); soplo(.09, 1500, .35); }, desvio: () => { tone(1480, .5, 'triangle', .22, 1400); tone(2220, .6, 'sine', .14); tone(180, .2, 'triangle', .4, 90); }, silbido: () => { tone(1500, .22, 'sine', .16, 2100, .03); setTimeout(() => tone(2100, .3, 'sine', .16, 1500, .03), 230); },
  paso: v => soplo(.09, 260, .1 * v, .8), silba: () => soplo(.2, 700, .3, 1.2, 2200), golpe: () => { tone(130, .16, 'triangle', .5, 55); soplo(.1, 900, .35); }, escudo: () => { tone(310, .22, 'triangle', .3, 240); tone(1240, .3, 'square', .05); soplo(.07, 2400, .3); }, acero: () => { tone(1850, .35, 'triangle', .12, 1700); tone(2630, .28, 'sine', .08); }, duda: () => tone(420, .22, 'triangle', .18, 520), visto: () => { tone(560, .14, 'sawtooth', .14); setTimeout(() => tone(840, .3, 'sawtooth', .14), 110); },
  cuerno: () => { tone(174, 1.7, 'sawtooth', .2, 180, .2); tone(262, 1.7, 'sawtooth', .1, 268, .25); }, dardo: () => soplo(.16, 1800, .25, 3, 3200), virote: () => { tone(190, .1, 'square', .2, 90); soplo(.12, 2600, .25); }, toma: () => { tone(660, .12, 'sine', .2); setTimeout(() => tone(990, .25, 'sine', .2), 80); }, cura: () => { tone(392, .5, 'sine', .18, 440, .1); }, ofrenda: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .9, 'sine', .16), i * 130)), nivel: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .5, 'triangle', .2), i * 110)), herido: () => { tone(110, .25, 'sawtooth', .3, 60); soplo(.12, 500, .4); }, cae: () => { tone(80, .35, 'sine', .5, 40); soplo(.25, 200, .3); }, ladra: () => { tone(230, .13, 'sawtooth', .22, 120); soplo(.1, 700, .3); }, esquiva: () => soplo(.2, 500, .22, .8, 1100), madera: () => { soplo(.2, 320, .5); tone(95, .2, 'square', .2, 60); },
};
const FLAUTA = [440, 523, 587, 659, 784, 880];
function musica(dt) { const s = state; s.mus = (s.mus || 0) - dt; if (s.mus > 0) return; const pelea = s.ents.some(e => e.esp && e.est === 'pelea' && dist(e, s.h) < 18); s.beat = (s.beat || 0) + 1; if (pelea) { s.mus = .27; const b = s.beat % 8; if ([0, 3, 4, 6].includes(b)) tone(b % 4 ? 105 : 74, .22, 'sine', b ? .3 : .5, 45); if (b % 2) soplo(.04, 3800, .07, 2); } else { s.mus = .9 + rng() * 1.2; if (rng() < .45) { const f = FLAUTA[Math.floor(rng() * 6)] * (rng() < .3 ? .5 : 1); tone(f, 1.6, 'sine', .05, f * 1.005, .25); soplo(1.1, f * 2, .012, 9); } else if (rng() < .7) for (let i = 0; i < 3; i++) setTimeout(() => tone(4100, .045, 'sine', .018), i * 75); if (rng() < .3) soplo(2.4, 320, .035, .6, 480); } }

// ---- Estado -----------------------------------------------------------------------------
let scene, state, guardado = null; const cam = { yaw: Math.PI, pit: .42, pitA: .06, z: 1, vista: 0 };
const VISTAS = [{ n: 'Cámara normal', d: 1, p: 0 }, { n: 'Cámara desde arriba', d: 1.6, p: .5 }, { n: 'Cámara cercana', d: .68, p: -.18 }];
const ESPACIOS = 5, enBolsa = b => Math.ceil(b.dardo / 3) + Math.ceil(b.hierba / 2) + b.llave;
const ENEMIGOS = [ // tipo, ruta de ronda
  ['soldado', [[-4.5, 32.5], [4.6, 32.2]]], ['soldado', [[0, 18.6], [-3.6, 11.5], [2.4, 11.2]]], ['perro', [[2.4, 24], [-4, 24.5]]], ['ballestero', [[2.2, 2.6], [-1.8, 4.4]]],
  ['soldado', [[-4.6, 0], [-5.6, -6.4], [2.6, -8.4], [5.6, -2]], { llave: 1 }], ['ballestero', [[9.4, -9.6], [14.2, -11.4], [12, -7.4]]], ['perro', [[7.4, 3.6], [6.6, -5.4]]], ['soldado', [[-13.6, 10.2], [-5.4, 11.6]]],
];
const VIDA = { soldado: 'vida_soldado', ballestero: 'vida_ballestero', perro: 'vida_perro', capitan: 'vida_capitan' };
function ente(tipo, x, z, r, o) { return Object.assign({ id: state.ents.length, tipo, x, z, px: x, pz: z, r, pr: r, vx: 0, vz: 0, v: 0, hp: 100, acc: null, est: 'quieto', tm: 0 }, o); }
function reset() {
  seed = Number(params.get('seed')) || CONFIG.seed; cam.yaw = Math.PI; cam.pit = tune.cam_altura + VISTAS[cam.vista].p; cam.pitA = .06;
  state = { t: 0, score: 0, gained: '', ents: [], proy: [], bolsa: { dardo: 3, hierba: 1, llave: 0 }, xp: 0, nivel: 1, fuerza: 1, sigilo: 1, vidaMax: tune.vida, cajas: {}, libres: null, cap: 'espera', modal: null, voces: [], voz: null, lento: 0, ayuda: null, dichas: {}, derribos: 0, migas: [], punto: 0 };
  const s = state; s.ents.push(s.h = ente('guecha', 0, 50, Math.PI, { hp: s.vidaMax, al: tune.aliento, combo: 0, cola: null, inv: 0, agachado: false, apunta: false, tension: 0 })); s.ents.push(ente('anciano', 1.7, 48.2, -2.3, { est: 'habla' }));
  for (const [t, ruta, da] of ENEMIGOS) s.ents.push(ente(t, ruta[0][0], ruta[0][1], Math.PI * rng() * 2, { esp: 1, hp: tune[VIDA[t]], max: tune[VIDA[t]], est: 'ronda', ruta, i: 1, esp2: 1 + rng() * 2, sus: 0, cd: 1, guardia: 2, da: da || (t === 'perro' ? {} : rng() < .5 ? { dardo: 1 } : { hierba: 1 }) }));
  s.ents.push(ente('capitan', ARENA.x + 2.6, ARENA.z - 1.6, 2.27, { esp: 1, hp: tune.vida_capitan, max: tune.vida_capitan, est: 'ronda', ruta: [[ARENA.x + 2.6, ARENA.z - 1.6]], i: 0, esp2: 1, sus: 0, cd: 1.5, guardia: 0 }));
  s.ents.push(ente('mujer', JAULA.x - .7, JAULA.z - .3, .5, { est: 'preso', fam: 1 }), ente('nino', JAULA.x + .1, JAULA.z + .75, .1, { est: 'preso', fam: 1 }), ente('anciana', JAULA.x + .75, JAULA.z - .1, -.4, { est: 'preso', fam: 1 }), ente('guecha', JAULA.x - .15, JAULA.z - 1, .2, { est: 'preso', ali: 1 }), ente('guecha', JAULA.x + .8, JAULA.z - .95, -.3, { est: 'preso', ali: 1 }));
  di('Anciano', 'Sobrino, llegaron de noche. Tomaron la aldea y tienen a tu familia en una jaula.', 5.5); di('Anciano', 'Ve agachado por la hierba alta. Ellos ven bien de frente, pero no a su espalda.', 5.5); di('Anciano', 'Uno de los que hacen ronda lleva la llave. Que Bachué te cuide.', 4.5);
  guardar();
}
function guardar() { const h = state.h; delete state.h; guardado = JSON.stringify(state); state.h = h; }
function cargar() { state = JSON.parse(guardado); state.h = state.ents[0]; state.h.hp = state.vidaMax; state.h.acc = null; state.h.apunta = state.h.defensa = false; state.combo = 0; state.h.tm = 0; state.voces = []; state.voz = null; cam.yaw = state.h.r; }
function di(n, t, d = 4) { state.voces.push({ n, t, d }); }
function unaVez(k, n, t, d) { if (!state.dichas[k]) { state.dichas[k] = 1; di(n, t, d); } }
function ayuda(k, t, d = 7) { if (!state.dichas['a' + k]) { state.dichas['a' + k] = 1; state.ayuda = { t, d }; } }
const tec = (a, b) => tactil ? b : a;

// ---- Movimiento común ---------------------------------------------------------------------
function andar(e, dx, dz, vel, dt, mira, ac = tune.aceleracion) {
  const k = 1 - Math.exp(-ac * dt); e.vx += (dx * vel - e.vx) * k; e.vz += (dz * vel - e.vz) * k; if (e.acc && e.acc.n === 'otea') mira = null; e.v = Math.hypot(e.vx, e.vz); if (e.v < .03) e.vx = e.vz = e.v = 0;
  e.x += e.vx * dt; e.z += e.vz * dt; if (mira !== null && mira !== undefined) { const q = e === state.h || e.est === 'pelea' ? tune.giro : tune.giro * .5, m = angDif(e.r, mira) * (1 - Math.exp(-q * dt)); e.r += e === state.h ? m : clamp(m, -5.5 * dt, 5.5 * dt); }
  if (e.est !== 'preso') { for (const o of state.ents) { if (o === e || o.est === 'muerto' || o.est === 'preso' || o.fam || e.fam) continue; const x = e.x - o.x, z = e.z - o.z, d = Math.hypot(x, z), m = o.tipo === 'capitan' || e.tipo === 'capitan' ? .85 : .72; if (d < m && d > 1e-4) { const q = o === state.h ? 1 : .5; e.x += x / d * (m - d) * q; e.z += z / d * (m - d) * q; } } choca(e, .32, !state.libres); }
}
const frente = (e, o) => Math.abs(angDif(e.r, Math.atan2(o.x - e.x, o.z - e.z)));
function hacer(e, n, d, o) { e.acc = Object.assign({ n, t: 0, d }, o); }

// ---- Héroe --------------------------------------------------------------------------------
// d: duración, h: momento del golpe, a: abertura a cada lado, f: fuerza, r: alcance extra, emp: empuje, rompe: abre la guardia
const GOLPES = {
  atq1: { d: .46, h: .19, a: .6, f: 1, r: .15 }, atq2: { d: .5, h: .22, a: 1.3, f: 1 }, culata: { d: .46, h: .2, a: .8, f: .9, emp: 3 }, atq3: { d: .66, h: .32, a: .8, f: 1.5, emp: 4 },
  pesado: { d: .86, h: .45, a: .75, f: 2.1, rompe: 1, emp: 5, n: 'Golpe fuerte' }, patada: { d: .62, h: .28, a: .8, f: .7, r: -.35, rompe: 1, emp: 11, n: 'Patada' }, giro: { d: .82, h: .34, a: 3.2, f: 1.7, r: .2, rompe: 1, emp: 7, n: 'Giro' }, salto: { d: 1, h: .54, a: 1, f: 3, r: .2, rompe: 1, emp: 6, emb: 8, n: 'Salto' },
  embiste: { d: .7, h: .3, a: .6, f: 1.7, r: .4, rompe: 1, emp: 6, emb: 9, n: 'Embestida' }, contra: { d: .5, h: .2, a: 1.2, f: 2.2, r: .2, rompe: 1, emp: 6, n: 'Contragolpe' },
};
const SERIES = [['atq1', 'atq2', 'culata', 'atq3'], ['atq2', 'culata', 'atq1', 'atq3'], ['culata', 'atq1', 'atq2', 'atq3']], CIERRE = ['pesado', 'patada', 'giro', 'salto'];
function objetivoGolpe(h, dir, max = 4.2) { let m = null, mp = 1e9; for (const e of state.ents) { if (!e.esp || e.est === 'muerto') continue; const d = dist(e, h), a = Math.abs(angDif(dir, Math.atan2(e.x - h.x, e.z - h.z))); if (d > max || a > 1.35 && d > 1.6) continue; const p = d + a * 1.6; if (p < mp) { mp = p; m = e; } } return m; }
const derribable = (e, h) => e.esp && e.est !== 'muerto' && e.est !== 'pelea' && dist(e, h) < 2 && Math.abs(angDif(e.r, Math.atan2(h.x - e.x, h.z - e.z))) > 1.65 && seVen(e.x, e.z, h.x, h.z) && !(e.tipo === 'capitan' && e.sorpresa);
function heroe(h, dt) {
  const s = state; const sen = tune.cam_sens * (h.apunta ? .5 : 1); cam.yaw -= ratonX * .0024 * sen; if (h.apunta) cam.pitA = clamp(cam.pitA + ratonY * .0019 * sen, -.5, .7); else cam.pit = clamp(cam.pit + ratonY * .0019 * sen, -.2, 1.25); if (Math.abs(ratonX) > 1) h.tCam = 0; ratonX = ratonY = 0; h.tCam = (h.tCam || 0) + dt;
  cam.yaw += ((down.has('ArrowLeft') ? 1 : 0) - (down.has('ArrowRight') ? 1 : 0)) * 2.3 * dt; { const q = ((down.has('ArrowDown') ? 1 : 0) - (down.has('ArrowUp') ? 1 : 0)) * 1.2 * dt; if (h.apunta) cam.pitA = clamp(cam.pitA + q * .6, -.5, .7); else cam.pit = clamp(cam.pit + q, -.2, 1.25); }
  if (pressed('KeyV')) { cam.vista = (cam.vista + 1) % 3; cam.z = 1; cam.pit = tune.cam_altura + VISTAS[cam.vista].p; ayudaYa(VISTAS[cam.vista].n); }
  let ix = eje.x + (down.has('KeyD') ? 1 : 0) - (down.has('KeyA') ? 1 : 0), iy = -eje.y + (down.has('KeyW') ? 1 : 0) - (down.has('KeyS') ? 1 : 0), l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; l = 1; }
  const sn = Math.sin(cam.yaw), cs = Math.cos(cam.yaw), dx = sn * iy - cs * ix, dz = cs * iy + sn * ix, dirI = l > .1 ? Math.atan2(dx, dz) : null;
  h.inv = Math.max(0, h.inv - dt); h.tension = Math.max(0, h.tension - dt); h.sinRec = Math.max(0, (h.sinRec || 0) - dt); if (!h.sinRec) h.al = Math.min(tune.aliento, h.al + tune.aliento_rec * dt);
  const peligro = s.ents.some(e => e.esp && e.est === 'pelea' && dist(e, h) < 13); if (peligro) h.tension = 1.5;
  if (pressed('KeyC') || pressed('ControlLeft')) { h.agachado = !h.agachado; }
  const F = down.has('KeyF'), quiereDef = down.has('Mouse2') || down.has('KeyL'), fuerte = pressed('KeyR') || pressed('KeyK') || pressed('Mouse1'); let golpe = pressed('Mouse0') || pressed('KeyJ'); const A = h.acc;
  h.tCad = Math.max(0, (h.tCad || 0) - dt); h.contra = Math.max(0, (h.contra || 0) - dt); h.tDef = h.defensa ? h.tDef + dt : 0; if (s.tCombo > 0 && (s.tCombo -= dt) <= 0) s.combo = 0;
  // dardo: mantener para apuntar, soltar (o golpear) para lanzar; defender o esquivar lo cancela
  if (!F) h.noAp = 0; let lanza = false;
  if (h.apunta) { h.tAp += dt; h.pulso = clamp(h.pulso + (h.v > .6 ? -1.4 : 1 / tune.punteria) * dt, h.v > .6 ? Math.min(h.pulso, .35) : 0, 1); if (A) h.apunta = false; else if (quiereDef || pressed('Space')) { h.apunta = false; h.noAp = 1; } else if (golpe || !F) { h.apunta = false; if (h.tAp > .2) lanza = true; else ayudaYa(tec('Mantén <kbd>F</kbd> para apuntar y suelta para lanzar', 'Mantén Dardo para apuntar y suelta para lanzar')); golpe = false; } }
  else if (F && !h.noAp && !A) { if (s.bolsa.dardo > 0) { h.apunta = true; h.tAp = 0; h.pulso = .1; cam.pitA = .06; h.agachado = false; } else if (pressed('KeyF')) ayudaYa('No te quedan dardos'); }
  h.defensa = quiereDef && !h.apunta && h.al > 0 && !h.sinGuardia && (!A || A.n === 'para' || A.n === 'desvia'); h.sinGuardia = Math.max(0, (h.sinGuardia || 0) - dt); if (h.defensa) { h.agachado = false; h.tension = Math.max(h.tension, .4); h.sinRec = Math.max(h.sinRec, .1); }
  let vel = 0, mx = 0, mz = 0, mira = null, ac = tune.aceleracion;
  if (A) {
    A.t += dt; const u = A.t / A.d;
    if (A.g !== undefined) {
      const G = GOLPES[A.g], e = A.obj !== null && A.obj !== undefined ? s.ents[A.obj] : null; if (e && e.est !== 'muerto' && A.t < G.h) A.dir = Math.atan2(e.x - h.x, e.z - h.z); mira = A.dir;
      if (A.t > G.h * .25 && A.t < G.h + .05) { const q = e ? clamp((dist(e, h) - 1.45) * 9, 0, G.emb || 9) : G.emb ? G.emb * .7 : 2.4; mx = Math.sin(A.dir); mz = Math.cos(A.dir); vel = q; ac = 30; }
      if (!A.dio && A.t >= G.h) { A.dio = 1; SON.silba(); golpear(h, G); } if (u > .25) { if (golpe) h.cola = 'L'; if (fuerte) h.cola = 'F'; }
      if (h.cola && A.dio && A.t > G.h + (A.d - G.h) * .42) { const t = h.cola; h.cola = null; h.acc = null; atacar(h, dirI, t); }
      else if (pressed('Space') && u > .25) { h.acc = null; h.cola = null; esquivar(h, dirI); } else if (quiereDef && A.dio && u > .6) { h.acc = null; h.cola = null; }
    } else if (A.n === 'esquiva') { mx = A.mx; mz = A.mz; vel = A.vel * 1.5 * (1 - u * u); ac = 60; const o = h.tension ? objetivoGolpe(h, h.r, 6) : null; mira = o ? Math.atan2(o.x - h.x, o.z - h.z) : A.atras ? null : Math.atan2(mx, mz); if (golpe) h.cola = 'L'; if (fuerte) h.cola = 'F'; }
    else if (A.n === 'para' || A.n === 'desvia') { mira = A.dir; if (A.n === 'desvia' && (golpe || fuerte)) { h.acc = null; atacar(h, dirI, 'L'); } }
    else if (A.n === 'silba') { if (!A.dio && A.t > .2) { A.dio = 1; silbar(h); } }
    else if (A.n === 'remate') { const e = s.ents[A.obj]; mira = Math.atan2(e.x - h.x, e.z - h.z); if (dist(e, h) > 1.1) { mx = Math.sin(mira); mz = Math.cos(mira); vel = 3; } if (!A.dio && A.t > .36) { A.dio = 1; SON.golpe(); s.pausa = .08; chispa(e.x, .9, e.z, '#f4d9a8', 14); e.golpeDe = h.r; matar(e); ganar(45); } }
    else if (A.n === 'sigilo') { const e = s.ents[A.obj]; mira = Math.atan2(e.x - h.x, e.z - h.z); if (dist(e, h) > 1.05) { mx = Math.sin(mira); mz = Math.cos(mira); vel = 3; } if (!A.dio && A.t > .27) { A.dio = 1; SON.golpe(); if (e.tipo === 'capitan') { e.sorpresa = 1; danar(e, e.max * .3, h, 1); alertar(e, 1); } else { matar(e); s.derribos++; ganar(40); } } }
    else if (A.n === 'dardo') { mira = A.dir; if (!A.dio && A.t > .17) { A.dio = 1; lanzar(h, A); } } else if (A.n === 'cura') { vel = l * 1.3; mx = l ? dx / l : 0; mz = l ? dz / l : 0; mira = dirI; if (!A.dio && u > .6) { A.dio = 1; h.hp = Math.min(s.vidaMax, h.hp + tune.cura_hierba); SON.cura(); } }
    if (h.acc === A && A.t >= A.d) { h.acc = null; if (h.cola) { const t = h.cola; h.cola = null; if (A.n === 'esquiva' && A.fina) h.contra = .5; atacar(h, dirI, t); } }
  } else {
    let corre = (down.has('ShiftLeft') || down.has('ShiftRight') || (tactil && l > .94)) && l > .1 && !h.apunta && !h.defensa; if (corre && h.al <= 1) h.agotado = .8; h.agotado = Math.max(0, (h.agotado || 0) - dt); if (h.agotado) corre = false; if (corre) { h.agachado = false; if (peligro) h.al = Math.max(0, h.al - tune.costo_correr * dt), h.sinRec = .3; }
    h.corre = corre; vel = l * (h.apunta ? 1.5 : h.defensa ? 1.7 : h.agachado ? tune.vel_agachado : corre ? tune.vel_correr : tune.vel_andar); if (l > .1) { mx = dx / l; mz = dz / l; }
    const cerca = h.tension && !corre && !h.agachado ? objetivoGolpe(h, dirI ?? h.r, 6) : null; mira = h.apunta ? cam.yaw : h.defensa && !cerca ? cam.yaw : cerca && cerca.est === 'pelea' ? Math.atan2(cerca.x - h.x, cerca.z - h.z) : dirI; if (cerca) vel = Math.min(vel, h.defensa ? 1.7 : 2.9);
    if (pressed('Space')) esquivar(h, dirI);
    else if (lanza) tirarDardo(h);
    else if (fuerte) atacar(h, dirI, 'F');
    else if (golpe) { const v = s.ents.find(e => derribable(e, h)); if (v) derribar(h, v); else atacar(h, dirI, 'L'); }
    else if (pressed('KeyQ')) { if (s.bolsa.hierba > 0 && h.hp < s.vidaMax) { s.bolsa.hierba--; hacer(h, 'cura', 1); } else ayudaYa(s.bolsa.hierba ? 'Tu salud está completa' : 'No te quedan hierbas'); }
    else if (pressed('KeyG') && !(h.tSil > s.t)) { h.tSil = s.t + 3; hacer(h, 'silba', .8); }
    else if (pressed('KeyE') && s.uso) usar(s.uso);
  }
  andar(h, mx, mz, vel, dt, mira, ac); h.oculto = h.agachado && enMata(h.x, h.z);
  if (down.size && h.tCam > 1.6 && h.v > 1 && !h.tension && !h.apunta && dirI !== null) cam.yaw += angDif(cam.yaw, h.r) * (1 - Math.exp(-.8 * dt)) * Math.max(0, Math.cos(angDif(cam.yaw, h.r)));
  if (h.tension && h.tCam > 1.1 && !h.apunta) { const o = objetivoGolpe(h, cam.yaw, 9) || s.ents.find(e => e.esp && e.est === 'pelea' && dist(e, h) < 7); if (o && o.est === 'pelea') { const a = angDif(cam.yaw, Math.atan2(o.x - h.x, o.z - h.z)); if (Math.abs(a) > .5) cam.yaw += (a - Math.sign(a) * .5) * (1 - Math.exp(-2 * dt)); } }
  const m = s.migas, u = m[m.length - 1]; if (!u || Math.hypot(u[0] - h.x, u[1] - h.z) > .6) { m.push([h.x, h.z]); if (m.length > 60) m.shift(); }
}
function ayudaYa(t) { state.ayuda = { t, d: 2.2 }; }
function atacar(h, dirI, t) { // t: 'L' ligero, 'F' fuerte. La cadena de ligeros decide qué movimiento sale
  if (h.al < 4) { ayudaYa('Sin aliento'); return; } const c = h.tCad > 0 ? h.cad || 0 : 0; let n;
  if (h.contra > 0) { n = 'contra'; h.contra = 0; h.cad = 1; } else if (h.corre && h.v > 4) { n = 'embiste'; h.cad = 1; } else if (t === 'F') { n = CIERRE[c]; h.cad = 0; } else { if (!c) h.serie = ((h.serie ?? -1) + 1) % 3; n = SERIES[h.serie][c]; h.cad = (c + 1) % 4; }
  const G = GOLPES[n]; h.corre = false; h.tCad = h.cad ? G.d + .4 : 0; h.al = Math.max(0, h.al - tune.costo_golpe * (G.rompe && n !== 'contra' ? 1.7 : 1)); h.sinRec = .5; h.agachado = false;
  const dir = dirI ?? (h.tension ? h.r : cam.yaw), o = objetivoGolpe(h, dir, G.emb ? 5.5 : 4.2); hacer(h, n, G.d, { g: n, dir: o ? Math.atan2(o.x - h.x, o.z - h.z) : dir, obj: o ? o.id : null });
}
const ESQ = .36; function esquivar(h, dirI) { if (h.al < 8) { ayudaYa('Sin aliento'); return; } h.al = Math.max(0, h.al - tune.costo_esquiva); h.sinRec = .6; h.agachado = false; const a = dirI ?? h.r + Math.PI; h.inv = tune.esquiva_segura; hacer(h, 'esquiva', ESQ, { mx: Math.sin(a), mz: Math.cos(a), atras: dirI === null, vel: (dirI === null ? tune.esquiva_atras : tune.esquiva_dist) / ESQ }); SON.esquiva(); }
function silbar(h) { SON.silbido(); let n = 0; for (const e of state.ents) if (e.esp && e.tipo !== 'capitan' && (e.est === 'ronda' || e.est === 'duda') && dist(e, h) < 13) { e.est = 'duda'; e.te = .5; e.sus = Math.max(e.sus, .5); e.ux = h.x; e.uz = h.z; n++; } ayudaYa(n ? 'Alguien viene a mirar. Escóndete' : 'Nadie te oyó'); }
function derribar(h, e) { h.agachado = false; hacer(h, 'sigilo', .85, { obj: e.id }); e.preso2 = .5; h.inv = .5; }
function golpear(h, G) {
  const s = state; let dio = 0; for (const e of s.ents) { if (!e.esp || e.est === 'muerto') continue; if (dist(e, h) < tune.alcance_lanza + (G.r || 0) + (e.tipo === 'capitan' ? .25 : 0) && frente(h, e) < G.a) { const sinVer = e.est !== 'pelea' ? 2 : 1, bono = 1 + Math.min(.42, (s.combo || 0) * tune.combo_bono); if (danar(e, tune.dano_lanza * G.f * s.fuerza * sinVer * bono, h, G.rompe)) { dio++; if (G.emp && e.est !== 'muerto') { const a = Math.atan2(e.x - h.x, e.z - h.z), q = e.tipo === 'capitan' ? .35 : 1; e.vx += Math.sin(a) * G.emp * q; e.vz += Math.cos(a) * G.emp * q; } } } }
  if (dio) { s.pausa = G.rompe ? .075 : .04; s.combo = (s.combo || 0) + dio; s.tCombo = 2.4; s.golpeN = G.n || ''; s.sacude = G.rompe ? .3 : .12; }
}
// El dardo va a donde señala la mira: se sigue la línea desde la cámara hasta lo primero que toca
const altoDe = e => e.tipo === 'perro' ? .95 : e.tipo === 'capitan' ? 1.98 : 1.84;
function toca(x, y, z, R) { for (const e of state.ents) if (e.esp && e.est !== 'muerto' && Math.hypot(e.x - x, e.z - z) < (e.tipo === 'perro' ? R + .15 : R)) { const h = y - alto(e.x, e.z); if (h > 0 && h < altoDe(e)) return e; } return null; }
function puntoMira() { const h = state.h; cam3.updateMatrixWorld(); const d = cam3.getWorldDirection(new V3()), p = cam3.position, ini = Math.max(.5, (h.x - p.x) * d.x + (h.z - p.z) * d.z + .4); let q = 32, e = null; for (let t = ini; t < 32; t += .16) { const x = p.x + d.x * t, y = p.y + d.y * t, z = p.z + d.z * t; e = toca(x, y, z, .38); if (e || y < alto(x, z) || CASAS.some(c => Math.hypot(c.x - x, c.z - z) < c.r - .5 && y < 4.5)) { q = t; break; } } return { x: p.x + d.x * q, y: p.y + d.y * q, z: p.z + d.z * q, e }; }
function tirarDardo(h) { const m = puntoMira(), er = (1 - h.pulso) * .075, a = rng() * TAU; hacer(h, 'dardo', .5, { dir: Math.atan2(m.x - h.x, m.z - h.z), m, ea: Math.cos(a) * er, eb: Math.sin(a) * er }); state.bolsa.dardo--; }
function lanzar(h, A) { const y = alto(h.x, h.z) + 1.5, x = h.x + Math.sin(A.dir) * .5, z = h.z + Math.cos(A.dir) * .5, d = new V3(A.m.x - x, A.m.y - y, A.m.z - z).normalize(), a = Math.atan2(d.x, d.z) + A.ea, l = Math.hypot(d.x, d.z), V = 30; state.proy.push({ x, y, z, vx: Math.sin(a) * l * V, vz: Math.cos(a) * l * V, vy: (d.y + A.eb) * V, mio: 1, t: 0 }); SON.dardo(); }
function herir(n, de) { const s = state, h = s.h; if (h.est === 'muerto' || s.libreFin) return false; if (h.inv > 0) { if (h.acc && h.acc.n === 'esquiva' && !h.acc.fina) { h.acc.fina = 1; s.lento = .55; h.al = Math.min(tune.aliento, h.al + 18); } return false; }
  if (h.defensa) { const a = de.id === undefined ? Math.atan2(-de.vx, -de.vz) : Math.atan2(de.x - h.x, de.z - h.z); if (Math.abs(angDif(h.r, a)) < 1.45) { // la lanza en medio: justo a tiempo desvía, si no, aguanta con aliento
    const E = de.tipo ? de : null, X = h.x + Math.sin(a) * .55, Z = h.z + Math.cos(a) * .55;
    if (h.tDef < tune.defensa_perfecta) { SON.desvio(); chispa(X, 1.3, Z, '#ffe2a0', 16); s.lento = .4; h.contra = 1; h.al = Math.min(tune.aliento, h.al + 15); h.inv = .3; hacer(h, 'desvia', .4, { dir: a }); if (E) { E.acc = null; E.turno = 0; E.cd = 1.4; E.guardia = 0; E.aturde = E.tipo === 'capitan' ? 1 : 1.7; hacer(E, 'mareo', E.aturde); } s.aviso2 = { t: 'Desvío perfecto', d: 1 }; return false; }
    h.al -= n * tune.defensa_costo; h.sinRec = .7; SON.parada(); chispa(X, 1.2, Z, '#ffe2a0', 7); h.vx = -Math.sin(a) * 2.2; h.vz = -Math.cos(a) * 2.2; h.inv = .15; hacer(h, 'para', .26, { dir: a }); if (h.al > 0) return false; h.al = 0; h.defensa = false; h.sinGuardia = 1; s.aviso2 = { t: 'Guardia rota', d: 1 }; n *= .5; } }
  h.hp -= n; s.combo = 0; h.tCad = 0; SON.herido(); s.dolor = .35; h.inv = .45; h.cola = null; h.agachado = false; { const q = angDif(h.r, Math.atan2(de.x - h.x, de.z - h.z)); hacer(h, Math.abs(q) < .5 ? 'golpe' : q > 0 ? 'golpeI' : 'golpeD', .4); } const a = Math.atan2(h.x - de.x, h.z - de.z); h.vx = Math.sin(a) * 5; h.vz = Math.cos(a) * 5; if (h.hp <= 0) { h.hp = 0; h.est = 'muerto'; h.acc = null; SON.cae(); } return true; }

// ---- Españoles ----------------------------------------------------------------------------
function danar(e, n, de, rompe) {
  if (e.est === 'muerto') return false; const at = e.acc && (e.acc.at !== undefined);
  if (e.tipo === 'soldado' && e.est === 'pelea' && !at && !(e.aturde > 0) && frente(e, de) < 1.1 && !rompe && e.guardia > 0 && de === state.h) { e.guardia--; SON.escudo(); chispa(e.x + Math.sin(e.r) * .5, 1.2, e.z + Math.cos(e.r) * .5, '#ffe2a0', 8); if (e.guardia <= 0) { e.aturde = 1.4; hacer(e, 'mareo', 1.4); } return true; }
  e.golpeDe = Math.atan2(e.x - de.x, e.z - de.z); e.hp -= n; e.tVida = 4; SON.golpe(); chispa(e.x, e.tipo === 'perro' ? .5 : 1.2, e.z, '#f4d9a8', 10); const a = Math.atan2(e.x - de.x, e.z - de.z); if (e.tipo !== 'capitan') { e.vx += Math.sin(a) * 4; e.vz += Math.cos(a) * 4; } else { e.vx += Math.sin(a) * 1.2; e.vz += Math.cos(a) * 1.2; }
  if (e.hp <= 0) { matar(e); if (de === state.h || de.ali) ganar(e.tipo === 'perro' ? 18 : e.tipo === 'capitan' ? 100 : 30); return true; }
  if (e.tipo !== 'capitan' ? (!at || rompe || e.tipo !== 'soldado') : (rompe && !at)) { const q = angDif(e.r, Math.atan2(de.x - e.x, de.z - e.z)); if (rompe) { e.aturde = e.tipo === 'capitan' ? .5 : 1.15; e.guardia = 2; hacer(e, e.tipo === 'capitan' ? 'golpe' : 'mareo', e.aturde); } else if (!(e.aturde > .3)) hacer(e, Math.abs(q) > 2 ? 'golpe' : rng() < .34 ? 'golpe' : rng() < .5 ? 'golpeI' : 'golpeD', .4); e.turno = 0; } if (e.est !== 'pelea') alertar(e, 1); return true;
}
function matar(e) { const s = state; e.est = 'muerto'; e.tm = 0; e.acc = null; e.hp = 0; e.vx = e.vz = e.v = 0; SON.cae(); s.score += e.tipo === 'capitan' ? 500 : 50; if (e.da) { const L = Object.keys(e.da); if (L.length) e.cuerpo = 1; if (e.da.llave) ayuda('llave', 'Este guardia tenía la llave: regístralo', 6); } if (e.tipo === 'capitan') { s.cap = 'muerto'; s.lento = 1.2; di('Güecha', 'La aldea no es tuya, capitán.', 3); di('Güecha', 'A la balsa, rápido. La laguna nos esconde.', 4); for (const o of s.ents) if (o.esp && o.est === 'pelea') { o.est = 'huye'; } } }
function alertar(e, grita) { const s = state; if (e.est === 'muerto' || e.est === 'pelea') return; e.est = 'pelea'; e.sus = 1; e.cd = .35 + rng() * .5; e.tPerd = 0; e.ux = s.h.x; e.uz = s.h.z; if (grita) { e.tipo === 'perro' ? SON.ladra() : SON.visto(); if (e.tipo === 'capitan') { s.cap = 'pelea'; unaVez('cap', 'Capitán', s.libres === 'todos' ? '¡Así que tú soltaste a los presos! Ven, pues.' : '¿Uno solo? ¿Hasta aquí llegaste uno solo?', 4); } for (const o of s.ents) if (o.esp && o !== e && o.tipo !== 'capitan' && o.est !== 'pelea' && dist(o, e) < 7.5) alertar(o, 0); ayuda('pelea', tec('<kbd>Clic</kbd>golpe &nbsp; <kbd>R</kbd>fuerte &nbsp; <kbd>Clic der.</kbd>defender cuando brille el arma', 'Combina Golpe y Fuerte. Defiende cuando brille el arma'), 8); } }
function ve(e) { const h = state.h, d = dist(e, h); if (h.est === 'muerto') return 0; const olfato = e.tipo === 'perro' ? 3.2 : 0; if (d < olfato && h.v > .3) return .9; if (h.oculto && e.est !== 'pelea') return d < 1.3 ? .8 : 0; const al = (h.agachado ? tune.vista_agachado : tune.vista) * state.sigilo * (e.est === 'pelea' ? 1.6 : e.est === 'busca' ? 1.15 : 1), an = frente(e, h); if (d > al || an > tune.vista_angulo * Math.PI / 180 * (e.est === 'pelea' ? 2.6 : d < 2.2 ? 1.7 : 1) || !seVen(e.x, e.z, h.x, h.z)) return 0; return 1.5 - d / al; }
const ATQ = { // aviso, duración total, alcance, daño; at: momento del golpe
  estoque: e => ({ n: 'estoque', at: tune.aviso_espada * 1.1, r: 2.35, a: .45, dn: tune.dano_espada * 1.1, emb: 1 }), escudazo: e => ({ n: 'escudazo', at: tune.aviso_espada * .8, r: 1.75, a: .9, dn: tune.dano_espada * .55 }), reves: e => ({ n: 'reves', at: tune.aviso_espada * .72, r: 2.05, a: 1, dn: tune.dano_espada * .85 }),
  tajo: e => ({ n: 'tajo', at: tune.aviso_espada, r: 2.05, a: .8, dn: tune.dano_espada }), cap1: e => ({ n: 'cap1', at: tune.aviso_capitan, r: 2.6, a: 1.2, dn: tune.dano_capitan }), cap2: e => ({ n: 'cap2', at: tune.aviso_capitan * .85, r: 2.6, a: 1.2, dn: tune.dano_capitan }), cap3: e => ({ n: 'cap3', at: tune.aviso_capitan * 1.35, r: 3.1, a: .45, dn: tune.dano_capitan * 1.25, emb: 1 }), salto: e => ({ n: 'salto', at: tune.aviso_perro, r: 1.35, a: .8, dn: tune.dano_perro, emb: 1 }) };
const FRAC = { tajo: .7, estoque: .69, escudazo: .67, reves: .61, cap1: .66, cap2: .63, cap3: .68, salto: .62 }; // en qué parte de la animación cae el golpe
function ataca(e, n) { const q = ATQ[n](e), f = e.furia ? 1 / tune.furia_capitan : 1; q.at *= f; hacer(e, q.n, q.at / FRAC[n], { ...q }); e.dirA = Math.atan2(e.bl.x - e.x, e.bl.z - e.z); if (e.tipo === 'perro') SON.ladra(); else SON.acero(); }
function espanol(e, dt) {
  const s = state, h = s.h; if (e.est === 'muerto') { e.tm += dt; return; } if (e.preso2 > 0) { e.preso2 -= dt; andar(e, 0, 0, 0, dt, null); return; }
  e.cd -= dt; e.tVida = Math.max(0, (e.tVida || 0) - dt); e.aturde = Math.max(0, (e.aturde || 0) - dt); if (e.guardia < 2 && !e.aturde) { e.tg = (e.tg || 0) + dt; if (e.tg > 3) { e.guardia = 2; e.tg = 0; } }
  const V = ve(e), vis = V > 0; let dx = 0, dz = 0, vel = 0, mira = null; const A = e.acc, ir = (x, z, v) => { [dx, dz] = rumbo(e, x, z, !s.libres); vel = v; mira = Math.atan2(dx, dz); };
  if (A) {
    A.t += dt; if (A.at !== undefined) {
      const b = e.bl || h; if (A.t < A.at * .8) e.dirA += angDif(e.dirA, Math.atan2(b.x - e.x, b.z - e.z)) * (1 - Math.exp(-7 * dt)); mira = e.dirA;
      const q = A.at - A.t; if (A.emb && q < .22 && q > -.1) { dx = Math.sin(e.dirA); dz = Math.cos(e.dirA); vel = dist(e, b) > 1.1 ? (e.tipo === 'perro' ? 9 : e.tipo === 'soldado' ? 6 : 10) : 1; } else if (!A.emb && q < .16 && q > -.05 && dist(e, b) > 1.3) { dx = Math.sin(e.dirA); dz = Math.cos(e.dirA); vel = 4; }
      if (!A.dio && A.t >= A.at) { A.dio = 1; SON.silba(); if (b.est !== 'muerto' && dist(e, b) < A.r && frente(e, b) < A.a) { if (b === h) herir(A.dn, e); else { b.aturde = 1.2; hacer(b, 'golpe', .5); SON.golpe(); } } }
    } else if (A.n === 'apunta2') { const b = e.bl || h; mira = Math.atan2(b.x - e.x, b.z - e.z); if (A.t > A.d - .02 && !A.dio) { A.dio = 1; const v = 21, d = dist(e, b), y = alto(e.x, e.z) + 1.4, ty = alto(b.x, b.z) + (b.agachado ? .75 : 1.15), a = Math.atan2(b.x + b.vx * d / v * .55 - e.x, b.z + b.vz * d / v * .55 - e.z); s.proy.push({ x: e.x + Math.sin(a) * .7, y, z: e.z + Math.cos(a) * .7, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: (ty - y) / Math.max(1, d) * v, t: 0, de: e.id }); SON.virote(); hacer(e, 'tension', 2.1); e.cd = 2.2 + rng(); } else if (!seVen(e.x, e.z, b.x, b.z)) e.acc = null; }
    else if (A.n === 'tension' && dist(e, h) < 3) { ir(e.x * 2 - h.x, e.z * 2 - h.z, 2.2); mira = Math.atan2(h.x - e.x, h.z - e.z); }
    else if (A.n === 'esquiva') { dx = A.mx; dz = A.mz; vel = 5.5 * (1 - A.t / A.d); mira = Math.atan2(h.x - e.x, h.z - e.z); }
    if (e.acc === A && A.t >= A.d) { e.acc = null; if (A.at !== undefined) { e.turno = 0; e.cd = (e.tipo === 'capitan' ? .75 : 1.3) + rng() * .9; e.retro = e.tipo === 'perro' ? .7 : .3 + rng() * .4; e.lado = rng() < .5 ? 1 : -1; if (A.n === 'cap1' && rng() < .7) ataca(e, 'cap2'); else if ((A.n === 'tajo' || A.n === 'escudazo') && rng() < .4 && dist(e, e.bl || h) < 2.6) ataca(e, A.n === 'tajo' ? 'reves' : 'tajo'); } }
  } else if (e.est === 'huye') { ir(-e.x * 3 + 2, 60, 5); }
  else if (e.est !== 'pelea') {
    if (vis) { e.sus += dt * V / tune.tiempo_sospecha * (e.est === 'busca' ? 1.8 : 1); e.ux = h.x; e.uz = h.z; } else e.sus -= dt * (e.est === 'busca' ? .08 : .3); if (!h.agachado && h.v > 4.4 && dist(e, h) < tune.ruido_correr * s.sigilo && e.est === 'ronda') { e.sus = Math.max(e.sus, .45); e.ux = h.x; e.uz = h.z; }
    e.sus = clamp(e.sus, 0, 1); if (e.sus >= 1) { alertar(e, 1); s.vistas = (s.vistas || 0) + 1; }
    else if (e.est === 'ronda') { if (e.sus > .38) { e.est = 'duda'; e.te = 0; if (e.tipo !== 'perro') SON.duda(); ayuda('duda', 'Algo sospecha. Escóndete en la hierba alta', 5); } else if (e.tipo === 'capitan') mira = e.ruta[0] && 2.27; else { const p = e.ruta[e.i % e.ruta.length]; if (Math.hypot(p[0] - e.x, p[1] - e.z) < .5) { e.esp2 -= dt; mira = e.r + Math.sin(s.t * .9 + e.id) * .03; if (!e.acc && e.tipo !== 'perro' && e.esp2 > .9 && rng() < .012) hacer(e, rng() < .6 ? 'otea' : 'estira', 1.8); if (e.esp2 < 0) { e.i++; e.esp2 = 1.6 + rng() * 2; } } else ir(p[0], p[1], 1.25); } }
    else if (e.est === 'duda') { e.te += dt; mira = Math.atan2(e.ux - e.x, e.uz - e.z); if (e.te > 1.1 && e.te < 7 && Math.hypot(e.ux - e.x, e.uz - e.z) > 1.2 && e.tipo !== 'capitan') ir(e.ux, e.uz, 1.5); if (e.sus < .06 && e.te > 2.5 || e.te > 9) { e.est = 'ronda'; e.sus = Math.min(e.sus, .1); } }
    else if (e.est === 'busca') { e.te += dt; if (Math.hypot(e.ux - e.x, e.uz - e.z) > 1 && e.te < tune.tiempo_busca * .7) ir(e.ux, e.uz, 2.6); else mira = e.r + Math.sin(e.te * 1.6) * .12; if (e.te > tune.tiempo_busca) { e.est = 'ronda'; e.sus = 0; } }
  } else {
    let b = h, md = dist(e, h) * .8; if (e.tipo !== 'capitan') for (const o of s.ents) if (o.ali && o.est === 'aliado' && dist(o, e) < md) { md = dist(o, e); b = o; } e.bl = b; const d = dist(e, b), aB = Math.atan2(b.x - e.x, b.z - e.z), libre = seVen(e.x, e.z, b.x, b.z);
    if (vis || (b !== h && libre)) { e.tPerd = 0; e.ux = h.x; e.uz = h.z; } else e.tPerd = (e.tPerd || 0) + dt; if (e.tPerd > 3.2 && e.tipo !== 'capitan' && s.libres !== 'todos') { e.est = 'busca'; e.te = 0; e.sus = .5; return; }
    if (e.tipo === 'capitan' && !e.furia && e.hp < e.max / 2) { e.furia = 1; SON.cuerno(); di('Capitán', '¡Basta! ¡Ya verás cómo se pelea!', 3); e.cd = 0; }
    // ven venir el golpe fuerte: el capitán se aparta y el soldado levanta el escudo
    if (b === h && h.acc && h.acc.g && !h.acc.dio && h.acc !== e.vioA && d < 3.4 && !(e.aturde > 0)) { e.vioA = h.acc; e.ojo = h.acc.g; if (rng() < (e.tipo === 'capitan' ? .3 : e.tipo === 'ballestero' ? .25 : 0)) { const q = aB + Math.PI + (rng() < .5 ? 1 : -1) * (.6 + rng() * .7); hacer(e, 'esquiva', .4, { mx: Math.sin(q), mz: Math.cos(q) }); SON.esquiva(); return; } if (e.tipo === 'soldado' && rng() < .3) e.guardia = 2; }
    e.retro = Math.max(0, (e.retro || 0) - dt);
    if (e.aturde > 0) mira = aB;
    else if (e.retro > 0 && libre && e.tipo !== 'ballestero' && d < 4.5) { const l = (e.lado || 1) * .7, ax = Math.sin(aB), az2 = Math.cos(aB); dx = -ax + az2 * l; dz = -az2 - ax * l; const L = Math.hypot(dx, dz); dx /= L; dz /= L; vel = e.tipo === 'perro' ? 4.6 : 2.3; mira = aB; }
    else if (!libre) ir(b.x, b.z, e.tipo === 'perro' ? 5.8 : 3.9);
    else if (e.tipo === 'ballestero') { mira = aB; if (d < 5) { ir(e.x * 2 - b.x, e.z * 2 - b.z, 2.6); mira = aB; } else if (d > 13) { ir(b.x, b.z, 3); } if (e.cd < 0 && d > 2.2 && d < 15) { hacer(e, 'apunta2', tune.aviso_ballesta); SON.acero(); } }
    else {
      const turnos = s.ents.filter(o => o !== e && o.turno && o.est === 'pelea').length; if (!e.turno && e.cd < 0 && turnos < 2) e.turno = 1; const al = e.tipo === 'capitan' ? 2.3 : e.tipo === 'perro' ? 3 : 1.75;
      if (e.turno || d > 6) { if (d > al) ir(b.x, b.z, e.tipo === 'perro' ? 5.8 : e.tipo === 'capitan' ? (e.furia ? 4.6 : 3.7) : 3.7); else mira = aB; if (e.turno) { if (e.tipo === 'capitan') { if (d < 2.4) ataca(e, rng() < .75 ? 'cap1' : 'cap3'); else if (d > 3.2 && d < 5.2 && rng() < .03) ataca(e, 'cap3'); } else if (d < al + .15) ataca(e, e.tipo === 'perro' ? 'salto' : h.defensa && b === h && rng() < .5 ? 'escudazo' : ['tajo', 'estoque', 'escudazo'][Math.floor(rng() * 2.6)]); } }
      else { if ((e.tLado = (e.tLado || 0) - dt) < 0) { e.tLado = 1 + rng() * 2.2; e.lado = rng() < .5 ? 1 : -1; e.rad = 2.7 + rng() * 1.3; } const lado = e.lado || 1, r = e.rad || 3.3, ax = Math.sin(aB), az2 = Math.cos(aB), k = clamp(d - r, -1, 1); dx = ax * k + az2 * lado * .7; dz = az2 * k - ax * lado * .7; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; vel = (e.tipo === 'perro' ? 3.4 : 1.7) * (.75 + .25 * Math.sin(s.t * 2.1 + e.id * 2)); mira = aB; }
    }
  }
  andar(e, dx, dz, vel, dt, mira, A && A.at !== undefined ? 26 : 8);
}
// ---- Los suyos ----------------------------------------------------------------------------
const RUTA = [[JAULA.x, -3.2], [4.6, -7.2], [15.6, -13.2], [23, -19], [29.4, -24.6]];
function gente(e, dt) {
  const s = state; e.aturde = Math.max(0, (e.aturde || 0) - dt); if (e.acc) { e.acc.t += dt; if (e.acc.g && !e.acc.dio && e.acc.t > .24) { e.acc.dio = 1; const b = s.ents[e.acc.obj]; if (b && b.est !== 'muerto' && dist(b, e) < 2.6) danar(b, 14, e, 0); } if (e.acc.t >= e.acc.d) e.acc = null; }
  let dx = 0, dz = 0, v = 0, mira = null; const ir = (x, z, q) => { [dx, dz] = rumbo(e, x, z, false); v = q; mira = Math.atan2(dx, dz); };
  if (e.est === 'habla') { if (dist(e, s.h) < 9) mira = Math.atan2(s.h.x - e.x, s.h.z - e.z); if (!e.acc && s.voz && s.voz.n === 'Anciano') hacer(e, 'explica', 1.9); }
  else if (e.est === 'preso') { if (dist(e, s.h) < 6) { mira = Math.atan2(s.h.x - e.x, s.h.z - e.z); if (!e.acc && rng() < .006) hacer(e, 'llama', 1.5); } }
  else if (e.est === 'ruta') { const p = RUTA[e.i]; if (p) { const x = p[0] + ((e.id % 3) - 1) * .6, z = p[1] + ((e.id % 2) - .5) * .8; if (Math.hypot(x - e.x, z - e.z) < .7) e.i++; else ir(x, z, e.tipo === 'nino' ? 3.4 : e.tipo === 'anciana' ? 2.3 : 3.2); if (e.i === 3 && s.cap !== 'muerto') { v = 0; e.agachado = false; } } }
  else if (e.est === 'sigue') { const n = e.tipo === 'nino' ? 3 : 5, m = s.migas, p = m[m.length - 1 - n]; e.agachado = s.h.agachado && e.tipo === 'nino'; if (p && dist(e, s.h) > 1.4) { const d = Math.hypot(p[0] - e.x, p[1] - e.z); if (d > .35) { dx = (p[0] - e.x) / d; dz = (p[1] - e.z) / d; v = clamp(d * 2.2, .8, Math.max(2.4, s.h.v * 1.15)); mira = Math.atan2(dx, dz); } } }
  else if (e.est === 'aliado') { let b = null, md = 22; for (const o of s.ents) if (o.esp && o.est === 'pelea' && dist(o, e) < md) { md = dist(o, e); b = o; } if (b && !e.aturde) { mira = Math.atan2(b.x - e.x, b.z - e.z); if (md > 1.9) ir(b.x, b.z, 4.3); else if (!e.acc && (e.cd = (e.cd || 0) - dt) < 0) { hacer(e, ['atq1', 'atq2', 'culata', 'atq3'][Math.floor(rng() * 4)], .56, { g: 1, obj: b.id }); e.cd = .9 + rng() * 1.2; } e.lucha = 1; } else { e.lucha = 0; const d = dist(e, s.h); if (d > 3.2) ir(s.h.x, s.h.z, clamp(d, 2, 5.2)); } }
  andar(e, dx, dz, v, dt, mira, 8);
}
function ganar(n) { const s = state; s.xp += n; s.score += n; const m = s.nivel === 1 ? tune.xp_nivel1 : s.nivel === 2 ? tune.xp_nivel2 : Infinity; if (s.xp >= m) { s.nivel++; s.porNivel = 1; } }

// ---- Usar, registrar, decidir --------------------------------------------------------------
function buscaUso() {
  const s = state, h = s.h; s.uso = null; if (h.acc) return; const v = s.ents.find(e => derribable(e, h)); if (v) { s.uso = { k: 'derriba', id: v.id, t: v.tipo === 'capitan' ? 'Atacar por sorpresa' : 'Derribar en silencio' }; return; }
  const re = s.ents.find(e => e.esp && e.est === 'pelea' && e.aturde > 0 && e.tipo !== 'capitan' && e.hp < e.max * .45 && dist(e, h) < 2.3); if (re) { s.uso = { k: 'remata', id: re.id, t: 'Rematar' }; return; }
  if (s.cap === 'muerto' && Math.hypot(h.x - BALSA.x, h.z - BALSA.z) < 3.6) { s.uso = { k: 'balsa', t: 'Subir a la balsa' }; return; }
  if (!s.libres && dist(h, JAULA) < JAULA.r + 1.3) { s.uso = { k: 'jaula', t: s.bolsa.llave ? 'Abrir la jaula' : 'Cerrada: falta la llave' }; return; }
  for (const e of s.ents) if (e.cuerpo && dist(e, h) < 1.7) { s.uso = { k: 'cuerpo', id: e.id, t: 'Registrar' }; return; } for (const c of CAJAS) if (!s.cajas[c.id] && dist(c, h) < 1.6) { s.uso = { k: 'caja', id: c.id, t: 'Abrir la caja' }; return; }
  for (const p of PIEDRAS) if (dist(p, h) < 1.7 && !h.tension) { s.uso = { k: 'piedra', id: p.id, t: 'Dejar una ofrenda: curar y guardar' }; return; } if (dist(s.ents[1], h) < 2 && !s.voz) s.uso = { k: 'habla', t: 'Hablar' };
}
function tomar(da) { const s = state, b = s.bolsa, no = {}, si = []; for (const k in da) for (let i = 0; i < da[k]; i++) { b[k]++; if (enBolsa(b) > ESPACIOS) { b[k]--; no[k] = (no[k] || 0) + 1; } else si.push(k); } const N = { dardo: ['dardo', 'dardos'], hierba: ['hierba', 'hierbas'], llave: ['la llave de la jaula', ''] }, c = {}; si.forEach(k => { c[k] = (c[k] || 0) + 1; }); const t = Object.keys(c).map(k => k === 'llave' ? N[k][0] : c[k] + ' ' + N[k][c[k] > 1 ? 1 : 0]).join(' y '); ayudaYa(t ? 'Tomaste ' + t + (Object.keys(no).length ? '. No cabe más en la mochila' : '') : 'No cabe: la mochila está llena'); if (t) SON.toma(); return Object.keys(no).length ? no : null; }
function usar(u) {
  const s = state, h = s.h; if (u.k === 'derriba') return derribar(h, s.ents[u.id]); if (u.k === 'remata') { const e = s.ents[u.id]; e.preso2 = .45; h.inv = .8; hacer(h, 'remate', .8, { obj: e.id }); return; } if (u.k === 'habla') { di('Anciano', 'Rodea por la hierba del lado izquierdo: hay un hueco en la empalizada.', 5); return; }
  if (u.k === 'caja') { hacer(h, 'toma', .7); const r = tomar(s.cajasQ && s.cajasQ[u.id] || CAJAS[u.id].da); if (r) (s.cajasQ = s.cajasQ || {})[u.id] = r; else s.cajas[u.id] = 1; ganar(4); SON.madera(); }
  if (u.k === 'cuerpo') { hacer(h, 'toma', .7); const e = s.ents[u.id], r = tomar(e.da); if (r) e.da = r; else { e.cuerpo = 0; } if (s.bolsa.llave) unaVez('llave', 'Güecha', 'La llave. Ahora, a la jaula, junto al fuego.', 3.5); }
  if (u.k === 'piedra') { hacer(h, 'ofrenda', 1.3); h.hp = s.vidaMax; h.al = tune.aliento; s.punto = u.id; SON.ofrenda(); ayudaYa('Salud completa. Volverás aquí si caes'); guardar(); }
  if (u.k === 'jaula') { if (s.bolsa.llave) s.modal = 'decide'; else ayudaYa('Uno de los guardias de la aldea lleva la llave'); }
  if (u.k === 'balsa') { s.libreFin = 1; s.score += Math.round(h.hp); s.gained = s.libres === 'todos' ? 'Todos libres' : 'Los más frágiles, a salvo'; scene = 'results'; SON.ofrenda(); }
}
function decidir(n) {
  const s = state; s.modal = null; s.bolsa.llave = 0; s.libres = n === 1 ? 'todos' : 'pocos'; SON.madera(); events.push('decide ' + s.libres); let i = 0;
  for (const e of s.ents) { if (e.est !== 'preso') continue; const sale = n === 1 || e.tipo === 'nino' || e.tipo === 'anciana'; if (!sale) continue; e.x = JAULA.x + (i - 1.5) * .8; e.z = JAULA.z + 2.6 + (i % 2) * .7; e.px = e.x; e.pz = e.z; i++; if (n === 1) { e.est = e.ali ? 'aliado' : 'ruta'; e.i = 1; } else e.est = 'sigue'; }
  const c = s.ents.find(e => e.tipo === 'capitan'); if (n === 1) { SON.cuerno(); setTimeout(SON.cuerno, 1500); di('Tu madre', '¡Corran a la laguna! ¡Yo llevo al niño!', 3.5); di('Güecha preso', 'Dame una lanza. Peleamos contigo.', 3.5); for (const e of s.ents) if (e.esp && e.tipo !== 'capitan') alertar(e, 0); c.r = c.pr = c.dir0 = -.87; }
  else { di('Tu madre', 'Llévate a los dos. Nosotros esperamos aquí. Vuelve.', 4); di('Niño', 'No hago ruido, te lo prometo.', 3); ayuda('capsolo', 'El capitán está solo junto a la laguna, de espaldas', 7); } guardar();
}
function mejorar(n) { const s = state; s.modal = null; s.porNivel = 0; if (n === 1) { s.vidaMax += 30; s.h.hp = Math.min(s.vidaMax, s.h.hp + 50); } if (n === 2) s.fuerza *= 1.3; if (n === 3) s.sigilo *= .75; s['m' + n] = (s['m' + n] || 0) + 1; SON.nivel(); }
function meta() { const s = state, ll = s.ents.find(e => e.da && e.da.llave && (e.est !== 'muerto' || e.cuerpo)); if (s.cap === 'muerto') return ['Escapa en la balsa', BALSA]; if (s.libres) return ['Vence al capitán junto a la laguna', s.ents.find(e => e.tipo === 'capitan')]; if (s.bolsa.llave) return ['Abre la jaula', JAULA]; if (s.h.z > 24) return ['Acércate a la aldea sin que te vean', { x: 0, z: 21 }]; return ['Quítale la llave al guardia que ronda la jaula', ll || JAULA]; }

// ---- Paso del juego -------------------------------------------------------------------------
const chispas = []; function chispa(x, y, z, c, n) { if (CHEAP) return; const Y = alto(x, z) + y; for (let i = 0; i < n; i++) chispas.push({ x, y: Y, z, vx: (Math.random() - .5) * 5, vy: Math.random() * 3.5, vz: (Math.random() - .5) * 5, t: .35 + Math.random() * .25, c }); }
function jugar(dt0) {
  const s = state, h = s.h; if (s.pausa > 0) { s.pausa -= dt0; return; } s.lento = Math.max(0, s.lento - dt0); const dt = s.lento ? dt0 * .32 : dt0; s.t += dt; s.dolor = Math.max(0, (s.dolor || 0) - dt0); s.sacude = Math.max(0, (s.sacude || 0) - dt0); if (s.aviso2 && (s.aviso2.d -= dt0) <= 0) s.aviso2 = null;
  for (const e of s.ents) { e.px = e.x; e.pz = e.z; e.pr = e.r; }
  if (h.est === 'muerto') { h.tm += dt; h.v = 0; if (h.tm > 1.8) scene = 'over'; } else { heroe(h, s.lento ? dt * 1.7 : dt); buscaUso(); }
  for (const e of s.ents) { if (e.esp) espanol(e, dt); else if (e !== h) gente(e, dt); }
  for (const p of s.proy) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t > 1.6 || p.y < alto(p.x, p.z) || CASAS.some(c => Math.hypot(c.x - p.x, c.z - p.z) < c.r - .5)) { p.fin = 1; continue; } if (p.mio) { let e = null; for (let i = 0; i < 4 && !e; i++) { const q = i / 4 * dt; e = toca(p.x - p.vx * q, p.y - p.vy * q, p.z - p.vz * q, .4); } if (e) { const cab = p.y - alto(e.x, e.z) > altoDe(e) - .36 && e.tipo !== 'perro'; if (cab) s.aviso2 = { t: 'A la cabeza', d: 1 }; danar(e, tune.dano_dardo * s.fuerza * (e.est === 'pelea' ? 1 : 2.2) * (cab ? 1.8 : 1), h, e.est !== 'pelea' || cab); p.fin = 1; } } else if (Math.hypot(h.x - p.x, h.z - p.z) < .5) { if (herir(tune.dano_virote, p)) p.fin = 1; else if (!h.inv) p.fin = 1; } }
  s.proy = s.proy.filter(p => !p.fin);
  if (!s.voz && s.voces.length) s.voz = s.voces.shift(); if (s.voz) { s.voz.d -= dt0; if (s.voz.d <= 0) s.voz = null; } if (s.ayuda) { s.ayuda.d -= dt0; if (s.ayuda.d <= 0) s.ayuda = null; }
  if (s.t > 1.5) ayuda('mover', tec('<kbd>W A S D</kbd>moverte &nbsp; <kbd>Ratón</kbd>mirar &nbsp; <kbd>Shift</kbd>correr', 'Mueve con la palanca y arrastra la pantalla para mirar'), 8); if (h.z < 44.5) ayuda('agacha', tec('<kbd>C</kbd>agacharte. En la hierba alta no te ven', 'Agáchate: en la hierba alta no te ven'), 8);
  if (h.z < 38) ayuda('espalda', tec('Acércate por la espalda y pulsa <kbd>E</kbd>', 'Acércate por la espalda y toca Usar'), 8); if (h.z < 27) ayuda('hueco', 'La puerta está vigilada. Por la izquierda hay un hueco en la empalizada', 8); if (s.bolsa.dardo && h.z < 22) ayuda('dardo', tec('Mantén <kbd>F</kbd> para apuntar un dardo y suelta &nbsp; <kbd>Q</kbd>curarte', 'Mantén Dardo, apunta arrastrando y suelta'), 7); if (h.z < 34) ayuda('silba', tec('<kbd>G</kbd>silbar para atraer a un guardia', 'Silbar atrae a los guardias'), 5);
  if (s.libres && s.cap === 'espera') { const c = s.ents.find(e => e.tipo === 'capitan'); if (s.libres === 'todos' && dist(c, h) < 13) alertar(c, 1); }
  if (s.porNivel && !h.tension && !h.acc) s.modal = 'nivel'; musica(dt0);
}
const scenes = {
  figures: { update(dt) { state.t += dt; } },
  title: { update(dt) { state.t += dt; if (pressed('Enter') || pressed('Space')) empezar(); } },
  play: { update(dt) { if (state.modal) { for (let i = 1; i < 4; i++) if (pressed('Digit' + i)) { if (state.modal === 'nivel') mejorar(i); else if (i < 3) decidir(i); break; } if (!state.modal && !tactil) capturar(); return; } if (pressed('KeyP') || pressed('Escape')) { scene = 'pause'; soltar(); return; } jugar(dt); } },
  pause: { update() { if (pressed('KeyP') || pressed('Escape') || pressed('Enter')) { scene = 'play'; capturar(); } else if (pressed('KeyR')) empezar(); } },
  over: { update() { if (pressed('KeyR') || pressed('Enter')) { cargar(); scene = 'play'; capturar(); } } },
  results: { update(dt) { state.t += dt; if (pressed('Enter') || pressed('KeyR')) empezar(); } },
};
function empezar() { pantallaCompleta(); reset(); scene = 'play'; capturar(); camLista = false; }

// ---- Dibujo -------------------------------------------------------------------------------
const figs = new Map(); let camLista = false, tDib = 0, estDib = null; const camP = new V3(), camM = new V3();
function figura(e) { let f = figs.get(e.id + e.tipo); if (!f && modelosListos) { f = hacerFigura(e.tipo); esc.add(f.raiz); figs.set(e.id + e.tipo, f); f.sr = e.tipo === 'perro' ? .9 : 1; } return f; }
const texMarca = {}; function marcaTex(k) { if (texMarca[k]) return texMarca[k]; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), v = k === 'x' ? 1 : k / 10; g.lineWidth = 12; g.strokeStyle = '#0a0f1cbb'; g.beginPath(); g.arc(48, 48, 34, 0, TAU); g.stroke(); g.lineWidth = 9; g.strokeStyle = k === 'x' ? '#ff4a2a' : v > .38 ? '#ff9d2e' : '#fff3dc'; g.beginPath(); g.arc(48, 48, 34, -Math.PI / 2, -Math.PI / 2 + TAU * v); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(41, 26); g.lineTo(55, 26); g.lineTo(51, 53); g.lineTo(45, 53); g.fill(); g.beginPath(); g.arc(48, 64, 6, 0, TAU); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return texMarca[k] = t; }
const NS = 18, conoMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .3, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexColors: true });
function adornos(f) { // cono de vista, señal de sospecha y barra de vida
  const n = (NS + 1) * 4, g = new THREE.BufferGeometry(), idx = [], co = []; for (let i = 0; i <= NS; i++) for (let j = 0; j < 4; j++) { const b = 1 - j * .22; co.push(b, b, b); if (i < NS && j < 3) { const a = i * 4 + j; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } } g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, conoMat('#ffe9a0')); m.frustumCulled = false; esc.add(m);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, toneMapped: false, fog: false })); s.scale.setScalar(.42); esc.add(s); const v = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#d2442a', depthTest: false, toneMapped: false, fog: false })); v.center.set(0, .5); esc.add(v); const w = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#0a0f1c', opacity: .7, transparent: true, depthTest: false, toneMapped: false, fog: false })); w.scale.set(.84, .1, 1); esc.add(w); v.renderOrder = 3; w.renderOrder = 2; f.ad = { m, s, v, w };
}
function pintaAdornos(e, f, y) {
  if (!f.ad) adornos(f); const { m, s, v, w } = f.ad, h = state.h, d = dist(e, h), viva = e.est !== 'muerto', ron = viva && e.est !== 'pelea' && e.est !== 'huye' && scene !== 'title' && d < 26; m.visible = ron;
  if (ron) { const p = m.geometry.attributes.position, R = (h.agachado ? tune.vista_agachado : tune.vista) * state.sigilo * (e.est === 'busca' ? 1.15 : 1), an = tune.vista_angulo * Math.PI / 180; for (let i = 0; i <= NS; i++) { const a = e.r + lerp(-an, an, i / NS), sx = Math.sin(a), cz = Math.cos(a); let r = R; if (!seVen(e.x, e.z, e.x + sx * R, e.z + cz * R)) { let lo = 0, hi = R; for (let k = 0; k < 6; k++) { const md = (lo + hi) / 2; seVen(e.x, e.z, e.x + sx * md, e.z + cz * md) ? lo = md : hi = md; } r = lo; } for (let j = 0; j < 4; j++) { const q = .4 + (r - .4) * j / 3, X = e.x + sx * q, Z = e.z + cz * q; p.setXYZ(i * 4 + j, X, alto(X, Z) + .13, Z); } } p.needsUpdate = true; m.material.color.set(e.sus > .38 || e.est === 'busca' ? '#ff7a2e' : '#ffeeb0'); m.material.opacity = .3 + e.sus * .25; }
  const al = (e.tipo === 'perro' ? 1.15 : e.tipo === 'capitan' ? 2.35 : 2.12) + y; s.visible = viva && (e.sus > .04 && e.est !== 'pelea' || e.est === 'pelea' && e.cd > -.6 && (e.tPel = (e.tPel || 0) + 1) < 70); if (e.est !== 'pelea') e.tPel = 0; if (s.visible) { s.material.map = marcaTex(e.est === 'pelea' ? 'x' : Math.max(1, Math.round(e.sus * 10))); s.material.needsUpdate = true; s.position.set(e.x, al + .22, e.z); }
  v.visible = w.visible = viva && e.tVida > 0 && e.tipo !== 'capitan'; if (v.visible) { w.position.set(e.x, al, e.z); const k = e.hp / e.max; v.scale.set(.8 * k, .06, 1); v.position.copy(w.position).addScaledVector(new V3(1, 0, 0).applyQuaternion(cam3.quaternion), -.4); }
}
const gDardo = new THREE.Group(); gDardo.add(malla(tubo(.012, .012, .7, 6).rotateX(Math.PI / 2), MAT.crema), malla(new THREE.ConeGeometry(.022, .09, 6).rotateX(Math.PI / 2), MAT.oro, 0, 0, .39), malla(new THREE.ConeGeometry(.04, .16, 5).rotateX(Math.PI / 2), MAT.rojo, 0, 0, -.3)); const vDardos = []; const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,240,200,.9)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), blending: THREE.AdditiveBlending, depthTest: false, transparent: true, toneMapped: false })); esc.add(brillo);
const chG = new THREE.BufferGeometry(); chG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(300), 3)); chG.setDrawRange(0, 0); const chP = new THREE.Points(chG, new THREE.PointsMaterial({ color: '#ffe2a8', size: .07, toneMapped: false })); chP.frustumCulled = false; esc.add(chP);
let ultT = 0;
function pintar() {
  const s = state, h = s.h, now = clock.now(); let real = clamp(now - ultT, 0, .05); ultT = now; const nueva = estDib !== s; if (nueva) { estDib = s; tDib = s.t; camLista = false; for (const [k, f] of figs) { esc.remove(f.raiz); if (f.ad) esc.remove(f.ad.m, f.ad.s, f.ad.v, f.ad.w); figs.delete(k); } }
  const quieto = scene === 'pause' || scene === 'over' || (scene === 'play' && (s.modal || s.pausa > 0)), dt = nueva ? .016 : clamp(s.t - tDib, 0, .1); tDib = s.t; const al = quieto ? 1 : ALPHA; brillo.visible = false;
  for (const e of s.ents) {
    const x = lerp(e.px, e.x, al), z = lerp(e.pz, e.z, al), r = e.pr + angDif(e.pr, e.r) * al, d = Math.hypot(x - h.x, z - h.z); const f = figura(e); if (!f) continue; const lejos = d > 48 && scene !== 'title' || scene === 'title' && e !== h && d < 8; const atras = scene === 'play' && d > 7 && (x - cam3.position.x) * Math.sin(cam.yaw) + (z - cam3.position.z) * Math.cos(cam.yaw) < -1; f.raiz.visible = !lejos && !atras; const somb = d < 17; if (f.somb !== somb) { f.somb = somb; f.raiz.traverse(o => { if (o.isMesh) o.castShadow = somb; }); } if (lejos) { if (f.ad) f.ad.m.visible = f.ad.s.visible = f.ad.v.visible = f.ad.w.visible = false; continue; }
    const y = alto(x, z); f.raiz.position.set(x, y, z); f.raiz.rotation.y = r + (e.acc && e.acc.n === 'giro' ? TAU * suave(clamp((e.acc.t / e.acc.d - .16) / .5, 0, 1)) : 0); const fw = Math.sin(r), fc = Math.cos(r), v = e.v || 0, ux = v > .05 ? e.vx / v : 0, uz = v > .05 ? e.vz / v : 0; let acc = e.acc; if (acc && acc.n === 'apunta2') acc = null; if (e.est === 'muerto') acc = { n: 'muere', t: e.tm, d: 1.1 }; if (acc && acc.n === 'esquiva') acc = { ...acc, mz: acc.mx * fw + acc.mz * fc, mx: acc.mx * fc - acc.mz * fw };
    let mirar = null; if (e !== h && !e.esp && d < 6 && e.est !== 'aliado') mirar = [clamp(angDif(r, Math.atan2(h.x - x, h.z - z)), -.9, .9) * .7, 0]; else if (e === h && !h.tension && !h.acc) { const a = angDif(r, cam.yaw); if (Math.abs(a) < 1.5) mirar = [clamp(a, -.8, .8) * .6, 0]; } else if (e.est === 'busca' || e.est === 'duda') mirar = [Math.sin(s.t * 1.8 + e.id) * .6, 0];
    const muerto = e.est === 'muerto'; if (dt > 0 && !(muerto && e.tm > 1.5)) { f.mover({ v, r, x, y, z, mx: ux * fc - uz * fw, mz: ux * fw + uz * fc, guardia: !muerto && (e === h ? h.tension > 0 : e.est === 'pelea' || e.lucha), agachado: !muerto && e.agachado, apunta: e.apunta, defensa: e.defensa, acc, mirar, cautivo: e.est === 'preso', suelo: d < 22 && !muerto ? alto : null }, dt); if (f.pisa && d < 13) SON.paso((e === h ? (h.agachado ? .35 : 1) : .7) * (v > 4 ? 1.5 : 1) * (1 - d / 14)); }
    const c = f.cuerpo || f.c; if (muerto) { const q = Math.pow(clamp((e.tm - .12) / .62, 0, 1), 1.8), at = e.golpeDe !== undefined && Math.abs(angDif(e.golpeDe, e.r)) < 1.2 ? 1 : -1; if (f.cuerpo) { c.rotation.x = at * q * 1.5; c.rotation.z = Math.sin(q * Math.PI) * .12 * (e.id % 2 ? 1 : -1); c.position.y = q * .15; } else { f.raiz.rotation.z = q * 1.45; f.raiz.position.y = y + q * .14; } } else if (f.cuerpo && c.rotation.x) { c.rotation.x = c.rotation.z = 0; c.position.y = 0; }
    if (e.esp) { pintaAdornos(e, f, y); const A = e.acc; if (A && !A.dio && (A.at !== undefined && A.at - A.t < .34 || A.n === 'apunta2' && A.d - A.t < .4)) { const q = A.at !== undefined ? 1 - (A.at - A.t) / .34 : 1 - (A.d - A.t) / .4; if (f.hoja) { f.hoja.updateWorldMatrix(true, false); brillo.position.set(0, 0, e.tipo === 'ballestero' ? .55 : .5).applyMatrix4(f.hoja.matrixWorld); } else brillo.position.set(x, y + .75, z); brillo.visible = true; brillo.scale.setScalar(.25 + .75 * Math.sin(Math.PI * clamp(q, 0, 1))); } if (f.hoja && f.hoja.userData.virote) f.hoja.userData.virote.visible = !(e.acc && e.acc.n === 'tension' && e.acc.t < 1.7); }
  }
  while (vDardos.length < s.proy.length) { const g = gDardo.clone(); esc.add(g); vDardos.push(g); } vDardos.forEach((g, i) => { const p = s.proy[i]; g.visible = !!p; if (p) { g.position.set(p.x, p.y, p.z); g.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); } });
  { const p = chG.attributes.position; let n = 0; for (let i = chispas.length - 1; i >= 0; i--) { const c = chispas[i]; c.t -= dt; if (c.t <= 0) { chispas.splice(i, 1); continue; } c.vy -= 12 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (n < 100) p.setXYZ(n++, c.x, c.y, c.z); } chG.setDrawRange(0, n); p.needsUpdate = true; }
  camara(real, al); moverMundo(s.t, new V3(lerp(h.px, h.x, al), alto(h.x, h.z), lerp(h.pz, h.z, al)), s); ren.render(esc, cam3); hud();
}
const quietoAp = () => state.h.apunta;
function camara(dt, al) {
  const s = state, h = s.h, x = lerp(h.px, h.x, al), z = lerp(h.pz, h.z, al), y = alto(x, z);
  if (scene === 'title') { const f = figs.get('0guecha'), a = 2.62 + Math.sin(s.t * .14) * .12; cam3.position.set(x + Math.sin(a) * 3.1 - .2, y + 1.35, z + Math.cos(a) * 3.1); { const q = cam3.aspect > 1.2 ? .95 : 0; cam3.lookAt(x - Math.cos(a) * q, y + 1.2, z + Math.sin(a) * q); }; camLista = false; return; }
  if (scene === 'results') { const a = s.t * .08; cam3.position.set(BALSA.x - 8 + Math.sin(a) * 2, 4.6, BALSA.z + 6 + Math.cos(a) * 2); cam3.lookAt(BALSA.x + 3, 1.2, BALSA.z - 3); return; }
  const ap = h.apunta ? 1 : 0, k = r => camLista ? 1 - Math.exp(-r * dt) : 1; cam.ap = lerp(cam.ap || 0, ap, k(9)); cam.ag = lerp(cam.ag || 0, h.agachado ? 1 : 0, k(7)); cam.pel = lerp(cam.pel || 0, h.tension ? 1 : 0, k(2.5));
  const pit = lerp(cam.pit, cam.pitA, cam.ap), D = lerp(tune.cam_dist * VISTAS[cam.vista].d * cam.z * (1 + .08 * cam.pel) * (1 - .12 * cam.ag), 3.1, cam.ap), lado = lerp(.25, .85, cam.ap), sn = Math.sin(cam.yaw), cs = Math.cos(cam.yaw), obj = new V3(x - cs * lado, y + 1.5 - .4 * cam.ag * (1 - cam.ap), z + sn * lado);
  // si un bohío tapa la vista, la cámara sube por encima antes de acercarse
  const libre = p => { const cp = Math.cos(p) * D, sp = Math.sin(p) * D; for (let q = .12; q <= 1.001; q += .05) { const X = obj.x - sn * cp * q, Z = obj.z - cs * cp * q, Y = obj.y + sp * q; for (const o of CASAS) { const d = Math.hypot(X - o.x, Z - o.z); if (d < o.r + .5 && Y < 2.1 + (o.R + .9 - d) * 1.25) return Math.max(.2, q - .06); } } return 1; };
  let f = libre(pit), sube = 0; if (f < .95 && !h.apunta) for (let q = .15; q <= .9 && pit + q < 1.35; q += .15) { const g = libre(pit + q); if (g > f + .05) { f = g; sube = q; } if (g > .95) break; } cam.sube = lerp(cam.sube || 0, sube, k(5)); cam.f = f < (cam.f || 1) ? lerp(cam.f || 1, f, k(12)) : lerp(cam.f || 1, f, k(3));
  const P = pit + cam.sube, cp = Math.cos(P) * D * cam.f, px = obj.x - sn * cp, pz = obj.z - cs * cp, p = new V3(px, Math.max(alto(px, pz) + .4, obj.y + Math.sin(P) * D * cam.f), pz);
  if (!camLista) { camP.copy(p); camM.copy(obj); camLista = true; } const sg = k(lerp(12, 24, cam.ap)); camP.lerp(p, sg); camM.lerp(obj, sg); cam3.position.copy(camP); const tem = (s.dolor || 0) + (quietoAp() ? 0 : (s.sacude || 0) * .5); if (tem) { cam3.position.x += Math.sin(clock.now() * 90) * .06 * tem; cam3.position.y += Math.cos(clock.now() * 77) * .06 * tem; }
  cam3.lookAt(camM.x + sn * 2, camM.y - Math.tan(Math.min(P, 1.3)) * 2 * lerp(.55, 1, cam.ap) - .35 * (1 - cam.ap), camM.z + cs * 2); const fv = lerp(55, 44, cam.ap); if (Math.abs(cam3.fov - fv) > .05) { cam3.fov = fv; cam3.near = lerp(.5, 1.5, cam.ap); cam3.updateProjectionMatrix(); }
}
// ---- Pantallas en HTML ------------------------------------------------------------------------
const IC = { dardo: '<svg viewBox="0 0 36 36"><path d="M7 29L26 10" stroke="#e8d6ac" stroke-width="3"/><path d="M22 7L31 5L29 14Z" fill="#f2b632"/><path d="M5 24L12 31L4 33Z" fill="#c23a20"/></svg>', hierba: '<svg viewBox="0 0 36 36"><path d="M18 33V13" stroke="#7da04a" stroke-width="3"/><path d="M18 20Q6 19 6 8Q18 9 18 20Z" fill="#8fbf55"/><path d="M18 15Q30 14 30 3Q18 4 18 15Z" fill="#a9d46a"/><path d="M18 28Q28 28 29 19Q19 19 18 28Z" fill="#7dac48"/></svg>', llave: '<svg viewBox="0 0 36 36" fill="none" stroke="#f2b632" stroke-width="4"><circle cx="11" cy="12" r="6"/><path d="M15 16L30 31M24 25L29 20M28 29L32 25"/></svg>' };
const HT = {}; const pon2 = (q, v) => { if (HT[q] !== v) { HT[q] = v; $(q).innerHTML = v; } }, ver = (q, v) => { const k = q + '?'; if (HT[k] !== v) { HT[k] = v; $(q).hidden = !v; } }, anc = (q, v) => { const k = q + '%', r = Math.round(clamp(v, 0, 1) * 200) / 2; if (HT[k] !== r) { HT[k] = r; $(q).style.width = r + '%'; } };
function hud() {
  const s = state, h = s.h, j = scene === 'play'; ver('#hud', j && !s.modal); ver('#tactil', j && tactil && !s.modal); if (HT.tac !== tactil) { HT.tac = tactil; document.body.classList.toggle('tac', tactil); } const pan = scene === 'play' ? (s.modal || '') : scene; panel(pan); if (HT.dol !== !!s.dolor) { HT.dol = !!s.dolor; $('#velo').classList.toggle('herido', !!s.dolor); } if (!j || s.modal) return;
  anc('.vida u', h.hp / s.vidaMax); anc('.aliento u', h.al / tune.aliento); const a = s.nivel === 1 ? 0 : tune.xp_nivel1, b = s.nivel === 1 ? tune.xp_nivel1 : tune.xp_nivel2; anc('.xp u', s.nivel > 2 ? 1 : (s.xp - a) / (b - a)); pon2('#niv', 'Nivel ' + s.nivel);
  const L = []; for (let i = s.bolsa.dardo; i > 0; i -= 3) L.push(['dardo', Math.min(3, i), 'F']); for (let i = s.bolsa.hierba; i > 0; i -= 2) L.push(['hierba', Math.min(2, i), 'Q']); if (s.bolsa.llave) L.push(['llave', 1, '']); const vis = {}; let o = ''; for (let i = 0; i < ESPACIOS; i++) { const q = L[i]; o += q ? `<div class="ll">${vis[q[0]] || !q[2] ? '' : `<small>${q[2]}</small>`}${IC[q[0]]}${q[0] === 'llave' ? '' : `<em>${q[1]}</em>`}</div>` : '<div></div>'; if (q) vis[q[0]] = 1; } pon2('#bolsa', o);
  const [mt, mp] = meta(); pon2('#meta span', mt); const v = new V3(mp.x, alto(mp.x, mp.z) + (mp.tipo ? 2.6 : 2.2), mp.z).project(cam3), d = Math.round(dist(mp, h)), el = $('#marca'); let vx = v.x, vy = v.y; if (v.z > 1) { vx = -vx * 9; vy = -.7; } vx = clamp(vx, -.9, .9); vy = clamp(vy, -.55, .72); el.style.transform = `translate(${((vx + 1) / 2 * AN - 7).toFixed(1)}px,${((1 - vy) / 2 * AL - 30).toFixed(1)}px)`; ver('#marca', d > 3); pon2('#marca span', d + ' m');
  const pel = s.ents.some(e => e.esp && e.est === 'pelea' && dist(e, h) < 25), cls = pel ? 'visto' : h.oculto ? 'oculto' : '', cap = s.ents.find(e => e.tipo === 'capitan'); if (HT.est !== cls) { HT.est = cls; $('#estado').className = cls; } pon2('#estado span', pel ? 'Te han visto' : h.oculto ? 'Oculto' : h.agachado ? 'Agachado' : 'A la vista'); ver('#jefe', cap && cap.est === 'pelea'); if (cap) anc('#jefe u', cap.hp / cap.max);
  ver('#pista', !!s.uso && !s.voz || !!(s.uso && s.uso.k !== 'habla')); if (s.uso) { pon2('#pista span', s.uso.t); pon2('#pista kbd', tactil ? 'Usar' : 'E'); } ver('#voz', !!s.voz); if (s.voz) { pon2('#voz b', s.voz.n); pon2('#voz p', s.voz.t); } ver('#ayuda', !!s.ayuda); if (s.ayuda) pon2('#ayuda', s.ayuda.t); ver('#mira', h.apunta); if (h.apunta) { const f = !!puntoMira().e; if (HT.mf !== f) { HT.mf = f; $('#mira').classList.toggle('fija', f); } $('#mira').style.transform = `scale(${(2.6 - 1.6 * h.pulso).toFixed(2)})`; }
  const cb = s.combo > 1 ? `<b>${s.combo}</b> golpes${s.golpeN ? `<i>${s.golpeN}</i>` : ''}` : s.combo === 1 && s.golpeN ? `<i>${s.golpeN}</i>` : ''; ver('#combo', !!cb); if (cb && HT.cb !== cb) { HT.cb = cb; const c = $('#combo'); c.innerHTML = cb; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } ver('#aviso', !!s.aviso2); if (s.aviso2) pon2('#aviso', s.aviso2.t);
  const us = !!s.uso; if (HT.us !== us) { HT.us = us; $('#busar').classList.toggle('hay', us); }
}
const op = (n, t, d) => `<button data-p="Digit${n}"><b>${n}. ${t}</b>${d}</button>`, tiempo = t => Math.floor(t / 60) + ' min ' + Math.floor(t % 60) + ' s';
const fila = (k, t) => `<dt>${k.split(' ').map(q => `<kbd>${q.replace('_', ' ')}</kbd>`).join(' ')}</dt><dd>${t}</dd>`;
const TEC = `<dl class="teclas">${fila('W A S D', 'Moverte, con <b>Shift</b> corres')}${fila('Clic', 'Golpe ligero (o J)')}${fila('R', 'Golpe fuerte (o K)')}${fila('Clic_der.', 'Mantener para defender (o L)')}${fila('Espacio', 'Esquivar')}${fila('F', 'Mantener para apuntar un dardo, soltar para lanzar')}${fila('C G', 'Agacharte, y silbar para atraer')}${fila('E Q', 'Usar o derribar, y curarte')}${fila('V', 'Cambiar la cámara, con la rueda la acercas')}${fila('P M', 'Pausa, y silencio')}</dl>`;
const COM = () => { const [L, F] = tactil ? ['Golpe', 'Fuerte'] : ['Clic', 'R'], c = (a, t) => `<dt>${a.map(q => `<kbd>${q}</kbd>`).join(' ')}</dt><dd>${t}</dd>`; return `<dl class="teclas">${c([L, L, L, L], 'Serie de cuatro golpes')}${c([L, F], 'Patada: rompe el escudo')}${c([L, L, F], 'Giro: golpea alrededor')}${c([L, L, L, F], 'Salto: el más fuerte')}${c([tactil ? 'Correr' : 'Shift', L], 'Embestida')}${c([tactil ? 'Defender' : 'Clic der.', L], 'Defiende justo a tiempo y contragolpea')}</dl>`; };
let panA = null, avance = 0;
function panel(p) {
  const s = state, k = p + (p === 'title' ? modelosListos + errorModelos + tactil : ''); if (p === 'title' && !modelosListos) { const b = $('#barra i'); if (b) b.style.width = avance * 100 + '%'; } if (panA === k) return; panA = k; const e = $('#panel'); let t = '';
  if (p === 'title') t = `<div class="caja"><h1>Colombia Libre</h1><p>Sabana de Bacatá, 1538. Los españoles tomaron tu aldea y encerraron a tu familia. Eres un güecha, guerrero de los muiscas. Entra antes del amanecer.</p>${tactil ? '<p>Mueve con la palanca, arrastra para mirar. Mantén Dardo para apuntar y Defender para cubrirte.</p>' : TEC}${modelosListos ? `<button class="pri" data-p="Enter">Empezar${tactil ? '' : ' (Enter)'}</button>` : errorModelos ? `<p>${errorModelos}</p>` : '<p>Cargando personajes</p><div id="barra"><i></i></div>'}</div>`;
  if (p === 'pause') t = `<div class="caja" style="width:min(${tactil ? 520 : 900}px,100%)"><h2>Pausa</h2><div class="dos">${tactil ? '' : `<div>${TEC}</div>`}<div><h3>Combos</h3>${COM()}</div></div><div class="ops"><button data-p="Enter"><b>Seguir</b>Volver a la misión</button><button data-p="KeyR"><b>Empezar de nuevo</b>Desde el principio</button></div></div>`;
  if (p === 'over') t = '<div class="caja"><h2>Caíste</h2><p>Vuelves a la última piedra de ofrenda con lo que tenías allí.</p><button class="pri" data-p="Enter">Levantarse</button></div>';
  if (p === 'decide') t = `<div class="caja"><h2>La jaula se abre</h2><p>Tu madre baja la voz: «Si salimos todos, nos van a oír. Decide tú».</p><div class="ops">${op(1, 'Liberar a todos', 'Suena la alarma y vendrán todos los guardias. Dos güechas pelearán a tu lado.')}${op(2, 'Sacar a los más frágiles', 'El niño y la abuela te siguen en silencio. Los demás se quedan. Enfrentas al capitán solo, pero desprevenido.')}</div></div>`;
  if (p === 'nivel') t = `<div class="caja"><h2>Nivel ${s.nivel}</h2><p>Elige una mejora.</p><div class="ops">${op(1, 'Vida', '30 puntos más de salud, y te recuperas en parte.')}${op(2, 'Fuerza', 'Tu lanza y tus dardos hacen un 30\u00a0% más de daño.')}${op(3, 'Sigilo', 'Los guardias ven y oyen un 25\u00a0% menos lejos.')}</div></div>`;
  if (p === 'results') t = `<div class="caja"><h2>${s.gained}</h2><p>${s.libres === 'todos' ? 'La balsa cruza la laguna con toda tu familia. Atrás queda la aldea sin capitán y sin presos.' : 'El niño y la abuela cruzan la laguna contigo. En la jaula quedan tu madre y dos güechas. Prometiste volver.'}</p><p>Tiempo: ${tiempo(s.t)}. Derribos en silencio: ${s.derribos}. Veces que te vieron: ${s.vistas || 0}. Nivel ${s.nivel}.</p><button class="pri" data-p="Enter">Jugar otra vez</button></div>`;
  e.className = p === 'title' || p === 'results' ? 'claro' : ''; e.innerHTML = t; e.hidden = !t; e.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { startAudio(); hit.add(b.dataset.p); b.blur(); }; }); if (t) soltar();
}
// ---- Las figuras lado a lado (?scene=figures) ----------------------------------------------------
let filaF = null; function pintarFiguras() {
  hudOculto(); if (!modelosListos) return; if (!filaF) { const N = [['guecha', 'Güecha'], ['mujer', 'Mujer'], ['nino', 'Niño'], ['anciana', 'Anciana'], ['anciano', 'Anciano'], ['soldado', 'Soldado'], ['ballestero', 'Ballestero'], ['perro', 'Perro de guerra'], ['capitan', 'Capitán']]; filaF = N.map(([t], i) => { const f = hacerFigura(t); f.raiz.position.set((i - 4) * 1.35, alto((i - 4) * 1.35, 53) + .01, 53); f.raiz.rotation.y = t === 'perro' ? .9 : .2; esc.add(f.raiz); return f; }); const d = document.createElement('div'); d.id = 'nombres'; d.innerHTML = N.map(n => `<span>${n[1]}</span>`).join(''); document.body.append(d); esc.add(new THREE.AmbientLight('#fff0dc', 1.6)); }
  filaF.forEach(f => { for (let i = 0; i < 3; i++) f.mover({ v: 0, r: 0, x: 0, y: 0, z: 0, mx: 0, mz: 1 }, .05); }); cam3.position.set(0, alto(0, 53) + 1.35, 64.5); cam3.fov = 34; cam3.updateProjectionMatrix(); cam3.lookAt(0, alto(0, 53) + .95, 53); moverMundo(state.t, new V3(0, 0, 53), state); ren.render(esc, cam3);
}
function hudOculto() { ver('#hud', false); $('#panel').hidden = true; }

// ---- Bucle -----------------------------------------------------------------------------------
function step() { if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); } if (scene === 'title' && !modelosListos && !params.get('manual')) hit.clear(); scenes[scene].update(STEP); hit.clear(); }
let last, acc = 0, ALPHA = 1;
function tick() { const now = clock.now(); acc += Math.min(now - last, .1); last = now; while (acc >= STEP) { step(); acc -= STEP; } ALPHA = acc / STEP; drawFrame(); }
function drawFrame() { scene === 'figures' ? pintarFiguras() : pintar(); }
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > .1) tick(); }
window.game = { get scene() { return scene; }, get state() { return state; }, press(c) { hit.add(c); }, hold(c, on) { on ? down.add(c) : down.delete(c); }, get events() { return events; }, step(n = 1, draw = true, alpha = 1) { for (let i = 0; i < n; i++) step(); if (draw) { ALPHA = alpha; drawFrame(); } } };
reset(); scene = params.get('scene') || 'title'; last = clock.now();
cargarModelos(a => { avance = a; }).then(() => { if (params.get('manual') === '1') drawFrame(); }, e => { errorModelos = 'No se pudieron cargar los personajes. Vuelve a abrir la página.'; console.error(e); });
if (params.get('manual') === '1') drawFrame(); else { requestAnimationFrame(frame); setInterval(timer, 50); }
