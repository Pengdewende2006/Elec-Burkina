import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { CapacitorUpdater } from "@capgo/capacitor-updater";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

// Dépôt public qui héberge les APK (GitHub Releases)
const REPO = "Pengdewende2006/Elec-Burkina";

// Document Firestore lu par tous les téléphones :
//   appConfig/version = {
//     latestVersionCode, latestVersionName, apkUrl, notes, mandatory,
//     bundleVersion, bundleUrl, minNativeCode
//   }
const VERSION_DOC = doc(db, "appConfig", "version");

// Version du paquet web actuellement exécuté (mémorisée après une
// mise à jour à chaud). Lue avant que le plugin ne soit sollicité.
const OTA_KEY = "eb_ota_version";

// Dernière erreur rencontrée pendant une mise à jour à chaud (affichée
// dans l'espace administrateur pour faciliter le diagnostic). Stockée avec
// sa date pour ne plus afficher une vieille erreur déjà résolue.
const OTA_ERREUR_KEY = "eb_ota_erreur";

const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Version de paquet web active (ex. « 1.0.58 » -> 58).
function versionPaquet(bundle) {
  const match = /(\d+)$/.exec(String(bundle?.version || ""));
  return match ? Number(match[1]) : 0;
}

// Première APK qui embarque le module de mise à jour à chaud. En dessous,
// il faut encore passer par une installation manuelle.
export const PREMIERE_VERSION_OTA = 55;

// Première APK dont le code web transmet la somme de contrôle SHA-256
// exigée par le module. En dessous, le téléchargement à chaud échoue :
// ces téléphones doivent installer une APK (invitation dans l'application).
export const PREMIERE_VERSION_CHECKSUM = 60;

/**
 * Vrai si cette version native sait appliquer les paquets web à chaud.
 */
export function otaSupporte(codeNatif) {
  return (
    Capacitor.isNativePlatform() &&
    Number(codeNatif) >= PREMIERE_VERSION_OTA
  );
}

/**
 * À appeler au démarrage de l'application native. Permet au plugin de
 * valider le paquet courant : si le nouveau paquet plante, il est annulé
 * automatiquement au prochain lancement (retour à la version précédente).
 */
export function notifyAppReady() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    CapacitorUpdater.notifyAppReady().catch(() => {});
  } catch (e) {
    // Le plugin n'est pas présent (ancienne APK) : rien à faire.
  }
}


/**
 * Version installée sur l'appareil (uniquement sur mobile).
 * `build` correspond au versionCode Android.
 */
export async function getInstalledVersion() {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const info = await App.getInfo();
    const code = parseInt(info.build, 10);
    return {
      code: Number.isFinite(code) ? code : 0,
      name: info.version || "",
    };
  } catch (e) {
    console.log("getInstalledVersion:", e);
    return null;
  }
}

/**
 * Renvoie les informations de mise à jour APK si une version native plus
 * récente est publiée, sinon null. Ne fait rien sur le web.
 */
export async function checkForUpdate() {
  const installed = await getInstalledVersion();
  if (!installed) return null;

  try {
    const snap = await getDoc(VERSION_DOC);
    if (!snap.exists()) return null;

    const data = snap.data();
    const latest = Number(data.latestVersionCode) || 0;
    if (!latest || latest <= installed.code) return null;

    // Si le même numéro de version a déjà été appliqué via la mise à jour
    // à chaud, inutile de proposer une APK : l'app tourne déjà sur le
    // dernier contenu. Idem pour tous les téléphones qui possèdent le
    // module : les changements d'interface passent par lui, on ne les
    // dérange plus avec une installation.
    const minimum = Number(data.minNativeCode) || 0;
    const nativeRequise = minimum > installed.code;
    const ota = Number(localStorage.getItem(OTA_KEY)) || 0;
    const paquetWeb = !!data.bundleUrl && !!Number(data.bundleVersion);
    if (
      !nativeRequise &&
      (ota >= latest || (otaSupporte(installed.code) && paquetWeb))
    ) {
      return null;
    }

    return { ...data, installed };
  } catch (e) {
    console.log("checkForUpdate:", e);
    return null;
  }
}

/**
 * Ouvre le lien de téléchargement de l'APK dans le navigateur du téléphone.
 */
export async function openUpdate(apkUrl) {
  if (!apkUrl) return;
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url: apkUrl });
  } else {
    window.open(apkUrl, "_blank", "noopener");
  }
}

/**
 * Vérifie si un paquet web plus récent est publié et, le cas échéant, le
 * télécharge puis recharge l'application immédiatement.
 *
 * `onProgress` reçoit un pourcentage (0-100) pendant le téléchargement.
 * Renvoie `null` s'il n'y a rien à faire (web, pas de réseau, déjà à jour).
 *
 * Seules les modifications de l'interface / de la logique (fichiers web)
 * passent par ce canal. Un changement natif (nouveau plugin, permission)
 * nécessite toujours une nouvelle APK.
 */
