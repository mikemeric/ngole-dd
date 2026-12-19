// Données du cas Ngolè (dossier étudiant, corrigé enseignant, classeurs des séances 2 et 3).
// Ne pas modifier en cours de semestre sans incrémenter CASE_VERSION : les notes sont recalculées à partir de ces valeurs.
export const VERSION = '1.0.0';
export const CASE_VERSION = 1;

// Hypothèses du tableau 4 du dossier (statut entre crochets).
export const H = {
  rho: { v: 0.0225, u: 'Ω·mm²/m', t: 'H', l: 'Résistivité du cuivre en service' },
  S: { v: 16, u: 'mm²', t: 'H', l: 'Section de la liaison principale (cuivre 4 × 16 mm², enterré)' },
  U: { v: 400, u: 'V', t: 'H', l: 'Tension entre phases' },
  cosphi: { v: 0.9, u: '', t: 'H', l: 'Facteur de puissance' },
  chuteMax: { v: 0.05, u: '', t: 'H', l: 'Repère de chute de tension admissible' },
  coutCable: { v: 12000, u: 'FCFA/m', t: 'H', l: 'Coût posé de la liaison' },
  surelev: { v: 1500000, u: 'FCFA', t: 'H', l: 'Surélévation du local technique (site A), couvre 1,0 m' },
  surelevH: { v: 1.0, u: 'm', t: 'H', l: 'Hauteur de plancher couverte par la surélévation' },
  margeMar: { v: 300, u: 'FCFA/m²/an', t: 'H', l: 'Marge nette du maraîchage de contre-saison' },
  prixKWh: { v: 200, u: 'FCFA/kWh', t: 'H', l: "Coût de l'énergie produite par la centrale" },
  gasoil: { v: 845, u: 'FCFA/L', t: 'V', l: 'Prix du gasoil (Nkongsamba, CSPH, sept. 2025)' },
  sup: { v: 857, u: 'FCFA/L', t: 'V', l: 'Prix du super (Nkongsamba, CSPH, sept. 2025)' },
  feGasoil: { v: 2.68, u: 'kg CO₂/L', t: 'H', l: "Facteur d'émission du gasoil (combustion)" },
  feEssence: { v: 2.31, u: 'kg CO₂/L', t: 'H', l: "Facteur d'émission de l'essence (combustion)" },
  cs15: { v: 0.5, u: 'L/kWh', t: 'H', l: 'Consommation spécifique, groupe 15 kVA' },
  cs10: { v: 0.35, u: 'L/kWh', t: 'H', l: 'Consommation spécifique, groupe 10 kVA' },
  invHyb: { v: 38300000, u: 'FCFA', t: 'H', l: 'Investissement centrale hybride (hors liaison)' },
  batRemp: { v: 10000000, u: 'FCFA', t: 'H', l: 'Remplacement des batteries (année 10)' },
  invDiesel: { v: 7500000, u: 'FCFA', t: 'H', l: 'Solution diesel seule (groupe 15 kVA + abri)' },
  rempDiesel: { v: 6000000, u: 'FCFA', t: 'H', l: 'Groupe diesel remplacé aux années 7 et 14 (80 % du neuf)' },
  entDiesel: { v: 1200000, u: 'FCFA/an', t: 'H', l: 'Entretien annuel diesel' },
  entHyb: { v: 800000, u: 'FCFA/an', t: 'H', l: 'Entretien annuel hybride' },
  duree: { v: 20, u: 'ans', t: 'H', l: "Durée d'étude (coûts non actualisés)" },
  fs: { v: 0.85, u: '', t: 'H', l: 'Fraction solaire annoncée par le bureau d\u2019études (non mesurée)' },
  jours: { v: 365, u: 'j/an', t: 'H', l: "Jours d'activité de l'atelier (à recueillir auprès du GIC)" },
  emprise: { v: 500, u: 'm²', t: 'D', l: 'Emprise de la centrale' },
  kWc: { v: 24, u: 'kWc', t: 'D', l: 'Puissance crête du champ' },
  batt: { v: 40, u: 'kWh', t: 'D', l: 'Batteries lithium-fer-phosphate (utiles)' },
  irr: { v: 4.2, u: 'kWh/m²/j', t: 'H', l: 'Irradiation moyenne, plus faible de juillet à septembre' },
  pluie: { v: 2500, u: 'mm/an', t: 'H', l: 'Pluviométrie annuelle' },
  habitants: { v: 3200, u: 'hab.', t: 'H', l: 'Population de Ngolè' },
  transportReprise: { v: 250000, u: 'FCFA', t: 'H', l: 'Transport des batteries usagées (offre 2, par reprise)' },
};
export const hv = (k) => H[k].v;

