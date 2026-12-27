// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Es divertido infiltrarse, pelear con poco y decidir a quién salvar en una misión corta?
// Date: 2026-12-27
// Movimiento por código sobre el esqueleto de los modelos: los pies se plantan en el suelo
// (cinemática inversa), el peso pasa de una pierna a otra y cada pose se funde con la anterior.
'use strict';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = t => t * t * (3 - 2 * t);
const angDif = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Pose neutra. x+ es la izquierda del personaje, z+ el frente. Metros sobre un cuerpo de 1,76.
// h: cadera, s: torso, c: cabeza, L/R: pies, m/n: mano derecha/izquierda, dp/dy: dirección del arma
const NEUTRA = {
  hx: 0, hy: -.025, hz: 0, hrx: 0, hry: 0, hrz: 0, srx: 0, sry: 0, srz: 0, crx: 0, cry: 0,
  Lx: 0, Ly: 0, Lz: 0, Lp: 0, Rx: 0, Ry: 0, Rz: 0, Rp: 0,
  mx: -.29, my: .9, mz: .1, nx: .29, ny: .9, nz: .1, dp: 0, dy: 0, dos: 0, ag: .55, caida: 0,
};
const BASES = { // reposo de cada figura; g: guardia de combate
  lanza: { mx: -.36, my: 1.13, mz: .17, dp: 1.5, dy: 0, nx: .3, ny: .9, nz: .06, Lz: .06, Rz: -.05, Lx: .02, Rx: -.02 },
  lanza_g: { mx: -.23, my: 1.03, mz: -.02, dp: .1, dy: .1, dos: 1, ag: .56, sry: -.55, cry: .5, hry: -.2, hy: -.1, Lz: .24, Rz: -.24, Lx: .02, Rx: -.05, srx: .1 },
  lanza_c: { mx: -.27, my: .84, mz: .12, dp: .06, dy: .05, dos: 0, nx: .3, ny: .8, nz: .3, hy: -.34, srx: .5, crx: -.42, Lz: .2, Rz: -.22, Lx: .05, Rx: -.05 },
  lanza_d: { mx: -.33, my: 1.02, mz: .36, dp: .62, dy: .98, dos: 1, ag: .62, sry: -.18, cry: .16, hy: -.17, srx: .1, crx: -.04, Lz: .26, Rz: -.26, Lx: .06, Rx: -.08 },
  apunta: { mx: -.36, my: 1.12, mz: .12, dp: 1.35, nx: .4, ny: 1.6, nz: -.22, sry: .55, cry: -.5, Lz: -.2, Rz: .2, hy: -.07 },
  espada: { mx: -.34, my: .93, mz: .16, dp: -.25, dy: 0, nx: .32, ny: 1.0, nz: .14, Lz: .05, Rz: -.05 },
  espada_g: { mx: -.3, my: 1.12, mz: .2, dp: .85, dy: .15, nx: .13, ny: 1.2, nz: .36, sry: -.35, cry: .32, hy: -.1, Lz: .22, Rz: -.2, srx: .08 },
  ballesta: { mx: -.17, my: 1.02, mz: .22, dp: -.35, dy: .55, dos: 1, ag: .3, Lz: .05, Rz: -.05 },
  ballesta_g: { mx: -.11, my: 1.37, mz: .16, dp: 0, dy: .04, dos: 1, ag: .34, sry: -.5, cry: .46, hy: -.07, Lz: .2, Rz: -.2 },
  mandoble: { mx: -.3, my: 1.02, mz: .18, dp: -.5, dy: .2, nx: .3, ny: .92, nz: .1, Lz: .08, Rz: -.06 },
  mandoble_g: { mx: -.2, my: 1.12, mz: .22, dp: 1.0, dy: .2, dos: 1, ag: -.16, sry: -.4, cry: .36, hy: -.1, Lz: .25, Rz: -.24, srx: .06 },
  libre: { srx: .02 },
  baston: { mx: -.33, my: 1.02, mz: .22, dp: 1.5, nx: .27, ny: .9, nz: .1, srx: .1, crx: -.06 },
  cautivo: { mx: -.05, my: 1.02, mz: .24, nx: .05, ny: 1.02, nz: .24, srx: .2, crx: .15, hy: -.04 },
};
// Acciones: [momento 0..1, cambios]. Se funden sobre la base; dirigen también cadera y pies.
const ACC = {
  atq1: [[0, {}], [.26, { mx: -.27, my: 1.08, mz: -.3, dp: .04, dy: .04, dos: 1, ag: .6, sry: -.95, cry: .8, hz: -.1, hy: -.13, srx: 0 }], [.42, { mx: -.1, my: 1.2, mz: .5, dp: .0, dy: 0, dos: 1, ag: .2, sry: .45, cry: -.35, hz: .2, hy: -.2, srx: .22, Lz: .48, Rz: -.42 }], [.6, { mx: -.12, my: 1.17, mz: .42, dos: 1, ag: .24, sry: .3, cry: -.25, hz: .16, hy: -.18, srx: .18, Lz: .46, Rz: -.4, dp: .02 }], [1, null]],
  atq2: [[0, {}], [.28, { mx: -.42, my: 1.12, mz: -.02, dp: .12, dy: -1.35, dos: 1, ag: .3, sry: -1.1, cry: .85, hry: -.3, hy: -.12, Rz: -.3 }], [.42, { mx: -.12, my: 1.12, mz: .46, dp: 0, dy: -.1, dos: 1, ag: .3, sry: .1, cry: 0, hy: -.17, srx: .15, Rz: .1, Lz: .2 }], [.55, { mx: .12, my: 1.1, mz: .38, dp: .06, dy: 1.25, dos: 1, ag: .26, sry: .9, cry: -.7, hry: .3, hy: -.15, srx: .12, Rz: .32, Lz: -.14 }], [1, null]],
  atq3: [[0, {}], [.36, { mx: -.12, my: 1.72, mz: .0, dp: 1.95, dy: .1, dos: 1, ag: -.36, srx: -.28, crx: .2, sry: -.2, hy: .0, hz: -.06, Lz: .1 }], [.5, { mx: -.06, my: 1.12, mz: .5, dp: -.2, dy: 0, dos: 1, ag: .3, srx: .5, crx: -.35, hy: -.27, hz: .2, Lz: .5, Rz: -.4 }], [.7, { mx: -.06, my: 1.06, mz: .48, dp: -.24, dos: 1, ag: .3, srx: .48, crx: -.35, hy: -.28, hz: .2, Lz: .5, Rz: -.4 }], [1, null]],
  // golpe con el regatón de la lanza, de abajo hacia arriba
  culata: [[0, {}], [.3, { mx: -.34, my: 1.32, mz: -.1, dp: -.75, dy: .3, dos: 1, ag: .3, sry: .7, cry: -.55, hry: .25, hy: -.16, Rz: -.34, Lz: .2 }], [.44, { mx: -.16, my: 1.3, mz: .5, dp: 2.5, dy: .2, dos: 1, ag: -.34, sry: -.6, cry: .45, hry: -.2, hy: -.08, hz: .14, srx: .05, Rz: .4, Lz: -.2 }], [.6, { mx: -.18, my: 1.36, mz: .42, dp: 2.35, dos: 1, ag: -.34, sry: -.5, cry: .4, hy: -.08, hz: .12, Rz: .38, Lz: -.2 }], [1, null]],
  pesado: [[0, {}], [.42, { mx: -.16, my: 1.8, mz: -.14, dp: 2.3, dy: .1, dos: 1, ag: -.36, srx: -.36, crx: .28, sry: -.3, hy: .02, hz: -.12, Lz: .16, Rz: -.3 }], [.54, { mx: -.04, my: .98, mz: .54, dp: -.36, dy: 0, dos: 1, ag: .3, srx: .62, crx: -.45, hy: -.34, hz: .24, Lz: .56, Rz: -.46 }], [.74, { mx: -.04, my: .94, mz: .52, dp: -.38, dos: 1, ag: .3, srx: .58, crx: -.42, hy: -.34, hz: .22, Lz: .56, Rz: -.46 }], [1, null]],
  patada: [[0, {}], [.3, { mx: -.36, my: 1.1, mz: -.02, dp: .9, dos: 0, nx: .36, ny: 1.12, nz: .2, srx: -.08, sry: .3, cry: -.2, hy: -.05, hz: .04, Rx: .02, Ry: .5, Rz: .2, Rp: -.3, Lz: -.02 }], [.46, { mx: -.44, my: 1.06, mz: -.22, dp: 1.0, dos: 0, nx: .42, ny: 1.2, nz: -.1, srx: -.42, crx: .3, sry: -.2, hy: -.05, hz: .16, Rx: .1, Ry: .82, Rz: .86, Rp: -.5, Lz: -.08 }], [.58, { srx: -.36, crx: .26, hz: .14, Rx: .1, Ry: .76, Rz: .8, Rp: -.4, Lz: -.08, dos: 0 }], [.8, { Ry: .12, Rz: .4, hz: .1, srx: .06, dos: .5 }], [1, null]],
  giro: [[0, {}], [.2, { mx: -.4, my: 1.14, mz: -.08, dp: .05, dy: -1.3, dos: 1, ag: .3, sry: -.9, cry: .7, hy: -.2, Lz: .2, Rz: -.2 }], [.4, { mx: -.14, my: 1.12, mz: .48, dp: .02, dy: .5, dos: 1, ag: .28, sry: .4, cry: -.1, hy: -.24, srx: .12, Lz: .3, Rz: -.3, Lx: .08, Rx: -.08 }], [.68, { mx: .06, my: 1.1, mz: .44, dp: .04, dy: 1.1, dos: 1, ag: .26, sry: .8, cry: -.5, hy: -.2, srx: .12, Lz: .1, Rz: .1 }], [1, null]],
  salto: [[0, {}], [.18, { hy: -.36, srx: .4, crx: -.3, mx: -.3, my: .9, mz: .1, dp: .4, dos: 1, ag: .4, Lz: .2, Rz: -.2 }], [.42, { hy: .5, srx: -.34, crx: .3, mx: -.14, my: 1.84, mz: -.1, dp: 2.2, dos: 1, ag: -.36, Ly: .66, Ry: .52, Lz: .16, Rz: -.34, Lp: .4, Rp: .8 }], [.56, { hy: -.38, hz: .22, srx: .66, crx: -.46, mx: -.04, my: .98, mz: .54, dp: -.4, dos: 1, ag: .3, Ly: 0, Ry: 0, Lz: .56, Rz: -.44 }], [.76, { hy: -.38, hz: .2, srx: .6, crx: -.42, mx: -.04, my: .94, mz: .52, dp: -.4, dos: 1, ag: .3, Lz: .56, Rz: -.44 }], [1, null]],
  embiste: [[0, {}], [.24, { mx: -.28, my: 1.16, mz: -.3, dp: .06, dos: 1, ag: .6, sry: -.9, cry: .75, srx: .2, hy: -.14 }], [.44, { mx: -.06, my: 1.26, mz: .62, dp: -.02, dos: 0, nx: .46, ny: 1.1, nz: -.32, sry: .6, cry: -.5, srx: .42, crx: -.3, hz: .3, hy: -.3, Lz: .66, Rz: -.56 }], [.66, { mx: -.06, my: 1.22, mz: .56, dp: -.04, dos: 0, sry: .5, cry: -.42, srx: .38, crx: -.28, hz: .26, hy: -.28, Lz: .62, Rz: -.52 }], [1, null]],
  contra: [[0, {}], [.2, { mx: .14, my: 1.2, mz: .26, dp: .1, dy: 1.3, dos: 1, ag: .3, sry: .9, cry: -.7, hy: -.16 }], [.42, { mx: -.34, my: 1.22, mz: .4, dp: .12, dy: -1.1, dos: 1, ag: .3, sry: -.8, cry: .6, srx: .12, hy: -.2, hz: .14, Rz: .34, Lz: -.2 }], [.6, { mx: -.36, my: 1.2, mz: .34, dp: .12, dy: -1.2, dos: 1, ag: .3, sry: -.7, cry: .55, hy: -.18, hz: .12, Rz: .32, Lz: -.2 }], [1, null]],
  remate: [[0, {}], [.3, { mx: -.1, my: 1.66, mz: .16, dp: -1.0, dos: 1, ag: -.34, srx: -.2, crx: .3, hy: .02 }], [.42, { mx: -.04, my: 1.06, mz: .46, dp: -.95, dos: 1, ag: -.3, srx: .55, crx: -.2, hy: -.36, hz: .14, Lz: .44, Rz: -.36 }], [.7, { mx: -.04, my: 1.02, mz: .44, dp: -.95, dos: 1, ag: -.3, srx: .5, crx: -.15, hy: -.36, hz: .14, Lz: .44, Rz: -.36 }], [1, null]],
  para: [[0, {}], [.2, { mz: .2, srx: -.16, crx: .1, hz: -.12, hy: -.2, Rz: -.36 }], [1, null]],
  desvia: [[0, {}], [.25, { mx: -.42, my: 1.36, mz: .34, dp: 1.0, dy: -.5, dos: 1, ag: .4, sry: -.7, cry: .6, hz: .08, hy: -.14 }], [1, null]],
  silba: [[0, {}], [.2, { nx: .06, ny: 1.52, nz: .2, crx: -.06 }], [.75, { nx: .06, ny: 1.53, nz: .2, crx: -.1 }], [1, null]],
  estoque: [[0, {}], [.6, { mx: -.36, my: 1.2, mz: -.2, dp: .05, dy: .1, sry: -.8, cry: .7, hy: -.15, hz: -.1, nx: .2, ny: 1.16, nz: .4 }], [.72, { mx: -.1, my: 1.28, mz: .62, dp: 0, dy: 0, sry: .5, cry: -.4, srx: .28, hz: .24, hy: -.22, Lz: .54, Rz: -.42, nx: .4, ny: 1.05, nz: -.05 }], [1, null]],
  escudazo: [[0, {}], [.56, { nx: .26, ny: 1.14, nz: .1, sry: .6, cry: -.5, hy: -.18, hz: -.08, srx: .1 }], [.7, { nx: -.02, ny: 1.26, nz: .6, sry: -.6, cry: .5, srx: .26, hz: .26, hy: -.16, Lz: .5, Rz: -.4, mx: -.44, my: 1.0, mz: -.1 }], [1, null]],
  reves: [[0, {}], [.5, { mx: .16, my: 1.36, mz: .3, dp: .9, dy: 1.4, sry: .7, cry: -.55, hy: -.12 }], [.66, { mx: -.46, my: 1.1, mz: .36, dp: -.05, dy: -1.1, sry: -.7, cry: .55, srx: .18, hz: .16, hy: -.17, Rz: .3, Lz: -.1 }], [1, null]],
  golpeI: [[0, {}], [.22, { sry: .75, srz: -.22, srx: -.12, cry: .5, hx: .08, hz: -.1, hy: -.1, Rz: -.3 }], [1, null]],
  golpeD: [[0, {}], [.22, { sry: -.75, srz: .22, srx: -.12, cry: -.5, hx: -.08, hz: -.1, hy: -.1, Lz: -.3 }], [1, null]],
  mareo: [[0, {}], [.2, { srx: .4, srz: .15, crx: .3, hy: -.18, mx: -.3, my: .8, dp: -.6, dos: 0, Lz: .2, Rz: -.24 }], [.5, { srx: .34, srz: -.18, crx: .3, hy: -.2, hx: -.06, my: .78, dp: -.6, dos: 0, Lz: .1, Rz: -.3 }], [.8, { srx: .3, srz: .1, crx: .2, hy: -.16, my: .84, dos: 0 }], [1, null]],
  muere: [[0, {}], [.2, { hy: -.2, srx: .3, crx: .4, dos: 0, dp: -.8 }], [.5, { hy: -.1, srx: .05, crx: -.2, dos: 0, dp: 0, mx: -.6, my: 1.2, mz: .1, nx: .62, ny: 1.25, nz: .05, Lx: .1, Rx: -.12, Lz: .16 }], [1, { srx: 0, crx: -.15, dos: 0, dp: 0, mx: -.62, my: 1.16, mz: 0, nx: .64, ny: 1.3, nz: 0, Lx: .12, Rx: -.14, Lz: .2, Lp: .5, Rp: .5 }]],
  otea: [[0, {}], [.22, { nx: .1, ny: 1.66, nz: .2, cry: -.4, srx: .06 }], [.7, { nx: .1, ny: 1.66, nz: .2, cry: .5, sry: .2, srx: .06 }], [1, null]],
  estira: [[0, {}], [.4, { srx: -.2, crx: -.2, nx: .5, ny: 1.5, nz: -.1, hy: .0 }], [.65, { srx: -.24, srz: .12, crx: -.2, nx: .5, ny: 1.6, nz: -.1 }], [1, null]],
  explica: [[0, {}], [.2, { nx: .34, ny: 1.2, nz: .34, crx: -.05 }], [.42, { nx: .16, ny: 1.14, nz: .42, crx: .08 }], [.66, { nx: .46, ny: 1.32, nz: .3, cry: .2 }], [1, null]],
  llama: [[0, {}], [.2, { nx: .4, ny: 1.75, nz: .1 }], [.38, { nx: .2, ny: 1.8, nz: .14 }], [.55, { nx: .42, ny: 1.76, nz: .1 }], [.74, { nx: .2, ny: 1.8, nz: .14 }], [1, null]],
  sigilo: [[0, {}], [.22, { mx: -.2, my: 1.5, mz: -.1, dp: 1.2, dos: 1, ag: -.3, srx: -.1, hy: -.06, nx: .1, ny: 1.4, nz: .4 }], [.38, { mx: -.05, my: 1.3, mz: .5, dp: .1, dy: .2, dos: 1, ag: -.3, srx: .3, hy: -.14, hz: .15, Lz: .4, Rz: -.3 }], [.75, { mx: -.1, my: .95, mz: .4, dp: -.1, dos: 1, ag: -.2, srx: .55, hy: -.32, hz: .1, Lz: .4, Rz: -.3 }], [1, null]],
  dardo: [[0, {}], [.18, { nx: .42, ny: 1.66, nz: -.34, sry: .85, cry: -.7, srx: -.12, hz: -.06 }], [.38, { nx: .06, ny: 1.42, nz: .6, sry: -.5, cry: .4, srx: .28, hz: .12, Rz: .3, Lz: -.25, hy: -.1 }], [1, null]],
  cura: [[0, {}], [.25, { nx: .2, ny: .95, nz: .2, crx: .2 }], [.5, { nx: .05, ny: 1.5, nz: .2, crx: -.1, srx: .02 }], [.75, { nx: .05, ny: 1.5, nz: .2, crx: -.16 }], [1, null]],
  toma: [[0, {}], [.45, { nx: .16, ny: .72, nz: .42, srx: .6, crx: -.1, hy: -.26, Lz: .2, Rz: -.2 }], [1, null]],
  ofrenda: [[0, {}], [.3, { hy: -.42, srx: .35, crx: .25, nx: .05, ny: 1.15, nz: .3, Lz: .2, Rz: -.3 }], [.75, { hy: -.42, srx: .35, crx: .25, nx: .05, ny: 1.15, nz: .3, Lz: .2, Rz: -.3 }], [1, null]],
  golpe: [[0, {}], [.22, { srx: -.38, crx: .25, srz: .15, hz: -.12, hy: -.1, Rz: -.3, sry: .3 }], [1, null]],
  tajo: [[0, {}], [.62, { mx: -.36, my: 1.62, mz: -.14, dp: 2.2, dy: 0, sry: -.7, cry: .6, srx: -.1, hz: -.06, nx: .2, ny: 1.15, nz: .34 }], [.74, { mx: .02, my: 1.05, mz: .52, dp: -.15, dy: .45, sry: .55, cry: -.4, srx: .3, hz: .18, hy: -.17, Lz: .42, Rz: -.35, nx: .34, ny: 1.05, nz: .0 }], [1, null]],
  dispara: [[0, {}], [.1, { mz: .05, my: 1.42, srx: -.1, dp: .12 }], [1, null]],
  tension: [[0, {}], [.3, { dp: -1.2, dy: 0, mx: -.06, my: 1.0, mz: .3, ag: .12, srx: .5, hy: -.18, crx: -.1 }], [.6, { dp: -1.2, my: 1.12, mz: .24, mx: -.06, ag: .1, srx: .3, hy: -.1 }], [1, null]],
  cap1: [[0, {}], [.55, { mx: -.36, my: 1.5, mz: -.12, dp: 1.5, dy: -.9, dos: 1, ag: -.16, sry: -.95, cry: .8, hz: -.08 }], [.7, { mx: .16, my: 1.12, mz: .46, dp: -.05, dy: 1.0, dos: 1, ag: -.16, sry: .8, cry: -.6, srx: .2, hz: .18, hy: -.18, Rz: .3, Lz: -.1 }], [1, null]],
  cap2: [[0, {}], [.5, { mx: .22, my: 1.42, mz: .16, dp: 1.1, dy: 1.6, dos: 1, ag: -.16, sry: .9, cry: -.7 }], [.68, { mx: -.3, my: 1.08, mz: .42, dp: -.05, dy: -1.1, dos: 1, ag: -.16, sry: -.6, cry: .5, srx: .2, hz: .18, hy: -.18 }], [1, null]],
  cap3: [[0, {}], [.6, { mx: -.28, my: 1.3, mz: -.32, dp: .02, dy: 0, dos: 1, ag: -.14, sry: -1.0, cry: .9, hy: -.26, hz: -.16, srx: .1 }], [.7, { mx: -.06, my: 1.26, mz: .62, dp: 0, dos: 0, nx: .45, ny: 1.1, nz: -.3, sry: .5, cry: -.4, srx: .32, hz: .28, hy: -.26, Lz: .6, Rz: -.5 }], [.85, { mx: -.06, my: 1.22, mz: .58, dp: -.05, dos: 0, sry: .45, cry: -.4, srx: .32, hz: .26, hy: -.26, Lz: .6, Rz: -.5 }], [1, null]],
};

