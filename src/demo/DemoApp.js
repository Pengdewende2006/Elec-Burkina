import { useState } from "react";
import {
  Home,
  Map as MapIcon,
  Users,
  ClipboardList,
  LayoutDashboard,
  ArrowLeftRight,
  Info,
  MessageCircle,
  X,
  ShieldCheck,
  ShieldAlert,
  Award,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Flag,
  FileCheck,
} from "lucide-react";
import { C, T, R, S as LAYOUT } from "../theme";
import {
  Avatar,
  Badge,
  Button,
  SectionTitle,
} from "../ui";
import CarteElectriciens from "../client/Carte";
import {
  ClientHome,
  DemandeSheet,
  DemandesClient,
  DiscussionDemandeSheet,
  DiscussionsDemandes,
  ElectricienCard,
  OuvrirLitigeSheet,
} from "../client/EspaceClient";
import DashboardPilotage from "../client/Pilotage";
import {
  ListeConversations,
  NouveauMessageSheet,
} from "../client/Messagerie";
import CompletionProfil from "../client/CompletionProfil";

const MAINTENANT = Date.now();
const ilYa = (minutes) => new Date(MAINTENANT - minutes * 60 * 1000);

const ELECTRICIENS = [
  {
    id: "e1",
    name: "Issa Ouédraogo",
    role: "electricien",
    approved: true,
    verified: true,
    online: true,
    lastSeen: ilYa(2),
    disponible: true,
    ville: "Ouagadougou",
    specialite: "Dépannage",
    phone: "+226 70 11 22 33",
    position: { lat: 12.368, lng: -1.517 },
    dimzagreUses: 14,
    dimzagreLastUsed: ilYa(35),
  },
  {
    id: "e2",
    name: "Aminata Sawadogo",
    role: "electricien",
    approved: true,
    verified: true,
    online: true,
    lastSeen: ilYa(1),
    disponible: true,
    ville: "Ouagadougou",
    specialite: "Solaire et batteries",
    phone: "+226 76 44 55 66",
    position: { lat: 12.381, lng: -1.532 },
    dimzagreUses: 22,
    dimzagreLastUsed: ilYa(12),
  },
  {
    id: "e3",
    name: "Boukary Kaboré",
    role: "electricien",
    approved: true,
    verified: false,
    online: true,
    lastSeen: ilYa(5),
    disponible: true,
    ville: "Ouagadougou",
    specialite: "Installation bâtiment",
    phone: "+226 78 90 12 34",
    position: { lat: 12.352, lng: -1.545 },
    dimzagreUses: 3,
    dimzagreLastUsed: ilYa(180),
  },
  {
    id: "e4",
    name: "Salif Traoré",
    role: "electricien",
    approved: true,
    verified: true,
    online: true,
    lastSeen: ilYa(4),
    disponible: false,
    ville: "Ouagadougou",
    specialite: "Froid et climatisation",
    phone: "+226 71 23 45 67",
    position: { lat: 12.4, lng: -1.48 },
    dimzagreUses: 9,
    dimzagreLastUsed: ilYa(240),
  },
  {
    id: "e5",
    name: "Moussa Diallo",
    role: "electricien",
    approved: true,
    verified: false,
    online: true,
    lastSeen: ilYa(3),
    disponible: true,
    ville: "Bobo-Dioulasso",
    specialite: "Dépannage",
    phone: "+226 75 33 22 11",
    position: { lat: 11.18, lng: -4.29 },
    dimzagreUses: 5,
    dimzagreLastUsed: ilYa(90),
  },
  {
    id: "e6",
    name: "Fatou Zoungrana",
    role: "electricien",
    approved: true,
    verified: true,
    online: false,
    lastSeen: ilYa(220),
    disponible: false,
    ville: "Ouagadougou",
    specialite: "Éclairage et domotique",
    phone: "+226 79 55 66 77",
    position: { lat: 12.36, lng: -1.49 },
    dimzagreUses: 0,
    dimzagreLastUsed: null,
  },
];

const CLIENTS = [
  {
    id: "client-demo",
    name: "Awa Ouédraogo",
    role: "client",
    approved: true,
    ville: "Ouagadougou",
    phone: "+226 70 00 11 22",
    position: { lat: 12.371, lng: -1.524 },
    createdAt: ilYa(60),
  },
  {
    id: "client-2",
    name: "Nébila Compaoré",
    role: "client",
    approved: true,
    ville: "Ouagadougou",
    phone: "+226 76 00 33 44",
    createdAt: ilYa(1440),
  },
  {
    id: "client-3",
    name: "Rasmané Kaboré",
    role: "client",
    approved: true,
    ville: "Bobo-Dioulasso",
    phone: "+226 78 00 55 66",
    createdAt: ilYa(2880),
  },
];

