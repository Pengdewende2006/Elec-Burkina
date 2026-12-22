import { useState, useEffect, useRef, useMemo } from "react";
import { auth, signInWithGoogle, db } from "./firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  limitToLast,
  arrayUnion,
  arrayRemove,
  increment,
  serverTimestamp,
  setDoc,
  getDoc,
  deleteField,
  deleteDoc
} from "firebase/firestore";
import {
  Home,
  Users,
  MessageCircle,
  ShieldCheck,
  Heart,
  MessageSquare,
  Send,
  ArrowLeft,
  X,
  Camera,
  Megaphone,
  MapPin,
  Search,
  Clock,
  LogOut,
  Mail,
  Lock,
  User,
  Briefcase,
  ChevronRight,
  Download,
  RefreshCw,
  Loader2,
  CheckCircle2,
  Sparkles,
  ImageIcon,
  Zap,
  Wrench,
  Sun,
  Pencil,
  UserCheck,
  ClipboardList,
  BadgeCheck,
  XCircle,
  Plus,
  Trash2,
  Bell,
  Star,
  Map as MapIcon,
  LayoutDashboard,
  Phone,
  Radio,
  Flag,
  ShieldAlert,
  FileCheck,
  Award
} from "lucide-react";
import { initPush, notifyUser, notifyAll } from "./push";
import { uploadPhoto } from "./images";
import DimZagre from "./dimzagre/DimZagre";
import CarteElectriciens from "./client/Carte";
import {
  ClientHome,
  DemandeSheet,
  DemandesClient,
  InterventionsElectricien,
  DiscussionDemandeSheet,
  OuvrirLitigeSheet,
  DeciderLitigeSheet,
  DiscussionsDemandes,
  LitigeBloc,
} from "./client/EspaceClient";
import DashboardPilotage from "./client/Pilotage";
import {
  ListeConversations,
  NouveauMessageSheet,
} from "./client/Messagerie";
import CompletionProfil from "./client/CompletionProfil";
import {
  estEnLigne,
  formatFCFA,
  jourISO,
  lienWhatsApp,
  normaliserVille,
  specialiteCanonique,
  toDateSafe,
  villeCanonique,
  SPECIALITES,
  VILLES_NOMS,
} from "./client/helpers";
import {
  checkForUpdate,
  checkBundleUpdate,
  diagnosticMiseAJour,
  fetchLatestRelease,
  publishVersion,
  openUpdate,
  PREMIERE_VERSION_CHECKSUM
} from "./update";
import { Capacitor } from "@capacitor/core";
import { App as AppNative } from "@capacitor/app";
import {
  C,
  T,
  R,
  SHADOW,
  FONT_DISPLAY,
  S as LAYOUT,
  timeAgo
} from "./theme";
import {
  Logo,
  Wordmark,
  GoogleMark,
  Avatar,
  Button,
  IconButton,
  Field,
  Select,
  TextArea,
  Card,
  Badge,
  SectionTitle,
  EmptyState,
  Divider,
  Toast,
  Sheet
} from "./ui";

const ADMIN_EMAIL = "emailnabonswendepourde@gmail.com";

// Travaux qu'un administrateur peut confier à un responsable.
// Les responsables peuvent aussi recevoir des travaux libres en plus.
const TACHES_RESPONSABLE = [
  "Modération du fil",
  "Validation des profils",
  "Gestion des missions",
  "Support aux membres",
  "Animation du réseau",
  "Publication des mises à jour",
];

// Motifs proposés lors d'un signalement.
const MOTIFS_SIGNALEMENT = [
  "Contenu trompeur",
  "Harcèlement ou insulte",
  "Arnaque ou demande suspecte",
  "Faux profil",
  "Contenu inapproprié",
  "Autre",
];

// Niveaux de confiance attribués après vérification guidée.
const NIVEAUX_CONFIANCE = {
  1: { label: "Identité vérifiée", tone: "info" },
  2: { label: "Professionnel vérifié", tone: "success" },
  3: { label: "Partenaire de confiance", tone: "accent" },
};

// Outils du responsable, associés aux travaux que l'administrateur confie.
const OUTILS_RESPONSABLE = {
  "Modération du fil": {
    description: "Examiner les signalements et traiter les contenus douteux.",
    icon: ShieldAlert,
  },
  "Validation des profils": {
    description: "Approuver les inscriptions, les profils et les vérifications.",
    icon: UserCheck,
  },
  "Gestion des missions": {
    description: "Suivre les demandes d'intervention du réseau.",
    icon: ClipboardList,
  },
  "Support aux membres": {
    description: "Répondre aux membres et les orienter.",
    icon: MessageCircle,
  },
  "Animation du réseau": {
    description: "Suivre la vie du réseau, ville par ville.",
    icon: Users,
  },
  "Publication des mises à jour": {
    description: "Publier le dernier paquet web préparé par GitHub.",
    icon: Download,
  },
};

/* ================================================================== */
/* Application                                                         */
/* ================================================================== */

