// Questions des huit séquences, réponses attendues, tolérances et notation.
// Même code côté étudiant et côté enseignant : l'enseignant recalcule chaque note à partir des réponses brutes.
// NE PAS modifier en cours de semestre sans incrémenter CASE_VERSION (data.js).
import * as M from './models.js';
import { simulateYear, DERATE_V5 } from './simulate.js';
import { MOIS } from './data.js';

const R = M.reference(), SI = M.compareSites(), EN = M.compareEnergie(), EM = M.emprise(), OM = M.ombres(30), PA = M.perteAgricole();
const SI250 = M.compareSites({ jours: 250 }), EN250 = M.compareEnergie({ jours: 250 }), EN7 = M.compareEnergie({ vieBat: 7 });
const SIM_B = simulateYear({ site: 'B' }), SIM_A = simulateYear({ site: 'A' });
export const SIMS = { B: SIM_B, A: SIM_A };
const r1 = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;

// ---- constructeurs
const num = (id, s, q, exp, o = {}) => ({ id, s, type: 'num', q, exp, unit: o.unit || '', tol: o.tol ?? { rel: 0.01 }, w: o.w ?? 1, step: o.step, help: o.help, sol: o.sol, need: o.need, tag: o.tag });
const qcm = (id, s, q, opts, ok, o = {}) => ({ id, s, type: 'choice', q, opts, ok, w: o.w ?? 1, step: o.step, grave: o.grave || {}, sol: o.sol, need: o.need });
const cls = (id, s, q, cats, cards, o = {}) => ({ id, s, type: 'classify', q, cats, cards, w: o.w ?? 2, step: o.step, sol: o.sol });
const mul = (id, s, q, opts, ok, o = {}) => ({ id, s, type: 'multi', q, opts, ok, w: o.w ?? 1, step: o.step, accept: o.accept ?? 1, sol: o.sol, need: o.need });
const txt = (id, s, q, groups, ex, o = {}) => ({ id, s, type: 'text', q, groups, ex, min: o.min ?? 200, w: o.w ?? 2, step: o.step, hint: o.hint });
const auto = (id, s, q, o = {}) => ({ id, s, type: 'auto', q, w: o.w ?? 1, step: o.step });

const ITEMS = [];
const add = (...a) => ITEMS.push(...a);

// ============ SÉQUENCE 1 · Comprendre la commande
add(
  auto('s1_temoins', 1, 'Rencontrer les cinq témoins sur le terrain (touchez chaque personnage).', { step: 'Sur le terrain' }),
  qcm('s1_reponse', 1, 'Que la commune accepte-t-elle comme réponse à sa première question ?', ['Le site A seulement, le moins cher', 'Le site A ou le site B', 'Le site A, le site B ou un report motivé', 'Le site que préfère le bureau d\u2019études'], 2, { step: 'La commande', sol: 'Le report est recevable s\u2019il dit quelle vérification obtenir, auprès de qui, et comment son résultat changerait la décision.' }),
  cls('s1_service', 1, 'Rangez chaque élément : service rendu à l\u2019usager, ou énergie et équipement qui servent à le rendre ?', ['Service rendu', 'Énergie ou équipement'], [
    ['Des vaccins conservés au froid jour et nuit', 0], ['Des kWh produits par le champ', 1], ['Une salle d\u2019accouchement éclairée de 18 h à 6 h', 0], ['Des litres de gasoil', 1],
    ['Du gari râpé, pressé et séché', 0], ['Un champ de 24 kWc', 1], ['Des analyses au microscope en journée', 0], ['Des batteries de 40 kWh', 1]], { step: 'Énergie ou service', sol: 'Un service est un bénéfice reçu par l\u2019usager ; l\u2019électricité sert à le rendre, elle n\u2019est pas le service.' }),
  cls('s1_dims', 1, 'Rattachez chaque enjeu du projet à sa dimension principale du développement durable.', ['Environnementale', 'Sociale', 'Économique'], [
    ['Émissions de CO₂ du groupe électrogène', 0], ['Accouchements de nuit en sécurité', 1], ['Prix du kWh payé par l\u2019atelier', 2],
    ['Crue du marigot dans le bas-fond', 0], ['Revenu des maraîchères de contre-saison', 2], ['Être consultées et traitées correctement', 1]], { step: 'Les trois dimensions' }),
  qcm('s1_q1', 1, 'Quelle formule correspond à la définition du rapport Brundtland (1987) ?', ['Une croissance économique continue et mesurée par le PIB', 'Un développement qui répond aux besoins du présent sans compromettre ceux des générations futures', 'La protection de la nature contre toute activité humaine', 'Le développement fondé uniquement sur les énergies renouvelables'], 1, { step: 'Repères' }),
  qcm('s1_q2', 1, 'La cible 7.2 de l\u2019ODD 7 porte sur :', ['L\u2019accès universel à l\u2019électricité', 'La part des énergies renouvelables dans le bouquet énergétique', 'Le doublement du taux d\u2019amélioration de l\u2019efficacité énergétique', 'Le financement international des énergies propres'], 1, { step: 'Repères', sol: 'La cible 7.1 porte sur l\u2019accès, la 7.3 sur l\u2019efficacité.' }),
  qcm('s1_q3', 1, 'L\u2019Accord de Paris vise à contenir l\u2019élévation de la température moyenne :', ['Sous 1 °C', 'À exactement 2 °C', 'Nettement en dessous de 2 °C, en poursuivant l\u2019action pour 1,5 °C', 'Sous 3 °C'], 2, { step: 'Repères' }),
  qcm('s1_q4', 1, 'Une contribution déterminée au niveau national (CDN) est :', ['Un quota d\u2019émissions imposé par les Nations unies', 'Un engagement fixé par chaque pays et révisé tous les cinq ans', 'Un fonds de la Banque mondiale', 'Un label de centrale solaire'], 1, { step: 'Repères' }),
  qcm('s1_q5', 1, 'À quel pilier de la SND30 se rattache principalement la conservation des vaccins du CSI ?', ['Transformation structurelle de l\u2019économie', 'Promotion de l\u2019emploi et de l\u2019insertion économique', 'Gouvernance, décentralisation et gestion stratégique de l\u2019État', 'Développement du capital humain et du bien-être'], 3, { step: 'SND30', sol: 'L\u2019énergie est un socle des infrastructures, mais l\u2019effet recherché ici est sanitaire.' }),
  qcm('s1_q6', 1, 'Pourquoi le dossier sépare-t-il deux questions à instruire ?', ['Pour doubler le travail des équipes', 'Parce qu\u2019on ne compare honnêtement que deux sites pour une même installation, et deux solutions pour un même service', 'Parce que la commune a deux budgets', 'Parce que le site B n\u2019a pas de groupe électrogène'], 1, { step: 'La commande' }),
  txt('s1_cadrage', 1, 'Fiche de cadrage : les usagers, le service à rendre (sans parler de kWh), deux questions à instruire, une contribution à la SND30 avec son indicateur, et une tension à reconnaître.', [
    ['csi', 'centre de santé', 'patient'], ['transformatrice', 'atelier', 'gari'], ['maraîch'], ['vaccin', 'froid', 'réfrigér'], ['accouchement', 'nuit'],
    ['site', 'emplacement'], ['diesel', 'hybride', 'solution énergétique'], ['snd30', 'pilier', 'capital humain'], ['heures-usages', 'heure-usage', 'couverture', '95']],
    "Usagers : patients et personnel du CSI, transformatrices de l'atelier, maraîchères du bas-fond, commune. Service : froid vaccinal continu, éclairage de la salle d'accouchement la nuit, laboratoire de jour, râpage et séchage du gari à un prix supportable. Questions : quel site, A ou B, pour une même installation ; quelle solution, hybride ou diesel, pour un même service. Contribution SND30 : pilier capital humain et bien-être, indicateur taux de couverture des heures-usages du CSI, cible 95 %. Tension : préserver la terre des maraîchères a un coût pour la commune.",
    { w: 3, min: 300, step: 'Fiche de cadrage' }),
);

