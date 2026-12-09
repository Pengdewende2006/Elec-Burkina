import { useEffect, useMemo, useState } from "react";
import {
  MessageCircle,
  Plus,
  Search,
  MapPin,
  ChevronRight,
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
  Sheet,
} from "../ui";
import { estEnLigne, normaliserVille } from "./helpers";

/* ================================================================== */
/* Liste des conversations                                            */
/* ================================================================== */

export function ListeConversations({
  conversations = [],
  profil,
  onOpen,
  onNouveau,
  onOpenProfile,
}) {
  const nonLues = conversations.reduce(
    (total, c) => total + (c.unread?.[profil?.id] || 0),
    0
  );

  return (
    <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
      <SectionTitle
        action={
          <Button
            size="sm"
            icon={<Plus size={15} />}
            onClick={onNouveau}
          >
            Nouveau
          </Button>
        }
      >
        Messages
      </SectionTitle>

      {nonLues > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 12px",
            marginBottom: 12,
            borderRadius: R.md,
            background: C.accentSoft,
            border: `1px solid ${C.accentBorder}`,
            ...T.caption,
            color: C.accent,
          }}
        >
          <MessageCircle size={14} />
          {nonLues} message{nonLues > 1 ? "s" : ""} non lu{nonLues > 1 ? "s" : ""}
        </div>
      )}

      {conversations.length === 0 ? (
        <EmptyState
          icon={<MessageCircle size={22} />}
          title="Aucune conversation"
          text="Votre messagerie est vide. Lancez une discussion avec un électricien ou un membre du réseau."
          action={
            <Button icon={<Plus size={15} />} onClick={onNouveau}>
              Nouveau message
            </Button>
          }
        />
      ) : (
        conversations.map((c) => {
          const autreId = (c.participants || []).find(
            (id) => id !== profil?.id
          );
          const nom = c.names?.[autreId] || "Membre";
          const nb = c.unread?.[profil?.id] || 0;
          const apercu = String(c.lastMessage || "").replace(/\s+/g, " ");
          return (
            <Card
              key={c.id}
              hover
              style={{ padding: 12, marginBottom: 8 }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                <Avatar
                  name={nom}
                  size={46}
                  onClick={() => onOpenProfile?.({ id: autreId, name: nom })}
                />
                <button
                  onClick={() => onOpen(c)}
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
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        ...T.bodyStrong,
                        color: C.text,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {nom}
                    </span>
                    <span style={{ ...T.caption, color: C.faint, flexShrink: 0 }}>
                      {timeAgo(c.lastAt)}
                    </span>
                  </span>
                  <span
                    style={{
                      display: "block",
                      ...T.caption,
                      color: nb ? C.textSoft : C.muted,
                      fontWeight: nb ? 600 : 400,
                      marginTop: 2,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {c.lastSender === profil?.id ? "Vous : " : ""}
                    {apercu || "Nouvelle conversation"}
                  </span>
                </button>
                {nb > 0 ? (
                  <Badge tone="accent">{nb}</Badge>
                ) : (
                  <ChevronRight size={16} style={{ color: C.faint }} />
                )}
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}

/* ================================================================== */
/* Nouveau message : contacts classés par ville                       */
/* ================================================================== */

export function NouveauMessageSheet({
  open,
  onClose,
  contacts = [],
  profil,
  onSelect,
}) {
  const [recherche, setRecherche] = useState("");

  useEffect(() => {
    if (open) setRecherche("");
  }, [open]);

  const groupes = useMemo(() => {
    const q = normaliserVille(recherche);
    const filtres = contacts.filter((c) => {
      if (!q) return true;
      return normaliserVille(
        [c.name, c.ville, c.specialite].filter(Boolean).join(" ")
      ).includes(q);
    });
    const parVille = new Map();
    filtres.forEach((c) => {
      const ville = (c.ville || "").trim() || "Autres villes";
      if (!parVille.has(ville)) parVille.set(ville, []);
      parVille.get(ville).push(c);
    });
    const maVille = normaliserVille(profil?.ville);
    return Array.from(parVille.entries())
      .sort(([a], [b]) => {
        const da = normaliserVille(a) === maVille ? 0 : 1;
        const db = normaliserVille(b) === maVille ? 0 : 1;
        if (da !== db) return da - db;
        if (a === "Autres villes") return 1;
        if (b === "Autres villes") return -1;
        return a.localeCompare(b, "fr");
      })
      .map(([ville, liste]) => [
        ville,
        [...liste].sort((a, b) => {
          const ea = estEnLigne(a);
          const eb = estEnLigne(b);
          if (ea !== eb) return ea ? -1 : 1;
          if (!!a.verified !== !!b.verified) return a.verified ? -1 : 1;
          return (a.name || "").localeCompare(b.name || "", "fr");
        }),
      ]);
  }, [contacts, recherche, profil?.ville]);

  return (
    <Sheet open={open} onClose={onClose}>
      <div style={{ padding: "4px 16px 16px" }}>
        <SectionTitle
          action={<Badge tone="neutral">{contacts.length}</Badge>}
        >
          Nouveau message
        </SectionTitle>

        <Field
          icon={<Search size={16} />}
          placeholder="Rechercher un nom, une ville…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          style={{ marginBottom: 14 }}
          inputStyle={{ height: 42 }}
        />

        {groupes.length === 0 ? (
          <EmptyState
            icon={<Search size={22} />}
            title="Aucun contact"
            text="Aucun membre ne correspond à cette recherche."
          />
        ) : (
          groupes.map(([ville, liste]) => (
            <div key={ville} style={{ marginBottom: 16 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 7,
                  ...T.overline,
                  color: C.muted,
                }}
              >
                <MapPin size={12} />
                {ville}
                <Badge tone="neutral">{liste.length}</Badge>
              </div>
              {liste.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onSelect(c)}
                  className="eb-btn"
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "9px 10px",
                    marginBottom: 6,
                    borderRadius: R.md,
                    background: C.bg,
                    border: `1px solid ${C.border}`,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <div style={{ position: "relative", flexShrink: 0 }}>
                    <Avatar name={c.name} size={38} />
                    <span
                      style={{
                        position: "absolute",
                        right: -1,
                        bottom: -1,
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: estEnLigne(c) ? C.success : C.faint,
                        border: `2px solid ${C.bg}`,
                      }}
                    />
                  </div>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        ...T.smallStrong,
                        color: C.text,
                      }}
                    >
                      {c.name}
                      {c.verified && (
                        <Badge tone="success">Vérifié</Badge>
                      )}
                    </span>
                    <span
                      style={{
                        display: "block",
                        ...T.caption,
                        color: C.faint,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {c.specialite || "Électricien"}
                      {estEnLigne(c) ? " · en ligne" : ""}
                    </span>
                  </span>
                  <MessageCircle size={16} style={{ color: C.accent }} />
                </button>
              ))}
            </div>
          ))
        )}
      </div>
    </Sheet>
  );
}
