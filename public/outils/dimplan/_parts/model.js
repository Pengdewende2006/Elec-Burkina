/* DimPlan — catalogue, matériel et calculs */

const COULEURS = ["#facc15", "#38bdf8", "#4ade80", "#c084fc", "#fb7185", "#2dd4bf", "#f97316", "#a3e635"];

const TYPES_POINTS = {
  prise: { glyph: "P", icone: "🔌", nom: "Prise", prefixe: "P", couleur: "#38bdf8" },
  interrupteur: { glyph: "I", icone: "💡", nom: "Interrupteur", prefixe: "I", couleur: "#facc15" },
  vaetvient: { glyph: "V", icone: "🔀", nom: "Va-et-vient", prefixe: "V", couleur: "#facc15" },
  lumiere: { glyph: "L", icone: "🔆", nom: "Luminaire", prefixe: "L", couleur: "#facc15" },
  clim: { glyph: "C", icone: "❄️", nom: "Climatiseur", prefixe: "C", couleur: "#c084fc" },
  pompe: { glyph: "M", icone: "💧", nom: "Pompe / moteur", prefixe: "M", couleur: "#2dd4bf" },
  autre: { glyph: "?", icone: "➕", nom: "Autre appareil", prefixe: "X", couleur: "#94a3b8" },
};

const TYPES_PROTECTIONS = [
  { id: "disj10", nom: "Disjoncteur 10 A", court: "10 A", classe: "disj", calibre: 10, section: 1.5, modules: 1, circuit: "Éclairage" },
  { id: "disj16", nom: "Disjoncteur 16 A", court: "16 A", classe: "disj", calibre: 16, section: 2.5, modules: 1, circuit: "Prises" },
  { id: "disj20", nom: "Disjoncteur 20 A", court: "20 A", classe: "disj", calibre: 20, section: 2.5, modules: 1, circuit: "Cuisine" },
  { id: "disj32", nom: "Disjoncteur 32 A", court: "32 A", classe: "disj", calibre: 32, section: 6, modules: 1, circuit: "Force" },
  { id: "diff", nom: "Interrupteur différentiel 40 A / 30 mA", court: "30 mA", classe: "diff", calibre: 40, section: 0, modules: 2, circuit: "" },
  { id: "arrivee", nom: "Arrivée générale", court: "Arrivée", classe: "autre", calibre: 0, section: 0, modules: 2, circuit: "" },
  { id: "contacteur", nom: "Contacteur", court: "Contacteur", classe: "autre", calibre: 25, section: 0, modules: 2, circuit: "" },
  { id: "parafoudre", nom: "Parafoudre", court: "Parafoudre", classe: "autre", calibre: 0, section: 0, modules: 2, circuit: "" },
];

const MODELES_COFFRET = [
  { id: "13x1", nom: "1 rangée · 13 modules", rangees: 1, largeur: 13 },
  { id: "13x2", nom: "2 rangées · 13 modules", rangees: 2, largeur: 13 },
  { id: "18x2", nom: "2 rangées · 18 modules", rangees: 2, largeur: 18 },
  { id: "13x3", nom: "3 rangées · 13 modules", rangees: 3, largeur: 13 },
  { id: "13x4", nom: "4 rangées · 13 modules", rangees: 4, largeur: 13 },
];

function protectionParId(id) {
  return TYPES_PROTECTIONS.find((p) => p.id === id) || TYPES_PROTECTIONS[0];
}

function nouveauCircuit(site, nom, section) {
  const couleur = COULEURS[site.circuits.length % COULEURS.length];
  return { id: "c" + Date.now() + Math.floor(Math.random() * 999), nom: nom || "Circuit", couleur, section: section || 2.5 };
}

/* --- Géométrie et calculs --- */

/* Position du tableau sur le plan (centre). Valeur par défaut pour les
   anciens dossiers qui n'ont pas encore de position enregistrée. */
const TABLEAU_POS_DEFAUT = { x: 72, y: 55 };