/* Lie la largeur d'écran à un booléen (navigation bureau / mobile). */
function useMediaQuery(query) {
  const [correspond, setCorrespond] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : false
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const media = window.matchMedia(query);
    const surChangement = (e) => setCorrespond(e.matches);
    setCorrespond(media.matches);
    media.addEventListener("change", surChangement);
    return () => media.removeEventListener("change", surChangement);
  }, [query]);
  return correspond;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeTab, setActiveTab] = useState("feed");
  const [activeTool, setActiveTool] = useState(null);
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({
    name: "",
    ville: "",
    specialite: "",
    phone: "",
    role: "electricien",
    email: "",
    password: "",
  });
  const [newPost, setNewPost] = useState("");
  const [postType, setPostType] = useState("post");
  const [postImages, setPostImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [chatWith, setChatWith] = useState(null);
  const [newMsg, setNewMsg] = useState("");
  const [notification, setNotification] = useState(null);
  const [viewProfile, setViewProfile] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentInputs, setCommentInputs] = useState({});
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updateHidden, setUpdateHidden] = useState(false);
  const [otaProgress, setOtaProgress] = useState(null);
  const majEnCoursRef = useRef(false);
  const [ghRelease, setGhRelease] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [changementsNatifs, setChangementsNatifs] = useState(false);
  const [search, setSearch] = useState("");
  const [posting, setPosting] = useState(false);
  const [feedLimit, setFeedLimit] = useState(20);
  const [chatLimit, setChatLimit] = useState(50);
  const [responsableOpen, setResponsableOpen] = useState(false);
  const [responsableEdit, setResponsableEdit] = useState(null);
  const [filtreVille, setFiltreVille] = useState("");
  const [filtreSpecialite, setFiltreSpecialite] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [notifsOpen, setNotifsOpen] = useState(false);
  const [demandeOpen, setDemandeOpen] = useState(false);
  const [demandeType, setDemandeType] = useState("depannage");
  const [notation, setNotation] = useState(null);
  const [signalements, setSignalements] = useState([]);
  const [signalementCible, setSignalementCible] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [verifOpen, setVerifOpen] = useState(false);
  const [maVerification, setMaVerification] = useState(null);
  const [demandesActives, setDemandesActives] = useState([]);
  const [demandesAssignees, setDemandesAssignees] = useState([]);
  const [demandesLitiges, setDemandesLitiges] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [nouveauMessageOpen, setNouveauMessageOpen] = useState(false);
  const [discussionDemande, setDiscussionDemande] = useState(null);
  const [discussionMessages, setDiscussionMessages] = useState([]);
  const [discussionTexte, setDiscussionTexte] = useState("");
  const [discussionEnvoi, setDiscussionEnvoi] = useState(false);
  const [litigePour, setLitigePour] = useState(null);
  const [litigeDecisionPour, setLitigeDecisionPour] = useState(null);
  const [visites, setVisites] = useState([]);
  const visiteEnvoyeeRef = useRef(false);
  const fileRef = useRef();
  const showNotifRef = useRef(null);
  const chatEndRef = useRef(null);
  const estGrandEcran = useMediaQuery("(min-width: 1024px)");

  const showNotif = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };
  showNotifRef.current = showNotif;

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (postImages.length + files.length > 4) {
      showNotif("Maximum 4 photos", "error");
      return;
    }
    setUploading(true);
    try {
      for (const file of files) {
        // On compresse avant l'envoi : 4 à 8 Mo deviennent ~200 Ko.
        const url = await uploadPhoto(file);
        setPostImages(prev => [...prev, url]);
      }
    } catch (err) {
      showNotif("Envoi de photo impossible", "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      try {
        if (u) {
          setUser(u);
          const snap = await getDoc(doc(db, "users", u.uid));
          if (snap.exists()) {
            setProfile({ id: u.uid, ...snap.data() });
          }
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (e) {
        console.log("Erreur auth:", e);
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Le profil de l'utilisateur connecté reste synchronisé : une approbation
  // ou une modification est visible sans recharger l'application.
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      doc(db, "users", user.uid),
      (snap) => {
        if (snap.exists()) setProfile({ id: user.uid, ...snap.data() });
      },
      (e) => console.log("profil:", e.code)
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    initPush(
      user.uid,
      (data) => {
        if (!data) return;
        if (data.route === "messages") {
          setActiveTab("messages");
        } else if (data.route === "outils") {
          setActiveTool(null);
          setActiveTab("outils");
        } else if (data.route === "admin") {
          setActiveTab("admin");
        } else {
          setActiveTool(null);
          setActiveTab("feed");
        }
      },
      ({ title, body }) => showNotifRef.current(`${title} — ${body}`)
    );
  }, [user]);

  // Mise à jour « à chaud » : si l'administrateur a publié un nouveau
  // paquet web, on le télécharge (barre de progression) puis on relance
  // l'interface automatiquement. Aucune installation d'APK n'est alors
  // nécessaire pour les changements d'interface ou de logique.
  const verifierMiseAJour = async () => {
    if (majEnCoursRef.current) return;
    majEnCoursRef.current = true;
    try {
      const bundle = await checkBundleUpdate((pct) => setOtaProgress(pct));
      if (bundle) return; // l'interface redémarre avec le nouveau paquet
      setOtaProgress(null);
      const next = await checkForUpdate().catch(() => null);
      setUpdateInfo(next);
    } finally {
      majEnCoursRef.current = false;
    }
  };

  useEffect(() => {
    verifierMiseAJour();

    // Au retour au premier plan, on revérifie : une mise à jour publiée
    // pendant que l'application était en arrière-plan s'applique aussitôt.
    let handle = null;
    if (Capacitor.isNativePlatform()) {
      AppNative.addListener("appStateChange", ({ isActive }) => {
        if (isActive) verifierMiseAJour();
      })
        .then((h) => {
          handle = h;
        })
        .catch(() => {});
    }
    return () => {
      try {
        handle?.remove();
      } catch (e) {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setUsers([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, "users"),
      (snap) => setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (e) => console.log("users:", e.code)
    );
    return () => unsub();
  }, [user]);

  // Historique des notifications de l'utilisateur (sous-collection personnelle).
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, "users", user.uid, "notifications"),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (e) => console.log("notifications:", e.code)
    );
    return () => unsub();
  }, [user]);

  // Présence : un signe de vie toutes les deux minutes. Le tableau de bord
  // admin et la carte considèrent un membre « en ligne » s'il a été vu
  // récemment (moins de 8 minutes). Quand l'application passe en arrière-plan,
  // on le marque hors ligne pour ne pas gonfler le compteur.
  useEffect(() => {
    if (!user || !profile?.approved) return;
    const ref = doc(db, "users", user.uid);
    const visible = () =>
      typeof document === "undefined" || !document.hidden;
    const battre = (force = false) => {
      if (!force && !visible()) return;
      updateDoc(ref, { online: true, lastSeen: serverTimestamp() }).catch(
        () => {}
      );
    };
    const surVisibilite = () => {
      if (visible()) {
        battre(true);
      } else {
        updateDoc(ref, { online: false }).catch(() => {});
      }
    };
    battre(true);
    const timer = setInterval(() => battre(false), 120000);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", surVisibilite);
    }
    return () => {
      clearInterval(timer);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", surVisibilite);
      }
      updateDoc(ref, { online: false }).catch(() => {});
    };
  }, [user, profile?.approved]);

  // Une ouverture de l'application = une visite du jour (compteur + membre
  // unique). Enregistré une seule fois par session.
  useEffect(() => {
    if (!user || !profile?.approved || visiteEnvoyeeRef.current) return;
    visiteEnvoyeeRef.current = true;
    const jour = jourISO();
    setDoc(
      doc(db, "visites", jour),
      {
        date: jour,
        count: increment(1),
        visiteurs: { [user.uid]: true },
        lastAt: serverTimestamp(),
      },
      { merge: true }
    ).catch((e) => console.log("visites:", e.code));
  }, [user, profile?.approved]);

  // Index des conversations : seules celles où je participe. Le tri par
  // dernier message est fait côté client (pas d'index composite requis).
  useEffect(() => {
    if (!user || !profile?.approved) {
      setConversations([]);
      return;
    }
    const q = query(
      collection(db, "conversations"),
      where("participants", "array-contains", user.uid),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        data.sort((a, b) => {
          const ta = toDateSafe(a.lastAt)?.getTime() || 0;
          const tb = toDateSafe(b.lastAt)?.getTime() || 0;
          return tb - ta;
        });
        setConversations(data);
      },
      (e) => console.log("conversations:", e.code)
    );
    return () => unsub();
  }, [user, profile?.approved]);

  // Statistiques de visites (admin uniquement, la règle le vérifie aussi).
  useEffect(() => {
    if (!user || profile?.role !== "admin") {
      setVisites([]);
      return;
    }
    const q = query(
      collection(db, "visites"),
      orderBy("date", "desc"),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => setVisites(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.log("visites:", e.code)
    );
    return () => unsub();
  }, [user, profile?.role]);

  // Signalements : seuls l'administrateur et les responsables chargés de la
  // modération voient la file d'attente.
  useEffect(() => {
    const taches = profile?.responsable?.taches || [];
    const moderateur =
      profile?.role === "admin" || taches.includes("Modération du fil");
    if (!user || !moderateur) {
      setSignalements([]);
      return;
    }
    const q = query(
      collection(db, "signalements"),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => setSignalements(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.log("signalements:", e.code)
    );
    return () => unsub();
  }, [user, profile?.role, profile?.responsable?.taches?.join("|")]);

  // Vérifications guidées à examiner : administrateur et responsables chargés
  // de la validation des profils.
  useEffect(() => {
    const taches = profile?.responsable?.taches || [];
    const valideur =
      profile?.role === "admin" || taches.includes("Validation des profils");
    if (!user || !valideur) {
      setVerifications([]);
      return;
    }
    const q = query(
      collection(db, "verifications"),
      where("statut", "==", "soumise"),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => setVerifications(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.log("verifications:", e.code)
    );
    return () => unsub();
  }, [user, profile?.role, profile?.responsable?.taches?.join("|")]);

  // Sa propre vérification : pour afficher l'état exact dans le profil.
  useEffect(() => {
    if (!user) {
      setMaVerification(null);
      return;
    }
    let vivant = true;
    getDoc(doc(db, "verifications", user.uid))
      .then((snap) => {
        if (vivant) {
          setMaVerification(
            snap.exists() ? { id: snap.id, ...snap.data() } : null
          );
        }
      })
      .catch((e) => console.log("maVerification:", e.code));
    return () => {
      vivant = false;
    };
  }, [user, profile?.verificationStatut]);

  // Demandes d'intervention : le client voit les siennes, l'électricien les
  // demandes ouvertes + celles qui lui sont attribuées, l'admin voit tout.
  useEffect(() => {
    if (!user || !profile?.approved) {
      setDemandesActives([]);
      setDemandesAssignees([]);
      setDemandesLitiges([]);
      return;
    }
    const base = collection(db, "demandes");
    const role = profile.role;
    const gestionnaireMissions = (profile.responsable?.taches || []).includes(
      "Gestion des missions"
    );
    if (!gestionnaireMissions) setDemandesLitiges([]);
    let requetes;
    if (role === "admin") {
      requetes = [query(base, orderBy("createdAt", "desc"), limit(150))];
    } else if (role === "client") {
      requetes = [query(base, where("clientId", "==", user.uid))];
    } else {
      requetes = [
        query(base, where("statut", "in", ["ouverte", "acceptee"])),
        query(base, where("assignedTo", "==", user.uid)),
      ];
      // Les responsables des missions doivent retrouver les litiges même
      // lorsqu'ils ne sont pas l'électricien attribué.
      if (gestionnaireMissions) {
        requetes.push(
          query(
            base,
            where("litigeStatut", "in", [
              "ouvert",
              "en_examen",
              "resolu",
              "rejete",
            ])
          )
        );
      }
    }
    const unsubs = requetes.map((q, index) =>
      onSnapshot(
        q,
        (snap) => {
          const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (role === "admin" || role === "client") {
            setDemandesActives(data);
          } else if (index === 0) {
            setDemandesActives(data);
          } else if (index === 1) {
            setDemandesAssignees(data);
          } else {
            setDemandesLitiges(data);
          }
        },
        (e) => console.log("demandes:", e.code)
      )
    );
    return () => unsubs.forEach((u) => u());
  }, [user, profile?.approved, profile?.role, profile?.responsable]);

  useEffect(() => {
    if (!user) {
      setPosts([]);
      return;
    }
    // On ne charge que les 20 dernières publications, puis on allonge la
    // fenêtre à la demande : le fil reste rapide même avec des milliers de posts.
    const q = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc"),
      limit(feedLimit)
    );
    const unsub = onSnapshot(
      q,
      (snap) => setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (e) => console.log("posts:", e.code)
    );
    return () => unsub();
  }, [user, feedLimit]);

  useEffect(() => {
    if (!user || !chatWith) {
      setMessages([]);
      return;
    }
    // Seuls les 50 derniers messages sont chargés ; les plus anciens arrivent
    // à la demande pour ne pas garder toute la conversation en mémoire.
    const key = [user.uid, chatWith.id].sort().join("_");
    const q = query(
      collection(db, "messages", key, "chats"),
      orderBy("createdAt", "asc"),
      limitToLast(chatLimit)
    );
    const unsub = onSnapshot(
      q,
      (snap) => setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (e) => console.log("chats:", e.code)
    );
    return () => unsub();
  }, [user, chatWith, chatLimit]);

  // Défilement vers le bas uniquement quand un nouveau message arrive
  // (pas quand on charge l'historique plus ancien).
  const dernierMessageId = messages.length
    ? messages[messages.length - 1].id
    : null;

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [dernierMessageId, chatWith]);

  // Fil de discussion lié à la demande ouverte (devis, intervention, litige).
  useEffect(() => {
    if (!user || !discussionDemande?.id) {
      setDiscussionMessages([]);
      return;
    }
    const q = query(
      collection(db, "demandes", discussionDemande.id, "messages"),
      orderBy("createdAt", "asc"),
      limit(200)
    );
    const unsub = onSnapshot(
      q,
      (snap) =>
        setDiscussionMessages(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        ),
      (e) => console.log("demande messages:", e.code)
    );
    return () => unsub();
  }, [user, discussionDemande?.id]);

  // Tant que la discussion est ouverte, les nouveaux messages sont lus.
  // On se base sur `discussionDemande` (état local) : `demandes` est déclaré
  // plus bas dans le composant et ne peut pas être lu ici sans casser le
  // premier rendu.
  useEffect(() => {
    if (!user || !discussionDemande?.id || !discussionMessages.length) return;
    const participe =
      discussionDemande.clientId === user.uid ||
      discussionDemande.assignedTo === user.uid;
    if (!participe) return;
    updateDoc(doc(db, "demandes", discussionDemande.id), {
      [`messagesUnread.${user.uid}`]: 0,
    }).catch(() => {});
  }, [user, discussionDemande, discussionMessages.length]);

  const handleLogin = async () => {
    if (!loginData.email || !loginData.password) {
      showNotif("Renseigne ton email et ton mot de passe", "error");
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, loginData.email, loginData.password);
    } catch (e) {
      showNotif("Email ou mot de passe incorrect", "error");
    }
  };

  const handleGoogle = async () => {
    try {
      const u = await signInWithGoogle();
      const snap = await getDoc(doc(db, "users", u.uid));
      if (!snap.exists()) {
        const nom = u.displayName || (u.email || "").split("@")[0] || "Membre";
        await setDoc(doc(db, "users", u.uid), {
          name: nom,
          email: u.email,
          avatar: nom.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
          ville: "",
          specialite: "",
          phone: "",
          bio: "",
          approved: true,
          role: u.email === ADMIN_EMAIL ? "admin" : "electricien",
          online: true,
          disponible: true,
          createdAt: serverTimestamp()
        });
      }
    } catch (e) {
      if (
        e?.code === "auth/popup-closed-by-user" ||
        e?.code === "auth/cancelled-popup-request" ||
        e?.message === "User cancelled flow"
      ) {
        return;
      }
      console.log("Google:", e?.code || e?.message || e);
      showNotif("Erreur connexion Google", "error");
    }
  };

  const handleRegister = async () => {
    const estClient = registerData.role === "client";
    if (!registerData.name || !registerData.ville || !registerData.email) {
      showNotif("Remplis tous les champs", "error");
      return;
    }
    if (!estClient && !registerData.specialite.trim()) {
      showNotif("Indique ta spécialité", "error");
      return;
    }
    try {
      const result = await createUserWithEmailAndPassword(auth, registerData.email, registerData.password);
      const estAdmin = registerData.email === ADMIN_EMAIL;
      await setDoc(doc(db, "users", result.user.uid), {
        name: registerData.name,
        email: registerData.email,
        avatar: registerData.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
        ville: registerData.ville,
        specialite: estClient ? "" : registerData.specialite || "Électricité générale",
        phone: registerData.phone || "",
        bio: "",
        approved: true,
        role: estAdmin ? "admin" : estClient ? "client" : "electricien",
        online: false,
        disponible: true,
        createdAt: serverTimestamp()
      });
      showNotif(
        estClient
          ? "Bienvenue ! Votre espace client est prêt."
          : "Bienvenue ! Ton compte électricien est actif immédiatement."
      );
    } catch (e) {
      showNotif("Erreur : " + e.message, "error");
    }
  };

  const approveUser = async (userId) => {
    await updateDoc(doc(db, "users", userId), { approved: true });
    showNotif("Électricien approuvé !");
    notifyUser({
      toUid: userId,
      type: "approval",
      title: "Compte approuvé",
      body: "Ton profil a été validé. Tu peux maintenant accéder au réseau ElecBurkina.",
      data: { route: "profile" },
    });
  };

  // Modification du profil : on n'écrit plus directement les informations
  // publiques. La demande est stockée dans `pendingProfile` et l'administrateur
  // l'applique (ou la refuse) depuis l'onglet Admin.
  const saveProfile = async (donnees) => {
    const uid = user.uid;
    await updateDoc(doc(db, "users", uid), {
      pendingProfile: {
        name: (donnees.name || "").trim(),
        ville: (donnees.ville || "").trim(),
        specialite: (donnees.specialite || "").trim(),
        phone: (donnees.phone || "").trim(),
        bio: (donnees.bio || "").trim(),
        requestedAt: serverTimestamp(),
        requestedBy: uid,
      },
    });
    showNotif("Demande envoyée : en attente de validation.");
  };

  const approveProfileChange = async (membre) => {
    const p = membre.pendingProfile || {};
    const maj = {
      name: p.name || membre.name || "",
      ville: p.ville ?? membre.ville ?? "",
      specialite: p.specialite ?? membre.specialite ?? "",
      phone: p.phone ?? membre.phone ?? "",
      bio: p.bio ?? membre.bio ?? "",
      pendingProfile: deleteField(),
      profileApprovedAt: serverTimestamp(),
    };
    try {
      await updateDoc(doc(db, "users", membre.id), maj);
      setViewProfile((v) =>
        v && v.id === membre.id ? { ...v, ...maj, pendingProfile: undefined } : v
      );
      showNotif(`Profil de ${maj.name} validé`);
      notifyUser({
        toUid: membre.id,
        type: "approval",
        title: "Profil validé",
        body: "Tes nouvelles informations sont maintenant visibles.",
        data: { route: "profile" },
      });
    } catch (e) {
      showNotif("Validation impossible", "error");
    }
  };

  const rejectProfileChange = async (membre) => {
    try {
      await updateDoc(doc(db, "users", membre.id), {
        pendingProfile: deleteField(),
        profileRejectedAt: serverTimestamp(),
      });
      setViewProfile((v) =>
        v && v.id === membre.id ? { ...v, pendingProfile: undefined } : v
      );
      showNotif("Demande de modification refusée");
      notifyUser({
        toUid: membre.id,
        type: "approval",
        title: "Profil non validé",
        body: "Un administrateur a refusé ta demande de modification.",
        data: { route: "profile" },
      });
    } catch (e) {
      showNotif("Refus impossible", "error");
    }
  };

  const toggleVerified = async (membre) => {
    const valeur = !membre.verified;
    try {
      await updateDoc(doc(db, "users", membre.id), { verified: valeur });
      setViewProfile((v) =>
        v && v.id === membre.id ? { ...v, verified: valeur } : v
      );
      setUsers((liste) =>
        liste.map((u) => (u.id === membre.id ? { ...u, verified: valeur } : u))
      );
      showNotif(valeur ? "Membre vérifié" : "Badge vérifié retiré");
    } catch (e) {
      showNotif("Action impossible", "error");
    }
  };

  // Nomination d'un responsable avec des travaux précis.
  const saveResponsable = async (membreId, { titre, taches }) => {
    if (!membreId) return;
    const responsable = {
      titre: (titre || "").trim() || "Responsable",
      taches: (taches || []).filter(Boolean).slice(0, 12),
      assignedAt: serverTimestamp(),
      assignedBy: user.uid,
    };
    try {
      await updateDoc(doc(db, "users", membreId), { responsable });
      setResponsableOpen(false);
      setResponsableEdit(null);
      setViewProfile((v) =>
        v && v.id === membreId ? { ...v, responsable } : v
      );
      showNotif(`${responsable.titre} nommé`);
      notifyUser({
        toUid: membreId,
        type: "approval",
        title: "Nouvelle responsabilité",
        body: `Tu es nommé « ${responsable.titre} ». Ouvre ton profil pour voir tes travaux.`,
        data: { route: "profile" },
      });
    } catch (e) {
      showNotif("Nomination impossible", "error");
    }
  };

  const removeResponsable = async (membre) => {
    try {
      await updateDoc(doc(db, "users", membre.id), {
        responsable: deleteField(),
      });
      setResponsableOpen(false);
      setResponsableEdit(null);
      setViewProfile((v) =>
        v && v.id === membre.id ? { ...v, responsable: undefined } : v
      );
      showNotif("Responsable retiré");
    } catch (e) {
      showNotif("Retrait impossible", "error");
    }
  };

  /* ---------------- Signalements et confiance ---------------- */

  // Ouvre la fenêtre de signalement pour un contenu précis.
  const ouvrirSignalement = (cible) => {
    if (!cible) return;
    setSignalementCible(cible);
  };

  const envoyerSignalement = async ({ motif, details }) => {
    const cible = signalementCible;
    if (!cible || !user) return;
    try {
      await addDoc(collection(db, "signalements"), {
        cibleType: cible.type,
        cibleId: String(cible.id || "").slice(0, 120),
        cibleNom: String(cible.nom || "").slice(0, 120),
        cibleAuteur: String(cible.auteur || "").slice(0, 120),
        motif,
        details: String(details || "").slice(0, 500),
        auteurId: user.uid,
        auteurName: String(profile.name || "").slice(0, 80),
        statut: "nouveau",
        createdAt: serverTimestamp(),
      });
      setSignalementCible(null);
      showNotif("Signalement transmis. Merci pour ta vigilance.");
    } catch (e) {
      showNotif("Signalement impossible", "error");
    }
  };

  const traiterSignalement = async (s, statut) => {
    try {
      await updateDoc(doc(db, "signalements", s.id), {
        statut,
        traitePar: user.uid,
        traiteParName: profile.name || "",
        traiteAt: serverTimestamp(),
      });
      showNotif(
        statut === "traite"
          ? "Signalement traité"
          : "Signalement classé sans suite"
      );
    } catch (e) {
      showNotif("Action impossible", "error");
    }
  };

  // Envoi (ou renvoi) du dossier de vérification guidée.
  const envoyerVerification = async (donnees) => {
    if (!user) return;
    const corps = {
      uid: user.uid,
      nom: String(profile.name || "").slice(0, 80),
      role: profile.role,
      ville: String(profile.ville || "").slice(0, 80),
      specialite: String(profile.specialite || "").slice(0, 80),
      identite: {
        typePiece: donnees.typePiece || "CNIB",
        numeroPiece: String(donnees.numeroPiece || "").slice(0, 60),
        photoUrl: donnees.photoIdentite || "",
      },
      diplome: {
        intitule: String(donnees.diplome || "").slice(0, 120),
        etablissement: String(donnees.etablissement || "").slice(0, 120),
        annee: Math.max(0, Math.min(2100, Number(donnees.annee) || 0)),
        photoUrl: donnees.photoDiplome || "",
      },
      experience: {
        annees: Math.max(0, Math.min(60, Number(donnees.annees) || 0)),
        references: String(donnees.references || "").slice(0, 500),
        zones: String(donnees.zones || "").slice(0, 200),
      },
      engagement: true,
      statut: "soumise",
      niveau: 0,
      motifRefus: "",
      updatedAt: serverTimestamp(),
    };
    // uid, rôle et date de création ne changent jamais après le dépôt :
    // seuls les pièces du dossier et le statut sont réécrits.
    const { uid, role, ...dossier } = corps;
    try {
      await setDoc(
        doc(db, "verifications", user.uid),
        maVerification
          ? dossier
          : { ...corps, createdAt: serverTimestamp() },
        { merge: true }
      );
      setMaVerification({ id: user.uid, ...corps });
      setVerifOpen(false);
      showNotif("Vérification envoyée : un responsable va l'examiner.");
      users
        .filter(
          (u) =>
            u.role === "admin" ||
            (u.responsable?.taches || []).includes("Validation des profils")
        )
        .forEach((u) =>
          notifyUser({
            toUid: u.id,
            type: "review",
            title: "Nouvelle vérification à examiner",
            body: `${profile.name || "Un membre"} a envoyé son dossier de confiance.`,
            data: { route: "admin" },
          })
        );
    } catch (e) {
      showNotif("Envoi de la vérification impossible", "error");
    }
  };

  // Attribution d'un niveau de confiance (0 = refus).
  const validerVerification = async (v, niveau) => {
    const statut = niveau > 0 ? "validee" : "refusee";
    try {
      await updateDoc(doc(db, "verifications", v.uid), {
        statut,
        niveau,
        validePar: user.uid,
        valideParName: profile.name || "",
        valideAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "users", v.uid), {
        verificationNiveau: niveau,
        verificationStatut: statut,
        verificationPar: user.uid,
        verificationAt: serverTimestamp(),
      });
      showNotif(
        niveau > 0 ? "Niveau de confiance attribué" : "Vérification refusée"
      );
      notifyUser({
        toUid: v.uid,
        type: "review",
        title: niveau > 0 ? "Vérification validée" : "Vérification à revoir",
        body:
          niveau > 0
            ? `Ton profil obtient le niveau « ${
                NIVEAUX_CONFIANCE[niveau]?.label || "vérifié"
              } ».`
            : "Un responsable a examiné ta vérification et demande des précisions.",
        data: { route: "profile" },
      });
    } catch (e) {
      showNotif("Validation impossible", "error");
    }
  };

  // Création d'une demande de dépannage ou d'installation (espace client).
  const creerDemande = async (donnees) => {
    const ref = await addDoc(collection(db, "demandes"), {
      clientId: user.uid,
      clientName: profile.name || "Client",
      clientPhone: donnees.phone || profile.phone || "",
      type: donnees.type,
      description: donnees.description,
      ville: donnees.ville,
      quartier: donnees.quartier || "",
      budget: Math.min(
        10000000,
        Math.max(0, Math.round(Number(donnees.budget) || 0))
      ),
      photos: (Array.isArray(donnees.photos) ? donnees.photos : [])
        .filter((url) => typeof url === "string" && url.length > 0)
        .slice(0, 3),
      position: donnees.position || null,
      statut: "ouverte",
      assignedTo: "",
      assignedToName: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const label =
      donnees.type === "depannage" ? "dépannage" : "installation";
    const cibles = users
      .filter(
        (u) =>
          u.approved &&
          u.role !== "client" &&
          u.id !== user.uid &&
          estEnLigne(u) &&
          u.disponible !== false &&
          (!u.ville ||
            normaliserVille(u.ville) === normaliserVille(donnees.ville))
      )
      .slice(0, 6);
    cibles.forEach((u) => {
      notifyUser({
        toUid: u.id,
        type: "demande",
        title: "Nouvelle demande près de vous",
        body: `${profile.name || "Un client"} · ${label} · ${donnees.ville}`,
        data: { route: "demandes", demandeId: ref.id },
      });
    });

    showNotif("Demande envoyée ! Les électriciens disponibles sont prévenus.");
    return ref;
  };

  const accepterDemande = async (demande) => {
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        statut: "acceptee",
        assignedTo: user.uid,
        assignedToName: profile.name || "Électricien",
        etape: "acceptee",
        etapeAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showNotif("Intervention acceptée !");
      if (demande.clientId) {
        notifyUser({
          toUid: demande.clientId,
          type: "demande",
          title: "Votre demande est acceptée",
          body: `${profile.name || "Un électricien"} arrive pour votre ${
            demande.type === "depannage" ? "dépannage" : "installation"
          }.`,
          data: { route: "demandes", demandeId: demande.id },
        });
      }
    } catch (e) {
      showNotif("Cette demande vient d'être prise par un autre membre", "error");
      throw e;
    }
  };

  const annulerDemande = async (demande) => {
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        statut: "annulee",
        updatedAt: serverTimestamp(),
      });
      showNotif("Demande annulée");
      if (demande.assignedTo && demande.assignedTo !== user.uid) {
        notifyUser({
          toUid: demande.assignedTo,
          type: "demande",
          title: "Demande annulée",
          body: "Le client a annulé la demande d'intervention.",
          data: { route: "interventions" },
        });
      }
    } catch (e) {
      showNotif("Annulation impossible", "error");
    }
  };

  const terminerDemande = async (demande) => {
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        statut: "terminee",
        etape: "terminee",
        etapeAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showNotif("Intervention clôturée");
      const jeSuisClient = demande.clientId === user.uid;
      const autre = jeSuisClient ? demande.assignedTo : demande.clientId;
      if (autre && autre !== user.uid) {
        notifyUser({
          toUid: autre,
          type: "demande",
          title: jeSuisClient ? "Intervention clôturée" : "Intervention terminée",
          body: jeSuisClient
            ? "Le client a marqué l'intervention comme résolue."
            : "L'électricien a terminé l'intervention. Prenez un instant pour le noter !",
          data: {
            route: jeSuisClient ? "interventions" : "demandes",
            demandeId: demande.id,
          },
        });
      }
      // Le client est invité à noter l'électricien juste après la clôture.
      if (jeSuisClient && demande.assignedTo && !demande.avisClient) {
        setNotation(demande);
      }
    } catch (e) {
      showNotif("Clôture impossible", "error");
    }
  };

  // Devis avant travaux : l'électricien attribué propose un montant, puis le
  // client accepte ou refuse. Le devis est conservé sur la demande.
  const proposerDevis = async (demande, { montant, texte }) => {
    const valeur = Math.min(
      10000000,
      Math.max(0, Math.round(Number(montant) || 0))
    );
    if (!valeur) {
      showNotif("Indiquez un montant supérieur à zéro", "error");
      return false;
    }
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        devisMontant: valeur,
        devisTexte: String(texte || "").trim().slice(0, 500),
        devisStatut: "propose",
        devisAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showNotif("Devis envoyé au client");
      if (demande.clientId) {
        notifyUser({
          toUid: demande.clientId,
          type: "demande",
          title: "Devis reçu",
          body: `${profile.name || "Votre électricien"} propose ${formatFCFA(
            valeur
          )} pour votre intervention.`,
          data: { route: "demandes", demandeId: demande.id },
        });
      }
      return true;
    } catch (e) {
      showNotif("Envoi du devis impossible", "error");
      return false;
    }
  };

  const repondreDevis = async (demande, accepte) => {
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        devisStatut: accepte ? "accepte" : "refuse",
        devisReponseAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showNotif(accepte ? "Devis accepté" : "Devis refusé");
      if (demande.assignedTo) {
        notifyUser({
          toUid: demande.assignedTo,
          type: "demande",
          title: accepte ? "Devis accepté" : "Devis refusé",
          body: accepte
            ? "Le client a accepté votre devis. Vous pouvez commencer les travaux."
            : "Le client a refusé votre devis. Proposez un nouveau montant ou discutez par message.",
          data: { route: "interventions", demandeId: demande.id },
        });
      }
    } catch (e) {
      showNotif("Réponse au devis impossible", "error");
    }
  };

  // Suivi d'intervention : en route puis sur place, avant la clôture.
  const changerEtape = async (demande, etape) => {
    if (!["en_route", "sur_place"].includes(etape)) return;
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        etape,
        etapeAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showNotif(
        etape === "en_route"
          ? "Client prévenu : vous êtes en route"
          : "Client prévenu : vous êtes sur place"
      );
      if (demande.clientId) {
        notifyUser({
          toUid: demande.clientId,
          type: "demande",
          title:
            etape === "en_route"
              ? "Votre électricien est en route"
              : "Votre électricien est sur place",
          body:
            etape === "en_route"
              ? `${demande.assignedToName || "Votre électricien"} arrive pour votre intervention.`
              : `${demande.assignedToName || "Votre électricien"} est sur place et commence les travaux.`,
          data: { route: "demandes", demandeId: demande.id },
        });
      }
    } catch (e) {
      showNotif("Mise à jour du suivi impossible", "error");
    }
  };

  // Photos avant / après : l'électricien attribué complète la demande.
  const ajouterPhotosSuivi = async (demande, champ, fichiers) => {
    if (!["photosAvant", "photosApres"].includes(champ)) return;
    const actuelles = Array.isArray(demande[champ]) ? demande[champ] : [];
    const places = Math.max(0, 3 - actuelles.length);
    const liste = Array.from(fichiers || []).slice(0, places);
    if (liste.length === 0) return;
    const urls = [];
    for (const fichier of liste) {
      urls.push(await uploadPhoto(fichier));
    }
    await updateDoc(doc(db, "demandes", demande.id), {
      [champ]: [...actuelles, ...urls].slice(0, 3),
      updatedAt: serverTimestamp(),
    });
    showNotif(
      champ === "photosAvant" ? "Photos avant ajoutées" : "Photos après ajoutées"
    );
  };

  const retirerPhotoSuivi = async (demande, champ, url) => {
    if (!["photosAvant", "photosApres"].includes(champ)) return;
    const actuelles = Array.isArray(demande[champ]) ? demande[champ] : [];
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        [champ]: actuelles.filter((u) => u !== url),
        updatedAt: serverTimestamp(),
      });
    } catch (e) {
      showNotif("Retrait de la photo impossible", "error");
    }
  };

  // Enregistre la note du client sur l'électricien et marque la demande
  // comme évaluée (le bouton « Noter » disparaît ensuite).
  const noterIntervention = async ({ note, texte }) => {
    const demande = notation;
    if (!demande || !demande.assignedTo) return;
    const ref = doc(db, "users", demande.assignedTo, "avis", user.uid);
    const existant = await getDoc(ref);
    if (existant.exists()) {
      // Un avis de ce client existe déjà : on le met à jour.
      await updateDoc(ref, {
        note,
        texte: texte || "",
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        from: user.uid,
        fromName: profile.name || "Client",
        note,
        texte: texte || "",
        demandeId: demande.id,
        createdAt: serverTimestamp(),
      });
    }
    await updateDoc(doc(db, "demandes", demande.id), {
      avisClient: true,
      avisNote: note,
      updatedAt: serverTimestamp(),
    }).catch((e) => console.log("avisClient:", e.code));
    notifyUser({
      toUid: demande.assignedTo,
      type: "review",
      title: "Nouvel avis client",
      body: `${profile.name || "Un client"} t'a laissé ${note} étoile${
        note > 1 ? "s" : ""
      } après une intervention.`,
      data: { route: "profile" },
    });
    setNotation(null);
    showNotif("Merci pour votre avis !");
  };

  // Suivi d'usage de DimZagre (visible dans le tableau de bord admin).
  const enregistrerUsageDimZagre = () => {
    if (!user) return;
    updateDoc(doc(db, "users", user.uid), {
      dimzagreUses: increment(1),
      dimzagreLastUsed: serverTimestamp(),
    }).catch((e) => console.log("dimzagre usage:", e.code));
  };

  // Bascule « disponible pour une intervention » (électriciens).
  const toggleDisponible = async () => {
    try {
      await updateDoc(doc(db, "users", user.uid), {
        disponible: profile.disponible === false,
      });
      showNotif(
        profile.disponible === false
          ? "Vous êtes maintenant disponible"
          : "Vous n'acceptez plus de demandes"
      );
    } catch (e) {
      showNotif("Mise à jour impossible", "error");
    }
  };

  // Régularisation de la ville / spécialité des comptes existants.
  const completerProfil = async ({ ville, specialite }) => {
    const donnees = { ville };
    if (profile.role !== "client" && profile.role !== "admin") {
      donnees.specialite = specialite;
    }
    await updateDoc(doc(db, "users", user.uid), donnees);
    showNotif("Profil complété, merci !");
  };

  // Candidature à une mission (Lot 2).
  const applyToMission = async (post, message) => {
    const uid = user.uid;
    const texte = (message || "").trim();
    try {
      await setDoc(doc(db, "posts", post.id, "candidatures", uid), {
        userId: uid,
        userName: profile.name || "Membre",
        message: texte,
        createdAt: serverTimestamp(),
      });
      showNotif("Candidature envoyée !");
      if (post.userId && post.userId !== uid) {
        notifyUser({
          toUid: post.userId,
          type: "mission",
          title: "Nouvelle candidature",
          body: `${profile.name || "Un membre"} postule à ta mission.`,
          data: { postId: post.id },
        });
      }
    } catch (e) {
      showNotif("Tu as déjà postulé à cette mission", "error");
      throw e;
    }
  };

  const downloadUpdate = async () => {
    if (!updateInfo?.apkUrl) return;
    try {
      await openUpdate(updateInfo.apkUrl);
    } catch (e) {
      showNotif("Téléchargement impossible", "error");
    }
  };

  const checkRelease = async () => {
    try {
      const rel = await fetchLatestRelease();
      setGhRelease(rel);
      showNotif(`Release ${rel.latestVersionName} trouvée`);
    } catch (e) {
      showNotif(e?.message || "Lecture de GitHub impossible", "error");
    }
  };

  const publishRelease = async () => {
    if (!ghRelease) return;
    setPublishing(true);
    try {
      await publishVersion({
        ...ghRelease,
        minNativeCode: changementsNatifs ? ghRelease.latestVersionCode : 0,
      });
      showNotif(
        changementsNatifs
          ? "Publication faite : APK requise pour cette version."
          : "Mise à jour publiée !"
      );
      notifyAll({
        type: "update",
        title: "Mise à jour disponible",
        body: `ElecBurkina ${ghRelease.latestVersionName} est disponible.`,
        data: { version: ghRelease.latestVersionName },
      });
      setGhRelease(null);
      setChangementsNatifs(false);
      await verifierMiseAJour();
    } catch (e) {
      showNotif("Publication impossible", "error");
    } finally {
      setPublishing(false);
    }
  };

  const submitPost = async () => {
    if (!newPost.trim() && postImages.length === 0) return;
    setPosting(true);
    try {
      const ref = await addDoc(collection(db, "posts"), {
        userId: user.uid,
        content: newPost,
        images: postImages,
        likes: [],
        comments: [],
        type: postType,
        createdAt: serverTimestamp()
      });
      setNewPost("");
      setPostImages([]);
      showNotif("Publication ajoutée !");
      notifyAll({
        type: postType === "mission" ? "mission" : "post",
        title: profile.name || "ElecBurkina",
        body:
          postType === "mission"
            ? "Nouvelle mission publiée"
            : "Nouvelle publication dans le fil",
        data: { postId: ref.id },
      });
    } catch (e) {
      showNotif("Publication impossible", "error");
    } finally {
      setPosting(false);
    }
  };

  const toggleLike = async (postId, likes) => {
    const liked = likes.includes(user.uid);
    // arrayUnion / arrayRemove sont atomiques : deux personnes qui likent en
    // même temps ne s'écrasent plus mutuellement.
    try {
      await updateDoc(doc(db, "posts", postId), {
        likes: liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
    } catch (e) {
      showNotif("Like impossible hors connexion ?", "error");
    }
  };

  const submitComment = async (postId) => {
    const text = commentInputs[postId];
    if (!text?.trim()) return;
    const post = posts.find(p => p.id === postId);
    try {
      await addDoc(collection(db, "posts", postId, "comments"), {
        userId: user.uid,
        text: text.trim(),
        createdAt: serverTimestamp()
      });
      setCommentInputs({ ...commentInputs, [postId]: "" });
    } catch (e) {
      // Filet de sécurité si les nouvelles règles Firestore ne sont pas encore
      // déployées : on retombe sur l'ancien stockage dans le document.
      try {
        const anciens = post?.comments || [];
        await updateDoc(doc(db, "posts", postId), {
          comments: [...anciens, { userId: user.uid, text: text.trim() }]
        });
        setCommentInputs({ ...commentInputs, [postId]: "" });
      } catch (e2) {
        showNotif("Commentaire impossible. Vérifie ta connexion.", "error");
        return;
      }
    }
    if (post && post.userId !== user.uid) {
      notifyUser({
        toUid: post.userId,
        type: "comment",
        title: profile.name || "Nouveau commentaire",
        body: text,
        data: { postId },
      });
    }
  };

  const sendMessage = async () => {
    if (!newMsg.trim()) return;
    const key = [user.uid, chatWith.id].sort().join("_");
    const text = newMsg.trim();
    try {
      await addDoc(collection(db, "messages", key, "chats"), {
        from: user.uid,
        text,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      showNotif("Message non envoyé. Vérifie ta connexion.", "error");
      return;
    }
    setNewMsg("");

    // Index de conversation : dernier message, heure, compteur non lu.
    // Un échec ici (règles pas encore publiées) ne bloque pas l'envoi.
    try {
      await setDoc(
        doc(db, "conversations", key),
        {
          participants: [user.uid, chatWith.id],
          names: {
            [user.uid]: profile.name || "Membre",
            [chatWith.id]: chatWith.name || "Membre",
          },
          lastMessage: text.slice(0, 1000),
          lastAt: serverTimestamp(),
          lastSender: user.uid,
          updatedAt: serverTimestamp(),
          unread: {
            [chatWith.id]: increment(1),
            [user.uid]: 0,
          },
        },
        { merge: true }
      );
    } catch (e) {
      console.log("conversation index:", e.code);
    }

    notifyUser({
      toUid: chatWith.id,
      title: profile.name || "Nouveau message",
      body: text,
      data: { fromUid: user.uid },
    });
  };

  // Ouvrir une discussion efface son compteur de non-lus.
  const marquerConversationLue = (autreId) => {
    if (!autreId) return;
    const key = [user.uid, autreId].sort().join("_");
    updateDoc(doc(db, "conversations", key), {
      [`unread.${user.uid}`]: 0,
    }).catch(() => {});
  };

  const openChat = (u) => {
    setChatLimit(50);
    setChatWith(u);
    setViewProfile(null);
    setActiveTab("messages");
    if (u?.id) marquerConversationLue(u.id);
  };

  // Ouvre la discussion à partir de l'index des conversations. On retombe sur
  // les noms enregistrés si le profil n'est pas (ou plus) chargé.
  const ouvrirConversation = (c) => {
    const autreId = (c.participants || []).find((id) => id !== user.uid);
    const autre =
      users.find((u) => u.id === autreId) || {
        id: autreId,
        name: c.names?.[autreId] || "Membre",
        role: "electricien",
        ville: "",
      };
    openChat(autre);
  };

  /* ---------------- Discussion liée à une demande ---------------- */

  const marquerDiscussionLue = (demande) => {
    if (!demande?.id || !user) return;
    const participe =
      demande.clientId === user.uid || demande.assignedTo === user.uid;
    if (!participe) return;
    if (!(demande.messagesUnread?.[user.uid] > 0)) return;
    updateDoc(doc(db, "demandes", demande.id), {
      [`messagesUnread.${user.uid}`]: 0,
    }).catch(() => {});
  };

  const ouvrirDiscussion = (demande) => {
    if (!demande?.id) return;
    setDiscussionTexte("");
    setDiscussionDemande(demande);
    setLitigePour(null);
    marquerDiscussionLue(demande);
  };

  const fermerDiscussion = () => {
    setDiscussionDemande(null);
    setDiscussionMessages([]);
    setDiscussionTexte("");
    setDiscussionEnvoi(false);
  };

  const envoyerMessageDemande = async () => {
    const demande = discussionDemande;
    const texte = discussionTexte.trim();
    if (!demande?.id || !texte || discussionEnvoi || !user) return;
    const autre =
      demande.clientId === user.uid ? demande.assignedTo : demande.clientId;
    const roleMessage =
      profile.role === "admin"
        ? "admin"
        : profile.role === "client"
          ? "client"
          : profile.responsable?.taches?.length
            ? "responsable"
            : "electricien";
    setDiscussionEnvoi(true);
    try {
      await addDoc(collection(db, "demandes", demande.id, "messages"), {
        from: user.uid,
        fromName: profile.name || "Membre",
        fromRole: roleMessage,
        text: texte.slice(0, 2000),
        type: "texte",
        createdAt: serverTimestamp(),
      });
      setDiscussionTexte("");

      // Index sur la demande (compteur, non-lus). Un échec ici ne bloque pas
      // l'envoi du message, déjà enregistré dans le dossier.
      try {
        // On ne touche pas à `updatedAt` : il date la clôture de
        // l'intervention et donc le délai d'ouverture d'un litige.
        // Le map contient toujours les deux participants : les règles
        // exigent leurs deux compteurs. Les valeurs numériques évitent les
        // conflits entre increments concurrents.
        if (demande.clientId && demande.assignedTo) {
          const unread = {
            [demande.clientId]:
              demande.messagesUnread?.[demande.clientId] || 0,
            [demande.assignedTo]:
              demande.messagesUnread?.[demande.assignedTo] || 0,
          };
          unread[user.uid] = 0;
          if (autre && autre !== user.uid) {
            unread[autre] = (unread[autre] || 0) + 1;
          }
          await updateDoc(doc(db, "demandes", demande.id), {
            messagesCount: increment(1),
            messagesLastAt: serverTimestamp(),
            messagesLastFrom: user.uid,
            messagesUnread: unread,
          });
        }
      } catch (e) {
        console.log("index discussion:", e.code);
      }

      if (autre && autre !== user.uid) {
        notifyUser({
          toUid: autre,
          type: "demande",
          title: profile.name || "Nouveau message",
          body: texte.slice(0, 300),
          data: { demandeId: demande.id, chat: "1" },
        });
      }
    } catch (e) {
      showNotif("Message non envoyé. Vérifie ta connexion.", "error");
    } finally {
      setDiscussionEnvoi(false);
    }
  };

  /* ---------------- Litiges ---------------- */

  const ouvrirLitige = async (demande, { motif, details }) => {
    if (!demande?.id || !user) return false;
    const texte = String(details || "").trim().slice(0, 1000);
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        litigeStatut: "ouvert",
        litigeMotif: motif,
        litigeDetails: texte,
        litigeOuvertPar: user.uid,
        litigeOuvertParName: profile.name || "Membre",
        litigeAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLitigePour(null);
      showNotif("Litige ouvert. Un responsable va examiner le dossier.");

      const autre =
        demande.clientId === user.uid ? demande.assignedTo : demande.clientId;
      if (autre && autre !== user.uid) {
        notifyUser({
          toUid: autre,
          type: "litige",
          title: "Litige ouvert",
          body: `${profile.name || "Un membre"} a ouvert un litige sur cette intervention.`,
          data: { demandeId: demande.id, litige: "1" },
        });
      }
      const responsables = users.filter(
        (u) =>
          u.id !== user.uid &&
          (u.role === "admin" ||
            (u.responsable?.taches || []).includes("Gestion des missions"))
      );
      responsables.forEach((u) =>
        notifyUser({
          toUid: u.id,
          type: "litige",
          title: "Nouveau litige à instruire",
          body: `${demande.clientName || "Client"} ↔ ${
            demande.assignedToName || "Électricien"
          } · ${motif}`,
          data: { demandeId: demande.id, litige: "1" },
        })
      );
      return true;
    } catch (e) {
      showNotif("Ouverture du litige impossible", "error");
      return false;
    }
  };

  const deciderLitige = async (demande, { statut, decision }) => {
    if (!demande?.id || !["en_examen", "resolu", "rejete"].includes(statut)) {
      return false;
    }
    const texte = String(decision || "").trim().slice(0, 1000);
    try {
      await updateDoc(doc(db, "demandes", demande.id), {
        litigeStatut: statut,
        litigeDecision: texte,
        litigeDecidePar: user.uid,
        litigeDecideParName: profile.name || "Responsable",
        litigeDecideAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLitigeDecisionPour(null);
      const libelle =
        statut === "en_examen"
          ? "Litige en cours d'examen"
          : statut === "resolu"
            ? "Litige résolu"
            : "Litige rejeté";
      showNotif(libelle);
      [demande.clientId, demande.assignedTo].forEach((uid) => {
        if (!uid || uid === user.uid) return;
        notifyUser({
          toUid: uid,
          type: "litige",
          title: libelle,
          body:
            texte ||
            "Un responsable a mis à jour le litige lié à cette intervention.",
          data: { demandeId: demande.id, litige: "1" },
        });
      });
      return true;
    } catch (e) {
      showNotif("Mise à jour du litige impossible", "error");
      return false;
    }
  };

  // Si un message arrive pendant que la conversation est ouverte, on la
  // marque lue immédiatement (le message apparaît en haut de la liste).
  useEffect(() => {
    if (!user || !chatWith?.id) return;
    marquerConversationLue(chatWith.id);
  }, [user, chatWith?.id, messages.length]);

  const marquerNotifsLues = async () => {
    const aLire = notifications.filter(n => !n.read);
    if (!aLire.length) return;
    await Promise.all(
      aLire.map(n =>
        updateDoc(doc(db, "users", user.uid, "notifications", n.id), {
          read: true,
        }).catch(() => {})
      )
    );
  };

  const ouvrirNotification = (n) => {
    if (!n) return;
    if (!n.read) {
      updateDoc(doc(db, "users", user.uid, "notifications", n.id), {
        read: true,
      }).catch(() => {});
    }
    setNotifsOpen(false);
    const route = n.data?.route || n.type;

    // Message ou litige rattaché à une demande précise.
    if (n.data?.demandeId && (n.data?.chat || n.data?.litige)) {
      const d = demandes.find((x) => x.id === n.data.demandeId);
      if (d) {
        if (n.data?.chat) {
          ouvrirDiscussion(d);
          return;
        }
        if (profile.role === "admin") {
          setActiveTab("pilotage");
          return;
        }
        const participe =
          d.clientId === user.uid || d.assignedTo === user.uid;
        if (
          !participe &&
          (profile.responsable?.taches || []).includes("Gestion des missions")
        ) {
          setActiveTab("responsable");
          return;
        }
        ouvrirDiscussion(d);
        return;
      }
    }

    if (route === "messages" || n.type === "message") {
      setActiveTab("messages");
      const autre = users.find(u => u.id === n.data?.fromUid);
      if (autre) setChatWith(autre);
      return;
    }
    if (route === "admin" && profile.role === "admin") {
      setActiveTab("admin");
      return;
    }
    if (route === "outils") {
      setActiveTab("outils");
      return;
    }
    if (route === "demandes" || n.type === "demande") {
      setActiveTab(
        profile.role === "client"
          ? "demandes"
          : profile.role === "admin"
            ? "pilotage"
            : "interventions"
      );
      return;
    }
    if (route === "profile" || n.type === "approval" || n.type === "review") {
      setViewProfile(profile);
      return;
    }
    setActiveTab("feed");
  };

  const updateModal = updateInfo && !updateHidden ? (
    <UpdateModal
      info={updateInfo}
      onDownload={downloadUpdate}
      onLater={() => setUpdateHidden(true)}
    />
  ) : null;

  const notationModal = notation ? (
    <NotationSheet
      demande={notation}
      onClose={() => setNotation(null)}
      onEnvoyer={noterIntervention}
    />
  ) : null;

  const barreMaj =
    otaProgress != null ? <BarreMiseAJour percent={otaProgress} /> : null;

  /* ---------------- états plein écran ---------------- */

  if (loading) {
    return (
      <>
        {barreMaj}
        <div
          style={{
            ...LAYOUT.app,
            display: "grid",
            placeItems: "center",
            minHeight: "100vh",
          }}
        >
          <div style={{ textAlign: "center" }}>
          <div className="eb-pulse" style={{ display: "inline-block" }}>
            <Logo size={62} glow />
          </div>
          <div
            style={{
              ...T.caption,
              color: C.muted,
              marginTop: 16,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            Chargement
          </div>
          </div>
        </div>
      </>
    );
  }

  if (lightbox) {
    return (
      <>
        {barreMaj}
        <div
          onClick={() => setLightbox(null)}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 900,
          background: "rgba(4,7,13,0.94)",
          backdropFilter: "blur(8px)",
          display: "grid",
          placeItems: "center",
          padding: 16,
        }}
      >
        <img
          src={lightbox}
          alt=""
          style={{
            maxWidth: "100%",
            maxHeight: "88vh",
            borderRadius: R.md,
            objectFit: "contain",
            boxShadow: SHADOW.raised,
          }}
        />
        <div style={{ position: "absolute", top: 16, right: 16 }}>
          <IconButton
            label="Fermer"
            size={44}
            style={{ background: "rgba(255,255,255,0.1)", color: "#fff" }}
          >
            <X size={20} />
          </IconButton>
        </div>
        </div>
      </>
    );
  }

  if (!user || !profile) {
    return (
      <>
        {barreMaj}
        {notification && <Toast n={notification} />}
        <AuthScreen
          loginData={loginData}
          setLoginData={setLoginData}
          registerData={registerData}
          setRegisterData={setRegisterData}
          handleLogin={handleLogin}
          handleGoogle={handleGoogle}
          handleRegister={handleRegister}
        />
        {updateModal}
      </>
    );
  }

  if (!profile.approved) {
    return (
      <>
        {barreMaj}
        <div
          style={{
            ...LAYOUT.app,
            display: "grid",
            placeItems: "center",
            minHeight: "100vh",
            padding: 24,
          }}
        >
          {notification && <Toast n={notification} />}
        <Card style={{ maxWidth: 380, width: "100%", padding: 28, textAlign: "center" }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: 20,
              background: C.accentSoft,
              border: `1px solid ${C.accentBorder}`,
              display: "grid",
              placeItems: "center",
              margin: "0 auto 18px",
              color: C.accent,
            }}
          >
            <Clock size={26} />
          </div>
          <h1 style={{ ...T.h1, margin: "0 0 8px" }}>Compte en attente</h1>
          <p style={{ ...T.small, color: C.muted, margin: "0 0 22px" }}>
            Ton profil a bien été créé. Un administrateur doit le valider avant
            que tu puisses accéder au réseau.
          </p>
          <Button variant="secondary" full icon={<LogOut size={16} />} onClick={() => signOut(auth)}>
            Se déconnecter
          </Button>
        </Card>
        {updateModal}
        </div>
      </>
    );
  }

  /* ---------------- données dérivées ---------------- */

  const estClient = profile.role === "client";
  const estAdmin = profile.role === "admin";
  const estElectricien = !estClient && !estAdmin;

  // Responsabilités confiées par l'administrateur : chaque travail ouvre les
  // outils correspondants dans l'espace « Responsable ».
  const tachesResponsable = profile.responsable?.taches || [];
  const estResponsable = tachesResponsable.length > 0;
  const peutModerer = estAdmin || tachesResponsable.includes("Modération du fil");
  const peutValiderProfils =
    estAdmin || tachesResponsable.includes("Validation des profils");
  const peutGererMissions =
    estAdmin || tachesResponsable.includes("Gestion des missions");
  const peutPublier =
    estAdmin || tachesResponsable.includes("Publication des mises à jour");

  // Les comptes existants dont la ville / spécialité a été saisie librement
  // doivent choisir une valeur officielle à leur prochaine ouverture.
  const besoinCompletion =
    !estAdmin &&
    (!villeCanonique(profile.ville) ||
      (estElectricien && !specialiteCanonique(profile.specialite)));

  const electriciens = users.filter(
    (u) => u.approved && u.role !== "client"
  );
  const clients = users.filter((u) => u.approved && u.role === "client");

  // Demandes visibles selon le rôle. L'électricien réunit les demandes
  // ouvertes et celles qui lui sont attribuées.
  const demandes = estElectricien
    ? (() => {
        const parId = new Map();
        demandesAssignees.forEach((d) => parId.set(d.id, d));
        demandesActives.forEach((d) => parId.set(d.id, d));
        demandesLitiges.forEach((d) => parId.set(d.id, d));
        return Array.from(parId.values()).sort((a, b) => {
          const ta = a.createdAt?.seconds || 0;
          const tb = b.createdAt?.seconds || 0;
          return tb - ta;
        });
      })()
    : demandesActives;

  // Discussion liée à la demande : la feuille suit les mises à jour du
  // document (litige, clôture…) tant qu'elle reste ouverte.
  const discussionActive = discussionDemande
    ? demandes.find((d) => d.id === discussionDemande.id) || discussionDemande
    : null;

  const discussionModal = discussionActive ? (
    <DiscussionDemandeSheet
      demande={discussionActive}
      messages={discussionMessages}
      profil={profile}
      texte={discussionTexte}
      onTexte={setDiscussionTexte}
      onEnvoyer={envoyerMessageDemande}
      envoi={discussionEnvoi}
      onClose={fermerDiscussion}
    />
  ) : null;

  const litigeModal = litigePour ? (
    <OuvrirLitigeSheet
      demande={litigePour}
      onClose={() => setLitigePour(null)}
      onEnvoyer={ouvrirLitige}
    />
  ) : null;

  const litigeDecisionModal = litigeDecisionPour ? (
    <DeciderLitigeSheet
      demande={litigeDecisionPour}
      onClose={() => setLitigeDecisionPour(null)}
      onEnvoyer={deciderLitige}
    />
  ) : null;

  const nonLuesDemandes = demandes.reduce(
    (total, d) => total + (d.messagesUnread?.[user.uid] || 0),
    0
  );

  const litigesActifs = demandes.filter((d) =>
    ["ouvert", "en_examen"].includes(d.litigeStatut)
  );

  const pendingUsers = users.filter(u => !u.approved && u.role !== "admin");
  const pendingProfiles = users.filter(u => u.pendingProfile);
  const responsables = users.filter(u => u.responsable);
  const signalementsNouveaux = signalements.filter(
    (s) => s.statut === "nouveau"
  );
  const verificationsEnAttente = verifications.filter(
    (v) => v.statut === "soumise"
  );
  const badgeResponsable =
    (peutModerer ? signalementsNouveaux.length : 0) +
    (peutValiderProfils ? verificationsEnAttente.length : 0) +
    (peutGererMissions ? litigesActifs.length : 0);
  const villes = Array.from(
    new Set(
      electriciens
        .filter(u => u.ville)
        .map(u => u.ville.trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, "fr"));
  const specialites = Array.from(
    new Set(
      electriciens
        .filter(u => u.specialite)
        .map(u => u.specialite.trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, "fr"));
  const nonLues = notifications.filter(n => !n.read).length;
  const nonLuesConversations = conversations.reduce(
    (total, c) => total + (c.unread?.[user.uid] || 0),
    0
  );

  // Contacts proposés dans « Nouveau message » : un client écrit aux
  // électriciens, un électricien peut écrire à tout le réseau validé.
  const contactsMessage = users.filter((u) => {
    if (!u.approved || u.id === user.uid) return false;
    if (estClient) return u.role !== "client" && u.role !== "admin";
    return true;
  });

  const members = users.filter(
    (u) =>
      u.approved &&
      u.role !== "client" &&
      (!filtreVille || (u.ville || "").trim() === filtreVille) &&
      (!filtreSpecialite || (u.specialite || "").trim() === filtreSpecialite) &&
      (!search.trim() ||
        [u.name, u.ville, u.specialite]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()))
  );

  // Demandes encore ouvertes : affichées sur la carte de l'électricien pour
  // qu'il repère les interventions proches de lui.
  const demandesOuvertes = demandes.filter((d) => d.statut === "ouverte");

  const tabs = estClient
    ? [
        { id: "feed", icon: Home, label: "Accueil" },
        { id: "carte", icon: MapIcon, label: "Carte" },
        { id: "membres", icon: Users, label: "Électriciens" },
        { id: "demandes", icon: ClipboardList, label: "Demandes" },
        {
          id: "messages",
          icon: MessageCircle,
          label: "Messages",
          badge: nonLuesConversations + nonLuesDemandes,
        },
        ...(estResponsable
          ? [
              {
                id: "responsable",
                icon: ShieldCheck,
                label: "Responsable",
                badge: badgeResponsable,
              },
            ]
          : []),
      ]
    : [
        { id: "feed", icon: Home, label: "Accueil" },
        ...(estElectricien
          ? [{ id: "carte", icon: MapIcon, label: "Carte" }]
          : []),
        { id: "membres", icon: Users, label: "Membres" },
        ...(estElectricien
          ? [{ id: "interventions", icon: Wrench, label: "Interventions" }]
          : []),
        {
          id: "messages",
          icon: MessageCircle,
          label: "Messages",
          badge: nonLuesConversations + nonLuesDemandes,
        },
        ...(estResponsable
          ? [
              {
                id: "responsable",
                icon: ShieldCheck,
                label: "Responsable",
                badge: badgeResponsable,
              },
            ]
          : []),
        { id: "outils", icon: Wrench, label: "Outils" },
        ...(estAdmin
          ? [
              { id: "pilotage", icon: LayoutDashboard, label: "Pilotage" },
              { id: "admin", icon: ShieldCheck, label: "Admin" },
            ]
          : []),
      ];

  return (
    <div style={{ ...LAYOUT.app, display: "flex", justifyContent: "center" }}>
      {barreMaj}
      {notification && <Toast n={notification} />}
      {notationModal}
      {discussionModal}
      {litigeModal}
      {litigeDecisionModal}
      {updateModal}

      <div
        className="eb-shell eb-app-shell"
        style={{
          ...LAYOUT.column,
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
          background: C.bg,
        }}
      >
        {/* Barre latérale (ordinateur uniquement, voir styles.css) */}
        <aside className="eb-sidebar" aria-label="Navigation principale">
          <div className="eb-sidebar-brand">
            <Logo size={34} />
            <Wordmark />
          </div>
          <nav className="eb-sidebar-nav">
            {tabs.map(({ id, icon: Icon, label, badge }) => {
              const active = activeTab === id && !activeTool;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setActiveTab(id);
                    setChatWith(null);
                    setActiveTool(null);
                  }}
                  className={`eb-btn eb-sidebar-link${active ? " is-active" : ""}`}
                >
                  <span className="eb-sidebar-icon">
                    <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
                    {badge > 0 && (
                      <span className="eb-sidebar-badge">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    )}
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
          <button
            className="eb-btn eb-sidebar-user"
            onClick={() => setViewProfile(profile)}
          >
            <Avatar name={profile.name} size={36} />
            <span className="eb-sidebar-user-text">
              <strong>{profile.name}</strong>
              <small>
                {estAdmin
                  ? "Administrateur"
                  : profile.responsable?.titre || (estClient ? "Client" : "Électricien")}
              </small>
            </span>
          </button>
        </aside>

        {/* En-tête */}
        {!activeTool && (
        <header
          style={{
            position: "sticky",
            top: 0,
            zIndex: 30,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "12px 16px",
            background: "rgba(7,11,20,0.82)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            borderBottom: `1px solid ${C.border}`,
            paddingTop: "max(12px, env(safe-area-inset-top))",
          }}
        >
          <div className="eb-header-brand" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Logo size={34} />
            <Wordmark />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              onClick={() => {
                setNotifsOpen(true);
                marquerNotifsLues();
              }}
              className="eb-btn"
              aria-label="Notifications"
              style={{
                position: "relative",
                width: 36,
                height: 36,
                display: "grid",
                placeItems: "center",
                borderRadius: "50%",
                background: C.surfaceAlt,
                border: `1px solid ${C.border}`,
                color: C.textSoft,
                cursor: "pointer",
              }}
            >
              <Bell size={17} />
              {nonLues > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -3,
                    right: -3,
                    minWidth: 16,
                    height: 16,
                    padding: "0 4px",
                    borderRadius: 999,
                    background: C.danger,
                    color: "#fff",
                    fontSize: 9.5,
                    fontWeight: 700,
                    display: "grid",
                    placeItems: "center",
                    border: `2px solid ${C.bg}`,
                  }}
                >
                  {nonLues > 9 ? "9+" : nonLues}
                </span>
              )}
            </button>
            {profile.role === "admin" && pendingUsers.length > 0 && (
              <button
                onClick={() => setActiveTab("admin")}
                className="eb-btn"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  height: 32,
                  padding: "0 11px",
                  borderRadius: R.pill,
                  background: C.dangerSoft,
                  border: "1px solid rgba(240,82,82,0.35)",
                  color: C.danger,
                  ...T.caption,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Clock size={13} />
                {pendingUsers.length}
              </button>
            )}
            <Avatar
              name={profile.name}
              size={36}
              ring
              onClick={() => setViewProfile(profile)}
            />
          </div>
        </header>
        )}

        <main
          style={{
            flex: 1,
            paddingBottom: activeTool
              ? 0
              : activeTab === "messages" && chatWith
                ? 0
                : estGrandEcran
                  ? 28
                  : 96,
          }}
        >
          {/* ---------------- Fil ---------------- */}
          {activeTab === "feed" && estClient && (
            <ClientHome
              profil={profile}
              electriciens={electriciens}
              demandes={demandes}
              onDemander={(type) => {
                setDemandeType(type);
                setDemandeOpen(true);
              }}
              onOpenProfile={setViewProfile}
              onMessage={openChat}
              onOpenMap={() => setActiveTab("carte")}
              onOpenDemandes={() => setActiveTab("demandes")}
            />
          )}

          {activeTab === "feed" && !estClient && (
            <div className="eb-fade" style={{ padding: "14px 14px 0" }}>
              {/* Bandeau d'accueil */}
              <Card
                style={{
                  position: "relative",
                  overflow: "hidden",
                  padding: 18,
                  marginBottom: 14,
                  background:
                    "radial-gradient(130% 150% at 100% 0%, rgba(245,158,11,0.22), transparent 55%), linear-gradient(160deg, #12203a 0%, #0e1728 100%)",
                  border: `1px solid ${C.borderStrong}`,
                }}
              >
                <svg
                  width="160"
                  height="160"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  style={{ position: "absolute", right: -30, top: -22, opacity: 0.08 }}
                >
                  <polygon
                    points="15.1,3.1 7.5,14.1 11.6,14.1 9.2,20.9 16.5,10.6 12.2,10.6"
                    fill={C.accent}
                  />
                </svg>
                <div style={{ position: "relative" }}>
                  <div style={{ ...T.overline, color: C.accent }}>
                    Réseau professionnel
                  </div>
                  <h1 style={{ ...T.h1, margin: "6px 0 5px" }}>
                    Bonjour {(profile.name || "").split(" ")[0] || "à toi"}
                  </h1>
                  <p style={{ ...T.small, color: C.muted, margin: 0, maxWidth: 330 }}>
                    Partage tes chantiers, trouve des missions et échange avec les
                    électriciens du Burkina Faso.
                  </p>
                  <div style={{ display: "flex", gap: 22, marginTop: 14 }}>
                    {[
                      { value: electriciens.length, label: "Électriciens" },
                      { value: posts.length, label: "Publications" },
                      {
                        value: posts.filter(p => p.type === "mission").length,
                        label: "Missions",
                      },
                    ].map(({ value, label }) => (
                      <div key={label}>
                        <div style={{ ...T.h2, color: C.text, lineHeight: 1.1 }}>
                          {value}
                        </div>
                        <div style={{ ...T.caption, color: C.faint, marginTop: 1 }}>
                          {label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Composeur */}
              <Card style={{ padding: 14, marginBottom: 14 }}>
                <div
                  style={{
                    display: "flex",
                    gap: 4,
                    background: C.bg,
                    border: `1px solid ${C.border}`,
                    borderRadius: R.md,
                    padding: 4,
                    marginBottom: 12,
                  }}
                >
                  {[
                    { id: "post", label: "Publication", icon: Camera },
                    { id: "mission", label: "Mission", icon: Megaphone },
                  ].map(({ id, label, icon: Icon }) => {
                    const active = postType === id;
                    return (
                      <button
                        key={id}
                        onClick={() => setPostType(id)}
                        className="eb-btn"
                        style={{
                          flex: 1,
                          height: 36,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 7,
                          border: "none",
                          borderRadius: R.sm,
                          background: active
                            ? id === "mission"
                              ? C.dangerSoft
                              : C.surfaceAlt
                            : "transparent",
                          color: active
                            ? id === "mission"
                              ? C.danger
                              : C.text
                            : C.muted,
                          fontFamily: "'Inter', system-ui, sans-serif",
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <Icon size={15} />
                        {label}
                      </button>
                    );
                  })}
                </div>

                <TextArea
                  placeholder={
                    postType === "post"
                      ? "Montre ton travail, partage un chantier…"
                      : "Décris la mission : lieu, besoin, délai…"
                  }
                  value={newPost}
                  onChange={e => setNewPost(e.target.value)}
                  style={{ minHeight: 84 }}
                  inputStyle={{ minHeight: 84 }}
                />

                {postImages.length > 0 && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: postImages.length === 1 ? "1fr" : "1fr 1fr",
                      gap: 6,
                      marginTop: 10,
                    }}
                  >
                    {postImages.map((img, i) => (
                      <div key={i} style={{ position: "relative" }}>
                        <img
                          src={img}
                          alt=""
                          style={{
                            width: "100%",
                            height: postImages.length === 1 ? 200 : 116,
                            objectFit: "cover",
                            borderRadius: R.sm,
                            display: "block",
                            border: `1px solid ${C.border}`,
                          }}
                        />
                        <button
                          onClick={() =>
                            setPostImages(prev => prev.filter((_, j) => j !== i))
                          }
                          aria-label="Retirer la photo"
                          style={{
                            position: "absolute",
                            top: 6,
                            right: 6,
                            width: 26,
                            height: 26,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: "50%",
                            background: "rgba(4,7,13,0.78)",
                            border: "1px solid rgba(255,255,255,0.16)",
                            color: "#fff",
                            cursor: "pointer",
                          }}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={handleImageUpload}
                />

                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <Button
                    variant="outline"
                    full
                    size="sm"
                    icon={uploading ? <Loader2 size={15} className="eb-spin" /> : <ImageIcon size={15} />}
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                  >
                    {uploading
                      ? "Envoi…"
                      : postImages.length > 0
                        ? `${postImages.length} photo${postImages.length > 1 ? "s" : ""}`
                        : "Photos"}
                  </Button>
                  <Button
                    full
                    size="sm"
                    loading={posting}
                    icon={<Send size={15} />}
                    onClick={submitPost}
                    disabled={uploading}
                  >
                    Publier
                  </Button>
                </div>
              </Card>

              {/* Publications */}
              {posts.length === 0 ? (
                <EmptyState
                  icon={<Zap size={22} />}
                  title="Le fil est vide"
                  text="Sois le premier à partager un chantier ou à publier une mission."
                />
              ) : (
                <div className="eb-responsive-grid">
                {posts.map(post => {
                  const author = users.find(u => u.id === post.userId);
                  if (!author) return null;
                  return (
                    <PostCard
                      key={post.id}
                      post={post}
                      author={author}
                      currentUserId={user.uid}
                      users={users}
                      commentValue={commentInputs[post.id] || ""}
                      onCommentChange={(v) =>
                        setCommentInputs({ ...commentInputs, [post.id]: v })
                      }
                      onComment={() => submitComment(post.id)}
                      onLike={() => toggleLike(post.id, post.likes || [])}
                      onApply={(message) => applyToMission(post, message)}
                      isAdmin={profile.role === "admin"}
                      onOpenProfile={() => setViewProfile(author)}
                      onOpenImage={setLightbox}
                      onSignaler={() =>
                        ouvrirSignalement({
                          type: "post",
                          id: post.id,
                          nom: `${author.name} · ${(post.content || "").slice(
                            0,
                            50
                          )}`,
                          auteur: post.userId,
                        })
                      }
                    />
                  );
                })}
                </div>
              )}

              {posts.length >= feedLimit && (
                <Button
                  variant="outline"
                  full
                  size="sm"
                  icon={<RefreshCw size={15} />}
                  onClick={() => setFeedLimit(n => n + 20)}
                  style={{ marginBottom: 16 }}
                >
                  Voir plus de publications
                </Button>
              )}
            </div>
          )}

          {/* ---------------- Membres ---------------- */}
          {activeTab === "membres" && (
            <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
              <SectionTitle
                action={
                  <Badge tone="neutral">
                    {members.length} {estClient ? "électricien" : "membre"}
                    {members.length > 1 ? "s" : ""}
                  </Badge>
                }
              >
                {estClient ? "Électriciens" : "Membres"}
              </SectionTitle>

              <Field
                icon={<Search size={16} />}
                placeholder="Rechercher un électricien, une ville…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ marginBottom: 10 }}
                inputStyle={{ height: 42 }}
              />

              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                <select
                  value={filtreVille}
                  onChange={e => setFiltreVille(e.target.value)}
                  aria-label="Filtrer par ville"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: 40,
                    borderRadius: R.md,
                    border: `1px solid ${C.border}`,
                    background: C.surfaceAlt,
                    color: C.text,
                    padding: "0 10px",
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: 12.5,
                  }}
                >
                  <option value="">Toutes les villes</option>
                  {villes.map(v => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <select
                  value={filtreSpecialite}
                  onChange={e => setFiltreSpecialite(e.target.value)}
                  aria-label="Filtrer par spécialité"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: 40,
                    borderRadius: R.md,
                    border: `1px solid ${C.border}`,
                    background: C.surfaceAlt,
                    color: C.text,
                    padding: "0 10px",
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: 12.5,
                  }}
                >
                  <option value="">Toutes les spécialités</option>
                  {specialites.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {(filtreVille || filtreSpecialite || search) && (
                <button
                  onClick={() => {
                    setFiltreVille("");
                    setFiltreSpecialite("");
                    setSearch("");
                  }}
                  className="eb-btn"
                  style={{
                    marginBottom: 12,
                    padding: "6px 12px",
                    borderRadius: R.pill,
                    background: "transparent",
                    border: `1px solid ${C.border}`,
                    color: C.muted,
                    ...T.caption,
                    cursor: "pointer",
                  }}
                >
                  Réinitialiser les filtres
                </button>
              )}

              {members.length === 0 ? (
                <EmptyState
                  icon={<Users size={22} />}
                  title="Aucun membre trouvé"
                  text="Essaie un autre nom, une autre ville ou une autre spécialité."
                />
              ) : (
                <div className="eb-responsive-grid">
                {members.map(u => (
                    <Card
                      key={u.id}
                      hover
                      onClick={() => setViewProfile(u)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: 12,
                        marginBottom: 8,
                        cursor: "pointer",
                      }}
                    >
                      <Avatar name={u.name} size={44} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            ...T.bodyStrong,
                            color: C.text,
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <span
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {u.name}
                          </span>
                          {u.role === "admin" && (
                            <ShieldCheck size={13} style={{ color: C.accent }} />
                          )}
                          {u.verified && (
                            <BadgeCheck size={13} style={{ color: C.success }} />
                          )}
                          {u.responsable && (
                            <ClipboardList
                              size={13}
                              style={{ color: C.accent }}
                            />
                          )}
                        </div>
                        <div
                          style={{
                            ...T.caption,
                            color: C.accent,
                            marginTop: 2,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {u.specialite || "Électricien"}
                        </div>
                        {u.ville && (
                          <div
                            style={{
                              ...T.caption,
                              color: C.faint,
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                              marginTop: 2,
                            }}
                          >
                            <MapPin size={11} />
                            {u.ville}
                          </div>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        {estEnLigne(u) && <Badge tone="success">En ligne</Badge>}
                        <ChevronRight size={17} style={{ color: C.faint }} />
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------------- Carte des électriciens (client) ---------------- */}
          {activeTab === "carte" && estClient && (
            <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
              <SectionTitle
                action={
                  <Badge tone="success">
                    {electriciens.filter((u) => estEnLigne(u)).length} en ligne
                  </Badge>
                }
              >
                Autour de vous
              </SectionTitle>
              <p style={{ ...T.small, color: C.muted, margin: "0 0 12px" }}>
                Les points verts sont disponibles et en ligne. Appuyez sur un
                point pour voir le profil ou envoyer un message.
              </p>
              <CarteElectriciens
                profil={profile}
                electriciens={electriciens}
                onOpenProfile={setViewProfile}
                onMessage={openChat}
                hauteur={370}
                afficherListe
              />
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <Button
                  full
                  icon={<Zap size={16} />}
                  onClick={() => {
                    setDemandeType("depannage");
                    setDemandeOpen(true);
                  }}
                >
                  Dépannage
                </Button>
                <Button
                  variant="secondary"
                  full
                  icon={<Wrench size={16} />}
                  onClick={() => {
                    setDemandeType("installation");
                    setDemandeOpen(true);
                  }}
                >
                  Installation
                </Button>
              </div>
              {electriciens.filter((u) => estEnLigne(u)).length === 0 && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "10px 12px",
                    borderRadius: R.md,
                    background: C.accentSoft,
                    border: `1px solid ${C.accentBorder}`,
                    ...T.caption,
                    color: C.accent,
                  }}
                >
                  Personne n'est en ligne pour le moment. Créez quand même votre
                  demande : les électriciens la verront à leur connexion.
                </div>
              )}
            </div>
          )}

          {/* ---------------- Carte des interventions (électricien) ---------------- */}
          {activeTab === "carte" && estElectricien && (
            <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
              <SectionTitle
                action={
                  <Badge tone="accent" icon={<Zap size={11} />}>
                    {demandesOuvertes.length} ouverte
                    {demandesOuvertes.length > 1 ? "s" : ""}
                  </Badge>
                }
              >
                Demandes autour de vous
              </SectionTitle>
              <p style={{ ...T.small, color: C.muted, margin: "0 0 12px" }}>
                Les points rouges sont des dépannages, les points orange des
                installations. Appuyez sur un point pour lire la demande, puis
                ouvrez-la pour l'accepter.
              </p>
              <CarteElectriciens
                profil={profile}
                electriciens={electriciens.filter((u) => u.id !== user.uid)}
                demandes={demandesOuvertes}
                onOpenProfile={setViewProfile}
                onMessage={openChat}
                onOpenDemande={() => setActiveTab("interventions")}
                hauteur={400}
              />
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <Button
                  full
                  icon={<Wrench size={16} />}
                  onClick={() => setActiveTab("interventions")}
                >
                  Voir les interventions
                </Button>
                <Button
                  variant="secondary"
                  full
                  icon={<Users size={16} />}
                  onClick={() => setActiveTab("membres")}
                >
                  Électriciens
                </Button>
              </div>
              {demandesOuvertes.length === 0 && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "10px 12px",
                    borderRadius: R.md,
                    background: C.accentSoft,
                    border: `1px solid ${C.accentBorder}`,
                    ...T.caption,
                    color: C.accent,
                  }}
                >
                  Aucune demande ouverte pour le moment. Les nouvelles demandes
                  de votre ville apparaîtront ici automatiquement.
                </div>
              )}
            </div>
          )}

          {/* ---------------- Demandes du client ---------------- */}
          {activeTab === "demandes" && estClient && (
            <DemandesClient
              demandes={demandes}
              profil={profile}
              onCancel={annulerDemande}
              onTerminer={terminerDemande}
              onNoter={setNotation}
              onMessage={openChat}
              onOpenProfile={setViewProfile}
              onSignaler={ouvrirSignalement}
              onAccepterDevis={(d) => repondreDevis(d, true)}
              onRefuserDevis={(d) => repondreDevis(d, false)}
              onOuvrirDiscussion={ouvrirDiscussion}
              onOuvrirLitige={setLitigePour}
              onNew={() => {
                setDemandeType("depannage");
                setDemandeOpen(true);
              }}
            />
          )}

          {/* ---------------- Interventions de l'électricien ---------------- */}
          {activeTab === "interventions" && estElectricien && (
            <InterventionsElectricien
              demandes={demandes}
              profil={profile}
              onAccepter={accepterDemande}
              onTerminer={terminerDemande}
              onMessage={openChat}
              onSignaler={ouvrirSignalement}
              onProposerDevis={proposerDevis}
              onEtape={changerEtape}
              onAjouterPhotos={ajouterPhotosSuivi}
              onRetirerPhoto={retirerPhotoSuivi}
              onOuvrirDiscussion={ouvrirDiscussion}
              onOuvrirLitige={setLitigePour}
              uploadPhoto={uploadPhoto}
            />
          )}

          {/* ---------------- Espace responsable ---------------- */}
          {activeTab === "responsable" && estResponsable && (
            <EspaceResponsable
              profil={profile}
              taches={tachesResponsable}
              users={users}
              demandes={demandes}
              posts={posts}
              signalements={signalements}
              verifications={verifications}
              pendingUsers={pendingUsers}
              pendingProfiles={pendingProfiles}
              peutModerer={peutModerer}
              peutValiderProfils={peutValiderProfils}
              peutPublier={peutPublier}
              peutGererMissions={peutGererMissions}
              onTraiterSignalement={traiterSignalement}
              onValiderVerification={validerVerification}
              onApproveUser={approveUser}
              onApproveProfile={approveProfileChange}
              onRejectProfile={rejectProfileChange}
              onOpenProfile={setViewProfile}
              onMessage={openChat}
              onOuvrirDiscussion={ouvrirDiscussion}
              onDeciderLitige={setLitigeDecisionPour}
              ghRelease={ghRelease}
              publishing={publishing}
              changementsNatifs={changementsNatifs}
              onChangementsNatifs={setChangementsNatifs}
              onCheckRelease={checkRelease}
              onPublishRelease={publishRelease}
            />
          )}

          {/* ---------------- Tableau de bord administrateur ---------------- */}
          {activeTab === "pilotage" && estAdmin && (
            <DashboardPilotage
              users={users}
              demandes={demandes}
              posts={posts}
              visites={visites}
              onOpenProfile={setViewProfile}
              onAnnulerDemande={annulerDemande}
              onTerminerDemande={terminerDemande}
            />
          )}

          {/* ---------------- Messages ---------------- */}
          {activeTab === "messages" && !chatWith && (
            <>
              <DiscussionsDemandes
                demandes={demandes}
                profil={profile}
                onOpen={ouvrirDiscussion}
              />
              <ListeConversations
                conversations={conversations}
                profil={profile}
                onOpen={ouvrirConversation}
                onNouveau={() => setNouveauMessageOpen(true)}
                onOpenProfile={(u) => {
                  const complet = users.find((x) => x.id === u.id);
                  if (complet) setViewProfile(complet);
                }}
              />
            </>
          )}

          {activeTab === "messages" && chatWith && (
            <div
              className="eb-fade"
              style={{
                display: "flex",
                flexDirection: "column",
                height: "calc(100vh - 60px)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 14px",
                  borderBottom: `1px solid ${C.border}`,
                  background: C.surface,
                }}
              >
                <IconButton label="Retour" onClick={() => setChatWith(null)}>
                  <ArrowLeft size={19} />
                </IconButton>
                <Avatar
                  name={chatWith.name}
                  size={38}
                  onClick={() => setViewProfile(chatWith)}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ ...T.bodyStrong, color: C.text }}>{chatWith.name}</div>
                  <div style={{ ...T.caption, color: C.success }}>Membre du réseau</div>
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "16px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  background:
                    "radial-gradient(circle at 50% 0%, rgba(245,158,11,0.05), transparent 60%)",
                }}
              >
                {messages.length >= chatLimit && (
                  <Button
                    variant="outline"
                    size="sm"
                    full
                    icon={<RefreshCw size={14} />}
                    onClick={() => setChatLimit(n => n + 50)}
                    style={{ marginBottom: 4 }}
                  >
                    Messages précédents
                  </Button>
                )}
                {messages.length === 0 && (
                  <div style={{ textAlign: "center", margin: "auto 0" }}>
                    <div style={{ ...T.small, color: C.faint }}>
                      Aucun message. Dis bonjour 👋
                    </div>
                  </div>
                )}
                {messages.map((m, i) => {
                  const mine = m.from === user.uid;
                  return (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: mine ? "flex-end" : "flex-start",
                      }}
                    >
                      <div
                        style={{
                          maxWidth: "78%",
                          background: mine
                            ? "linear-gradient(135deg, #f59e0b, #fbbf24)"
                            : C.surface,
                          color: mine ? C.onAccent : C.text,
                          border: mine ? "none" : `1px solid ${C.border}`,
                          borderRadius: mine
                            ? "16px 16px 4px 16px"
                            : "16px 16px 16px 4px",
                          padding: "9px 13px",
                          ...T.small,
                          boxShadow: mine ? SHADOW.accent : "none",
                        }}
                      >
                        <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
                        {m.createdAt && (
                          <div
                            style={{
                              ...T.caption,
                              fontSize: 10,
                              opacity: 0.65,
                              marginTop: 3,
                              textAlign: mine ? "right" : "left",
                            }}
                          >
                            {timeAgo(m.createdAt)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  padding: "10px 12px",
                  paddingBottom: "max(10px, env(safe-area-inset-bottom))",
                  borderTop: `1px solid ${C.border}`,
                  background: C.surface,
                }}
              >
                <Field
                  placeholder="Écrire un message…"
                  value={newMsg}
                  onChange={e => setNewMsg(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && sendMessage()}
                  style={{ flex: 1 }}
                  inputStyle={{ height: 44, borderRadius: R.pill, background: C.surfaceAlt }}
                />
                <Button
                  onClick={sendMessage}
                  style={{ width: 44, padding: 0, borderRadius: R.pill }}
                  aria-label="Envoyer"
                >
                  <Send size={17} />
                </Button>
              </div>
            </div>
          )}

          {/* ---------------- Outils ---------------- */}
          {activeTab === "outils" && !activeTool && (
            <OutilsScreen
              onOpenTool={(id) => {
                setActiveTool(id);
                if (id === "dimzagre") enregistrerUsageDimZagre();
              }}
            />
          )}

          {activeTab === "outils" && activeTool === "dimzagre" && (
            <DimZagre onClose={() => setActiveTool(null)} />
          )}

          {activeTab === "outils" && activeTool === "dimplan" && (
            <OutilHTML
              src="/outils/dimplan/index.html"
              titre="DimPlan"
              onClose={() => setActiveTool(null)}
            />
          )}

          {activeTab === "outils" && activeTool === "visionelec" && (
            <OutilHTML
              src="/outils/visionelec/index.html"
              titre="VisionElec"
              onClose={() => setActiveTool(null)}
            />
          )}

          {activeTab === "outils" && activeTool === "schemelec" && (
            <OutilHTML
              src="/outils/schemelec/index.html"
              titre="SchemElec"
              onClose={() => setActiveTool(null)}
            />
          )}

          {/* ---------------- Admin ---------------- */}
          {activeTab === "admin" && profile.role === "admin" && (
            <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
              <SectionTitle>Administration</SectionTitle>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                {[
                  {
                    value: electriciens.length,
                    label: "Électriciens actifs",
                    color: C.success,
                    icon: Users,
                  },
                  {
                    value: posts.length,
                    label: "Publications",
                    color: C.accent,
                    icon: Zap,
                  },
                ].map(({ value, label, color, icon: Icon }) => (
                  <Card key={label} style={{ padding: 14 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 8,
                      }}
                    >
                      <span style={{ ...T.display, fontSize: 26, color }}>{value}</span>
                      <span
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 9,
                          background: `${color}18`,
                          border: `1px solid ${color}33`,
                          display: "grid",
                          placeItems: "center",
                          color,
                        }}
                      >
                        <Icon size={15} />
                      </span>
                    </div>
                    <div style={{ ...T.caption, color: C.muted }}>{label}</div>
                  </Card>
                ))}
              </div>

              <Card style={{ padding: 16, marginBottom: 18 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 8,
                  }}
                >
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      background: C.infoSoft,
                      border: "1px solid rgba(79,142,247,0.3)",
                      display: "grid",
                      placeItems: "center",
                      color: C.info,
                    }}
                  >
                    <Download size={16} />
                  </span>
                  <div>
                    <div style={{ ...T.h3 }}>Mise à jour de l'app</div>
                    <div style={{ ...T.caption, color: C.faint }}>
                      Distribution directe par GitHub
                    </div>
                  </div>
                </div>
                <p style={{ ...T.small, color: C.muted, margin: "0 0 12px" }}>
                  Publie la dernière version construite par GitHub Actions. Les
                  téléphones à jour installent le nouveau contenu{" "}
                  <strong style={{ color: C.textSoft }}>sans rien installer</strong>{" "}
                  : le téléchargement se fait dans l'app, avec une barre de
                  progression, puis l'interface redémarre seule. Une APK n'est
                  proposée que si la version ajoute des éléments natifs.
                </p>

                <BlocDiagnostic />

                {ghRelease ? (
                  <>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        background: C.bg,
                        border: `1px solid ${C.border}`,
                        borderRadius: R.md,
                        padding: "10px 12px",
                        marginBottom: 10,
                      }}
                    >
                      <span style={{ ...T.small, color: C.textSoft }}>
                        Version prête
                      </span>
                      <div style={{ display: "flex", gap: 6 }}>
                        {ghRelease.bundleUrl ? (
                          <Badge tone="success" icon={<Zap size={10} />}>
                            Instantanée
                          </Badge>
                        ) : (
                          <Badge tone="neutral">APK</Badge>
                        )}
                        <Badge tone="accent">{ghRelease.latestVersionName}</Badge>
                      </div>
                    </div>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                        marginBottom: 10,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={changementsNatifs}
                        onChange={(e) => setChangementsNatifs(e.target.checked)}
                        style={{ marginTop: 2 }}
                      />
                      <span style={{ ...T.caption, color: C.muted }}>
                        Cette version contient des changements natifs (nouveau
                        plugin, permission, icône…). Les téléphones devront
                        alors installer l'APK.
                      </span>
                    </label>
                    <Button
                      variant="success"
                      full
                      loading={publishing}
                      icon={<CheckCircle2 size={16} />}
                      onClick={publishRelease}
                    >
                      Publier cette version
                    </Button>
                    <p style={{ ...T.caption, color: C.faint, margin: "8px 0 0" }}>
                      APK minimale 1.0.{PREMIERE_VERSION_CHECKSUM} : les
                      téléphones plus anciens recevront l'invitation à installer
                      l'APK une dernière fois.
                    </p>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    full
                    icon={<RefreshCw size={15} />}
                    onClick={checkRelease}
                  >
                    Vérifier la dernière release
                  </Button>
                )}
              </Card>

              {/* Modifications de profil en attente */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <span style={{ ...T.overline, color: C.muted }}>
                  Profils à valider
                </span>
                <Badge tone={pendingProfiles.length ? "accent" : "neutral"}>
                  {pendingProfiles.length}
                </Badge>
              </div>

              {pendingProfiles.length === 0 ? (
                <Card
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: 12,
                    marginBottom: 18,
                  }}
                >
                  <CheckCircle2 size={16} style={{ color: C.success }} />
                  <span style={{ ...T.caption, color: C.muted }}>
                    Aucune modification de profil en attente.
                  </span>
                </Card>
              ) : (
                pendingProfiles.map(u => (
                  <Card key={u.id} style={{ padding: 14, marginBottom: 8 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 11,
                        marginBottom: 10,
                      }}
                    >
                      <Avatar name={u.pendingProfile.name || u.name} size={40} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ ...T.bodyStrong }}>{u.name}</div>
                        <div style={{ ...T.caption, color: C.muted }}>
                          Demande de {u.pendingProfile.name || u.name}
                        </div>
                      </div>
                    </div>
                    {[
                      ["Ville", u.pendingProfile.ville],
                      ["Spécialité", u.pendingProfile.specialite],
                      ["Téléphone", u.pendingProfile.phone],
                      ["Présentation", u.pendingProfile.bio],
                    ].map(([label, valeur]) => (
                      <div
                        key={label}
                        style={{
                          ...T.caption,
                          color: C.textSoft,
                          marginBottom: 3,
                        }}
                      >
                        <span style={{ color: C.faint }}>{label} : </span>
                        {valeur || "—"}
                      </div>
                    ))}
                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <Button
                        variant="success"
                        size="sm"
                        full
                        icon={<CheckCircle2 size={14} />}
                        onClick={() => approveProfileChange(u)}
                      >
                        Valider
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        full
                        icon={<XCircle size={14} />}
                        onClick={() => rejectProfileChange(u)}
                      >
                        Refuser
                      </Button>
                    </div>
                  </Card>
                ))
              )}

              {/* Responsables */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <span style={{ ...T.overline, color: C.muted }}>
                  Responsables
                </span>
                <Badge tone="neutral">{responsables.length}</Badge>
              </div>

              <Button
                variant="outline"
                full
                icon={<Plus size={15} />}
                onClick={() => {
                  setResponsableEdit(null);
                  setResponsableOpen(true);
                }}
                style={{ marginBottom: 10 }}
              >
                Nommer un responsable
              </Button>

              {responsables.length === 0 ? (
                <Card
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: 12,
                    marginBottom: 18,
                    background: "transparent",
                    borderStyle: "dashed",
                  }}
                >
                  <ClipboardList size={16} style={{ color: C.faint }} />
                  <span style={{ ...T.caption, color: C.faint }}>
                    Aucun responsable nommé pour le moment.
                  </span>
                </Card>
              ) : (
                responsables.map(u => (
                  <Card key={u.id} style={{ padding: 14, marginBottom: 8 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 11,
                        marginBottom: 8,
                      }}
                    >
                      <Avatar name={u.name} size={40} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ ...T.bodyStrong }}>{u.name}</div>
                        <div style={{ ...T.caption, color: C.accent }}>
                          {u.responsable.titre || "Responsable"}
                        </div>
                      </div>
                      <Badge tone="accent" icon={<ClipboardList size={11} />}>
                        {(u.responsable.taches || []).length}
                      </Badge>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 5,
                        marginBottom: 10,
                      }}
                    >
                      {(u.responsable.taches || []).map((t, i) => (
                        <span
                          key={i}
                          style={{
                            ...T.caption,
                            color: C.textSoft,
                            background: C.bg,
                            border: `1px solid ${C.border}`,
                            borderRadius: R.pill,
                            padding: "3px 9px",
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        full
                        icon={<Pencil size={14} />}
                        onClick={() => {
                          setResponsableEdit(u);
                          setResponsableOpen(true);
                        }}
                      >
                        Modifier
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        full
                        icon={<Trash2 size={14} />}
                        onClick={() => removeResponsable(u)}
                      >
                        Retirer
                      </Button>
                    </div>
                  </Card>
                ))
              )}

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <span style={{ ...T.overline, color: C.muted }}>
                  Demandes en attente
                </span>
                <Badge tone={pendingUsers.length ? "danger" : "neutral"}>
                  {pendingUsers.length}
                </Badge>
              </div>

              {pendingUsers.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 size={22} />}
                  title="Tout est à jour"
                  text="Aucune demande d'inscription en attente."
                />
              ) : (
                pendingUsers.map(u => (
                  <Card key={u.id} style={{ padding: 14, marginBottom: 8 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 11,
                        marginBottom: 12,
                      }}
                    >
                      <Avatar name={u.name} size={42} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ ...T.bodyStrong }}>{u.name}</div>
                        <div style={{ ...T.caption, color: C.muted }}>
                          {[u.ville, u.specialite].filter(Boolean).join(" · ")}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="success"
                      full
                      size="sm"
                      icon={<CheckCircle2 size={15} />}
                      onClick={() => approveUser(u.id)}
                    >
                      Approuver
                    </Button>
                  </Card>
                ))
              )}
            </div>
          )}
        </main>

        {/* Barre d'onglets */}
        {!activeTool && !estGrandEcran && !(activeTab === "messages" && chatWith) && (
        <nav
          className="eb-bottom-nav"
          style={{
            position: "fixed",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            width: "100%",
            maxWidth: 540,
            zIndex: 30,
            display: "flex",
            gap: 2,
            padding: "8px 10px",
            paddingBottom: "max(8px, env(safe-area-inset-bottom))",
            background: "rgba(10,16,28,0.9)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            borderTop: `1px solid ${C.border}`,
          }}
        >
          {tabs.map(({ id, icon: Icon, label, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id);
                  setChatWith(null);
                  setActiveTool(null);
                }}
                className="eb-btn"
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                  padding: "8px 4px",
                  border: "none",
                  borderRadius: R.md,
                  background: active ? C.accentSoft : "transparent",
                  color: active ? C.accent : C.faint,
                  fontFamily: "'Inter', system-ui, sans-serif",
                  fontSize: 10.5,
                  fontWeight: active ? 700 : 500,
                  letterSpacing: "0.01em",
                  cursor: "pointer",
                }}
              >
                <div style={{ position: "relative", display: "grid" }}>
                  <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                  {badge > 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: -5,
                        right: -10,
                        minWidth: 15,
                        height: 15,
                        padding: "0 4px",
                        borderRadius: 999,
                        background: C.danger,
                        color: "#fff",
                        fontSize: 9,
                        fontWeight: 800,
                        lineHeight: 1,
                        display: "grid",
                        placeItems: "center",
                        border: `2px solid ${C.bg}`,
                      }}
                    >
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </div>
                {label}
              </button>
            );
          })}
        </nav>
        )}
      </div>

      <DemandeSheet
        open={demandeOpen}
        onClose={() => setDemandeOpen(false)}
        profil={profile}
        initialType={demandeType}
        onSubmit={creerDemande}
        uploadPhoto={uploadPhoto}
      />

      <SignalementSheet
        cible={signalementCible}
        onClose={() => setSignalementCible(null)}
        onEnvoyer={envoyerSignalement}
      />

      <VerificationSheet
        open={verifOpen}
        initial={maVerification}
        profil={profile}
        onClose={() => setVerifOpen(false)}
        onEnvoyer={envoyerVerification}
        uploadPhoto={uploadPhoto}
      />

      <CompletionProfil
        open={besoinCompletion}
        profil={profile}
        onSave={completerProfil}
      />

      <NouveauMessageSheet
        open={nouveauMessageOpen}
        onClose={() => setNouveauMessageOpen(false)}
        contacts={contactsMessage}
        profil={profile}
        onSelect={(u) => {
          setNouveauMessageOpen(false);
          openChat(u);
        }}
      />

      <ProfileSheet
        person={viewProfile}
        currentUser={profile}
        currentUid={user.uid}
        isAdmin={profile.role === "admin"}
        onClose={() => setViewProfile(null)}
        onMessage={openChat}
        onSave={saveProfile}
        onApproveProfile={approveProfileChange}
        onRejectProfile={rejectProfileChange}
        onToggleVerified={toggleVerified}
        onToggleDisponible={toggleDisponible}
        onNominateResponsable={(membre) => {
          setResponsableEdit(membre);
          setResponsableOpen(true);
        }}
        onSignaler={(p) =>
          ouvrirSignalement({
            type: "profil",
            id: p.id || p.uid || "",
            nom: p.name || "",
            auteur: p.id || p.uid || "",
          })
        }
        maVerification={maVerification}
        onOuvrirVerification={() => setVerifOpen(true)}
      />

      {responsableOpen && (
        <ResponsableSheet
          members={users.filter((u) => u.approved && u.role !== "admin")}
          initial={responsableEdit?.responsable ? responsableEdit : null}
          selectedId={responsableEdit?.id || ""}
          onClose={() => {
            setResponsableOpen(false);
            setResponsableEdit(null);
          }}
          onSave={saveResponsable}
          onRemove={removeResponsable}
        />
      )}

      {notifsOpen && (
        <NotificationsSheet
          items={notifications}
          nonLues={nonLues}
          onClose={() => setNotifsOpen(false)}
          onOpen={ouvrirNotification}
          onMarkAll={marquerNotifsLues}
        />
      )}
    </div>
  );
}

