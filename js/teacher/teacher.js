// Espace enseignant : import des dossiers .json, recalcul des notes, contrôles, export CSV.
import { seanceScore, allSeances, perfectState } from '../case/items.js';
import { CASE_VERSION, varianteDe } from '../case/data.js';
import * as Store from '../core/store.js';
const $ = (s) => document.querySelector(s);
const PW_HASH = 'd174f50133b6d078abfa1c1eb215ebea159fad8250d0464c954c39d9c6964580';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fr = (v) => Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let rows = [];
async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
async function unlock() { if ((await sha($('#pw').value.trim().toUpperCase())) !== PW_HASH) { $('#pwmsg').textContent = 'Code incorrect.'; return; } sessionStorage.setItem('ngole-dd.teacher', '1'); show(); }
function show() { $('#lock').classList.add('hidden'); $('#space').classList.remove('hidden'); draw(); }
$('#pwgo').addEventListener('click', unlock); $('#pw').addEventListener('keydown', (e) => { if (e.key === 'Enter') unlock(); });
if (sessionStorage.getItem('ngole-dd.teacher')) show();

function evaluate(d, name) {
  const st = Store.parseImport(JSON.stringify(d));
  const notes = {}; for (const s of allSeances) notes['S' + s] = seanceScore(st, s).note;
  const pb = [];
  if ((d.cv ?? st.cv) !== CASE_VERSION) pb.push('version du cas différente');
  for (const s of allSeances) { const dec = d.notes?.['S' + s]; if (dec !== undefined && Math.abs(dec - notes['S' + s]) > 0.01) pb.push(`S${s} déclarée ${dec}, recalculée ${notes['S' + s]}`); }
  if (d.code && d.code !== Store.code(st)) pb.push('code de vérification non conforme (fichier modifié ou matricules changés)');
  const mats = Store.mats(st);
  return { name, team: st.team, mats, notes, pb, st, graves: allSeances.reduce((a, s) => a + seanceScore(st, s).graves.length, 0) };
}
$('#files').addEventListener('change', async (e) => {
  for (const f of e.target.files) { try { const d = JSON.parse(await f.text()); const r = evaluate(d, f.name); rows = rows.filter((x) => x.mats.join() !== r.mats.join()); rows.push(r); } catch (err) { rows.push({ name: f.name, err: err.message, mats: [f.name], notes: {}, pb: [] }); } }
  e.target.value = ''; draw();
});
$('#demo').addEventListener('click', () => { const st = { ...Store.blank(), ...perfectState(), team: { nom: 'Démonstration', groupe: 'ENS', membres: [{ nom: 'Enseignant', mat: 'ENS-01' }] } }; rows = rows.filter((x) => x.mats.join() !== 'ENS-01'); rows.push(evaluate({ state: st, cv: CASE_VERSION }, 'démonstration')); draw(); });
$('#clear').addEventListener('click', () => { rows = []; draw(); });
function draw() {
  rows.sort((a, b) => String(a.team?.groupe || '').localeCompare(String(b.team?.groupe || '')) || String(a.team?.nom || '').localeCompare(String(b.team?.nom || '')));
  $('#tbl').innerHTML = rows.length ? `<table class="t"><tr><th>Groupe</th><th>Équipe</th><th>Membres</th>${allSeances.map((s) => `<th class="n">S${s}</th>`).join('')}<th class="n">Moy.</th><th class="n">Err. graves</th><th>Contrôle</th></tr>${rows.map((r) => r.err ? `<tr><td colspan="${allSeances.length + 6}" class="ko">${esc(r.name)} : ${esc(r.err)}</td></tr>` : `<tr><td>${esc(r.team?.groupe)}</td><td>${esc(r.team?.nom)}</td><td>${esc((r.team?.membres || []).map((m) => `${m.nom} (${m.mat})`).join(', '))}</td>${allSeances.map((s) => `<td class="n">${fr(r.notes['S' + s])}</td>`).join('')}<td class="n"><b>${fr(allSeances.reduce((a, s) => a + r.notes['S' + s], 0) / allSeances.length)}</b></td><td class="n">${r.graves || ''}</td><td class="${r.pb.length ? 'ko' : 'ok'}">${r.pb.length ? 'À vérifier : ' + esc(r.pb.join(' ; ')) : 'conforme'}</td></tr>`).join('')}</table>` : '<p class="small">Aucun fichier importé.</p>';
  $('#vars').innerHTML = rows.filter((r) => !r.err).flatMap((r) => (r.team?.membres || []).map((m) => { const v = varianteDe(m.mat), t = r.st.choices?.['var_' + String(m.mat).toUpperCase()] || r.st.choices?.['var_' + m.mat]; return `<p><b>${esc(m.nom)} (${esc(m.mat)})</b>, ${esc(r.team?.nom)} · ${esc(v.id)} : ${esc(v.txt)}<br>${t ? esc(t) : '<i>pas de réponse enregistrée</i>'}</p>`; })).join('') || '—';
}
$('#csv').addEventListener('click', () => {
  const f = (v) => String(Number(v).toFixed(2)).replace('.', ',');
  const lines = [['Groupe', 'Équipe', 'Nom', 'Matricule', ...allSeances.map((s) => 'S' + s), 'Moyenne', 'Erreurs graves', 'Contrôle'].join(';')];
  for (const r of rows) { if (r.err) continue; const moy = allSeances.reduce((a, s) => a + r.notes['S' + s], 0) / allSeances.length; for (const m of r.team?.membres || []) lines.push([r.team.groupe, r.team.nom, m.nom, m.mat, ...allSeances.map((s) => f(r.notes['S' + s])), f(moy), r.graves, r.pb.length ? 'à vérifier' : 'conforme'].map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(';')); }
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Ngole3D_notes.csv'; a.click();
});