function borner(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function positionTableau(site) {
  if (!site.tableau) site.tableau = {};
  const p = site.tableau.pos;
  if (!p || !isFinite(p.x) || !isFinite(p.y)) {
    site.tableau.pos = { x: TABLEAU_POS_DEFAUT.x, y: TABLEAU_POS_DEFAUT.y };
  } else {
    site.tableau.pos = { x: borner(p.x, 50, 950), y: borner(p.y, 40, 660) };
  }
  return site.tableau.pos;
}

function dimensionsTableau(site) {
  const rangees = Math.max(1, (site.tableau && site.tableau.rangees) || 2);
  return { largeur: 92, hauteur: 26 + rangees * 16 };
}

/* Tracé effectif : les extrémités suivent toujours la position actuelle
   des nœuds (tableau compris), les points intermédiaires restent ceux
   dessinés par l'électricien. */
function cheminEffectif(site, liaison) {
  const pts = (liaison.chemin || []).map((pt) => ({ x: pt.x, y: pt.y }));
  if (!pts.length) return pts;
  const a = noeudParId(site, liaison.de);
  const b = noeudParId(site, liaison.vers);
  if (a) pts[0] = { x: a.x, y: a.y };
  if (b) pts[pts.length - 1] = { x: b.x, y: b.y };
  /* Anciens tracés ou nœud déplacé : garantit des segments orthogonaux */
  return typeof orthogonaliser === "function" ? orthogonaliser(pts) : pts;
}

function longueurLiaison(liaison, site) {
  const pts = site ? cheminEffectif(site, liaison) : (liaison.chemin || []);
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return total;
}

/* --- Échelles du plan ---
   Une référence horizontale et une référence verticale, mesurées
   séparément (la photo du plan peut être étirée dans un sens).
   Les anciennes échelles uniques sont migrées : elles valent pour
   les deux axes jusqu'à ce que l'électricien les remesure.
   Les cotes supplémentaires sont de simples annotations affichées,
   elles ne servent pas au calcul. */

function referenceValide(ref) {
  return !!(ref && ref.metres > 0 && ref.a && ref.b && Math.hypot(ref.b.x - ref.a.x, ref.b.y - ref.a.y) >= 5);
}

function normaliserEchelles(site) {
  if (!site.plan) site.plan = {};
  if (!Array.isArray(site.plan.cotes)) site.plan.cotes = [];
  const ech = site.plan.echelle;
  if (!ech) {
    site.plan.echelle = { horizontale: null, verticale: null };
  } else if (referenceValide(ech) && !ech.horizontale && !ech.verticale && ech.a && ech.b) {
    const ref = { a: { x: ech.a.x, y: ech.a.y }, b: { x: ech.b.x, y: ech.b.y }, metres: ech.metres };
    site.plan.echelle = { horizontale: ref, verticale: { a: { x: ref.a.x, y: ref.a.y }, b: { x: ref.b.x, y: ref.b.y }, metres: ref.metres } };
  } else {
    if (!("horizontale" in ech)) ech.horizontale = null;
    if (!("verticale" in ech)) ech.verticale = null;
  }
  return site.plan.echelle;
}

function facteurReference(ref) {
  if (!referenceValide(ref)) return null;
  return ref.metres / Math.hypot(ref.b.x - ref.a.x, ref.b.y - ref.a.y);
}

/* Facteurs (mètres par unité du plan) par axe. Si un seul axe est
   renseigné, il sert provisoirement pour l'autre. */
function facteursEchelle(site) {
  const ech = normaliserEchelles(site);
  const x = facteurReference(ech.horizontale);
  const y = facteurReference(ech.verticale);
  return { x: x || y, y: y || x, xExact: x, yExact: y };
}

function metresParUnite(site) {
  const f = facteursEchelle(site);
  return f.x || f.y;
}

function longueurCheminMetres(pts, facteurs) {
  if (!facteurs || (!facteurs.x && !facteurs.y)) return null;
  const fx = facteurs.x || facteurs.y;
  const fy = facteurs.y || facteurs.x;
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = (pts[i].x - pts[i - 1].x) * fx;
    const dy = (pts[i].y - pts[i - 1].y) * fy;
    total += Math.hypot(dx, dy);
  }
  return total;
}

function longueurLiaisonMetres(liaison, site) {
  return longueurCheminMetres(cheminEffectif(site, liaison), facteursEchelle(site));
}

function longueurCircuit(site, circuitId) {
  const longueurs = (site.liaisons || [])
    .filter((l) => l.circuitId === circuitId)
    .map((l) => longueurLiaisonMetres(l, site));
  if (longueurs.some((v) => v == null)) return null;
  return longueurs.reduce((somme, v) => somme + v, 0);
}

function chuteTension(longueurM, courantA, sectionMm2) {
  if (!longueurM || !courantA || !sectionMm2) return null;
  const rho = 0.01724;
  const volts = (2 * rho * longueurM * courantA) / sectionMm2;
  return { volts, pourcent: (volts / 230) * 100 };
}

function pointsDuCircuit(site, circuitId) {
  return (site.points || []).filter((p) => p.circuitId === circuitId);
}

function noeudParId(site, id) {
  if (id === "T") {
    const p = positionTableau(site);
    return { id: "T", nom: "Tableau", x: p.x, y: p.y };
  }
  return (site.boites || []).find((b) => b.id === id) || (site.points || []).find((p) => p.id === id) || null;
}

/* Boîtes d'un circuit, dans l'ordre du parcours depuis le tableau */
function parcoursCircuit(site, circuitId) {
  const liaisons = (site.liaisons || []).filter((l) => l.circuitId === circuitId);
  if (!liaisons.length) return [];
  const suite = [];
  let courant = "T";
  const vus = new Set();
  while (courant && !vus.has(courant)) {
    vus.add(courant);
    const suivante = liaisons.find((l) => l.de === courant);
    if (!suivante) break;
    const noeud = noeudParId(site, suivante.vers);
    if (noeud) suite.push(noeud);
    courant = suivante.vers;
  }
  return suite;
}

function compterModules(rangee) {
  return rangee.reduce((n, m) => n + (m ? m.modules : 0), 0);
}

function prochainId(site, prefixe) {
  const tous = [...(site.boites || []), ...(site.points || [])].map((n) => n.id);
  let n = 1;
  while (tous.includes(prefixe + n)) n++;
  return prefixe + n;
}
