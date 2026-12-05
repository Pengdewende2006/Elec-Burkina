// ====================================================================
// DimZagre — catalogues, calculs et persistance
// Module autonome : aucune dépendance React ici.
// ====================================================================

/* ------------------------------------------------------------------ */
/* Catalogues de référence (prix indicatifs en FCFA)                   */
/* ------------------------------------------------------------------ */

export const CATALOGUE_PANNEAUX = [
  { wc: 150, prix: 35000 },
  { wc: 200, prix: 45000 },
  { wc: 250, prix: 55000 },
  { wc: 300, prix: 65000 },
  { wc: 330, prix: 72000 },
  { wc: 400, prix: 85000 },
  { wc: 450, prix: 95000 },
  { wc: 550, prix: 115000 },
];

export const CATALOGUE_BATTERIES = [
  { chimie: "plomb", v: 12, ah: 100, prix: 65000 },
  { chimie: "plomb", v: 12, ah: 150, prix: 90000 },
  { chimie: "plomb", v: 12, ah: 200, prix: 115000 },
  { chimie: "lithium", v: 12, ah: 100, prix: 250000 },
  { chimie: "lithium", v: 12, ah: 150, prix: 340000 },
  { chimie: "lithium", v: 12, ah: 200, prix: 420000 },
];

export const CATALOGUE_REGULATEURS = [
  { type: "pwm", calibre: 20, prix: 12000 },
  { type: "pwm", calibre: 30, prix: 15000 },
  { type: "pwm", calibre: 40, prix: 20000 },
  { type: "mppt", calibre: 20, prix: 28000 },
  { type: "mppt", calibre: 30, prix: 35000 },
  { type: "mppt", calibre: 40, prix: 45000 },
  { type: "mppt", calibre: 60, prix: 65000 },
  { type: "mppt", calibre: 80, prix: 85000 },
];

export const CATALOGUE_ONDULEURS = [
  { va: 300, prix: 30000 },
  { va: 500, prix: 45000 },
  { va: 1000, prix: 70000 },
  { va: 1500, prix: 95000 },
  { va: 2000, prix: 120000 },
  { va: 3000, prix: 170000 },
];

export const CALIBRES_DISJONCTEUR = [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];

export const SECTIONS_CABLE = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95];

export const PROFONDEUR_DECHARGE = { plomb: 0.5, lithium: 0.85 };

export const ENSOLEILLEMENT_PRESETS = [
  { ville: "Ouagadougou", valeur: 5.5 },
  { ville: "Bobo-Dioulasso", valeur: 5.3 },
  { ville: "Ouahigouya (Sahel)", valeur: 5.8 },
  { ville: "Banfora", valeur: 5.2 },
];

export const SCENARIOS = [
  {
    id: "rural",
    label: "Logement rural (base)",
    items: [
      { nom: "Lampe LED", puissance: 9, heures: 5, quantite: 6 },
      { nom: "Radio", puissance: 15, heures: 4, quantite: 1 },
      { nom: "Chargeur téléphone", puissance: 10, heures: 3, quantite: 2 },
      { nom: "Ventilateur", puissance: 50, heures: 6, quantite: 1 },
    ],
  },
  {
    id: "frigo",
    label: "Logement avec réfrigérateur",
    items: [
      { nom: "Lampe LED", puissance: 9, heures: 5, quantite: 6 },
      { nom: "Télévision", puissance: 60, heures: 4, quantite: 1 },
      { nom: "Réfrigérateur (équivalent)", puissance: 80, heures: 7.5, quantite: 1 },
      { nom: "Ventilateur", puissance: 50, heures: 8, quantite: 1 },
      { nom: "Chargeur téléphone", puissance: 10, heures: 3, quantite: 2 },
    ],
  },
  {
    id: "boutique",
    label: "Boutique / petit commerce",
    items: [
      { nom: "Éclairage boutique", puissance: 18, heures: 8, quantite: 4 },
      { nom: "Télévision", puissance: 60, heures: 6, quantite: 1 },
      { nom: "Petit frigo boissons (équivalent)", puissance: 100, heures: 8, quantite: 1 },
      { nom: "Ventilateur", puissance: 60, heures: 8, quantite: 1 },
      { nom: "Chargeur téléphone", puissance: 10, heures: 4, quantite: 3 },
    ],
  },
  {
    id: "ecole",
    label: "Salle de classe / école",
    items: [
      { nom: "Éclairage salle", puissance: 18, heures: 5, quantite: 6 },
      { nom: "Ventilateur plafond", puissance: 60, heures: 6, quantite: 4 },
      { nom: "Ordinateur / projecteur", puissance: 150, heures: 3, quantite: 1 },
    ],
  },
];