// ============ SÉQUENCE 2 · Situation de référence
add(
  num('s2_req', 2, 'Heures-usages prioritaires requises par jour au CSI', R.req, { tol: { abs: 0 }, step: 'Aujourd\u2019hui, heure par heure' }),
  num('s2_auj', 2, 'Heures-usages couvertes aujourd\u2019hui (observez la journée de 0 h à 24 h)', R.auj, { tol: { abs: 0 }, step: 'Aujourd\u2019hui, heure par heure' }),
  num('s2_couv', 2, 'Taux de couverture actuel', r1(R.couv * 100), { unit: '%', tol: { abs: 0.25 }, step: 'Aujourd\u2019hui, heure par heure' }),
  cls('s2_tags', 2, 'Étiquetez chaque donnée : [D] donnée du dossier, [H] hypothèse, [M] mesurée, [V] à vérifier au moment du cours.', ['[D] dossier', '[H] hypothèse', '[M] mesurée', '[V] à vérifier'], [
    ['Groupe de 5 kVA qui tourne de 18 h à 22 h', 0], ['Environ 4 L de gasoil par jour', 1], ['Gasoil à 845 FCFA/L (CSPH Nkongsamba, sept. 2025)', 3],
    ['Atelier ouvert 365 jours par an', 1], ['Râpeuse chronométrée pendant votre visite : 6 h 10 min', 2], ['Aucun réfrigérateur à vaccins au CSI', 0]], { step: 'Étiqueter les données', sol: 'Une donnée sans étiquette est une erreur de méthode.' }),
  num('s2_gasoilL', 2, 'Gasoil consommé par le groupe du CSI en un an', R.gasoilL, { unit: 'L/an', step: 'Coûts actuels' }),
  num('s2_gasoilC', 2, 'Coût annuel de ce gasoil', R.gasoilCout, { unit: 'FCFA/an', step: 'Coûts actuels' }),
  num('s2_superC', 2, 'Coût annuel du super de la râpeuse', R.superCout, { unit: 'FCFA/an', step: 'Coûts actuels' }),
  num('s2_ecsi', 2, 'Énergie journalière du CSI demain', R.eCSI, { unit: 'kWh/j', tol: { abs: 0.05 }, step: 'Demain : profil de charge', help: 'Une valeur horaire est une puissance (kW) ; l\u2019énergie du jour est la somme des 24 valeurs.' }),
  num('s2_eat', 2, 'Énergie journalière de l\u2019atelier (jour d\u2019activité)', R.eAt, { unit: 'kWh/j', tol: { abs: 0.05 }, step: 'Demain : profil de charge' }),
  num('s2_etot', 2, 'Énergie journalière totale', R.e, { unit: 'kWh/j', tol: { abs: 0.05 }, step: 'Demain : profil de charge' }),
  num('s2_pointe', 2, 'Puissance de pointe', R.pointe, { unit: 'kW', tol: { abs: 0.01 }, step: 'Demain : profil de charge' }),
  num('s2_fc', 2, 'Facteur de charge (puissance moyenne / pointe)', r1(R.fc * 100), { unit: '%', tol: { abs: 0.6 }, step: 'Demain : profil de charge' }),
  num('s2_I', 2, 'Courant de ligne à la pointe sous 400 V, cos φ = 0,9', r1(R.I), { unit: 'A', tol: { abs: 0.1 }, step: 'Demain : profil de charge', help: 'I = P / (√3 × U × cos φ)' }),
  num('s2_ean', 2, 'Énergie annuelle à fournir (atelier 365 jours)', Math.round(M.energieAn(365)), { unit: 'kWh/an', tol: { rel: 0.003 }, step: 'Demain : profil de charge', help: '19,8 × 365 + 50 × jours d\u2019atelier' }),
  qcm('s2_q1', 2, 'Quelle source assure près des deux tiers de l\u2019énergie finale au Cameroun ?', ['L\u2019électricité', 'La biomasse (bois-énergie)', 'Les produits pétroliers', 'Le gaz naturel'], 1, { step: 'Le système énergétique camerounais' }),
  qcm('s2_q2', 2, 'Quelle part de la production électrique camerounaise est d\u2019origine hydraulique, vers 2025 ?', ['Environ 30 %', 'Environ 50 %', 'Environ 70 %', 'Environ 95 %'], 2, { step: 'Le système énergétique camerounais' }),
  qcm('s2_q3', 2, 'Quel est le rôle de Lom Pangar ?', ['Produire la majorité de l\u2019électricité du pays', 'Stocker l\u2019eau et soutenir le débit des centrales en aval en saison sèche', 'Alimenter le Nord en gaz', 'Exporter vers le Nigeria'], 1, { step: 'Le système énergétique camerounais' }),
  cls('s2_acteurs', 2, 'Qui fait quoi dans le secteur de l\u2019électricité ?', ['ARSEL', 'AER'], [['Régule le secteur et veille au respect des règles et des tarifs', 0], ['Promeut et appuie l\u2019électrification rurale', 1], ['Instruit les titres d\u2019exploitation (autorisation, licence, concession)', 0], ['Peut accompagner une commune qui prépare un mini-réseau rural', 1]], { w: 1, step: 'Le système énergétique camerounais' }),
  qcm('s2_piege', 2, 'Le CSI passera de 4 à 24 h d\u2019électricité. Comment présenter ce changement ?', ['Comme une simple économie de carburant', 'Comme un gain de service, présenté à part de la comparaison à service égal', 'En soustrayant la consommation actuelle de celle du projet pour obtenir des émissions évitées'], 1, { step: 'Trois constats', grave: { 2: 'Erreur classique : le service n\u2019est pas le même (4 h contre 24 h). Les émissions évitées se calculent à service équivalent.' } }),
  txt('s2_constats', 2, 'Écrivez les trois constats que la référence vous apprend.', [['heures-usages', 'heure-usage', '44', '9 %', '9%'], ['vaccin', 'réfrigér', 'glacière'], ['nuit', 'accouchement', '22 h'], ['pointe', '8,05', 'atelier'], ['gasoil', 'carburant', 'essence', 'fcfa']],
    "1. Le service prioritaire du CSI est très mal assuré : 4 heures-usages sur 44, soit 9 %, sans froid pour les vaccins ni lumière après 22 h pour les accouchements. 2. Demain, l'atelier fera la pointe de 8,05 kW en journée et l'essentiel de l'énergie. 3. Aujourd'hui on dépense déjà environ 2,8 M FCFA par an en gasoil et en essence, pour un service partiel.", { w: 2, min: 200, step: 'Trois constats' }),
);