// Profil horaire d'une journée avec atelier (kW), classeur S2 et S3 feuille 6.
export const PROFIL_CSI = [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.45, 0.45, 1.05, 1.05, 1.05, 1.05, 1.05, 1.05, 1.05, 1.05, 0.45, 0.45, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8];
export const PROFIL_ATELIER = [0, 0, 0, 0, 0, 0, 0, 0, 5.5, 5.5, 7, 7, 5.5, 7, 7, 5.5, 0, 0, 0, 0, 0, 0, 0, 0];

export const POSTES = [
  { u: 'CSI', nom: 'Réfrigérateur à vaccins et équipements permanents', p: 0.45, d: 0, f: 24 },
  { u: 'CSI', nom: 'Éclairage de nuit (dont salle d\u2019accouchement)', p: 0.35, d: 18, f: 6 },
  { u: 'CSI', nom: 'Laboratoire, ordinateur, consultations', p: 0.6, d: 8, f: 16 },
  { u: 'Atelier', nom: 'Palier de base (râpeuse, presse, ventilation partielles)', p: 5.5, d: 8, f: 16 },
  { u: 'Atelier', nom: 'Pointes (râpeuse 4 kW, presse 2,2 kW, séchoir 1 kW en même temps)', p: 1.5, d: 10, f: 12, extra: [13, 15] },
];

// Usages prioritaires du CSI (heures-usages).
export const USAGES = [
  { id: 'frigo', nom: 'Réfrigérateur à vaccins', d: 0, f: 24, req: 24, auj: 0 },
  { id: 'acc', nom: "Éclairage de la salle d'accouchement", d: 18, f: 6, req: 12, auj: 4 },
  { id: 'labo', nom: 'Laboratoire', d: 8, f: 16, req: 8, auj: 0 },
];
export const inRange = (h, d, f) => (d < f ? h >= d && h < f : h >= d || h < f);

// Situation actuelle (sans projet).
export const ACTUEL = {
  groupeCSI: { kva: 5, d: 18, f: 22, L: 4, t: 'H' },
  rapeuse: { ch: 6.5, h: 6, L: 5, t: 'H' },
};

// Sites (tableau 2 du dossier).
export const SITES = {
  A: { nom: 'Site A', L: 150, occ: 'Maraîchage de contre-saison (novembre à mars)', alt: '+2 m, à 35 m du marigot', acces: 'Sentier, impraticable en saison des pluies', foncier: 'Domaine national, mis à disposition du GIC par la chefferie [H]' },
  B: { nom: 'Site B', L: 520, L2: 640, occ: "Friche, pas d'usage déclaré", alt: '+12 m', acces: 'Piste communale toute l\u2019année', foncier: 'Terrain communal [H]' },
};

