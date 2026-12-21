/**
 * Tests automatiques des règles de sécurité Firestore.
 *
 * Lancement :
 *   npm run test:rules
 *
 * La commande démarre l'émulateur Firestore, exécute ces tests puis l'arrête.
 * Prérequis : Java 11+ (l'émulateur Firestore est une application Java).
 *
 * Chaque test part d'une base vide, remplit un jeu de données minimal, puis
 * vérifie qu'une opération est autorisée ou refusée.
 */

const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test, before, beforeEach, after } = require("node:test");
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require("@firebase/rules-unit-testing");
const {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  arrayUnion,
  arrayRemove,
  increment,
  serverTimestamp,
  deleteField,
} = require("firebase/firestore");

const ADMIN_EMAIL = "emailnabonswendepourde@gmail.com";
const PROJECT_ID = "demo-elecburkina";

let env;

function emulatorTarget() {
  const raw = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
  const [host, port] = raw.split(":");
  return { host, port: Number(port) };
}

before(async () => {
  const { host, port } = emulatorTarget();
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host,
      port,
      rules: readFileSync(
        path.resolve(__dirname, "..", "firestore.rules"),
        "utf8"
      ),
    },
  });
});

after(async () => {
  if (env) await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", "alice"), {
      name: "Alice",
      email: "alice@test.com",
      approved: true,
      role: "electricien",
      ville: "Ouagadougou",
      bio: "",
      fcmTokens: [],
      createdAt: new Date(),
    });
    await setDoc(doc(db, "users", "bob"), {
      name: "Bob",
      email: "bob@test.com",
      approved: true,
      role: "electricien",
      ville: "Bobo-Dioulasso",
      bio: "",
      fcmTokens: [],
      createdAt: new Date(),
    });
    await setDoc(doc(db, "users", "admin-uid"), {
      name: "Admin",
      email: ADMIN_EMAIL,
      approved: true,
      role: "admin",
      ville: "",
      bio: "",
      fcmTokens: [],
      createdAt: new Date(),
    });
    const responsable = (name, taches) => ({
      name,
      email: `${name.toLowerCase()}@test.com`,
      approved: true,
      role: "electricien",
      ville: "Ouagadougou",
      bio: "",
      fcmTokens: [],
      createdAt: new Date(),
      responsable: { titre: "Responsable", taches },
    });
    await setDoc(
      doc(db, "users", "modo"),
      responsable("Modo", ["Modération du fil"])
    );
    await setDoc(
      doc(db, "users", "valideur"),
      responsable("Valideur", ["Validation des profils"])
    );
    await setDoc(
      doc(db, "users", "editeur"),
      responsable("Editeur", ["Publication des mises à jour"])
    );
    await setDoc(
      doc(db, "users", "gestionnaire"),
      responsable("Gestionnaire", ["Gestion des missions"])
    );
    await setDoc(doc(db, "posts", "post1"), {
      userId: "alice",
      content: "Pose d'un tableau électrique",
      images: [],
      likes: [],
      comments: [],
      type: "post",
      createdAt: new Date(),
    });
    await setDoc(doc(db, "posts", "post1", "comments", "comment1"), {
      userId: "alice",
      text: "Merci pour le partage",
      createdAt: new Date(),
    });
    await setDoc(doc(db, "appConfig", "version"), {
      versionName: "1.0.0",
      versionCode: 1,
      apkUrl: "https://example.com/app.apk",
    });
    await setDoc(doc(db, "messages", "alice_bob", "chats", "m1"), {
      from: "alice",
      text: "Salut Bob",
      createdAt: new Date(),
    });
  });
});

/* ------------------------------- Helpers ------------------------------- */

const dbFor = (uid, claims = {}) =>
  env
    .authenticatedContext(uid, { email: `${uid}@test.com`, ...claims })
    .firestore();

const adminDb = () => dbFor("admin-uid", { email: ADMIN_EMAIL });
const anonDb = () => env.unauthenticatedContext().firestore();

/* --------------------------- Lectures du fil --------------------------- */

test("un visiteur non connecté ne peut pas lire les publications", async () => {
  await assertFails(getDoc(doc(anonDb(), "posts", "post1")));
});

test("un membre connecté peut lire les publications", async () => {
  await assertSucceeds(getDoc(doc(dbFor("alice"), "posts", "post1")));
});

test("un visiteur non connecté ne peut pas lire les commentaires", async () => {
  await assertFails(
    getDoc(doc(anonDb(), "posts", "post1", "comments", "comment1"))
  );
});

test("un membre connecté peut lire les commentaires", async () => {
  await assertSucceeds(
    getDoc(doc(dbFor("bob"), "posts", "post1", "comments", "comment1"))
  );
});

/* -------------------------------- Likes -------------------------------- */

test("un membre peut ajouter son propre like", async () => {
  await assertSucceeds(
    updateDoc(doc(dbFor("bob"), "posts", "post1"), {
      likes: arrayUnion("bob"),
    })
  );
});

test("un membre ne peut pas liker à la place d'un autre", async () => {
  await assertFails(
    updateDoc(doc(dbFor("bob"), "posts", "post1"), {
      likes: arrayUnion("alice"),
    })
  );
});

test("un membre ne peut pas réécrire toute la liste des likes", async () => {
  await assertFails(
    updateDoc(doc(dbFor("bob"), "posts", "post1"), {
      likes: ["bob", "alice"],
    })
  );
});

test("un membre peut retirer son propre like", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "posts", "post1"), {
      likes: ["bob"],
    });
  });
  await assertSucceeds(
    updateDoc(doc(dbFor("bob"), "posts", "post1"), {
      likes: arrayRemove("bob"),
    })
  );
});

/* ----------------------------- Commentaires ----------------------------- */

test("un membre peut commenter sous son propre nom", async () => {
  await assertSucceeds(
    addDoc(collection(dbFor("bob"), "posts", "post1", "comments"), {
      userId: "bob",
      text: "Beau travail !",
      createdAt: serverTimestamp(),
    })
  );
});

test("un membre ne peut pas commenter sous le nom d'un autre", async () => {
  await assertFails(
    addDoc(collection(dbFor("bob"), "posts", "post1", "comments"), {
      userId: "alice",
      text: "Faux commentaire",
      createdAt: serverTimestamp(),
    })
  );
});

