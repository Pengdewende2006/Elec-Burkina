import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { doc, setDoc, getDoc, arrayUnion } from "firebase/firestore";
import { auth, db } from "./firebase";

// Domaine de production : nécessaire car dans l'APK l'app tourne en local
// (http://localhost) et un chemin relatif n'atteindrait pas Vercel.
export const API_BASE = "https://elec-burkina.vercel.app";

let started = false;

/**
 * Enregistre l'appareil auprès de FCM et sauvegarde son token dans
 * users/{uid}.fcmTokens. Ne fait rien sur le web (le web a son propre flux).
 *
 * @param {string} userId uid Firebase de l'utilisateur connecté
 * @param {(data:object)=>{}} onOpen   appelé au tap sur une notification
 * @param {(n:{title:string,body:string})=>{}} onForeground appelé si l'app est ouverte
 */
export async function initPush(userId, onOpen, onForeground) {
  if (!Capacitor.isNativePlatform() || !userId || started) return;
  started = true;

  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === "prompt") {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== "granted") {
      // L'utilisateur a refusé : on pourra redemander au prochain lancement.
      started = false;
      return;
    }

    await PushNotifications.createChannel({
      id: "default",
      name: "Notifications",
      description: "Messages, validations de profil et nouveautés",
      importance: 5,
      visibility: 1,
      vibration: true,
    });

    await PushNotifications.removeAllListeners();

    await PushNotifications.addListener("registration", async ({ value }) => {
      try {
        const userRef = doc(db, "users", userId);
        // Le profil peut ne pas encore exister juste après une inscription :
        // les règles Firestore n'autorisent la création que par le formulaire.
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          console.log("Profil absent : token enregistré au prochain lancement");
          return;
        }
        await setDoc(
          userRef,
          { fcmTokens: arrayUnion(value) },
          { merge: true }
        );
      } catch (e) {
        console.log("Sauvegarde du token impossible:", e);
      }
    });

    await PushNotifications.addListener("registrationError", (e) => {
      console.log("Erreur d'enregistrement push:", e);
    });

    // Tap sur une notification (app en arrière-plan ou fermée)
    await PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
      const data = action?.notification?.data || {};
      if (onOpen) onOpen(data);
    });

    // Notification reçue alors que l'app est au premier plan :
    // Android n'affiche rien automatiquement, on prévient l'UI.
    await PushNotifications.addListener("pushNotificationReceived", (n) => {
      const title = n?.title || n?.data?.title || "ElecBurkina";
      const body = n?.body || n?.data?.body || "";
      if (onForeground) onForeground({ title, body });
    });

    await PushNotifications.register();
  } catch (e) {
    started = false;
    console.log("initPush:", e);
  }
}

/**
 * Demande au serveur d'envoyer une notification à un autre utilisateur.
 * `type` précise la nature de l'événement (message, approval, comment…).
 * Échoue silencieusement : ne doit jamais casser l'action en cours.
 */
export async function notifyUser({ toUid, type = "message", title, body, data = {} }) {
  try {
    const current = auth.currentUser;
    if (!current || !toUid || toUid === current.uid) return;

    const token = await current.getIdToken();
    const res = await fetch(`${API_BASE}/api/notify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ toUid, type, title, body, data }),
    });
    if (!res.ok) console.log("notify:", res.status, await res.text());
  } catch (e) {
    console.log("notifyUser:", e);
  }
}

/**
 * Envoie une notification à tous les membres (publication, mission,
 * nouvelle version de l'application…). Le serveur vérifie les droits.
 */
export async function notifyAll({ type, title, body, data = {} }) {
  try {
    const current = auth.currentUser;
    if (!current || !type || !title) return;

    const token = await current.getIdToken();
    const res = await fetch(`${API_BASE}/api/notify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ audience: "all", type, title, body, data }),
    });
    if (!res.ok) console.log("notifyAll:", res.status, await res.text());
  } catch (e) {
    console.log("notifyAll:", e);
  }
}