// ============ SÉQUENCE 3 · Lire le terrain (complète le TP papier)
const cote = (id, q, v) => num(id, 3, q, v, { unit: 'm', tol: { abs: 0.3 }, w: 0.5, step: 'Cotes et pentes', help: 'Instrument « Altitude » : touchez le point sur le terrain (sur le plan papier : cote lue ou interpolée entre deux courbes).' });
add(
  cote('s3_zA', 'Altitude du centre du site A', 2.0), cote('s3_zB', 'Altitude du centre du site B', 11.8), cote('s3_zC', 'Altitude du coffret', 7.8), cote('s3_zM', 'Altitude du pied du manguier (repère de crue de 2019)', 2.0),
  num('s3_pente', 3, 'Pente moyenne du coffret au site A', 3.9, { unit: '%', tol: { abs: 0.4 }, step: 'Cotes et pentes', help: 'p = Δz / D × 100. Instrument « Pente ».' }),
  num('s3_LA', 3, 'Longueur du tracé A (coffret → site A)', 150, { unit: 'm', tol: { rel: 0.03 }, step: 'Longueurs de câble', help: 'Instrument « Règle » : touchez les piquets du tracé un par un.' }),
  num('s3_LB1', 3, 'Longueur du tracé B1 (par la bananeraie de M. Ebongué)', 520, { unit: 'm', tol: { rel: 0.03 }, step: 'Longueurs de câble' }),
  num('s3_LB2', 3, 'Longueur de la variante B2 (par la piste et le chemin)', 640, { unit: 'm', tol: { rel: 0.03 }, step: 'Longueurs de câble' }),
  num('s3_mod', 3, 'Nombre de modules de 550 Wc pour 24 kWc', EM.n, { tol: { abs: 0 }, step: 'Emprise et rangées' }),
  num('s3_surf', 3, 'Surface de modules (2,6 m² par module)', r1(EM.surf), { unit: 'm²', tol: { rel: 0.01 }, w: 0.5, step: 'Emprise et rangées' }),
  num('s3_pas', 3, 'Pas minimal entre rangées (L = 2,3 m, β = 10°, α = 30°)', r1(EM.pas, 2), { unit: 'm', tol: { abs: 0.05 }, step: 'Emprise et rangées', help: 'p ≥ L cos β + h / tan α, avec h = L sin β' }),
  num('s3_ombre', 3, 'Longueur de l\u2019ombre du fromager (20 m) quand le soleil est à 30°', r1(OM[2].o), { unit: 'm', tol: { abs: 0.3 }, step: 'Ombres', help: 'ombre ≈ H / tan α' }),
  mul('s3_ombres', 3, 'Avec le soleil à 30°, quels arbres projettent leur ombre sur une emprise ? (mesurez la distance à l\u2019emprise)', OM.map((t) => `${t.nom} (${t.h} m, site ${t.site})`), OM.map((t, i) => (t.atteint ? i : -1)).filter((i) => i >= 0), { step: 'Ombres' }),
  num('s3_seuil', 3, 'Hauteur d\u2019eau de 2019 au-dessus du terrain de A à partir de laquelle A est écarté plutôt que surélevé', r1(M.crue(0).seuil, 2), { unit: 'm', tol: { abs: 0.01 }, step: 'Crue', help: 'Règle : A reste possible si repère + 0,5 m ≤ terrain + 1,0 m.' }),
  qcm('s3_verdict', 3, 'Si l\u2019eau est montée de 0,60 m au-dessus du terrain de A en 2019 :', ['A reste possible, avec une surélévation de 1,5 M FCFA', 'A est écarté', 'On ne peut rien conclure'], 1, { step: 'Crue' }),
  qcm('s3_qui', 3, 'Qui peut lever la cote du repère de crue, et avec quoi ?', ['L\u2019agent technique, avec un niveau de chantier rattaché à la borne RN, en présence des anciens', 'Le bureau d\u2019études, sur une photo satellite', 'Personne : la crue de 2019 était exceptionnelle'], 0, { step: 'Crue' }),
  cls('s3_contr', 3, 'À quel site se rattache chaque contrainte lue sur le terrain ?', ['Site A', 'Site B et ses tracés'], [
    ['Zone inondable du bas-fond (crue de 2019)', 0], ['Terre agricole exploitée en contre-saison', 0], ['Sentier impraticable en saison des pluies', 0],
    ['Passage chez M. Ebongué jamais demandé', 1], ['Ombre du fromager sur l\u2019emprise', 1], ['Talus du plateau à traverser par le câble (érosion)', 1]], { step: 'Contraintes' }),
  num('s3_perte', 3, 'Perte de revenu des maraîchères sur 20 ans, sans rétablissement', PA.sans, { unit: 'FCFA', step: 'Perte agricole', w: 0.5, help: '500 m² × 300 FCFA/m²/an × 20 ans' }),
  num('s3_prej', 3, 'Préjudice avec un terrain de remplacement (2 saisons perdues + 100 000 FCFA de remise en état)', PA.avec, { unit: 'FCFA', step: 'Perte agricole' }),
  qcm('s3_modif', 3, 'Une modification d\u2019implantation, un chiffre, un effet : laquelle proposez-vous ?', [
    'Décaler l\u2019emprise B d\u2019au moins 3 m vers l\u2019ouest : l\u2019ombre du fromager (34,6 m) dépasse sa distance à l\u2019emprise (32 m)',
    'Surélever le plancher du local technique de A au-dessus du repère de crue plus 0,5 m (si la cote levée le permet)',
    'Rapprocher l\u2019emprise A du marigot pour raccourcir le câble',
    'Faire passer le câble B1 dans la bananeraie sans attendre l\u2019accord de M. Ebongué'], [0, 1], { step: 'Modifier l\u2019implantation', grave: { 2: 'Rapprocher A du marigot aggrave le risque de crue.', 3: 'Passer sans accord écrit expose le projet à un conflit foncier.' } }),
  txt('s3_concl', 3, 'Conclusion en trois lignes : ce qui est établi, ce qui est supposé, ce qu\u2019il faut vérifier et auprès de qui.', [['établi', 'mesur', 'lu sur'], ['suppos', 'hypoth'], ['crue', 'manguier', '2019'], ['ebongué', 'passage'], ['remplacement', 'maraîch', 'gic'], ['agent', 'chefferie', 'anciens', 'auprès']],
    "Établi : le câble A fait 150 m contre 520 m pour B1, A est à 2 m d'altitude près du marigot, B est sur le plateau et le fromager ombre son emprise. Supposé : la crue de 2019 n'a pas dépassé 0,5 m au-dessus du terrain de A. À vérifier : la cote du repère au manguier auprès de l'agent technique et des anciens, l'accord de passage de M. Ebongué, et un terrain de remplacement accepté par le GIC des maraîchères.", { w: 2, min: 200, step: 'Conclusion' }),
);