// Lettre du maire.
export const LETTRE = {
  entete: 'Commune de Ngolè · Département du Moungo · Région du Littoral',
  objet: 'Demande d\u2019avis technique et environnemental',
  corps: "La commune souhaite alimenter en électricité le Centre de santé intégré (CSI) de Ngolè et l'atelier de transformation du manioc géré par le GIC des transformatrices. Le village n'est pas raccordé au réseau national et aucun raccordement n'est prévu avant plusieurs années. Un bureau d'études a dimensionné une centrale solaire hybride (champ photovoltaïque, batteries, groupe électrogène d'appoint). Deux emplacements sont possibles : le site A, en contrebas, sur une partie de la parcelle maraîchère du GIC des maraîchères ; le site B, terrain communal en friche sur le plateau.",
  questions: ['Quel site retenir, ou faut-il différer la décision ?', 'À quelles conditions le projet peut-il être recommandé ?', 'Quelles informations recueillir, et auprès de qui, avant de s\u2019engager ?', 'Comment vérifier, après la mise en service, que le projet tient ses promesses ?'],
  signe: 'Le Maire',
};

// Témoignages (fictifs) et position des personnages dans la scène.
export const TEMOINS = [
  { id: 'infirmiere', nom: 'Infirmière chef du CSI', p: [486, 200], c: '#438BCA', txt: "La nuit, quand une femme arrive en travail après 22 h, on éclaire avec le téléphone. Et pour les vaccins, si la glacière se réchauffe sur la route, on perd tout le lot. Peu m'importe où on met les panneaux, ce qu'il me faut, c'est que ça ne coupe pas la nuit." },
  { id: 'maraicheres', nom: 'Présidente du GIC des maraîchères', p: [470, 96], c: '#5E9E4B', txt: "Le bas-fond, c'est la seule terre qui garde l'eau en saison sèche. C'est là qu'on fait la tomate et le piment de contre-saison. Si on nous prend 500 m², il faut nous dire où on va planter. On ne refuse pas le projet, on veut être traitées correctement." },
  { id: 'transformatrices', nom: 'Présidente du GIC des transformatrices', p: [588, 200], c: '#F2B33D', txt: "Avec une râpeuse électrique et le séchoir, on pourrait doubler la production de gari. Mais si l'électricité coûte plus cher que l'essence, on ne pourra pas payer." },
  { id: 'ancien', nom: 'Ancien du village', p: [452, 64], c: '#9AA79F', txt: "En 2019, l'eau du marigot est montée jusqu'au pied du manguier. Certains disent que c'était exceptionnel." },
  { id: 'agent', nom: 'Agent technique de la commune', p: [70, 358], c: '#B04821', txt: "Le plateau, c'est pratique, le camion y arrive en toute saison. Mais pour descendre le câble, il faut passer chez M. Ebongué ou faire le tour par la piste. Personne ne lui a encore demandé." },
];

// Variantes individuelles (corrigé § 8) ; attribuées à chaque étudiant d'après son matricule.
export const VARIANTES = [
  { id: 'V1', txt: 'Le tracé B1 traverse un accès utilisé en saison des pluies.' },
  { id: 'V2', txt: 'La crue de 2019 a atteint 60 cm au-dessus du terrain naturel du site A.' },
  { id: 'V3', txt: 'Le devis réel de raccordement est de 20 000 FCFA/m.' },
  { id: 'V4', txt: 'La chefferie propose 600 m² à 1 km, sans point d\u2019eau.' },
  { id: 'V5', txt: 'La fraction solaire mesurée la première année est de 65 %.' },
];

// Calendrier saisonnier pédagogique [H] (deux saisons sèches, deux saisons des pluies).
// 0 = saison sèche, 1 = saison des pluies. Mois 0 = janvier. Saisons sèches : novembre à mars (contre-saison maraîchère) et juillet.
export const SAISON = [0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0];
export const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
// Irradiation journalière moyenne par mois (kWh/m²/j) [H], moyenne annuelle 4,2, creux de juillet à septembre.
export const IRR_MOIS = [4.75, 4.85, 4.6, 4.45, 4.25, 3.95, 3.45, 3.35, 3.6, 4.05, 4.5, 4.7];

// Hachage et aléa déterministes (mêmes fonctions que les simulateurs TROPICAM et Pylône).
export function hashStr(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function varianteDe(mat) { return VARIANTES[hashStr(String(mat).trim().toUpperCase() + '|NGOLE') % VARIANTES.length]; }
