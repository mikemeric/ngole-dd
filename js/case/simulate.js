// « Simuler une année à Ngolè » : bilan horaire sur 8 760 h d'un mini-réseau PV + batteries LFP + groupe d'appoint.
// Modèle pédagogique déterministe, calibré pour qu'avec les hypothèses par défaut la fraction solaire vaille 85 % (valeur annoncée [H]).
import { hv, PROFIL_CSI, PROFIL_ATELIER, USAGES, inRange, SAISON, IRR_MOIS, MOIS, rng, hashStr } from './data.js';

export const PR_CALIBRE = 0.6017;
export const DERATE_V5 = 0.755; // fraction solaire mesurée de 65 % (variante 5) // rendement global calibré (vérifié par tools/check-case.mjs)
const JM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function simulateYear(o = {}) {
  const site = o.site ?? 'B', jours = o.jours ?? hv('jours'), derate = o.derate ?? 1, cuve = o.cuve ?? 400;
  const stockAvantPluies = !!o.stockAvantPluies, crueH = o.crueH ?? 0, plancher = o.plancher ?? 0.3, pr = (o.pr ?? PR_CALIBRE) * derate;
  const r = rng(hashStr('NGOLE-ANNEE-' + (o.seed ?? 1)));
  const kWc = hv('kWc'), cap = hv('batt'), eta = 0.95, gMax = 9;
  // jours d'atelier répartis régulièrement dans l'année
  const atelierJour = []; let acc = 0; for (let d = 0; d < 365; d++) { acc += jours / 365; if (acc >= 1 - 1e-9) { atelierJour.push(true); acc -= 1; } else atelierJour.push(false); }
  let soc = cap * 0.6, fuel = cuve, day = 0;
  const M = MOIS.map((m, i) => ({ mois: m, saison: SAISON[i], load: 0, pv: 0, gen: 0, L: 0, coupure: 0, huReq: 0, huOk: 0, livraisons: 0, crue: false }));
  const res = { load: 0, pv: 0, gen: 0, L: 0, curt: 0, coupureH: 0, huReq: 0, huOk: 0, evts: [] };
  // épisode de crue : une semaine en grande saison des pluies (octobre) si la hauteur d'eau dépasse le plancher du local technique (site A)
  const crueActive = site === 'A' && crueH > plancher;
  for (let m = 0; m < 12; m++) {
    // livraisons de gasoil : site B toute l'année (piste) ; site A seulement en saison sèche (sentier impraticable)
    const livrable = site === 'B' || SAISON[m] === 0;
    const plein = stockAvantPluies ? cuve + 600 : cuve; // fût supplémentaire de 600 L rempli avant les pluies (mesure de gestion)
    for (let d = 0; d < JM[m]; d++, day++) {
      const ciel = 0.55 + 0.9 * r(); // variabilité journalière de l'ensoleillement
      const irrJ = IRR_MOIS[m] * Math.min(1.35, ciel);
      const at = atelierJour[day];
      if (livrable && fuel < 0.25 * cuve) { fuel = site === 'A' && SAISON[(m + 1) % 12] === 1 ? plein : cuve; M[m].livraisons++; }
      if (livrable && site === 'A' && stockAvantPluies && SAISON[(m + 1) % 12] === 1 && d === JM[m] - 3) { fuel = plein; M[m].livraisons++; }
      const inCrue = crueActive && m === 9 && d >= 10 && d < 17;
      if (inCrue && d === 10) { M[m].crue = true; res.evts.push({ m, txt: 'Crue : le local technique du site A est inondé pendant 7 jours.' }); }
      for (let h = 0; h < 24; h++) {
        const load = PROFIL_CSI[h] + (at ? PROFIL_ATELIER[h] : 0);
        const sun = h >= 6 && h < 18 ? Math.sin((Math.PI * (h + 0.5 - 6)) / 12) : 0;
        const pv = kWc * pr * irrJ * sun * (Math.PI / 24);
        let ok = true, gen = 0;
        if (inCrue) ok = false;
        else {
          let net = pv - load;
          if (net >= 0) { const ch = Math.min(net * eta, cap - soc); soc += ch; res.curt += net - ch / eta; }
          else {
            const need = -net, dis = Math.min(need, soc * eta); soc -= dis / eta;
            const rest = need - dis;
            if (rest > 1e-9) {
              const g = Math.min(gMax, rest), L = g * hv('cs10');
              if (fuel >= L) { fuel -= L; gen = g; } else { ok = false; }
            }
          }
        }
        let huReq = 0, huOk = 0;
        for (const u of USAGES) if (inRange(h, u.d, u.f)) { huReq++; if (ok) huOk++; }
        M[m].load += load; M[m].pv += ok ? Math.min(pv, load) : 0; M[m].gen += gen; M[m].L += gen * hv('cs10'); M[m].huReq += huReq; M[m].huOk += huOk; if (!ok) M[m].coupure++;
      }
    }
    if (M[m].coupure > 0 && !M[m].crue) res.evts.push({ m, txt: `${MOIS[m]} : panne sèche du groupe d'appoint (${M[m].coupure} h sans électricité).` });
  }
  for (const x of M) { res.load += x.load; res.gen += x.gen; res.L += x.L; res.coupureH += x.coupure; res.huReq += x.huReq; res.huOk += x.huOk; x.couv = x.huOk / x.huReq; x.fs = 1 - x.gen / x.load; }
  res.fs = 1 - res.gen / res.load; res.couv = res.huOk / res.huReq; res.co2 = (res.L * hv('feGasoil')) / 1000; res.cout = res.L * hv('gasoil');
  res.mois = M; res.moisMin = M.reduce((a, x, i) => (x.couv < M[a].couv ? i : a), 0); res.moisFsMin = M.reduce((a, x, i) => (x.fs < M[a].fs ? i : a), 0);
  return res;
}
