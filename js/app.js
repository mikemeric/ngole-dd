// Ngolè 3D : interface, missions, instruments, carnet, dossier.
import { Scene3D, fr, T } from './scene/scene.js';
import { VERSION, LETTRE, TEMOINS, H, varianteDe, MOIS, SAISON, PROFIL_CSI, PROFIL_ATELIER, POSTES, USAGES, inRange, hv } from './case/data.js';
import { itemsOf, seanceScore, allSeances, itemScore, PAIRES } from './case/items.js';
import { simulateYear, DERATE_V5 } from './case/simulate.js';
import * as Store from './core/store.js';
import { renderItem, esc, frn } from './ui/items-ui.js';
import { SEANCES } from './missions.js';
import { reportHTML } from './ui/report.js';

const $ = (s, r = document) => r.querySelector(s);
const PRES = sessionStorage.getItem('ngole-dd.pres') === '1'; // mode présentation : rien n'est enregistré ni noté
let S = PRES ? { ...Store.blank(), team: { nom: 'Présentation', groupe: '', membres: [] } } : Store.load();
if (PRES) document.body.classList.add('pres');
let tab = 'mission', tool = null, toolPts = [], sim = null;
const QKEY = 'ngole-dd.quality';
const qPref = localStorage.getItem(QKEY) || 'auto';
const scene = new Scene3D($('#c3d'), $('#stage'), { quality: qPref === 'auto' ? guessTier() : qPref, preserve: /[?&]capture/.test(location.search) });

function guessTier() {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4, small = Math.min(screen.width, screen.height) < 500;
  if (mem <= 2 || cores <= 4 && small) return 'bas';
  if (mem >= 8 && cores >= 8 && !small) return 'haut';
  return 'moyen';
}
// Paliers automatiques avec hystérésis ; le réglage manuel reste prioritaire.
let lowN = 0, highN = 0;
scene.on('fps', (v) => {
  if ((localStorage.getItem(QKEY) || 'auto') !== 'auto') return;
  const order = ['bas', 'moyen', 'haut'], i = order.indexOf(scene.quality);
  if (v < 24) { lowN++; highN = 0; } else if (v > 55) { highN++; lowN = 0; } else { lowN = highN = 0; }
  if (lowN >= 2 && i > 0) { lowN = 0; scene.applyQuality(order[i - 1]); scene.build(); applySceneState(); toast('Graphismes allégés : ' + order[i - 1]); }
  if (highN >= 4 && i < 1) { highN = 0; scene.applyQuality(order[i + 1]); scene.build(); applySceneState(); }
});

function persist() { if (!PRES) Store.save(S); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }
function modal(html, onReady) { $('#modal-body').innerHTML = html; $('#modal').classList.remove('hidden'); onReady && onReady($('#modal-body')); $('#modal-body [data-close]')?.addEventListener('click', closeModal); }
function closeModal() { $('#modal').classList.add('hidden'); }
function addCarnet(e) { S.carnet.push({ ...e, s: S.cur, at: new Date().toISOString() }); persist(); if (tab === 'carnet') renderPanel(); }

