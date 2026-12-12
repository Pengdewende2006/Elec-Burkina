// api/notify.js — envoi de notifications push (Vercel Serverless Function)
// Variable d'environnement Vercel requise :
//   FIREBASE_SERVICE_ACCOUNT = contenu JSON complet de la clé de compte de service
//
// Types acceptés :
//   message   → message privé (vérifie qu'une conversation existe)
//   comment   → commentaire sur une publication (notifie l'auteur)
//   review    → nouvel avis sur un profil (notifie la personne notée)
//   demande   → demande d'intervention (client → électricien, ou inverse)
//   litige    → litige lié à une intervention (participants ou responsable)
//   approval  → compte approuvé (admin uniquement)
//   post      → nouvelle publication (tous les membres)
//   mission   → nouvelle mission (tous les membres)
//   update    → nouvelle version de l'app (admin uniquement, tous les membres)

const admin = require("firebase-admin");

const ADMIN_EMAIL = "emailnabonswendepourde@gmail.com";
const MAX_BATCH = 500;

const ROUTES = {
  message: "messages",
  comment: "feed",
  review: "profile",
  demande: "demandes",
  litige: "demandes",
  post: "feed",
  mission: "feed",
  approval: "profile",
  update: "update",
};

function getApp() {
  if (admin.apps.length) return admin.app();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT manquant");
  return admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
}

// Les deux uid triés forment la clé de conversation utilisée par l'app
const conversationKey = (a, b) => [a, b].sort().join("_");

function parPaquets(tableau, taille) {
  const paquets = [];
  for (let i = 0; i < tableau.length; i += taille) {
    paquets.push(tableau.slice(i, i + taille));
  }
  return paquets;
}

// Écrit une copie de la notification dans l'historique personnel de chaque
// destinataire (users/{uid}/notifications). Les écritures sont faites par
// lots : Firestore accepte 500 opérations par batch.
async function enregistrerHistorique(db, destinataires, notification) {
  const uids = [...new Set(destinataires.filter(Boolean))];
  for (const lot of parPaquets(uids, 400)) {
    const batch = db.batch();
    for (const uid of lot) {
      const ref = db
        .collection("users")
        .doc(uid)
        .collection("notifications")
        .doc();
      batch.set(ref, {
        type: notification.type,
        title: notification.title,
        body: notification.body,
        data: notification.data,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        read: false,
      });
    }
    try {
      await batch.commit();
    } catch (e) {
      console.log("historique notifications:", e.code || e.message);
    }
  }
}

