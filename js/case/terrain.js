// Géométrie de référence du cas fictif de Ngolè (portage exact de ngole_terrain.py, séance 3).
// Repère local en mètres : x vers l'est, y vers le nord ; altitudes relatives (plateau vers +12 m).
// Les tracés valent exactement les longueurs du dossier : A 150 m, B1 520 m, B2 640 m.

export function ym(x) { return 24.5 + 6 * Math.sin((x - 487) / 60) + 3 * Math.sin((x - 487) / 23); }
const clip = (t, a, b) => Math.min(b, Math.max(a, t));
function S(t) { t = clip(t, 0, 1); return t * t * (3 - 2 * t); }

export function z(x, y) {
  const d = y - ym(x);
  const base = 1.0 + Math.min(Math.max(d, 0) * 0.02, 1.2) + 10.0 * S((d - 60) / 220);
  const vallon = 2.6 * Math.exp(-(((x - 300) / 24) ** 2)) * clip((d - 40) / 120, 0, 1) * clip((330 - d) / 60, 0, 1);
  const est = 0.0015 * (x - 300) * S((d - 200) / 100);
  return base - vallon + est;
}

export function plen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }

export const COFFRET = [520, 210];
export const CSI = [480, 212];
export const ATELIER = [580, 210];
export const PISTE_Y = 362, PISTE_W = 6, CHEMIN_X = 530;
export const A_X0 = 476, A_Y0 = 62, EMP_W = 22, EMP_H = 22.5;
export const A_EMP = [[A_X0, A_Y0], [A_X0 + 22, A_Y0], [A_X0 + 22, A_Y0 + 22.5], [A_X0, A_Y0 + 22.5]];
export const A_CENTRE = [A_X0 + 11, A_Y0 + 11.25];
export const TRACE_A = [COFFRET, [520, 82], [498, 82]];
export const B_X0 = 40, B_Y0 = 372;
export const B_EMP = [[B_X0, B_Y0], [B_X0 + 22, B_Y0], [B_X0 + 22, B_Y0 + 22.5], [B_X0, B_Y0 + 22.5]];
export const B_CENTRE = [B_X0 + 11, B_Y0 + 11.25];
export const ACC_Y = PISTE_Y + PISTE_W / 2 + 2;

function x1() {
  let lo = 100, hi = 500;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; const L = plen([[62, B_Y0], [62, ACC_Y], [m, ACC_Y], COFFRET]); if (L > 520) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
export const X1 = x1();
export const TRACE_B1 = [[62, B_Y0], [62, ACC_Y], [X1, ACC_Y], COFFRET];
export const TRACE_B2 = [[62, B_Y0], [62, ACC_Y], [CHEMIN_X, ACC_Y], [CHEMIN_X, COFFRET[1]], COFFRET];
export const DEPART_CSI = [COFFRET, CSI];
export const DEPART_ATELIER = [COFFRET, ATELIER];

const dx = COFFRET[0] - X1, dy = COFFRET[1] - ACC_Y;
const sinA = Math.abs(dy) / Math.hypot(dx, dy);
export const EB_H = 90 * sinA, EB_YTOP = 352, EB_YBOT = EB_YTOP - EB_H;
const xOnDiag = (y) => X1 + ((y - ACC_Y) / dy) * dx;
export const EBONGUE = [[xOnDiag(EB_YTOP) - 45, EB_YTOP], [xOnDiag(EB_YTOP) + 40, EB_YTOP], [xOnDiag(EB_YBOT) + 42, EB_YBOT], [xOnDiag(EB_YBOT) - 38, EB_YBOT]];
export const GIC = [[462, 52], [512, 52], [512, 92], [462, 92]];
export const MANGUIER = [446, 70];
export const KAPOKIER = [94, 384];
export const PALMIER = [527, 60];
export const AVOCATIER = [20, 395];
export const RN = [425, 236];
export const SENTIER = [[480, 205], [470, 170], [478, 130], [468, 100], [470, 93]];

// Arbres repères (hauteurs du dossier et des plans)
export const TREES = [
  { id: 'manguier', nom: 'Manguier', p: MANGUIER, h: 10, site: 'A', note: 'Repère de crue de 2019 au pied' },
  { id: 'palmier', nom: 'Palmier', p: PALMIER, h: 12, site: 'A' },
  { id: 'fromager', nom: 'Fromager (kapokier)', p: KAPOKIER, h: 20, site: 'B' },
  { id: 'avocatier', nom: 'Avocatier', p: AVOCATIER, h: 7, site: 'B' },
];

// Distance d'un point au bord d'un rectangle d'emprise (0 si dedans)
export function distToRect(p, r) {
  const xs = r.map((q) => q[0]), ys = r.map((q) => q[1]);
  const ddx = Math.max(Math.min(...xs) - p[0], 0, p[0] - Math.max(...xs));
  const ddy = Math.max(Math.min(...ys) - p[1], 0, p[1] - Math.max(...ys));
  return Math.hypot(ddx, ddy);
}
export function pointInPoly(p, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
// Emprise du domaine modélisé
export const BOUNDS = { x0: -20, x1: 660, y0: -30, y1: 470 };
