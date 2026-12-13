import {
  Activity,
  Radio,
  Users,
  Zap,
  Wrench,
  Sun,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  TrendingUp,
  Phone,
  UserRound,
} from "lucide-react";
import { C, T, timeAgo } from "../theme";
import { Avatar, Badge, Button, Card, EmptyState, SectionTitle } from "../ui";
import CarteElectriciens from "./Carte";
import {
  STATUTS_DEMANDE,
  TYPES_DEMANDE,
  estEnLigne,
  disponiblePourIntervention,
  jourISO,
  toDateSafe,
} from "./helpers";

function CarteMetrique({ icon: Icon, valeur, label, couleur, sous }) {
  return (
    <Card style={{ padding: 13 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 7,
        }}
      >
        <span style={{ ...T.display, fontSize: 25, color: couleur }}>{valeur}</span>
        <span
          style={{
            width: 29,
            height: 29,
            borderRadius: 9,
            background: `${couleur}18`,
            border: `1px solid ${couleur}33`,
            display: "grid",
            placeItems: "center",
            color: couleur,
          }}
        >
          <Icon size={15} />
        </span>
      </div>
      <div style={{ ...T.caption, color: C.muted }}>{label}</div>
      {sous && (
        <div style={{ ...T.caption, color: C.faint, marginTop: 2 }}>{sous}</div>
      )}
    </Card>
  );
}

function BadgeStatut({ statut }) {
  const s = STATUTS_DEMANDE[statut] || STATUTS_DEMANDE.ouverte;
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/* ------------------------------------------------------------------ */
/* Statistiques de visites                                            */
/* ------------------------------------------------------------------ */

function serieVisites(visites = [], nbJours = 7) {
  const parDate = new Map(visites.map((v) => [v.date, v]));
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  const jours = [];
  for (let i = nbJours - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const iso = jourISO(d);
    const doc = parDate.get(iso) || {};
    jours.push({
      iso,
      date: d,
      count: doc.count || 0,
      visiteurs: doc.visiteurs || {},
    });
  }
  const total = jours.reduce((n, j) => n + j.count, 0);
  const uniques = new Set();
  jours.forEach((j) => Object.keys(j.visiteurs).forEach((uid) => uniques.add(uid)));
  return {
    jours,
    total,
    uniques: uniques.size,
    aujourdhui: jours[jours.length - 1]?.count || 0,
  };
}

function GraphiqueVisites({ serie }) {
  const { jours, total, uniques, aujourdhui } = serie;
  const max = Math.max(1, ...jours.map((j) => j.count));

  return (
    <Card style={{ padding: 14, marginBottom: 18 }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div>
          <div style={{ ...T.overline, color: C.muted }}>
            Ouvertures de l'application
          </div>
          <div style={{ ...T.caption, color: C.faint, marginTop: 2 }}>
            7 derniers jours
          </div>
        </div>
        <Badge tone="accent" icon={<Activity size={11} />}>
          {aujourdhui} aujourd'hui
        </Badge>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 7,
          height: 128,
          marginBottom: 8,
        }}
      >
        {jours.map((j, i) => {
          const dernier = i === jours.length - 1;
          const h = Math.max(5, Math.round((j.count / max) * 100));
          return (
            <div
              key={j.iso}
              style={{
                flex: 1,
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                alignItems: "center",
                gap: 3,
              }}
              title={`${j.count} visite${j.count > 1 ? "s" : ""} · ${j.iso}`}
            >
              <span style={{ ...T.caption, color: C.faint, fontSize: 9.5 }}>
                {j.count || ""}
              </span>
              <div
                style={{
                  width: "100%",
                  height: `${h}%`,
                  minHeight: 5,
                  borderRadius: "6px 6px 3px 3px",
                  background: dernier
                    ? "linear-gradient(180deg, #fbbf24, #f59e0b)"
                    : "linear-gradient(180deg, #4f8ef7, #2563eb)",
                  boxShadow: dernier
                    ? "0 0 16px -4px rgba(245,158,11,0.7)"
                    : "none",
                }}
              />
              <span
                style={{
                  ...T.caption,
                  color: dernier ? C.accent : C.faint,
                  fontSize: 9.5,
                  textTransform: "capitalize",
                }}
              >
                {j.date.toLocaleDateString("fr-FR", { weekday: "short" })}
              </span>
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          paddingTop: 11,
          borderTop: `1px solid ${C.border}`,
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ ...T.display, fontSize: 19, color: C.text }}>{total}</div>
          <div style={{ ...T.caption, color: C.faint }}>visites (7 j)</div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ ...T.display, fontSize: 19, color: C.text }}>{uniques}</div>
          <div style={{ ...T.caption, color: C.faint }}>membres uniques</div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ ...T.display, fontSize: 19, color: C.success }}>
            {jours.filter((j) => j.count > 0).length}
          </div>
          <div style={{ ...T.caption, color: C.faint }}>jours actifs</div>
        </div>
      </div>
    </Card>
  );
}