export const CLE_STOCKAGE = "elecburkina_dimzagre_v1";

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

function nombre(valeur, defaut) {
  const n = Number(valeur);
  return Number.isFinite(n) ? n : defaut;
}

function borner(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function arrondiSup(valeur) {
  return Math.ceil(valeur - 1e-9);
}

function deuxChiffres(n) {
  return String(n).padStart(2, "0");
}

export function aujourdhui() {
  const d = new Date();
  return `${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}`;
}

export function genererReference() {
  const d = new Date();
  const jour = `${d.getFullYear()}${deuxChiffres(d.getMonth() + 1)}${deuxChiffres(d.getDate())}`;
  return `DZ-${jour}-${Math.floor(Math.random() * 900) + 100}`;
}

export function formatNombre(n, decimales = 0) {
  const v = Number.isFinite(Number(n)) ? Number(n) : 0;
  try {
    return v.toLocaleString("fr-FR", {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales,
    });
  } catch {
    return String(Math.round(v));
  }
}

export function formatMontant(n, devise = "FCFA") {
  return `${formatNombre(Math.round(Number(n) || 0), 0)} ${devise || "FCFA"}`;
}

/* ------------------------------------------------------------------ */
/* État par défaut + normalisation                                     */
/* ------------------------------------------------------------------ */

export function etatParDefaut() {
  return {
    version: 1,
    projet: { nom: "", client: "", lieu: "" },
    appareils: [],
    site: { ensoleillement: 5.5, rendement: 0.75 },
    stockage: { tension: 24, autonomie: 2, chimie: "plomb", batterieIndex: 1 },
    materiel: { panneauIndex: 1, regulateurType: "mppt" },
    cable: { courant: 20, longueur: 10, tension: 24, chuteMax: 3 },
    devis: {
      entreprise: "",
      contact: "",
      reference: genererReference(),
      date: aujourdhui(),
      validite: 30,
      devise: "FCFA",
      mainOeuvrePct: 15,
      inclureParafoudre: true,
      prix: {
        panneau: null,
        batterie: null,
        regulateur: null,
        onduleur: null,
        structurePanneau: 15000,
        disjoncteurPanneaux: 8000,
        disjoncteurBatterie: 12000,
        parafoudre: 25000,
        cableMetre: 1200,
        metresCable: 15,
        accessoires: 20000,
      },
    },
    etape: 1,
  };
}

// Fusionne un état importé/sauvegardé avec les valeurs par défaut.
export function normaliserEtat(brut) {
  const base = etatParDefaut();
  if (!brut || typeof brut !== "object") return base;

  const e = {
    ...base,
    projet: { ...base.projet, ...(brut.projet || {}) },
    site: { ...base.site, ...(brut.site || {}) },
    stockage: { ...base.stockage, ...(brut.stockage || {}) },
    materiel: { ...base.materiel, ...(brut.materiel || {}) },
    cable: { ...base.cable, ...(brut.cable || {}) },
    devis: { ...base.devis, ...(brut.devis || {}) },
  };

  e.devis.prix = { ...base.devis.prix };
  const prixImportes = (brut.devis && brut.devis.prix) || {};
  Object.keys(e.devis.prix).forEach((cle) => {
    const v = prixImportes[cle];
    if (v === undefined) return;
    if (v === null) {
      e.devis.prix[cle] = null;
      return;
    }
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0) e.devis.prix[cle] = n;
  });

  e.appareils = Array.isArray(brut.appareils)
    ? brut.appareils.map((a, i) => ({
        id: Number.isFinite(Number(a && a.id)) ? Number(a.id) : i + 1,
        nom: String((a && a.nom) || ""),
        puissance: Math.max(0, nombre(a && a.puissance, 0)),
        heures: borner(nombre(a && a.heures, 0), 0, 24),
        quantite: Math.max(1, Math.round(nombre(a && a.quantite, 1))),
      }))
    : [];

  const tension = nombre(e.stockage.tension, 24);
  e.stockage.tension = [12, 24, 48].includes(tension) ? tension : 24;
  e.stockage.chimie = e.stockage.chimie === "lithium" ? "lithium" : "plomb";
  e.stockage.autonomie = borner(nombre(e.stockage.autonomie, 2), 1, 10);

  e.materiel.regulateurType = e.materiel.regulateurType === "pwm" ? "pwm" : "mppt";
  e.materiel.panneauIndex = borner(
    Math.round(nombre(e.materiel.panneauIndex, 1)),
    0,
    CATALOGUE_PANNEAUX.length - 1
  );
  e.stockage.batterieIndex = borner(
    Math.round(nombre(e.stockage.batterieIndex, 0)),
    0,
    CATALOGUE_BATTERIES.length - 1
  );
  if (CATALOGUE_BATTERIES[e.stockage.batterieIndex].chimie !== e.stockage.chimie) {
    const idx = CATALOGUE_BATTERIES.findIndex((b) => b.chimie === e.stockage.chimie);
    e.stockage.batterieIndex = idx >= 0 ? idx : 0;
  }

  e.site.ensoleillement = borner(nombre(e.site.ensoleillement, 5.5), 1, 10);
  e.site.rendement = borner(nombre(e.site.rendement, 0.75), 0.3, 1);

  e.cable.courant = Math.max(0, nombre(e.cable.courant, 20));
  e.cable.longueur = Math.max(0, nombre(e.cable.longueur, 10));
  e.cable.tension = Math.max(1, nombre(e.cable.tension, 24));
  e.cable.chuteMax = borner(nombre(e.cable.chuteMax, 3), 0.1, 100);

  e.devis.validite = Math.max(1, Math.round(nombre(e.devis.validite, 30)));
  e.devis.mainOeuvrePct = borner(nombre(e.devis.mainOeuvrePct, 15), 0, 100);
  e.devis.inclureParafoudre = e.devis.inclureParafoudre !== false;
  e.devis.devise = String(e.devis.devise || "FCFA");
  e.devis.reference = String(e.devis.reference || base.devis.reference);
  e.devis.date = String(e.devis.date || base.devis.date);

  e.etape = borner(Math.round(nombre(brut.etape, 1)), 1, 4);

  return e;
}

