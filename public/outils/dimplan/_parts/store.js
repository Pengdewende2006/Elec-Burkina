/* DimPlan — stockage local (IndexedDB, repli localStorage) */

const DB_NOM = "dimplan";
const DB_VERSION = 1;
const DELAI_IDB = 900;

/* Sur certains navigateurs (ou en file://), IndexedDB ne répond jamais.
   On abandonne après un court délai et on bascule sur localStorage. */
let idbIndisponible = false;

function ouvrirBase() {
  return new Promise((resolve, reject) => {
    if (idbIndisponible || !window.indexedDB) return reject(new Error("IndexedDB indisponible"));
    let termine = false;
    const minuterie = setTimeout(() => {
      if (termine) return;
      termine = true;
      idbIndisponible = true;
      reject(new Error("IndexedDB ne répond pas"));
    }, DELAI_IDB);
    try {
      const req = indexedDB.open(DB_NOM, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("sites")) db.createObjectStore("sites", { keyPath: "id" });
      };
      req.onsuccess = () => {
        if (termine) { req.result.close(); return; }
        termine = true;
        clearTimeout(minuterie);
        resolve(req.result);
      };
      req.onerror = () => {
        if (termine) return;
        termine = true;
        clearTimeout(minuterie);
        idbIndisponible = true;
        reject(req.error);
      };
    } catch (e) {
      termine = true;
      clearTimeout(minuterie);
      idbIndisponible = true;
      reject(e);
    }
  });
}

function lireLocal() {
  try {
    const brut = localStorage.getItem("dimplan-sites");
    return brut ? JSON.parse(brut) : [];
  } catch (e) {
    return [];
  }
}

function ecrireLocal(sites) {
  try {
    localStorage.setItem("dimplan-sites", JSON.stringify(sites));
    return true;
  } catch (e) {
    toast("Stockage plein : exportez puis allégez les photos");
    return false;
  }
}

const Store = {
  async tous() {
    try {
      const db = await ouvrirBase();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction("sites", "readonly");
        const req = tx.objectStore("sites").getAll();
        req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.modifie || "").localeCompare(a.modifie || "")));
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return lireLocal();
    }
  },

  async enregistrer(site) {
    site.modifie = new Date().toISOString();
    try {
      const db = await ouvrirBase();
      await new Promise((resolve, reject) => {
        const tx = db.transaction("sites", "readwrite");
        tx.objectStore("sites").put(site);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      const sites = lireLocal();
      const i = sites.findIndex((s) => s.id === site.id);
      if (i >= 0) sites[i] = site; else sites.push(site);
      ecrireLocal(sites);
    }
    return site;
  },

  async supprimer(id) {
    try {
      const db = await ouvrirBase();
      await new Promise((resolve, reject) => {
        const tx = db.transaction("sites", "readwrite");
        tx.objectStore("sites").delete(id);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      const sites = lireLocal().filter((s) => s.id !== id);
      ecrireLocal(sites);
    }
  },
};

function creerSite(nom, client, quartier, tel) {
  const maintenant = new Date().toISOString();
  return {
    id: "s" + Date.now(),
    nom: nom || "Installation sans nom",
    client: client || "",
    quartier: quartier || "",
    tel: tel || "",
    cree: maintenant,
    modifie: maintenant,
    plan: { photo: null, rotation: 0, zoom: 1, echelle: { horizontale: null, verticale: null }, cotes: [] },
    tableau: { modele: "13x2", rangees: 2, largeur: 13, modules: [], pos: { x: 72, y: 55 } },
    circuits: [],
    boites: [],
    points: [],
    liaisons: [],
    interventions: [],
  };
}

/* État de travail */
let siteCourant = null;

async function persister() {
  if (!siteCourant) return;
  await Store.enregistrer(siteCourant);
}

function exporterSite(site) {
  const nom = (site.nom || "installation").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const blob = new Blob([JSON.stringify(site, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nom + ".dimplan.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