// ============ SÉQUENCE 4 · Impacts et procédure
export const LEOPOLD = {
  acts: ['Défrichement et terrassement de l\u2019emprise', 'Tranchée et pose du câble', 'Transport des équipements', 'Occupation de l\u2019emprise', 'Fonctionnement du groupe d\u2019appoint', 'Électricité au CSI et à l\u2019atelier', 'Remplacement et fin de vie des batteries'],
  phases: ['Chantier', 'Chantier', 'Chantier', 'Exploitation', 'Exploitation', 'Exploitation', 'Fin de vie'],
  comps: ['Eau et sols', 'Air et climat', 'Agriculture et revenus', 'Foncier et usages', 'Santé et sécurité', 'Cadre de vie (bruit, poussière)'],
};
const L_OK = ['0-0', '0-2', '0-5', '1-0', '1-3', '2-5', '3-2', '3-3', '4-1', '4-5', '5-2', '5-4', '6-0', '6-4'];
add(
  mul('s4_leopold', 4, 'Matrice de Leopold : cochez les interactions entre activités du projet et composantes du milieu (projet complet, sites A et B confondus).', L_OK.map((x) => x), L_OK, { w: 3, accept: 0.8, step: 'Repérer (Leopold)', sol: 'Acceptée à partir de 80 % de justesse : l\u2019essentiel est que chaque case cochée soit justifiable par écrit.' }),
  num('s4_fa', 4, 'Fecteau : inondation du local des batteries par une crue comparable à 2019 (intensité forte, étendue ponctuelle, durée moyenne). Note ?', M.fecteau(3, 1, 2).n, { tol: { abs: 0 }, step: 'Hiérarchiser (Fecteau)', help: 'note = 2 × intensité + étendue + durée (3, 2 ou 1 point)' }),
  qcm('s4_fa2', 4, 'Quelle est l\u2019importance de cet impact ?', ['Majeure', 'Moyenne', 'Mineure'], 0, { step: 'Hiérarchiser (Fecteau)', sol: 'Majeure à partir de 9, moyenne pour 7 ou 8, mineure en dessous.' }),
  num('s4_fb', 4, 'Poussière de chantier sur les maisons riveraines pendant quatre semaines (moyenne, locale, courte). Note ?', M.fecteau(2, 2, 1).n, { tol: { abs: 0 }, step: 'Hiérarchiser (Fecteau)' }),
  num('s4_fc', 4, 'Emplois locaux d\u2019exploitation pendant vingt ans (faible, locale, longue). Note ?', M.fecteau(1, 2, 3).n, { tol: { abs: 0 }, step: 'Hiérarchiser (Fecteau)' }),
  mul('s4_decisifs', 4, 'Choisissez les trois impacts décisifs, ceux qui peuvent à eux seuls changer la décision ou conditionner son exécution.', ['Crue sur le site A', 'Accès camion en saison des pluies', 'Relogement des maraîchères', 'Poussière de chantier', 'Bruit du groupe d\u2019appoint', 'Emplois d\u2019exploitation'], [0, 1, 2], { w: 2, step: 'Trois impacts décisifs' }),
  cls('s4_textes', 4, 'Associez chaque texte à son rôle.', ['Pose le principe de l\u2019évaluation', 'Fixe les modalités des études', 'Classe les opérations (étude ou notice)', 'Régit le secteur de l\u2019électricité'], [
    ['Loi n° 96/12 du 5 août 1996 (loi-cadre)', 0], ['Décret n° 2013/0171/PM du 14 février 2013', 1], ['Arrêté n° 00002/MINEPDED du 8 février 2016', 2], ['Loi n° 2011/022 du 14 décembre 2011', 3]], { step: 'La procédure' }),
  qcm('s4_grandeur', 4, 'Sur quelle grandeur classe-t-on la centrale dans la procédure ?', ['La capacité installée : 24 kWc', 'La pointe de consommation : 8,05 kW', 'L\u2019énergie journalière : 69,8 kWh/j', 'La capacité des batteries : 40 kWh'], 0, { w: 2, step: 'La procédure', grave: { 1: 'Le classement se fait sur la capacité installée de l\u2019ouvrage, pas sur la pointe de consommation.' } }),
  qcm('s4_classe', 4, 'Quel classement procédural envisager ?', ['Évaluation environnementale stratégique', 'EIES détaillée', 'EIES sommaire', 'Notice d\u2019impact environnemental'], 3, { w: 2, step: 'La procédure', sol: 'L\u2019arrêté 00002 range les unités photovoltaïques de 10 MW ou moins en notice d\u2019impact [V].' }),
  qcm('s4_reserve', 4, 'Quelle réserve accompagne ce classement ?', ['Aucune', 'La sensibilité du bas-fond : site A à 35 m d\u2019un marigot', 'La couleur des panneaux', 'Le prix du gasoil'], 1, { step: 'La procédure' }),
  qcm('s4_attest', 4, 'Qu\u2019est-ce qui autorise le démarrage des travaux ?', ['Le rapport de suivi', 'L\u2019attestation ou le certificat de conformité environnementale', 'La signature du devis', 'Le vote du budget'], 1, { step: 'La procédure' }),
  qcm('s4_sfi', 4, 'Quelle norme de performance de la SFI traite de l\u2019acquisition de terres et de la réinstallation ?', ['NP 1', 'NP 3', 'NP 5', 'NP 8'], 2, { step: 'Bailleurs' }),
  qcm('s4_bad', 4, 'Le Système de sauvegarde intégré (SSI) révisé de la BAD est entré en vigueur :', ['En 2013', 'Le 31 mai 2024', 'En 2030', 'Il n\u2019existe pas de SSI à la BAD'], 1, { step: 'Bailleurs' }),
  qcm('s4_france', 4, 'Pour comparer avec la procédure française, une obligation se rattache :', ['Au pays le plus exigeant', 'À sa propre juridiction, avec le texte qui la fonde', 'Toujours au droit français, puisque le diplôme est français'], 1, { step: 'Regard comparatif' }),
);