// Vignette factice utilisée dans la démo pour illustrer les photos jointes.
const PHOTO_DEMO =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#1b2942"/><rect x="150" y="90" width="180" height="160" rx="12" fill="#24344f"/><text x="240" y="300" font-family="sans-serif" font-size="20" fill="#8aa0c0" text-anchor="middle">Photo (démo)</text></svg>'
  );

const DEMANDES_INITIALES = [
  {
    id: "d1",
    clientId: "client-2",
    clientName: "Nébila Compaoré",
    clientPhone: "+226 76 00 33 44",
    type: "depannage",
    description: "Plus de courant dans la cuisine et le salon depuis ce matin.",
    ville: "Ouagadougou",
    quartier: "Tanghin",
    position: { lat: 12.36, lng: -1.53 },
    statut: "ouverte",
    createdAt: ilYa(18),
    assignedTo: "",
    assignedToName: "",
  },
  {
    id: "d2",
    clientId: "client-demo",
    clientName: "Awa Ouédraogo",
    clientPhone: "+226 70 00 11 22",
    type: "installation",
    description: "Installer un tableau électrique et 6 prises dans une maison neuve.",
    ville: "Ouagadougou",
    quartier: "Ouaga 2000",
    budget: 60000,
    photos: [PHOTO_DEMO],
    photosAvant: [PHOTO_DEMO],
    position: { lat: 12.35, lng: -1.5 },
    statut: "acceptee",
    etape: "acceptee",
    etapeAt: ilYa(20),
    devisMontant: 60000,
    devisTexte: "Tableau 12 modules + 6 prises, main-d'œuvre incluse.",
    devisStatut: "propose",
    messagesCount: 2,
    messagesLastAt: ilYa(12),
    messagesLastFrom: "e2",
    messagesUnread: { "client-demo": 1, e2: 0 },
    createdAt: ilYa(75),
    assignedTo: "e2",
    assignedToName: "Aminata Sawadogo",
  },
  {
    id: "d3",
    clientId: "client-3",
    clientName: "Rasmané Kaboré",
    clientPhone: "+226 78 00 55 66",
    type: "depannage",
    description: "Onduleur solaire qui bipe sans arrêt.",
    ville: "Bobo-Dioulasso",
    quartier: "Dafra",
    position: { lat: 11.17, lng: -4.31 },
    statut: "terminee",
    createdAt: ilYa(600),
    assignedTo: "e5",
    assignedToName: "Moussa Diallo",
  },
  {
    id: "d4",
    clientId: "client-demo",
    clientName: "Awa Ouédraogo",
    clientPhone: "+226 70 00 11 22",
    type: "depannage",
    description: "Remplacement d'un disjoncteur qui sautait sans cesse.",
    ville: "Ouagadougou",
    quartier: "Gounghin",
    budget: 12000,
    photos: [PHOTO_DEMO],
    photosAvant: [PHOTO_DEMO],
    photosApres: [PHOTO_DEMO],
    position: { lat: 12.36, lng: -1.54 },
    statut: "terminee",
    etape: "terminee",
    etapeAt: ilYa(1400),
    devisMontant: 12000,
    devisTexte: "Remplacement du disjoncteur défectueux.",
    devisStatut: "accepte",
    litigeStatut: "ouvert",
    litigeMotif: "travail_non_conforme",
    litigeDetails:
      "Le disjoncteur saute encore dès que le four est allumé, deux jours après l'intervention.",
    litigeOuvertPar: "client-demo",
    litigeOuvertParName: "Awa Ouédraogo",
    litigeAt: ilYa(3000),
    createdAt: ilYa(1500),
    updatedAt: ilYa(3000),
    assignedTo: "e2",
    assignedToName: "Aminata Sawadogo",
  },
];

const MESSAGES_DEMO = {
  d2: [
    {
      id: "m1",
      from: "client-demo",
      fromName: "Awa Ouédraogo",
      fromRole: "client",
      text: "Bonjour, le devis me convient. Vous pouvez passer jeudi matin ?",
      type: "texte",
      createdAt: ilYa(40),
    },
    {
      id: "m2",
      from: "e2",
      fromName: "Aminata Sawadogo",
      fromRole: "electricien",
      text: "Bonjour, jeudi 8 h c'est parfait. Prévoyez l'accès au tableau.",
      type: "texte",
      createdAt: ilYa(12),
    },
  ],
  d4: [
    {
      id: "m3",
      from: "client-demo",
      fromName: "Awa Ouédraogo",
      fromRole: "client",
      text: "Le problème persiste malgré le remplacement. Pouvez-vous repasser ?",
      type: "texte",
      createdAt: ilYa(3200),
    },
    {
      id: "m4",
      from: "e2",
      fromName: "Aminata Sawadogo",
      fromRole: "electricien",
      text: "Je suis disponible vendredi pour vérifier le circuit du four.",
      type: "texte",
      createdAt: ilYa(3100),
    },
  ],
};