test("un commentaire vide est refusé", async () => {
  await assertFails(
    addDoc(collection(dbFor("bob"), "posts", "post1", "comments"), {
      userId: "bob",
      text: "",
      createdAt: serverTimestamp(),
    })
  );
});

test("un commentaire trop long est refusé", async () => {
  await assertFails(
    addDoc(collection(dbFor("bob"), "posts", "post1", "comments"), {
      userId: "bob",
      text: "x".repeat(2001),
      createdAt: serverTimestamp(),
    })
  );
});

test("l'auteur peut supprimer son commentaire", async () => {
  await assertSucceeds(
    deleteDoc(doc(dbFor("alice"), "posts", "post1", "comments", "comment1"))
  );
});

test("un autre membre ne peut pas supprimer le commentaire d'un tiers", async () => {
  await assertFails(
    deleteDoc(doc(dbFor("bob"), "posts", "post1", "comments", "comment1"))
  );
});

test("l'administrateur peut supprimer n'importe quel commentaire", async () => {
  await assertSucceeds(
    deleteDoc(doc(adminDb(), "posts", "post1", "comments", "comment1"))
  );
});

/* ----------------------------- Publications ----------------------------- */

test("un membre peut publier un post", async () => {
  await assertSucceeds(
    addDoc(collection(dbFor("alice"), "posts"), {
      userId: "alice",
      content: "Nouveau chantier",
      images: [],
      likes: [],
      comments: [],
      type: "post",
      createdAt: serverTimestamp(),
    })
  );
});

test("un membre ne peut pas publier au nom d'un autre", async () => {
  await assertFails(
    addDoc(collection(dbFor("bob"), "posts"), {
      userId: "alice",
      content: "Usurpation",
      images: [],
      likes: [],
      comments: [],
      type: "post",
      createdAt: serverTimestamp(),
    })
  );
});

test("une publication avec des likes préremplis est refusée", async () => {
  await assertFails(
    addDoc(collection(dbFor("alice"), "posts"), {
      userId: "alice",
      content: "Like forcé",
      images: [],
      likes: ["alice"],
      comments: [],
      type: "post",
      createdAt: serverTimestamp(),
    })
  );
});

/* -------------------------------- Profils -------------------------------- */

test("un membre ne peut plus modifier directement son profil public", async () => {
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice"), {
      ville: "Koudougou",
      specialite: "Solaire",
      bio: "Installateur agréé",
    })
  );
});

test("un membre peut déposer une demande de modification de profil", async () => {
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "users", "alice"), {
      pendingProfile: {
        name: "Alice Nouvelle",
        ville: "Koudougou",
        specialite: "Solaire",
        bio: "Installatrice agréée",
        requestedAt: serverTimestamp(),
        requestedBy: "alice",
      },
    })
  );
});

test("une demande de profil sans horodatage valide est refusée", async () => {
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice"), {
      pendingProfile: {
        name: "Alice",
        ville: "Ouaga",
        specialite: "Solaire",
        bio: "",
        requestedAt: new Date(0),
        requestedBy: "alice",
      },
    })
  );
});

test("une demande de profil au nom d'un autre est refusée", async () => {
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice"), {
      pendingProfile: {
        name: "Alice",
        ville: "Ouaga",
        specialite: "Solaire",
        bio: "",
        requestedAt: serverTimestamp(),
        requestedBy: "bob",
      },
    })
  );
});

test("un membre ne peut pas s'attribuer un badge vérifié ou un rôle de responsable", async () => {
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice"), { verified: true })
  );
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice"), {
      responsable: { titre: "Chef", taches: ["Tout"] },
    })
  );
});

test("l'administrateur peut valider une demande de profil", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "users", "alice"), {
      pendingProfile: {
        name: "Alice Nouvelle",
        ville: "Koudougou",
        specialite: "Solaire",
        bio: "Installatrice",
        requestedAt: new Date(),
        requestedBy: "alice",
      },
    });
  });
  await assertSucceeds(
    updateDoc(doc(adminDb(), "users", "alice"), {
      name: "Alice Nouvelle",
      ville: "Koudougou",
      specialite: "Solaire",
      bio: "Installatrice",
      pendingProfile: deleteField(),
      profileApprovedAt: serverTimestamp(),
    })
  );
});

test("l'administrateur peut vérifier un membre et le nommer responsable", async () => {
  await assertSucceeds(
    updateDoc(doc(adminDb(), "users", "bob"), {
      verified: true,
      responsable: {
        titre: "Responsable régional",
        taches: ["Modération du fil", "Support aux membres"],
      },
    })
  );
});

test("un membre ne peut pas modifier le profil d'un autre", async () => {
  await assertFails(
    updateDoc(doc(dbFor("bob"), "users", "alice"), { ville: "Ouaga" })
  );
});

test("un membre ne peut pas s'auto-approuver", async () => {
  await assertFails(
    updateDoc(doc(dbFor("bob"), "users", "bob"), { approved: false })
  );
});

test("un membre ne peut pas devenir administrateur", async () => {
  await assertFails(
    updateDoc(doc(dbFor("bob"), "users", "bob"), { role: "admin" })
  );
});

test("l'administrateur peut approuver un membre", async () => {
  await assertSucceeds(
    updateDoc(doc(adminDb(), "users", "bob"), { approved: true })
  );
});

test("une inscription électricien est approuvée immédiatement, sans validation administrateur", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("carol", { email: "carol@test.com" }), "users", "carol"), {
      name: "Carol",
      email: "carol@test.com",
      approved: true,
      role: "electricien",
      ville: "Banfora",
      bio: "",
      createdAt: serverTimestamp(),
    })
  );
});

test("une inscription électricien non approuvée est refusée", async () => {
  await assertFails(
    setDoc(doc(dbFor("dave", { email: "dave@test.com" }), "users", "dave"), {
      name: "Dave",
      email: "dave@test.com",
      approved: false,
      role: "electricien",
      ville: "Ouaga",
      bio: "",
      createdAt: serverTimestamp(),
    })
  );
});

/* ---------------------------------- Avis ---------------------------------- */

test("un membre peut laisser un avis à un autre membre", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("bob"), "users", "alice", "avis", "bob"), {
      from: "bob",
      fromName: "Bob",
      note: 5,
      texte: "Excellent travail",
      createdAt: serverTimestamp(),
    })
  );
});

