// Calculs du cas Ngolè : situation de référence, liaisons, choix du site, choix énergétique, emprise, crue.
// Fonctions pures, exécutées aussi sous Node par tools/check-case.mjs.
import { H, hv, PROFIL_CSI, PROFIL_ATELIER, USAGES, ACTUEL } from './data.js';
import * as T from './terrain.js';

const sum = (a) => a.reduce((s, x) => s + x, 0);

export function profil(atelier = true) { return PROFIL_CSI.map((c, i) => c + (atelier ? PROFIL_ATELIER[i] : 0)); }

export function reference() {
  const p = profil(true);
  const eCSI = sum(PROFIL_CSI), eAt = sum(PROFIL_ATELIER), e = eCSI + eAt;
  const pointe = Math.max(...p), hPointe = p.indexOf(pointe);
  const pmoy = e / 24;
  const req = sum(USAGES.map((u) => u.req)), auj = sum(USAGES.map((u) => u.auj));
  const g = ACTUEL.groupeCSI, r = ACTUEL.rapeuse;
  return {
    eCSI, eAt, e, pointe, hPointe, pmoy, fc: pmoy / pointe, I: courant(pointe),
    req, auj, couv: auj / req,
    gasoilL: g.L * 365, gasoilCout: g.L * 365 * hv('gasoil'), superL: r.L * 365, superCout: r.L * 365 * hv('sup'),
    co2Actuel: (g.L * hv('feGasoil') + r.L * hv('feEssence')) * 365 / 1000,
  };
}
export const energieAn = (jours = hv('jours')) => sum(PROFIL_CSI) * 365 + sum(PROFIL_ATELIER) * jours;
export function courant(PkW) { return (PkW * 1000) / (Math.sqrt(3) * hv('U') * hv('cosphi')); }

export function liaison(L, o = {}) {
  const jours = o.jours ?? hv('jours'), S = o.S ?? hv('S');
  const R = (hv('rho') * L) / S;
  const Ip = courant(reference().pointe);
  const dU = Math.sqrt(3) * Ip * R * hv('cosphi');
  const pertesJour = (p) => sum(p.map((P) => (3 * R * courant(P) ** 2) / 1000));
  const pjA = pertesJour(profil(true)), pjC = pertesJour(profil(false));
  const pertesAn = pjA * jours + pjC * (365 - jours);
  const eAn = energieAn(jours);
  const cout = L * (o.coutCable ?? hv('coutCable'));
  return { L, R, Ip, dU, chute: dU / hv('U'), pertesJour: pjA, pertesAn, pertesPct: pertesAn / eAn, cout, coutPertes: pertesAn * hv('duree') * hv('prixKWh') };
}

// Choix du site à installation identique (feuille 1 du tableur de référence).
export function compareSites(o = {}) {
  const a = liaison(o.LA ?? 150, o), b = liaison(o.LB ?? 520, o), b2 = liaison(640, o);
  const tech = (l, sur) => l.cout + l.coutPertes + sur;
  const prejA = (o.surfaceA ?? hv('emprise')) * hv('margeMar') * hv('duree');
  const A = { ...a, surelev: hv('surelev'), tech: tech(a, hv('surelev')), prejudice: prejA };
  A.eco = A.tech + prejA;
  const B = { ...b, surelev: 0, tech: tech(b, 0), prejudice: 0 }; B.eco = B.tech;
  const B2 = { ...b2, surelev: 0, tech: tech(b2, 0), prejudice: 0 }; B2.eco = B2.tech;
  return { A, B, B2, ecartTech: B.tech - A.tech, ecartEco: B.eco - A.eco, ecartTechB2: B2.tech - A.tech };
}

// Choix énergétique à même service (feuille 2).
export function compareEnergie(o = {}) {
  const jours = o.jours ?? hv('jours'), fs = o.fs ?? hv('fs'), vieBat = o.vieBat ?? 10, gasoil = o.gasoil ?? hv('gasoil');
  const n = hv('duree'), E = energieAn(jours);
  const dL = E * hv('cs15');
  const dTot = hv('invDiesel') + 2 * hv('rempDiesel') + n * (hv('entDiesel') + dL * gasoil);
  const hL = E * (1 - fs) * hv('cs10');
  let nRemp = 0; for (let y = vieBat; y < n; y += vieBat) nRemp++;
  const hTot = hv('invHyb') + nRemp * hv('batRemp') + n * (hv('entHyb') + hL * gasoil);
  const D = { L: dL, carb: dL * gasoil, co2: (dL * hv('feGasoil')) / 1000, inv: hv('invDiesel'), tot: dTot, kwh: dTot / (E * n) };
  const Hy = { L: hL, carb: hL * gasoil, co2: (hL * hv('feGasoil')) / 1000, inv: hv('invHyb'), tot: hTot, kwh: hTot / (E * n), nRemp };
  return { E, D, H: Hy, evite: D.co2 - Hy.co2 };
}

// Emprise et espacement (feuille 3 du classeur S3).
export function emprise(o = {}) {
  const kWc = hv('kWc'), pm = o.pm ?? 550, sm = 2.6, L = o.L ?? 2.3, beta = o.beta ?? 10, alpha = o.alpha ?? 30;
  const n = Math.ceil((kWc * 1000) / pm), surf = n * sm;
  const rad = Math.PI / 180, h = L * Math.sin(beta * rad);
  return { n, surf, ratio: hv('emprise') / kWc, part: surf / hv('emprise'), prod: kWc * hv('irr') * 0.75, h, pas: L * Math.cos(beta * rad) + h / Math.tan(alpha * rad) };
}
export const ombre = (H, alpha) => H / Math.tan((alpha * Math.PI) / 180);
export function ombres(alpha = 30) {
  return T.TREES.map((t) => { const d = T.distToRect(t.p, t.site === 'A' ? T.A_EMP : T.B_EMP), o = ombre(t.h, alpha); return { ...t, d, o, atteint: o >= d }; });
}

// Crue de référence et cote du plancher (feuille 4).
export function crue(hEau, o = {}) {
  const terrain = o.terrain ?? Math.round(T.z(...T.A_CENTRE) * 10) / 10, marge = o.marge ?? 0.5;
  const repere = terrain + hEau, requis = repere + marge, maxi = terrain + hv('surelevH');
  return { terrain, repere, requis, maxi, surelevation: requis - (terrain + 0.3), possible: requis <= maxi + 1e-9, seuil: hv('surelevH') - marge };
}
export const pCentennale = (n = 20) => 1 - 0.99 ** n;

// Perte agricole (feuille 7).
export function perteAgricole(o = {}) {
  const s = o.surface ?? hv('emprise'), an = s * hv('margeMar');
  const rempl = (o.saisons ?? 2) * an + (o.remise ?? 100000);
  return { an, sans: an * hv('duree'), avec: rempl, rapport: rempl / (an * hv('duree')) };
}

// Pente entre deux points (en %).
export function pente(p1, p2) { const D = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]); return { D, dz: T.z(...p1) - T.z(...p2), p: ((T.z(...p1) - T.z(...p2)) / D) * 100 }; }

// Règle de Fecteau simplifiée du cours : note = 2 × intensité + étendue + durée.
export function fecteau(i, e, d) { const n = 2 * i + e + d; return { n, classe: n >= 9 ? 'majeure' : n >= 7 ? 'moyenne' : 'mineure' }; }