// Envoie le message à une liste de tokens et supprime les tokens invalides.
async function envoyer(messaging, tokens, message, proprietaires) {
  let sent = 0;
  let failed = 0;
  let cleaned = 0;
  const perimes = new Map();

  for (const paquet of parPaquets(tokens, MAX_BATCH)) {
    const result = await messaging.sendEachForMulticast({
      tokens: paquet,
      ...message,
    });
    sent += result.successCount;
    failed += result.failureCount;

    result.responses.forEach((reponse, index) => {
      const code = reponse.error && reponse.error.code;
      if (
        code === "messaging/registration-token-not-registered" ||
        code === "messaging/invalid-registration-token" ||
        code === "messaging/invalid-argument"
      ) {
        const token = paquet[index];
        const proprietaire = proprietaires.get(token);
        if (proprietaire) {
          if (!perimes.has(proprietaire)) perimes.set(proprietaire, []);
          perimes.get(proprietaire).push(token);
          cleaned += 1;
        }
      }
    });
  }

  for (const [ref, tokensPerimes] of perimes) {
    try {
      await ref.update({
        fcmTokens: admin.firestore.FieldValue.arrayRemove(...tokensPerimes),
      });
    } catch (e) {
      console.log("nettoyage tokens:", e.code || e.message);
    }
  }

  return { sent, failed, cleaned };
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });

  try {
    getApp();
    const db = admin.firestore();
    const messaging = admin.messaging();

    const idToken = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!idToken) return res.status(401).json({ error: "Token manquant" });

    const decoded = await admin.auth().verifyIdToken(idToken);
    const callerUid = decoded.uid;

    const {
      toUid,
      audience,
      type = "message",
      title,
      body,
      data = {},
    } = req.body || {};

    if (!title) return res.status(400).json({ error: "title requis" });
    if (!ROUTES[type]) return res.status(400).json({ error: "type inconnu" });

    const callerSnap = await db.collection("users").doc(callerUid).get();
    const caller = callerSnap.data() || {};
    const isAdmin = decoded.email === ADMIN_EMAIL || caller.role === "admin";

    // Les valeurs de `data` doivent être des chaînes.
    const payloadData = {};
    Object.entries(data || {}).forEach(([cle, valeur]) => {
      if (valeur !== undefined && valeur !== null) {
        payloadData[cle] = String(valeur);
      }
    });
    payloadData.route = ROUTES[type];
    payloadData.type = type;

    const message = {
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
    };

    /* -------------------- Diffusion à tous les membres -------------------- */
    if (audience === "all") {
      if (!["post", "mission", "update"].includes(type)) {
        return res.status(400).json({ error: "Diffusion non autorisée pour ce type" });
      }
      if (type === "update" && !isAdmin) {
        return res.status(403).json({ error: "Réservé à l'administrateur" });
      }
      if ((type === "post" || type === "mission") && !(caller.approved || isAdmin)) {
        return res.status(403).json({ error: "Compte non approuvé" });
      }

      // Vérifie que la publication vient bien de l'appelant.
      if (type === "post" || type === "mission") {
        if (!payloadData.postId) {
          return res.status(400).json({ error: "postId requis" });
        }
        const post = await db.collection("posts").doc(payloadData.postId).get();
        if (!post.exists || post.data().userId !== callerUid) {
          return res.status(403).json({ error: "Publication introuvable" });
        }
      }

      const usersSnap = await db.collection("users").get();
      const proprietaires = new Map();
      const tokens = [];
      const destinataires = [];

      usersSnap.forEach((doc) => {
        if (doc.id === callerUid) return;
        destinataires.push(doc.id);
        const liste = (doc.data() || {}).fcmTokens || [];
        liste.forEach((token) => {
          if (typeof token === "string" && !proprietaires.has(token)) {
            proprietaires.set(token, doc.ref);
            tokens.push(token);
          }
        });
      });

      await enregistrerHistorique(db, destinataires, {
        type,
        title: message.notification.title,
        body: message.notification.body,
        data: payloadData,
      });

      if (!tokens.length) return res.json({ sent: 0, reason: "aucun token" });

      const stats = await envoyer(messaging, tokens, message, proprietaires);
      return res.json(stats);
    }

    /* -------------------- Notification à un membre -------------------- */
    if (!toUid) return res.status(400).json({ error: "toUid requis" });
    if (toUid === callerUid) return res.status(400).json({ error: "Destinataire invalide" });

    if (type === "message") {
      // Anti-spam : l'appelant doit avoir une conversation avec le destinataire.
      const key = conversationKey(callerUid, toUid);
      const chats = await db
        .collection("messages")
        .doc(key)
        .collection("chats")
        .limit(1)
        .get();
      if (chats.empty) return res.status(403).json({ error: "Pas de conversation" });
    } else if (type === "approval") {
      if (!isAdmin) return res.status(403).json({ error: "Réservé à l'administrateur" });
    } else if (type === "comment") {
      if (!payloadData.postId) return res.status(400).json({ error: "postId requis" });
      const post = await db.collection("posts").doc(payloadData.postId).get();
      if (!post.exists) return res.status(404).json({ error: "Publication introuvable" });
      if (post.data().userId !== toUid) {
        return res.status(403).json({ error: "Destinataire incorrect" });
      }
    } else if (type === "review") {
      // Avis laissé sur un profil : l'avis doit exister et venir de l'appelant.
      const avis = await db
        .collection("users")
        .doc(toUid)
        .collection("avis")
        .doc(callerUid)
        .get();
      if (!avis.exists) {
        return res.status(403).json({ error: "Avis introuvable" });
      }
    } else if (type === "demande") {
      // Demande d'intervention : elle doit exister et appartenir à l'appelant,
      // ou l'appelant doit en être l'électricien attribué.
      if (!payloadData.demandeId) {
        return res.status(400).json({ error: "demandeId requis" });
      }
      const demande = await db
        .collection("demandes")
        .doc(payloadData.demandeId)
        .get();
      if (!demande.exists) {
        return res.status(404).json({ error: "Demande introuvable" });
      }
      const d = demande.data() || {};
      if (d.clientId !== callerUid && d.assignedTo !== callerUid) {
        return res.status(403).json({ error: "Demande non autorisée" });
      }
    } else if (type === "litige") {
      // Litige lié à une demande : l'appelant doit être l'une des deux parties
      // ou un responsable chargé de la gestion des missions.
      if (!payloadData.demandeId) {
        return res.status(400).json({ error: "demandeId requis" });
      }
      const demande = await db
        .collection("demandes")
        .doc(payloadData.demandeId)
        .get();
      if (!demande.exists) {
        return res.status(404).json({ error: "Demande introuvable" });
      }
      const d = demande.data() || {};
      const participe = d.clientId === callerUid || d.assignedTo === callerUid;
      const gestionnaire =
        isAdmin ||
        ((caller.responsable?.taches || []).includes("Gestion des missions"));
      if (!participe && !gestionnaire) {
        return res.status(403).json({ error: "Litige non autorisé" });
      }
    } else {
      return res.status(400).json({ error: "Type non autorisé pour un destinataire unique" });
    }

    await enregistrerHistorique(db, [toUid], {
      type,
      title: message.notification.title,
      body: message.notification.body,
      data: payloadData,
    });

    const userRef = db.collection("users").doc(toUid);
    const snap = await userRef.get();
    const tokens = ((snap.data() || {}).fcmTokens || []).filter(
      (t) => typeof t === "string"
    );
    if (!tokens.length) return res.json({ sent: 0, reason: "aucun token" });

    const proprietaires = new Map(tokens.map((token) => [token, userRef]));
    const stats = await envoyer(messaging, tokens, message, proprietaires);
    return res.json(stats);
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
    return res.status(500).json({ error: "Envoi impossible" });
  }
};