test("un client peut lier son avis à une demande terminée", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("bob"), "users", "alice", "avis", "bob"), {
      from: "bob",
      fromName: "Bob",
      note: 4,
      texte: "Travail correct",
      demandeId: "demande1",
      createdAt: serverTimestamp(),
    })
  );
});

test("on ne peut pas se donner un avis à soi-même", async () => {
  await assertFails(
    setDoc(doc(dbFor("alice"), "users", "alice", "avis", "alice"), {
      from: "alice",
      fromName: "Alice",
      note: 5,
      texte: "Génial",
      createdAt: serverTimestamp(),
    })
  );
});

test("une note hors de 1 à 5 est refusée", async () => {
  await assertFails(
    setDoc(doc(dbFor("bob"), "users", "alice", "avis", "bob"), {
      from: "bob",
      fromName: "Bob",
      note: 6,
      texte: "",
      createdAt: serverTimestamp(),
    })
  );
});

test("on ne peut pas écrire un avis sous l'identité d'un autre", async () => {
  await assertFails(
    setDoc(doc(dbFor("bob"), "users", "alice", "avis", "carol"), {
      from: "carol",
      fromName: "Carol",
      note: 1,
      texte: "",
      createdAt: serverTimestamp(),
    })
  );
});

test("l'auteur peut modifier puis supprimer son avis", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("bob"), "users", "alice", "avis", "bob"), {
      from: "bob",
      fromName: "Bob",
      note: 4,
      texte: "",
      createdAt: serverTimestamp(),
    })
  );
  await assertSucceeds(
    updateDoc(doc(dbFor("bob"), "users", "alice", "avis", "bob"), {
      note: 5,
      texte: "Très bien",
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(
    deleteDoc(doc(dbFor("bob"), "users", "alice", "avis", "bob"))
  );
});

test("un tiers ne peut pas supprimer l'avis d'un autre", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "users", "alice", "avis", "bob"), {
      from: "bob",
      fromName: "Bob",
      note: 4,
      texte: "",
      createdAt: new Date(),
    });
  });
  await assertFails(
    deleteDoc(doc(dbFor("carol"), "users", "alice", "avis", "bob"))
  );
});

/* ------------------------ Historique des notifications ------------------------ */

test("un membre ne peut pas créer une notification depuis le client", async () => {
  await assertFails(
    setDoc(doc(dbFor("alice"), "users", "alice", "notifications", "n1"), {
      type: "post",
      title: "Faux",
      body: "",
      data: {},
      createdAt: serverTimestamp(),
      read: false,
    })
  );
});

test("un membre lit et marque comme lue sa propre notification", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "users", "alice", "notifications", "n1"), {
      type: "post",
      title: "Nouvelle publication",
      body: "",
      data: {},
      createdAt: new Date(),
      read: false,
    });
  });
  await assertSucceeds(
    getDoc(doc(dbFor("alice"), "users", "alice", "notifications", "n1"))
  );
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "users", "alice", "notifications", "n1"), {
      read: true,
    })
  );
});

test("un membre ne peut pas lire les notifications d'un autre", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "users", "alice", "notifications", "n1"), {
      type: "post",
      title: "Nouvelle publication",
      body: "",
      data: {},
      createdAt: new Date(),
      read: false,
    });
  });
  await assertFails(
    getDoc(doc(dbFor("bob"), "users", "alice", "notifications", "n1"))
  );
});

test("on ne peut pas réécrire le contenu d'une notification", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "users", "alice", "notifications", "n1"), {
      type: "post",
      title: "Nouvelle publication",
      body: "",
      data: {},
      createdAt: new Date(),
      read: false,
    });
  });
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice", "notifications", "n1"), {
      title: "Faux",
    })
  );
});

/* ------------------------- Candidatures aux missions ------------------------- */

test("un membre peut postuler à une mission", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("bob"), "posts", "post1", "candidatures", "bob"), {
      userId: "bob",
      userName: "Bob",
      message: "Je suis disponible cette semaine.",
      createdAt: serverTimestamp(),
    })
  );
});

test("on ne peut pas postuler sous l'identité d'un autre", async () => {
  await assertFails(
    setDoc(doc(dbFor("bob"), "posts", "post1", "candidatures", "alice"), {
      userId: "alice",
      userName: "Alice",
      message: "Usurpation",
      createdAt: serverTimestamp(),
    })
  );
});

test("une candidature trop longue est refusée", async () => {
  await assertFails(
    setDoc(doc(dbFor("bob"), "posts", "post1", "candidatures", "bob"), {
      userId: "bob",
      userName: "Bob",
      message: "x".repeat(1001),
      createdAt: serverTimestamp(),
    })
  );
});

test("un membre peut retirer sa candidature", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "posts", "post1", "candidatures", "bob"), {
      userId: "bob",
      userName: "Bob",
      message: "",
      createdAt: new Date(),
    });
  });
  await assertSucceeds(
    deleteDoc(doc(dbFor("bob"), "posts", "post1", "candidatures", "bob"))
  );
});

/* ------------------------- Espace client et demandes ------------------------- */

test("un client peut créer un compte approuvé immédiatement", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("client1", { email: "client1@test.com" }), "users", "client1"), {
      name: "Client Un",
      email: "client1@test.com",
      approved: true,
      role: "client",
      ville: "Ouagadougou",
      phone: "+226 70 00 00 00",
      bio: "",
      createdAt: serverTimestamp(),
    })
  );
});

test("un client ne peut pas s'inscrire comme administrateur", async () => {
  await assertFails(
    setDoc(doc(dbFor("client2", { email: "client2@test.com" }), "users", "client2"), {
      name: "Client Deux",
      email: "client2@test.com",
      approved: true,
      role: "admin",
      ville: "Ouagadougou",
      createdAt: serverTimestamp(),
    })
  );
});

test("un électricien peut signaler sa présence et son usage de DimZagre", async () => {
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "users", "alice"), {
      online: true,
      lastSeen: serverTimestamp(),
      disponible: true,
      position: { lat: 12.37, lng: -1.52 },
      dimzagreUses: 3,
      dimzagreLastUsed: serverTimestamp(),
    })
  );
});

test("une position hors limites est refusée", async () => {
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice"), {
      position: { lat: 200, lng: 1 },
    })
  );
});