export async function checkBundleUpdate(onProgress) {
  if (!Capacitor.isNativePlatform()) return null;

  let data;
  try {
    const snap = await getDoc(VERSION_DOC);
    if (!snap.exists()) return null;
    data = snap.data();
  } catch (e) {
    console.log("checkBundleUpdate:", e);
    return null;
  }

  const cible = Number(data.bundleVersion) || 0;
  if (!data.bundleUrl || !cible) return null;

  // Le module natif exige l'empreinte SHA-256 du paquet : sans elle, il
  // refuse le téléchargement (« Checksum required »). L'empreinte est
  // calculée par le workflow et recopiée par « Publier cette version ».
  const checksum = String(data.bundleChecksum || "").toLowerCase();

  const installed = await getInstalledVersion();
  const codeNatif = installed?.code || 0;

  // Cette version exige une nouvelle APK : on laisse la fenêtre habituelle.
  const minimum = Number(data.minNativeCode) || 0;
  if (minimum && codeNatif < minimum) return null;

  // Contenu réellement actif : le paquet installé par Capgo prime sur la
  // valeur mémorisée (utile si Android est revenu à la version précédente
  // après un plantage).
  let actuelle = Math.max(Number(localStorage.getItem(OTA_KEY)) || 0, codeNatif);
  try {
    const enCours = (await CapacitorUpdater.current()).bundle;
    actuelle = Math.max(actuelle, versionPaquet(enCours));
  } catch (e) {
    // Plugin indisponible : on garde la valeur mémorisée.
  }
  if (cible <= actuelle) {
    // Le téléphone exécute déjà le dernier contenu : une éventuelle erreur
    // précédente n'a plus lieu d'être affichée.
    effacerErreurOta();
    return null;
  }

  if (!/^[a-f0-9]{64}$/.test(checksum)) {
    enregistrerErreurOta(
      "Cette version n'a pas de somme de contrôle SHA-256 publiée. Republie-la depuis l'application 1.0.60 ou plus récente."
    );
    return null;
  }

  let listener = null;
  try {
    listener = await CapacitorUpdater.addListener("updaterEvent", (event) => {
      if (event?.type === "download") {
        const pct = Number(event.data?.percent);
        if (Number.isFinite(pct)) {
          onProgress?.(Math.max(1, Math.min(99, Math.round(pct))));
        }
      }
    });
  } catch (e) {
    // Pas de progression disponible : la mise à jour continue quand même.
  }

  // GitHub peut renvoyer une erreur passagère juste après la publication
  // d'une release (propagation du CDN, réseau mobile instable). On réessaie
  // trois fois avant d'abandonner et d'afficher l'APK.
  const ESSAIS = 3;
  try {
    for (let essai = 1; essai <= ESSAIS; essai += 1) {
      try {
        const bundle = await CapacitorUpdater.download({
          url: String(data.bundleUrl),
          version: `1.0.${cible}`,
          checksum,
        });
        onProgress?.(100);
        // Mémorisé avant `set` : `set` détruit le contexte JavaScript.
        localStorage.setItem(OTA_KEY, String(cible));
        effacerErreurOta();
        // `set` active le paquet et relance l'interface immédiatement.
        await CapacitorUpdater.set({ id: bundle.id });
        return bundle;
      } catch (e) {
        console.log(`checkBundleUpdate (essai ${essai}/${ESSAIS}):`, e);
        if (essai === ESSAIS) {
          const message =
            e?.message ||
            e?.errorMessage ||
            "Téléchargement du paquet impossible";
          enregistrerErreurOta(`${message} (${ESSAIS} tentatives)`);
          return null;
        }
        // Laisse passer un court instant avant de relancer le téléchargement.
        await attendre(essai * 2000);
      }
    }
    return null;
  } finally {
    try {
      await listener?.remove();
    } catch (e) {
      // ignore
    }
  }
}

function enregistrerErreurOta(message) {
  try {
    localStorage.setItem(
      OTA_ERREUR_KEY,
      JSON.stringify({ message: String(message).slice(0, 300), at: Date.now() })
    );
  } catch (e) {
    // localStorage indisponible : rien à faire.
  }
}

function effacerErreurOta() {
  try {
    localStorage.removeItem(OTA_ERREUR_KEY);
  } catch (e) {
    // localStorage indisponible : rien à faire.
  }
}

/**
 * Rassemble tout ce qui permet de comprendre l'état des mises à jour sur
 * un téléphone : version native, paquet web actif, version publiée et
 * dernière erreur rencontrée. Affiché dans l'espace administrateur.
 */