/* ================================================================== */
/* Écran Outils                                                        */
/* ================================================================== */

const OUTILS = [
  {
    id: "dimzagre",
    icon: Sun,
    titre: "Dimensionnement solaire",
    texte: "Panneaux, batteries, régulateur, onduleur et devis imprimable.",
  },
  {
    id: "dimplan",
    icon: FileCheck,
    titre: "DimPlan",
    texte: "Dossier d'installation : plan, tableau électrique et fiches imprimables.",
  },
  {
    id: "visionelec",
    icon: Camera,
    titre: "VisionElec",
    texte: "Reconnaissance de plans et électricité 2D/3D (OpenCV, hors ligne).",
  },
  {
    id: "schemelec",
    icon: Zap,
    titre: "SchemElec",
    texte: "Schémas de câblage électrique domestique (NF C 15-100), vérification et export.",
  },
];

function OutilsScreen({ onOpenTool }) {
  return (
    <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
      <SectionTitle
        action={
          <Badge tone="neutral">
            {OUTILS.length} outil{OUTILS.length > 1 ? "s" : ""}
          </Badge>
        }
      >
        Outils
      </SectionTitle>

      {OUTILS.map(({ id, icon: Icon, titre, texte }) => (
        <Card
          key={id}
          hover
          onClick={() => onOpenTool(id)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: 14,
            marginBottom: 10,
            cursor: "pointer",
          }}
        >
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 14,
              background: C.accentSoft,
              border: `1px solid ${C.accentBorder}`,
              display: "grid",
              placeItems: "center",
              color: C.accent,
              flexShrink: 0,
            }}
          >
            <Icon size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...T.bodyStrong, color: C.text }}>{titre}</div>
            <div style={{ ...T.caption, color: C.muted, marginTop: 2 }}>
              {texte}
            </div>
          </div>
          <ChevronRight size={17} style={{ color: C.faint }} />
        </Card>
      ))}

      <Card
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: 14,
          background: "transparent",
          borderStyle: "dashed",
        }}
      >
        <Wrench size={17} style={{ color: C.faint }} />
        <div style={{ ...T.caption, color: C.faint }}>
          D'autres outils seront ajoutés ici.
        </div>
      </Card>
    </div>
  );
}

