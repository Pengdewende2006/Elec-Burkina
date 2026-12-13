import { useEffect, useRef, useState } from "react";
import {
  Zap,
  Wrench,
  MapPin,
  Clock,
  MessageCircle,
  CheckCircle2,
  XCircle,
  Phone,
  Navigation,
  ArrowRight,
  Users,
  BadgeCheck,
  ChevronRight,
  CircleAlert,
  ImagePlus,
  Loader2,
  Star,
  Flag,
  Camera,
  Check,
  FileText,
  Scale,
  Send,
  Lock,
} from "lucide-react";
import { C, T, R, timeAgo } from "../theme";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  SectionTitle,
  Select,
  Sheet,
  TextArea,
} from "../ui";
import {
  STATUTS_DEMANDE,
  TYPES_DEMANDE,
  VILLES_NOMS,
  formatDistance,
  formatFCFA,
  estEnLigne,
  disponiblePourIntervention,
  lienWhatsApp,
  positionDe,
  distanceKm,
  trierProches,
  MOTIFS_LITIGE,
  LITIGE_STATUTS,
  libelleMotifLitige,
  litigeActif,
  litigePossible,
} from "./helpers";

function BadgeStatut({ statut }) {
  const s = STATUTS_DEMANDE[statut] || STATUTS_DEMANDE.ouverte;
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

function IconeType({ type, size = 18 }) {
  return type === "depannage" ? <Zap size={size} /> : <Wrench size={size} />;
}

// Petit lien discret pour signaler une demande à la modération.
function LienSignaler({ onClick }) {
  if (!onClick) return null;
  return (
    <button
      onClick={onClick}
      className="eb-btn"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "3px 8px",
        borderRadius: R.pill,
        background: "transparent",
        border: "1px solid transparent",
        color: C.faint,
        ...T.caption,
        cursor: "pointer",
        marginLeft: "auto",
      }}
    >
      <Flag size={11} /> Signaler
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Suivi de l'intervention, devis et photos avant / après              */
/* ------------------------------------------------------------------ */

const ETAPES_SUIVI = [
  { id: "acceptee", label: "Acceptée" },
  { id: "en_route", label: "En route" },
  { id: "sur_place", label: "Sur place" },
  { id: "terminee", label: "Terminée" },
];

function indiceEtape(demande) {
  if (demande.statut === "terminee" || demande.etape === "terminee") return 3;
  if (demande.statut !== "acceptee") return -1;
  const trouve = ETAPES_SUIVI.findIndex(
    (e) => e.id === (demande.etape || "acceptee")
  );
  return trouve >= 0 ? trouve : 0;
}

// Frise « Acceptée → En route → Sur place → Terminée ».
function SuiviEtapes({ demande }) {
  const indice = indiceEtape(demande);
  if (indice < 0) return null;
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        {ETAPES_SUIVI.map((etape, i) => (
          <div key={etape.id} style={{ display: "contents" }}>
            <span
              style={{
                width: 19,
                height: 19,
                borderRadius: "50%",
                flexShrink: 0,
                display: "grid",
                placeItems: "center",
                background: i <= indice ? C.accent : C.surfaceAlt,
                border: `1px solid ${
                  i <= indice ? C.accent : C.border
                }`,
                color: i <= indice ? C.onAccent : C.faint,
                fontSize: 10,
                fontWeight: 800,
              }}
            >
              {i < indice ? <Check size={11} /> : i + 1}
            </span>
            {i < ETAPES_SUIVI.length - 1 && (
              <span
                style={{
                  flex: 1,
                  height: 2,
                  margin: "0 3px",
                  background: i < indice ? C.accent : C.border,
                }}
              />
            )}
          </div>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 5,
          gap: 2,
        }}
      >
        {ETAPES_SUIVI.map((etape, i) => (
          <span
            key={etape.id}
            style={{
              ...T.caption,
              fontSize: 9.5,
              flex: 1,
              textAlign: i === 0 ? "left" : i === 3 ? "right" : "center",
              color: i <= indice ? C.textSoft : C.faint,
              fontWeight: i === indice ? 700 : 500,
            }}
          >
            {etape.label}
          </span>
        ))}
      </div>
      {demande.etapeAt && (
        <div style={{ ...T.caption, color: C.faint, marginTop: 5 }}>
          {demande.statut === "terminee" || demande.etape === "terminee"
            ? "Terminée"
            : "Dernière étape"}{" "}
          {timeAgo(demande.etapeAt)}
        </div>
      )}
    </div>
  );
}

// Devis affiché au client : validation ou résultat de sa réponse.
function DevisClient({ demande, onAccepter, onRefuser }) {
  const [envoi, setEnvoi] = useState("");
  if (!demande.devisStatut) return null;
  const propose = demande.devisStatut === "propose";
  const accepte = demande.devisStatut === "accepte";
  const montant = formatFCFA(demande.devisMontant);
  const repondre = async (ok) => {
    setEnvoi(ok ? "accepte" : "refuse");
    try {
      if (ok) await onAccepter?.(demande);
      else await onRefuser?.(demande);
    } finally {
      setEnvoi("");
    }
  };
  return (
    <div
      style={{
        marginTop: 10,
        padding: 11,
        borderRadius: R.md,
        background: propose
          ? C.accentSoft
          : accepte
            ? C.successSoft
            : C.surfaceAlt,
        border: `1px solid ${
          propose ? C.accentBorder : accepte ? C.success : C.border
        }`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <FileText
          size={13}
          style={{ color: propose ? C.accent : accepte ? C.success : C.muted }}
        />
        <span style={{ ...T.smallStrong, color: C.text, flex: 1 }}>
          {propose
            ? "Devis à valider"
            : accepte
              ? "Devis accepté"
              : "Devis refusé"}
        </span>
        {montant && (
          <Badge tone={propose ? "accent" : accepte ? "success" : "neutral"}>
            {montant}
          </Badge>
        )}
      </div>
      {demande.devisTexte && (
        <p style={{ ...T.caption, color: C.textSoft, margin: "7px 0 0" }}>
          {demande.devisTexte}
        </p>
      )}
      {propose && (
        <div style={{ display: "flex", gap: 8, marginTop: 9 }}>
          <Button
            variant="success"
            size="sm"
            full
            loading={envoi === "accepte"}
            onClick={() => repondre(true)}
          >
            Accepter
          </Button>
          <Button
            variant="outline"
            size="sm"
            full
            loading={envoi === "refuse"}
            onClick={() => repondre(false)}
          >
            Refuser
          </Button>
        </div>
      )}
      {accepte && (
        <div style={{ ...T.caption, color: C.muted, marginTop: 6 }}>
          Suivez l'avancement de l'intervention ci-dessous.
        </div>
      )}
      {!propose && !accepte && (
        <div style={{ ...T.caption, color: C.muted, marginTop: 6 }}>
          L'électricien peut proposer un nouveau devis ou vous écrire.
        </div>
      )}
    </div>
  );
}

// Ajout et retrait de photos avant / après (l'électricien attribué).
function PhotosSuivi({
  titre,
  photos,
  onAjouter,
  onRetirer,
  uploadPhoto,
  lectureSeule = false,
}) {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const inputRef = useRef(null);
  const liste = (photos || []).filter(Boolean).slice(0, 3);
  const peutAjouter =
    !lectureSeule && onAjouter && uploadPhoto && liste.length < 3;

  if (liste.length === 0 && !peutAjouter) return null;

  const choisir = async (e) => {
    const fichiers = Array.from(e.target.files || []);
    if (e.target) e.target.value = "";
    if (fichiers.length === 0) return;
    if (liste.length + fichiers.length > 3) {
      setErreur("Maximum 3 photos.");
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      await onAjouter(fichiers);
    } catch {
      setErreur("Envoi impossible. Réessayez.");
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div style={{ marginTop: 10 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 6,
        }}
      >
        <span
          style={{
            ...T.label,
            color: C.muted,
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          <Camera size={12} /> {titre}
          {liste.length > 0 ? ` · ${liste.length}/3` : ""}
        </span>
        {peutAjouter && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={choisir}
              style={{ display: "none" }}
            />
            <button
              type="button"
              className="eb-btn"
              disabled={envoi}
              onClick={() => inputRef.current?.click()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "4px 9px",
                borderRadius: R.pill,
                background: C.accentSoft,
                border: `1px solid ${C.accentBorder}`,
                color: C.accent,
                ...T.caption,
                fontWeight: 700,
                cursor: envoi ? "wait" : "pointer",
              }}
            >
              {envoi ? (
                <Loader2 size={12} className="eb-spin" />
              ) : (
                <ImagePlus size={12} />
              )}
              {envoi ? "Envoi…" : "Ajouter"}
            </button>
          </>
        )}
      </div>
      {liste.length > 0 && (
        <div style={{ display: "flex", gap: 6 }}>
          {liste.map((url, i) => (
            <div key={`${url}-${i}`} style={{ flex: 1, position: "relative" }}>
              <a href={url} target="_blank" rel="noreferrer">
                <img
                  src={url}
                  alt={`${titre} ${i + 1}`}
                  loading="lazy"
                  style={{
                    width: "100%",
                    height: 68,
                    objectFit: "cover",
                    borderRadius: R.sm,
                    border: `1px solid ${C.border}`,
                    display: "block",
                  }}
                />
              </a>
              {!lectureSeule && onRetirer && (
                <button
                  type="button"
                  className="eb-btn"
                  aria-label="Retirer la photo"
                  onClick={() => onRetirer(url)}
                  style={{
                    position: "absolute",
                    top: 3,
                    right: 3,
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    background: "rgba(4,7,13,0.8)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <XCircle size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {erreur && (
        <div style={{ ...T.caption, color: C.danger, marginTop: 5 }}>
          {erreur}
        </div>
      )}
    </div>
  );
}

// Preuve visuelle de l'intervention pour le client.
function PhotosAvantApres({ demande }) {
  const avant = (demande.photosAvant || []).filter(Boolean);
  const apres = (demande.photosApres || []).filter(Boolean);
  if (avant.length === 0 && apres.length === 0) return null;
  return (
    <div
      style={{
        marginTop: 10,
        paddingTop: 9,
        borderTop: `1px solid ${C.border}`,
      }}
    >
      <PhotosSuivi titre="Photos avant" photos={avant} lectureSeule />
      <PhotosSuivi titre="Photos après" photos={apres} lectureSeule />
    </div>
  );
}

// Formulaire de devis (électricien attribué).
function DevisSheet({ demande, onClose, onEnvoyer }) {
  const [montant, setMontant] = useState("");
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (!demande) return;
    setMontant(demande.devisMontant ? String(demande.devisMontant) : "");
    setTexte(demande.devisTexte || "");
    setErreur("");
    setEnvoi(false);
  }, [demande]);

  if (!demande) return null;

  const envoyer = async () => {
    const valeur = Number(String(montant).replace(/\D/g, ""));
    if (!valeur) {
      setErreur("Indiquez le montant proposé.");
      return;
    }
    setEnvoi(true);
    setErreur("");
    const ok = await onEnvoyer(demande, { montant: valeur, texte });
    setEnvoi(false);
    if (ok !== false) onClose();
  };

  return (
    <Sheet open onClose={onClose}>
      <div style={{ padding: "10px 18px 18px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            marginBottom: 4,
          }}
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: C.accentSoft,
              border: `1px solid ${C.accentBorder}`,
              color: C.accent,
              display: "grid",
              placeItems: "center",
            }}
          >
            <FileText size={17} />
          </span>
          <div>
            <div style={{ ...T.h3, color: C.text }}>Proposer un devis</div>
            <div style={{ ...T.caption, color: C.faint }}>
              {demande.clientName || "Client"} ·{" "}
              {[demande.quartier, demande.ville].filter(Boolean).join(", ")}
            </div>
          </div>
        </div>
        <p style={{ ...T.small, color: C.muted, margin: "10px 0 14px" }}>
          Le client doit accepter ce montant avant le début des travaux.
          Précisez ce qui est inclus (main-d'œuvre, pièces, déplacement…).
        </p>
        <Field
          label="Montant proposé (FCFA)"
          inputMode="numeric"
          placeholder="Ex. 25 000"
          value={montant}
          onChange={(e) => setMontant(e.target.value)}
        />
        <TextArea
          label="Détail du devis (facultatif)"
          placeholder="Main-d'œuvre, pièces, délai prévu…"
          value={texte}
          maxLength={500}
          onChange={(e) => setTexte(e.target.value)}
          style={{ marginTop: 12 }}
        />
        {erreur && (
          <div style={{ ...T.caption, color: C.danger, marginTop: 8 }}>
            {erreur}
          </div>
        )}
        <Button
          full
          size="lg"
          icon={<FileText size={16} />}
          loading={envoi}
          onClick={envoyer}
          style={{ marginTop: 10 }}
        >
          Envoyer le devis
        </Button>
        <Button
          full
          variant="ghost"
          size="sm"
          onClick={onClose}
          style={{ marginTop: 6 }}
        >
          Annuler
        </Button>
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Discussion liée à une demande et litige                             */
/* ------------------------------------------------------------------ */

const LITIGE_FONDS = {
  ouvert: { fond: C.dangerSoft, bord: C.danger, couleur: C.danger },
  en_examen: { fond: C.accentSoft, bord: C.accentBorder, couleur: C.accent },
  resolu: { fond: C.successSoft, bord: C.success, couleur: C.success },
  rejete: { fond: C.surfaceAlt, bord: C.border, couleur: C.muted },
};

// Bloc « litige » affiché sur la carte de la demande (client, électricien
// et responsable). `onOuvrir` ouvre le formulaire, `onDecider` la décision.
export function LitigeBloc({ demande, onOuvrir, onDecider }) {
  const statut = demande?.litigeStatut;
  const possible = litigePossible(demande);
  const actif = litigeActif(demande);
  if (!statut && !possible) return null;
  const meta = LITIGE_STATUTS[statut];
  const style = LITIGE_FONDS[statut] || {
    fond: C.surfaceAlt,
    bord: C.border,
    couleur: C.muted,
  };

  return (
    <div
      style={{
        marginTop: 10,
        padding: 11,
        borderRadius: R.md,
        background: style.fond,
        border: `1px solid ${style.bord}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <Scale size={13} style={{ color: style.couleur }} />
        <span style={{ ...T.smallStrong, color: C.text, flex: 1 }}>
          Litige
        </span>
        {meta ? (
          <Badge tone={meta.tone}>{meta.label}</Badge>
        ) : (
          <Badge tone="neutral">Après intervention</Badge>
        )}
      </div>

      {statut && (
        <>
          <div style={{ ...T.caption, color: C.textSoft, marginTop: 7 }}>
            Motif : {libelleMotifLitige(demande.litigeMotif)}
          </div>
          {demande.litigeDetails && (
            <p style={{ ...T.caption, color: C.muted, margin: "5px 0 0" }}>
              « {demande.litigeDetails} »
            </p>
          )}
          <div style={{ ...T.caption, color: C.faint, marginTop: 5 }}>
            Ouvert par {demande.litigeOuvertParName || "un membre"}
            {demande.litigeAt ? ` · ${timeAgo(demande.litigeAt)}` : ""}
          </div>
          {actif && (
            <div
              style={{
                ...T.caption,
                color: C.danger,
                marginTop: 6,
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Lock size={11} /> Photos avant / après gelées jusqu'à la
              décision.
            </div>
          )}
          {statut !== "ouvert" && demande.litigeDecision && (
            <div
              style={{
                marginTop: 8,
                paddingTop: 7,
                borderTop: `1px solid ${C.border}`,
              }}
            >
              <div
                style={{
                  ...T.caption,
                  color: statut === "en_examen" ? C.accent : C.success,
                }}
              >
                {statut === "en_examen" ? "Message du responsable" : "Décision"}
                {demande.litigeDecideParName
                  ? ` de ${demande.litigeDecideParName}`
                  : ""}
                {demande.litigeDecideAt
                  ? ` · ${timeAgo(demande.litigeDecideAt)}`
                  : ""}
              </div>
              <p style={{ ...T.caption, color: C.textSoft, margin: "4px 0 0" }}>
                {demande.litigeDecision}
              </p>
            </div>
          )}
        </>
      )}

      {!statut && possible && onOuvrir && (
        <Button
          variant="outline"
          size="sm"
          full
          icon={<Scale size={13} />}
          onClick={() => onOuvrir(demande)}
          style={{ marginTop: 9 }}
        >
          Ouvrir un litige
        </Button>
      )}

      {statut && actif && onDecider && (
        <Button
          variant="secondary"
          size="sm"
          full
          icon={<Scale size={13} />}
          onClick={() => onDecider(demande)}
          style={{ marginTop: 9 }}
        >
          Instruire le litige
        </Button>
      )}

      {statut && !actif && possible && onOuvrir && (
        <Button
          variant="ghost"
          size="sm"
          full
          onClick={() => onOuvrir(demande)}
          style={{ marginTop: 4 }}
        >
          Rouvrir un litige
        </Button>
      )}
    </div>
  );
}

// Fil de discussion rattaché à une demande : il reste consultable avec le
// dossier (devis, étapes, photos, litige) même après la clôture.
export function DiscussionDemandeSheet({
  demande,
  messages = [],
  profil,
  texte = "",
  onTexte,
  onEnvoyer,
  envoi = false,
  onClose,
}) {
  const finRef = useRef(null);
  const liste = Array.isArray(messages) ? messages : [];

  useEffect(() => {
    if (finRef.current) finRef.current.scrollIntoView({ block: "end" });
  }, [liste.length]);

  if (!demande) return null;
  const type = TYPES_DEMANDE[demande.type] || TYPES_DEMANDE.depannage;
  const autres = [
    demande.clientName || "Client",
    demande.assignedToName || "Électricien",
  ].filter(Boolean);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 760,
        background: C.bg,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "12px 14px",
          paddingTop: "max(12px, env(safe-area-inset-top))",
          borderBottom: `1px solid ${C.border}`,
          background: "rgba(7,11,20,0.9)",
          backdropFilter: "blur(14px)",
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...T.smallStrong, color: C.text }}>
            Discussion · {type.label}
          </div>
          <div style={{ ...T.caption, color: C.faint }}>
            {autres.join(" ↔ ")}
            {[demande.quartier, demande.ville].filter(Boolean).length
              ? ` · ${[demande.quartier, demande.ville]
                  .filter(Boolean)
                  .join(", ")}`
              : ""}
          </div>
        </div>
        {litigeActif(demande) && <Badge tone="danger">Litige</Badge>}
        <button
          type="button"
          className="eb-btn"
          aria-label="Fermer la discussion"
          onClick={onClose}
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            background: C.surfaceAlt,
            border: `1px solid ${C.border}`,
            color: C.muted,
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
          }}
        >
          <XCircle size={17} />
        </button>
      </header>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "14px 14px 6px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {liste.length === 0 ? (
          <EmptyState
            icon={<MessageCircle size={22} />}
            title="Aucun message pour le moment"
            text="Échangez ici à propos du devis, du rendez-vous ou de l'intervention. L'historique reste lié à cette demande."
          />
        ) : (
          liste.map((m) => {
            const moi = m.from === profil?.id;
            const systeme = m.type === "systeme";
            if (systeme) {
              return (
                <div
                  key={m.id}
                  style={{
                    ...T.caption,
                    color: C.faint,
                    textAlign: "center",
                    padding: "3px 12px",
                  }}
                >
                  {m.text}
                </div>
              );
            }
            return (
              <div
                key={m.id}
                style={{
                  alignSelf: moi ? "flex-end" : "flex-start",
                  maxWidth: "84%",
                }}
              >
                {!moi && (
                  <div
                    style={{
                      ...T.caption,
                      color: C.faint,
                      marginBottom: 3,
                      marginLeft: 4,
                    }}
                  >
                    {m.fromName || "Membre"}
                    {m.fromRole === "client"
                      ? " · client"
                      : m.fromRole === "electricien"
                        ? " · électricien"
                        : ""}
                  </div>
                )}
                <div
                  style={{
                    padding: "8px 11px",
                    borderRadius: R.md,
                    background: moi ? C.accentSoft : C.surfaceAlt,
                    border: `1px solid ${
                      moi ? C.accentBorder : C.border
                    }`,
                    color: C.text,
                    ...T.small,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                  }}
                >
                  {m.text}
                </div>
                <div
                  style={{
                    ...T.caption,
                    color: C.faint,
                    marginTop: 3,
                    textAlign: moi ? "right" : "left",
                    marginRight: moi ? 4 : 0,
                    marginLeft: moi ? 0 : 4,
                  }}
                >
                  {timeAgo(m.createdAt) || "à l'instant"}
                </div>
              </div>
            );
          })
        )}
        <div ref={finRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (texte.trim() && !envoi) onEnvoyer?.();
        }}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 12px",
          paddingBottom: "max(10px, env(safe-area-inset-bottom))",
          borderTop: `1px solid ${C.border}`,
          background: C.surface,
        }}
      >
        <div style={{ flex: 1 }}>
          <Field
            placeholder="Écrire un message…"
            value={texte}
            maxLength={2000}
            onChange={(e) => onTexte?.(e.target.value)}
            inputStyle={{ height: 44 }}
          />
        </div>
        <Button
          type="submit"
          icon={<Send size={15} />}
          loading={envoi}
          disabled={!texte.trim()}
          style={{ height: 44 }}
        >
          Envoyer
        </Button>
      </form>
      <div
        style={{
          ...T.caption,
          color: C.faint,
          textAlign: "center",
          padding: "0 14px 8px",
          paddingBottom: "max(8px, env(safe-area-inset-bottom))",
        }}
      >
        Cet échange est conservé avec la demande et sert de preuve en cas de
        litige.
      </div>
    </div>
  );
}

// Ouverture d'un litige (client ou électricien attribué).
export function OuvrirLitigeSheet({ demande, onClose, onEnvoyer }) {
  const [motif, setMotif] = useState(MOTIFS_LITIGE[0].id);
  const [details, setDetails] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    setMotif(MOTIFS_LITIGE[0].id);
    setDetails("");
    setEnvoi(false);
    setErreur("");
  }, [demande?.id]);

  if (!demande) return null;

  const envoyer = async () => {
    const texte = details.trim();
    if (texte.length < 10) {
      setErreur("Décrivez le problème en quelques mots (10 caractères minimum).");
      return;
    }
    setEnvoi(true);
    setErreur("");
    const ok = await onEnvoyer?.(demande, { motif, details: texte });
    setEnvoi(false);
    if (ok !== false) onClose?.();
  };

  return (
    <Sheet open onClose={onClose}>
      <div style={{ padding: "10px 18px 18px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            marginBottom: 4,
          }}
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: C.dangerSoft,
              border: `1px solid ${C.danger}`,
              color: C.danger,
              display: "grid",
              placeItems: "center",
            }}
          >
            <Scale size={17} />
          </span>
          <div>
            <div style={{ ...T.h3, color: C.text }}>Ouvrir un litige</div>
            <div style={{ ...T.caption, color: C.faint }}>
              {demande.clientName || "Client"} ·{" "}
              {[demande.quartier, demande.ville].filter(Boolean).join(", ")}
            </div>
          </div>
        </div>
        <p style={{ ...T.small, color: C.muted, margin: "10px 0 14px" }}>
          Le devis, les étapes, les photos avant / après et cette discussion
          restent attachés au dossier. Un responsable des missions examinera le
          litige.
        </p>
        <Select
          label="Motif"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
        >
          {MOTIFS_LITIGE.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </Select>
        <TextArea
          label="Ce qui s'est passé"
          placeholder="Décrivez précisément le problème, les dates et ce qui était convenu…"
          value={details}
          maxLength={1000}
          onChange={(e) => setDetails(e.target.value)}
          style={{ marginTop: 12 }}
        />
        {erreur && (
          <div style={{ ...T.caption, color: C.danger, marginTop: 8 }}>
            {erreur}
          </div>
        )}
        <Button
          full
          size="lg"
          variant="danger"
          icon={<Scale size={16} />}
          loading={envoi}
          onClick={envoyer}
          style={{ marginTop: 10 }}
        >
          Ouvrir le litige
        </Button>
        <Button
          full
          variant="ghost"
          size="sm"
          onClick={onClose}
          style={{ marginTop: 6 }}
        >
          Annuler
        </Button>
      </div>
    </Sheet>
  );
}

// Décision du responsable sur un litige.
export function DeciderLitigeSheet({ demande, onClose, onEnvoyer }) {
  const [statut, setStatut] = useState("en_examen");
  const [decision, setDecision] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    setStatut(
      ["resolu", "rejete"].includes(demande?.litigeStatut)
        ? demande.litigeStatut
        : "en_examen"
    );
    setDecision(demande?.litigeDecision || "");
    setEnvoi(false);
    setErreur("");
  }, [demande?.id, demande?.litigeStatut]);

  if (!demande) return null;

  const envoyer = async () => {
    const texte = decision.trim();
    if (statut !== "en_examen" && texte.length < 5) {
      setErreur("Indiquez la décision rendue aux deux parties.");
      return;
    }
    setEnvoi(true);
    setErreur("");
    const ok = await onEnvoyer?.(demande, { statut, decision: texte });
    setEnvoi(false);
    if (ok !== false) onClose?.();
  };

  return (
    <Sheet open onClose={onClose}>
      <div style={{ padding: "10px 18px 18px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            marginBottom: 4,
          }}
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: C.accentSoft,
              border: `1px solid ${C.accentBorder}`,
              color: C.accent,
              display: "grid",
              placeItems: "center",
            }}
          >
            <Scale size={17} />
          </span>
          <div>
            <div style={{ ...T.h3, color: C.text }}>Instruire le litige</div>
            <div style={{ ...T.caption, color: C.faint }}>
              {demande.clientName || "Client"} ↔{" "}
              {demande.assignedToName || "Électricien"}
            </div>
          </div>
        </div>
        <div
          style={{
            marginTop: 10,
            padding: 10,
            borderRadius: R.md,
            background: C.surfaceAlt,
            border: `1px solid ${C.border}`,
          }}
        >
          <div style={{ ...T.caption, color: C.muted }}>
            Motif : {libelleMotifLitige(demande.litigeMotif)}
          </div>
          {demande.litigeDetails && (
            <p style={{ ...T.caption, color: C.textSoft, margin: "4px 0 0" }}>
              « {demande.litigeDetails} »
            </p>
          )}
        </div>
        <Select
          label="Décision"
          value={statut}
          onChange={(e) => setStatut(e.target.value)}
          style={{ marginTop: 12 }}
        >
          <option value="en_examen">Prendre en charge (en examen)</option>
          <option value="resolu">Litige résolu</option>
          <option value="rejete">Litige rejeté</option>
        </Select>
        <TextArea
          label="Message aux deux parties"
          placeholder="Expliquez la décision, les pièces examinées et la suite éventuelle…"
          value={decision}
          maxLength={1000}
          onChange={(e) => setDecision(e.target.value)}
          style={{ marginTop: 12 }}
        />
        {erreur && (
          <div style={{ ...T.caption, color: C.danger, marginTop: 8 }}>
            {erreur}
          </div>
        )}
        <Button
          full
          size="lg"
          icon={<Scale size={16} />}
          loading={envoi}
          onClick={envoyer}
          style={{ marginTop: 10 }}
        >
          Enregistrer la décision
        </Button>
        <Button
          full
          variant="ghost"
          size="sm"
          onClick={onClose}
          style={{ marginTop: 6 }}
        >
          Annuler
        </Button>
      </div>
    </Sheet>
  );
}

// Discussions rattachées aux demandes, affichées en tête de la messagerie
// pour retrouver les échanges et les litiges en cours.
export function DiscussionsDemandes({ demandes = [], profil, onOpen }) {
  const items = demandes
    .filter(
      (d) =>
        (d.clientId === profil?.id || d.assignedTo === profil?.id) &&
        (d.messagesCount > 0 || d.litigeStatut)
    )
    .sort((a, b) => {
      const date = (d) => {
        const valeur = d.messagesLastAt || d.litigeAt || d.updatedAt;
        if (valeur?.seconds) return valeur.seconds * 1000;
        return new Date(valeur || 0).getTime() || 0;
      };
      return date(b) - date(a);
    })
    .slice(0, 20);

  if (items.length === 0) return null;

  return (
    <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
      <SectionTitle
        action={<Badge tone="neutral">{items.length}</Badge>}
      >
        Discussions de demandes
      </SectionTitle>
      {items.map((d) => {
        const autre =
          d.clientId === profil?.id
            ? d.assignedToName || "Électricien"
            : d.clientName || "Client";
        const nonLu = d.messagesUnread?.[profil?.id] || 0;
        return (
          <Card key={d.id} style={{ padding: 12, marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Avatar name={autre} size={38} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span style={{ ...T.smallStrong, color: C.text, flex: 1 }}>
                    {autre}
                  </span>
                  {nonLu > 0 && <Badge tone="accent">{nonLu}</Badge>}
                  {litigeActif(d) && <Badge tone="danger">Litige</Badge>}
                </div>
                <div style={{ ...T.caption, color: C.faint, marginTop: 2 }}>
                  {TYPES_DEMANDE[d.type]?.label || "Demande"} ·{" "}
                  {[d.quartier, d.ville].filter(Boolean).join(", ") ||
                    "Lieu non précisé"}
                  {d.messagesLastAt
                    ? ` · ${timeAgo(d.messagesLastAt)}`
                    : ""}
                </div>
              </div>
              <ChevronRight size={16} style={{ color: C.faint }} />
            </div>
            <Button
              variant="secondary"
              size="sm"
              full
              icon={<MessageCircle size={14} />}
              onClick={() => onOpen?.(d)}
              style={{ marginTop: 9 }}
            >
              Ouvrir la discussion
            </Button>
          </Card>
        );
      })}
    </div>
  );
}

// Vignettes des photos jointes à une demande (3 au maximum).
function PhotosDemande({ photos }) {
  const liste = (photos || []).filter(Boolean).slice(0, 3);
  if (liste.length === 0) return null;
  return (
    <div style={{ display: "flex", gap: 6, margin: "0 0 9px" }}>
      {liste.map((url, i) => (
        <a
          key={`${url}-${i}`}
          href={url}
          target="_blank"
          rel="noreferrer"
          style={{ flex: 1, display: "block" }}
        >
          <img
            src={url}
            alt={`Photo ${i + 1} de la demande`}
            loading="lazy"
            style={{
              width: "100%",
              height: 74,
              objectFit: "cover",
              borderRadius: R.sm,
              border: `1px solid ${C.border}`,
              display: "block",
            }}
          />
        </a>
      ))}
    </div>
  );
}

export function ElectricienCard({ electricien, profil, onOpenProfile, onMessage }) {
  const distance = distanceKm(positionDe(profil), positionDe(electricien));
  const enLigne = estEnLigne(electricien);
  const dispo = disponiblePourIntervention(electricien);
  return (
    <Card style={{ padding: 12, marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
        <div style={{ position: "relative", flexShrink: 0 }}>
          <Avatar name={electricien.name} size={44} />
          <span
            style={{
              position: "absolute",
              right: -1,
              bottom: -1,
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: enLigne ? C.success : C.faint,
              border: `2px solid ${C.surface}`,
            }}
          />
        </div>
        <button
          onClick={() => onOpenProfile?.(electricien)}
          className="eb-btn"
          style={{
            flex: 1,
            minWidth: 0,
            background: "transparent",
            border: "none",
            padding: 0,
            textAlign: "left",
            cursor: "pointer",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              ...T.bodyStrong,
              color: C.text,
            }}
          >
            <span
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {electricien.name}
            </span>
            {electricien.verified && (
              <BadgeCheck size={14} style={{ color: C.success, flexShrink: 0 }} />
            )}
          </span>
          <span
            style={{
              display: "block",
              ...T.caption,
              color: C.muted,
              marginTop: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {[electricien.specialite || "Électricité générale", electricien.ville]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <span style={{ display: "flex", gap: 5, marginTop: 5, flexWrap: "wrap" }}>
            <Badge tone={enLigne ? "success" : "neutral"}>
              {enLigne ? "En ligne" : "Hors ligne"}
            </Badge>
            {dispo && <Badge tone="accent">Disponible</Badge>}
            {distance != null && (
              <Badge tone="info">{formatDistance(distance)}</Badge>
            )}
          </span>
        </button>
        {onMessage && (
          <button
            onClick={() => onMessage(electricien)}
            className="eb-btn"
            aria-label={`Écrire à ${electricien.name}`}
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: C.accentSoft,
              border: `1px solid ${C.accentBorder}`,
              color: C.accent,
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <MessageCircle size={16} />
          </button>
        )}
      </div>
    </Card>
  );
}

/* ================================================================== */
/* Accueil client                                                      */
/* ================================================================== */

export function ClientHome({
  profil,
  electriciens,
  demandes,
  onDemander,
  onOpenProfile,
  onMessage,
  onOpenMap,
  onOpenDemandes,
}) {
  const proches = trierProches(electriciens, profil);
  const disponibles = proches.filter((e) => e._disponible);
  const actives = demandes.filter(
    (d) => d.statut === "ouverte" || d.statut === "acceptee"
  );

  return (
    <div className="eb-fade" style={{ padding: "14px 14px 0" }}>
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
        <div style={{ ...T.overline, color: C.accent }}>Espace client</div>
        <h1 style={{ ...T.h1, margin: "6px 0 5px" }}>
          Bonjour {(profil.name || "").split(" ")[0] || "à vous"}
        </h1>
        <p style={{ ...T.small, color: C.muted, margin: 0, maxWidth: 340 }}>
          Un dépannage ou une installation ? Décrivez votre besoin, l'app vous
          propose des électriciens compétents et disponibles près de vous.
        </p>
        <div style={{ display: "flex", gap: 20, marginTop: 14 }}>
          <div>
            <div style={{ ...T.h2, color: C.success, lineHeight: 1.1 }}>
              {disponibles.length}
            </div>
            <div style={{ ...T.caption, color: C.faint }}>Disponibles</div>
          </div>
          <div>
            <div style={{ ...T.h2, color: C.accent, lineHeight: 1.1 }}>
              {proches.length}
            </div>
            <div style={{ ...T.caption, color: C.faint }}>Électriciens</div>
          </div>
          <div>
            <div style={{ ...T.h2, color: C.info, lineHeight: 1.1 }}>
              {actives.length}
            </div>
            <div style={{ ...T.caption, color: C.faint }}>En cours</div>
          </div>
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {[
          {
            type: "depannage",
            icon: Zap,
            couleur: C.danger,
            titre: "Dépannage",
            texte: "Panne, court-circuit",
          },
          {
            type: "installation",
            icon: Wrench,
            couleur: C.info,
            titre: "Installation",
            texte: "Tableau, solaire, prises",
          },
        ].map(({ type, icon: Icon, couleur, titre, texte }) => (
          <button
            key={type}
            onClick={() => onDemander(type)}
            className="eb-btn"
            style={{
              textAlign: "left",
              padding: 15,
              borderRadius: R.lg,
              background: C.surface,
              border: `1px solid ${C.border}`,
              cursor: "pointer",
            }}
          >
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                display: "grid",
                placeItems: "center",
                background: `${couleur}18`,
                border: `1px solid ${couleur}44`,
                color: couleur,
                marginBottom: 10,
              }}
            >
              <Icon size={20} />
            </span>
            <span style={{ display: "block", ...T.bodyStrong, color: C.text }}>
              {titre}
            </span>
            <span style={{ display: "block", ...T.caption, color: C.muted, marginTop: 2 }}>
              {texte}
            </span>
          </button>
        ))}
      </div>

      {actives.length > 0 && (
        <Card
          hover
          onClick={onOpenDemandes}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 11,
            padding: 13,
            marginTop: 12,
            cursor: "pointer",
            background: C.accentSoft,
            border: `1px solid ${C.accentBorder}`,
          }}
        >
          <span style={{ color: C.accent, display: "grid", placeItems: "center" }}>
            <Clock size={19} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...T.smallStrong, color: C.text }}>
              {actives.length} demande{actives.length > 1 ? "s" : ""} en cours
            </div>
            <div style={{ ...T.caption, color: C.muted }}>
              {actives[0].statut === "acceptee"
                ? `${actives[0].assignedToName || "Un électricien"} a accepté votre demande.`
                : "En attente d'un électricien disponible."}
            </div>
          </div>
          <ChevronRight size={17} style={{ color: C.faint }} />
        </Card>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          margin: "20px 0 10px",
        }}
      >
        <span style={{ ...T.overline, color: C.muted }}>
          Près de chez vous
        </span>
        <button
          onClick={onOpenMap}
          className="eb-btn"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            background: "transparent",
            border: "none",
            color: C.accent,
            ...T.caption,
            fontWeight: 700,
            cursor: "pointer",
            padding: 0,
          }}
        >
          Voir la carte <ArrowRight size={13} />
        </button>
      </div>

      {proches.length === 0 ? (
        <EmptyState
          icon={<Users size={22} />}
          title="Aucun électricien inscrit"
          text="Les membres validés apparaîtront ici dès leur inscription."
        />
      ) : (
        <>
          <div className="eb-responsive-grid">
          {proches.slice(0, 4).map((e) => (
            <ElectricienCard
              key={e.id || e.uid}
              electricien={e}
              profil={profil}
              onOpenProfile={onOpenProfile}
              onMessage={onMessage}
            />
          ))}
          </div>
          {proches.length > 4 && (
            <Button
              variant="outline"
              full
              icon={<Users size={15} />}
              onClick={onOpenMap}
              style={{ marginTop: 4 }}
            >
              Voir les {proches.length} électriciens
            </Button>
          )}
        </>
      )}
    </div>
  );
}

/* ================================================================== */
/* Formulaire de demande                                               */
/* ================================================================== */

const FORM_VIDE = {
  description: "",
  ville: "",
  quartier: "",
  phone: "",
  budget: "",
  photos: [],
  position: null,
};

export function DemandeSheet({
  open,
  onClose,
  profil,
  initialType = "depannage",
  onSubmit,
  uploadPhoto,
}) {
  const [type, setType] = useState(initialType);
  const [form, setForm] = useState(FORM_VIDE);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [geo, setGeo] = useState("");
  const [rechercheGeo, setRechercheGeo] = useState(false);
  const [photoEnvoi, setPhotoEnvoi] = useState(false);
  const [photoErreur, setPhotoErreur] = useState("");

  useEffect(() => {
    if (!open) return;
    setType(initialType);
    setForm({
      ...FORM_VIDE,
      ville: profil?.ville || "",
      phone: profil?.phone || "",
    });
    setErreur("");
    setGeo("");
    setEnvoi(false);
    setPhotoEnvoi(false);
    setPhotoErreur("");
  }, [open, initialType, profil?.ville, profil?.phone]);

  const ajouterPhotos = async (e) => {
    const fichiers = Array.from(e.target.files || []);
    if (e.target) e.target.value = "";
    if (fichiers.length === 0 || !uploadPhoto) return;
    if (form.photos.length + fichiers.length > 3) {
      setPhotoErreur("Maximum 3 photos par demande.");
      return;
    }
    setPhotoEnvoi(true);
    setPhotoErreur("");
    try {
      for (const fichier of fichiers) {
        const url = await uploadPhoto(fichier);
        setForm((f) =>
          f.photos.length >= 3 ? f : { ...f, photos: [...f.photos, url] }
        );
      }
    } catch {
      setPhotoErreur("Envoi de la photo impossible. Réessayez.");
    } finally {
      setPhotoEnvoi(false);
    }
  };

  const retirerPhoto = (index) => {
    setForm((f) => ({ ...f, photos: f.photos.filter((_, i) => i !== index) }));
  };

  const localiser = () => {
    if (!navigator.geolocation) {
      setGeo("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    setRechercheGeo(true);
    setGeo("Recherche de votre position…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          position: {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          },
        }));
        setGeo("Position ajoutée : les électriciens les plus proches seront proposés.");
        setRechercheGeo(false);
      },
      () => {
        setGeo("Position indisponible. La ville suffit pour être mis en relation.");
        setRechercheGeo(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const envoyer = async () => {
    if (!form.description.trim()) {
      setErreur("Décrivez brièvement le problème ou le projet.");
      return;
    }
    if (!form.ville.trim()) {
      setErreur("Indiquez votre ville.");
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      await onSubmit({
        type,
        description: form.description.trim(),
        ville: form.ville.trim(),
        quartier: form.quartier.trim(),
        phone: form.phone.trim(),
        budget: Number(String(form.budget).replace(/\D/g, "")) || 0,
        photos: form.photos,
        position: form.position,
      });
      onClose();
    } catch (e) {
      setErreur("Envoi impossible. Vérifiez la connexion et réessayez.");
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose}>
      <div style={{ padding: "6px 20px 20px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div>
            <div style={{ ...T.overline, color: C.accent, marginBottom: 2 }}>
              Nouvelle demande
            </div>
            <h2 style={{ ...T.h1, margin: 0, fontSize: 21 }}>
              Comment pouvons-nous aider ?
            </h2>
          </div>
          <button
            onClick={onClose}
            className="eb-btn"
            aria-label="Fermer"
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: C.surfaceAlt,
              border: `1px solid ${C.border}`,
              color: C.textSoft,
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <XCircle size={17} />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
          {Object.entries(TYPES_DEMANDE).map(([id, t]) => {
            const actif = type === id;
            const couleur = id === "depannage" ? C.danger : C.info;
            return (
              <button
                key={id}
                onClick={() => setType(id)}
                className="eb-btn"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "11px 12px",
                  borderRadius: R.md,
                  background: actif ? `${couleur}18` : C.bg,
                  border: `1px solid ${actif ? `${couleur}88` : C.border}`,
                  color: actif ? couleur : C.muted,
                  font: "700 12.5px 'Inter',sans-serif",
                  cursor: "pointer",
                }}
              >
                <IconeType type={id} size={17} />
                {t.label}
              </button>
            );
          })}
        </div>

        <div style={{ ...T.caption, color: C.muted, marginBottom: 10 }}>
          {TYPES_DEMANDE[type].description}
        </div>

        <TextArea
          label="Décrivez le besoin"
          placeholder={
            type === "depannage"
              ? "Ex. Plus de courant dans le salon depuis ce matin…"
              : "Ex. Installer un tableau et 8 prises dans une maison neuve…"
          }
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          inputStyle={{ minHeight: 92 }}
        />

        {uploadPhoto && (
          <div style={{ marginTop: 12 }}>
            <div
              style={{
                ...T.label,
                color: C.muted,
                marginBottom: 7,
              }}
            >
              Photos (facultatif, 3 max)
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {form.photos.map((url, i) => (
                <div
                  key={`${url}-${i}`}
                  style={{ position: "relative", width: 78, height: 78 }}
                >
                  <img
                    src={url}
                    alt={`Photo ${i + 1} de la demande`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: R.md,
                      border: `1px solid ${C.border}`,
                      display: "block",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => retirerPhoto(i)}
                    aria-label="Retirer la photo"
                    className="eb-btn"
                    style={{
                      position: "absolute",
                      top: -6,
                      right: -6,
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      background: C.surface,
                      border: `1px solid ${C.border}`,
                      color: C.danger,
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    <XCircle size={15} />
                  </button>
                </div>
              ))}
              {form.photos.length < 3 && (
                <label
                  className="eb-btn"
                  style={{
                    width: 78,
                    height: 78,
                    borderRadius: R.md,
                    border: `1px dashed ${C.borderStrong}`,
                    background: C.bg,
                    color: photoEnvoi ? C.accent : C.faint,
                    display: "grid",
                    placeItems: "center",
                    gap: 3,
                    cursor: photoEnvoi ? "wait" : "pointer",
                    textAlign: "center",
                    ...T.caption,
                    fontSize: 10,
                  }}
                >
                  {photoEnvoi ? (
                    <Loader2 size={18} className="eb-spin" />
                  ) : (
                    <ImagePlus size={18} />
                  )}
                  {photoEnvoi ? "Envoi…" : "Ajouter"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={photoEnvoi}
                    onChange={ajouterPhotos}
                    style={{ display: "none" }}
                  />
                </label>
              )}
            </div>
            <div style={{ ...T.caption, color: C.faint, marginTop: 6 }}>
              Une photo du tableau, du compteur ou de la prise aide
              l'électricien à préparer son intervention.
            </div>
            {photoErreur && (
              <div style={{ ...T.caption, color: C.danger, marginTop: 4 }}>
                {photoErreur}
              </div>
            )}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
          <Select
            label="Ville"
            icon={<MapPin size={15} />}
            placeholder="Choisir…"
            value={form.ville}
            onChange={(e) => setForm({ ...form, ville: e.target.value })}
            selectStyle={{ height: 44 }}
          >
            {VILLES_NOMS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>
          <Field
            label="Quartier"
            placeholder="Ex. Tanghin"
            value={form.quartier}
            onChange={(e) => setForm({ ...form, quartier: e.target.value })}
            inputStyle={{ height: 44 }}
          />
        </div>

        <Field
          label="Téléphone (pour être rappelé)"
          icon={<Phone size={15} />}
          type="tel"
          placeholder="+226 70 00 00 00"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          style={{ marginTop: 12 }}
          inputStyle={{ height: 44 }}
        />

        <Field
          label="Budget indicatif (FCFA, facultatif)"
          type="number"
          inputMode="numeric"
          min="0"
          max="10000000"
          step="500"
          placeholder="Ex. 15000"
          value={form.budget}
          onChange={(e) => setForm({ ...form, budget: e.target.value })}
          hint="Aide les électriciens à proposer un prix adapté."
          style={{ marginTop: 12 }}
          inputStyle={{ height: 44 }}
        />

        <button
          onClick={localiser}
          disabled={rechercheGeo}
          className="eb-btn"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 7,
            width: "100%",
            marginTop: 12,
            padding: "10px 12px",
            borderRadius: R.md,
            background: form.position ? C.successSoft : C.bg,
            border: `1px solid ${form.position ? "rgba(34,197,94,0.4)" : C.border}`,
            color: form.position ? C.success : C.muted,
            ...T.caption,
            fontWeight: 700,
            cursor: rechercheGeo ? "wait" : "pointer",
          }}
        >
          <Navigation size={15} />
          {form.position ? "Position enregistrée" : "Utiliser ma position actuelle"}
        </button>
        {geo && (
          <div style={{ ...T.caption, color: C.faint, marginTop: 6 }}>{geo}</div>
        )}

        {erreur && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              ...T.caption,
              color: C.danger,
              marginTop: 10,
            }}
          >
            <CircleAlert size={14} /> {erreur}
          </div>
        )}

        <Button
          full
          size="lg"
          loading={envoi}
          icon={<Zap size={16} />}
          onClick={envoyer}
          style={{ marginTop: 16 }}
        >
          Envoyer ma demande
        </Button>
        <div style={{ ...T.caption, color: C.faint, textAlign: "center", marginTop: 8 }}>
          Les électriciens disponibles dans votre ville verront votre demande.
        </div>
      </div>
    </Sheet>
  );
}

/* ================================================================== */
/* Demandes du client                                                  */
/* ================================================================== */

export function DemandesClient({
  demandes,
  profil,
  onCancel,
  onTerminer,
  onNoter,
  onMessage,
  onOpenProfile,
  onSignaler,
  onAccepterDevis,
  onRefuserDevis,
  onOuvrirDiscussion,
  onOuvrirLitige,
  onNew,
}) {
  return (
    <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
      <SectionTitle
        action={
          <Badge tone="neutral">
            {demandes.length} demande{demandes.length > 1 ? "s" : ""}
          </Badge>
        }
      >
        Mes demandes
      </SectionTitle>

      <Button
        full
        icon={<Zap size={16} />}
        onClick={onNew}
        style={{ marginBottom: 14 }}
      >
        Nouvelle demande
      </Button>

      {demandes.length === 0 ? (
        <EmptyState
          icon={<Wrench size={22} />}
          title="Aucune demande pour le moment"
          text="Décrivez un dépannage ou une installation : les électriciens disponibles vous répondront."
        />
      ) : (
        <div className="eb-responsive-grid">
        {demandes.map((d) => {
          const electricien = d.assignedTo
            ? {
                id: d.assignedTo,
                name: d.assignedToName || "Électricien",
                ville: d.assignedToVille || "",
                specialite: "",
              }
            : null;
          const type = TYPES_DEMANDE[d.type] || TYPES_DEMANDE.depannage;
          return (
            <Card key={d.id} style={{ padding: 14, marginBottom: 10 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9,
                      background:
                        d.type === "depannage" ? C.dangerSoft : C.infoSoft,
                      color: d.type === "depannage" ? C.danger : C.info,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    <IconeType type={d.type} size={15} />
                  </span>
                  <div>
                    <div style={{ ...T.smallStrong, color: C.text }}>
                      {type.label}
                    </div>
                    <div style={{ ...T.caption, color: C.faint }}>
                      {timeAgo(d.createdAt) || "à l'instant"}
                    </div>
                  </div>
                </div>
                <BadgeStatut statut={d.statut} />
              </div>

              <p style={{ ...T.small, color: C.textSoft, margin: "0 0 7px" }}>
                {d.description}
              </p>
              <PhotosDemande photos={d.photos} />
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6,
                  ...T.caption,
                  color: C.faint,
                }}
              >
                <MapPin size={12} />
                {[d.quartier, d.ville].filter(Boolean).join(", ")}
                {formatFCFA(d.budget) && (
                  <Badge tone="neutral" style={{ marginLeft: "auto" }}>
                    {formatFCFA(d.budget)}
                  </Badge>
                )}
              </div>

              {d.statut !== "annulee" && (
                <>
                  <SuiviEtapes demande={d} />
                  <DevisClient
                    demande={d}
                    onAccepter={onAccepterDevis}
                    onRefuser={onRefuserDevis}
                  />
                  <PhotosAvantApres demande={d} />
                </>
              )}

              <LitigeBloc
                demande={d}
                onOuvrir={onOuvrirLitige}
              />

              {onSignaler && d.statut !== "annulee" && (
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <LienSignaler
                    onClick={() =>
                      onSignaler({
                        type: "demande",
                        id: d.id,
                        nom: `${type.label} · ${(d.description || "").slice(
                          0,
                          45
                        )}`,
                        auteur: d.assignedTo || d.clientId || "",
                      })
                    }
                  />
                </div>
              )}

              {electricien && d.statut !== "annulee" && (
                <div
                  style={{
                    marginTop: 10,
                    padding: "9px 10px",
                    borderRadius: R.md,
                    background: C.bg,
                    border: `1px solid ${C.border}`,
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                  }}
                >
                  <Avatar name={electricien.name} size={34} />
                  <button
                    onClick={() => onOpenProfile?.(electricien)}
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
                    <span style={{ display: "block", ...T.smallStrong, color: C.text }}>
                      {electricien.name}
                    </span>
                    <span style={{ display: "block", ...T.caption, color: C.success }}>
                      A accepté votre demande
                    </span>
                  </button>
                  <button
                    onClick={() =>
                      onOuvrirDiscussion
                        ? onOuvrirDiscussion(d)
                        : onMessage?.(electricien)
                    }
                    className="eb-btn"
                    aria-label="Discuter de cette demande"
                    title="Discuter de cette demande"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      background: C.accentSoft,
                      border: `1px solid ${C.accentBorder}`,
                      color: C.accent,
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                    }}
                  >
                    <MessageCircle size={15} />
                  </button>
                </div>
              )}

              {electricien && d.statut !== "annulee" && onOuvrirDiscussion && (
                <Button
                  variant="secondary"
                  size="sm"
                  full
                  icon={<MessageCircle size={14} />}
                  onClick={() => onOuvrirDiscussion(d)}
                  style={{ marginTop: 8 }}
                >
                  Discuter de cette demande
                </Button>
              )}

              {d.statut === "ouverte" && (
                <div style={{ display: "flex", gap: 8, marginTop: 11 }}>
                  <Button
                    variant="danger"
                    size="sm"
                    full
                    icon={<XCircle size={14} />}
                    onClick={() => onCancel?.(d)}
                  >
                    Annuler
                  </Button>
                </div>
              )}
              {d.statut === "acceptee" && (
                <div style={{ display: "flex", gap: 8, marginTop: 11 }}>
                  <Button
                    variant="success"
                    size="sm"
                    full
                    icon={<CheckCircle2 size={14} />}
                    onClick={() => onTerminer?.(d)}
                  >
                    Marquer comme résolue
                  </Button>
                </div>
              )}
              {d.statut === "terminee" &&
                electricien &&
                !d.avisClient && (
                  <div style={{ display: "flex", gap: 8, marginTop: 11 }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      full
                      icon={<Star size={14} />}
                      onClick={() => onNoter?.(d)}
                    >
                      Noter l'électricien
                    </Button>
                  </div>
                )}
            </Card>
          );
        })}
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* Interventions de l'électricien                                      */
/* ================================================================== */

export function InterventionsElectricien({
  demandes,
  profil,
  onAccepter,
  onTerminer,
  onMessage,
  onSignaler,
  onProposerDevis,
  onEtape,
  onAjouterPhotos,
  onRetirerPhoto,
  onOuvrirDiscussion,
  onOuvrirLitige,
  uploadPhoto,
}) {
  const [devisPour, setDevisPour] = useState(null);
  const ouvertes = trierDemandes(
    demandes.filter((d) => d.statut === "ouverte"),
    profil
  );
  const mesInterventions = demandes.filter(
    (d) => d.assignedTo === profil.id && d.statut === "acceptee"
  );
  // Les dossiers clôturés restent accessibles : discussion, photos et litige
  // demeurent attachés à l'intervention.
  const dossiersClotures = demandes
    .filter(
      (d) =>
        d.assignedTo === profil.id &&
        ["terminee", "annulee"].includes(d.statut)
    )
    .sort((a, b) => {
      const ta = a.updatedAt?.seconds
        ? a.updatedAt.seconds * 1000
        : new Date(a.updatedAt || 0).getTime();
      const tb = b.updatedAt?.seconds
        ? b.updatedAt.seconds * 1000
        : new Date(b.updatedAt || 0).getTime();
      return (tb || 0) - (ta || 0);
    })
    .slice(0, 12);

  return (
    <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
      <SectionTitle
        action={<Badge tone={ouvertes.length ? "accent" : "neutral"}>{ouvertes.length}</Badge>}
      >
        Demandes proches
      </SectionTitle>

      {ouvertes.length === 0 ? (
        <Card
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            padding: 14,
            marginBottom: 18,
            background: "transparent",
            borderStyle: "dashed",
          }}
        >
          <Clock size={16} style={{ color: C.faint }} />
          <span style={{ ...T.caption, color: C.faint }}>
            Aucune demande ouverte pour le moment. Restez disponible !
          </span>
        </Card>
      ) : (
        <div className="eb-responsive-grid">
        {ouvertes.map((d) => {
          const distance = distanceKm(positionDe(profil), positionDe({ ...d, id: d.id }));
          return (
            <Card key={d.id} style={{ padding: 14, marginBottom: 10 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 7,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9,
                      background:
                        d.type === "depannage" ? C.dangerSoft : C.infoSoft,
                      color: d.type === "depannage" ? C.danger : C.info,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    <IconeType type={d.type} size={15} />
                  </span>
                  <div>
                    <div style={{ ...T.smallStrong, color: C.text }}>
                      {TYPES_DEMANDE[d.type]?.label || "Demande"}
                    </div>
                    <div style={{ ...T.caption, color: C.faint }}>
                      {timeAgo(d.createdAt) || "à l'instant"}
                    </div>
                  </div>
                </div>
                {distance != null && (
                  <Badge tone="info">{formatDistance(distance)}</Badge>
                )}
              </div>
              <p style={{ ...T.small, color: C.textSoft, margin: "0 0 7px" }}>
                {d.description}
              </p>
              <PhotosDemande photos={d.photos} />
              <div style={{ ...T.caption, color: C.faint, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <MapPin size={12} />
                {[d.quartier, d.ville].filter(Boolean).join(", ")}
                {formatFCFA(d.budget) && (
                  <Badge tone="neutral" style={{ marginLeft: "auto" }}>
                    {formatFCFA(d.budget)}
                  </Badge>
                )}
              </div>
              {onSignaler && (
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <LienSignaler
                    onClick={() =>
                      onSignaler({
                        type: "demande",
                        id: d.id,
                        nom: `${TYPES_DEMANDE[d.type]?.label || "Demande"} · ${(
                          d.description || ""
                        ).slice(0, 45)}`,
                        auteur: d.clientId || "",
                      })
                    }
                  />
                </div>
              )}
              <Button
                variant="success"
                size="sm"
                full
                icon={<CheckCircle2 size={14} />}
                onClick={() => onAccepter?.(d)}
                style={{ marginTop: 10 }}
              >
                Accepter l'intervention
              </Button>
            </Card>
          );
        })}
        </div>
      )}

      <SectionTitle
        action={<Badge tone="neutral">{mesInterventions.length}</Badge>}
        style={{ marginTop: 20 }}
      >
        Mes interventions
      </SectionTitle>

      {mesInterventions.length === 0 ? (
        <EmptyState
          icon={<Wrench size={22} />}
          title="Aucune intervention en cours"
          text="Acceptez une demande pour la retrouver ici."
        />
      ) : (
        <div className="eb-responsive-grid">
        {mesInterventions.map((d) => {
          const etape = d.etape || "acceptee";
          const devisEnAttente = d.devisStatut === "propose";
          const travauxBloques =
            devisEnAttente || d.devisStatut === "refuse";
          const preuvesGelees = litigeActif(d);
          const action =
            etape === "acceptee"
              ? { next: "en_route", label: "Je pars", icon: <Navigation size={14} /> }
              : etape === "en_route"
                ? {
                    next: "sur_place",
                    label: "Je suis sur place",
                    icon: <MapPin size={14} />,
                  }
                : {
                    next: "terminee",
                    label: "Terminer",
                    icon: <CheckCircle2 size={14} />,
                  };
          const badgeEtape =
            ETAPES_SUIVI.find((e) => e.id === etape) || ETAPES_SUIVI[0];
          return (
            <Card key={d.id} style={{ padding: 14, marginBottom: 10 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <Avatar name={d.clientName || "Client"} size={36} />
                  <div>
                    <div style={{ ...T.smallStrong, color: C.text }}>
                      {d.clientName || "Client"}
                    </div>
                    <div style={{ ...T.caption, color: C.faint }}>
                      {[d.quartier, d.ville].filter(Boolean).join(", ")}
                    </div>
                  </div>
                </div>
                <Badge tone={etape === "sur_place" ? "success" : "info"}>
                  {badgeEtape.label}
                </Badge>
              </div>
              <p style={{ ...T.small, color: C.textSoft, margin: "0 0 8px" }}>
                {d.description}
              </p>
              <PhotosDemande photos={d.photos} />
              <SuiviEtapes demande={d} />
              {formatFCFA(d.budget) && (
                <Badge tone="neutral" style={{ margin: "8px 0" }}>
                  Budget client : {formatFCFA(d.budget)}
                </Badge>
              )}
              {d.clientPhone && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <a
                    href={`tel:${d.clientPhone}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      ...T.caption,
                      color: C.success,
                      textDecoration: "none",
                    }}
                  >
                    <Phone size={13} /> {d.clientPhone}
                  </a>
                  {lienWhatsApp(
                    d.clientPhone,
                    `Bonjour ${d.clientName || ""}, je suis votre électricien ElecBurkina pour votre demande.`
                  ) && (
                    <a
                      href={lienWhatsApp(
                        d.clientPhone,
                        `Bonjour ${d.clientName || ""}, je suis votre électricien ElecBurkina pour votre demande.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        ...T.caption,
                        color: C.success,
                        textDecoration: "none",
                        fontWeight: 700,
                      }}
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </a>
                  )}
                </div>
              )}

              {/* Devis avant travaux */}
              {d.devisStatut ? (
                <div
                  style={{
                    marginTop: 4,
                    padding: 10,
                    borderRadius: R.md,
                    background:
                      d.devisStatut === "accepte"
                        ? C.successSoft
                        : d.devisStatut === "propose"
                          ? C.accentSoft
                          : C.surfaceAlt,
                    border: `1px solid ${
                      d.devisStatut === "accepte"
                        ? C.success
                        : d.devisStatut === "propose"
                          ? C.accentBorder
                          : C.border
                    }`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <FileText size={13} style={{ color: C.muted }} />
                    <span style={{ flex: 1, ...T.smallStrong, color: C.text }}>
                      {d.devisStatut === "propose"
                        ? "Devis envoyé — en attente du client"
                        : d.devisStatut === "accepte"
                          ? "Devis accepté"
                          : "Devis refusé"}
                    </span>
                    {formatFCFA(d.devisMontant) && (
                      <Badge
                        tone={
                          d.devisStatut === "accepte"
                            ? "success"
                            : d.devisStatut === "propose"
                              ? "accent"
                              : "neutral"
                        }
                      >
                        {formatFCFA(d.devisMontant)}
                      </Badge>
                    )}
                  </div>
                  {d.devisTexte && (
                    <p style={{ ...T.caption, color: C.textSoft, margin: "6px 0 0" }}>
                      {d.devisTexte}
                    </p>
                  )}
                  {d.devisStatut === "refuse" && (
                    <Button
                      variant="outline"
                      size="sm"
                      full
                      icon={<FileText size={13} />}
                      onClick={() => setDevisPour(d)}
                      style={{ marginTop: 8 }}
                    >
                      Proposer un nouveau devis
                    </Button>
                  )}
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  full
                  icon={<FileText size={14} />}
                  onClick={() => setDevisPour(d)}
                  style={{ marginTop: 4 }}
                >
                  Proposer un devis
                </Button>
              )}

              {/* Photos avant / après (gelées pendant un litige) */}
              <PhotosSuivi
                titre="Photos avant"
                photos={d.photosAvant}
                uploadPhoto={preuvesGelees ? undefined : uploadPhoto}
                onAjouter={
                  preuvesGelees
                    ? undefined
                    : (fichiers) =>
                        onAjouterPhotos?.(d, "photosAvant", fichiers)
                }
                onRetirer={
                  preuvesGelees
                    ? undefined
                    : (url) => onRetirerPhoto?.(d, "photosAvant", url)
                }
              />
              <PhotosSuivi
                titre="Photos après"
                photos={d.photosApres}
                uploadPhoto={preuvesGelees ? undefined : uploadPhoto}
                onAjouter={
                  preuvesGelees
                    ? undefined
                    : (fichiers) =>
                        onAjouterPhotos?.(d, "photosApres", fichiers)
                }
                onRetirer={
                  preuvesGelees
                    ? undefined
                    : (url) => onRetirerPhoto?.(d, "photosApres", url)
                }
              />

              <LitigeBloc
                demande={d}
                onOuvrir={onOuvrirLitige}
              />

              {travauxBloques && (
                <div
                  style={{
                    ...T.caption,
                    color: devisEnAttente ? C.accent : C.danger,
                    margin: "9px 0 0",
                  }}
                >
                  {devisEnAttente
                    ? "En attente de la réponse du client au devis avant de partir."
                    : "Devis refusé : proposez un nouveau montant avant de partir."}
                </div>
              )}
              {etape === "sur_place" &&
                (d.photosApres || []).length === 0 && (
                  <div
                    style={{
                      ...T.caption,
                      color: C.faint,
                      margin: "9px 0 0",
                    }}
                  >
                    Ajoutez si possible une photo « après » avant de clôturer.
                  </div>
                )}

              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <Button
                  variant="secondary"
                  size="sm"
                  full
                  icon={<MessageCircle size={14} />}
                  onClick={() =>
                    onOuvrirDiscussion
                      ? onOuvrirDiscussion(d)
                      : onMessage?.({
                          id: d.clientId,
                          name: d.clientName || "Client",
                        })
                  }
                >
                  Discussion
                </Button>
                <Button
                  variant="success"
                  size="sm"
                  full
                  icon={action.icon}
                  disabled={travauxBloques}
                  onClick={() =>
                    action.next === "terminee"
                      ? onTerminer?.(d)
                      : onEtape?.(d, action.next)
                  }
                >
                  {action.label}
                </Button>
              </div>
              {etape !== "sur_place" && (
                <Button
                  variant="ghost"
                  size="sm"
                  full
                  disabled={travauxBloques}
                  onClick={() => onTerminer?.(d)}
                  style={{ marginTop: 4 }}
                >
                  Clôturer directement
                </Button>
              )}
            </Card>
          );
        })}
        </div>
      )}
      {dossiersClotures.length > 0 && (
        <>
          <SectionTitle
            action={<Badge tone="neutral">{dossiersClotures.length}</Badge>}
            style={{ marginTop: 20 }}
          >
            Dossiers clôturés
          </SectionTitle>
          <div className="eb-responsive-grid">
          {dossiersClotures.map((d) => (
            <Card key={d.id} style={{ padding: 13, marginBottom: 9 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  marginBottom: 6,
                }}
              >
                <Avatar name={d.clientName || "Client"} size={32} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ ...T.smallStrong, color: C.text }}>
                    {d.clientName || "Client"}
                  </div>
                  <div style={{ ...T.caption, color: C.faint }}>
                    {[d.quartier, d.ville].filter(Boolean).join(", ")}
                    {d.updatedAt ? ` · ${timeAgo(d.updatedAt)}` : ""}
                  </div>
                </div>
                <Badge tone={d.statut === "terminee" ? "success" : "neutral"}>
                  {d.statut === "terminee" ? "Terminée" : "Annulée"}
                </Badge>
              </div>
              <LitigeBloc demande={d} onOuvrir={onOuvrirLitige} />
              {onOuvrirDiscussion && (
                <Button
                  variant="secondary"
                  size="sm"
                  full
                  icon={<MessageCircle size={14} />}
                  onClick={() => onOuvrirDiscussion(d)}
                  style={{ marginTop: 8 }}
                >
                  Discussion et preuves
                </Button>
              )}
            </Card>
          ))}
          </div>
        </>
      )}

      <DevisSheet
        demande={devisPour}
        onClose={() => setDevisPour(null)}
        onEnvoyer={onProposerDevis}
      />
    </div>
  );
}

function trierDemandes(demandes, profil) {
  const moi = positionDe(profil);
  return [...demandes]
    .map((d) => ({
      ...d,
      _distance: distanceKm(moi, positionDe({ ...d, id: d.id })),
    }))
    .sort((a, b) => {
      const memeVilleA =
        (a.ville || "").trim().toLowerCase() ===
        (profil?.ville || "").trim().toLowerCase()
          ? 0
          : 1;
      const memeVilleB =
        (b.ville || "").trim().toLowerCase() ===
        (profil?.ville || "").trim().toLowerCase()
          ? 0
          : 1;
      if (memeVilleA !== memeVilleB) return memeVilleA - memeVilleB;
      if (a._distance != null && b._distance != null) {
        return a._distance - b._distance;
      }
      return 0;
    });
}
