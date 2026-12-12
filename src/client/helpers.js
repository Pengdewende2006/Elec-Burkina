// Coordonnées approximatives des villes du Burkina Faso.
// Elles servent uniquement à placer les électriciens sur la carte quand ils
// n'ont pas partagé leur position GPS exacte.
export const VILLES = {
  ouagadougou: { lat: 12.3714, lng: -1.5197 },
  bobo: { lat: 11.1771, lng: -4.2979 },
  "bobo-dioulasso": { lat: 11.1771, lng: -4.2979 },
  koudougou: { lat: 12.2526, lng: -2.3627 },
  koupela: { lat: 12.1786, lng: -0.3547 },
  zorgho: { lat: 12.2483, lng: -0.6156 },
  ouahigouya: { lat: 13.5833, lng: -2.4167 },
  banfora: { lat: 10.6333, lng: -4.7667 },
  kaya: { lat: 13.0917, lng: -1.0844 },
  dedougou: { lat: 12.4667, lng: -3.4667 },
  "fada n'gourma": { lat: 12.0616, lng: 0.3572 },
  fada: { lat: 12.0616, lng: 0.3572 },
  tenkodogo: { lat: 11.7833, lng: -0.3667 },
  dori: { lat: 14.0333, lng: -0.0333 },
  gaoua: { lat: 10.3333, lng: -3.1833 },
  ziniare: { lat: 12.5833, lng: -1.3 },
  manga: { lat: 11.6667, lng: -1.0667 },
  reo: { lat: 12.3167, lng: -2.4667 },
  yako: { lat: 12.9667, lng: -2.2667 },
  kombissiri: { lat: 12.0667, lng: -1.3333 },
  po: { lat: 11.1667, lng: -1.15 },
  leo: { lat: 11.1, lng: -2.1 },
  djibo: { lat: 14.1, lng: -1.6333 },
  kongoussi: { lat: 13.3167, lng: -1.5333 },
  orodara: { lat: 10.9833, lng: -4.9333 },
  bounde: { lat: 11.5, lng: -3.5167 },
  boromo: { lat: 11.75, lng: -2.9333 },
  nouna: { lat: 12.7333, lng: -3.8667 },
  tougan: { lat: 13.0667, lng: -3.0667 },
  solenzo: { lat: 12.1833, lng: -4.0833 },
  diapaga: { lat: 12.0667, lng: 1.7833 },
  pama: { lat: 11.25, lng: 0.7 },
  garango: { lat: 11.8, lng: -0.55 },
  batie: { lat: 9.8833, lng: -2.9167 },
  dano: { lat: 11.15, lng: -3.0667 },
  diebougou: { lat: 10.9667, lng: -3.25 },
  sapouy: { lat: 11.55, lng: -1.5333 },
  boulsa: { lat: 12.65, lng: -0.5667 },
  bogande: { lat: 12.9833, lng: -0.15 },
  sebba: { lat: 13.4333, lng: 0.5333 },
  "gorom-gorom": { lat: 14.45, lng: -0.2333 },
};

export const VILLES_NOMS = [
  "Ouagadougou",
  "Bobo-Dioulasso",
  "Koudougou",
  "Koupéla",
  "Zorgho",
  "Ouahigouya",
  "Banfora",
  "Kaya",
  "Dédougou",
  "Fada N'Gourma",
  "Tenkodogo",
  "Dori",
  "Gaoua",
  "Ziniaré",
  "Manga",
  "Réo",
  "Yako",
  "Kombissiri",
  "Pô",
  "Léo",
  "Djibo",
  "Kongoussi",
  "Orodara",
  "Houndé",
  "Boromo",
  "Nouna",
  "Tougan",
  "Solenzo",
  "Diapaga",
  "Pama",
  "Garango",
  "Batié",
  "Dano",
  "Diébougou",
  "Sapouy",
  "Boulsa",
  "Bogandé",
  "Sebba",
  "Gorom-Gorom",
];

export function normaliserVille(ville = "") {
  return String(ville)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9' -]/g, "")
    .replace(/\s+/g, " ");
}

/** Spécialités proposées à l'inscription et à la régularisation des profils. */
export const SPECIALITES = [
  "Électricité générale",
  "Installation bâtiment",
  "Dépannage",
  "Tableaux électriques",
  "Solaire et batteries",
  "Froid et climatisation",
  "Éclairage et domotique",
  "Maintenance industrielle",
  "Réseaux et câblage",
  "Groupes électrogènes",
  "Vidéosurveillance",
];