// ============ SÉQUENCE 5 · Comparer les variantes
const M6 = (x) => r1(x / 1e6, 2);
add(
  num('s5_RA', 5, 'Résistance d\u2019un conducteur du tracé A', r1(SI.A.R, 3), { unit: 'Ω', tol: { abs: 0.003 }, step: 'Feuille 1 : A contre B', help: 'R = ρ L / S' }),
  num('s5_chB', 5, 'Chute de tension à la pointe sur B1', r1(SI.B.chute * 100), { unit: '%', tol: { abs: 0.1 }, step: 'Feuille 1 : A contre B' }),
  num('s5_pA', 5, 'Pertes annuelles sur le tracé A', Math.round(SI.A.pertesAn), { unit: 'kWh/an', tol: { rel: 0.01 }, step: 'Feuille 1 : A contre B', help: 'pertes = 3 R I², sommées heure par heure sur le profil' }),
  num('s5_pB', 5, 'Pertes annuelles sur le tracé B1', Math.round(SI.B.pertesAn), { unit: 'kWh/an', tol: { rel: 0.01 }, step: 'Feuille 1 : A contre B' }),
  num('s5_tA', 5, 'Sous-total des coûts techniques du site A sur 20 ans', M6(SI.A.tech), { unit: 'M FCFA', tol: { abs: 0.02 }, step: 'Feuille 1 : A contre B' }),
  num('s5_tB', 5, 'Sous-total des coûts techniques du site B (B1) sur 20 ans', M6(SI.B.tech), { unit: 'M FCFA', tol: { abs: 0.02 }, step: 'Feuille 1 : A contre B' }),
  num('s5_eT', 5, 'Écart technique B moins A', M6(SI.ecartTech), { unit: 'M FCFA', tol: { abs: 0.02 }, step: 'Feuille 1 : A contre B' }),
  num('s5_eE', 5, 'Écart économique B moins A (préjudice des maraîchères compris)', M6(SI.ecartEco), { unit: 'M FCFA', tol: { abs: 0.02 }, step: 'Feuille 1 : A contre B' }),
  qcm('s5_add', 5, 'Peut-on additionner coût technique et perte de revenu des maraîchères ?', ['Oui, sans précaution : c\u2019est le coût du projet pour la commune', 'Oui, à condition de le dire : c\u2019est un total économique, pas une dépense communale, et il ne verse rien au GIC', 'Non, une perte de revenu ne se chiffre pas'], 1, { step: 'Feuille 1 : A contre B', grave: { 0: 'Trois lectures à ne jamais additionner sans le dire : coût technique de la commune, perte du GIC, conditions de maintien de l\u2019activité.' } }),
  num('s5_LD', 5, 'Gasoil consommé par la solution diesel seule (même service)', Math.round(EN.D.L), { unit: 'L/an', tol: { rel: 0.01 }, step: 'Feuille 2 : même service' }),
  num('s5_LH', 5, 'Gasoil consommé par la solution hybride', Math.round(EN.H.L), { unit: 'L/an', tol: { rel: 0.02 }, step: 'Feuille 2 : même service' }),
  num('s5_kD', 5, 'Coût moyen non actualisé du kWh, diesel seul', Math.round(EN.D.kwh), { unit: 'FCFA/kWh', tol: { rel: 0.01 }, step: 'Feuille 2 : même service' }),
  num('s5_kH', 5, 'Coût moyen non actualisé du kWh, hybride', Math.round(EN.H.kwh), { unit: 'FCFA/kWh', tol: { rel: 0.01 }, step: 'Feuille 2 : même service' }),
  num('s5_ev', 5, 'Émissions de combustion évitées par l\u2019hybride', r1(EN.evite), { unit: 't CO₂/an', tol: { abs: 0.2 }, step: 'Feuille 2 : même service' }),
  qcm('s5_meth', 5, 'Les émissions évitées d\u2019un projet se calculent :', ['En soustrayant la consommation actuelle de celle du projet, quel que soit le service', 'Par différence entre une référence à service équivalent et le projet', 'En ne comptant que la fabrication', 'En additionnant les deux scénarios'], 1, { step: 'Feuille 2 : même service', grave: { 0: 'Piège du service différent : 4 h aujourd\u2019hui contre 24 h demain.' } }),
  num('s5_s250', 5, 'Sensibilité : coût du kWh hybride si l\u2019atelier ne tourne que 250 jours', Math.round(EN250.H.kwh), { unit: 'FCFA/kWh', tol: { rel: 0.01 }, step: 'Sensibilité' }),
  num('s5_e250', 5, 'Sensibilité : écart technique B moins A à 250 jours', M6(SI250.ecartTech), { unit: 'M FCFA', tol: { abs: 0.03 }, step: 'Sensibilité' }),
  num('s5_bat7', 5, 'Sensibilité : coût du kWh hybride si les batteries sont remplacées tous les 7 ans', Math.round(EN7.H.kwh), { unit: 'FCFA/kWh', tol: { abs: 2 }, step: 'Sensibilité' }),
  qcm('s5_uf', 5, 'Quelle unité fonctionnelle pour comparer diesel et hybride ?', ['Un groupe électrogène', 'Un kWc installé', 'Le service rendu : alimenter le CSI et l\u2019atelier, environ 25 500 kWh par an, pendant 20 ans', 'Un litre de gasoil'], 2, { step: 'Cycle de vie' }),
  qcm('s5_tre', 5, 'Le temps de retour énergétique d\u2019un système photovoltaïque est de l\u2019ordre de :', ['1 à 3 ans', '15 à 20 ans', 'Quelques jours', 'Plus que la durée de vie du module'], 0, { step: 'Cycle de vie' }),
  qcm('s5_lfp', 5, 'Quel avantage du LFP sur le plomb-acide est le mieux établi ?', ['Un prix d\u2019achat par kWh plus bas', 'Plus de cycles et une profondeur de décharge utilisable plus grande', 'Un recyclage sans difficulté', 'Aucun impact environnemental'], 1, { step: 'Cycle de vie' }),
  qcm('s5_trans', 5, 'Un transfert d\u2019impact, c\u2019est :', ['Un transfert de propriété d\u2019un équipement', 'Un gain sur un indicateur qui dégrade une autre étape, un autre lieu, une autre catégorie ou un autre acteur', 'Une taxe sur les émissions'], 1, { step: 'Cycle de vie' }),
  qcm('s5_simM', 5, 'Simulez une année (site B, hypothèses par défaut). Quel mois a la plus faible fraction solaire ?', MOIS, SIM_B.moisFsMin, { step: 'Simuler une année', need: 'simB' }),
  num('s5_simL', 5, 'Gasoil consommé dans l\u2019année simulée', Math.round(SIM_B.L), { unit: 'L', tol: { rel: 0.03 }, step: 'Simuler une année', need: 'simB' }),
  txt('s5_concl', 5, 'Conclusion de la comparaison : séparez le choix du site, le choix énergétique et le gain de service.', [['service équivalent', 'même service', 'service égal', 'même installation'], ['171', '508'], ['30,6', 'évit'], ['5,5', '5,52', '2,5', 'écart'], ['gain de service', 'heures-usages', 'nuit', 'vaccin'], ['250', 'batteries', 'sensibilit']],
    "Pour une même installation, B coûte 5,52 M FCFA de plus que A à la commune ; avec la perte des maraîchères, l'écart économique tombe à 2,52 M. Pour un même service, l'hybride revient à 171 FCFA/kWh contre 508 pour le diesel et évite 30,6 t de CO₂ par an. Le gain de service, 44 heures-usages au lieu de 4 avec la nuit éclairée et le froid vaccinal, se présente à part. À 250 jours d'atelier ou avec des batteries tous les 7 ans, la conclusion ne change pas.", { w: 2, min: 250, step: 'Conclusion' }),
);