// ------------------------------------------------------------------ en-tête
function renderNav() {
  $('#seances').innerHTML = SEANCES.map((x) => { const sc = x.n ? seanceScore(S, x.n) : null; const ok = sc && sc.done === sc.n; return `<button class="sea ${S.cur === x.n ? 'on' : ''}" data-s="${x.n}" title="${esc(x.titre)}">${x.n ? 'S' + x.n : '⌂'}${ok ? ' <span class="ok">✓</span>' : ''}<small>${esc(x.court)}</small></button>`; }).join('');
  $('#seances').querySelectorAll('.sea').forEach((b) => b.addEventListener('click', () => go(+b.dataset.s)));
  $('#team-chip').textContent = PRES ? 'Mode présentation · rien n\u2019est enregistré' : S.team ? `${S.team.nom} · ${Store.mats(S).join(', ')}` : '';
}
function go(n) { S.cur = n; persist(); tool = null; toolPts = []; scene.clearTools(); renderNav(); renderHUD(); applySceneState(true); tab = 'mission'; renderTabs(); renderPanel(); $('#panel-body').scrollTop = 0; }
function renderTabs() {
  const tabs = PRES ? [['mission', 'Mission'], ['carnet', 'Carnet']] : [['mission', 'Mission'], ['carnet', 'Carnet'], ['dossier', 'Dossier']];
  $('#panel-tabs').innerHTML = tabs.map(([k, t]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-t="${k}">${t}</button>`).join('');
  $('#panel-tabs').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t; renderTabs(); renderPanel(); }));
}

// ------------------------------------------------------------------ scène selon la séquence
function applySceneState(refocus) {
  const m = SEANCES[S.cur];
  scene.showTraces(m.traces);
  scene.showPV(S.choices.pv || (S.cur >= 4 ? 'AB' : ''));
  scene.setSeason(!!S.choices.pluie);
  scene.setContours(!!S.choices.courbes, S.choices.eq || 1);
  scene.setLabels(S.choices.labels !== false);
  for (const t of TEMOINS) scene.markMet(t.id, S.met[t.id]);
  scene.setFlood(S.cur === 3 || S.cur === 4 || S.cur === 7 ? (S.choices.crueH ? T.z(...T.A_CENTRE) + S.choices.crueH : null) : null);
  scene.raiseLocalA(S.choices.mod === 4 ? 0.8 : 0);
  scene.shiftEmpriseB(S.choices.shiftB || 0);
  if (S.cur === 2) setHour(S.choices.heure ?? 20); else scene.resetDay();
  if (refocus) scene.focus(m.vue);
}
scene.on('rebuilt', () => applySceneState(false));

// ------------------------------------------------------------------ barre d'instruments
const TOOLS = {
  regle: ['📏 Règle', 'Touchez les points (ou les piquets) du tracé un par un.'],
  alti: ['⛰ Altitude', 'Touchez un point du terrain pour lire sa cote.'],
  pente: ['◺ Pente', 'Touchez deux points : haut puis bas.'],
  emprise: ['▭ Emprise', 'Touchez le centre voulu : une emprise de 22 × 22,5 m (500 m²) s\u2019y dessine.'],
};
const ALL_OUTILS = [...new Set(SEANCES.flatMap((x) => x.outils || []))];
function renderHUD() {
  const m = SEANCES[S.cur], o = PRES ? ALL_OUTILS : m.outils; let h = '';
  if (o.includes('vues')) h += `<div class="hud-grp">${[['ensemble', 'Vue d\u2019ensemble'], ['A', 'Site A'], ['B', 'Site B'], ['village', 'Village']].map(([k, t]) => `<button class="hud-btn" data-v="${k}">${t}</button>`).join('')}<button class="hud-btn ${S.choices.labels !== false ? 'on' : ''}" data-x="labels" title="Étiquettes">Aa</button></div>`;
  const tl = Object.keys(TOOLS).filter((k) => o.includes(k));
  if (tl.length) h += `<div class="hud-grp">${tl.map((k) => `<button class="hud-btn ${tool === k ? 'on' : ''}" data-tool="${k}">${TOOLS[k][0]}</button>`).join('')}<button class="hud-btn" data-x="effacer" title="Effacer les tracés">✕</button></div>`;
  const xs = [];
  if (o.includes('journee')) xs.push(`<button class="hud-btn ${tool === 'journee' ? 'on' : ''}" data-tool="journee">🕓 Journée</button>`);
  if (o.includes('soleil')) xs.push(`<button class="hud-btn ${tool === 'soleil' ? 'on' : ''}" data-tool="soleil">☀ Soleil</button>`);
  if (o.includes('crue')) xs.push(`<button class="hud-btn ${tool === 'crue' ? 'on' : ''}" data-tool="crue">≋ Crue</button>`);
  if (o.includes('saison')) xs.push(`<button class="hud-btn ${S.choices.pluie ? 'on' : ''}" data-x="saison">${S.choices.pluie ? '🌧 Pluies' : '☀ Saison sèche'}</button>`);
  if (o.includes('courbes')) xs.push(`<button class="hud-btn ${S.choices.courbes ? 'on' : ''}" data-x="courbes">Courbes${S.choices.courbes ? ' ' + (S.choices.eq === 0.5 ? '0,5 m' : '1 m') : ''}</button>`);
  if (o.includes('relief')) xs.push(`<button class="hud-btn ${scene.ex > 1 ? 'on' : ''}" data-x="relief">Relief ×${scene.ex > 1 ? 3 : 1}</button>`);
  if (o.includes('centrale')) xs.push(`<button class="hud-btn" data-x="centrale">Centrale : ${{ A: 'site A', B: 'site B', AB: 'A et B', '': 'aucune' }[S.choices.pv ?? (S.cur >= 4 ? 'AB' : '')]}</button>`);
  if (xs.length) h += `<div class="hud-grp">${xs.join('')}</div>`;
  $('#hud').innerHTML = h;
  $('#hud').querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => scene.focus(b.dataset.v)));
  $('#hud').querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => { tool = tool === b.dataset.tool ? null : b.dataset.tool; toolPts = []; renderHUD(); renderRead(); }));
  $('#hud').querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => hudX(b.dataset.x)));
  renderRead();
}
function hudX(x) {
  const c = S.choices;
  if (x === 'labels') c.labels = c.labels === false; if (x === 'saison') c.pluie = !c.pluie;
  if (x === 'courbes') { if (!c.courbes) { c.courbes = true; c.eq = 1; } else if (c.eq === 1) c.eq = 0.5; else c.courbes = false; }
  if (x === 'relief') { scene.setExaggeration(scene.ex > 1 ? 1 : 3); scene.clearTools(); toolPts = []; }
  if (x === 'centrale') { const cyc = ['A', 'B', 'AB', '']; const cur = c.pv ?? (S.cur >= 4 ? 'AB' : ''); c.pv = cyc[(cyc.indexOf(cur) + 1) % 4]; }
  if (x === 'effacer') { scene.clearTools(); toolPts = []; }
  persist(); applySceneState(false); renderHUD();
}
function renderRead() {
  const el = $('#hud-read'); if (!tool) { el.innerHTML = ''; return; }
  if (TOOLS[tool]) {
    let h = `<b>${TOOLS[tool][0]}</b> · ${TOOLS[tool][1]}`;
    if (tool === 'regle' && toolPts.length) { const L = T.plen(toolPts); h += `<div class="row" style="margin-top:4px"><span>${toolPts.length} point(s) · longueur en plan <b>${fr(L)} m</b></span><button class="btn ghost" data-r="undo">Annuler le dernier</button><button class="btn" data-r="fin">Noter</button></div>`; }
    el.innerHTML = h;
    el.querySelector('[data-r=undo]')?.addEventListener('click', () => { toolPts.pop(); redrawRuler(); renderRead(); });
    el.querySelector('[data-r=fin]')?.addEventListener('click', () => { const L = T.plen(toolPts); addCarnet({ t: 'Longueur mesurée', v: `${fr(L)} m (${toolPts.length - 1} segment${toolPts.length > 2 ? 's' : ''})`, tag: 'M' }); toast('Noté dans le carnet : ' + fr(L) + ' m'); toolPts = []; renderRead(); });
    return;
  }
  if (tool === 'journee') return renderJournee(el);
  if (tool === 'soleil') {
    const a = S.choices.alpha ?? 30, pm = !!S.choices.pm;
    el.innerHTML = `<b>☀ Soleil</b> · hauteur α = <b>${a}°</b> ${pm ? '(après-midi, soleil à l\u2019ouest)' : '(matin, soleil à l\u2019est)'}<div class="row"><input type="range" min="10" max="80" step="5" value="${a}" aria-label="Hauteur du soleil"><button class="btn ghost" data-r="pm">${pm ? 'Matin' : 'Après-midi'}</button><button class="btn" data-r="omb">Tracer les ombres</button></div><div class="small">Mesurez ensuite à la règle la distance de chaque arbre au bord de l\u2019emprise.</div>`;
    const sun = () => scene.setSun(S.choices.alpha ?? 30, S.choices.pm ? 175 : 5); sun();
    el.querySelector('input').addEventListener('input', (e) => { S.choices.alpha = +e.target.value; persist(); sun(); el.querySelector('b + b, b:nth-of-type(2)'); renderRead(); });
    el.querySelector('[data-r=pm]').addEventListener('click', () => { S.choices.pm = !pm; persist(); renderRead(); });
    el.querySelector('[data-r=omb]').addEventListener('click', () => { for (const t of T.TREES) { const o = t.h / Math.tan(((S.choices.alpha ?? 30) * Math.PI) / 180), sg = S.choices.pm ? 1 : -1; scene.polyline([t.p, [t.p[0] + sg * o, t.p[1]]], 0x1d2b26); scene.marker([t.p[0] + sg * o, t.p[1]], 0x1d2b26); } toast('Ombres tracées (direction approximative est-ouest).'); });
    return;
  }
  if (tool === 'crue') {
    const hh = S.choices.crueH ?? 0;
    el.innerHTML = `<b>≋ Crue</b> · hauteur d\u2019eau au-dessus du terrain naturel du site A : <b>${fr(hh, 2)} m</b> (scénario [H])<div class="row"><input type="range" min="0" max="1.2" step="0.05" value="${hh}" aria-label="Hauteur d\u2019eau"><button class="btn ghost" data-r="A">Voir le site A</button></div><div class="small">La cote du repère de 2019 n\u2019est pas levée : testez des scénarios et dites ce qu\u2019ils changent.</div>`;
    el.querySelector('input').addEventListener('input', (e) => { S.choices.crueH = +e.target.value; persist(); applySceneState(false); el.querySelector('b:nth-of-type(2)').textContent = fr(S.choices.crueH, 2) + ' m'; });
    el.querySelector('[data-r=A]').addEventListener('click', () => scene.focus('bas'));
  }
}
function redrawRuler() { scene.clearTools(); if (toolPts.length) { toolPts.forEach((p) => scene.marker(p)); if (toolPts.length > 1) scene.polyline(toolPts); } }

// Séquence 2 : la journée, aujourd'hui et demain.
function powered(h, demain) {
  if (!demain) return { csiLight: h >= 18 && h < 22, groupe: h >= 18 && h < 22, rapeuse: h >= 8 && h < 14, usages: { frigo: false, acc: h >= 18 && h < 22, labo: false } };
  return { csiLight: inRange(h, 18, 6), groupe: false, rapeuse: h >= 8 && h < 16, usages: { frigo: true, acc: inRange(h, 18, 6), labo: h >= 8 && h < 16 } };
}
function setHour(h) { scene.setHour(h, powered(h, !!S.choices.demain)); }
function renderJournee(el) {
  const h = S.choices.heure ?? 20, dm = !!S.choices.demain, p = powered(h, dm);
  const us = USAGES.map((u) => { const req = inRange(h, u.d, u.f); return `<tr><td>${esc(u.nom)}</td><td>${req ? 'requis' : '—'}</td><td>${req ? (p.usages[u.id] ? '✓ alimenté' : '✗ non alimenté') : ''}</td></tr>`; }).join('');
  let extra = '';
  if (dm) extra = `<div class="small" style="margin-top:4px">Postes en marche à cette heure : ${POSTES.filter((q) => inRange(h, q.d, q.f) || (q.extra && h >= q.extra[0] && h < q.extra[1])).map((q) => `${esc(q.nom)} (${fr(q.p, 2)} kW)`).join(' ; ') || 'aucun'}</div>`;
  else extra = `<div class="small" style="margin-top:4px">Groupe du CSI : ${p.groupe ? '<b>en marche</b> (éclairage seul)' : 'arrêté'} · Râpeuse à essence : ${p.rapeuse ? '<b>en marche</b>' : 'arrêtée'}</div>`;
  el.innerHTML = `<div class="row"><b>🕓 ${String(h).padStart(2, '0')} h – ${String((h + 1) % 24).padStart(2, '0')} h</b><button class="btn ${dm ? 'ghost' : ''}" data-r="auj">Aujourd\u2019hui</button><button class="btn ${dm ? '' : 'ghost'}" data-r="dem">Demain</button></div><div class="row"><input type="range" min="0" max="23" step="1" value="${h}" aria-label="Heure"></div><table class="t"><tr><th>Usage prioritaire du CSI</th><th>Plage</th><th>État</th></tr>${us}</table>${extra}`;
  el.querySelector('input').addEventListener('input', (e) => { S.choices.heure = +e.target.value; persist(); setHour(S.choices.heure); renderJournee(el); });
  el.querySelector('[data-r=auj]').addEventListener('click', () => { S.choices.demain = false; persist(); setHour(h); renderJournee(el); });
  el.querySelector('[data-r=dem]').addEventListener('click', () => { S.choices.demain = true; persist(); setHour(h); renderJournee(el); });
}

// ------------------------------------------------------------------ clics dans la scène
scene.on('pick', (e) => {
  if (e.kind === 'temoin') return openTemoin(e.id);
  if (tool === 'regle' && e.point) { const p = e.kind === 'picket' ? e.p : e.point; toolPts.push(p); redrawRuler(); renderRead(); return; }
  if (tool === 'alti' && e.point) { const zz = T.z(...e.point); scene.marker(e.point, 0x438bca, fr(zz) + ' m'); addCarnet({ t: 'Altitude lue', v: `${fr(zz)} m au point (${Math.round(e.point[0])} ; ${Math.round(e.point[1])})`, tag: 'M' }); return; }
  if (tool === 'pente' && e.point) {
    toolPts.push(e.point); scene.marker(e.point, 0xb04821);
    if (toolPts.length === 2) { const [a, b] = toolPts, D = Math.hypot(b[0] - a[0], b[1] - a[1]), dz = T.z(...a) - T.z(...b), p = (dz / D) * 100; scene.polyline(toolPts, 0xb04821); scene.marker([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 0xb04821, fr(p) + ' %'); addCarnet({ t: 'Pente mesurée', v: `Δz = ${fr(dz, 2)} m sur D = ${fr(D)} m, soit ${fr(p)} %`, tag: 'M' }); toolPts = []; }
    return;
  }
  if (tool === 'emprise' && e.point) { scene.rect(e.point, 22, 22.5); addCarnet({ t: 'Emprise dessinée', v: `22 × 22,5 m centrée en (${Math.round(e.point[0])} ; ${Math.round(e.point[1])}), cote ${fr(T.z(...e.point))} m`, tag: 'M' }); return; }
  if (e.kind === 'tree') { const t = T.TREES.find((x) => x.id === e.id); toast(`${t.nom} · hauteur ${t.h} m [D]${t.note ? ' · ' + t.note : ''}`); return; }
  if (e.kind === 'bat') { toast(e.id === 'CSI' ? 'Centre de santé intégré : groupe de 5 kVA de 18 h à 22 h, éclairage seul [D]' : 'Atelier du GIC des transformatrices : râpeuse à essence 6,5 ch, environ 6 h/j [H]'); return; }
  if (e.kind === 'pt') { toast(e.id === 'coffret' ? 'Coffret de répartition : départs de 40 m vers le CSI et de 60 m vers l\u2019atelier [D]' : 'Borne de nivellement communale (RN)'); return; }
  if (e.kind === 'emprise') toast(`Emprise du site ${e.id} : 22 × 22,5 m, 500 m² [D]`);
});
function openTemoin(id) {
  const t = TEMOINS.find((x) => x.id === id);
  modal(`<div class="kicker">Témoignage fictif</div><h2>${esc(t.nom)}</h2><p class="quote">« ${esc(t.txt)} »</p><div class="acts"><button class="btn ghost" data-close>Fermer</button><button class="btn" data-n>Noter dans le carnet</button></div>`, (m) => {
    m.querySelector('[data-n]').addEventListener('click', () => { addCarnet({ t: 'Témoignage : ' + t.nom, v: t.txt, tag: 'D' }); closeModal(); toast('Noté dans le carnet.'); });
  });
  if (!S.met[id]) { S.met[id] = true; scene.markMet(id, true); if (TEMOINS.every((x) => S.met[x.id]) && !S.ans.s1_temoins) { S.ans.s1_temoins = { tries: [true] }; lockTeam(); } persist(); if (tab === 'mission') renderPanel(); }
}

// ------------------------------------------------------------------ panneau
function renderPanel() {
  const b = $('#panel-body'); b.innerHTML = '';
  if (tab === 'carnet') return renderCarnet(b);
  if (tab === 'dossier') return renderDossier(b);
  const m = SEANCES[S.cur];
  if (S.cur === 0) return renderAccueil(b);
  const sc = seanceScore(S, S.cur);
  b.insertAdjacentHTML('beforeend', `<div class="kicker">Séquence ${m.n} sur 8 · ${esc(m.duree)}</div><h2>${esc(m.titre)}</h2><p class="lead"><b>Question clé :</b> ${esc(m.q)}</p><div class="box sun"><b>Pièce du dossier :</b> ${esc(m.livrable)}</div><p>${esc(m.intro)}</p><div class="small" ${PRES ? 'hidden' : ''}>Progression : ${sc.done}/${sc.n} questions · note indicative ${fr(sc.note)}/20${sc.graves.length ? ` · <span class="warn">${sc.graves.length} erreur(s) grave(s)</span>` : ''}</div>`);
  if (m.sim || PRES) b.appendChild(simPanel());
  if (PRES) { b.insertAdjacentHTML('beforeend', presQuestions(S.cur)); return; }
  const its = itemsOf(S.cur), steps = [...new Set(its.map((i) => i.step))];
  const openStep = steps.find((st) => its.some((i) => i.step === st && !itemScore(i, S.ans[i.id]).done)) || steps[0];
  for (const st of steps) {
    const sub = its.filter((i) => i.step === st), d = sub.filter((i) => itemScore(i, S.ans[i.id]).done).length;
    const det = document.createElement('details'); det.className = 'step'; det.open = st === openStep || det.open;
    det.innerHTML = `<summary><span>${esc(st)}</span><span class="cnt">${d}/${sub.length}${d === sub.length ? ' ✓' : ''}</span></summary>`;
    for (const it of sub) det.appendChild(renderItem(it, ctx));
    b.appendChild(det);
  }
  if (S.cur === 8) b.appendChild(variantesPanel());
  b.insertAdjacentHTML('beforeend', `<div class="box leaf small">En fin de séance, exportez votre dossier (onglet Dossier) et remettez le fichier .json à l\u2019enseignant. Gardez le même matricule toute l\u2019année.</div>`);
}
function presQuestions(n) {
  const its = itemsOf(n), steps = [...new Set(its.map((i) => i.step))];
  return `<div class="box leaf"><b>Mode présentation.</b> Tous les instruments sont disponibles, rien n\u2019est noté ni enregistré, et aucune réponse n\u2019est affichée.</div>` + steps.map((st) => `<h3>${esc(st)}</h3><ol class="pres-q">${its.filter((i) => i.step === st).map((i) => `<li>${esc(i.q)}${i.unit ? ` <span class="small">(${esc(i.unit)})</span>` : ''}</li>`).join('')}</ol>`).join('');
}
const ctx = {
  get S() { return S; },
  toast,
  locked(it) { if (!S.team) return 'Remplissez d\u2019abord la fiche d\u2019équipe (accueil).'; if (it.need && !S.flags[it.need]) return it.need === 'simB' ? 'Lancez d\u2019abord « Simuler une année » au site B avec les hypothèses par défaut.' : 'Lancez d\u2019abord la simulation au site A, sans stock de gasoil, hypothèses par défaut.'; return null; },
  autoHint(it) { if (it.id === 's1_temoins') return `Témoins rencontrés : ${TEMOINS.filter((t) => S.met[t.id]).length}/5. Touchez les bulles 💬 dans la scène.`; return ''; },
  answered(it, raw) {
    lockTeam();
    if (it.type === 'pair') { const ok = itemScore(it, S.ans[it.id]).ok; if (ok && raw) applyRevision(raw.mod); }
    persist(); renderNav(); const keep = $('#panel-body').scrollTop; renderPanel(); $('#panel-body').scrollTop = keep;
    const el = document.getElementById('it-' + it.id); if (el && window.innerWidth <= 900) el.scrollIntoView({ block: 'nearest' });
  },
};
function lockTeam() { if (!S.locked) { S.locked = true; persist(); } }
function applyRevision(mod) {
  S.choices.mod = mod;
  if (mod === 0) { S.choices.pv = 'A'; toast('Maquette révisée : centrale au site A, terrain de remplacement à prévoir pour le GIC.'); scene.focus('A'); }
  if (mod === 1) { S.choices.pv = 'B'; toast('Maquette révisée : tracé B2 par la piste si le passage est refusé.'); scene.focus('traces'); }
  if (mod === 2) toast('Révision : tarif concerté avec le GIC des transformatrices.');
  if (mod === 3) toast('Révision : circuit prioritaire pour le CSI, suivi mensuel de la couverture.');
  if (mod === 4) { S.choices.pv = 'A'; toast('Révision : cote de crue à lever, local du site A surélevé.'); scene.focus('A'); }
  applySceneState(false); renderHUD();
}

function renderAccueil(b) {
  b.innerHTML = `<div class="logos"><img src="img/logo_inubil.png" alt="INUBIL"><img src="img/logo_limoges.png" alt="Université de Limoges"></div>
  <div class="kicker" style="margin-top:10px">UE Développement durable et impact environnemental · LP MER</div><h2>Électrifier le CSI et l\u2019atelier de Ngolè</h2>
  <p class="fiction">Cas pédagogique reconstitué : la commune de Ngolè, ses habitants, ses parcelles et les témoignages sont entièrement fictifs. [H] hypothèse pédagogique · [V] valeur à vérifier.</p>
  <div class="lettre"><div class="ent">${esc(LETTRE.entete)}</div><p><b>Objet :</b> ${esc(LETTRE.objet)}</p><p>${esc(LETTRE.corps)}</p><p>La commune vous demande :</p><ol>${LETTRE.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ol><p style="text-align:right"><i>${esc(LETTRE.signe)}</i></p></div>
  <h3>Votre équipe</h3><div id="team-box"></div>
  <h3>Avant la première séance</h3><ol class="small"><li>Ouvrez l\u2019application avec Internet et attendez une dizaine de secondes.</li><li>Installez-la sur l\u2019écran d\u2019accueil (menu ☰ › Installer, ou menu du navigateur ; sur iPhone : Partager › Sur l\u2019écran d\u2019accueil).</li><li>Passez en mode avion et rouvrez-la : tout doit s\u2019afficher.</li><li>Faites tous vos travaux sur le même appareil et le même navigateur, et exportez votre dossier à la fin de chaque séance.</li></ol>
  <div class="box sky small"><b>Huit séquences, un seul dossier.</b> ${SEANCES.slice(1).map((x) => `S${x.n} ${esc(x.titre)} (${esc(x.duree)})`).join(' · ')}.</div>`;
  if (PRES) $('#team-box', b).innerHTML = '<p class="small">Mode présentation : pas de fiche d\u2019équipe. Quittez ce mode depuis le menu ☰.</p>'; else renderTeam($('#team-box', b));
}
function renderTeam(box) {
  const t = S.team || { nom: '', groupe: '', membres: [{ nom: '', mat: '' }, { nom: '', mat: '' }] };
  const lock = S.locked;
  box.innerHTML = `<div class="fld"><label for="tn">Nom de l\u2019équipe</label><input id="tn" value="${esc(t.nom)}" maxlength="40"></div><div class="fld"><label for="tg">Groupe ou binôme</label><input id="tg" value="${esc(t.groupe)}" maxlength="20"></div>
  <div class="small">Membres (2 à 5) : nom et matricule. ${lock ? '<span class="warn">Matricules verrouillés depuis la première réponse : ils fixent votre dossier.</span>' : 'Vérifiez les matricules : ils seront verrouillés dès la première réponse.'}</div>
  <div id="mems">${t.membres.map((m, i) => `<div class="mem"><input data-n="${i}" placeholder="Nom et prénom" value="${esc(m.nom)}" aria-label="Nom du membre ${i + 1}"><input data-m="${i}" placeholder="Matricule" value="${esc(m.mat)}" ${lock ? 'readonly' : ''} aria-label="Matricule du membre ${i + 1}"><button class="btn ghost" data-del="${i}" ${lock || t.membres.length <= 1 ? 'disabled' : ''} aria-label="Retirer">−</button></div>`).join('')}</div>
  <div class="row-in" style="margin-top:6px"><button class="btn ghost" id="addm" ${lock || t.membres.length >= 5 ? 'disabled' : ''}>+ Membre</button><button class="btn" id="savet">Enregistrer l\u2019équipe</button></div>`;
  const read = () => ({ nom: $('#tn').value.trim(), groupe: $('#tg').value.trim(), membres: [...box.querySelectorAll('.mem')].map((r, i) => ({ nom: r.querySelector('[data-n]').value.trim(), mat: r.querySelector('[data-m]').value.trim().toUpperCase() })) });
  box.querySelector('#addm').addEventListener('click', () => { S.team = read(); S.team.membres.push({ nom: '', mat: '' }); renderTeam(box); });
  box.querySelectorAll('[data-del]').forEach((x) => x.addEventListener('click', () => { S.team = read(); S.team.membres.splice(+x.dataset.del, 1); renderTeam(box); }));
  box.querySelector('#savet').addEventListener('click', () => {
    const tt = read(); tt.membres = tt.membres.filter((m) => m.nom || m.mat);
    if (!tt.nom) return toast('Donnez un nom à l\u2019équipe.'); if (!tt.membres.length || tt.membres.some((m) => !m.nom || !m.mat)) return toast('Chaque membre a un nom et un matricule.');
    if (new Set(tt.membres.map((m) => m.mat)).size !== tt.membres.length) return toast('Deux membres ont le même matricule.');
    if (S.locked && Store.mats({ team: tt }).join() !== Store.mats(S).join()) return toast('Les matricules sont verrouillés.');
    S.team = tt; persist(); renderNav(); toast('Équipe enregistrée. Commencez par la séquence 1.');
  });
}
function renderCarnet(b) {
  b.innerHTML = `<div class="kicker">Carnet de terrain</div><h2>Mesures et observations</h2><p class="small">Chaque mesure faite avec les instruments est notée ici avec l\u2019étiquette <span class="tag M">[M]</span>. Reportez-les sur vos plans et dans votre tableur, avec leur source.</p>` +
    (S.carnet.length ? `<ol class="carnet">${S.carnet.map((e, i) => `<li><span class="tag ${esc(e.tag)}">[${esc(e.tag)}]</span> <b>${esc(e.t)}</b> · S${e.s} : ${esc(e.v)} <button class="btn ghost" data-d="${i}" style="min-height:32px;padding:0 8px" aria-label="Supprimer">✕</button></li>`).join('')}</ol>` : '<p class="small">Le carnet est vide.</p>');
  b.querySelectorAll('[data-d]').forEach((x) => x.addEventListener('click', () => { S.carnet.splice(+x.dataset.d, 1); persist(); renderPanel(); }));
}
function renderDossier(b) {
  const rows = allSeances.map((s) => { const sc = seanceScore(S, s); return `<tr><td>S${s} ${esc(SEANCES[s].court)}</td><td class="n">${sc.done}/${sc.n}</td><td class="n">${fr(sc.note)}</td><td class="n">${sc.graves.length || ''}</td><td><code>${Store.code(S, s)}</code></td></tr>`; }).join('');
  b.innerHTML = `<div class="kicker">Dossier de l\u2019équipe</div><h2>${esc(S.team?.nom || 'Équipe non enregistrée')}</h2><p class="small">${esc((S.team?.membres || []).map((m) => `${m.nom} (${m.mat})`).join(' · '))}${S.team?.groupe ? ' · groupe ' + esc(S.team.groupe) : ''}</p>
  <table class="t"><tr><th>Séquence</th><th>Questions</th><th>Note /20</th><th>Erreurs graves</th><th>Code</th></tr>${rows}</table>
  <p class="small">Notes indicatives. L\u2019enseignant les recalcule à partir de votre fichier ; elles ne comptent que dans la part prévue du TP en binôme, le reste est évalué sur vos productions écrites et orales. Code global : <code>${Store.code(S)}</code></p>
  <div class="row-in"><button class="btn" id="exp">⬇ Exporter le dossier (.json)</button><label class="btn ghost" style="display:inline-flex;align-items:center">⬆ Importer<input type="file" id="imp" accept=".json,application/json" hidden></label><button class="btn sec" id="rep">Rapport imprimable</button></div>
  <h3>Réinitialiser</h3><p class="small">Efface tout le travail de cet appareil. Exportez d\u2019abord votre dossier.</p><button class="btn ghost" id="rst">Tout effacer…</button>`;
  $('#exp', b).addEventListener('click', () => { const n = Store.exportJSON(S); toast('Fichier enregistré : ' + n); });
  $('#imp', b).addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { const st = Store.parseImport(await f.text()); modal(`<h2>Importer ce dossier ?</h2><p>Équipe <b>${esc(st.team?.nom || '?')}</b> (${esc(Store.mats(st).join(', '))}). Le travail actuel de cet appareil sera remplacé.</p><div class="acts"><button class="btn ghost" data-close>Annuler</button><button class="btn" data-ok>Importer</button></div>`, (m) => m.querySelector('[data-ok]').addEventListener('click', () => { S = st; persist(); closeModal(); go(S.cur || 0); toast('Dossier importé.'); })); } catch (err) { toast('Fichier illisible : ' + err.message); } });
  $('#rep', b).addEventListener('click', () => { b.innerHTML = reportHTML(S) + '<div class="row-in" style="margin-top:12px"><button class="btn" id="pr">Imprimer ou enregistrer en PDF</button><button class="btn ghost" id="bk">Retour</button></div>'; $('#pr', b).addEventListener('click', () => window.print()); $('#bk', b).addEventListener('click', () => renderPanel()); });
  $('#rst', b).addEventListener('click', () => modal(`<h2>Tout effacer ?</h2><p class="warn">Toute la progression de cet appareil sera perdue, sans récupération possible.</p><div class="acts"><button class="btn ghost" data-close>Annuler</button><button class="btn" data-ok>Effacer</button></div>`, (m) => m.querySelector('[data-ok]').addEventListener('click', () => { localStorage.removeItem(Store.KEY); S = Store.blank(); closeModal(); go(0); })));
}
function variantesPanel() {
  const d = document.createElement('div'); d.className = 'box lat';
  const ms = S.team?.membres || [];
  d.innerHTML = `<h3 style="margin-top:0">Variante individuelle (épreuve individuelle)</h3><p class="small">Chaque étudiant reçoit une information nouvelle d\u2019après son matricule. Votre recommandation change-t-elle ? Dites ce qui change, ce qui ne change pas, et la vérification que vous demanderiez. Ce texte est corrigé par l\u2019enseignant (pas de note automatique).</p>` +
    ms.map((m, i) => { const v = varianteDe(m.mat), k = 'var_' + m.mat; return `<div class="box"><b>${esc(m.nom)}</b> (${esc(m.mat)}) · ${esc(v.id)} : ${esc(v.txt)}<textarea data-k="${esc(k)}" aria-label="Réponse de ${esc(m.nom)}">${esc(S.choices[k] || '')}</textarea><button class="btn" data-s="${esc(k)}">Enregistrer</button></div>`; }).join('');
  d.querySelectorAll('[data-s]').forEach((x) => x.addEventListener('click', () => { const k = x.dataset.s; S.choices[k] = d.querySelector(`textarea[data-k="${k}"]`).value; persist(); toast('Réponse individuelle enregistrée.'); }));
  return d;
}

// ------------------------------------------------------------------ simulation d'une année
function simPanel() {
  const d = document.createElement('div'); d.className = 'box sky';
  const o = S.choices.sim || { site: S.cur === 7 ? 'A' : 'B', jours: 365, stock: false, fs65: false };
  d.innerHTML = `<h3 style="margin-top:0">Simuler une année à Ngolè</h3><p class="small">Bilan heure par heure sur 8 760 h : soleil (creux de juillet à septembre), batteries de 40 kWh, groupe d\u2019appoint, livraisons de gasoil selon la saison et l\u2019accès. Modèle pédagogique calibré sur la fraction solaire annoncée de 85 % [H].</p>
  <div class="row-in"><label>Site <select class="sel" data-o="site"><option value="A" ${o.site === 'A' ? 'selected' : ''}>A</option><option value="B" ${o.site === 'B' ? 'selected' : ''}>B</option></select></label>
  <label>Atelier <select class="sel" data-o="jours">${[365, 250, 200].map((j) => `<option value="${j}" ${o.jours === j ? 'selected' : ''}>${j} j/an</option>`).join('')}</select></label></div>
  <label class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-o="stock" ${o.stock ? 'checked' : ''}> Stock de gasoil constitué avant chaque saison des pluies (fût de 600 L)</label>
  <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-o="fs65" ${o.fs65 ? 'checked' : ''}> Production réelle plus faible que prévu (fraction solaire mesurée d\u2019environ 65 %)</label>
  <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-o="crue" ${o.crue ? 'checked' : ''}> Crue en octobre, au niveau réglé avec l\u2019instrument Crue (site A)</label>
  <label class="small" style="display:flex;gap:6px;align-items:center">Prix du gasoil <input type="number" data-o="prix" min="300" max="2000" step="5" value="${o.prix ?? hv('gasoil')}" style="width:6em;min-height:36px;border:1px solid #b9c3bd;border-radius:6px;padding:2px 6px"> FCFA/L <span class="small">(dossier : ${hv('gasoil')} [V])</span></label>
  <button class="btn" data-run style="margin-top:6px">▶ Simuler une année</button><div data-res></div>`;
  const read = () => ({ site: d.querySelector('[data-o=site]').value, jours: +d.querySelector('[data-o=jours]').value, stock: d.querySelector('[data-o=stock]').checked, fs65: d.querySelector('[data-o=fs65]').checked, crue: d.querySelector('[data-o=crue]').checked, prix: Math.min(2000, Math.max(300, +d.querySelector('[data-o=prix]').value || hv('gasoil'))) });
  d.querySelector('[data-run]').addEventListener('click', () => {
    const p = read(); S.choices.sim = p;
    const r = simulateYear({ site: p.site, jours: p.jours, stockAvantPluies: p.stock, derate: p.fs65 ? DERATE_V5 : 1, crueH: p.crue ? (S.choices.crueH || 0) : 0 });
    const def = p.jours === 365 && !p.fs65 && !p.crue;
    if (def && p.site === 'B' && !p.stock) S.flags.simB = true;
    if (def && p.site === 'A' && !p.stock) S.flags.simA = true;
    r.prix = p.prix; sim = r; persist(); addCarnet({ t: `Simulation d\u2019une année (site ${p.site}, ${p.jours} j${p.stock ? ', stock' : ''}${p.fs65 ? ', production réduite' : ''})`, v: `fraction solaire ${fr(r.fs * 100)} %, gasoil ${frn(r.L, 0)} L, couverture CSI ${fr(r.couv * 100)} %`, tag: 'M' });
    renderPanel(); scene.showPV(p.site); scene.focus(p.site);
  });
  if (sim) d.querySelector('[data-res]').appendChild(simResult(sim));
  return d;
}
function simResult(r) {
  const w = document.createElement('div');
  w.innerHTML = `<div class="kpis" style="margin-top:8px"><div class="kpi"><small>Fraction solaire</small><b>${fr(r.fs * 100)} %</b><small>annoncée 85 % [H]</small></div><div class="kpi"><small>Gasoil</small><b>${frn(r.L, 0)} L</b></div><div class="kpi"><small>CO₂ de combustion</small><b>${fr(r.co2)} t</b></div><div class="kpi"><small>Couverture CSI</small><b>${fr(r.couv * 100)} %</b></div><div class="kpi"><small>Heures sans courant</small><b>${frn(r.coupureH, 0)} h</b></div><div class="kpi"><small>Gasoil acheté</small><b>${frn(r.L * (r.prix ?? hv('gasoil')), 0)} FCFA/an</b><small>à ${frn(r.prix ?? hv('gasoil'), 0)} FCFA/L</small></div></div>
  <canvas class="chart" width="600" height="220" aria-label="Couverture et fraction solaire par mois"></canvas>
  <table class="t small"><tr><th>Mois</th><th>Saison</th><th class="n">Fraction solaire</th><th class="n">Gasoil (L)</th><th class="n">Couverture CSI</th></tr>${r.mois.map((m) => `<tr><td>${m.mois}</td><td>${m.saison ? 'pluies' : 'sèche'}</td><td class="n">${fr(m.fs * 100, 0)} %</td><td class="n">${frn(m.L, 0)}</td><td class="n">${fr(m.couv * 100, 1)} %</td></tr>`).join('')}</table>
  ${r.evts.length ? `<div class="fb ko">${r.evts.map((e) => esc(e.txt)).join('<br>')}</div>` : '<div class="fb ok">Aucune coupure dans l\u2019année simulée.</div>'}`;
  requestAnimationFrame(() => drawChart(w.querySelector('canvas'), r));
  return w;
}
function drawChart(cv, r) {
  const g = cv.getContext('2d'), W = cv.width, Hh = cv.height, L = 40, B = 26, top = 12, cw = (W - L - 10) / 12;
  g.clearRect(0, 0, W, Hh); g.font = '12px Carlito, sans-serif'; g.fillStyle = '#5f6b66';
  const y = (v) => top + (1 - v) * (Hh - top - B);
  for (const v of [0, 0.5, 1]) { g.strokeStyle = '#e4e8e2'; g.beginPath(); g.moveTo(L, y(v)); g.lineTo(W - 10, y(v)); g.stroke(); g.fillText(v * 100 + ' %', 4, y(v) + 4); }
  r.mois.forEach((m, i) => { const x = L + i * cw + 4; g.fillStyle = m.couv >= 0.95 ? '#5e9e4b' : '#b04821'; g.fillRect(x, y(m.couv), cw * 0.55, y(0) - y(m.couv)); g.fillStyle = '#5f6b66'; g.fillText(m.mois.slice(0, 4), x - 2, Hh - 8); if (m.saison) { g.fillStyle = 'rgba(67,139,202,.12)'; g.fillRect(L + i * cw, top, cw, Hh - top - B); } });
  g.strokeStyle = '#f2b33d'; g.lineWidth = 3; g.beginPath(); r.mois.forEach((m, i) => { const x = L + i * cw + cw * 0.3; i ? g.lineTo(x, y(m.fs)) : g.moveTo(x, y(m.fs)); }); g.stroke();
  g.setLineDash([6, 4]); g.strokeStyle = '#1d2b26'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, y(0.95)); g.lineTo(W - 10, y(0.95)); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#1d2b26'; g.fillText('barres : couverture CSI (cible 95 %, tirets) · ligne jaune : fraction solaire · fond bleu : saison des pluies', L, 10);
}

// ------------------------------------------------------------------ menu
$('#menu-btn').addEventListener('click', () => {
  const q = localStorage.getItem(QKEY) || 'auto';
  modal(`<h2>Menu</h2><h3>Graphismes</h3><div class="row-in">${['auto', 'bas', 'moyen', 'haut'].map((k) => `<button class="btn ${q === k ? '' : 'ghost'}" data-q="${k}">${k === 'auto' ? 'Auto (' + scene.quality + ')' : k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div><p class="small">Auto choisit selon l\u2019appareil puis s\u2019adapte à la fluidité mesurée. Choisissez « Bas » sur un téléphone qui chauffe ou ralentit.</p>
  <h3>Application</h3><div class="row-in"><button class="btn sec" id="inst" ${deferredInstall ? '' : 'disabled'}>Installer l\u2019application</button><a class="btn ghost" href="enseignant.html" style="text-decoration:none;display:inline-flex;align-items:center">Espace enseignant</a><button class="btn ghost" id="pres">${PRES ? 'Quitter le mode présentation' : 'Mode présentation (vidéoprojection)'}</button></div><p class="small">Le mode présentation sert à illustrer le cours : tous les instruments, aucune note, aucune réponse, et le travail de l\u2019équipe enregistré sur cet appareil n\u2019est pas touché.</p>
  <p class="small">Sur iPhone : Safari › Partager › Sur l\u2019écran d\u2019accueil.</p>
  <h3>À propos</h3><p class="small">Ngolè 3D, version ${VERSION}. UE Développement durable et impact environnemental (30 h, 2 ECTS · 2 crédits INUBIL), Licence professionnelle Métiers des énergies renouvelables, INUBIL (Douala) et Université de Limoges, 2026-2027. Responsable : Dr-Ing. Emeric TCHAMDJIO NKOUETCHA. Cas pédagogique entièrement fictif ; les chiffres marqués [H] sont des hypothèses pédagogiques, ceux marqués [V] sont à vérifier. Fonctionne hors connexion ; aucune donnée ne quitte l\u2019appareil sans export volontaire.</p>
  <div class="acts"><button class="btn" data-close>Fermer</button></div>`, (m) => {
    m.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { localStorage.setItem(QKEY, b.dataset.q); scene.applyQuality(b.dataset.q === 'auto' ? guessTier() : b.dataset.q); scene.build(); applySceneState(false); closeModal(); toast('Graphismes : ' + scene.quality); }));
    m.querySelector('#pres').addEventListener('click', () => { if (PRES) sessionStorage.removeItem('ngole-dd.pres'); else sessionStorage.setItem('ngole-dd.pres', '1'); location.reload(); });
    m.querySelector('#inst')?.addEventListener('click', async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; closeModal(); });
  });
});
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
$('#brand').addEventListener('click', () => go(0));
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

// démarrage
renderNav(); renderTabs(); renderHUD(); applySceneState(true); renderPanel();
if (!S.team && !PRES) setTimeout(() => toast('Bienvenue : lisez la lettre du maire et enregistrez votre équipe.'), 600);
// Crochets de test
window.__ngole = { PRES, get S() { return S; }, set S(v) { S = v; }, go, scene, render: () => { renderNav(); renderPanel(); renderHUD(); }, pick: (e) => scene.emit('pick', e), persist };
