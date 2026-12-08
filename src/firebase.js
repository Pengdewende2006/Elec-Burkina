import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup
} from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager
} from "firebase/firestore";
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { Capacitor } from "@capacitor/core";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";

const firebaseConfig = {
  apiKey: "AIzaSyC5IouPvaXLOosuJkRae8QdR-BS1UcfMZI",
  authDomain: "elec-burkina.firebaseapp.com",
  projectId: "elec-burkina",
  storageBucket: "elec-burkina.firebasestorage.app",
  messagingSenderId: "587732091655",
  appId: "1:587732091655:web:1004949709e04505d13ba2",
  measurementId: "G-8PVLNYX91B"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();

/**
 * Firestore avec cache persistant local.
 *
 * Permet de consulter le fil, les profils et les conversations même sans
 * réseau, et de mettre en file les écritures (likes, commentaires, messages)
 * qui partent automatiquement au retour de la connexion.
 *
 * Le try/catch couvre le rechargement à chaud en développement : Firestore
 * refuse une double initialisation sur la même instance.
 */
let firestore;
try {
  firestore = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentSingleTabManager()
    })
  });
} catch (e) {
  firestore = getFirestore(app);
}
export const db = firestore;

let messaging = null;
try {
  messaging = getMessaging(app);
} catch (e) {
  console.log("Messaging non supporté");
}
export { messaging };

/**
 * Connexion Google.
 * - Web : popup classique.
 * - Android : fenêtre native Google Play Services (plugin Capacitor), puis
 *   ouverture de session côté SDK JavaScript avec le jeton d'identité.
 *   Nécessite l'empreinte SHA-1 de l'application dans la console Firebase.
 */
export async function signInWithGoogle() {
  if (!Capacitor.isNativePlatform()) {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  }

  const native = await FirebaseAuthentication.signInWithGoogle({
    skipNativeAuth: true
  });
  const idToken = native?.credential?.idToken;
  if (!idToken) {
    throw new Error("Jeton Google absent");
  }
  const result = await signInWithCredential(
    auth,
    GoogleAuthProvider.credential(idToken)
  );
  return result.user;
}

export const requestNotificationPermission = async (userId) => {
  try {
    if (!messaging) return;
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const token = await getToken(messaging, {
        vapidKey: "BHmmcaNGyuYMzpIh8p-fYhRd5Arn9c3ECzDdgyvFyiLh5GyygE1JBbfeSCVUIVhCkjN2BF-nedA2PfTU5m3ypqM"
      });
      if (token) {
        const { doc, updateDoc } = await import("firebase/firestore");
        await updateDoc(doc(db, "users", userId), { fcmToken: token });
        console.log("Token sauvegardé !");
      }
    }
  } catch (e) {
    console.log("Erreur notification:", e);
  }
};

export { onMessage };
