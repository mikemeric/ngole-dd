// Affichage et saisie des questions : essais dégressifs (100, 85, 70 %), valeur de reprise après trois essais.
import { itemScore, fraction, MAXTRIES, FACT, REMED, LEOPOLD, PAIRES, PGES, DECISION, decisionScore, textScore, parseNum } from '../case/items.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const frn = (v, d) => { const n = Number(v); if (!isFinite(n)) return String(v); const dd = d ?? (Math.abs(n) >= 1000 ? 0 : Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : 2); return n.toLocaleString('fr-FR', { maximumFractionDigits: dd }); };

function shuffleIdx(n, seed) { const a = [...Array(n).keys()]; let s = seed; for (let i = n - 1; i > 0; i--) { s = (s * 1103515245 + 12345) & 0x7fffffff; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const solText = (it) => {
  switch (it.type) {
    case 'num': return `${frn(it.exp)} ${it.unit}`;
    case 'choice': return Array.isArray(it.ok) ? it.ok.map((k) => it.opts[k]).join(' ou ') : it.opts[it.ok];
    case 'multi': return it.id === 's4_leopold' ? 'Voir la matrice corrigée ci-dessous.' : it.ok.map((k) => it.opts[k]).join(' ; ');
    case 'classify': return it.cards.map((c) => `${c[0]} → ${it.cats[c[1]]}`).join(' ; ');
    default: return '';
  }
};

// Indice donné pendant les essais guidés (après les trois essais notés) : il oriente sans donner la valeur.
function indice(it, raw) {
  switch (it.type) {
    case 'num': { const x = parseNum(raw), e = it.exp; if (!isFinite(x)) return ''; const r = e ? Math.abs(x / e) : 1; if (e && (r > 8 || r < 0.125)) return 'Votre dernière réponse est loin de l\u2019ordre de grandeur attendu : vérifiez les unités et les conversions.'; return x > e ? 'Votre dernière réponse est trop élevée.' : 'Votre dernière réponse est trop faible.'; }
    case 'choice': return 'Cette option n\u2019est pas la bonne : relisez la question et le dossier.';
    case 'multi': { const a = new Set((raw || []).map(String)), ok = new Set(it.ok.map(String)); let tp = 0, fp = 0; for (const x of a) (ok.has(x) ? tp++ : fp++); return `${tp} bonne${tp > 1 ? 's' : ''} case${tp > 1 ? 's' : ''} sur ${ok.size}${fp ? `, ${fp} en trop` : ''}.`; }
    case 'classify': { let n = 0; it.cards.forEach((c, i) => { if (raw && raw[i] === c[1]) n++; }); return `${n} carte${n > 1 ? 's' : ''} bien placée${n > 1 ? 's' : ''} sur ${it.cards.length}.`; }
    case 'pges': return `${Math.round(fraction(it, raw) * 9)} élément${fraction(it, raw) * 9 > 1 ? 's' : ''} juste${fraction(it, raw) * 9 > 1 ? 's' : ''} sur 9.`;
    case 'decision': return decisionScore(raw).msg;
    case 'pair': return 'La révision doit répondre directement à l\u2019objection choisie.';
    default: return '';
  }
}
// ctx : { S, save(), onAnswer(it, ok), locked(it) → raison ou null, onPair(raw) }
export function renderItem(it, ctx) {
  const S = ctx.S, rec = S.ans[it.id], sc = itemScore(it, rec), el = document.createElement('div'); el.className = 'item'; el.id = 'it-' + it.id;
  const left = MAXTRIES - (rec?.tries?.length || 0);
  const pill = sc.done ? (sc.ok ? `<span class="pill ok">✓ ${Math.round(sc.score * 100)} %</span>` : sc.open ? `<span class="pill">essais guidés</span>` : `<span class="pill ko">${Math.round(sc.score * 100)} %</span>`) : it.type === 'text' ? '' : `<span class="pill">${left} essai${left > 1 ? 's' : ''}</span>`;
  const blocked = ctx.locked(it);
  let h = `<div class="q">${esc(it.q)} ${pill}</div>`;
  if (it.help) h += `<div class="help">${esc(it.help)}</div>`;
  if (blocked) { el.innerHTML = h + `<div class="fb info">${esc(blocked)}</div>`; return el; }
  const last = rec?.tries?.[rec.tries.length - 1];
  const fini = sc.done && !sc.open; // juste, ou valeur de reprise demandée
  const dis = fini ? 'disabled' : '';
  switch (it.type) {
    case 'num': h += `<div class="row-in"><input type="text" inputmode="decimal" autocomplete="off" aria-label="${esc(it.q)}" value="${esc(sc.ok ? last : '')}" ${dis}><span class="unit">${esc(it.unit)}</span><button class="btn" data-go ${dis}>Vérifier</button></div>`; break;
    case 'choice': { const o = shuffleIdx(it.opts.length, it.id.length * 7 + it.opts.length); h += `<div class="opts">${o.map((k) => `<label><input type="radio" name="r-${it.id}" value="${k}" ${dis} ${fini && last === k ? 'checked' : ''}><span>${esc(it.opts[k])}</span></label>`).join('')}</div><button class="btn" data-go ${dis}>Vérifier</button>`; break; }
    case 'multi':
      if (it.id === 's4_leopold') h += leopoldHTML(last, fini);
      else h += `<div class="opts">${it.opts.map((o, k) => `<label><input type="checkbox" value="${k}" ${dis} ${last && last.map(String).includes(String(k)) ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`;
      h += `<button class="btn" data-go ${dis}>Vérifier</button>`; break;
    case 'classify': h += it.cards.map((c, i) => `<div class="cls-row"><span>${esc(c[0])}</span><select data-i="${i}" ${dis} aria-label="${esc(c[0])}"><option value="">choisir…</option>${it.cats.map((k, j) => `<option value="${j}" ${last && last[i] === j ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>`).join('') + `<button class="btn" data-go ${dis} style="margin-top:8px">Vérifier</button>`; break;
    case 'text': { const t = rec?.text || ''; h += `<textarea aria-label="${esc(it.q)}" placeholder="Rédigez ici (${it.min} caractères au moins)">${esc(t)}</textarea><div class="row-in" style="justify-content:space-between"><span class="small" data-len>${t.length} / ${it.min} caractères</span><button class="btn" data-go>Enregistrer</button></div>`; if (rec?.text) h += `<div class="fb info">Texte enregistré. Il sera relu par l'enseignant ; la note automatique ne porte que sur la longueur et la présence des notions du cours.</div>`; break; }
    case 'auto': h += `<div class="fb ${sc.done ? 'ok' : 'info'}">${sc.done ? 'Fait.' : esc(ctx.autoHint?.(it) || 'Se valide automatiquement.')}</div>`; break;
    case 'pair': h += `<div class="fld"><span class="small">Objection entendue</span><select class="sel" data-k="obj" ${dis} style="max-width:100%"><option value="">choisir…</option>${PAIRES.objections.map((o, k) => `<option value="${k}" ${last?.obj === k ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div><div class="fld"><span class="small">Révision du projet</span><select class="sel" data-k="mod" ${dis} style="max-width:100%"><option value="">choisir…</option>${PAIRES.mods.map((o, k) => `<option value="${k}" ${last?.mod === k ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div><button class="btn" data-go ${dis}>Valider la révision</button>`; break;
    case 'pges': h += pgesHTML(last, fini) + `<button class="btn" data-go ${dis}>Vérifier le plan</button>`; break;
    case 'decision': h += decisionHTML(last, fini) + `<button class="btn" data-go ${dis}>Vérifier la cohérence</button>`; break;
  }
  // retour
  if (rec?.tries?.length && it.type !== 'text') {
    const f = fraction(it, last);
    if (sc.ok && !sc.remed) h += `<div class="fb ok">Juste${sc.tries > 1 ? ` au ${sc.tries}e essai (${Math.round(FACT[sc.tries - 1] * 100)} %)` : ''}.${it.sol ? ' ' + esc(it.sol) : ''}</div>`;
    else if (sc.ok) h += `<div class="fb ok">Bonne réponse retrouvée après les trois essais notés : ${Math.round(REMED * 100)} % des points.${it.sol ? ' ' + esc(it.sol) : ''}</div>`;
    else if (sc.open) h += `<div class="fb reprise"><b>Les trois essais notés sont passés, mais vous pouvez continuer.</b> ${esc(indice(it, last))} Retrouver la bonne réponse rapporte encore ${Math.round(REMED * 100)} % des points.${it.s === 3 ? ' En séance 3, la valeur n\u2019est pas donnée : reprenez vos plans et vos mesures.' : ''}</div>${it.s === 3 ? '' : '<button class="btn ghost" data-reprise style="margin-top:6px">Afficher la valeur de reprise (termine la question)</button>'}`;
    else if (sc.done) h += `<div class="fb reprise"><b>Valeur de reprise</b> pour continuer le cas : ${esc(solText(it) || 'voir le corrigé en séance')}.${it.sol ? ' ' + esc(it.sol) : ''}</div>`;
    else h += `<div class="fb ko">${it.type === 'decision' ? esc(decisionScore(last).msg) : f > 0 && f < 1 ? `Partiellement juste (${Math.round(f * 100)} %).` : 'Pas encore.'} Il vous reste ${left} essai${left > 1 ? 's' : ''} noté${left > 1 ? 's' : ''}.</div>`;
    if (it.grave) { const g = it.grave[last]; if (g !== undefined) h += `<div class="fb ko"><b>Erreur grave</b> (−0,5 point) : ${esc(g)}</div>`; }
  }
  if (it.id === 's4_leopold' && fini) h += `<div class="small">Cases attendues : ${it.ok.map((x) => { const [a, c] = x.split('-'); return esc(LEOPOLD.acts[a] + ' × ' + LEOPOLD.comps[c]); }).join(' ; ')}.</div>`;
  el.innerHTML = h;
  const go = el.querySelector('[data-go]');
  if (it.type === 'text') { const ta = el.querySelector('textarea'), ln = el.querySelector('[data-len]'); ta.addEventListener('input', () => (ln.textContent = `${ta.value.length} / ${it.min} caractères`)); }
  go?.addEventListener('click', () => {
    let raw;
    switch (it.type) {
      case 'num': raw = el.querySelector('input').value.trim(); if (!isFinite(parseNum(raw))) return ctx.toast('Saisissez un nombre.'); break;
      case 'choice': { const r = el.querySelector('input:checked'); if (!r) return ctx.toast('Choisissez une réponse.'); raw = Number(r.value); break; }
      case 'multi': raw = [...el.querySelectorAll('input[type=checkbox]:checked')].map((x) => (it.id === 's4_leopold' ? x.value : Number(x.value))); if (!raw.length) return ctx.toast('Cochez au moins une case.'); break;
      case 'classify': raw = [...el.querySelectorAll('select')].map((s) => (s.value === '' ? null : Number(s.value))); if (raw.some((x) => x === null)) return ctx.toast('Classez toutes les cartes.'); break;
      case 'text': { const t = el.querySelector('textarea').value; ctx.S.ans[it.id] = { text: t, at: Date.now() }; ctx.answered(it); return; }
      case 'pair': { const o = el.querySelector('[data-k=obj]').value, m = el.querySelector('[data-k=mod]').value; if (o === '' || m === '') return ctx.toast('Choisissez une objection et une révision.'); raw = { obj: Number(o), mod: Number(m) }; break; }
      case 'pges': raw = PGES.impacts.map((_, k) => ({ m: num(el, `m${k}`), r: num(el, `r${k}`), i: num(el, `i${k}`) })); if (raw.some((x) => x.m < 0 || x.r < 0 || x.i < 0)) return ctx.toast('Complétez les trois lignes.'); break;
      case 'decision': raw = readDecision(el); if (!raw.choix) return ctx.toast('Choisissez A, B ou report.'); break;
    }
    const r = (ctx.S.ans[it.id] ||= { tries: [] }); r.tries.push(raw); ctx.answered(it, raw);
  });
  el.querySelector('[data-reprise]')?.addEventListener('click', () => { ctx.S.ans[it.id].reprise = true; ctx.answered(it); });
  if (it.type === 'decision') { el.querySelectorAll('input[name=dch]').forEach((x) => x.addEventListener('change', () => { const v = x.value; el.querySelector('.dec-cond').classList.toggle('hidden', v === 'R'); el.querySelector('.dec-rep').classList.toggle('hidden', v !== 'R'); })); }
  return el;
}
const num = (el, k) => { const v = el.querySelector(`[data-p="${k}"]`).value; return v === '' ? -1 : Number(v); };

function leopoldHTML(last, done) {
  const set = new Set(last || []);
  let h = `<div class="leo"><table><tr><th></th><th></th>${LEOPOLD.comps.map((c) => `<th class="c">${esc(c)}</th>`).join('')}</tr>`;
  LEOPOLD.acts.forEach((a, r) => { h += `<tr><td class="small">${esc(LEOPOLD.phases[r])}</td><th class="r">${esc(a)}</th>${LEOPOLD.comps.map((_, c) => `<td><input type="checkbox" value="${r}-${c}" ${set.has(`${r}-${c}`) ? 'checked' : ''} ${done ? 'disabled' : ''} aria-label="${esc(a)} × ${esc(LEOPOLD.comps[c])}"></td>`).join('')}</tr>`; });
  return h + '</table></div>';
}
function pgesHTML(last, done) {
  const sel = (k, list, v) => `<select class="sel" data-p="${k}" ${done ? 'disabled' : ''} style="max-width:100%;width:100%"><option value="">choisir…</option>${list.map((o, j) => `<option value="${j}" ${v === j ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  return PGES.impacts.map((imp, k) => `<div class="box lat"><b>${esc(imp)}</b><div class="fld"><span class="small">Mesure</span>${sel('m' + k, PGES.mesures, last?.[k]?.m)}</div><div class="fld"><span class="small">Responsable</span>${sel('r' + k, PGES.resp, last?.[k]?.r)}</div><div class="fld"><span class="small">Indicateur</span>${sel('i' + k, PGES.inds, last?.[k]?.i)}</div></div>`).join('');
}
function decisionHTML(last, done) {
  const d = done ? 'disabled' : '', ch = last?.choix;
  const conds = [...DECISION.conds.A.map((t, i) => ['A' + i, t]), ...DECISION.conds.B.map((t, i) => ['B' + i, t]), ...DECISION.pieges.map((t, i) => ['P' + i, t])];
  const ord = shuffleIdx(conds.length, 17), got = new Set(last?.conds || []);
  let h = `<div class="opts">${[['A', 'Retenir le site A'], ['B', 'Retenir le site B'], ['R', 'Report motivé']].map(([v, t]) => `<label><input type="radio" name="dch" value="${v}" ${ch === v ? 'checked' : ''} ${d}><span><b>${t}</b></span></label>`).join('')}</div>`;
  h += `<div class="dec-cond ${ch === 'R' ? 'hidden' : ''}"><div class="small">Conditions qui accompagnent votre choix (cochez celles qui s'appliquent) :</div><div class="opts">${ord.map((k) => `<label><input type="checkbox" data-c="${conds[k][0]}" ${got.has(conds[k][0]) ? 'checked' : ''} ${d}><span>${esc(conds[k][1])}</span></label>`).join('')}</div></div>`;
  h += `<div class="dec-rep ${ch === 'R' ? '' : 'hidden'}"><div class="small">Pour chaque vérification : quoi, auprès de qui, et comment le résultat changerait la décision.</div>`;
  for (let k = 0; k < 3; k++) { const v = last?.verifs?.[k] || {}; h += `<div class="box sky"><div class="fld"><span class="small">Quoi</span><select class="sel" data-v="q${k}" ${d} style="max-width:100%"><option value="">—</option>${DECISION.verifs.map((x, j) => `<option value="${j}" ${v.quoi === j ? 'selected' : ''}>${esc(x.quoi)}</option>`).join('')}</select></div><div class="fld"><span class="small">Auprès de qui</span><select class="sel" data-v="w${k}" ${d} style="max-width:100%"><option value="">—</option>${DECISION.quiOpts.map((x, j) => `<option value="${j}" ${v.qui === j ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div><div class="fld"><span class="small">Effet sur la décision</span><input type="text" data-v="e${k}" value="${esc(v.effet || '')}" ${d} placeholder="Si… alors A / B…" style="min-height:42px;border:1px solid #b9c3bd;border-radius:6px;padding:6px"></div></div>`; }
  return h + '</div>';
}
function readDecision(el) {
  const ch = el.querySelector('input[name=dch]:checked')?.value;
  if (ch !== 'R') return { choix: ch, conds: [...el.querySelectorAll('[data-c]:checked')].map((x) => x.dataset.c) };
  const verifs = [0, 1, 2].map((k) => { const q = el.querySelector(`[data-v=q${k}]`).value, w = el.querySelector(`[data-v=w${k}]`).value; return { quoi: q === '' ? '' : Number(q), qui: w === '' ? -1 : Number(w), effet: el.querySelector(`[data-v=e${k}]`).value }; }).filter((x) => x.quoi !== '');
  return { choix: 'R', verifs };
}
export { textScore };