/** Renvoie le nom officiel de la ville, ou "" si la saisie n'est pas reconnue. */
export function villeCanonique(ville = "") {
  const cle = normaliserVille(ville);
  if (!cle) return "";
  return VILLES_NOMS.find((v) => normaliserVille(v) === cle) || "";
}

/** Renvoie le nom officiel de la spécialité, ou "" si inconnue. */
export function specialiteCanonique(specialite = "") {
  const cle = normaliserVille(specialite);
  if (!cle) return "";
  return SPECIALITES.find((s) => normaliserVille(s) === cle) || "";
}

export function villeConnue(ville = "") {
  const cle = normaliserVille(ville);
  if (!cle) return null;
  if (VILLES[cle]) return cle;
  // Tolérance : « Ouaga », « Bobo »…
  const trouve = Object.keys(VILLES).find(
    (k) => k.startsWith(cle) || cle.startsWith(k)
  );
  return trouve || null;
}

export function coordonneesVille(ville = "") {
  const cle = villeConnue(ville);
  return cle ? VILLES[cle] : null;
}

/** Petit décalage stable pour que deux membres d'une même ville ne se superposent pas. */
function decalage(seed = "") {
  let h = 0;
  for (let i = 0; i < String(seed).length; i += 1) {
    h = (h * 31 + String(seed).charCodeAt(i)) | 0;
  }
  return {
    lat: ((Math.abs(h) % 1000) / 1000 - 0.5) * 0.045,
    lng: ((Math.abs(h >> 3) % 1000) / 1000 - 0.5) * 0.045,
  };
}

/**
 * Position exploitable d'un membre :
 * 1. sa position GPS partagée ;
 * 2. sinon, le centre de sa ville avec un léger décalage.
 */
export function positionDe(membre) {
  const p = membre?.position;
  if (p && Number.isFinite(p.lat) && Number.isFinite(p.lng)) {
    return { lat: p.lat, lng: p.lng, exact: true };
  }
  const centre = coordonneesVille(membre?.ville);
  if (!centre) return null;
  const d = decalage(membre?.id || membre?.uid || membre?.name || "");
  return { lat: centre.lat + d.lat, lng: centre.lng + d.lng, exact: false };
}

const MS_MINUTE = 60 * 1000;