/* ------------------------------------------------------------------ */
/* Calculs                                                             */
/* ------------------------------------------------------------------ */

export function choixCalibreDisjoncteur(courant) {
  return (
    CALIBRES_DISJONCTEUR.find((c) => c >= courant) ||
    CALIBRES_DISJONCTEUR[CALIBRES_DISJONCTEUR.length - 1]
  );
}

export function calculerDimensionnement(etat) {
  const appareils = etat.appareils || [];

  const energieJour = appareils.reduce(
    (s, a) => s + (a.puissance || 0) * (a.heures || 0) * (a.quantite || 0),
    0
  );
  const puissanceSimultanee = appareils.reduce(
    (s, a) => s + (a.puissance || 0) * (a.quantite || 0),
    0
  );

  const ensoleillement = Math.max(0, nombre(etat.site.ensoleillement, 0));
  const rendement = borner(nombre(etat.site.rendement, 0), 0, 1);
  const puissanceCrete =
    ensoleillement > 0 && rendement > 0 ? energieJour / (rendement * ensoleillement) : 0;

  const panneau = CATALOGUE_PANNEAUX[etat.materiel.panneauIndex] || CATALOGUE_PANNEAUX[0];
  const nbPanneaux =
    panneau.wc > 0
      ? Math.max(arrondiSup(puissanceCrete / panneau.wc), energieJour > 0 ? 1 : 0)
      : 0;
  const puissanceInstallee = nbPanneaux * panneau.wc;

  const tension = nombre(etat.stockage.tension, 24);
  const autonomie = nombre(etat.stockage.autonomie, 2);
  const chimie = etat.stockage.chimie === "lithium" ? "lithium" : "plomb";
  const profondeur = PROFONDEUR_DECHARGE[chimie] || 0.5;
  const batterie =
    CATALOGUE_BATTERIES[etat.stockage.batterieIndex] || CATALOGUE_BATTERIES[0];

  const capaciteRequiseAh =
    tension > 0 && profondeur > 0 ? (energieJour * autonomie) / (tension * profondeur) : 0;
  const nbSerie = Math.max(1, Math.round(tension / batterie.v));
  const nbParallele =
    batterie.ah > 0
      ? Math.max(arrondiSup(capaciteRequiseAh / batterie.ah), energieJour > 0 ? 1 : 0)
      : 0;
  const nbBatteriesTotal = nbSerie * nbParallele;
  const capaciteInstalleeAh = nbParallele * batterie.ah;

  const courantRegulateurTheorique =
    tension > 0 ? (puissanceInstallee / tension) * 1.25 : 0;
  const typeRegulateur = etat.materiel.regulateurType === "pwm" ? "pwm" : "mppt";
  const optionsRegulateur = CATALOGUE_REGULATEURS.filter(
    (r) => r.type === typeRegulateur
  ).sort((a, b) => a.calibre - b.calibre);
  const regulateurChoisi =
    optionsRegulateur.find((r) => r.calibre >= courantRegulateurTheorique) ||
    optionsRegulateur[optionsRegulateur.length - 1] ||
    null;
  const regulateurSature = !!(
    regulateurChoisi && courantRegulateurTheorique > regulateurChoisi.calibre
  );

  const puissanceOnduleurNecessaire = puissanceSimultanee * 1.25;
  const onduleursTries = CATALOGUE_ONDULEURS.slice().sort((a, b) => a.va - b.va);
  const onduleurChoisi =
    onduleursTries.find((o) => o.va >= puissanceOnduleurNecessaire) ||
    onduleursTries[onduleursTries.length - 1] ||
    null;
  const onduleurSature = !!(
    onduleurChoisi && puissanceOnduleurNecessaire > onduleurChoisi.va
  );

  const courantOnduleurTheorique =
    tension > 0 && onduleurChoisi ? (onduleurChoisi.va / tension) * 1.25 : 0;
  const calibreDisjPanneaux = choixCalibreDisjoncteur(courantRegulateurTheorique);
  const calibreDisjBatterie = choixCalibreDisjoncteur(courantOnduleurTheorique);

  const alertes = [];
  if (energieJour > 0 && (ensoleillement <= 0 || rendement <= 0)) {
    alertes.push({
      type: "warning",
      texte:
        "Renseigne un ensoleillement et un rendement supérieurs à zéro pour calculer la production solaire.",
    });
  }
  if (regulateurSature) {
    alertes.push({
      type: "danger",
      texte:
        "Le courant des panneaux dépasse le plus gros régulateur du catalogue. Réduis la puissance installée ou prévois plusieurs régulateurs.",
    });
  }
  if (onduleurSature) {
    alertes.push({
      type: "danger",
      texte:
        "La puissance simultanée dépasse le plus gros onduleur du catalogue. Répartis les charges ou prévois plusieurs onduleurs.",
    });
  }

  return {
    energieJour,
    puissanceSimultanee,
    ensoleillement,
    rendement,
    puissanceCrete,
    panneau,
    nbPanneaux,
    puissanceInstallee,
    tension,
    autonomie,
    chimie,
    profondeur,
    batterie,
    capaciteRequiseAh,
    nbSerie,
    nbParallele,
    nbBatteriesTotal,
    capaciteInstalleeAh,
    typeRegulateur,
    courantRegulateurTheorique,
    regulateurChoisi,
    regulateurSature,
    puissanceOnduleurNecessaire,
    onduleurChoisi,
    onduleurSature,
    courantOnduleurTheorique,
    calibreDisjPanneaux,
    calibreDisjBatterie,
    alertes,
  };
}