export default function DashboardPilotage({
  users = [],
  demandes = [],
  posts = [],
  visites = [],
  onOpenProfile,
  onAnnulerDemande,
  onTerminerDemande,
}) {
  const electriciens = users.filter((u) => u.approved && u.role !== "client");
  const clients = users.filter((u) => u.approved && u.role === "client");
  const enLigne = electriciens.filter((u) => estEnLigne(u));
  const disponibles = enLigne.filter((u) => disponiblePourIntervention(u));
  const ouvertes = demandes.filter((d) => d.statut === "ouverte");
  const acceptees = demandes.filter((d) => d.statut === "acceptee");
  const terminees = demandes.filter((d) => d.statut === "terminee");
  const dimzagre = users
    .filter((u) => (u.dimzagreUses || 0) > 0)
    .sort((a, b) => (b.dimzagreUses || 0) - (a.dimzagreUses || 0));

  const serie = serieVisites(visites);

  const maintenant = Date.now();
  const sansReponse = ouvertes.filter((d) => {
    const t = toDateSafe(d.createdAt);
    return t && maintenant - t.getTime() > 30 * 60 * 1000;
  });

  const demandesTriees = [...demandes].sort((a, b) => {
    const ta = toDateSafe(a.createdAt)?.getTime() || 0;
    const tb = toDateSafe(b.createdAt)?.getTime() || 0;
    return tb - ta;
  });

  return (
    <div className="eb-fade" style={{ padding: "16px 14px 0" }}>
      <SectionTitle
        action={
          <Badge tone="success" icon={<Radio size={11} />}>
            En direct
          </Badge>
        }
      >
        Tableau de bord
      </SectionTitle>

      <div
        className="eb-metrics-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 9,
          marginBottom: 18,
        }}
      >
        <CarteMetrique
          icon={Radio}
          valeur={enLigne.length}
          label="Électriciens en ligne"
          sous={`${disponibles.length} disponibles · vus < 8 min`}
          couleur={C.success}
        />
        <CarteMetrique
          icon={UserRound}
          valeur={clients.length}
          label="Clients inscrits"
          sous="Demandeurs de service"
          couleur={C.info}
        />
        <CarteMetrique
          icon={Zap}
          valeur={ouvertes.length}
          label="Demandes ouvertes"
          sous={sansReponse.length ? `${sansReponse.length} > 30 min` : "À traiter"}
          couleur={C.accent}
        />
        <CarteMetrique
          icon={Wrench}
          valeur={acceptees.length}
          label="Interventions en cours"
          sous={`${terminees.length} terminées`}
          couleur={C.danger}
        />
        <CarteMetrique
          icon={Sun}
          valeur={dimzagre.length}
          label="Utilisateurs DimZagre"
          sous="Outil de dimensionnement"
          couleur="#facc15"
        />
        <CarteMetrique
          icon={Users}
          valeur={electriciens.length}
          label="Électriciens validés"
          sous={`${posts.length} publications`}
          couleur={C.muted}
        />
        <CarteMetrique
          icon={Activity}
          valeur={serie.aujourdhui}
          label="Visites aujourd'hui"
          sous={`${serie.total} sur 7 jours`}
          couleur={C.info}
        />
        <CarteMetrique
          icon={TrendingUp}
          valeur={serie.uniques}
          label="Visiteurs uniques"
          sous="7 derniers jours"
          couleur={C.success}
        />
      </div>

      <GraphiqueVisites serie={serie} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 10,
        }}
      >
        <span style={{ ...T.overline, color: C.muted }}>
          Électriciens en ligne (moins de 8 min)
        </span>
        <Badge tone={enLigne.length ? "success" : "neutral"}>
          {enLigne.length}
        </Badge>
      </div>

      {enLigne.length === 0 ? (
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
          <Radio size={16} style={{ color: C.faint }} />
          <span style={{ ...T.caption, color: C.faint }}>
            Personne en ligne pour le moment.
          </span>
        </Card>
      ) : (
        enLigne.map((u) => (
          <Card key={u.id} style={{ padding: 12, marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ position: "relative", flexShrink: 0 }}>
                <Avatar name={u.name} size={38} />
                <span
                  style={{
                    position: "absolute",
                    right: -1,
                    bottom: -1,
                    width: 11,
                    height: 11,
                    borderRadius: "50%",
                    background: C.success,
                    border: `2px solid ${C.surface}`,
                  }}
                />
              </div>
              <button
                onClick={() => onOpenProfile?.(u)}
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
                <span style={{ ...T.smallStrong, color: C.text }}>{u.name}</span>
                <span style={{ display: "block", ...T.caption, color: C.faint }}>
                  {[u.ville, u.specialite].filter(Boolean).join(" · ")}
                </span>
                <span style={{ display: "block", ...T.caption, color: C.faint }}>
                  Vu {timeAgo(u.lastSeen) || "à l'instant"}
                </span>
              </button>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
                {disponiblePourIntervention(u) && (
                  <Badge tone="success">Dispo</Badge>
                )}
                {u.verified && (
                  <Badge tone="accent" icon={<BadgeCheck size={10} />}>
                    Vérifié
                  </Badge>
                )}
              </div>
            </div>
          </Card>
        ))
      )}

      {enLigne.filter((u) => u.position || u.ville).length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ ...T.overline, color: C.muted, marginBottom: 8 }}>
            Carte des électriciens en ligne
          </div>
          <CarteElectriciens
            profil={null}
            electriciens={enLigne}
            onOpenProfile={onOpenProfile}
            hauteur={240}
          />
        </div>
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
          Utilisation de DimZagre
        </span>
        <Badge tone="accent">{dimzagre.length}</Badge>
      </div>

      {dimzagre.length === 0 ? (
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
          <Sun size={16} style={{ color: C.faint }} />
          <span style={{ ...T.caption, color: C.faint }}>
            Aucun électricien n'a encore ouvert l'outil de dimensionnement.
          </span>
        </Card>
      ) : (
        <Card style={{ padding: 6, marginBottom: 18 }}>
          {dimzagre.map((u, i) => (
            <button
              key={u.id}
              onClick={() => onOpenProfile?.(u)}
              className="eb-btn"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "9px 8px",
                background: "transparent",
                border: "none",
                borderTop: i === 0 ? "none" : `1px solid ${C.border}`,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span
                style={{
                  width: 23,
                  height: 23,
                  borderRadius: 7,
                  background: C.accentSoft,
                  border: `1px solid ${C.accentBorder}`,
                  color: C.accent,
                  display: "grid",
                  placeItems: "center",
                  ...T.caption,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </span>
              <Avatar name={u.name} size={30} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", ...T.smallStrong, color: C.text }}>
                  {u.name}
                </span>
                <span style={{ display: "block", ...T.caption, color: C.faint }}>
                  {u.dimzagreUses || 0} utilisation
                  {(u.dimzagreUses || 0) > 1 ? "s" : ""} ·{" "}
                  {timeAgo(u.dimzagreLastUsed) || "récemment"}
                </span>
              </span>
              <TrendingUp size={14} style={{ color: C.success }} />
            </button>
          ))}
        </Card>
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
          Demandes récentes
        </span>
        <Badge tone={ouvertes.length ? "accent" : "neutral"}>
          {demandes.length}
        </Badge>
      </div>

      {demandesTriees.length === 0 ? (
        <EmptyState
          icon={<Activity size={22} />}
          title="Aucune demande"
          text="Les demandes de dépannage et d'installation apparaîtront ici."
        />
      ) : (
        demandesTriees.slice(0, 12).map((d) => (
          <Card key={d.id} style={{ padding: 13, marginBottom: 9 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background:
                      d.type === "depannage" ? C.dangerSoft : C.infoSoft,
                    color: d.type === "depannage" ? C.danger : C.info,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  {d.type === "depannage" ? <Zap size={14} /> : <Wrench size={14} />}
                </span>
                <div>
                  <div style={{ ...T.smallStrong, color: C.text }}>
                    {TYPES_DEMANDE[d.type]?.label || "Demande"}
                  </div>
                  <div style={{ ...T.caption, color: C.faint }}>
                    {timeAgo(d.createdAt) || "à l'instant"} ·{" "}
                    {[d.quartier, d.ville].filter(Boolean).join(", ")}
                  </div>
                </div>
              </div>
              <BadgeStatut statut={d.statut} />
            </div>
            <div style={{ ...T.caption, color: C.textSoft, marginBottom: 6 }}>
              {d.description}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                ...T.caption,
                color: C.faint,
              }}
            >
              <span>{d.clientName || "Client"}</span>
              {d.clientPhone && (
                <a
                  href={`tel:${d.clientPhone}`}
                  style={{ color: C.success, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 3 }}
                >
                  <Phone size={11} /> {d.clientPhone}
                </a>
              )}
              {d.assignedToName && <span>→ {d.assignedToName}</span>}
            </div>
            {(d.statut === "ouverte" || d.statut === "acceptee") && (
              <div style={{ display: "flex", gap: 8, marginTop: 9 }}>
                {d.statut === "ouverte" && onAnnulerDemande && (
                  <Button
                    variant="danger"
                    size="sm"
                    full
                    icon={<XCircle size={13} />}
                    onClick={() => onAnnulerDemande(d)}
                  >
                    Annuler
                  </Button>
                )}
                {d.statut === "acceptee" && onTerminerDemande && (
                  <Button
                    variant="success"
                    size="sm"
                    full
                    icon={<CheckCircle2 size={13} />}
                    onClick={() => onTerminerDemande(d)}
                  >
                    Clôturer
                  </Button>
                )}
              </div>
            )}
          </Card>
        ))
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          margin: "20px 0 10px",
        }}
      >
        <span style={{ ...T.overline, color: C.muted }}>Clients récents</span>
        <Badge tone="neutral">{clients.length}</Badge>
      </div>

      {clients.length === 0 ? (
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
          <Users size={16} style={{ color: C.faint }} />
          <span style={{ ...T.caption, color: C.faint }}>
            Aucun client inscrit pour le moment.
          </span>
        </Card>
      ) : (
        clients
          .slice()
          .sort((a, b) => {
            const ta = toDateSafe(a.createdAt)?.getTime() || 0;
            const tb = toDateSafe(b.createdAt)?.getTime() || 0;
            return tb - ta;
          })
          .slice(0, 8)
          .map((u) => (
            <Card key={u.id} style={{ padding: 11, marginBottom: 7 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Avatar name={u.name} size={34} />
                <button
                  onClick={() => onOpenProfile?.(u)}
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
                  <span style={{ ...T.smallStrong, color: C.text }}>{u.name}</span>
                  <span style={{ display: "block", ...T.caption, color: C.faint }}>
                    {[u.ville, u.phone].filter(Boolean).join(" · ") || "Client"}
                  </span>
                </button>
                <Badge tone="info">Client</Badge>
              </div>
            </Card>
          ))
      )}
    </div>
  );
}
