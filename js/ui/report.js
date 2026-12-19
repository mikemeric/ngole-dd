// Rapport imprimable : pièces produites dans l'application, en annexe du dossier collectif.
import { itemsOf, seanceScore, allSeances } from '../case/items.js';
import { varianteDe, VERSION } from '../case/data.js';
import { SEANCES } from '../missions.js';
import * as Store from '../core/store.js';
import { esc } from './items-ui.js';
const fr = (v) => Number(v).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
export function reportHTML(S) {
  const t = S.team || { nom: '?', membres: [] };
  let h = `<div class="kicker">Ngolè 3D · rapport d\u2019équipe</div><h2>${esc(t.nom)}</h2><p class="small">${esc(t.membres.map((m) => `${m.nom} (${m.mat})`).join(' · '))}${t.groupe ? ' · groupe ' + esc(t.groupe) : ''} · édité le ${new Date().toLocaleString('fr-FR')} · version ${VERSION} · code ${Store.code(S)}</p>
  <p class="fiction">Cas pédagogique fictif. UE Développement durable et impact environnemental, LP MER, INUBIL et Université de Limoges.</p>`;
  h += `<table class="t"><tr><th>Séquence</th><th class="n">Questions faites</th><th class="n">Note indicative</th><th>Code</th></tr>${allSeances.map((s) => { const sc = seanceScore(S, s); return `<tr><td>S${s} ${esc(SEANCES[s].titre)}</td><td class="n">${sc.done}/${sc.n}</td><td class="n">${fr(sc.note)}</td><td>${Store.code(S, s)}</td></tr>`; }).join('')}</table>`;
  for (const s of allSeances) {
    const tx = itemsOf(s).filter((i) => i.type === 'text' && S.ans[i.id]?.text);
    if (!tx.length) continue;
    h += `<h3>S${s} · ${esc(SEANCES[s].livrable)}</h3>` + tx.map((i) => `<p class="small"><b>${esc(i.q)}</b></p><p style="white-space:pre-wrap">${esc(S.ans[i.id].text)}</p>`).join('');
  }
  if (S.ans.s8_dec?.tries?.length) { const d = S.ans.s8_dec.tries.at(-1); h += `<h3>Recommandation retenue</h3><p>${d.choix === 'R' ? 'Report motivé' : 'Site ' + d.choix}</p>`; }
  const vs = t.membres.filter((m) => S.choices['var_' + m.mat]);
  if (vs.length) h += `<h3>Variantes individuelles</h3>` + vs.map((m) => { const v = varianteDe(m.mat); return `<p class="small"><b>${esc(m.nom)} (${esc(m.mat)})</b> · ${esc(v.txt)}</p><p style="white-space:pre-wrap">${esc(S.choices['var_' + m.mat])}</p>`; }).join('');
  if (S.carnet.length) h += `<h3>Carnet de terrain</h3><ol class="small">${S.carnet.map((e) => `<li>[${esc(e.tag)}] ${esc(e.t)} (S${e.s}) : ${esc(e.v)}</li>`).join('')}</ol>`;
  return h;
}