export function toDateSafe(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  if (typeof value === "object" && value.seconds) {
    return new Date(value.seconds * 1000);
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Un membre est « en ligne » s'il a donné signe de vie récemment.
 * On exige un `lastSeen` récent : un ancien `online: true` resté bloqué
 * (applications précédentes) ne doit plus compter comme présent.
 */
export function estEnLigne(membre, seuilMinutes = 8) {
  if (!membre) return false;
  if (membre.demoEnLigne) return true;
  if (membre.online === false) return false;
  const vu = toDateSafe(membre.lastSeen);
  if (!vu) return false;
  return Date.now() - vu.getTime() < seuilMinutes * MS_MINUTE;
}

/** Date locale au format AAAA-MM-JJ (utilisée pour les statistiques). */
export function jourISO(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const jour = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mois}-${jour}`;
}

export function disponiblePourIntervention(membre) {
  return (
    estEnLigne(membre) &&
    membre?.role !== "client" &&
    membre?.disponible !== false
  );
}

/** Distance à vol d'oiseau, en kilomètres. */
export function distanceKm(a, b) {
  if (!a || !b) return null;
  const R = 6371;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const lat1 = rad(a.lat);
  const lat2 = rad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(km) {
  if (km == null || !Number.isFinite(km)) return "";
  if (km < 1) return `${Math.max(50, Math.round(km * 1000))} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

/**
 * Affiche un montant en francs CFA (séparateur d'espace).
 * Renvoie une chaîne vide si le montant est absent ou nul.
 */
export function formatFCFA(montant) {
  const valeur = Number(montant);
  if (!Number.isFinite(valeur) || valeur <= 0) return "";
  return `${valeur.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ")} FCFA`;
}

/**
 * Numéro au format international (utilisé par WhatsApp). Les numéros
 * burkinabè saisis à 8 chiffres sont préfixés par l'indicatif 226.
 */
export function telephoneInternational(telephone = "") {
  let chiffres = String(telephone).replace(/\D/g, "");
  if (!chiffres) return "";
  // « 00226… » (préfixe international) → « 226… ».
  if (chiffres.startsWith("00")) chiffres = chiffres.slice(2);
  if (chiffres.startsWith("226") && chiffres.length >= 11) return chiffres;
  if (chiffres.length === 8) return `226${chiffres}`;
  return chiffres.length >= 8 ? chiffres : "";
}

/**
 * Lien « wa.me » pour ouvrir une discussion WhatsApp, avec un message
 * pré-rempli facultatif.
 */
export function lienWhatsApp(telephone, texte = "") {
  const numero = telephoneInternational(telephone);
  if (!numero) return "";
  const message = texte ? `?text=${encodeURIComponent(texte)}` : "";
  return `https://wa.me/${numero}${message}`;
}

/**
 * Classe les électriciens pour un client : mêmes ville d'abord, puis les
 * disponibles en ligne, les vérifiés et enfin la distance.
 */
export function trierProches(electriciens, profil) {
  const moi = positionDe(profil);
  return [...electriciens]
    .map((e) => {
      const position = positionDe(e);
      return {
        ...e,
        _position: position,
        _distance: distanceKm(moi, position),
        _enLigne: estEnLigne(e),
        _disponible: disponiblePourIntervention(e),
      };
    })
    .sort((a, b) => {
      const memeVilleA =
        normaliserVille(a.ville) === normaliserVille(profil?.ville) ? 0 : 1;
      const memeVilleB =
        normaliserVille(b.ville) === normaliserVille(profil?.ville) ? 0 : 1;
      if (memeVilleA !== memeVilleB) return memeVilleA - memeVilleB;
      if (a._disponible !== b._disponible) return a._disponible ? -1 : 1;
      if (a._enLigne !== b._enLigne) return a._enLigne ? -1 : 1;
      if (!!a.verified !== !!b.verified) return a.verified ? -1 : 1;
      if (a._distance != null && b._distance != null) {
        return a._distance - b._distance;
      }
      return (a.name || "").localeCompare(b.name || "", "fr");
    });
}

export const STATUTS_DEMANDE = {
  ouverte: { label: "Ouverte", tone: "accent" },
  acceptee: { label: "Acceptée", tone: "info" },
  terminee: { label: "Terminée", tone: "success" },
  annulee: { label: "Annulée", tone: "neutral" },
};

export const TYPES_DEMANDE = {
  depannage: {
    label: "Dépannage",
    description: "Une panne, un court-circuit, plus de courant…",
    icon: "zap",
    tone: "danger",
  },
  installation: {
    label: "Installation",
    description: "Tableau, prises, éclairage, solaire, chantier neuf…",
    icon: "wrench",
    tone: "info",
  },
};

/* ------------------------------------------------------------------ */
/* Litiges liés à une intervention                                     */
/* ------------------------------------------------------------------ */

/** Délai pendant lequel un litige peut être ouvert après la clôture. */
export const LITIGE_DELAI_JOURS = 7;

/** Motifs proposés au client et à l'électricien. */
export const MOTIFS_LITIGE = [
  { id: "travail_non_conforme", label: "Travail non conforme" },
  { id: "paiement_refuse", label: "Paiement refusé" },
  { id: "absence", label: "Absence ou retard" },
  { id: "autre", label: "Autre" },
];

/** Libellés et couleurs des états d'un litige. */
export const LITIGE_STATUTS = {
  ouvert: { label: "Litige ouvert", tone: "danger" },
  en_examen: { label: "En examen", tone: "accent" },
  resolu: { label: "Litige résolu", tone: "success" },
  rejete: { label: "Litige rejeté", tone: "neutral" },
};

export function libelleMotifLitige(id = "") {
  return MOTIFS_LITIGE.find((m) => m.id === id)?.label || "Litige";
}

/** Un litige est actif tant qu'il est ouvert ou en cours d'examen. */
export function litigeActif(demande) {
  return ["ouvert", "en_examen"].includes(demande?.litigeStatut);
}

/** Le litige peut être ouvert / rouvert dans le délai autorisé. */
export function litigePossible(demande) {
  if (!demande) return false;
  if (!["terminee", "annulee"].includes(demande.statut)) return false;
  if (litigeActif(demande)) return false;
  const date = toDateSafe(demande.updatedAt);
  if (!date) return false;
  return (
    Date.now() - date.getTime() <=
    LITIGE_DELAI_JOURS * 24 * 60 * 60 * 1000
  );
}