const CONVERSATIONS_DEMO = [
  {
    id: "client-demo_e2",
    participants: ["client-demo", "e2"],
    names: { "client-demo": "Awa Ouédraogo", e2: "Aminata Sawadogo" },
    lastMessage: "Je passerai vers 15 h pour vérifier le tableau.",
    lastAt: ilYa(8),
    lastSender: "e2",
    unread: { "client-demo": 2, e2: 0 },
  },
  {
    id: "client-demo_e1",
    participants: ["client-demo", "e1"],
    names: { "client-demo": "Awa Ouédraogo", e1: "Issa Ouédraogo" },
    lastMessage: "Merci, c'est noté pour demain matin.",
    lastAt: ilYa(95),
    lastSender: "client-demo",
    unread: { "client-demo": 0, e1: 0 },
  },
];

const VISITES_DEMO = (() => {
  const valeurs = [4, 7, 5, 9, 12, 8, 15];
  return valeurs.map((count, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (valeurs.length - 1 - i));
    return {
      id: `visite-${i}`,
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
      count,
      visiteurs: { e1: true, e2: true, e3: true, "client-demo": true },
    };
  });
})();

/* Aperçu statique de l'espace responsable (lot 2). */
function DemoResponsable({ onNotifier }) {
  const taches = [
    "Modération du fil",
    "Validation des profils",
    "Support aux membres",
    "Publication des mises à jour",
  ];
  const signalements = [
    {
      id: "s1",
      motif: "Contenu trompeur",
      cibleType: "post",
      cibleNom: "Issa Ouédraogo · Devis 15 000 FCFA",
      details: "Le tarif annoncé ne correspond pas au devis final.",
      auteurName: "Awa Ouédraogo",
      createdAt: ilYa(25),
    },
  ];
  const verifications = [
    {
      uid: "e2",
      nom: "Aminata Sawadogo",
      ville: "Ouagadougou",
      specialite: "Installation solaire",
      identite: { typePiece: "CNIB", numeroPiece: "B1234567" },
      diplome: { intitule: "Électricité bâtiment", annee: 2019 },
      experience: {
        annees: 6,
        zones: "Ouagadougou, Koudougou",
        references: "Villa 4 pièces — M. Kaboré",
      },
      soumisAt: ilYa(120),
    },
  ];
  const inscriptions = [
    {
      id: "e9",
      name: "Paul Compaoré",
      ville: "Bobo-Dioulasso",
      specialite: "Dépannage",
    },
  ];

  return (
    <div
      className="eb-fade"
      style={{ padding: "16px 14px 0", paddingBottom: 96 }}
    >
      <SectionTitle
        action={
          <Badge tone="accent" icon={<ShieldCheck size={11} />}>
            {taches.length} outils
          </Badge>
        }
      >
        Espace responsable
      </SectionTitle>

      <div
        style={{
          padding: 16,
          marginBottom: 14,
          borderRadius: R.lg,
          background:
            "radial-gradient(120% 140% at 100% 0%, rgba(245,158,11,0.18), transparent 55%), linear-gradient(160deg, #12203a 0%, #0e1728 100%)",
          border: `1px solid ${C.borderStrong}`,
        }}
      >
        <div style={{ ...T.overline, color: C.accent }}>
          Tes responsabilités
        </div>
        <h2 style={{ ...T.h2, margin: "5px 0 6px" }}>Responsable régional</h2>
        <p style={{ ...T.small, color: C.muted, margin: "0 0 10px" }}>
          Les outils ci-dessous correspondent aux travaux confiés par
          l'administrateur. Chaque action est notifiée aux membres concernés.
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
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 10,
          marginBottom: 18,
        }}
      >
        {[
          { value: 1, label: "Signalements", color: C.danger, icon: ShieldAlert },
          { value: 1, label: "Vérifications", color: C.success, icon: Award },
          { value: 3, label: "Demandes ouvertes", color: C.accent, icon: ClipboardList },
          { value: 12, label: "Membres actifs", color: C.info, icon: Users },
        ].map(({ value, label, color, icon: Icon }) => (
          <div
            key={label}
            style={{
              padding: 13,
              borderRadius: R.lg,
              background: C.surface,
              border: `1px solid ${C.border}`,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 6,
              }}
            >
              <span style={{ ...T.display, fontSize: 24, color }}>{value}</span>
              <Icon size={14} style={{ color }} />
            </div>
            <div style={{ ...T.caption, color: C.muted }}>{label}</div>
          </div>
        ))}
      </div>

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
        <Badge tone="danger">{signalements.length}</Badge>
      </div>
      {signalements.map((s) => (
        <div
          key={s.id}
          style={{
            padding: 14,
            marginBottom: 8,
            borderRadius: R.lg,
            background: C.surface,
            border: `1px solid ${C.border}`,
          }}
        >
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
            <span style={{ ...T.caption, color: C.faint }}>il y a 25 min</span>
          </div>
          <div style={{ ...T.smallStrong, color: C.text }}>
            Publication · {s.cibleNom}
          </div>
          <p style={{ ...T.caption, color: C.muted, margin: "5px 0 0" }}>
            « {s.details} »
          </p>
          <div style={{ ...T.caption, color: C.faint, marginTop: 6 }}>
            Signalé par {s.auteurName}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Button
              variant="success"
              size="sm"
              full
              icon={<CheckCircle2 size={13} />}
              onClick={() => onNotifier("Signalement traité (démo)")}
            >
              Traiter
            </Button>
            <Button
              variant="secondary"
              size="sm"
              full
              icon={<XCircle size={13} />}
              onClick={() => onNotifier("Signalement classé sans suite (démo)")}
            >
              Sans suite
            </Button>
          </div>
        </div>
      ))}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          margin: "18px 0 10px",
        }}
      >
        <span style={{ ...T.overline, color: C.muted }}>
          Vérifications guidées
        </span>
        <Badge tone="accent">{verifications.length}</Badge>
      </div>
      {verifications.map((v) => (
        <div
          key={v.uid}
          style={{
            padding: 14,
            marginBottom: 8,
            borderRadius: R.lg,
            background: C.surface,
            border: `1px solid ${C.border}`,
          }}
        >
          <div style={{ ...T.smallStrong, color: C.text }}>{v.nom}</div>
          <div style={{ ...T.caption, color: C.muted, marginBottom: 4 }}>
            {v.ville} · {v.specialite}
          </div>
          <div style={{ ...T.caption, color: C.textSoft }}>
            <b style={{ color: C.faint }}>Identité : </b>
            {v.identite.typePiece} · {v.identite.numeroPiece}
          </div>
          <div style={{ ...T.caption, color: C.textSoft }}>
            <b style={{ color: C.faint }}>Diplôme : </b>
            {v.diplome.intitule} ({v.diplome.annee})
          </div>
          <div style={{ ...T.caption, color: C.textSoft }}>
            <b style={{ color: C.faint }}>Expérience : </b>
            {v.experience.annees} ans · {v.experience.zones}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Button
              variant="success"
              size="sm"
              full
              icon={<Award size={13} />}
              onClick={() => onNotifier("Niveau « Professionnel vérifié » attribué (démo)")}
            >
              Valider
            </Button>
            <Button
              variant="danger"
              size="sm"
              full
              icon={<XCircle size={13} />}
              onClick={() => onNotifier("Vérification refusée (démo)")}
            >
              Refuser
            </Button>
          </div>
        </div>
      ))}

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
        <Badge tone="danger">{inscriptions.length}</Badge>
      </div>
      {inscriptions.map((u) => (
        <div
          key={u.id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: 12,
            marginBottom: 8,
            borderRadius: R.lg,
            background: C.surface,
            border: `1px solid ${C.border}`,
          }}
        >
          <Avatar name={u.name} size={36} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...T.smallStrong, color: C.text }}>{u.name}</div>
            <div style={{ ...T.caption, color: C.muted }}>
              {u.ville} · {u.specialite}
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => onNotifier(`${u.name} approuvé (démo)`)}
          >
            Approuver
          </Button>
        </div>
      ))}

      <div style={{ ...T.overline, color: C.muted, margin: "18px 0 10px" }}>
        Publication des mises à jour
      </div>
      <div
        style={{
          padding: 14,
          borderRadius: R.lg,
          background: C.surface,
          border: `1px solid ${C.border}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <FileCheck size={15} style={{ color: C.success }} />
          <span style={{ ...T.small, color: C.textSoft }}>
            Version 1.0.57 prête · paquet web détecté
          </span>
        </div>
        <Button
          variant="success"
          full
          icon={<RefreshCw size={15} />}
          onClick={() => onNotifier("Version publiée : mise à jour à chaud (démo)")}
          style={{ marginTop: 10 }}
        >
          Publier cette version
        </Button>
      </div>
    </div>
  );
}

function Banniere({ onQuitter }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 8,
        padding: "10px 12px",
        margin: "0 14px 12px",
        borderRadius: R.md,
        background: C.infoSoft,
        border: "1px solid rgba(79,142,247,0.35)",
        ...T.caption,
        color: C.info,
      }}
    >
      <Info size={15} style={{ flexShrink: 0, marginTop: 1 }} />
      <span style={{ flex: 1 }}>
        <b>Mode démo local</b> — données fictives, aucune écriture dans Firebase.
        Testez le parcours client, la carte, le tableau de bord et l'espace
        responsable.
      </span>
      <button
        onClick={onQuitter}
        className="eb-btn"
        aria-label="Quitter la démo"
        style={{
          background: "transparent",
          border: "none",
          color: C.info,
          cursor: "pointer",
          padding: 0,
          display: "grid",
          placeItems: "center",
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
}

export default function DemoApp() {
  const params =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const vueParam = params.get("vue");
  const [vue, setVue] = useState(
    ["admin", "electricien", "responsable"].includes(vueParam)
      ? vueParam
      : "client"
  );
  const [onglet, setOnglet] = useState(params.get("onglet") || "accueil");
  const [demandes, setDemandes] = useState(DEMANDES_INITIALES);
  const [conversations] = useState(CONVERSATIONS_DEMO);
  const [messages, setMessages] = useState(MESSAGES_DEMO);
  const [discussion, setDiscussion] = useState(null);
  const [discussionTexte, setDiscussionTexte] = useState("");
  const [litigePour, setLitigePour] = useState(null);
  const [sheet, setSheet] = useState({
    open: params.get("demande") === "1",
    type: params.get("type") === "installation" ? "installation" : "depannage",
  });
  const [nouveauMessageOpen, setNouveauMessageOpen] = useState(
    params.get("nouveau") === "1"
  );
  const [completionForcee, setCompletionForcee] = useState(
    params.get("completion") === "1"
  );
  const [toast, setToast] = useState(null);

  const notifier = (texte) => {
    setToast(texte);
    setTimeout(() => setToast(null), 2800);
  };

  const client = CLIENTS[0];
  const electricienDemo = ELECTRICIENS[0];
  const utilisateursDemo = [...ELECTRICIENS, ...CLIENTS];

  const creerDemande = async (d) => {
    const nouvelle = {
      id: `demo-${Date.now()}`,
      clientId: client.id,
      clientName: client.name,
      clientPhone: d.phone || client.phone,
      type: d.type,
      description: d.description,
      ville: d.ville,
      quartier: d.quartier,
      position: d.position,
      statut: "ouverte",
      createdAt: new Date(),
      assignedTo: "",
      assignedToName: "",
    };
    setDemandes((liste) => [nouvelle, ...liste]);
    notifier("Demande créée (démo). Un électricien peut maintenant l'accepter.");
  };

  const accepter = (d) => {
    setDemandes((liste) =>
      liste.map((x) =>
        x.id === d.id
          ? {
              ...x,
              statut: "acceptee",
              etape: "acceptee",
              etapeAt: new Date(),
              assignedTo: "e1",
              assignedToName: "Issa Ouédraogo",
            }
          : x
      )
    );
    notifier("Intervention acceptée par Issa Ouédraogo (démo).");
  };

  const terminer = (d) => {
    setDemandes((liste) =>
      liste.map((x) =>
        x.id === d.id
          ? { ...x, statut: "terminee", etape: "terminee", etapeAt: new Date() }
          : x
      )
    );
    notifier("Intervention terminée (démo).");
  };

  const repondreDevis = (d, accepte) => {
    setDemandes((liste) =>
      liste.map((x) =>
        x.id === d.id
          ? {
              ...x,
              devisStatut: accepte ? "accepte" : "refuse",
              devisReponseAt: new Date(),
            }
          : x
      )
    );
    notifier(accepte ? "Devis accepté (démo)." : "Devis refusé (démo).");
  };

  const annuler = (d) => {
    setDemandes((liste) =>
      liste.map((x) =>
        x.id === d.id ? { ...x, statut: "annulee", updatedAt: new Date() } : x
      )
    );
    notifier("Demande annulée (démo).");
  };

  const ouvrirDiscussion = (d) => {
    setDiscussionTexte("");
    setDiscussion(d);
    setDemandes((liste) =>
      liste.map((x) =>
        x.id === d.id
          ? { ...x, messagesUnread: { ...(x.messagesUnread || {}), "client-demo": 0 } }
          : x
      )
    );
  };

  const envoyerMessage = () => {
    const texte = discussionTexte.trim();
    if (!discussion || !texte) return;
    setMessages((liste) => ({
      ...liste,
      [discussion.id]: [
        ...(liste[discussion.id] || []),
        {
          id: `m-${Date.now()}`,
          from: "client-demo",
          fromName: "Awa Ouédraogo",
          fromRole: "client",
          text: texte,
          type: "texte",
          createdAt: new Date(),
        },
      ],
    }));
    setDiscussionTexte("");
  };

  const ouvrirLitige = async (d, { motif, details }) => {
    setDemandes((liste) =>
      liste.map((x) =>
        x.id === d.id
          ? {
              ...x,
              litigeStatut: "ouvert",
              litigeMotif: motif,
              litigeDetails: details,
              litigeOuvertPar: "client-demo",
              litigeOuvertParName: "Awa Ouédraogo",
              litigeAt: new Date(),
              updatedAt: new Date(),
            }
          : x
      )
    );
    setLitigePour(null);
    notifier("Litige ouvert (démo). Un responsable va l'examiner.");
    return true;
  };

  const ouvrirDemande = (type) => setSheet({ open: true, type });

  const ongletsClient = [
    { id: "accueil", icon: Home, label: "Accueil" },
    { id: "carte", icon: MapIcon, label: "Carte" },
    { id: "electriciens", icon: Users, label: "Électriciens" },
    { id: "demandes", icon: ClipboardList, label: "Demandes" },
    { id: "messages", icon: MessageCircle, label: "Messages" },
  ];

  const ongletsElectricien = [
    { id: "carte", icon: MapIcon, label: "Carte" },
    { id: "membres", icon: Users, label: "Membres" },
  ];

  const mesDemandes = demandes.filter((d) => d.clientId === client.id);

  return (
    <div style={{ ...LAYOUT.app, display: "flex", justifyContent: "center" }}>
      {toast && (
        <div
          style={{
            position: "fixed",
            left: "50%",
            bottom: 92,
            transform: "translateX(-50%)",
            zIndex: 900,
            maxWidth: 420,
            width: "calc(100% - 32px)",
            padding: "11px 14px",
            borderRadius: R.md,
            background: C.surfaceAlt,
            border: `1px solid ${C.borderStrong}`,
            boxShadow: "0 18px 45px -12px rgba(0,0,0,0.75)",
            ...T.small,
            color: C.text,
          }}
        >
          {toast}
        </div>
      )}

      <div
        style={{
          ...LAYOUT.column,
          minHeight: "100vh",
          background: C.bg,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <header
          style={{
            position: "sticky",
            top: 0,
            zIndex: 30,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            padding: "12px 14px",
            paddingTop: "max(12px, env(safe-area-inset-top))",
            background: "rgba(7,11,20,0.9)",
            backdropFilter: "blur(14px)",
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <Avatar
              name={
                vue === "client"
                  ? client.name
                  : vue === "electricien"
                    ? electricienDemo.name
                    : vue === "responsable"
                      ? "Issa Ouédraogo"
                      : "Admin"
              }
              size={36}
              ring
            />
            <div>
              <div style={{ ...T.smallStrong, color: C.text }}>
                {vue === "client"
                  ? client.name
                  : vue === "electricien"
                    ? electricienDemo.name
                    : vue === "responsable"
                      ? "Issa Ouédraogo"
                      : "Administrateur"}
              </div>
              <div style={{ ...T.caption, color: C.faint }}>
                {vue === "client"
                  ? "Espace client"
                  : vue === "electricien"
                    ? "Espace électricien"
                    : vue === "responsable"
                      ? "Espace responsable"
                      : "Pilotage"}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              const suivant =
                vue === "client"
                  ? "electricien"
                  : vue === "electricien"
                    ? "responsable"
                    : vue === "responsable"
                      ? "admin"
                      : "client";
              setVue(suivant);
              setOnglet(suivant === "electricien" ? "carte" : "accueil");
            }}
            className="eb-btn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "7px 10px",
              borderRadius: R.pill,
              background: C.accentSoft,
              border: `1px solid ${C.accentBorder}`,
              color: C.accent,
              ...T.caption,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <ArrowLeftRight size={13} />
            {vue === "client"
              ? "Vue électricien"
              : vue === "electricien"
                ? "Vue responsable"
                : vue === "responsable"
                  ? "Vue admin"
                  : "Vue client"}
          </button>
        </header>

        <main style={{ flex: 1, paddingBottom: 96 }}>
          <div style={{ paddingTop: 12 }}>
            <Banniere onQuitter={() => { window.location.href = "/"; }} />
          </div>

          {vue === "client" && onglet === "accueil" && (
            <ClientHome
              profil={client}
              electriciens={ELECTRICIENS}
              demandes={mesDemandes}
              onDemander={ouvrirDemande}
              onOpenProfile={(p) => notifier(`Profil de ${p.name} (démo)`)}
              onMessage={(p) => notifier(`Message à ${p.name} — aperçu démo`)}
              onOpenMap={() => setOnglet("carte")}
              onOpenDemandes={() => setOnglet("demandes")}
            />
          )}

          {vue === "client" && onglet === "carte" && (
            <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
              <SectionTitle
                action={
                  <Badge tone="success">
                    {ELECTRICIENS.filter((e) => e.online && e.disponible).length} disponibles
                  </Badge>
                }
              >
                Autour de vous
              </SectionTitle>
              <CarteElectriciens
                profil={client}
                electriciens={ELECTRICIENS}
                onOpenProfile={(p) => notifier(`Profil de ${p.name} (démo)`)}
                onMessage={(p) => notifier(`Message à ${p.name} — aperçu démo`)}
                hauteur={390}
                afficherListe
              />
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <Button full onClick={() => ouvrirDemande("depannage")}>
                  Dépannage
                </Button>
                <Button
                  variant="secondary"
                  full
                  onClick={() => ouvrirDemande("installation")}
                >
                  Installation
                </Button>
              </div>
            </div>
          )}

          {vue === "client" && onglet === "electriciens" && (
            <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
              <SectionTitle
                action={<Badge tone="neutral">{ELECTRICIENS.length}</Badge>}
              >
                Électriciens
              </SectionTitle>
              {ELECTRICIENS.map((e) => (
                <ElectricienCard
                  key={e.id}
                  electricien={e}
                  profil={client}
                  onOpenProfile={(p) => notifier(`Profil de ${p.name} (démo)`)}
                  onMessage={(p) => notifier(`Message à ${p.name} — aperçu démo`)}
                />
              ))}
            </div>
          )}

          {vue === "client" && onglet === "demandes" && (
            <DemandesClient
              demandes={mesDemandes}
              profil={client}
              onCancel={annuler}
              onTerminer={terminer}
              onNoter={(d) =>
                notifier(`Notation de ${d.assignedToName || "l'électricien"} (démo)`)
              }
              onMessage={(p) => notifier(`Message à ${p.name} (démo)`)}
              onOpenProfile={(p) => notifier(`Profil de ${p.name} (démo)`)}
              onSignaler={(c) =>
                notifier(`Signalement « ${c.nom} » transmis (démo)`)
              }
              onAccepterDevis={(d) => repondreDevis(d, true)}
              onRefuserDevis={(d) => repondreDevis(d, false)}
              onOuvrirDiscussion={ouvrirDiscussion}
              onOuvrirLitige={setLitigePour}
              onNew={() => ouvrirDemande("depannage")}
            />
          )}

          {vue === "client" && onglet === "messages" && (
            <DiscussionsDemandes
              demandes={demandes.filter((d) => d.clientId === client.id)}
              profil={client}
              onOpen={ouvrirDiscussion}
            />
          )}

          {vue === "client" && onglet === "messages" && (
            <ListeConversations
              conversations={conversations}
              profil={client}
              onOpen={(c) => {
                const autreId = c.participants.find((id) => id !== client.id);
                const nom = c.names?.[autreId] || "Membre";
                notifier(`Conversation avec ${nom} (aperçu démo)`);
              }}
              onNouveau={() => setNouveauMessageOpen(true)}
              onOpenProfile={(p) => notifier(`Profil de ${p.name} (démo)`)}
            />
          )}

          {vue === "electricien" && onglet === "carte" && (
            <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
              <SectionTitle
                action={
                  <Badge tone="accent">
                    {demandes.filter((d) => d.statut === "ouverte").length}{" "}
                    ouvertes
                  </Badge>
                }
              >
                Demandes autour de vous
              </SectionTitle>
              <p style={{ ...T.small, color: C.muted, margin: "0 0 12px" }}>
                Les points rouges sont des dépannages, les points orange des
                installations. Appuyez sur un point pour lire la demande.
              </p>
              <CarteElectriciens
                profil={electricienDemo}
                electriciens={ELECTRICIENS.filter(
                  (e) => e.id !== electricienDemo.id
                )}
                demandes={demandes.filter((d) => d.statut === "ouverte")}
                onOpenProfile={(p) => notifier(`Profil de ${p.name} (démo)`)}
                onMessage={(p) => notifier(`Message à ${p.name} — aperçu démo`)}
                onOpenDemande={() => notifier("Demande ouverte (aperçu démo)")}
                hauteur={420}
              />
            </div>
          )}

          {vue === "electricien" && onglet === "membres" && (
            <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
              <SectionTitle
                action={<Badge tone="neutral">{ELECTRICIENS.length - 1}</Badge>}
              >
                Membres
              </SectionTitle>
              {ELECTRICIENS.filter((e) => e.id !== electricienDemo.id).map(
                (e) => (
                  <ElectricienCard
                    key={e.id}
                    electricien={e}
                    profil={electricienDemo}
                    onOpenProfile={(p) => notifier(`Profil de ${p.name} (démo)`)}
                    onMessage={(p) =>
                      notifier(`Message à ${p.name} — aperçu démo`)
                    }
                  />
                )
              )}
            </div>
          )}

          {vue === "responsable" && <DemoResponsable onNotifier={notifier} />}

          {vue === "admin" && (
            <DashboardPilotage
              users={utilisateursDemo}
              demandes={demandes}
              posts={[]}
              visites={VISITES_DEMO}
              onOpenProfile={(p) => notifier(`Profil de ${p.name} (démo)`)}
              onAnnulerDemande={annuler}
              onTerminerDemande={terminer}
            />
          )}
        </main>

        {vue === "client" || vue === "electricien" ? (
          <nav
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
              background: "rgba(10,16,28,0.92)",
              backdropFilter: "blur(16px)",
              borderTop: `1px solid ${C.border}`,
            }}
          >
            {(vue === "electricien" ? ongletsElectricien : ongletsClient).map(({ id, icon: Icon, label }) => {
              const actif = onglet === id;
              return (
                <button
                  key={id}
                  onClick={() => setOnglet(id)}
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
                    background: actif ? C.accentSoft : "transparent",
                    color: actif ? C.accent : C.faint,
                    fontFamily: "'Inter', sans-serif",
                    fontSize: 10.5,
                    fontWeight: actif ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  <Icon size={20} strokeWidth={actif ? 2.4 : 1.9} />
                  {label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            style={{
              position: "fixed",
              bottom: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: "100%",
              maxWidth: 540,
              zIndex: 30,
              display: "flex",
              padding: "8px 10px",
              paddingBottom: "max(8px, env(safe-area-inset-bottom))",
              background: "rgba(10,16,28,0.92)",
              backdropFilter: "blur(16px)",
              borderTop: `1px solid ${C.border}`,
            }}
          >
            <button
              onClick={() => setVue("client")}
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
                background: "transparent",
                color: C.faint,
                fontFamily: "'Inter', sans-serif",
                fontSize: 10.5,
                cursor: "pointer",
              }}
            >
              <LayoutDashboard size={20} strokeWidth={1.9} />
              Vue client
            </button>
          </nav>
        )}

        <CompletionProfil
          open={completionForcee}
          profil={{
            ...ELECTRICIENS[0],
            ville: "ouaga",
            specialite: "Installation",
          }}
          onSave={async ({ ville, specialite }) => {
            setCompletionForcee(false);
            notifier(`Ville : ${ville} · Spécialité : ${specialite} (démo)`);
          }}
        />

        <NouveauMessageSheet
          open={nouveauMessageOpen}
          onClose={() => setNouveauMessageOpen(false)}
          contacts={ELECTRICIENS}
          profil={client}
          onSelect={(e) => {
            setNouveauMessageOpen(false);
            notifier(`Nouveau message à ${e.name} (aperçu démo)`);
          }}
        />

        <DemandeSheet
          open={sheet.open}
          onClose={() => setSheet((s) => ({ ...s, open: false }))}
          profil={client}
          initialType={sheet.type}
          onSubmit={creerDemande}
          uploadPhoto={async () => PHOTO_DEMO}
        />

        <DiscussionDemandeSheet
          demande={discussion}
          messages={discussion ? messages[discussion.id] || [] : []}
          profil={client}
          texte={discussionTexte}
          onTexte={setDiscussionTexte}
          onEnvoyer={envoyerMessage}
          onClose={() => setDiscussion(null)}
        />

        <OuvrirLitigeSheet
          demande={litigePour}
          onClose={() => setLitigePour(null)}
          onEnvoyer={ouvrirLitige}
        />
      </div>
    </div>
  );
}