async function seedClientEtDemande() {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", "claire"), {
      name: "Claire",
      email: "claire@test.com",
      approved: true,
      role: "client",
      ville: "Ouagadougou",
      bio: "",
      fcmTokens: [],
      createdAt: new Date(),
    });
    await setDoc(doc(db, "users", "client-other"), {
      name: "Autre client",
      email: "client-other@test.com",
      approved: true,
      role: "client",
      ville: "Ouagadougou",
      bio: "",
      fcmTokens: [],
      createdAt: new Date(),
    });
    await setDoc(doc(db, "demandes", "demande1"), {
      clientId: "claire",
      clientName: "Claire",
      clientPhone: "+226 70 00 00 00",
      type: "depannage",
      description: "Plus de courant dans le salon",
      ville: "Ouagadougou",
      quartier: "Tanghin",
      position: null,
      statut: "ouverte",
      assignedTo: "",
      assignedToName: "",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });
}

test("un client peut créer une demande de dépannage", async () => {
  await seedClientEtDemande();
  await assertSucceeds(
    addDoc(collection(dbFor("claire"), "demandes"), {
      clientId: "claire",
      clientName: "Claire",
      clientPhone: "+226 70 00 00 00",
      type: "depannage",
      description: "Court-circuit dans la cuisine",
      ville: "Ouagadougou",
      quartier: "Tanghin",
      position: null,
      statut: "ouverte",
      assignedTo: "",
      assignedToName: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("on ne peut pas créer une demande au nom d'un autre client", async () => {
  await seedClientEtDemande();
  await assertFails(
    addDoc(collection(dbFor("claire"), "demandes"), {
      clientId: "alice",
      clientName: "Alice",
      clientPhone: "",
      type: "installation",
      description: "Faux",
      ville: "Ouagadougou",
      quartier: "",
      position: null,
      statut: "ouverte",
      assignedTo: "",
      assignedToName: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("un client ne peut pas créer une demande avec une note préremplie", async () => {
  await seedClientEtDemande();
  await assertFails(
    addDoc(collection(dbFor("claire"), "demandes"), {
      clientId: "claire",
      clientName: "Claire",
      clientPhone: "",
      type: "depannage",
      description: "Faux",
      ville: "Ouagadougou",
      quartier: "",
      position: null,
      statut: "acceptee",
      assignedTo: "alice",
      assignedToName: "Alice",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("le client lit sa demande, un autre client ne peut pas", async () => {
  await seedClientEtDemande();
  await assertSucceeds(
    getDoc(doc(dbFor("claire"), "demandes", "demande1"))
  );
  await assertFails(
    getDoc(doc(dbFor("client-other"), "demandes", "demande1"))
  );
});

test("un électricien peut lire une demande ouverte", async () => {
  await seedClientEtDemande();
  await assertSucceeds(
    getDoc(doc(dbFor("alice"), "demandes", "demande1"))
  );
});

test("un électricien accepte une demande ouverte", async () => {
  await seedClientEtDemande();
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      statut: "acceptee",
      assignedTo: "alice",
      assignedToName: "Alice",
      updatedAt: serverTimestamp(),
    })
  );
});

test("un client ne peut pas accepter sa propre demande", async () => {
  await seedClientEtDemande();
  await assertFails(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      statut: "acceptee",
      assignedTo: "claire",
      assignedToName: "Claire",
      updatedAt: serverTimestamp(),
    })
  );
});

test("le client annule sa demande puis l'électricien clôture celle acceptée", async () => {
  await seedClientEtDemande();
  await assertSucceeds(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      statut: "annulee",
      updatedAt: serverTimestamp(),
    })
  );

  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "demandes", "demande1"), {
      statut: "acceptee",
      assignedTo: "alice",
      assignedToName: "Alice",
    });
  });

  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      statut: "terminee",
      updatedAt: serverTimestamp(),
    })
  );
});

test("un électricien non attribué ne peut pas clôturer une intervention", async () => {
  await seedClientEtDemande();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "demandes", "demande1"), {
      statut: "acceptee",
      assignedTo: "alice",
      assignedToName: "Alice",
    });
  });
  await assertFails(
    updateDoc(doc(dbFor("bob"), "demandes", "demande1"), {
      statut: "terminee",
      updatedAt: serverTimestamp(),
    })
  );
});

test("l'administrateur peut annuler n'importe quelle demande", async () => {
  await seedClientEtDemande();
  await assertSucceeds(
    updateDoc(doc(adminDb(), "demandes", "demande1"), {
      statut: "annulee",
      updatedAt: serverTimestamp(),
    })
  );
});

test("un client joint des photos et un budget à sa demande", async () => {
  await seedClientEtDemande();
  await assertSucceeds(
    addDoc(collection(dbFor("claire"), "demandes"), {
      clientId: "claire",
      clientName: "Claire",
      clientPhone: "+226 70 00 00 00",
      type: "depannage",
      description: "Tableau qui disjoncte",
      ville: "Ouagadougou",
      quartier: "Tanghin",
      budget: 25000,
      photos: [
        "https://exemple.test/tableau.jpg",
        "https://exemple.test/disjoncteur.jpg",
      ],
      position: null,
      statut: "ouverte",
      assignedTo: "",
      assignedToName: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("une demande avec plus de 3 photos est refusée", async () => {
  await seedClientEtDemande();
  await assertFails(
    addDoc(collection(dbFor("claire"), "demandes"), {
      clientId: "claire",
      clientName: "Claire",
      clientPhone: "",
      type: "depannage",
      description: "Trop de photos",
      ville: "Ouagadougou",
      quartier: "",
      budget: 0,
      photos: ["a", "b", "c", "d"],
      position: null,
      statut: "ouverte",
      assignedTo: "",
      assignedToName: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("un budget négatif est refusé", async () => {
  await seedClientEtDemande();
  await assertFails(
    addDoc(collection(dbFor("claire"), "demandes"), {
      clientId: "claire",
      clientName: "Claire",
      clientPhone: "",
      type: "installation",
      description: "Budget invalide",
      ville: "Ouagadougou",
      quartier: "",
      budget: -1000,
      photos: [],
      position: null,
      statut: "ouverte",
      assignedTo: "",
      assignedToName: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("le client note une intervention terminée", async () => {
  await seedClientEtDemande();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "demandes", "demande1"), {
      statut: "terminee",
      assignedTo: "alice",
      assignedToName: "Alice",
    });
  });
  await assertSucceeds(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      avisClient: true,
      avisNote: 5,
      updatedAt: serverTimestamp(),
    })
  );
});

test("un électricien ne peut pas noter à la place du client", async () => {
  await seedClientEtDemande();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "demandes", "demande1"), {
      statut: "terminee",
      assignedTo: "alice",
      assignedToName: "Alice",
    });
  });
  await assertFails(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      avisClient: true,
      avisNote: 5,
      updatedAt: serverTimestamp(),
    })
  );
});

/* ------------------- Devis, suivi et photos avant/après ------------------- */

async function seedDemandeAcceptee(extra = {}) {
  await seedClientEtDemande();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "demandes", "demande1"), {
      statut: "acceptee",
      assignedTo: "alice",
      assignedToName: "Alice",
      etape: "acceptee",
      etapeAt: new Date(),
      ...extra,
    });
  });
}