// ============ SÉQUENCE 6 · Consulter et réviser
export const PAIRES = {
  objections: ['Maraîchères : « Où va-t-on planter ? »', 'Agent technique : « Personne n\u2019a demandé à M. Ebongué »', 'Transformatrices : « Si c\u2019est plus cher que l\u2019essence, on ne paiera pas »', 'Infirmière : « Ce qu\u2019il faut, c\u2019est que ça ne coupe pas la nuit »', 'Ancien : « L\u2019eau est montée jusqu\u2019au manguier »'],
  mods: ['Terrain de remplacement humide, remis en état et accepté par écrit par le GIC', 'Demander l\u2019accord écrit de passage, sinon tracé B2 par la piste', 'Tarif concerté avec le GIC et calendrier réel de l\u2019atelier relevé', 'Circuit prioritaire pour le CSI et suivi de la couverture des heures-usages', 'Lever la cote du repère de crue avant de choisir A', 'Déplacer les panneaux sur le toit de la mairie'],
  ok: { 0: [0], 1: [1], 2: [2], 3: [3], 4: [4] },
};
add(
  cls('s6_pp', 6, 'Quelle attente principale exprime chaque partie prenante ?', ['Ne pas couper la nuit', 'Replanter ailleurs, être bien traitées', 'Un kWh payable', 'Être consulté avant le passage du câble', 'La mémoire de la crue'], [
    ['Infirmière chef du CSI', 0], ['GIC des maraîchères', 1], ['GIC des transformatrices', 2], ['M. Ebongué', 3], ['Ancien du village', 4]], { step: 'Parties prenantes' }),
  cls('s6_niv', 6, 'Situez chaque situation sur l\u2019échelle de participation.', ['Participation de façade', 'Information', 'Consultation', 'Concertation', 'Co-décision'], [
    ['Le maire annonce le site A en réunion, sans compte rendu, et refuse les questions', 0], ['Un avis affiché à la mairie annonce le site retenu', 1], ['Un questionnaire est distribué, sans restitution des résultats', 2],
    ['Les variantes A, B et report sont discutées avec les GIC avant le choix, avec compte rendu', 3], ['Le conseil municipal et les deux GIC signent ensemble le choix du site', 4]], { step: 'Niveaux de participation' }),
  qcm('s6_q2', 6, 'Un acteur à fort pouvoir et à faible intérêt apparent (comme M. Ebongué) doit être :', ['Ignoré', 'Surveillé de loin', 'Satisfait : consulté avant chaque décision qui le touche'], 2, { step: 'Parties prenantes' }),
  qcm('s6_q5', 6, 'Pour une opération classée en notice d\u2019impact, la consultation locale :', ['Est interdite', 'Reste la bonne pratique et est souvent exigée par les bailleurs', 'Est sans intérêt'], 1, { step: 'Consultation' }),
  qcm('s6_q7', 6, 'Des réunions séparées pour les femmes servent à :', ['Diviser la communauté', 'Raccourcir la plénière', 'Permettre à leur parole de s\u2019exprimer sans être bridée'], 2, { step: 'Consultation' }),
  qcm('s6_q8', 6, 'Un mécanisme de plaintes efficace est :', ['Payant, pour décourager les plaintes abusives', 'Gratuit, accessible, enregistré, avec accusé de réception et délais annoncés', 'Confié à la seule commune, sans recours'], 1, { step: 'Consultation' }),
  qcm('s6_q9', 6, 'Une indemnité unique en espèces pour une perte de revenu qui dure 20 ans :', ['Risque de ne pas rétablir les moyens de subsistance', 'Suffit toujours', 'Est interdite'], 0, { step: 'Consultation' }),
  { id: 's6_rev', s: 6, type: 'pair', q: 'Jeu de rôle : choisissez une objection entendue et la révision du projet qui y répond. La maquette se modifie.', w: 3, step: 'Réviser le projet' },
  txt('s6_cr', 6, 'Compte rendu de consultation : qui était là, l\u2019objection qui a modifié le projet, la modification, et la question restée ouverte.', [['objection'], ['modif', 'révis', 'chang'], ['ouverte', 'non résolu', 'reste à'], ['maraîch', 'transformatr', 'infirmi', 'ebongué', 'chefferie', 'agent'], ['écrit', 'compte rendu', 'signé', 'accord']],
    "Présents : CSI, GIC des maraîchères, GIC des transformatrices, commune, chefferie. Objection : les maraîchères refusent de perdre 500 m² sans terre de remplacement. Modification : le projet n'est recommandé en A qu'avec un terrain humide remis en état, accepté par écrit par le GIC. Question restée ouverte : M. Ebongué accordera-t-il le passage du câble ? Un compte rendu signé est affiché à la mairie.", { w: 3, min: 250, step: 'Compte rendu' }),
);

// ============ SÉQUENCE 7 · Plan de gestion et de suivi
export const PGES = {
  impacts: ['Crue sur le local technique (site A)', 'Perte de la parcelle maraîchère (site A)', 'Batteries usagées en fin de vie'],
  mesures: ['Surélever le plancher au-dessus du repère de crue + 0,5 m', 'Terrain de remplacement humide, remis en état, accepté par écrit', 'Reprise par distributeur agréé, avec bordereau', 'Sensibiliser les habitants', 'Vendre au ferrailleur le plus offrant'],
  resp: ['Commune (maître d\u2019ouvrage)', 'Exploitant désigné par la commune', 'Chefferie et GIC des maraîchères, avec la commune', 'Bureau d\u2019études seul'],
  inds: ['Cote du plancher levée et supérieure au repère + 0,5 m avant la réception', 'Surface replantée et récolte de la première contre-saison sur le nouveau terrain', '100 % des reprises accompagnées d\u2019un bordereau reçu avant paiement', 'Bien entretenir la centrale', 'Nombre de réunions tenues'],
  ok: [{ m: 0, r: 0, i: 0 }, { m: 1, r: 2, i: 1 }, { m: 2, r: 1, i: 2 }],
};
add(
  cls('s7_erc', 7, 'Rangez chaque mesure dans la séquence éviter, réduire, compenser.', ['Éviter', 'Réduire', 'Compenser'], [
    ['Retenir le site B pour préserver la parcelle maraîchère', 0], ['Contourner la bananeraie par la piste (B2)', 0], ['Surélever le local technique au-dessus du repère de crue', 1],
    ['Creuser la tranchée hors des fortes pluies et remblayer aussitôt', 1], ['Stocker du gasoil avant la saison des pluies (site A)', 1], ['Fournir aux maraîchères un terrain humide équivalent, remis en état', 2]], { step: 'Éviter, réduire, compenser' }),
  { id: 's7_pges', s: 7, type: 'pges', q: 'Plan de gestion : pour chaque impact, choisissez la mesure, le responsable et un indicateur mesurable.', w: 4, step: 'Plan de gestion (PGES)' },
  qcm('s7_off', 7, 'Quelle offre de reprise des batteries retenir ?', ['Offre 1 : ferrailleur, rachat 50 000 FCFA, sans attestation', 'Offre 2 : distributeur agréé, reprise gratuite avec bordereau, transport 250 000 FCFA à la charge de l\u2019exploitant'], 1, { step: 'Fin de vie des batteries', grave: { 0: 'Filière informelle, aucune traçabilité : exposition au plomb et aux pollutions.' } }),
  num('s7_mont', 7, 'Montant à inscrire au plan de gestion pour chaque reprise', 250000, { unit: 'FCFA', tol: { abs: 0 }, step: 'Fin de vie des batteries' }),
  qcm('s7_pay', 7, 'Qui paie la reprise, et quand la commune solde-t-elle la facture de remplacement ?', ['La commune, à la commande', 'L\u2019exploitant désigné par la commune ; la commune exige le bordereau avant de solder', 'Le ferrailleur, à l\u2019enlèvement'], 1, { step: 'Fin de vie des batteries' }),
  qcm('s7_lfp', 7, 'Pourquoi un contrat de reprise est-il particulièrement utile pour les batteries LFP ?', ['Leur valeur matière est faible et ne finance pas spontanément la reprise', 'Elles contiennent beaucoup de plomb', 'Elles ne se recyclent pas'], 0, { step: 'Fin de vie des batteries' }),
  qcm('s7_smart', 7, 'Laquelle de ces formulations est un indicateur SMART ?', ['Bien entretenir la centrale', '100 % des reprises de batteries accompagnées d\u2019un bordereau reçu avant paiement', 'Sensibiliser les habitants'], 1, { step: 'Suivi' }),
  qcm('s7_surv', 7, 'Différence entre surveillance et suivi :', ['Aucune', 'La surveillance contrôle l\u2019application des mesures, le suivi observe leurs effets', 'Le suivi n\u2019existe que pendant le chantier'], 1, { step: 'Suivi' }),
  num('s7_couv', 7, 'Simulez la première année au site A, sans stock de gasoil. Taux de couverture annuel des usages prioritaires du CSI ?', r1(SIM_A.couv * 100), { unit: '%', tol: { abs: 0.6 }, step: 'Suivi de la première année', need: 'simA' }),
  qcm('s7_cause', 7, 'Pourquoi la cible de 95 % n\u2019est-elle pas atteinte au site A ?', ['Les panneaux sont trop petits', 'Le gasoil d\u2019appoint ne peut pas être livré en saison des pluies (sentier impraticable) et le groupe tombe en panne sèche', 'Le CSI consomme trop'], 1, { step: 'Suivi de la première année', need: 'simA' }),
  qcm('s7_mes', 7, 'Quelle mesure de gestion rétablit la couverture ? (testez-la dans la simulation)', ['Doubler le champ photovoltaïque', 'Constituer un stock de gasoil avant chaque saison des pluies et planifier remplacements et livraisons en saison sèche', 'Arrêter le laboratoire'], 1, { step: 'Suivi de la première année', need: 'simA' }),
  qcm('s7_q10', 7, 'Une couverture de 42 heures-usages sur 44 au CSI, c\u2019est :', ['42 %', '95,5 %, à compléter par un suivi circuit par circuit', 'Toujours suffisant, quelle que soit la répartition des coupures'], 1, { step: 'Suivi de la première année' }),
);

