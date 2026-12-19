// État de l'équipe, sauvegardé dans le navigateur à chaque action ; export et import .json.
import { VERSION, CASE_VERSION, hashStr } from '../case/data.js';
import { seanceScore, allSeances } from '../case/items.js';
export const KEY = 'ngole-dd.v1.state';

export function blank() {
  return { app: 'ngole-dd', v: VERSION, cv: CASE_VERSION, team: null, locked: false, ans: {}, carnet: [], met: {}, flags: {}, choices: {}, cur: 0, created: new Date().toISOString(), updated: null };
}
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.app === 'ngole-dd') return { ...blank(), ...s }; } catch (e) { /* état illisible */ }
  return blank();
}
export function save(S) { S.updated = new Date().toISOString(); S.v = VERSION; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { return false; } return true; }
export const mats = (S) => (S.team?.membres || []).map((m) => String(m.mat).trim().toUpperCase()).filter(Boolean).sort();
export function notes(S) { const o = {}; for (const s of allSeances) o['S' + s] = seanceScore(S, s).note; return o; }
const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function code(S, s) {
  const n = s ? seanceScore(S, s).note : Object.values(notes(S)).join(',');
  let h = hashStr(mats(S).join('|') + '#' + (s || 'G') + '#' + n + '#NGOLE-DD'), out = '';
  for (let i = 0; i < 7; i++) { out += B32[h % 32]; h = Math.floor(h / 32) ^ (i * 2654435761 >>> 0); h >>>= 0; }
  return out;
}
export function exportJSON(S) {
  const data = { app: 'ngole-dd', v: VERSION, cv: CASE_VERSION, exported: new Date().toISOString(), team: S.team, notes: notes(S), code: code(S), state: S };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const name = `DD-NGOLE_${(mats(S)[0] || 'EQUIPE').replace(/[^A-Z0-9-]/gi, '')}_S${S.cur || 0}.json`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  return name;
}
export function parseImport(text) {
  const d = JSON.parse(text);
  const st = d.state || d; if (st.app !== 'ngole-dd') throw new Error('Ce fichier ne vient pas de Ngolè 3D.');
  return { ...blank(), ...st };
}