ACC.pica = ACC.atq1; ACC.barre = ACC.atq2; // el lancero español usa las mismas formas de lanza
const mQ = new THREE.Matrix4(), eul = new THREE.Euler();
function base2(d, p, out) { // giro que lleva los ejes a (dirección, lado de la articulación)
  const y = d.clone().normalize(), z = p.clone().addScaledVector(y, -p.dot(y));
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(y, -y.z);
  z.normalize(); return out.setFromRotationMatrix(mQ.makeBasis(new V3().crossVectors(y, z), y, z));
}
function doblar(r, t, a, b, polo) { // dos huesos: dónde quedan la articulación y la punta
  const d = t.clone().sub(r), L = clamp(d.length(), Math.abs(a - b) + .02, a + b - .003); d.normalize();
  const p = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(), u = (a * a - b * b + L * L) / (2 * L);
  return { m: r.clone().addScaledVector(d, u).addScaledVector(p, Math.sqrt(Math.max(0, a * a - u * u))), e: r.clone().addScaledVector(d, L), p };
}
function clonar(src) { // copia de un modelo con su propio esqueleto
  const mapa = new Map(), c = src.clone(true);
  (function par(a, b) { mapa.set(a, b); a.children.forEach((h, i) => par(h, b.children[i])); })(src, c);
  const esq = new Map(); // las piezas de una figura comparten esqueleto: una sola textura de huesos por figura
  src.traverse(o => {
    if (!o.isSkinnedMesh) return; const k = o.skeleton.bones.map(b => b.uuid).join() + o.skeleton.boneInverses.map(m => m.elements[12].toFixed(4) + m.elements[13].toFixed(4)).join();
    if (!esq.has(k)) esq.set(k, new THREE.Skeleton(o.skeleton.bones.map(b => mapa.get(b)), o.skeleton.boneInverses));
    const n = mapa.get(o); n.skeleton = esq.get(k); n.bindMatrix.copy(o.bindMatrix); n.bindMatrixInverse.copy(o.bindMatrixInverse);
  });
  return c;
}
const HUESOS = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'upper_armL', 'forearmL', 'handL', 'shoulderR', 'upper_armR', 'forearmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];