// ============ SÉQUENCE 8 · Décider et défendre
export const DECISION = {
  conds: {
    A: ['Terrain de remplacement équivalent accepté par écrit (chefferie, GIC)', 'Crue de 2019 relevée sous le plancher surélevé', 'Remplacements et livraisons planifiés en saison sèche'],
    B: ['Surcoût pour la commune justifié (préserver la terre des maraîchères)', 'Accès camion toute l\u2019année, argument de maintenance', 'Passage chez M. Ebongué obtenu par écrit, ou variante B2 acceptée'],
  },
  pieges: ['Le site le moins cher l\u2019emporte toujours', 'Les maraîchères seront indemnisées plus tard, sans accord'],
  verifs: [
    { quoi: 'Niveau de la crue de 2019 (repère au manguier)', qui: 'Agent technique et anciens' },
    { quoi: 'Accord écrit de passage (90 m)', qui: 'M. Ebongué, chefferie, commune' },
    { quoi: 'Terrain de remplacement humide accepté', qui: 'Chefferie et GIC des maraîchères' },
    { quoi: 'Calendrier réel de l\u2019atelier', qui: 'GIC des transformatrices' },
    { quoi: 'Devis réel de raccordement', qui: 'Entreprises locales' },
  ],
  quiOpts: ['Agent technique et anciens', 'M. Ebongué, chefferie, commune', 'Chefferie et GIC des maraîchères', 'GIC des transformatrices', 'Entreprises locales', 'Bureau d\u2019études'],
};
add(
  { id: 's8_dec', s: 8, type: 'decision', q: 'Votre recommandation à la commune : A, B ou report motivé, avec ses conditions (ou, pour un report, quoi vérifier et auprès de qui).', w: 5, step: 'Recommander' },
  qcm('s8_q6', 8, 'Un report est « motivé » quand il précise :', ['Le nom du chef de projet', 'Quoi vérifier, auprès de qui, et l\u2019effet sur la décision', 'La date du prochain conseil', 'Le coût total du projet'], 1, { step: 'Repères' }),
  qcm('s8_q4', 8, 'Un critère éliminatoire doit être :', ['Pondéré comme les autres', 'Traité à part, avant la matrice', 'Ignoré', 'Additionné aux coûts'], 1, { step: 'Repères' }),
  qcm('s8_q8', 8, 'Dans la note de dix lignes, la recommandation se place :', ['En conclusion', 'En deuxième ligne', 'En annexe', 'Après les limites'], 1, { step: 'Repères' }),
  qcm('s8_q1', 8, 'Qui vote les investissements de la commune ?', ['Le maire seul', 'Le conseil municipal', 'Le bureau d\u2019études', 'Le chef de village'], 1, { step: 'Repères' }),
  qcm('s8_q10', 8, 'L\u2019arbre de décision de Ngolè sert à :', ['Donner la recommandation finale', 'Montrer quelles informations orientent vers A, B ou un report', 'Remplacer la note', 'Calculer le kWh'], 1, { step: 'Repères' }),
  txt('s8_note', 8, 'Note de recommandation de dix lignes à la commune (recommandation en deuxième ligne).', [['recommand'], ['condition', 'à condition', 'sous réserve'], ['vérif', 'auprès', 'report'], ['5,5', '5,52', '2,5', '2,52', 'écart', 'surcoût'], ['crue', 'passage', 'remplacement', 'ebongué'], ['suivi', 'couverture', 'indicateur', 'heures-usages']],
    "Objet : choix du site de la centrale solaire hybride de Ngolè. Recommandation : retenir le site A, à condition qu'un terrain de remplacement humide soit accepté par écrit par le GIC des maraîchères et que la cote de la crue de 2019 soit relevée sous le plancher surélevé. Le site B coûterait 5,52 M FCFA de plus à la commune pour éviter un préjudice de 3 M FCFA aux maraîchères. Les livraisons de gasoil et le remplacement des batteries seront planifiés en saison sèche. À défaut de ces vérifications, auprès de l'agent technique, des anciens et du GIC, nous recommandons un report court. Le suivi portera sur la couverture des heures-usages du CSI, cible 95 %, relevée chaque mois.", { w: 4, min: 400, step: 'Note de dix lignes' }),
);

// ---------------------------------------------------------------- notation
export function buildItems() { return ITEMS; }
export const allSeances = [1, 2, 3, 4, 5, 6, 7, 8];
export const itemsOf = (s) => ITEMS.filter((i) => i.s === s);
export const itemById = (id) => ITEMS.find((i) => i.id === id);
export const FACT = [1, 0.85, 0.7];
export const MAXTRIES = 3;