export async function diagnosticMiseAJour() {
  const native = await getInstalledVersion();

  let bundle = null;
  let plugin = "";
  let moduleAbsent = false;
  if (Capacitor.isNativePlatform()) {
    try {
      bundle = (await CapacitorUpdater.current()).bundle;
    } catch (e) {
      moduleAbsent = true;
    }
    try {
      plugin = (await CapacitorUpdater.getPluginVersion()).version || "";
    } catch (e) {
      // Version du plugin inconnue : sans conséquence.
    }
  }

  let publie = null;
  try {
    const snap = await getDoc(VERSION_DOC);
    if (snap.exists()) publie = snap.data();
  } catch (e) {
    // Lecture publique : en cas d'échec réseau, on affiche l'état local.
  }

  let derniereErreur = "";
  let derniereErreurAt = 0;
  try {
    const brut = localStorage.getItem(OTA_ERREUR_KEY) || "";
    if (brut) {
      try {
        const objet = JSON.parse(brut);
        derniereErreur = String(objet?.message || "");
        derniereErreurAt = Number(objet?.at) || 0;
      } catch (e) {
        // Ancien format : texte brut.
        derniereErreur = brut;
      }
    }
  } catch (e) {
    // localStorage indisponible.
  }

  const actuelle = Math.max(
    versionPaquet(bundle),
    Number(localStorage.getItem(OTA_KEY)) || 0,
    native?.code || 0
  );
  const cible = Number(publie?.bundleVersion) || 0;
  const enRetard = cible > actuelle;

  // Une erreur datant d'une tentative déjà dépassée n'a plus d'intérêt :
  // on ne la montre que si le téléphone n'a pas encore le dernier contenu.
  if (!enRetard) {
    derniereErreur = "";
    derniereErreurAt = 0;
  }

  return {
    native,
    bundle,
    plugin,
    moduleAbsent,
    publie,
    actuelle,
    cible,
    enRetard,
    checksumPublie: String(publie?.bundleChecksum || ""),
    otaSupporte: otaSupporte(native?.code),
    derniereErreur,
    derniereErreurAt,
  };
}

/**
 * Lit la dernière release publiée sur GitHub.
 * Utilisé par l'administrateur pour publier une mise à jour en un clic.
 */
export async function fetchLatestRelease() {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error("GitHub " + res.status);

  const rel = await res.json();
  const match = /^v?1\.0\.(\d+)$/.exec(rel.tag_name || "");
  const assets = rel.assets || [];
  const asset = assets.find((a) => a.name.endsWith(".apk"));
  const bundle = assets.find((a) => a.name === "www.zip");
  if (!match || !asset) throw new Error("Release inattendue");
  if (!bundle) {
    throw new Error(
      "Le paquet web (www.zip) n'est pas encore attaché à la release. Réessayez dans une minute."
    );
  }

  // Le workflow inscrit l'empreinte du paquet dans les notes de release
  // (« SHA256: … »). Le module de mise à jour l'exige pour télécharger.
  const empreinte = /sha-?256\s*[:=]\s*([a-f0-9]{64})/i.exec(
    `${rel.body || ""}\n${rel.name || ""}`
  );

  return {
    latestVersionCode: Number(match[1]),
    latestVersionName: rel.tag_name.replace(/^v/, ""),
    apkUrl: asset.browser_download_url,
    bundleUrl: bundle.browser_download_url,
    bundleChecksum: empreinte ? empreinte[1].toLowerCase() : "",
    notes: rel.name || "",
    mandatory: false,
  };
}

/**
 * Publie une version :
 * - toutes les téléphones dont le versionCode est inférieur verront la
 *   proposition d'APK (indispensable pour les changements natifs) ;
 * - les téléphones disposant déjà du module de mise à jour à chaud
 *   téléchargent le paquet web et se mettent à jour sans installation.
 */
export async function publishVersion(release) {
  // Une APK antérieure à 1.0.60 ne sait pas transmettre la somme de
  // contrôle : même si le paquet web est publié, son téléchargement
  // échouera. On impose donc cette version native minimale à chaque
  // publication, pour que ces téléphones reçoivent l'invitation APK.
  const minimum = Math.max(
    Number(release.minNativeCode) || 0,
    PREMIERE_VERSION_CHECKSUM
  );

  await setDoc(VERSION_DOC, {
    latestVersionCode: Number(release.latestVersionCode),
    latestVersionName: String(release.latestVersionName),
    apkUrl: String(release.apkUrl),
    notes: String(release.notes || ""),
    mandatory: Boolean(release.mandatory),
    bundleVersion: Number(release.latestVersionCode),
    bundleUrl: String(release.bundleUrl || ""),
    bundleChecksum: String(release.bundleChecksum || "").toLowerCase(),
    minNativeCode: minimum,
    publishedAt: serverTimestamp(),
  });
}