/* Outil HTML autonome (DimPlan, VisionElec) affiché dans l'application :
   page statique servie depuis public/outils/, dans un cadre plein écran. */
function OutilHTML({ src, titre, onClose }) {
  return (
    <div
      className="eb-fade"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: C.bg,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 14px",
          borderBottom: `1px solid ${C.border}`,
          background: C.card,
        }}
      >
        <Button variant="ghost" size="sm" icon={<ArrowLeft size={16} />} onClick={onClose}>
          Retour
        </Button>
        <div style={{ ...T.bodyStrong, color: C.text }}>{titre}</div>
      </div>
      <iframe
        src={src}
        title={titre}
        style={{ flex: 1, width: "100%", border: 0, background: C.bg }}
      />
    </div>
  );
}

/* ================================================================== */
/* Carte de publication                                                */
/* ================================================================== */

function PostCard({
  post,
  author,
  currentUserId,
  users,
  commentValue,
  onCommentChange,
  onComment,
  onLike,
  onApply,
  isAdmin,
  onOpenProfile,
  onOpenImage,
  onSignaler
}) {
  const [liveComments, setLiveComments] = useState([]);
  const [candidatures, setCandidatures] = useState([]);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMsg, setApplyMsg] = useState("");
  const [applying, setApplying] = useState(false);

  const isMission = post.type === "mission";
  const isAuthor = post.userId === currentUserId;
  const myCandidature = candidatures.find(c => c.userId === currentUserId);

  // Les commentaires vivent dans une sous-collection : chaque post écoute les
  // siens, et deux rédacteurs simultanés ne s'écrasent plus.
  useEffect(() => {
    if (!post.id) return;
    const q = query(
      collection(db, "posts", post.id, "comments"),
      orderBy("createdAt", "asc"),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) =>
        setLiveComments(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (e) => console.log("comments:", e.code)
    );
    return () => unsub();
  }, [post.id]);

  // Candidatures aux missions (Lot 2).
  useEffect(() => {
    if (!post.id || post.type !== "mission") return;
    const q = query(
      collection(db, "posts", post.id, "candidatures"),
      orderBy("createdAt", "asc"),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) =>
        setCandidatures(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (e) => console.log("candidatures:", e.code)
    );
    return () => unsub();
  }, [post.id, post.type]);

  const postuler = async () => {
    if (applying) return;
    setApplying(true);
    try {
      await onApply(applyMsg);
      setApplyOpen(false);
      setApplyMsg("");
    } catch (e) {
      // L'application affiche déjà le message d'erreur.
    } finally {
      setApplying(false);
    }
  };

  const liked = (post.likes || []).includes(currentUserId);
  // Les posts créés avant la migration gardent leurs commentaires dans le
  // document : on les affiche avant les nouveaux.
  const comments = [...(post.comments || []), ...liveComments];
  const images = post.images || [];

  return (
    <Card style={{ padding: 14, marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <Avatar name={author.name} size={42} onClick={onOpenProfile} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              ...T.bodyStrong,
              color: C.text,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {author.name}
          </div>
          <div
            style={{
              ...T.caption,
              color: C.faint,
              display: "flex",
              alignItems: "center",
              gap: 4,
              marginTop: 1,
            }}
          >
            {author.ville && (
              <>
                <MapPin size={11} />
                {author.ville}
                <span style={{ opacity: 0.5 }}>·</span>
              </>
            )}
            {timeAgo(post.createdAt) || "à l'instant"}
          </div>
        </div>
        {post.type === "mission" && (
          <Badge tone="danger" icon={<Megaphone size={11} />}>
            Mission
          </Badge>
        )}
        {!isAuthor && onSignaler && (
          <IconButton label="Signaler" size={30} onClick={onSignaler}>
            <Flag size={14} />
          </IconButton>
        )}
      </div>

      {post.content && (
        <p
          style={{
            ...T.body,
            color: C.textSoft,
            margin: "0 0 12px",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {post.content}
        </p>
      )}

      {images.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: images.length === 1 ? "1fr" : "1fr 1fr",
            gap: 4,
            marginBottom: 12,
            borderRadius: R.md,
            overflow: "hidden",
            border: `1px solid ${C.border}`,
          }}
        >
          {images.map((img, i) => (
            <img
              key={i}
              src={img}
              alt=""
              loading="lazy"
              onClick={() => onOpenImage(img)}
              style={{
                width: "100%",
                height: images.length === 1 ? 240 : 132,
                objectFit: "cover",
                cursor: "zoom-in",
                display: "block",
                background: C.surfaceAlt,
              }}
            />
          ))}
        </div>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          paddingTop: 10,
          borderTop: `1px solid ${C.border}`,
        }}
      >
        <button
          onClick={onLike}
          className="eb-btn"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            height: 34,
            padding: "0 12px",
            borderRadius: R.pill,
            background: liked ? C.accentSoft : "transparent",
            border: `1px solid ${liked ? C.accentBorder : "transparent"}`,
            color: liked ? C.accent : C.muted,
            ...T.smallStrong,
            cursor: "pointer",
          }}
        >
          <Heart size={15} fill={liked ? C.accent : "none"} />
          {(post.likes || []).length}
        </button>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            height: 34,
            padding: "0 12px",
            color: C.muted,
            ...T.smallStrong,
          }}
        >
          <MessageSquare size={15} />
          {comments.length}
        </div>
      </div>

      {isMission && (
        <div
          style={{
            marginTop: 10,
            paddingTop: 10,
            borderTop: `1px solid ${C.border}`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <span
              style={{
                ...T.caption,
                color: C.muted,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <ClipboardList size={13} />
              {candidatures.length} candidature
              {candidatures.length > 1 ? "s" : ""}
            </span>
            {!isAuthor && !myCandidature && (
              <Button
                size="sm"
                variant={applyOpen ? "secondary" : "success"}
                icon={<UserCheck size={14} />}
                onClick={() => setApplyOpen(o => !o)}
              >
                {applyOpen ? "Fermer" : "Postuler"}
              </Button>
            )}
            {!isAuthor && myCandidature && (
              <Badge tone="success" icon={<CheckCircle2 size={11} />}>
                Candidature envoyée
              </Badge>
            )}
          </div>

          {!isAuthor && applyOpen && !myCandidature && (
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <Field
                placeholder="Message (optionnel)"
                value={applyMsg}
                onChange={e => setApplyMsg(e.target.value)}
                style={{ flex: 1 }}
                inputStyle={{ height: 38, fontSize: 13 }}
              />
              <Button
                variant="success"
                loading={applying}
                onClick={postuler}
                style={{ width: 46, padding: 0 }}
                aria-label="Envoyer la candidature"
              >
                <Send size={15} />
              </Button>
            </div>
          )}

          {(isAuthor || isAdmin) && candidatures.length > 0 && (
            <div
              style={{
                marginTop: 8,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              {candidatures.map(c => (
                <div
                  key={c.id}
                  style={{
                    background: C.bg,
                    border: `1px solid ${C.border}`,
                    borderRadius: R.sm,
                    padding: "8px 11px",
                    ...T.small,
                    color: C.textSoft,
                  }}
                >
                  <span style={{ color: C.accent, fontWeight: 600 }}>
                    {c.userName || "Membre"}
                  </span>
                  {c.message ? ` — ${c.message}` : ""}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {comments.length > 0 && (
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
          {comments.map((c, i) => {
            const auteur = users.find(u => u.id === c.userId);
            return (
              <div
                key={i}
                style={{
                  background: C.bg,
                  border: `1px solid ${C.border}`,
                  borderRadius: R.sm,
                  padding: "8px 11px",
                  ...T.small,
                  color: C.textSoft,
                }}
              >
                <span style={{ color: C.accent, fontWeight: 600 }}>
                  {auteur?.name || "Membre"}{" "}
                </span>
                {c.text}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <Field
          placeholder="Écrire un commentaire…"
          value={commentValue}
          onChange={e => onCommentChange(e.target.value)}
          onKeyDown={e => e.key === "Enter" && onComment()}
          style={{ flex: 1 }}
          inputStyle={{ height: 38, borderRadius: R.pill, fontSize: 13 }}
        />
        <Button
          variant="secondary"
          onClick={onComment}
          aria-label="Envoyer le commentaire"
          style={{ width: 38, height: 38, padding: 0, borderRadius: R.pill }}
        >
          <Send size={15} />
        </Button>
      </div>
    </Card>
  );
}

/* ================================================================== */
/* Fiche profil                                                        */
/* ================================================================== */

function ProfileSheet({
  person,
  currentUser,
  currentUid,
  isAdmin,
  onClose,
  onMessage,
  onSave,
  onApproveProfile,
  onRejectProfile,
  onToggleVerified,
  onToggleDisponible,
  onNominateResponsable,
  onSignaler,
  maVerification,
  onOuvrirVerification,
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    ville: "",
    specialite: "",
    phone: "",
    bio: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Comparaison avec l'uid d'authentification. Les documents n'ont pas de
  // champ `uid` : comparer `person.uid` et `currentUser.uid` rendait la
  // condition toujours vraie (undefined === undefined), ce qui permettait
  // d'éditer — et de copier — le profil de n'importe qui.
  const isSelf =
    !!person &&
    !!currentUid &&
    (person.id === currentUid || person.uid === currentUid);

  useEffect(() => {
    if (!person) return;
    setEditing(false);
    setError("");
    setForm({
      name: person.name || "",
      ville: person.ville || "",
      specialite: person.specialite || "",
      phone: person.phone || "",
      bio: person.bio || "",
    });
  }, [person]);

  if (!person) return null;

  // Pour son propre profil, on affiche la version synchronisée du document
  // (la copie ouverte depuis la liste peut être ancienne).
  if (isSelf && currentUser) {
    person = { ...person, ...currentUser, id: currentUid };
  }
  const role =
    person.role === "admin"
      ? "Administrateur"
      : person.role === "client"
        ? "Client"
        : "Électricien";

  // État du dossier de confiance (le document personnel est plus récent que
  // le champ recopié sur le profil).
  const statutVerif =
    (isSelf && maVerification?.statut) ||
    person.verificationStatut ||
    "non_commence";

  const enregistrer = async () => {
    if (!isSelf) {
      setError("Tu ne peux modifier que ton propre profil.");
      return;
    }
    if (!form.name.trim()) {
      setError("Le nom est obligatoire.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        name: form.name.trim(),
        ville: form.ville.trim(),
        specialite: form.specialite.trim(),
        phone: form.phone.trim(),
        bio: form.bio.trim(),
      });
      setEditing(false);
    } catch (e) {
      setError("Enregistrement impossible. Réessaie dans un instant.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open onClose={onClose}>
      <div style={{ padding: "6px 22px 0" }}>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <IconButton label="Fermer" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>

        {/* Bandeau de l'espace électricien */}
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: R.lg,
            border: `1px solid ${C.border}`,
            background:
              "radial-gradient(120% 140% at 100% 0%, rgba(245,158,11,0.18), transparent 55%), linear-gradient(155deg, #1a2a45 0%, #0e1728 100%)",
            padding: "18px 16px 20px",
            textAlign: "center",
          }}
        >
          <svg
            width="150"
            height="150"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ position: "absolute", right: -28, top: -30, opacity: 0.07 }}
          >
            <polygon
              points="15.1,3.1 7.5,14.1 11.6,14.1 9.2,20.9 16.5,10.6 12.2,10.6"
              fill={C.accent}
            />
          </svg>
          <div
            style={{
              ...T.overline,
              color: C.accent,
              marginBottom: 12,
              position: "relative",
            }}
          >
            {isSelf
              ? person.role === "client"
                ? "Mon espace client"
                : "Mon espace électricien"
              : "Profil du réseau"}
          </div>
          <div style={{ display: "inline-block", position: "relative" }}>
            <Avatar name={person.name} size={82} ring />
          </div>
          <h2 style={{ ...T.h1, margin: "14px 0 7px", position: "relative" }}>
            {person.name}
          </h2>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              position: "relative",
            }}
          >
            <Badge
              tone={person.role === "admin" ? "accent" : "info"}
              icon={<ShieldCheck size={11} />}
            >
              {role}
            </Badge>
            {person.approved === false && <Badge tone="danger">En attente</Badge>}
            {person.verified && (
              <Badge tone="success" icon={<BadgeCheck size={11} />}>
                Vérifié
              </Badge>
            )}
            {!person.verified &&
              NIVEAUX_CONFIANCE[person.verificationNiveau] && (
                <Badge
                  tone={
                    NIVEAUX_CONFIANCE[person.verificationNiveau].tone
                  }
                  icon={<Award size={11} />}
                >
                  {NIVEAUX_CONFIANCE[person.verificationNiveau].label}
                </Badge>
              )}
            {person.responsable && (
              <Badge tone="accent" icon={<ClipboardList size={11} />}>
                {person.responsable.titre || "Responsable"}
              </Badge>
            )}
          </div>

          {person.responsable && person.responsable.taches?.length > 0 && (
            <div
              style={{
                position: "relative",
                marginTop: 12,
                padding: "10px 12px",
                borderRadius: R.md,
                background: "rgba(255,255,255,0.04)",
                border: `1px solid ${C.border}`,
                textAlign: "left",
              }}
            >
              <div style={{ ...T.overline, color: C.accent, marginBottom: 6 }}>
                Travaux confiés
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                {person.responsable.taches.map((t, i) => (
                  <span
                    key={i}
                    style={{
                      ...T.caption,
                      color: C.textSoft,
                      background: C.bg,
                      border: `1px solid ${C.border}`,
                      borderRadius: R.pill,
                      padding: "3px 9px",
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {isSelf && person.pendingProfile && (
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 8,
              marginTop: 14,
              padding: "10px 12px",
              borderRadius: R.md,
              background: C.accentSoft,
              border: `1px solid ${C.accentBorder}`,
              ...T.small,
              color: C.accent,
            }}
          >
            <Clock size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Ta demande de modification est <b>en attente de validation</b> par
              un administrateur. Tes informations actuelles restent visibles en
              attendant.
            </span>
          </div>
        )}

        {isSelf && person.role === "electricien" && (
          <div
            style={{
              marginTop: 14,
              padding: "12px 14px",
              borderRadius: R.md,
              background: C.bg,
              border: `1px solid ${C.border}`,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
                flexWrap: "wrap",
              }}
            >
              <Award size={16} style={{ color: C.accent }} />
              <span style={{ ...T.smallStrong, color: C.text }}>
                Confiance & vérification
              </span>
              {NIVEAUX_CONFIANCE[person.verificationNiveau] && (
                <Badge
                  tone={NIVEAUX_CONFIANCE[person.verificationNiveau].tone}
                  icon={<ShieldCheck size={11} />}
                >
                  {NIVEAUX_CONFIANCE[person.verificationNiveau].label}
                </Badge>
              )}
            </div>
            <p style={{ ...T.caption, color: C.muted, margin: "0 0 10px" }}>
              {statutVerif === "soumise"
                ? "Ton dossier est envoyé : un responsable le vérifie avant de te donner un niveau de confiance."
                : statutVerif === "refusee"
                  ? "Ton dossier doit être complété. Reprends la vérification guidée pour envoyer les pièces manquantes."
                  : person.verificationNiveau > 0
                    ? "Ton niveau de confiance est visible sur ton profil. Tu peux mettre à jour tes pièces à tout moment."
                    : "Identité, diplôme et expérience : un dossier guidé en 4 étapes qui rassure les clients et les missions."}
            </p>
            <Button
              variant="secondary"
              size="sm"
              full
              icon={<FileCheck size={14} />}
              onClick={onOuvrirVerification}
            >
              {statutVerif === "soumise"
                ? "Suivre mon dossier"
                : statutVerif === "refusee"
                  ? "Reprendre mon dossier"
                  : person.verificationNiveau > 0
                    ? "Mettre à jour mon dossier"
                    : "Commencer ma vérification"}
            </Button>
          </div>
        )}

        {editing ? (
          <div style={{ marginTop: 18 }}>
            <div style={{ ...T.overline, color: C.muted, marginBottom: 4 }}>
              Modifier mes informations
            </div>
            <div
              style={{ ...T.caption, color: C.faint, marginBottom: 12 }}
            >
              Tes changements seront visibles après validation par un
              administrateur.
            </div>
            <Field
              label="Nom complet"
              icon={<User size={16} />}
              placeholder="Ex. Ouédraogo Issa"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              style={{ marginBottom: 12 }}
              inputStyle={{ height: 44 }}
            />
            <Select
              label="Ville"
              icon={<MapPin size={16} />}
              placeholder="Choisir une ville…"
              value={form.ville}
              onChange={(e) => setForm({ ...form, ville: e.target.value })}
              style={{ marginBottom: 12 }}
              selectStyle={{ height: 44 }}
            >
              {VILLES_NOMS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </Select>
            {person.role !== "client" && (
              <Select
                label="Spécialité"
                icon={<Briefcase size={16} />}
                placeholder="Choisir une spécialité…"
                value={form.specialite}
                onChange={(e) => setForm({ ...form, specialite: e.target.value })}
                style={{ marginBottom: 12 }}
                selectStyle={{ height: 44 }}
              >
                {SPECIALITES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            )}
            <Field
              label="Téléphone"
              icon={<Phone size={16} />}
              type="tel"
              placeholder="+226 70 00 00 00"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              style={{ marginBottom: 12 }}
              inputStyle={{ height: 44 }}
            />
            <TextArea
              label="Présentation"
              placeholder="Décris ton activité, tes services, ton expérience…"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              inputStyle={{ minHeight: 90 }}
            />
            {error && (
              <div style={{ ...T.caption, color: C.danger, marginTop: 8 }}>
                {error}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <Button
                variant="secondary"
                full
                disabled={saving}
                onClick={() => {
                  setEditing(false);
                  setError("");
                }}
              >
                Annuler
              </Button>
              <Button full loading={saving} onClick={enregistrer}>
                Envoyer pour validation
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
                margin: "16px 0 4px",
              }}
            >
              <div
                style={{
                  background: C.bg,
                  border: `1px solid ${C.border}`,
                  borderRadius: R.md,
                  padding: "11px 12px",
                }}
              >
                <div
                  style={{
                    ...T.caption,
                    color: C.faint,
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    marginBottom: 3,
                  }}
                >
                  <MapPin size={11} /> Ville
                </div>
                <div style={{ ...T.smallStrong, color: C.text }}>
                  {person.ville || "Non renseignée"}
                </div>
              </div>
              <div
                style={{
                  background: C.bg,
                  border: `1px solid ${C.border}`,
                  borderRadius: R.md,
                  padding: "11px 12px",
                }}
              >
                <div
                  style={{
                    ...T.caption,
                    color: C.faint,
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    marginBottom: 3,
                  }}
                >
                  {person.role === "client" ? (
                    <>
                      <Phone size={11} /> Téléphone
                    </>
                  ) : (
                    <>
                      <Briefcase size={11} /> Spécialité
                    </>
                  )}
                </div>
                <div style={{ ...T.smallStrong, color: C.text }}>
                  {person.role === "client"
                    ? person.phone || "Non renseigné"
                    : person.specialite || "Électricité générale"}
                </div>
              </div>
            </div>

            {person.role !== "client" && person.phone && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginTop: 10,
                  padding: "10px 12px",
                  background: C.bg,
                  border: `1px solid ${C.border}`,
                  borderRadius: R.md,
                  ...T.small,
                  color: C.muted,
                }}
              >
                <Phone size={14} style={{ flexShrink: 0 }} />
                <a
                  href={`tel:${person.phone}`}
                  style={{ color: C.textSoft, textDecoration: "none" }}
                >
                  {person.phone}
                </a>
              </div>
            )}

            {person.bio ? (
              <p style={{ ...T.small, color: C.muted, margin: "14px 0 0" }}>
                {person.bio}
              </p>
            ) : isSelf ? (
              <p style={{ ...T.caption, color: C.faint, margin: "14px 0 0" }}>
                Ajoute une présentation pour te faire connaître des autres membres.
              </p>
            ) : null}

            {person.email && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginTop: 14,
                  padding: "10px 12px",
                  background: C.bg,
                  border: `1px solid ${C.border}`,
                  borderRadius: R.md,
                  ...T.small,
                  color: C.muted,
                  overflow: "hidden",
                }}
              >
                <Mail size={14} style={{ flexShrink: 0 }} />
                <span
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {person.email}
                </span>
              </div>
            )}

            <AvisSection
              key={person.id || person.uid || "moi"}
              cible={person}
              moi={currentUser}
              currentUid={currentUid}
              isAdmin={isAdmin}
            />

            {isSelf ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  marginTop: 20,
                }}
              >
                {person.role !== "client" &&
                  person.role !== "admin" &&
                  onToggleDisponible && (
                    <Button
                      variant="secondary"
                      full
                      icon={<Radio size={16} />}
                      onClick={onToggleDisponible}
                    >
                      {person.disponible === false
                        ? "Je suis disponible pour des interventions"
                        : "Je ne suis plus disponible"}
                    </Button>
                  )}
                <Button
                  full
                  icon={<Pencil size={16} />}
                  onClick={() => setEditing(true)}
                >
                  Modifier mon profil
                </Button>
                <Button variant="ghost" full onClick={onClose}>
                  Fermer
                </Button>
              </div>
            ) : (
              <>
                {isAdmin && person.role !== "client" && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      marginTop: 18,
                    }}
                  >
                    {person.pendingProfile && (
                      <div
                        style={{
                          background: C.accentSoft,
                          border: `1px solid ${C.accentBorder}`,
                          borderRadius: R.md,
                          padding: "12px 13px",
                        }}
                      >
                        <div
                          style={{
                            ...T.overline,
                            color: C.accent,
                            marginBottom: 8,
                          }}
                        >
                          Demande de modification
                        </div>
                        {[
                          ["Nom", person.pendingProfile.name],
                          ["Ville", person.pendingProfile.ville],
                          ["Spécialité", person.pendingProfile.specialite],
                          ["Téléphone", person.pendingProfile.phone],
                          ["Présentation", person.pendingProfile.bio],
                        ].map(([label, valeur]) => (
                          <div
                            key={label}
                            style={{
                              ...T.caption,
                              color: C.textSoft,
                              marginBottom: 4,
                            }}
                          >
                            <span style={{ color: C.faint }}>{label} : </span>
                            {valeur || "—"}
                          </div>
                        ))}
                        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                          <Button
                            variant="success"
                            size="sm"
                            full
                            icon={<CheckCircle2 size={14} />}
                            onClick={() => onApproveProfile(person)}
                          >
                            Valider
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            full
                            icon={<XCircle size={14} />}
                            onClick={() => onRejectProfile(person)}
                          >
                            Refuser
                          </Button>
                        </div>
                      </div>
                    )}

                    <div style={{ display: "flex", gap: 8 }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        full
                        icon={<BadgeCheck size={14} />}
                        onClick={() => onToggleVerified(person)}
                      >
                        {person.verified ? "Retirer le badge" : "Vérifier"}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        full
                        icon={<ClipboardList size={14} />}
                        onClick={() => onNominateResponsable(person)}
                      >
                        {person.responsable ? "Modifier le rôle" : "Responsable"}
                      </Button>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
                  <Button
                    full
                    icon={<MessageCircle size={16} />}
                    onClick={() => onMessage(person)}
                  >
                    Envoyer un message
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={onClose}
                    style={{ width: 110 }}
                  >
                    Fermer
                  </Button>
                </div>
                {person.phone && lienWhatsApp(person.phone) && (
                  <a
                    href={lienWhatsApp(
                      person.phone,
                      `Bonjour ${person.name || ""}, je vous contacte via ElecBurkina.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="eb-btn"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      width: "100%",
                      height: 46,
                      marginTop: 8,
                      borderRadius: R.md,
                      background: C.successSoft,
                      border: "1px solid rgba(34,197,94,0.35)",
                      color: C.success,
                      textDecoration: "none",
                      fontFamily: FONT_DISPLAY,
                      fontWeight: 700,
                      fontSize: 14.5,
                    }}
                  >
                    <MessageCircle size={16} /> Contacter sur WhatsApp
                  </a>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  full
                  icon={<Flag size={13} />}
                  onClick={() => onSignaler && onSignaler(person)}
                  style={{ marginTop: 6, color: C.danger }}
                >
                  Signaler ce profil
                </Button>
              </>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}

/* ================================================================== */
/* Notation d'une intervention terminée                                */
/* ================================================================== */

function NotationSheet({ demande, onClose, onEnvoyer }) {
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (demande) {
      setNote(0);
      setTexte("");
      setErreur("");
      setEnvoi(false);
    }
  }, [demande]);

  const envoyer = async () => {
    if (!note) {
      setErreur("Choisissez une note de 1 à 5 étoiles.");
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      await onEnvoyer({ note, texte: texte.trim() });
    } catch (e) {
      setErreur("Enregistrement impossible. Réessayez.");
      setEnvoi(false);
    }
  };

  return (
    <Sheet open={!!demande} onClose={onClose}>
      <div style={{ padding: "6px 20px 20px" }}>
        <div style={{ ...T.overline, color: C.accent, marginBottom: 4 }}>
          Intervention terminée
        </div>
        <h2 style={{ ...T.h1, margin: 0, fontSize: 21 }}>
          Comment s'est passé le travail ?
        </h2>
        <p style={{ ...T.small, color: C.muted, margin: "8px 0 16px" }}>
          Votre avis aide les autres clients à choisir le bon électricien.
          {demande?.assignedToName
            ? ` Vous évaluez ${demande.assignedToName}.`
            : ""}
        </p>

        <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>
          <Etoiles note={note} size={34} onChange={setNote} />
        </div>
        <div
          style={{
            textAlign: "center",
            ...T.caption,
            color: C.faint,
            marginBottom: 14,
          }}
        >
          {note > 0
            ? ["", "Très insatisfait", "Insatisfait", "Correct", "Satisfait", "Excellent"][note]
            : "Touchez les étoiles pour noter"}
        </div>

        <TextArea
          label="Commentaire (facultatif)"
          placeholder="Ex. Travail soigné, arrivé rapidement…"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          inputStyle={{ minHeight: 80 }}
        />

        {erreur && (
          <div style={{ ...T.caption, color: C.danger, marginTop: 10 }}>
            {erreur}
          </div>
        )}

        <Button
          full
          size="lg"
          loading={envoi}
          icon={<Star size={16} />}
          onClick={envoyer}
          style={{ marginTop: 16 }}
        >
          Envoyer mon avis
        </Button>
        <Button variant="ghost" full onClick={onClose} style={{ marginTop: 8 }}>
          Plus tard
        </Button>
      </div>
    </Sheet>
  );
}

/* ================================================================== */
/* Avis et notes entre électriciens                                    */
/* ================================================================== */

function Etoiles({ note, size = 16, onChange }) {
  return (
    <div style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map(n => {
        const actif = n <= note;
        if (onChange) {
          return (
            <button
              key={n}
              onClick={() => onChange(n)}
              aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
              className="eb-btn"
              style={{
                background: "transparent",
                border: "none",
                padding: 0,
                cursor: "pointer",
                lineHeight: 0,
              }}
            >
              <Star
                size={size}
                fill={actif ? C.accent : "none"}
                color={actif ? C.accent : C.faint}
              />
            </button>
          );
        }
        return (
          <Star
            key={n}
            size={size}
            fill={actif ? C.accent : "none"}
            color={actif ? C.accent : C.faint}
          />
        );
      })}
    </div>
  );
}

function AvisSection({ cible, moi, currentUid, isAdmin }) {
  const cibleId = cible?.id || cible?.uid;
  const isSelf = !!currentUid && cibleId === currentUid;
  const [avis, setAvis] = useState([]);
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (!cibleId) return;
    const q = query(
      collection(db, "users", cibleId, "avis"),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      snap => setAvis(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log("avis:", e.code)
    );
    return () => unsub();
  }, [cibleId]);

  const monAvis = avis.find(a => a.id === currentUid);

  useEffect(() => {
    if (monAvis) {
      setNote(monAvis.note || 0);
      setTexte(monAvis.texte || "");
    }
  }, [monAvis]);

  const moyenne = avis.length
    ? avis.reduce((somme, a) => somme + (a.note || 0), 0) / avis.length
    : 0;

  const enregistrer = async () => {
    if (!note) {
      setErreur("Choisis une note de 1 à 5 étoiles.");
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      const ref = doc(db, "users", cibleId, "avis", currentUid);
      if (monAvis) {
        await updateDoc(ref, {
          note,
          texte: texte.trim(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          from: currentUid,
          fromName: moi?.name || "Membre",
          note,
          texte: texte.trim(),
          createdAt: serverTimestamp(),
        });
        notifyUser({
          toUid: cibleId,
          type: "review",
          title: "Nouvel avis",
          body: `${moi?.name || "Un membre"} t'a laissé ${note} étoile${
            note > 1 ? "s" : ""
          }.`,
          data: { route: "profile" },
        });
      }
      setOuvert(false);
    } catch (e) {
      setErreur("Enregistrement impossible. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  };

  const supprimer = async (a) => {
    try {
      await deleteDoc(doc(db, "users", cibleId, "avis", a.id));
    } catch (e) {
      console.log("avis delete:", e.code);
    }
  };

  return (
    <div style={{ marginTop: 16 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div style={{ ...T.overline, color: C.muted }}>Avis du réseau</div>
        {avis.length > 0 && (
          <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Etoiles note={Math.round(moyenne)} size={13} />
            <span style={{ ...T.caption, color: C.textSoft }}>
              {moyenne.toFixed(1)} ({avis.length})
            </span>
          </div>
        )}
      </div>

      {avis.length === 0 && (
        <div style={{ ...T.caption, color: C.faint, marginTop: 6 }}>
          {isSelf
            ? "Aucun avis reçu pour le moment."
            : "Aucun avis pour le moment. Sois le premier à en laisser un."}
        </div>
      )}

      {avis.length > 0 && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            marginTop: 8,
          }}
        >
          {avis.map(a => (
            <div
              key={a.id}
              style={{
                background: C.bg,
                border: `1px solid ${C.border}`,
                borderRadius: R.sm,
                padding: "8px 11px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <span style={{ ...T.smallStrong, color: C.accent }}>
                  {a.fromName || "Membre"}
                </span>
                <Etoiles note={a.note || 0} size={11} />
              </div>
              {a.texte ? (
                <div style={{ ...T.small, color: C.textSoft, marginTop: 3 }}>
                  {a.texte}
                </div>
              ) : null}
              {(a.id === currentUid || isAdmin) && (
                <button
                  onClick={() => supprimer(a)}
                  className="eb-btn"
                  style={{
                    marginTop: 5,
                    background: "transparent",
                    border: "none",
                    color: C.faint,
                    ...T.caption,
                    cursor: "pointer",
                    padding: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Trash2 size={12} /> Supprimer
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {!isSelf && (
        <div style={{ marginTop: 10 }}>
          {ouvert ? (
            <div
              style={{
                background: C.bg,
                border: `1px solid ${C.border}`,
                borderRadius: R.md,
                padding: 12,
              }}
            >
              <div style={{ ...T.caption, color: C.muted, marginBottom: 6 }}>
                Ta note
              </div>
              <Etoiles note={note} size={24} onChange={setNote} />
              <div style={{ marginTop: 10 }}>
                <TextArea
                  placeholder="Un commentaire ? (optionnel)"
                  value={texte}
                  onChange={e => setTexte(e.target.value)}
                  inputStyle={{ minHeight: 64 }}
                />
              </div>
              {erreur && (
                <div style={{ ...T.caption, color: C.danger, marginTop: 6 }}>
                  {erreur}
                </div>
              )}
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <Button variant="secondary" full onClick={() => setOuvert(false)}>
                  Annuler
                </Button>
                <Button full loading={envoi} onClick={enregistrer}>
                  {monAvis ? "Modifier" : "Publier"}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              full
              icon={<Star size={15} />}
              onClick={() => {
                setOuvert(true);
                setErreur("");
              }}
            >
              {monAvis ? "Modifier mon avis" : "Laisser un avis"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Nomination des responsables                                         */
/* ================================================================== */

function ResponsableSheet({ members, initial, selectedId, onClose, onSave, onRemove }) {
  const initTaches = initial?.responsable?.taches || [];
  const [membreId, setMembreId] = useState(selectedId || members[0]?.id || "");
  const [titre, setTitre] = useState(initial?.responsable?.titre || "");
  const [taches, setTaches] = useState(
    initTaches.filter(t => TACHES_RESPONSABLE.includes(t))
  );
  const [libre, setLibre] = useState(
    initTaches.filter(t => !TACHES_RESPONSABLE.includes(t)).join("\n")
  );
  const [saving, setSaving] = useState(false);

  const choisir = (id) => {
    setMembreId(id);
    const m = members.find(u => u.id === id);
    const liste = m?.responsable?.taches || [];
    setTitre(m?.responsable?.titre || "");
    setTaches(liste.filter(t => TACHES_RESPONSABLE.includes(t)));
    setLibre(liste.filter(t => !TACHES_RESPONSABLE.includes(t)).join("\n"));
  };

  const basculer = (tache) =>
    setTaches(prev =>
      prev.includes(tache) ? prev.filter(t => t !== tache) : [...prev, tache]
    );

  const enregistrer = async () => {
    if (!membreId) return;
    const perso = libre
      .split("\n")
      .map(t => t.trim())
      .filter(Boolean);
    const toutes = Array.from(new Set([...taches, ...perso])).slice(0, 12);
    setSaving(true);
    await onSave(membreId, { titre, taches: toutes });
    setSaving(false);
  };

  return (
    <Sheet open onClose={onClose}>
      <div style={{ padding: "6px 22px 22px" }}>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <IconButton label="Fermer" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>

        <div style={{ ...T.overline, color: C.accent, marginBottom: 4 }}>
          Équipe
        </div>
        <h2 style={{ ...T.h1, margin: "0 0 6px" }}>Nommer un responsable</h2>
        <p style={{ ...T.small, color: C.muted, margin: "0 0 18px" }}>
          Choisis un membre et les travaux dont il aura la charge. Il recevra une
          notification et son rôle sera visible sur son profil.
        </p>

        {members.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title="Aucun membre disponible"
            text="Valide d'abord des inscriptions avant de nommer un responsable."
          />
        ) : (
          <>
            <div style={{ ...T.overline, color: C.muted, marginBottom: 6 }}>
              Membre
            </div>
            <select
              value={membreId}
              onChange={e => choisir(e.target.value)}
              style={{
                width: "100%",
                height: 44,
                borderRadius: R.md,
                border: `1px solid ${C.border}`,
                background: C.surfaceAlt,
                color: C.text,
                padding: "0 12px",
                fontFamily: "'Inter', system-ui, sans-serif",
                fontSize: 14,
              }}
            >
              {members.map(u => (
                <option key={u.id} value={u.id}>
                  {u.name}
                  {u.responsable ? " (déjà responsable)" : ""}
                </option>
              ))}
            </select>

            <div style={{ marginTop: 14 }}>
              <Field
                label="Titre du rôle"
                icon={<ClipboardList size={16} />}
                placeholder="Ex. Responsable régional"
                value={titre}
                onChange={e => setTitre(e.target.value)}
                inputStyle={{ height: 44 }}
              />
            </div>

            <div style={{ ...T.overline, color: C.muted, margin: "16px 0 8px" }}>
              Travaux confiés
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {TACHES_RESPONSABLE.map(t => {
                const actif = taches.includes(t);
                return (
                  <button
                    key={t}
                    onClick={() => basculer(t)}
                    className="eb-btn"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: "7px 11px",
                      borderRadius: R.pill,
                      background: actif ? C.accentSoft : "transparent",
                      border: `1px solid ${actif ? C.accentBorder : C.border}`,
                      color: actif ? C.accent : C.muted,
                      ...T.caption,
                      fontWeight: actif ? 700 : 500,
                      cursor: "pointer",
                    }}
                  >
                    {actif ? <CheckCircle2 size={13} /> : <Plus size={13} />}
                    {t}
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: 14 }}>
              <TextArea
                label="Autres travaux (un par ligne)"
                placeholder={"Ex. Suivre les membres de Bobo\nOrganiser une rencontre"}
                value={libre}
                onChange={e => setLibre(e.target.value)}
                inputStyle={{ minHeight: 72 }}
              />
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
              <Button variant="secondary" full onClick={onClose}>
                Annuler
              </Button>
              <Button
                full
                loading={saving}
                icon={<UserCheck size={16} />}
                onClick={enregistrer}
              >
                Nommer
              </Button>
            </div>

            {initial && (
              <Button
                variant="danger"
                full
                icon={<Trash2 size={16} />}
                onClick={() => onRemove(initial)}
                style={{ marginTop: 10 }}
              >
                Retirer ce responsable
              </Button>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}

/* ================================================================== */
/* Historique des notifications                                        */
/* ================================================================== */

const ICONES_NOTIF = {
  message: MessageCircle,
  comment: MessageSquare,
  approval: UserCheck,
  review: Star,
  post: Megaphone,
  mission: Megaphone,
  demande: Wrench,
  update: Download,
};

function NotificationsSheet({ items, nonLues, onClose, onOpen, onMarkAll }) {
  return (
    <Sheet open onClose={onClose}>
      <div style={{ padding: "6px 18px 18px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <div>
            <div style={{ ...T.overline, color: C.accent, marginBottom: 2 }}>
              Activité
            </div>
            <h2 style={{ ...T.h1, margin: 0, fontSize: 22 }}>Notifications</h2>
          </div>
          <IconButton label="Fermer" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>

        {nonLues > 0 && (
          <button
            onClick={onMarkAll}
            className="eb-btn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              marginTop: 12,
              padding: "6px 11px",
              borderRadius: R.pill,
              background: "transparent",
              border: `1px solid ${C.border}`,
              color: C.muted,
              ...T.caption,
              cursor: "pointer",
            }}
          >
            <CheckCircle2 size={13} /> Tout marquer comme lu ({nonLues})
          </button>
        )}

        {items.length === 0 ? (
          <EmptyState
            icon={<Bell size={22} />}
            title="Aucune notification"
            text="Les messages, avis, validations et nouveautés apparaîtront ici."
          />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              marginTop: 12,
            }}
          >
            {items.map(n => {
              const Icone = ICONES_NOTIF[n.type] || Bell;
              return (
                <button
                  key={n.id}
                  onClick={() => onOpen(n)}
                  className="eb-btn"
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    textAlign: "left",
                    padding: "11px 12px",
                    borderRadius: R.md,
                    background: n.read ? "transparent" : C.accentSoft,
                    border: `1px solid ${n.read ? C.border : C.accentBorder}`,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9,
                      background: C.bg,
                      border: `1px solid ${C.border}`,
                      display: "grid",
                      placeItems: "center",
                      color: C.accent,
                      flexShrink: 0,
                    }}
                  >
                    <Icone size={15} />
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        display: "block",
                        ...T.smallStrong,
                        color: C.text,
                      }}
                    >
                      {n.title}
                    </span>
                    {n.body && (
                      <span
                        style={{
                          display: "block",
                          ...T.caption,
                          color: C.muted,
                          marginTop: 2,
                        }}
                      >
                        {n.body}
                      </span>
                    )}
                    <span
                      style={{
                        display: "block",
                        ...T.caption,
                        color: C.faint,
                        marginTop: 3,
                      }}
                    >
                      {timeAgo(n.createdAt) || "à l'instant"}
                    </span>
                  </span>
                  {!n.read && (
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        background: C.accent,
                        marginTop: 5,
                        flexShrink: 0,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Sheet>
  );
}

/* ================================================================== */
/* Écran de connexion                                                  */
/* ================================================================== */

function AuthScreen({
  loginData,
  setLoginData,
  registerData,
  setRegisterData,
  handleLogin,
  handleGoogle,
  handleRegister
}) {
  const [page, setPage] = useState("login");
  const [busy, setBusy] = useState(false);
  const [resetInfo, setResetInfo] = useState(null);

  // Envoi d'un lien de réinitialisation par email.
  const handleReset = async () => {
    const email = (loginData.email || "").trim();
    if (!email) {
      setResetInfo({
        type: "error",
        text: "Saisis d'abord ton adresse email, puis clique à nouveau.",
      });
      return;
    }
    setBusy(true);
    setResetInfo({ type: "info", text: "Envoi du lien en cours…" });
    try {
      await sendPasswordResetEmail(auth, email);
      setResetInfo({
        type: "success",
        text: `Lien envoyé à ${email}. Vérifie ta boîte mail (et les spams).`,
      });
    } catch (e) {
      setResetInfo({
        type: "error",
        text: "Envoi impossible. Vérifie l'adresse email saisie.",
      });
    } finally {
      setBusy(false);
    }
  };

  const submit = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const estClient = registerData.role === "client";
  const fields = [
    { key: "name", label: "Nom complet", type: "text", icon: <User size={16} />, placeholder: estClient ? "Ex. Ouédraogo Awa" : "Ex. Ouédraogo Issa" },
    { key: "ville", label: "Ville", icon: <MapPin size={16} />, select: true, options: VILLES_NOMS, placeholder: "Choisir une ville…" },
    ...(estClient
      ? []
      : [{ key: "specialite", label: "Spécialité", icon: <Briefcase size={16} />, select: true, options: SPECIALITES, placeholder: "Choisir une spécialité…" }]),
    { key: "phone", label: "Téléphone", type: "tel", icon: <Phone size={16} />, placeholder: "+226 70 00 00 00" },
    { key: "email", label: "Email", type: "email", icon: <Mail size={16} />, placeholder: "ton@email.com" },
    { key: "password", label: "Mot de passe", type: "password", icon: <Lock size={16} />, placeholder: "••••••••" }
  ];

  return (
    <div
      style={{
        ...LAYOUT.app,
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        background:
          "radial-gradient(circle at 50% -10%, rgba(245,158,11,0.16), transparent 55%), radial-gradient(circle at 100% 100%, rgba(79,142,247,0.10), transparent 45%), #070b14",
      }}
    >
      <div
        className="eb-shell eb-auth-shell"
        style={{
          ...LAYOUT.column,
          padding: "calc(28px + env(safe-area-inset-top)) 20px 32px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          minHeight: "100vh",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 26 }}>
          <div style={{ display: "inline-block" }}>
            <Logo size={66} glow />
          </div>
          <h1 style={{ ...T.display, margin: "18px 0 6px", fontSize: 29 }}>
            Elec<span style={{ color: C.accent }}>Burkina</span>
          </h1>
          <p style={{ ...T.small, color: C.muted, margin: 0 }}>
            Le réseau professionnel des électriciens du Burkina Faso
          </p>
        </div>

        <Card style={{ padding: 20 }}>
          {/* Sélecteur */}
          <div
            style={{
              display: "flex",
              gap: 4,
              background: C.bg,
              border: `1px solid ${C.border}`,
              borderRadius: R.md,
              padding: 4,
              marginBottom: 18,
            }}
          >
            {[
              { id: "login", label: "Connexion" },
              { id: "register", label: "Inscription" }
            ].map(({ id, label }) => {
              const active = page === id;
              return (
                <button
                  key={id}
                  onClick={() => setPage(id)}
                  className="eb-btn"
                  style={{
                    flex: 1,
                    height: 36,
                    border: "none",
                    borderRadius: R.sm,
                    background: active ? C.surfaceAlt : "transparent",
                    color: active ? C.text : C.muted,
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {page === "login" ? (
            <>
              <Field
                label="Email"
                type="email"
                icon={<Mail size={16} />}
                placeholder="ton@email.com"
                value={loginData.email}
                onChange={e => setLoginData({ ...loginData, email: e.target.value })}
                style={{ marginBottom: 12 }}
              />
              <Field
                label="Mot de passe"
                type="password"
                icon={<Lock size={16} />}
                placeholder="••••••••"
                value={loginData.password}
                onChange={e => setLoginData({ ...loginData, password: e.target.value })}
                onKeyDown={e => e.key === "Enter" && submit(handleLogin)}
                style={{ marginBottom: 6 }}
              />
              <div style={{ textAlign: "right", marginBottom: 14 }}>
                <button
                  type="button"
                  className="eb-btn"
                  onClick={handleReset}
                  disabled={busy}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    color: C.accent,
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: busy ? "default" : "pointer",
                    opacity: busy ? 0.6 : 1,
                  }}
                >
                  Mot de passe oublié ?
                </button>
              </div>

              {resetInfo && (
                <p
                  style={{
                    ...T.caption,
                    color:
                      resetInfo.type === "error"
                        ? C.danger
                        : resetInfo.type === "success"
                          ? C.success
                          : C.muted,
                    background:
                      resetInfo.type === "error"
                        ? C.dangerSoft
                        : resetInfo.type === "success"
                          ? C.successSoft
                          : C.surfaceAlt,
                    border: `1px solid ${
                      resetInfo.type === "error"
                        ? "rgba(240,82,82,0.3)"
                        : resetInfo.type === "success"
                          ? "rgba(34,197,94,0.3)"
                          : C.border
                    }`,
                    borderRadius: R.sm,
                    padding: "8px 10px",
                    margin: "0 0 14px",
                  }}
                >
                  {resetInfo.text}
                </p>
              )}

              <Button
                full
                size="lg"
                loading={busy}
                onClick={() => submit(handleLogin)}
              >
                Se connecter
              </Button>

              <Divider label="ou" />

              <Button
                variant="secondary"
                full
                size="lg"
                icon={<GoogleMark size={18} />}
                onClick={() => submit(handleGoogle)}
              >
                Continuer avec Google
              </Button>
            </>
          ) : (
            <>
              <div style={{ ...T.caption, color: C.muted, marginBottom: 7 }}>
                Je crée un compte…
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                {[
                  {
                    id: "client",
                    icon: Home,
                    titre: "Client",
                    texte: "Dépannage, installation",
                  },
                  {
                    id: "electricien",
                    icon: Zap,
                    titre: "Électricien",
                    texte: "Proposer mes services",
                  },
                ].map(({ id, icon: Icon, titre, texte }) => {
                  const actif = registerData.role === id;
                  return (
                    <button
                      key={id}
                      onClick={() =>
                        setRegisterData({ ...registerData, role: id })
                      }
                      className="eb-btn"
                      style={{
                        padding: "10px 11px",
                        borderRadius: R.md,
                        textAlign: "left",
                        background: actif ? C.accentSoft : C.bg,
                        border: `1px solid ${actif ? C.accentBorder : C.border}`,
                        color: actif ? C.accent : C.muted,
                        cursor: "pointer",
                      }}
                    >
                      <Icon size={16} />
                      <div style={{ ...T.smallStrong, marginTop: 5 }}>{titre}</div>
                      <div style={{ ...T.caption, color: actif ? C.accent : C.faint }}>
                        {texte}
                      </div>
                    </button>
                  );
                })}
              </div>
              {fields.map(({ key, label, type, icon, placeholder, select, options }) =>
                select ? (
                  <Select
                    key={key}
                    label={label}
                    icon={icon}
                    placeholder={placeholder}
                    value={registerData[key]}
                    onChange={(e) =>
                      setRegisterData({ ...registerData, [key]: e.target.value })
                    }
                    style={{ marginBottom: 12 }}
                  >
                    {(options || []).map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Field
                    key={key}
                    label={label}
                    type={type}
                    icon={icon}
                    placeholder={placeholder}
                    value={registerData[key]}
                    onChange={e =>
                      setRegisterData({ ...registerData, [key]: e.target.value })
                    }
                    style={{ marginBottom: 12 }}
                  />
                )
              )}
              <Button
                full
                size="lg"
                loading={busy}
                icon={<Sparkles size={16} />}
                onClick={() => submit(handleRegister)}
                style={{ marginTop: 6 }}
              >
                Envoyer ma demande
              </Button>
              <p
                style={{
                  ...T.caption,
                  color: C.faint,
                  textAlign: "center",
                  margin: "14px 0 0",
                }}
              >
                {estClient
                  ? "Ton espace client est actif immédiatement : tu peux demander un dépannage ou une installation."
                  : "Ton compte électricien est actif immédiatement : tu peux vérifier tes documents depuis ton profil."}
              </p>
            </>
          )}
        </Card>

        <p
          style={{
            ...T.caption,
            color: C.faint,
            textAlign: "center",
            marginTop: 22,
          }}
        >
          En continuant, tu rejoins la communauté des électriciens du Burkina Faso.
        </p>

        {process.env.NODE_ENV === "development" && (
          <button
            onClick={() => {
              window.location.href = "/?demo=1";
            }}
            className="eb-btn"
            style={{
              marginTop: 10,
              background: "transparent",
              border: "none",
              color: C.muted,
              ...T.caption,
              textDecoration: "underline",
              cursor: "pointer",
            }}
          >
            Tester la démo locale (sans compte)
          </button>
        )}
      </div>
    </div>
  );
}

/* ================================================================== */
/* Barre de mise à jour à chaud (OTA)                                  */
/* ================================================================== */

function BarreMiseAJour({ percent = 0 }) {
  const pct = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: "100%",
        maxWidth: 540,
        zIndex: 9000,
        background: "rgba(10,16,28,0.97)",
        backdropFilter: "blur(14px)",
        borderBottom: `1px solid ${C.border}`,
        boxShadow: SHADOW.raised,
        padding: "10px 14px 9px",
        paddingTop: "max(10px, env(safe-area-inset-top))",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 7,
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            ...T.caption,
            color: C.textSoft,
            fontWeight: 700,
          }}
        >
          <RefreshCw
            size={13}
            style={{
              color: C.accent,
              animation: "eb-spin 1.1s linear infinite",
            }}
          />
          Mise à jour d'ElecBurkina…
        </span>
        <span style={{ ...T.caption, color: C.accent, fontWeight: 800 }}>
          {pct}%
        </span>
      </div>
      <div
        style={{
          height: 6,
          borderRadius: 999,
          background: C.surfaceAlt,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            borderRadius: 999,
            background: "linear-gradient(90deg, #2563eb, #4f8ef7, #f59e0b)",
            transition: "width .25s ease",
          }}
        />
      </div>
      <div style={{ ...T.caption, color: C.faint, marginTop: 6 }}>
        L'application redémarre automatiquement à la fin, sans installation.
      </div>
    </div>
  );
}

/* ================================================================== */
/* Diagnostic de mise à jour (espace administrateur)                   */
/* ================================================================== */

function BlocDiagnostic() {
  const [diag, setDiag] = useState(null);
  const [rafraichir, setRafraichir] = useState(0);
  const [nouvelEssai, setNouvelEssai] = useState(false);

  useEffect(() => {
    let vivant = true;
    diagnosticMiseAJour()
      .then((d) => {
        if (vivant) setDiag(d);
      })
      .catch(() => {});
    return () => {
      vivant = false;
    };
  }, [rafraichir]);

  if (!diag) return null;

  const native = diag.native;
  const contenu = diag.bundle?.version || "contenu d'origine";
  const publie = diag.publie?.latestVersionName || "non publiée";
  const lignes = [
    [
      "Application installée",
      native ? `${native.name || "version inconnue"} (APK)` : "version web",
    ],
    ["Contenu actif", contenu],
    ["Version publiée", publie],
    [
      "Mise à jour à chaud",
      diag.moduleAbsent
        ? "module absent"
        : diag.otaSupporte
          ? `active${diag.plugin ? ` (module ${diag.plugin})` : ""}`
          : "APK à installer une fois",
    ],
    [
      "État",
      diag.publie
        ? diag.enRetard
          ? "mise à jour à télécharger"
          : "à jour"
        : "hors ligne",
    ],
    ...(diag.publie?.bundleUrl
      ? [
          [
            "Empreinte du paquet",
            diag.checksumPublie
              ? `${diag.checksumPublie.slice(0, 10)}…${diag.checksumPublie.slice(
                  -6
                )}`
              : "absente — republier la version",
          ],
        ]
      : []),
  ];

  const reessayer = async () => {
    setNouvelEssai(true);
    try {
      // Un succès relance l'interface avec le nouveau paquet ; en cas
      // d'échec, on relit simplement le diagnostic (nouvelle erreur datée).
      await checkBundleUpdate();
    } finally {
      setNouvelEssai(false);
      setRafraichir((n) => n + 1);
    }
  };

  return (
    <div
      style={{
        background: C.bg,
        border: `1px solid ${C.border}`,
        borderRadius: R.md,
        padding: "10px 12px",
        marginBottom: 12,
      }}
    >
      <div style={{ ...T.overline, color: C.faint, marginBottom: 6 }}>
        Sur ce téléphone
      </div>
      {lignes.map(([label, valeur]) => (
        <div
          key={label}
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 10,
            ...T.caption,
            color: C.muted,
            padding: "2px 0",
          }}
        >
          <span style={{ color: C.faint }}>{label}</span>
          <span style={{ color: C.textSoft, textAlign: "right" }}>{valeur}</span>
        </div>
      ))}
      {native && !diag.otaSupporte && (
        <div style={{ ...T.caption, color: C.accent, marginTop: 6 }}>
          Cette installation est trop ancienne pour les mises à jour
          automatiques : installez une fois l'APK 1.0.55 ou plus récente.
        </div>
      )}
      {diag.derniereErreur && (
        <div style={{ ...T.caption, color: C.danger, marginTop: 6 }}>
          Dernière erreur
          {diag.derniereErreurAt
            ? ` (${timeAgo(new Date(diag.derniereErreurAt))})`
            : ""}{" "}
          : {diag.derniereErreur}
        </div>
      )}
      {diag.enRetard && diag.otaSupporte && (
        <Button
          variant="outline"
          size="sm"
          full
          loading={nouvelEssai}
          icon={<RefreshCw size={14} />}
          onClick={reessayer}
          style={{ marginTop: 8 }}
        >
          Réessayer la mise à jour
        </Button>
      )}
    </div>
  );
}

/* ================================================================== */
/* Espace responsable                                                  */
/* ================================================================== */

function EspaceResponsable({
  profil,
  taches,
  users,
  demandes,
  signalements,
  verifications,
  pendingUsers,
  pendingProfiles,
  peutModerer,
  peutValiderProfils,
  peutPublier,
  peutGererMissions,
  onTraiterSignalement,
  onValiderVerification,
  onApproveUser,
  onApproveProfile,
  onRejectProfile,
  onOpenProfile,
  onMessage,
  onOuvrirDiscussion,
  onDeciderLitige,
  ghRelease,
  publishing,
  changementsNatifs,
  onChangementsNatifs,
  onCheckRelease,
  onPublishRelease,
}) {
  const nouveaux = signalements.filter((s) => s.statut === "nouveau");
  const verifs = verifications.filter((v) => v.statut === "soumise");
  const ouvertes = demandes.filter((d) => d.statut === "ouverte");
  const litiges = demandes
    .filter((d) => d.litigeStatut)
    .sort((a, b) => {
      const actifA = ["ouvert", "en_examen"].includes(a.litigeStatut) ? 0 : 1;
      const actifB = ["ouvert", "en_examen"].includes(b.litigeStatut) ? 0 : 1;
      if (actifA !== actifB) return actifA - actifB;
      const ta = a.litigeAt?.seconds || 0;
      const tb = b.litigeAt?.seconds || 0;
      return tb - ta;
    });
  const litigesActifs = litiges.filter((d) =>
    ["ouvert", "en_examen"].includes(d.litigeStatut)
  );
  const parVille = {};
  users
    .filter((u) => u.approved)
    .forEach((u) => {
      const v = (u.ville || "Non renseignée").trim();
      parVille[v] = (parVille[v] || 0) + 1;
    });
  const villesTriees = Object.entries(parVille).sort((a, b) => b[1] - a[1]);
  const membresSupport = users
    .filter((u) => u.approved && u.id !== profil.id)
    .sort((a, b) => (a.name || "").localeCompare(b.name || "", "fr"))
    .slice(0, 15);

  const support =
    taches.includes("Support aux membres") || profil.role === "admin";
  const animation =
    taches.includes("Animation du réseau") || profil.role === "admin";

  const etiquetteCible = (s) =>
    s.cibleType === "post"
      ? "Publication"
      : s.cibleType === "profil"
        ? "Profil"
        : "Demande";

  return (
    <div
      className="eb-fade"
      style={{ padding: "16px 14px 0", paddingBottom: 96 }}
    >
      <SectionTitle
        action={
          <Badge tone="accent" icon={<ShieldCheck size={11} />}>
            {taches.length} outil{taches.length > 1 ? "s" : ""}
          </Badge>
        }
      >
        Espace responsable
      </SectionTitle>

      <Card
        style={{
          padding: 16,
          marginBottom: 14,
          background:
            "radial-gradient(120% 140% at 100% 0%, rgba(245,158,11,0.18), transparent 55%), linear-gradient(160deg, #12203a 0%, #0e1728 100%)",
          border: `1px solid ${C.borderStrong}`,
        }}
      >
        <div style={{ ...T.overline, color: C.accent }}>Tes responsabilités</div>
        <h2 style={{ ...T.h2, margin: "5px 0 6px" }}>
          {profil.responsable?.titre || "Responsable"}
        </h2>
        <p style={{ ...T.small, color: C.muted, margin: "0 0 10px" }}>
          Les outils ci-dessous correspondent aux travaux que l'administrateur
          t'a confiés. Chaque action est notifiée aux membres concernés.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {taches.map((t) => (
            <span
              key={t}
              style={{
                ...T.caption,
                color: C.textSoft,
                background: "rgba(255,255,255,0.05)",
                border: `1px solid ${C.border}`,
                borderRadius: R.pill,
                padding: "3px 9px",
              }}
            >
              {t}
            </span>
          ))}
        </div>
      </Card>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 10,
          marginBottom: 18,
        }}
      >
        {[
          {
            value: peutModerer ? nouveaux.length : 0,
            label: "Signalements",
            color: C.danger,
            icon: ShieldAlert,
          },
          {
            value: peutValiderProfils ? verifs.length : 0,
            label: "Vérifications",
            color: C.success,
            icon: Award,
          },
          {
            value: peutGererMissions ? ouvertes.length : 0,
            label: "Demandes ouvertes",
            color: C.accent,
            icon: Wrench,
          },
          {
            value: users.filter((u) => u.approved).length,
            label: "Membres actifs",
            color: C.info,
            icon: Users,
          },
        ].map(({ value, label, color, icon: Icon }) => (
          <Card key={label} style={{ padding: 13 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 6,
              }}
            >
              <span style={{ ...T.display, fontSize: 24, color }}>{value}</span>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: `${color}18`,
                  border: `1px solid ${color}33`,
                  display: "grid",
                  placeItems: "center",
                  color,
                }}
              >
                <Icon size={14} />
              </span>
            </div>
            <div style={{ ...T.caption, color: C.muted }}>{label}</div>
          </Card>
        ))}
      </div>

      {peutModerer && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Signalements à traiter
            </span>
            <Badge tone={nouveaux.length ? "danger" : "neutral"}>
              {nouveaux.length}
            </Badge>
          </div>

          {nouveaux.length === 0 ? (
            <Card
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: 12,
                marginBottom: 18,
                background: "transparent",
                borderStyle: "dashed",
              }}
            >
              <CheckCircle2 size={16} style={{ color: C.success }} />
              <span style={{ ...T.caption, color: C.faint }}>
                Aucun signalement en attente. Le fil est sain.
              </span>
            </Card>
          ) : (
            nouveaux.map((s) => (
              <Card key={s.id} style={{ padding: 14, marginBottom: 8 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <Badge tone="danger" icon={<Flag size={11} />}>
                    {s.motif}
                  </Badge>
                  <span style={{ ...T.caption, color: C.faint }}>
                    {timeAgo(s.createdAt) || "à l'instant"}
                  </span>
                </div>
                <div style={{ ...T.smallStrong, color: C.text }}>
                  {etiquetteCible(s)} · {s.cibleNom || "contenu"}
                </div>
                {s.details && (
                  <p style={{ ...T.caption, color: C.muted, margin: "5px 0 0" }}>
                    « {s.details} »
                  </p>
                )}
                <div style={{ ...T.caption, color: C.faint, marginTop: 6 }}>
                  Signalé par {s.auteurName || "un membre"}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <Button
                    variant="success"
                    size="sm"
                    full
                    icon={<CheckCircle2 size={13} />}
                    onClick={() => onTraiterSignalement(s, "traite")}
                  >
                    Traiter
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    full
                    icon={<XCircle size={13} />}
                    onClick={() => onTraiterSignalement(s, "rejete")}
                  >
                    Sans suite
                  </Button>
                </div>
              </Card>
            ))
          )}
        </>
      )}

      {peutValiderProfils && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Vérifications guidées
            </span>
            <Badge tone={verifs.length ? "accent" : "neutral"}>
              {verifs.length}
            </Badge>
          </div>

          {verifs.length === 0 ? (
            <Card
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: 12,
                marginBottom: 18,
                background: "transparent",
                borderStyle: "dashed",
              }}
            >
              <FileCheck size={16} style={{ color: C.faint }} />
              <span style={{ ...T.caption, color: C.faint }}>
                Aucun dossier de confiance à examiner.
              </span>
            </Card>
          ) : (
            verifs.map((v) => (
              <CarteVerification
                key={v.uid || v.id}
                verification={v}
                onValider={onValiderVerification}
                onOpenProfile={onOpenProfile}
              />
            ))
          )}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "18px 0 10px",
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Inscriptions à approuver
            </span>
            <Badge tone={pendingUsers.length ? "danger" : "neutral"}>
              {pendingUsers.length}
            </Badge>
          </div>

          {pendingUsers.length === 0 ? (
            <Card
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: 12,
                marginBottom: 18,
                background: "transparent",
                borderStyle: "dashed",
              }}
            >
              <CheckCircle2 size={16} style={{ color: C.success }} />
              <span style={{ ...T.caption, color: C.faint }}>
                Aucune inscription en attente.
              </span>
            </Card>
          ) : (
            pendingUsers.map((u) => (
              <Card key={u.id} style={{ padding: 14, marginBottom: 8 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 11,
                    marginBottom: 10,
                  }}
                >
                  <Avatar name={u.name} size={38} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ ...T.bodyStrong }}>{u.name}</div>
                    <div style={{ ...T.caption, color: C.muted }}>
                      {[u.ville, u.specialite].filter(Boolean).join(" · ") ||
                        "Électricien"}
                    </div>
                  </div>
                </div>
                <Button
                  variant="success"
                  full
                  size="sm"
                  icon={<UserCheck size={14} />}
                  onClick={() => onApproveUser(u.id)}
                >
                  Approuver
                </Button>
              </Card>
            ))
          )}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "18px 0 10px",
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Profils à valider
            </span>
            <Badge tone={pendingProfiles.length ? "accent" : "neutral"}>
              {pendingProfiles.length}
            </Badge>
          </div>

          {pendingProfiles.length === 0 ? (
            <Card
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: 12,
                marginBottom: 18,
                background: "transparent",
                borderStyle: "dashed",
              }}
            >
              <CheckCircle2 size={16} style={{ color: C.success }} />
              <span style={{ ...T.caption, color: C.faint }}>
                Aucune modification de profil en attente.
              </span>
            </Card>
          ) : (
            pendingProfiles.map((u) => (
              <Card key={u.id} style={{ padding: 14, marginBottom: 8 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 11,
                    marginBottom: 8,
                  }}
                >
                  <Avatar name={u.pendingProfile.name || u.name} size={38} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ ...T.bodyStrong }}>{u.name}</div>
                    <div style={{ ...T.caption, color: C.muted }}>
                      Demande de {u.pendingProfile.name || u.name}
                    </div>
                  </div>
                </div>
                {[
                  ["Ville", u.pendingProfile.ville],
                  ["Spécialité", u.pendingProfile.specialite],
                  ["Téléphone", u.pendingProfile.phone],
                ].map(([label, valeur]) => (
                  <div
                    key={label}
                    style={{ ...T.caption, color: C.textSoft, marginBottom: 2 }}
                  >
                    <span style={{ color: C.faint }}>{label} : </span>
                    {valeur || "—"}
                  </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <Button
                    variant="success"
                    size="sm"
                    full
                    icon={<CheckCircle2 size={13} />}
                    onClick={() => onApproveProfile(u)}
                  >
                    Valider
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    full
                    icon={<XCircle size={13} />}
                    onClick={() => onRejectProfile(u)}
                  >
                    Refuser
                  </Button>
                </div>
              </Card>
            ))
          )}
        </>
      )}

      {peutGererMissions && litiges.length > 0 && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "18px 0 10px",
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Litiges à instruire
            </span>
            <Badge tone={litigesActifs.length ? "danger" : "neutral"}>
              {litigesActifs.length} actif{litigesActifs.length > 1 ? "s" : ""}
            </Badge>
          </div>
          {litiges.map((d) => (
            <Card key={d.id} style={{ padding: 12, marginBottom: 8 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ ...T.smallStrong, color: C.text }}>
                    {d.clientName || "Client"} ↔{" "}
                    {d.assignedToName || "Électricien"}
                  </div>
                  <div style={{ ...T.caption, color: C.faint, marginTop: 2 }}>
                    {[d.quartier, d.ville].filter(Boolean).join(", ") ||
                      "Ville non renseignée"}
                    {d.litigeAt ? ` · ${timeAgo(d.litigeAt)}` : ""}
                  </div>
                </div>
                <Badge tone="neutral">
                  {d.type === "installation" ? "Installation" : "Dépannage"}
                </Badge>
              </div>
              <LitigeBloc demande={d} onDecider={onDeciderLitige} />
              {onOuvrirDiscussion && (
                <Button
                  variant="secondary"
                  size="sm"
                  full
                  icon={<MessageCircle size={14} />}
                  onClick={() => onOuvrirDiscussion(d)}
                  style={{ marginTop: 8 }}
                >
                  Lire la discussion et les preuves
                </Button>
              )}
            </Card>
          ))}
        </>
      )}

      {peutGererMissions && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "18px 0 10px",
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Missions et demandes
            </span>
            <Badge tone="accent">{ouvertes.length} ouvertes</Badge>
          </div>
          {demandes.length === 0 ? (
            <Card
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: 12,
                marginBottom: 18,
                background: "transparent",
                borderStyle: "dashed",
              }}
            >
              <ClipboardList size={16} style={{ color: C.faint }} />
              <span style={{ ...T.caption, color: C.faint }}>
                Aucune demande visible pour le moment.
              </span>
            </Card>
          ) : (
            demandes.slice(0, 12).map((d) => (
              <Card key={d.id} style={{ padding: 12, marginBottom: 8 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ ...T.smallStrong, color: C.text }}>
                      {d.clientName || "Client"} ·{" "}
                      {[d.quartier, d.ville].filter(Boolean).join(", ")}
                    </div>
                    <div style={{ ...T.caption, color: C.faint, marginTop: 2 }}>
                      {d.type === "installation" ? "Installation" : "Dépannage"} ·{" "}
                      {timeAgo(d.createdAt) || "à l'instant"}
                    </div>
                  </div>
                  <Badge
                    tone={
                      d.statut === "ouverte"
                        ? "accent"
                        : d.statut === "terminee"
                          ? "success"
                          : d.statut === "annulee"
                            ? "danger"
                            : "info"
                    }
                  >
                    {d.statut}
                  </Badge>
                </div>
              </Card>
            ))
          )}
        </>
      )}

      {support && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "18px 0 10px",
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Support aux membres
            </span>
            <Badge tone="neutral">{membresSupport.length}</Badge>
          </div>
          {membresSupport.map((u) => (
            <Card key={u.id} style={{ padding: 10, marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Avatar
                  name={u.name}
                  size={34}
                  onClick={() => onOpenProfile(u)}
                />
                <button
                  onClick={() => onOpenProfile(u)}
                  className="eb-btn"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    textAlign: "left",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      display: "block",
                      ...T.smallStrong,
                      color: C.text,
                    }}
                  >
                    {u.name}
                  </span>
                  <span style={{ display: "block", ...T.caption, color: C.faint }}>
                    {[u.ville, u.specialite].filter(Boolean).join(" · ")}
                  </span>
                </button>
                <IconButton
                  label="Écrire"
                  size={32}
                  onClick={() => onMessage(u)}
                >
                  <MessageCircle size={14} />
                </IconButton>
              </div>
            </Card>
          ))}
        </>
      )}

      {animation && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "18px 0 10px",
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Animation du réseau
            </span>
            <Badge tone="neutral">{villesTriees.length} villes</Badge>
          </div>
          <Card style={{ padding: 14, marginBottom: 18 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {villesTriees.map(([ville, nombre]) => (
                <span
                  key={ville}
                  style={{
                    ...T.caption,
                    color: C.textSoft,
                    background: C.bg,
                    border: `1px solid ${C.border}`,
                    borderRadius: R.pill,
                    padding: "4px 10px",
                  }}
                >
                  {ville} · <b style={{ color: C.accent }}>{nombre}</b>
                </span>
              ))}
            </div>
          </Card>
        </>
      )}

      {peutPublier && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              margin: "18px 0 10px",
            }}
          >
            <span style={{ ...T.overline, color: C.muted }}>
              Publication des mises à jour
            </span>
          </div>
          <Card style={{ padding: 16, marginBottom: 18 }}>
            <p style={{ ...T.small, color: C.muted, margin: "0 0 10px" }}>
              Publie le dernier paquet web construit par GitHub. Les téléphones
              à jour s'actualisent sans installer d'APK.
            </p>
            <BlocDiagnostic />
            {ghRelease ? (
              <>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    background: C.bg,
                    border: `1px solid ${C.border}`,
                    borderRadius: R.md,
                    padding: "10px 12px",
                    marginBottom: 10,
                  }}
                >
                  <span style={{ ...T.small, color: C.textSoft }}>
                    Version prête
                  </span>
                  <Badge tone="accent">{ghRelease.latestVersionName}</Badge>
                </div>
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    marginBottom: 10,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={changementsNatifs}
                    onChange={(e) => onChangementsNatifs(e.target.checked)}
                    style={{ marginTop: 2 }}
                  />
                  <span style={{ ...T.caption, color: C.muted }}>
                    Cette version contient des changements natifs (APK requise).
                  </span>
                </label>
                <Button
                  variant="success"
                  full
                  loading={publishing}
                  icon={<CheckCircle2 size={16} />}
                  onClick={onPublishRelease}
                >
                  Publier cette version
                </Button>
                <p style={{ ...T.caption, color: C.faint, margin: "8px 0 0" }}>
                  APK minimale 1.0.{PREMIERE_VERSION_CHECKSUM} : les téléphones
                  plus anciens recevront l'invitation à installer l'APK une
                  dernière fois.
                </p>
              </>
            ) : (
              <Button
                variant="outline"
                full
                icon={<RefreshCw size={15} />}
                onClick={onCheckRelease}
              >
                Vérifier la dernière release
              </Button>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

/* Carte d'un dossier de vérification à examiner. */
function CarteVerification({ verification, onValider, onOpenProfile }) {
  const [niveau, setNiveau] = useState(2);
  const [envoi, setEnvoi] = useState(false);
  const v = verification;

  const valider = async (choix) => {
    setEnvoi(true);
    await onValider(v, choix);
    setEnvoi(false);
  };

  return (
    <Card style={{ padding: 14, marginBottom: 8 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 6,
        }}
      >
        <div style={{ ...T.smallStrong, color: C.text }}>
          {v.nom || "Membre"}
        </div>
        <span style={{ ...T.caption, color: C.faint }}>
          {timeAgo(v.soumisAt || v.updatedAt) || "à l'instant"}
        </span>
      </div>
      <div style={{ ...T.caption, color: C.muted, marginBottom: 2 }}>
        <span style={{ color: C.faint }}>Ville : </span>
        {v.ville || "—"}
        {v.specialite ? ` · ${v.specialite}` : ""}
      </div>
      <div style={{ ...T.caption, color: C.textSoft, marginTop: 6 }}>
        <b style={{ color: C.faint }}>Identité : </b>
        {v.identite?.typePiece || "pièce"} · {v.identite?.numeroPiece || "—"}
      </div>
      <div style={{ ...T.caption, color: C.textSoft }}>
        <b style={{ color: C.faint }}>Diplôme : </b>
        {v.diplome?.intitule || "aucun diplôme déclaré"}
        {v.diplome?.annee ? ` (${v.diplome.annee})` : ""}
      </div>
      <div style={{ ...T.caption, color: C.textSoft }}>
        <b style={{ color: C.faint }}>Expérience : </b>
        {v.experience?.annees || 0} an(s)
        {v.experience?.zones ? ` · ${v.experience.zones}` : ""}
      </div>
      {v.experience?.references && (
        <p style={{ ...T.caption, color: C.muted, margin: "5px 0 0" }}>
          Références : {v.experience.references}
        </p>
      )}

      <Select
        label="Niveau de confiance à attribuer"
        value={niveau}
        onChange={(e) => setNiveau(Number(e.target.value))}
        style={{ marginTop: 10 }}
        selectStyle={{ height: 40 }}
      >
        {[1, 2, 3].map((n) => (
          <option key={n} value={n}>
            {NIVEAUX_CONFIANCE[n].label}
          </option>
        ))}
      </Select>

      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <Button
          variant="success"
          size="sm"
          full
          loading={envoi}
          icon={<Award size={13} />}
          onClick={() => valider(niveau)}
        >
          Valider
        </Button>
        <Button
          variant="danger"
          size="sm"
          full
          icon={<XCircle size={13} />}
          onClick={() => valider(0)}
        >
          Refuser
        </Button>
      </div>
      <Button
        variant="ghost"
        size="sm"
        full
        onClick={() =>
          onOpenProfile &&
          onOpenProfile({
            id: v.uid,
            uid: v.uid,
            name: v.nom,
            ville: v.ville,
            specialite: v.specialite,
            role: v.role,
            approved: true,
          })
        }
        style={{ marginTop: 4 }}
      >
        Voir le profil
      </Button>
    </Card>
  );
}

/* ================================================================== */
/* Signalement d'un contenu                                            */
/* ================================================================== */

function SignalementSheet({ cible, onClose, onEnvoyer }) {
  const [motif, setMotif] = useState(MOTIFS_SIGNALEMENT[0]);
  const [details, setDetails] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (cible) {
      setMotif(MOTIFS_SIGNALEMENT[0]);
      setDetails("");
    }
  }, [cible]);

  if (!cible) return null;

  const envoyer = async () => {
    setEnvoi(true);
    await onEnvoyer({ motif, details });
    setEnvoi(false);
  };

  const type =
    cible.type === "post"
      ? "Publication"
      : cible.type === "profil"
        ? "Profil"
        : "Demande";

  return (
    <Sheet open onClose={onClose}>
      <div style={{ padding: "6px 22px 22px" }}>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <IconButton label="Fermer" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>

        <div style={{ ...T.overline, color: C.danger, marginBottom: 4 }}>
          Signalement
        </div>
        <h2 style={{ ...T.h1, margin: "0 0 6px" }}>Signaler ce contenu</h2>
        <p style={{ ...T.small, color: C.muted, margin: "0 0 14px" }}>
          {type} :{" "}
          <b style={{ color: C.textSoft }}>{cible.nom || "contenu"}</b>
        </p>

        <div style={{ ...T.overline, color: C.muted, marginBottom: 8 }}>
          Motif
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {MOTIFS_SIGNALEMENT.map((m) => {
            const actif = motif === m;
            return (
              <button
                key={m}
                onClick={() => setMotif(m)}
                className="eb-btn"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "7px 11px",
                  borderRadius: R.pill,
                  background: actif ? C.dangerSoft : "transparent",
                  border: `1px solid ${
                    actif ? "rgba(239,68,68,0.4)" : C.border
                  }`,
                  color: actif ? C.danger : C.muted,
                  ...T.caption,
                  fontWeight: actif ? 700 : 500,
                  cursor: "pointer",
                }}
              >
                {actif ? <CheckCircle2 size={13} /> : <Flag size={13} />}
                {m}
              </button>
            );
          })}
        </div>

        <TextArea
          label="Précisions (facultatif)"
          placeholder="Explique brièvement ce qui pose problème…"
          value={details}
          onChange={(e) => setDetails(e.target.value.slice(0, 500))}
          style={{ marginTop: 14 }}
        />

        <Button
          variant="danger"
          full
          loading={envoi}
          icon={<Flag size={16} />}
          onClick={envoyer}
          style={{ marginTop: 14 }}
        >
          Envoyer le signalement
        </Button>

        <p style={{ ...T.caption, color: C.faint, marginTop: 10 }}>
          Les signalements sont examinés par l'équipe de modération. Un
          signalement abusif répété peut être sanctionné.
        </p>
      </div>
    </Sheet>
  );
}

/* ================================================================== */
/* Vérification guidée (4 étapes)                                      */
/* ================================================================== */

function VerificationSheet({ open, initial, profil, onClose, onEnvoyer, uploadPhoto }) {
  const [etape, setEtape] = useState(0);
  const [envoi, setEnvoi] = useState(false);
  const [photoEnCours, setPhotoEnCours] = useState("");
  const [erreur, setErreur] = useState("");
  const [form, setForm] = useState({
    typePiece: "CNIB",
    numeroPiece: "",
    photoIdentite: "",
    diplome: "",
    etablissement: "",
    annee: "",
    photoDiplome: "",
    annees: "",
    zones: "",
    references: "",
    engagement: false,
  });

  useEffect(() => {
    if (!open) return;
    setEtape(0);
    setErreur("");
    setForm({
      typePiece: initial?.identite?.typePiece || "CNIB",
      numeroPiece: initial?.identite?.numeroPiece || "",
      photoIdentite: initial?.identite?.photoUrl || "",
      diplome: initial?.diplome?.intitule || "",
      etablissement: initial?.diplome?.etablissement || "",
      annee: initial?.diplome?.annee || "",
      photoDiplome: initial?.diplome?.photoUrl || "",
      annees: initial?.experience?.annees ?? "",
      zones: initial?.experience?.zones || "",
      references: initial?.experience?.references || "",
      engagement: false,
    });
  }, [open, initial]);

  if (!open) return null;

  const maj = (champ, valeur) => setForm((f) => ({ ...f, [champ]: valeur }));

  const envoyerPhoto = async (champ, fichier) => {
    if (!fichier || !uploadPhoto) return;
    setPhotoEnCours(champ);
    try {
      const url = await uploadPhoto(fichier);
      maj(champ, url);
    } catch (e) {
      setErreur("Envoi de la photo impossible. Réessayez.");
    } finally {
      setPhotoEnCours("");
    }
  };

  const suivant = () => {
    setErreur("");
    if (etape === 0 && form.numeroPiece.trim().length < 4) {
      setErreur("Indique le numéro de ta pièce d'identité.");
      return;
    }
    if (etape === 2 && String(form.annees).trim() === "") {
      setErreur("Indique le nombre d'années d'expérience (0 si tu débutes).");
      return;
    }
    setEtape((e) => Math.min(3, e + 1));
  };

  const envoyer = async () => {
    if (!form.engagement) {
      setErreur("Coche la charte pour envoyer ton dossier.");
      return;
    }
    setEnvoi(true);
    await onEnvoyer(form);
    setEnvoi(false);
  };

  const etapes = ["Identité", "Diplôme", "Expérience", "Envoi"];

  const boutonPhoto = (champ, libelle, url) => (
    <label
      className="eb-btn"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        height: 42,
        marginTop: 8,
        borderRadius: R.md,
        background: C.surfaceAlt,
        border: `1px dashed ${C.borderStrong}`,
        color: C.muted,
        ...T.caption,
        cursor: "pointer",
        overflow: "hidden",
      }}
    >
      {photoEnCours === champ ? (
        <Loader2 size={15} className="eb-spin" />
      ) : (
        <Camera size={15} />
      )}
      {url ? "Photo ajoutée · remplacer" : libelle}
      <input
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) envoyerPhoto(champ, f);
          e.target.value = "";
        }}
      />
    </label>
  );

  return (
    <Sheet open onClose={onClose}>
      <div style={{ padding: "6px 22px 22px" }}>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <IconButton label="Fermer" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>

        <div style={{ ...T.overline, color: C.accent, marginBottom: 4 }}>
          Confiance
        </div>
        <h2 style={{ ...T.h1, margin: "0 0 10px" }}>
          Vérification guidée
        </h2>

        <div style={{ display: "flex", gap: 5, marginBottom: 16 }}>
          {etapes.map((nom, i) => {
            const actif = i === etape;
            const fait = i < etape;
            return (
              <div
                key={nom}
                style={{
                  flex: 1,
                  height: 4,
                  borderRadius: 999,
                  background: actif
                    ? C.accent
                    : fait
                      ? C.success
                      : C.surfaceAlt,
                }}
                title={nom}
              />
            );
          })}
        </div>

        <div style={{ ...T.overline, color: C.muted, marginBottom: 10 }}>
          Étape {etape + 1} sur 4 · {etapes[etape]}
        </div>

        {etape === 0 && (
          <>
            <p style={{ ...T.small, color: C.muted, margin: "0 0 12px" }}>
              Ta pièce d'identité reste privée : seuls les responsables de la
              vérification peuvent la consulter.
            </p>
            <Select
              label="Type de pièce"
              value={form.typePiece}
              onChange={(e) => maj("typePiece", e.target.value)}
              style={{ marginBottom: 12 }}
              selectStyle={{ height: 44 }}
            >
              {["CNIB", "Passeport", "Carte professionnelle", "Permis"].map(
                (p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                )
              )}
            </Select>
            <Field
              label="Numéro de la pièce"
              icon={<FileCheck size={16} />}
              placeholder="Ex. B1234567"
              value={form.numeroPiece}
              onChange={(e) => maj("numeroPiece", e.target.value)}
              inputStyle={{ height: 44 }}
            />
            {boutonPhoto(
              "photoIdentite",
              "Ajouter une photo de la pièce (facultatif)",
              form.photoIdentite
            )}
          </>
        )}

        {etape === 1 && (
          <>
            <p style={{ ...T.small, color: C.muted, margin: "0 0 12px" }}>
              Diplôme, attestation ou certificat professionnel. Facultatif si tu
              as appris le métier sur le terrain.
            </p>
            <Field
              label="Intitulé"
              placeholder="Ex. Électricité bâtiment"
              value={form.diplome}
              onChange={(e) => maj("diplome", e.target.value)}
              style={{ marginBottom: 12 }}
              inputStyle={{ height: 44 }}
            />
            <Field
              label="Établissement / centre de formation"
              placeholder="Ex. CFPE Ouagadougou"
              value={form.etablissement}
              onChange={(e) => maj("etablissement", e.target.value)}
              style={{ marginBottom: 12 }}
              inputStyle={{ height: 44 }}
            />
            <Field
              label="Année d'obtention"
              type="number"
              inputMode="numeric"
              placeholder="Ex. 2019"
              value={form.annee}
              onChange={(e) => maj("annee", e.target.value)}
              inputStyle={{ height: 44 }}
            />
            {boutonPhoto(
              "photoDiplome",
              "Ajouter une photo du diplôme (facultatif)",
              form.photoDiplome
            )}
          </>
        )}

        {etape === 2 && (
          <>
            <p style={{ ...T.small, color: C.muted, margin: "0 0 12px" }}>
              Décris ton expérience et donne des références de clients ou de
              chantiers récents.
            </p>
            <Field
              label="Années d'expérience"
              type="number"
              inputMode="numeric"
              min="0"
              max="60"
              placeholder="Ex. 6"
              value={form.annees}
              onChange={(e) => maj("annees", e.target.value)}
              style={{ marginBottom: 12 }}
              inputStyle={{ height: 44 }}
            />
            <Field
              label="Zones d'intervention"
              placeholder="Ex. Ouagadougou, Koudougou"
              value={form.zones}
              onChange={(e) => maj("zones", e.target.value)}
              style={{ marginBottom: 12 }}
              inputStyle={{ height: 44 }}
            />
            <TextArea
              label="Références (clients, chantiers)"
              placeholder="Ex. Chantier villa 4 pièces à Ouaga 2000 — M. Kaboré, 70 00 00 00"
              value={form.references}
              onChange={(e) => maj("references", e.target.value.slice(0, 500))}
            />
          </>
        )}

        {etape === 3 && (
          <>
            <div
              style={{
                padding: "12px 14px",
                borderRadius: R.md,
                background: C.bg,
                border: `1px solid ${C.border}`,
                marginBottom: 12,
              }}
            >
              {[
                ["Membre", profil?.name || "—"],
                ["Pièce", `${form.typePiece} · ${form.numeroPiece}`],
                [
                  "Diplôme",
                  form.diplome
                    ? `${form.diplome}${
                        form.annee ? ` (${form.annee})` : ""
                      }`
                    : "Aucun (expérience)",
                ],
                ["Expérience", `${form.annees || 0} an(s)`],
                ["Zones", form.zones || "—"],
              ].map(([label, valeur]) => (
                <div
                  key={label}
                  style={{ ...T.caption, color: C.textSoft, marginBottom: 4 }}
                >
                  <span style={{ color: C.faint }}>{label} : </span>
                  {valeur}
                </div>
              ))}
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                cursor: "pointer",
                marginBottom: 4,
              }}
            >
              <input
                type="checkbox"
                checked={form.engagement}
                onChange={(e) => maj("engagement", e.target.checked)}
                style={{ marginTop: 2 }}
              />
              <span style={{ ...T.caption, color: C.muted }}>
                Je certifie l'exactitude de ces informations et j'accepte la
                charte de qualité ElecBurkina (travail soigné, devis clair,
                respect du client).
              </span>
            </label>
          </>
        )}

        {erreur && (
          <div style={{ ...T.caption, color: C.danger, marginTop: 10 }}>
            {erreur}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          {etape > 0 && (
            <Button
              variant="secondary"
              icon={<ArrowLeft size={16} />}
              onClick={() => {
                setErreur("");
                setEtape((e) => Math.max(0, e - 1));
              }}
              style={{ width: 120 }}
            >
              Retour
            </Button>
          )}
          {etape < 3 ? (
            <Button full icon={<ChevronRight size={16} />} onClick={suivant}>
              Continuer
            </Button>
          ) : (
            <Button
              variant="success"
              full
              loading={envoi}
              icon={<FileCheck size={16} />}
              onClick={envoyer}
            >
              Envoyer mon dossier
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  );
}

/* ================================================================== */
/* Fenêtre de mise à jour                                              */
/* ================================================================== */

function UpdateModal({ info, onDownload, onLater }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 800,
        background: "rgba(4,7,13,0.78)",
        backdropFilter: "blur(6px)",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <div
        className="eb-sheet"
        style={{
          width: "100%",
          maxWidth: 360,
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderRadius: 22,
          padding: 24,
          boxShadow: SHADOW.raised,
        }}
      >
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 18,
            background: C.accentSoft,
            border: `1px solid ${C.accentBorder}`,
            display: "grid",
            placeItems: "center",
            margin: "0 auto 16px",
            color: C.accent,
          }}
        >
          <Download size={26} />
        </div>
        <h3 style={{ ...T.h1, textAlign: "center", margin: "0 0 6px" }}>
          Nouvelle version
        </h3>
        <p style={{ ...T.small, textAlign: "center", color: C.muted, margin: "0 0 16px" }}>
          ElecBurkina <strong style={{ color: C.accent }}>{info.latestVersionName}</strong>{" "}
          est disponible.
        </p>
        {info.notes && (
          <p
            style={{
              ...T.small,
              background: C.bg,
              border: `1px solid ${C.border}`,
              borderRadius: R.md,
              padding: "11px 13px",
              color: C.textSoft,
              margin: "0 0 16px",
              whiteSpace: "pre-wrap",
            }}
          >
            {info.notes}
          </p>
        )}
        <Button full size="lg" icon={<Download size={17} />} onClick={onDownload}>
          Télécharger
        </Button>
        {!info.mandatory && (
          <Button variant="ghost" full onClick={onLater} style={{ marginTop: 6 }}>
            Plus tard
          </Button>
        )}
      </div>
    </div>
  );
}