export function parseNum(v) {
  if (typeof v === 'number') return v;
  const t = String(v ?? '').replace(/\s|\u202f|\u00a0/g, '').replace(',', '.').replace(/[^0-9.eE+-]/g, '');
  return t === '' ? NaN : Number(t);
}
function tolOk(it, x) { const e = it.exp; if (!isFinite(x)) return false; const t = it.tol || {}; const lim = t.abs !== undefined ? t.abs : Math.abs(e) * (t.rel ?? 0.01); return Math.abs(x - e) <= lim + 1e-9; }

// Fraction juste d'un essai (0 à 1).
export function fraction(it, raw) {
  switch (it.type) {
    case 'num': return tolOk(it, parseNum(raw)) ? 1 : 0;
    case 'choice': return (Array.isArray(it.ok) ? it.ok.includes(raw) : raw === it.ok) ? 1 : 0;
    case 'multi': { const a = new Set(raw || []), ok = new Set(it.ok.map(String)); let tp = 0, fp = 0; for (const x of a) (ok.has(String(x)) ? tp++ : fp++); const f = Math.max(0, (tp - fp) / ok.size); return f >= (it.accept ?? 1) - 1e-9 ? 1 : f; }
    case 'classify': { let n = 0; it.cards.forEach((c, i) => { if (raw && raw[i] === c[1]) n++; }); return n / it.cards.length; }
    case 'auto': return raw ? 1 : 0;
    case 'pair': return raw && PAIRES.ok[raw.obj] && PAIRES.ok[raw.obj].includes(raw.mod) ? 1 : 0;
    case 'pges': { if (!raw) return 0; let n = 0; PGES.ok.forEach((o, k) => { const r = raw[k] || {}; if (r.m === o.m) n++; if (r.r === o.r) n++; if (r.i === o.i) n++; }); return n / 9; }
    case 'decision': return decisionScore(raw).f;
    default: return 0;
  }
}
export function decisionScore(raw) {
  if (!raw || !raw.choix) return { f: 0, msg: 'Choisissez A, B ou report.' };
  if (raw.choix === 'A' || raw.choix === 'B') {
    const need = DECISION.conds[raw.choix].map((_, i) => raw.choix + i), got = new Set(raw.conds || []);
    const hit = need.filter((x) => got.has(x)).length, piege = [...got].filter((x) => x.startsWith('P')).length, autre = [...got].filter((x) => x[0] !== raw.choix && !x.startsWith('P')).length;
    const f = Math.max(0, (hit - piege - 0.5 * autre) / need.length);
    return { f, msg: `${hit} condition(s) sur ${need.length} pour ce choix${piege ? ', ' + piege + ' condition(s) qui affaiblissent la recommandation' : ''}${autre ? ', ' + autre + ' condition(s) de l\u2019autre site' : ''}.` };
  }
  const v = (raw.verifs || []).filter((x) => x && x.quoi !== undefined && x.quoi !== '');
  const okv = v.filter((x) => DECISION.verifs[x.quoi] && DECISION.verifs[x.quoi].qui === DECISION.quiOpts[x.qui] && (x.effet || '').trim().length >= 15);
  const f = Math.min(1, okv.length / 2);
  return { f, msg: `${okv.length} vérification(s) complète(s) (quoi, auprès de qui, effet) ; deux sont attendues.` };
}

// Notation d'un texte : longueur 0,3 ; notions 0,7 ; texte vide de sens ou répété = 0.
export function textScore(it, t) {
  t = String(t || ''); const low = t.toLowerCase();
  const words = low.split(/[^a-zà-ÿœ0-9,%-]+/).filter((w) => w.length > 2);
  if (words.length < 8) return { f: 0, hits: 0 };
  const uniq = new Set(words).size / words.length;
  if (uniq < 0.35) return { f: 0, hits: 0, rep: true };
  const hits = it.groups.filter((g) => g.some((k) => low.includes(k))).length;
  const f = (t.trim().length >= it.min ? 0.3 : 0.3 * (t.trim().length / it.min)) + 0.7 * (hits / it.groups.length);
  return { f: Math.min(1, f), hits };
}

// rec = { tries: [raw…] } ou { text } pour un texte.
export const REMED = 0.4; // bonne réponse retrouvée après les trois essais notés (essais guidés)
export function itemScore(it, rec) {
  if (!rec) return { score: 0, done: false, tries: 0 };
  if (it.type === 'text') { const r = textScore(it, rec.text); return { score: r.f, done: !!rec.text, tries: rec.text ? 1 : 0, hits: r.hits }; }
  const tries = rec.tries || [];
  for (let k = 0; k < tries.length; k++) { if (fraction(it, tries[k]) >= 1 - 1e-9) return { score: k < MAXTRIES ? FACT[k] : REMED, done: true, ok: true, remed: k >= MAXTRIES, tries: k + 1 }; }
  if (tries.length >= MAXTRIES || (it.type === 'auto' && tries.length)) {
    const partial = ['multi', 'classify', 'pges', 'decision'].includes(it.type) ? fraction(it, tries[MAXTRIES - 1] ?? tries[tries.length - 1]) * FACT[MAXTRIES - 1] : 0;
    return { score: partial, done: true, ok: false, open: !rec.reprise && it.type !== 'auto', tries: tries.length };
  }
  return { score: 0, done: false, tries: tries.length };
}
export function gravesOf(it, rec) {
  if (!rec || !it.grave) return [];
  const g = new Set(); for (const t of (rec.tries || []).slice(0, MAXTRIES)) if (it.grave[t] !== undefined) g.add(t);
  return [...g].map((k) => it.grave[k]);
}
export const PENALITE = 0.5; // point retiré par erreur grave

export function seanceScore(S, s) {
  const its = itemsOf(s); let tot = 0, w = 0, graves = []; const detail = {};
  for (const it of its) { const sc = itemScore(it, S.ans?.[it.id]); tot += sc.score * it.w; w += it.w; detail[it.id] = sc; graves.push(...gravesOf(it, S.ans?.[it.id])); }
  const brute = w ? (20 * tot) / w : 0;
  const note = Math.max(0, Math.round((brute - PENALITE * graves.length) * 100) / 100);
  const done = its.filter((it) => detail[it.id].done).length;
  return { note, brute, graves, detail, done, n: its.length };
}

// Réponse parfaite de chaque question (contrôles automatiques et démonstration enseignant).
export function perfectRaw(it) {
  switch (it.type) {
    case 'num': return String(it.exp).replace('.', ',');
    case 'choice': return Array.isArray(it.ok) ? it.ok[0] : it.ok;
    case 'multi': return it.ok.slice();
    case 'classify': return it.cards.map((c) => c[1]);
    case 'auto': return true;
    case 'pair': return { obj: 0, mod: 0 };
    case 'pges': return PGES.ok.map((o) => ({ ...o }));
    case 'decision': return { choix: 'A', conds: ['A0', 'A1', 'A2'] };
    default: return null;
  }
}
export function perfectState() {
  const ans = {}; for (const it of ITEMS) ans[it.id] = it.type === 'text' ? { text: it.ex } : { tries: [perfectRaw(it)] };
  return { ans };
}
export function perfectScores() { const S = perfectState(); const o = {}; for (const s of allSeances) o[s] = seanceScore(S, s).note; return o; }
