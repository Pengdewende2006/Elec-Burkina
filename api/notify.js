// api/notify.js — envoi de notifications push (Vercel Serverless Function)
// Variables d'environnement Vercel requises :
//   FIREBASE_SERVICE_ACCOUNT = contenu JSON complet de la clé de compte de service

const admin = require("firebase-admin");

function getApp() {
  if (admin.apps.length) return admin.app();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT manquant");
  return admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(raw)),
  });
}

// Les deux uid triés forment la clé de conversation utilisée par l'app
const conversationKey = (a, b) => [a, b].sort().join("_");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });

  try {
    getApp();
    const db = admin.firestore();

    const idToken = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!idToken) return res.status(401).json({ error: "Token manquant" });

    const decoded = await admin.auth().verifyIdToken(idToken);
    const callerUid = decoded.uid;

    const { toUid, title, body, data = {} } = req.body || {};
    if (!toUid || !title) return res.status(400).json({ error: "toUid et title requis" });
    if (toUid === callerUid) return res.status(400).json({ error: "Destinataire invalide" });

    // Anti-spam : l'appelant doit avoir une conversation avec le destinataire.
    // (le message vient d'être écrit, donc la conversation existe)
    const key = conversationKey(callerUid, toUid);
    const chats = await db
      .collection("messages")
      .doc(key)
      .collection("chats")
      .limit(1)
      .get();
    if (chats.empty) return res.status(403).json({ error: "Pas de conversation" });

    const userRef = db.collection("users").doc(toUid);
    const snap = await userRef.get();
    const tokens = (snap.data() || {}).fcmTokens || [];
    if (!tokens.length) return res.json({ sent: 0, reason: "aucun token" });

    // Les valeurs de `data` doivent être des chaînes
    const payloadData = { route: "messages" };
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) payloadData[k] = String(v);
    });

    const result = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: {
        title: String(title).slice(0, 120),
        body: String(body || "").slice(0, 300),
      },
      data: payloadData,
      android: {
        priority: "high",
        notification: {
          channelId: "default",
          sound: "default",
        },
      },
    });

    // Nettoyage des tokens qui ne sont plus valides
    const stale = [];
    result.responses.forEach((r, i) => {
      const code = r.error && r.error.code;
      if (
        code === "messaging/registration-token-not-registered" ||
        code === "messaging/invalid-registration-token" ||
        code === "messaging/invalid-argument"
      ) {
        stale.push(tokens[i]);
      }
    });
    if (stale.length) {
      await userRef.update({
        fcmTokens: admin.firestore.FieldValue.arrayRemove(...stale),
      });
    }

    return res.json({
      sent: result.successCount,
      failed: result.failureCount,
      cleaned: stale.length,
    });
  } catch (e) {
    console.error("notify error:", e);

    // Messages de diagnostic (aucune donnée sensible n'est renvoyée)
    if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
      return res.status(500).json({
        error: "Configuration manquante",
        detail:
          "La variable FIREBASE_SERVICE_ACCOUNT n'est pas définie sur ce déploiement.",
      });
    }
    if (e instanceof SyntaxError) {
      return res.status(500).json({
        error: "Configuration invalide",
        detail:
          "FIREBASE_SERVICE_ACCOUNT n'est pas un JSON valide (guillemets ou retours à la ligne).",
      });
    }
    return res.status(500).json({
      error: "Envoi impossible",
      // Diagnostic temporaire : à retirer une fois la configuration validée
      detail: String((e && e.message) || e).slice(0, 300),
    });
  }
};
