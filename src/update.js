import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

// Dépôt public qui héberge les APK (GitHub Releases)
const REPO = "Pengdewende2006/Elec-Burkina";

// Document Firestore lu par tous les téléphones :
//   appConfig/version = { latestVersionCode, latestVersionName, apkUrl, notes, mandatory }
const VERSION_DOC = doc(db, "appConfig", "version");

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
 * Renvoie les informations de mise à jour si une version plus récente
 * est publiée, sinon null. Ne fait rien sur le web.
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
  const asset = (rel.assets || []).find((a) => a.name.endsWith(".apk"));
  if (!match || !asset) throw new Error("Release inattendue");

  return {
    latestVersionCode: Number(match[1]),
    latestVersionName: rel.tag_name.replace(/^v/, ""),
    apkUrl: asset.browser_download_url,
    notes: rel.name || "",
    mandatory: false,
  };
}

/**
 * Publie une version : tous les téléphones dont le versionCode est
 * inférieur verront la proposition de mise à jour.
 */
export async function publishVersion(release) {
  await setDoc(VERSION_DOC, {
    latestVersionCode: Number(release.latestVersionCode),
    latestVersionName: String(release.latestVersionName),
    apkUrl: String(release.apkUrl),
    notes: String(release.notes || ""),
    mandatory: Boolean(release.mandatory),
    publishedAt: serverTimestamp(),
  });
}