test("un électricien accepte une demande avec l'étape initiale", async () => {
  await seedClientEtDemande();
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      statut: "acceptee",
      assignedTo: "alice",
      assignedToName: "Alice",
      etape: "acceptee",
      etapeAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("l'électricien attribué propose un devis avant les travaux", async () => {
  await seedDemandeAcceptee();
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      devisMontant: 25000,
      devisTexte: "Main-d'œuvre et disjoncteur inclus.",
      devisStatut: "propose",
      devisAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("un électricien non attribué ne peut pas proposer de devis", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    updateDoc(doc(dbFor("bob"), "demandes", "demande1"), {
      devisMontant: 25000,
      devisTexte: "Faux devis",
      devisStatut: "propose",
      devisAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("un devis sans montant positif est refusé", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      devisMontant: 0,
      devisTexte: "Gratuit",
      devisStatut: "propose",
      devisAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("le client accepte le devis proposé", async () => {
  await seedDemandeAcceptee({
    devisMontant: 25000,
    devisTexte: "Main-d'œuvre incluse.",
    devisStatut: "propose",
    devisAt: new Date(),
  });
  await assertSucceeds(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      devisStatut: "accepte",
      devisReponseAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("le client refuse le devis proposé", async () => {
  await seedDemandeAcceptee({
    devisMontant: 25000,
    devisTexte: "Main-d'œuvre incluse.",
    devisStatut: "propose",
    devisAt: new Date(),
  });
  await assertSucceeds(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      devisStatut: "refuse",
      devisReponseAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("un autre client ne peut pas répondre au devis", async () => {
  await seedDemandeAcceptee({
    devisMontant: 25000,
    devisTexte: "Main-d'œuvre incluse.",
    devisStatut: "propose",
    devisAt: new Date(),
  });
  await assertFails(
    updateDoc(doc(dbFor("client-other"), "demandes", "demande1"), {
      devisStatut: "accepte",
      devisReponseAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("l'électricien attribué fait avancer le suivi en route puis sur place", async () => {
  await seedDemandeAcceptee();
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      etape: "en_route",
      etapeAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      etape: "sur_place",
      etapeAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("on ne peut pas sauter l'étape « en route »", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      etape: "sur_place",
      etapeAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("un client ne peut pas modifier l'avancement du suivi", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      etape: "sur_place",
      etapeAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("l'électricien attribué joint des photos avant et après", async () => {
  await seedDemandeAcceptee();
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      photosAvant: [
        "https://exemple.test/avant-1.jpg",
        "https://exemple.test/avant-2.jpg",
      ],
      photosApres: ["https://exemple.test/apres-1.jpg"],
      updatedAt: serverTimestamp(),
    })
  );
});

test("plus de 3 photos après sont refusées", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      photosApres: ["a", "b", "c", "d"],
      updatedAt: serverTimestamp(),
    })
  );
});

test("un électricien non attribué ne peut pas joindre de photos", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    updateDoc(doc(dbFor("bob"), "demandes", "demande1"), {
      photosAvant: ["https://exemple.test/faux.jpg"],
      updatedAt: serverTimestamp(),
    })
  );
});

test("le client clôture une intervention avec l'étape terminée", async () => {
  await seedDemandeAcceptee();
  await assertSucceeds(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      statut: "terminee",
      etape: "terminee",
      etapeAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

/* ---------------- Discussion liée à la demande ---------------- */

function messageDemande(from, role, text) {
  return {
    from,
    fromName: from === "claire" ? "Claire" : from === "alice" ? "Alice" : from,
    fromRole: role,
    text,
    type: "texte",
    createdAt: serverTimestamp(),
  };
}

test("le client écrit dans la discussion liée à sa demande", async () => {
  await seedDemandeAcceptee();
  await assertSucceeds(
    addDoc(
      collection(dbFor("claire"), "demandes", "demande1", "messages"),
      messageDemande("claire", "client", "Bonjour, à quelle heure passez-vous ?")
    )
  );
});

test("l'électricien attribué répond dans la discussion de la demande", async () => {
  await seedDemandeAcceptee();
  await assertSucceeds(
    addDoc(
      collection(dbFor("alice"), "demandes", "demande1", "messages"),
      messageDemande("alice", "electricien", "Je pars dans 20 minutes.")
    )
  );
});

test("un autre électricien ne peut pas lire la discussion d'une demande", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    getDoc(
      doc(dbFor("bob"), "demandes", "demande1", "messages", "message1")
    )
  );
});

test("un autre client ne peut pas écrire dans la discussion d'une demande", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    addDoc(
      collection(dbFor("client-other"), "demandes", "demande1", "messages"),
      messageDemande("client-other", "client", "Je m'incruste.")
    )
  );
});

test("un message lié à une demande ouverte est refusé", async () => {
  await seedClientEtDemande();
  await assertFails(
    addDoc(
      collection(dbFor("claire"), "demandes", "demande1", "messages"),
      messageDemande("claire", "client", "Trop tôt.")
    )
  );
});

test("l'index de discussion met à jour le compteur et les non-lus", async () => {
  await seedDemandeAcceptee();
  await assertSucceeds(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      messagesCount: 1,
      messagesLastAt: serverTimestamp(),
      messagesLastFrom: "claire",
      messagesUnread: { claire: 0, alice: 1 },
      updatedAt: serverTimestamp(),
    })
  );
});

test("un tiers ne peut pas modifier l'index de discussion", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    updateDoc(doc(dbFor("bob"), "demandes", "demande1"), {
      messagesCount: 99,
      messagesUnread: { claire: 0, alice: 99 },
      updatedAt: serverTimestamp(),
    })
  );
});

/* ------------------------------ Litiges ------------------------------ */

async function seedDemandeTerminee(extra = {}) {
  await seedDemandeAcceptee();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "demandes", "demande1"), {
      statut: "terminee",
      etape: "terminee",
      etapeAt: new Date(),
      updatedAt: new Date(),
      ...extra,
    });
  });
}

function litigeOuvert(par, nom) {
  return {
    litigeStatut: "ouvert",
    litigeMotif: "paiement_refuse",
    litigeDetails: "Le client refuse de payer après validation du devis.",
    litigeOuvertPar: par,
    litigeOuvertParName: nom,
    litigeAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

test("le client ouvre un litige dans les 7 jours après la clôture", async () => {
  await seedDemandeTerminee();
  await assertSucceeds(
    updateDoc(
      doc(dbFor("claire"), "demandes", "demande1"),
      litigeOuvert("claire", "Claire")
    )
  );
});

test("l'électricien attribué ouvre un litige pour un impayé", async () => {
  await seedDemandeTerminee();
  await assertSucceeds(
    updateDoc(
      doc(dbFor("alice"), "demandes", "demande1"),
      litigeOuvert("alice", "Alice")
    )
  );
});

test("un tiers ne peut pas ouvrir un litige sur une demande", async () => {
  await seedDemandeTerminee();
  await assertFails(
    updateDoc(
      doc(dbFor("bob"), "demandes", "demande1"),
      litigeOuvert("bob", "Bob")
    )
  );
});

test("un litige ouvert plus de 7 jours après la clôture est refusé", async () => {
  await seedDemandeTerminee({
    updatedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
  });
  await assertFails(
    updateDoc(
      doc(dbFor("claire"), "demandes", "demande1"),
      litigeOuvert("claire", "Claire")
    )
  );
});

test("on ne peut pas ouvrir un litige avant la clôture", async () => {
  await seedDemandeAcceptee();
  await assertFails(
    updateDoc(
      doc(dbFor("claire"), "demandes", "demande1"),
      litigeOuvert("claire", "Claire")
    )
  );
});

test("les photos avant / après sont gelées pendant un litige", async () => {
  await seedDemandeAcceptee({
    litigeStatut: "ouvert",
    litigeMotif: "travail_non_conforme",
    litigeDetails: "Les travaux ne correspondent pas au devis.",
    litigeOuvertPar: "claire",
    litigeOuvertParName: "Claire",
    litigeAt: new Date(),
  });
  await assertFails(
    updateDoc(doc(dbFor("alice"), "demandes", "demande1"), {
      photosApres: ["https://exemple.test/tardive.jpg"],
      updatedAt: serverTimestamp(),
    })
  );
});

test("le responsable des missions peut résoudre un litige", async () => {
  await seedDemandeTerminee({
    litigeStatut: "ouvert",
    litigeMotif: "paiement_refuse",
    litigeDetails: "Le client refuse de payer.",
    litigeOuvertPar: "alice",
    litigeOuvertParName: "Alice",
    litigeAt: new Date(),
  });
  await assertSucceeds(
    updateDoc(doc(dbFor("gestionnaire"), "demandes", "demande1"), {
      litigeStatut: "resolu",
      litigeDecision: "Le devis accepté fait foi, le paiement est dû.",
      litigeDecidePar: "gestionnaire",
      litigeDecideParName: "Gestionnaire",
      litigeDecideAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("un membre sans gestion des missions ne peut pas trancher un litige", async () => {
  await seedDemandeTerminee({
    litigeStatut: "ouvert",
    litigeMotif: "paiement_refuse",
    litigeDetails: "Le client refuse de payer.",
    litigeOuvertPar: "alice",
    litigeOuvertParName: "Alice",
    litigeAt: new Date(),
  });
  await assertFails(
    updateDoc(doc(dbFor("bob"), "demandes", "demande1"), {
      litigeStatut: "resolu",
      litigeDecision: "Décision arbitraire.",
      litigeDecidePar: "bob",
      litigeDecideParName: "Bob",
      litigeDecideAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

test("le client ne peut pas clore un litige à sa place", async () => {
  await seedDemandeTerminee({
    litigeStatut: "ouvert",
    litigeMotif: "paiement_refuse",
    litigeDetails: "Le client refuse de payer.",
    litigeOuvertPar: "alice",
    litigeOuvertParName: "Alice",
    litigeAt: new Date(),
  });
  await assertFails(
    updateDoc(doc(dbFor("claire"), "demandes", "demande1"), {
      litigeStatut: "rejete",
      litigeDecision: "Finalement non.",
      litigeDecidePar: "claire",
      litigeDecideParName: "Claire",
      litigeDecideAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
});

/* ------------------------- Configuration de l'app ------------------------- */

test("la version de l'app est lisible sans être connecté", async () => {
  await assertSucceeds(getDoc(doc(anonDb(), "appConfig", "version")));
});

test("un membre ne peut pas publier une version de l'app", async () => {
  await assertFails(
    updateDoc(doc(dbFor("alice"), "appConfig", "version"), {
      versionName: "9.9.9",
    })
  );
});

test("l'administrateur peut publier une version de l'app", async () => {
  await assertSucceeds(
    updateDoc(doc(adminDb(), "appConfig", "version"), {
      versionName: "1.0.2",
      versionCode: 2,
    })
  );
});

/* ----------------------------- Messages privés ----------------------------- */

test("les deux participants peuvent lire la conversation", async () => {
  await assertSucceeds(
    getDoc(doc(dbFor("alice"), "messages", "alice_bob", "chats", "m1"))
  );
  await assertSucceeds(
    getDoc(doc(dbFor("bob"), "messages", "alice_bob", "chats", "m1"))
  );
});

test("un tiers ne peut pas lire une conversation privée", async () => {
  await assertFails(
    getDoc(doc(dbFor("carol"), "messages", "alice_bob", "chats", "m1"))
  );
});

test("un participant peut envoyer un message", async () => {
  await assertSucceeds(
    addDoc(collection(dbFor("bob"), "messages", "alice_bob", "chats"), {
      from: "bob",
      text: "Salut Alice",
      createdAt: serverTimestamp(),
    })
  );
});

test("on ne peut pas envoyer un message sous l'identité d'un autre", async () => {
  await assertFails(
    addDoc(collection(dbFor("bob"), "messages", "alice_bob", "chats"), {
      from: "alice",
      text: "Usurpation",
      createdAt: serverTimestamp(),
    })
  );
});

test("un tiers ne peut pas écrire dans une conversation privée", async () => {
  await assertFails(
    addDoc(collection(dbFor("carol"), "messages", "alice_bob", "chats"), {
      from: "carol",
      text: "Intrusion",
      createdAt: serverTimestamp(),
    })
  );
});

/* --------------------------- Index des conversations --------------------------- */

async function seedConversation() {
  await assertSucceeds(
    setDoc(doc(dbFor("alice"), "conversations", "alice_bob"), {
      participants: ["alice", "bob"],
      names: { alice: "Alice", bob: "Bob" },
      lastMessage: "Salut Bob",
      lastAt: serverTimestamp(),
      lastSender: "alice",
      updatedAt: serverTimestamp(),
      unread: { alice: 0, bob: 1 },
    })
  );
}

test("les deux participants peuvent lire l'index de conversation", async () => {
  await seedConversation();
  await assertSucceeds(
    getDoc(doc(dbFor("alice"), "conversations", "alice_bob"))
  );
  await assertSucceeds(
    getDoc(doc(dbFor("bob"), "conversations", "alice_bob"))
  );
});

test("un tiers ne peut pas lire l'index de conversation", async () => {
  await seedConversation();
  await assertFails(
    getDoc(doc(dbFor("carol"), "conversations", "alice_bob"))
  );
});

test("un participant peut marquer la conversation comme lue", async () => {
  await seedConversation();
  await assertSucceeds(
    updateDoc(doc(dbFor("bob"), "conversations", "alice_bob"), {
      "unread.bob": 0,
    })
  );
});

test("un non-participant ne peut pas modifier l'index de conversation", async () => {
  await seedConversation();
  await assertFails(
    updateDoc(doc(dbFor("carol"), "conversations", "alice_bob"), {
      "unread.carol": 1,
    })
  );
});

test("on ne peut pas créer une conversation au nom d'un autre", async () => {
  await assertFails(
    setDoc(doc(dbFor("alice"), "conversations", "alice_bob"), {
      participants: ["bob", "carol"],
      names: { bob: "Bob", carol: "Carol" },
      lastMessage: "Faux",
      lastAt: serverTimestamp(),
      lastSender: "alice",
      updatedAt: serverTimestamp(),
      unread: { bob: 1, carol: 0 },
    })
  );
});

/* ------------------------------ Visites de l'app ------------------------------ */

const JOUR = "2026-12-09";

test("un membre connecté peut enregistrer une visite", async () => {
  await assertSucceeds(
    setDoc(
      doc(dbFor("alice"), "visites", JOUR),
      {
        date: JOUR,
        count: increment(1),
        visiteurs: { alice: true },
        lastAt: serverTimestamp(),
      },
      { merge: true }
    )
  );
});

test("un membre ne peut pas lire les statistiques de visites", async () => {
  await assertFails(getDoc(doc(dbFor("alice"), "visites", JOUR)));
});

test("l'administrateur peut lire les statistiques de visites", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "visites", JOUR), {
      date: JOUR,
      count: 5,
      visiteurs: { alice: true, bob: true },
      lastAt: new Date(),
    });
  });
  await assertSucceeds(getDoc(doc(adminDb(), "visites", JOUR)));
});

/* ------------------------ Régularisation des profils ------------------------ */

test("un membre peut régulariser sa ville et sa spécialité", async () => {
  await assertSucceeds(
    updateDoc(doc(dbFor("alice"), "users", "alice"), {
      ville: "Koudougou",
      specialite: "Dépannage",
    })
  );
});

test("une ville vide est refusée lors de la régularisation", async () => {
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice"), { ville: "" })
  );
});

test("une spécialité hors format est refusée", async () => {
  await assertFails(
    updateDoc(doc(dbFor("alice"), "users", "alice"), { specialite: 42 })
  );
});

/* ------------------------------ Signalements ------------------------------ */

const signaler = (db, extra = {}) =>
  addDoc(collection(db, "signalements"), {
    cibleType: "post",
    cibleId: "post1",
    cibleNom: "Alice · Pose d'un tableau",
    cibleAuteur: "alice",
    motif: "Contenu trompeur",
    details: "Le prix annoncé est faux.",
    auteurId: "bob",
    auteurName: "Bob",
    statut: "nouveau",
    createdAt: serverTimestamp(),
    ...extra,
  });

test("un membre peut signaler une publication", async () => {
  await assertSucceeds(signaler(dbFor("bob")));
});

test("un membre ne peut pas signaler au nom d'un autre", async () => {
  await assertFails(signaler(dbFor("bob"), { auteurId: "alice" }));
});

test("un motif de signalement inconnu est refusé", async () => {
  await assertFails(signaler(dbFor("bob"), { motif: "Motif inventé" }));
});

test("un signalement trop détaillé est refusé", async () => {
  await assertFails(signaler(dbFor("bob"), { details: "x".repeat(501) }));
});

const seedSignalement = async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "signalements", "s1"), {
      cibleType: "post",
      cibleId: "post1",
      cibleNom: "Alice · Pose d'un tableau",
      cibleAuteur: "alice",
      motif: "Contenu trompeur",
      details: "",
      auteurId: "bob",
      auteurName: "Bob",
      statut: "nouveau",
      createdAt: new Date(),
    });
  });
};

test("l'auteur d'un signalement peut le relire", async () => {
  await seedSignalement();
  await assertSucceeds(getDoc(doc(dbFor("bob"), "signalements", "s1")));
});

test("un membre sans rôle de modération ne lit pas la file de signalements", async () => {
  await seedSignalement();
  await assertFails(getDoc(doc(dbFor("alice"), "signalements", "s1")));
});

test("le responsable de la modération lit les signalements", async () => {
  await seedSignalement();
  await assertSucceeds(getDoc(doc(dbFor("modo"), "signalements", "s1")));
});

test("le responsable de la modération traite un signalement", async () => {
  await seedSignalement();
  await assertSucceeds(
    updateDoc(doc(dbFor("modo"), "signalements", "s1"), {
      statut: "traite",
      traitePar: "modo",
      traiteParName: "Modo",
      traiteAt: serverTimestamp(),
    })
  );
});

test("un membre ordinaire ne peut pas traiter un signalement", async () => {
  await seedSignalement();
  await assertFails(
    updateDoc(doc(dbFor("bob"), "signalements", "s1"), {
      statut: "traite",
      traitePar: "bob",
      traiteParName: "Bob",
      traiteAt: serverTimestamp(),
    })
  );
});

/* ---------------------- Vérification guidée (confiance) ---------------------- */

const dossierVerification = (extra = {}) => ({
  uid: "alice",
  nom: "Alice",
  role: "electricien",
  ville: "Ouagadougou",
  specialite: "Dépannage",
  identite: {
    typePiece: "CNIB",
    numeroPiece: "B1234567",
    photoUrl: "",
  },
  diplome: {
    intitule: "Électricité bâtiment",
    etablissement: "CFPE",
    annee: 2019,
    photoUrl: "",
  },
  experience: {
    annees: 6,
    references: "Chantier villa 4 pièces",
    zones: "Ouagadougou",
  },
  engagement: true,
  statut: "soumise",
  niveau: 0,
  motifRefus: "",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...extra,
});

test("un électricien dépose son dossier de vérification", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("alice"), "verifications", "alice"), dossierVerification())
  );
});

test("on ne peut pas déposer un dossier au nom d'un autre", async () => {
  await assertFails(
    setDoc(doc(dbFor("bob"), "verifications", "alice"), dossierVerification())
  );
});

test("un numéro de pièce trop court est refusé", async () => {
  await assertFails(
    setDoc(
      doc(dbFor("alice"), "verifications", "alice"),
      dossierVerification({
        identite: { typePiece: "CNIB", numeroPiece: "12", photoUrl: "" },
      })
    )
  );
});

test("un dossier sans engagement est refusé", async () => {
  await assertFails(
    setDoc(
      doc(dbFor("alice"), "verifications", "alice"),
      dossierVerification({ engagement: false })
    )
  );
});

const seedVerification = async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "verifications", "alice"), {
      ...dossierVerification(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });
};

test("le responsable de la validation attribue un niveau de confiance", async () => {
  await seedVerification();
  await assertSucceeds(
    updateDoc(doc(dbFor("valideur"), "verifications", "alice"), {
      statut: "validee",
      niveau: 2,
      validePar: "valideur",
      valideParName: "Valideur",
      valideAt: serverTimestamp(),
    })
  );
});

test("un membre peut mettre à jour un dossier déjà validé", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "verifications", "alice"), {
      ...dossierVerification(),
      statut: "validee",
      niveau: 2,
      validePar: "valideur",
      valideParName: "Valideur",
      valideAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });
  await assertSucceeds(
    setDoc(
      doc(dbFor("alice"), "verifications", "alice"),
      {
        nom: "Alice",
        ville: "Ouagadougou",
        specialite: "Dépannage",
        identite: {
          typePiece: "CNIB",
          numeroPiece: "B1234567",
          photoUrl: "",
        },
        diplome: {
          intitule: "Électricité bâtiment",
          etablissement: "CFPE",
          annee: 2019,
          photoUrl: "",
        },
        experience: {
          annees: 7,
          references: "Deux chantiers récents",
          zones: "Ouagadougou, Koudougou",
        },
        engagement: true,
        statut: "soumise",
        niveau: 0,
        motifRefus: "",
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    )
  );
});

test("un membre ne peut pas s'attribuer un niveau de confiance", async () => {
  await seedVerification();
  await assertFails(
    updateDoc(doc(dbFor("alice"), "verifications", "alice"), {
      statut: "validee",
      niveau: 3,
      updatedAt: serverTimestamp(),
    })
  );
});

test("un membre ordinaire ne peut pas valider une vérification", async () => {
  await seedVerification();
  await assertFails(
    updateDoc(doc(dbFor("bob"), "verifications", "alice"), {
      statut: "validee",
      niveau: 3,
      validePar: "bob",
      valideParName: "Bob",
      valideAt: serverTimestamp(),
    })
  );
});

test("le valideur met à jour le niveau de confiance du profil", async () => {
  await assertSucceeds(
    updateDoc(doc(dbFor("valideur"), "users", "alice"), {
      verificationNiveau: 2,
      verificationStatut: "validee",
      verificationPar: "valideur",
      verificationAt: serverTimestamp(),
    })
  );
});

test("le valideur ne peut pas changer le rôle d'un membre", async () => {
  await assertFails(
    updateDoc(doc(dbFor("valideur"), "users", "alice"), { role: "admin" })
  );
});

test("le valideur ne peut pas modifier le compte administrateur", async () => {
  await assertFails(
    updateDoc(doc(dbFor("valideur"), "users", "admin-uid"), {
      approved: false,
    })
  );
});

test("le valideur approuve une inscription en attente", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "users", "nouveau"), {
      name: "Nouveau",
      email: "nouveau@test.com",
      approved: false,
      role: "electricien",
      ville: "Koudougou",
      bio: "",
      fcmTokens: [],
      createdAt: new Date(),
    });
  });
  await assertSucceeds(
    updateDoc(doc(dbFor("valideur"), "users", "nouveau"), { approved: true })
  );
});

/* ------------------------------ Responsables ------------------------------ */

test("le responsable des publications peut publier une version", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("editeur"), "appConfig", "version"), {
      latestVersionCode: 57,
      latestVersionName: "1.0.57",
      apkUrl: "https://example.com/app.apk",
      bundleUrl: "https://example.com/www.zip",
      bundleVersion: 57,
      minNativeCode: 0,
    })
  );
});

test("un membre ordinaire ne peut pas publier une version", async () => {
  await assertFails(
    setDoc(doc(dbFor("alice"), "appConfig", "version"), {
      latestVersionCode: 99,
      latestVersionName: "9.9.9",
    })
  );
});

test("le responsable des missions lit une demande terminée", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "demandes", "d-terminee"), {
      clientId: "claire",
      clientName: "Claire",
      clientPhone: "",
      type: "depannage",
      description: "Tableau réparé",
      ville: "Ouagadougou",
      quartier: "Tanghin",
      position: null,
      statut: "terminee",
      assignedTo: "bob",
      assignedToName: "Bob",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });
  await assertSucceeds(
    getDoc(doc(dbFor("gestionnaire"), "demandes", "d-terminee"))
  );
  await assertFails(getDoc(doc(dbFor("alice"), "demandes", "d-terminee")));
});