export function calculerCable(cable) {
  const courant = Math.max(0, nombre(cable.courant, 0));
  const longueur = Math.max(0, nombre(cable.longueur, 0));
  const tension = Math.max(1, nombre(cable.tension, 1));
  const chuteMax = borner(nombre(cable.chuteMax, 3), 0.1, 100);
  const chuteMaxV = (tension * chuteMax) / 100;

  const sectionMini = chuteMaxV > 0 ? (2 * 0.023 * longueur * courant) / chuteMaxV : 0;
  const section =
    SECTIONS_CABLE.find((s) => s >= sectionMini) ||
    SECTIONS_CABLE[SECTIONS_CABLE.length - 1];
  const chuteReelleV = section > 0 ? (2 * 0.023 * longueur * courant) / section : 0;
  const chuteReellePct = tension > 0 ? (chuteReelleV / tension) * 100 : 0;

  return {
    courant,
    longueur,
    tension,
    chuteMax,
    sectionMini,
    section,
    chuteReelleV,
    chuteReellePct,
    conforme: chuteReellePct <= chuteMax,
  };
}

/* ------------------------------------------------------------------ */
/* Devis                                                               */
/* ------------------------------------------------------------------ */

export function lignesDevis(etat, r) {
  if (!r || r.energieJour <= 0) return [];
  const d = etat.devis;
  const p = d.prix || {};

  const prixPanneau = p.panneau != null ? p.panneau : r.panneau.prix;
  const prixBatterie = p.batterie != null ? p.batterie : r.batterie.prix;
  const prixRegulateur =
    p.regulateur != null
      ? p.regulateur
      : r.regulateurChoisi
      ? r.regulateurChoisi.prix
      : 0;
  const prixOnduleur =
    p.onduleur != null ? p.onduleur : r.onduleurChoisi ? r.onduleurChoisi.prix : 0;

  const lignes = [
    {
      cle: "panneau",
      nom: `Panneaux solaires ${r.panneau.wc} Wc`,
      qte: r.nbPanneaux,
      pu: prixPanneau,
    },
    {
      cle: "structurePanneau",
      nom: "Structures de support (par panneau)",
      qte: r.nbPanneaux,
      pu: p.structurePanneau || 0,
    },
    {
      cle: "batterie",
      nom: `Batteries ${r.batterie.v} V / ${r.batterie.ah} Ah (${r.chimie})`,
      qte: r.nbBatteriesTotal,
      pu: prixBatterie,
    },
    {
      cle: "regulateur",
      nom: `Régulateur ${r.typeRegulateur.toUpperCase()} ${
        r.regulateurChoisi ? r.regulateurChoisi.calibre : ""
      } A`,
      qte: 1,
      pu: prixRegulateur,
    },
    {
      cle: "onduleur",
      nom: `Onduleur ${r.onduleurChoisi ? r.onduleurChoisi.va : ""} VA`,
      qte: 1,
      pu: prixOnduleur,
    },
    {
      cle: "disjoncteurPanneaux",
      nom: `Disjoncteur DC côté panneaux (${r.calibreDisjPanneaux} A)`,
      qte: 1,
      pu: p.disjoncteurPanneaux || 0,
    },
    {
      cle: "disjoncteurBatterie",
      nom: `Disjoncteur DC côté batterie/onduleur (${r.calibreDisjBatterie} A)`,
      qte: 1,
      pu: p.disjoncteurBatterie || 0,
    },
    {
      cle: "cableMetre",
      nom: "Câblage (estimation)",
      qte: p.metresCable || 0,
      pu: p.cableMetre || 0,
      qteModifiable: true,
    },
    {
      cle: "accessoires",
      nom: "Connecteurs et accessoires (forfait)",
      qte: 1,
      pu: p.accessoires || 0,
    },
  ];

  if (d.inclureParafoudre) {
    lignes.push({
      cle: "parafoudre",
      nom: "Parafoudre DC",
      qte: 1,
      pu: p.parafoudre || 0,
    });
  }

  return lignes;
}