// Junta en una sola malla las piezas hermanas del mismo material: menos trabajo para la tarjeta gráfica
function fundir(g) {
  g.children.forEach(c => { if (!c.isMesh && !c.isLight) fundir(c); }); const m = new Map();
  for (const c of g.children) if (c.isMesh && !c.isInstancedMesh && !c.children.length && !c.userData.suelto) { if (!m.has(c.material)) m.set(c.material, []); m.get(c.material).push(c); }
  for (const [mat, L] of m) { if (L.length < 2) continue; const A = { position: [], normal: [], uv: [] };
    for (const c of L) { c.updateMatrix(); const q = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(c.matrix), n = q.attributes.position.count; for (const k in A) { const a = q.attributes[k] ? q.attributes[k].array : new Float32Array(n * 2); for (let i = 0; i < a.length; i++) A[k].push(a[i]); } g.remove(c); }
    const r = new THREE.BufferGeometry(); for (const k in A) r.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); g.add(new THREE.Mesh(r, mat)); }
  return g;
}

class Rig {
  constructor(src, base) {
    this.raiz = new THREE.Group(); this.cuerpo = clonar(src); this.raiz.add(this.cuerpo);
    this.base = base; this.b = {}; this.pose = { ...NEUTRA, ...BASES[base] }; this.fase = Math.random() * .5; this.marcha = 0; this.t = Math.random() * 9;
    this.mx = 0; this.mz = 1; this.vPrev = 0; this.inc = 0; this.ladeo = 0; this.rPrev = null; this.pisa = 0; this.vel = {}; this.gir = 0; this.pg = 0;
    this.cuerpo.updateMatrixWorld(true); const inv = this.cuerpo.matrixWorld.clone().invert();
    for (const n of HUESOS) {
      const o = this.cuerpo.getObjectByName(n), m = inv.clone().multiply(o.matrixWorld), q = new Q4(), p = new V3(); m.decompose(p, q, new V3());
      this.b[n] = { o, q0: q, p0: p, m0: m, W: q.clone(), P: p.clone(), pa: null };
    }
    for (const n of HUESOS) { const pa = o => Object.values(this.b).find(x => x.o === o.parent); this.b[n].pa = pa(this.b[n].o) || null; }
    this.k = this.b.hips.p0.y / .94; this.lados = {};
    for (const s of ['L', 'R']) {
      const g = n => this.b[n + s].p0, x = { mu: g('forearm').distanceTo(g('upper_arm')), an: g('hand').distanceTo(g('forearm')), md: g('shin').distanceTo(g('thigh')), es: g('foot').distanceTo(g('shin')) };
      const at = new V3(0, 0, -1), ad = new V3(0, 0, 1);
      x.bmu = base2(g('forearm').clone().sub(g('upper_arm')), at, new Q4()).invert(); x.ban = base2(g('hand').clone().sub(g('forearm')), at, new Q4()).invert();
      x.bmd = base2(g('shin').clone().sub(g('thigh')), ad, new Q4()).invert(); x.bes = base2(g('foot').clone().sub(g('shin')), ad, new Q4()).invert();
      x.bma = base2(ad, g('hand').clone().sub(g('forearm')), new Q4()).invert(); this.lados[s] = x;
    }
  }
  fija(hueso, obj) { // cuelga un objeto dibujado en las medidas de la pose de reposo
    const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(this.b[hueso].m0).invert(); g.add(obj); if (!obj.isMesh) fundir(obj); this.b[hueso].o.add(g);
    obj.traverse(o => { if (o.isMesh) o.castShadow = true; }); return obj;
  }
  poner(n, W) { const b = this.b[n]; b.W.copy(W); }
  lugar(n) { const b = this.b[n], a = b.pa; return b.P.copy(b.p0).sub(a.p0).applyQuaternion(this._r.copy(a.W).multiply(this._s.copy(a.q0).invert())).add(a.P); }
  // e: { v, mx, mz, guardia, agachado, apunta, acc:{n,t,d}, mirar:[x,y], suelo(x,z), caida }
  mover(e, dt) {
    this._r = this._r || new Q4(); this._s = this._s || new Q4();
    dt = Math.min(dt, .1); this.t += dt; const v = e.v || 0, k = this.k, corre = suave(clamp((v - 2.9) / 2.2, 0, 1));
    this.marcha += (clamp(v / .7, 0, 1) - this.marcha) * (1 - Math.exp(-9 * dt)); const w = this.marcha;
    if (v > .1) { const f = 1 - Math.exp(-10 * dt); this.mx += (e.mx - this.mx) * f; this.mz += (e.mz - this.mz) * f; }
    const agach = e.agachado ? 1 : 0;
    // ---- Marcha: zancada según velocidad; el pie de apoyo retrocede justo a la velocidad del cuerpo
    const zanc = (lerp(.75 + .36 * Math.min(v, 3), 2.95, corre) * (agach ? .82 : 1)) * k, apoyo = lerp(.62, .37, corre);
    const antes = this.fase; this.fase = (this.fase + v * dt / zanc) % 1; const f = this.fase; this.pisa = v > .4 && ((antes < .5 && f >= .5) || f < antes) ? 1 : 0;
    const ac = (v - this.vPrev) / Math.max(dt, .001); this.vPrev = v; this.inc += (clamp(ac * .02, -.16, .16) - this.inc) * (1 - Math.exp(-7 * dt));
    let gr = 0; if (this.rPrev !== null) gr = angDif(this.rPrev, e.r || 0) / Math.max(dt, .001); this.rPrev = e.r || 0;
    this.ladeo += (clamp(-gr * v * .012, -.2, .2) - this.ladeo) * (1 - Math.exp(-8 * dt));
    const b = { ...NEUTRA, ...BASES[this.base] };
    const g = e.defensa && BASES[this.base + '_d'] ? BASES[this.base + '_d'] : e.agachado && BASES[this.base + '_c'] ? BASES[this.base + '_c'] : e.apunta ? BASES.apunta : e.guardia && BASES[this.base + '_g'] ? BASES[this.base + '_g'] : null; if (g) Object.assign(b, g);
    if (e.cautivo) Object.assign(b, BASES.cautivo);
    const libre = !b.dos, sn = Math.sin(TAU * f), cs2 = Math.cos(TAU * 2 * f);
    // cuanto más golpeado, más encorvado, más jadea y más cojea
    const da = suave(clamp(((e.dano || 0) - .2) / .7, 0, 1)); this.jad = (this.jad || 0) + dt * (1.7 + 2.6 * da); const resp = Math.sin(this.jad), am2 = 1 + 2.6 * da;
    b.srx += resp * .012 * am2 + da * .17; b.crx += da * .1 - resp * .012 * da; b.srz += da * .07; b.hy -= da * .035; b.my += resp * .006 * am2 - da * .03; b.ny += resp * .006 * am2 - da * .05; b.hx += Math.sin(this.t * .6) * .012 * (1 - w); b.cry += Math.sin(this.t * .37) * .1 * (1 - w) * (e.guardia ? 0 : 1);
    // pies
    for (const [s, o, sg] of [['L', 0, 1], ['R', .5, -1]]) {
      const p = (f + o) % 1, L = zanc * apoyo / k; let a, y = 0, pi = 0;
      if (p < apoyo) { const u = p / apoyo; a = L * (.5 - u); pi = u < .16 ? lerp(-.3, 0, u / .16) * (1 - corre) : u > .6 ? suave((u - .6) / .4) * lerp(.62, .85, corre) : 0; y = pi > 0 ? pi * .11 : 0; }
      else { const u = (p - apoyo) / (1 - apoyo), q = suave(u); a = L * (-.5 + q) - Math.sin(Math.PI * u) * L * .1 * corre; y = Math.sin(Math.PI * Math.pow(u, .8)) * lerp(.085, .34, corre) + (1 - u) * .07; pi = lerp(lerp(.62, 1.15, corre), -.3 * (1 - corre), suave(Math.min(1, u * 1.15))); }
      const q = 1 - w; b[s + 'z'] = b[s + 'z'] * q + a * this.mz * w; b[s + 'x'] = b[s + 'x'] * q + (a * this.mx - sg * lerp(.03, .055, corre)) * w; b[s + 'y'] = y * w; b[s + 'p'] = pi * w * (this.mz < -.3 ? -.3 : 1);
    }
    // girar sin avanzar: pasos cortos en el sitio; la cabeza va delante del cuerpo
    this.gir += (clamp(gr, -8, 8) - this.gir) * (1 - Math.exp(-10 * dt)); const pg = clamp(Math.abs(this.gir) / 2.2 - .15, 0, 1) * (1 - w); this.pg = (this.pg + dt * 2.1 * (pg > .05 ? 1 : 0)) % 1; const lp = Math.sin(TAU * this.pg);
    b.Ly += Math.max(0, lp) * .09 * pg; b.Ry += Math.max(0, -lp) * .09 * pg; b.hx -= lp * .02 * pg; b.cry += clamp(this.gir * .1, -.4, .4) * (1 - .5 * w); b.sry += clamp(this.gir * .045, -.2, .2);
    if (e.guardia && w < .6) { const q = Math.sin(this.t * 4.6), z2 = (1 - w); b.hy -= (.5 + .5 * q) * .022 * z2; b.hx += Math.sin(this.t * 2.3) * .022 * z2; b.my += Math.sin(this.t * 4.6 + .7) * .014; b.sry += Math.sin(this.t * 1.9) * .05 * z2; }
    // cadera y torso acompañan el paso
    b.hy += w * (lerp(-.028 + -.018 * cs2, -.09 - .045 * Math.cos(TAU * 2 * (f - apoyo * .5)), corre)); b.hx += w * sn * lerp(.022, .01, corre) * (1 - .4 * agach);
    if (da > 0) { const co = Math.max(0, Math.sin(TAU * f)) * w * da * (1 - .5 * corre); b.hy -= co * .055; b.hrz += co * .09; b.srz -= co * .13; b.srx += co * .06; }
    b.hry -= w * Math.cos(TAU * f) * lerp(.1, .2, corre) * this.mz; b.hrz += w * sn * .035 + this.ladeo * .5; b.srz += -w * sn * .03 + this.ladeo * .5;
    b.sry += w * Math.cos(TAU * f) * lerp(.17, .42, corre) * (libre ? 1 : .4) * this.mz; b.srx += this.inc * (this.mz) + corre * .24 * w + w * .03; b.crx -= corre * .16 * w; b.srz -= this.inc * this.mx;
    const br = Math.cos(TAU * f) * w * this.mz; // brazos al revés de las piernas
    if (libre && !e.cautivo) {
      const am = lerp(.17, .27, corre) * (agach ? .4 : 1); b.nz += -br * am + corre * w * .1; b.ny += corre * w * .2 + Math.max(0, -br) * .1 * (1 + corre); b.nx -= corre * w * .05;
      if (!e.apunta) { const arm = this.base === 'lanza' || this.base === 'baston'; b.mz += br * am * (arm ? .5 : 1) + corre * w * .06; b.my += corre * w * (arm ? -.1 : .16); if (this.base === 'lanza' && !agach) b.dp = lerp(b.dp, .16, suave(clamp((v - 1) / 2.4, 0, 1))); }
    }
    if (e.mirar) { b.cry += e.mirar[0]; b.crx += e.mirar[1]; }
    // ---- Acción por encima de la base
    let rap = 15; const A = e.acc;
    if (A && A.n === 'esquiva') { const u = clamp(A.t / A.d, 0, 1), c = Math.sin(Math.PI * Math.min(1, u * 1.15)); b.hy -= .3 * c; b.srx += .42 * c * e.mz; b.srz -= .42 * c * e.mx; b.crx -= .2 * c; for (const [s, g2] of [['L', 1], ['R', -1]]) { b[s + 'z'] = lerp(b[s + 'z'], (g2 * .34) * e.mz, c); b[s + 'x'] = lerp(b[s + 'x'], g2 * .06 + g2 * .24 * Math.abs(e.mx), c); b[s + 'y'] = Math.max(0, (g2 > 0 ? .12 : .06) * c); b[s + 'p'] = g2 < 0 ? .5 * c : 0; } rap = 30; }
    else if (A && ACC[A.n]) {
      const K = ACC[A.n], u = clamp(A.t / A.d, 0, 1); let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
      const z = suave(clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1)), a = K[i][1] || {}, c = K[i + 1][1] || {};
      const pies = { Lz: 1, Rz: 1, Lx: 1, Rx: 1 }; for (const n of new Set([...Object.keys(a), ...Object.keys(c)])) { const va = n in a ? a[n] : b[n], vc = n in c ? c[n] : b[n]; b[n] = pies[n] ? lerp(lerp(va, vc, z), b[n], w * .7) : lerp(va, vc, z); } rap = 34;
    }
    // ---- Todo cambio se funde
    const ps = this.pose, ya = !this.vivo, fp = ya ? 1 : 1 - Math.exp(-(w > .5 ? 60 : e.acc ? 34 : 16) * dt); this.vivo = true;
    for (const n in b) { if (n[0] === 'L' || n[0] === 'R') ps[n] += (b[n] - ps[n]) * fp; else if (ya) ps[n] = b[n]; }
    // el resto sigue a la pose como un resorte: llega con un poco de inercia y se asienta
    if (!ya) { const om = rap * 1.4, N = Math.max(1, Math.ceil(dt * 90)), hh = dt / N, V = this.vel; for (const n in b) if (n[0] !== 'L' && n[0] !== 'R') { let v2 = V[n] || 0, q = ps[n]; for (let i = 0; i < N; i++) { v2 += (om * om * (b[n] - q) - 1.5 * om * v2) * hh; q += v2 * hh; } V[n] = v2; ps[n] = q; } }
    this.aplicar(e);
  }
  aplicar(e) {
    const p = this.pose, B = this.b, k = this.k, E = (x, y, z) => new Q4().setFromEuler(eul.set(x, y, z, 'YXZ'));
    const W = (n, D) => B[n].W.copy(D).multiply(B[n].q0);
    const Dh = E(p.hrx, p.hry, p.hrz); B.hips.P.copy(B.hips.p0).add(new V3(p.hx, p.hy, p.hz).multiplyScalar(k)); W('hips', Dh);
    const m = E(p.srx * .5, p.sry * .5, p.srz * .5), Ds = Dh.clone().slerp(new Q4(), .5).multiply(m), Dc = Ds.clone().multiply(m);
    this.lugar('spine'); W('spine', Ds); this.lugar('chest'); W('chest', Dc);
    const Dn = Dc.clone().multiply(E(p.crx * .4, p.cry * .4, 0)), Dk = Dn.clone().multiply(E(p.crx * .6, p.cry * .6, -p.srz * .6));
    this.lugar('neck'); W('neck', Dn); this.lugar('head'); W('head', Dk);
    const cen = B.chest.p0, tor = (x, y, z) => new V3(x, y, z).multiplyScalar(k).sub(cen).applyQuaternion(Dc).add(B.chest.P);
    const cp = Math.cos(p.dp), dir = new V3(Math.sin(p.dy) * cp, Math.sin(p.dp), Math.cos(p.dy) * cp);
    const mR = tor(p.mx, p.my, p.mz), mL = tor(p.nx, p.ny, p.nz); this.punta = (this.punta || new V3()).copy(mR).addScaledVector(dir, 1.12 * k); this.medio = (this.medio || new V3()).copy(mR).addScaledVector(dir, .45 * k); if (p.dos > .01) mL.lerp(mR.clone().addScaledVector(dir, p.ag * k), clamp(p.dos, 0, 1));
    for (const [s, meta, sx] of [['R', mR, -1], ['L', mL, 1]]) {
      const x = this.lados[s], h = 'shoulder' + s, u = 'upper_arm' + s, a = 'forearm' + s, mn = 'hand' + s; this.lugar(h); W(h, Dc); this.lugar(u);
      const r = doblar(B[u].P, meta, x.mu, x.an, new V3(sx * .55, -.55, -.75).applyQuaternion(Dc)), q = new Q4();
      B[u].W.copy(base2(r.m.clone().sub(B[u].P), r.p, q)).multiply(x.bmu).multiply(B[u].q0); this.lugar(a);
      const da = r.e.clone().sub(r.m); const Ra = base2(da, r.p, new Q4()).multiply(x.ban); B[a].W.copy(Ra).multiply(B[a].q0); this.lugar(mn);
      if (s === 'R' && this.arma) B[mn].W.copy(base2(dir, da, new Q4()).multiply(x.bma)).multiply(B[mn].q0);
      else if (s === 'L' && this.escudo) B[mn].W.copy(Dc).multiply(E(0, -p.sry * .8, 0)).multiply(B[mn].q0);
      else B[mn].W.copy(Ra).multiply(B[mn].q0);
    }
    const c = Math.cos(e.r || 0), sn = Math.sin(e.r || 0);
    for (const s of ['L', 'R']) {
      const x = this.lados[s], t = 'thigh' + s, z = 'shin' + s, ft = 'foot' + s, o = B[ft].p0, meta = new V3(o.x + p[s + 'x'] * k, o.y + p[s + 'y'] * k, o.z + p[s + 'z'] * k);
      if (e.suelo) meta.y += clamp(e.suelo(e.x + meta.x * c + meta.z * sn, e.z - meta.x * sn + meta.z * c) - e.y, -.3, .3);
      this.lugar(t); const r = doblar(B[t].P, meta, x.md, x.es, new V3((s === 'L' ? 1 : -1) * .12, 0, 1).applyQuaternion(Dh));
      B[t].W.copy(base2(r.m.clone().sub(B[t].P), r.p, new Q4())).multiply(x.bmd).multiply(B[t].q0); this.lugar(z);
      B[z].W.copy(base2(r.e.clone().sub(r.m), r.p, new Q4())).multiply(x.bes).multiply(B[z].q0); this.lugar(ft); W(ft, E(p[s + 'p'], 0, 0));
    }
    const q = new Q4();
    for (const n of HUESOS) { if (n === 'root') continue; const b = B[n]; b.o.quaternion.copy(q.copy(b.pa.W).invert().multiply(b.W)); }
    B.hips.o.position.copy(B.hips.P).sub(B.root.P).applyQuaternion(q.copy(B.root.W).invert());
  }
}
