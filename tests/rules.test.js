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

test("une inscription crée un profil non approuvé", async () => {
  await assertSucceeds(
    setDoc(doc(dbFor("carol", { email: "carol@test.com" }), "users", "carol"), {
      name: "Carol",
      email: "carol@test.com",
      approved: false,
      role: "electricien",
      ville: "Banfora",
      bio: "",
      createdAt: serverTimestamp(),
    })
  );
});

test("une inscription qui s'auto-approuve est refusée", async () => {
  await assertFails(
    setDoc(doc(dbFor("dave", { email: "dave@test.com" }), "users", "dave"), {
      name: "Dave",
      email: "dave@test.com",
      approved: true,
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