export function totauxDevis(lignes, pctMainOeuvre) {
  const sousTotal = lignes.reduce((s, l) => s + (l.qte || 0) * (l.pu || 0), 0);
  const pct = borner(nombre(pctMainOeuvre, 0), 0, 100);
  const mainOeuvre = (sousTotal * pct) / 100;
  return { sousTotal, mainOeuvre, total: sousTotal + mainOeuvre, pct };
}

/* ------------------------------------------------------------------ */
/* Persistance locale                                                  */
/* ------------------------------------------------------------------ */

export function chargerLocal() {
  try {
    const brut = localStorage.getItem(CLE_STOCKAGE);
    return brut ? JSON.parse(brut) : null;
  } catch {
    return null;
  }
}

export function sauvegarderLocal(etat) {
  try {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(etat));
  } catch {
    /* stockage indisponible : on continue sans sauvegarde */
  }
}

/* ------------------------------------------------------------------ */
/* Multi-projets (stockage local)                                      */
/* ------------------------------------------------------------------ */

export const CLE_PROJETS = "elecburkina_dimzagre_projets_v1";

export function nouvelIdProjet() {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function nomProjet(etat, secours = "Projet sans nom") {
  const nom = etat && etat.projet && etat.projet.nom;
  return String(nom || "").trim() || secours;
}

export function creerProjet(etat, nom) {
  const etatNormalise = normaliserEtat(etat);
  return {
    id: nouvelIdProjet(),
    nom: String(nom || nomProjet(etatNormalise, "Nouveau projet")),
    modifie: Date.now(),
    etat: etatNormalise,
  };
}

// Charge la liste des projets. Migre automatiquement l'ancien projet unique
// (clé `elecburkina_dimzagre_v1`) vers la nouvelle structure.
export function chargerProjets() {
  let data = null;
  try {
    const brut = localStorage.getItem(CLE_PROJETS);
    if (brut) data = JSON.parse(brut);
  } catch {
    data = null;
  }

  if (data && Array.isArray(data.projets) && data.projets.length > 0) {
    const projets = data.projets
      .filter((p) => p && p.etat)
      .map((p) => ({
        id: String(p.id || nouvelIdProjet()),
        nom: String(p.nom || nomProjet(p.etat, "Projet")),
        modifie: Number(p.modifie) || Date.now(),
        etat: normaliserEtat(p.etat),
      }));
    if (projets.length > 0) {
      const actifId = projets.some((p) => p.id === data.actifId)
        ? data.actifId
        : projets[0].id;
      return { actifId, projets };
    }
  }

  const etat = normaliserEtat(chargerLocal());
  const projet = creerProjet(etat, nomProjet(etat, "Mon projet"));
  return { actifId: projet.id, projets: [projet] };
}

export function sauvegarderProjets(data) {
  try {
    localStorage.setItem(CLE_PROJETS, JSON.stringify(data));
  } catch {
    /* stockage indisponible : on continue sans sauvegarde */
  }
}
