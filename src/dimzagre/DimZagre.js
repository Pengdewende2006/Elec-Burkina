import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Sun,
  Zap,
  Battery,
  BatteryCharging,
  Plug,
  Plus,
  Trash2,
  Download,
  Upload,
  Printer,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertTriangle,
  Info,
  FileText,
  Wrench,
  Calculator,
  Package,
  FolderOpen,
  Copy,
  Pencil,
  X,
} from "lucide-react";
import { C, T, R, SHADOW, FONT_DISPLAY, FONT_BODY, timeAgo } from "../theme";
import { Button, IconButton, Card, EmptyState, Toast, Sheet } from "../ui";
import {
  CATALOGUE_PANNEAUX,
  CATALOGUE_BATTERIES,
  ENSOLEILLEMENT_PRESETS,
  SCENARIOS,
  PROFONDEUR_DECHARGE,
  calculerDimensionnement,
  calculerCable,
  lignesDevis,
  totauxDevis,
  etatParDefaut,
  normaliserEtat,
  chargerProjets,
  sauvegarderProjets,
  creerProjet,
  nomProjet,
  formatNombre,
  formatMontant,
} from "./modele";
import "./dimzagre.css";

/* ================================================================== */
/* Styles partagés                                                     */
/* ================================================================== */

const inputBase = {
  width: "100%",
  height: 42,
  background: C.bg,
  border: `1px solid ${C.border}`,
  borderRadius: R.sm,
  padding: "0 11px",
  color: C.text,
  fontFamily: FONT_BODY,
  fontSize: 14,
  outline: "none",
};

const labelStyle = {
  ...T.label,
  color: C.muted,
  display: "block",
  marginBottom: 6,
};

const hintStyle = {
  ...T.caption,
  color: C.faint,
  display: "block",
  marginTop: 5,
};

const microLabel = {
  ...T.caption,
  color: C.faint,
  display: "block",
  marginBottom: 4,
  fontWeight: 600,
};

/* ================================================================== */
/* Petits composants de formulaire                                     */
/* ================================================================== */

function DzText({ label, value, onValue, placeholder, hint, type = "text", style }) {
  return (
    <label style={{ display: "block", minWidth: 0, ...style }}>
      {label && <span style={labelStyle}>{label}</span>}
      <input
        className="eb-input"
        type={type}
        value={value || ""}
        placeholder={placeholder}
        onChange={(e) => onValue(e.target.value)}
        style={inputBase}
      />
      {hint && <span style={hintStyle}>{hint}</span>}
    </label>
  );
}

function DzNumber({
  label,
  value,
  onValue,
  suffix,
  hint,
  min,
  max,
  step = 1,
  placeholder = "0",
  style,
}) {
  return (
    <label style={{ display: "block", minWidth: 0, ...style }}>
      {label && <span style={labelStyle}>{label}</span>}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          className="eb-input"
          type="number"
          inputMode="decimal"
          value={value === 0 || value === "" || value == null ? "" : value}
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onValue(e.target.value === "" ? "" : Number(e.target.value))}
          style={inputBase}
        />
        {suffix && (
          <span style={{ ...T.caption, color: C.faint, flexShrink: 0 }}>{suffix}</span>
        )}
      </div>
      {hint && <span style={hintStyle}>{hint}</span>}
    </label>
  );
}

function DzSelect({ label, value, onValue, children, hint, style }) {
  return (
    <label style={{ display: "block", minWidth: 0, ...style }}>
      {label && <span style={labelStyle}>{label}</span>}
      <select
        className="eb-input"
        value={value}
        onChange={(e) => onValue(e.target.value)}
        style={{ ...inputBase, appearance: "auto" }}
      >
        {children}
      </select>
      {hint && <span style={hintStyle}>{hint}</span>}
    </label>
  );
}

function Segmented({ options, value, onChange }) {
  return (
    <div
      style={{
        display: "flex",
        gap: 4,
        background: C.bg,
        border: `1px solid ${C.border}`,
        borderRadius: R.md,
        padding: 4,
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className="eb-btn"
            style={{
              flex: 1,
              minWidth: 0,
              height: 34,
              border: "none",
              borderRadius: R.sm,
              background: active ? C.accentSoft : "transparent",
              color: active ? C.accent : C.muted,
              fontFamily: FONT_BODY,
              fontSize: 12.5,
              fontWeight: active ? 700 : 600,
              cursor: "pointer",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Chip({ children, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="eb-btn"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "6px 11px",
        borderRadius: R.pill,
        background: active ? C.accentSoft : C.bg,
        border: `1px solid ${active ? C.accentBorder : C.border}`,
        color: active ? C.accent : C.textSoft,
        fontFamily: FONT_BODY,
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

function Bloc({ title, icon, action, children, style }) {
  return (
    <Card style={{ padding: 14, marginBottom: 12, ...style }}>
      {(title || action) && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          {icon && <span style={{ color: C.accent, display: "flex" }}>{icon}</span>}
          {title && <div style={{ ...T.h3, flex: 1, minWidth: 0 }}>{title}</div>}
          {action}
        </div>
      )}
      {children}
    </Card>
  );
}

function Avertissement({ tone = "info", children }) {
  const tones = {
    info: { bg: C.infoSoft, fg: C.info, bd: "rgba(79,142,247,0.3)" },
    success: { bg: C.successSoft, fg: C.success, bd: "rgba(34,197,94,0.3)" },
    warning: { bg: C.accentSoft, fg: C.accent, bd: C.accentBorder },
    danger: { bg: C.dangerSoft, fg: C.danger, bd: "rgba(240,82,82,0.3)" },
  };
  const t = tones[tone] || tones.info;
  const Icon =
    tone === "danger" || tone === "warning"
      ? AlertTriangle
      : tone === "success"
      ? Check
      : Info;
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        alignItems: "flex-start",
        background: t.bg,
        border: `1px solid ${t.bd}`,
        color: t.fg,
        borderRadius: R.sm,
        padding: "9px 11px",
        marginBottom: 8,
        ...T.small,
      }}
    >
      <Icon size={15} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>{children}</span>
    </div>
  );
}

function CarteResultat({ label, valeur, unite, detail, accent }) {
  return (
    <div
      style={{
        background: accent ? C.accentSoft : C.bg,
        border: `1px solid ${accent ? C.accentBorder : C.border}`,
        borderRadius: R.md,
        padding: "11px 12px",
        minWidth: 0,
      }}
    >
      <div style={{ ...T.caption, color: accent ? C.accent : C.muted, fontWeight: 700 }}>
        {label}
      </div>
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: C.text,
          marginTop: 2,
          lineHeight: 1.15,
        }}
      >
        {valeur}
        {unite ? (
          <span
            style={{
              fontFamily: FONT_BODY,
              fontSize: 12,
              fontWeight: 600,
              color: C.muted,
              marginLeft: 4,
            }}
          >
            {unite}
          </span>
        ) : null}
      </div>
      {detail && (
        <div style={{ ...T.caption, color: C.faint, marginTop: 4 }}>{detail}</div>
      )}
    </div>
  );
}

function TitreEtape({ numero, titre, sousTitre }) {
  return (
    <div style={{ margin: "6px 0 12px" }}>
      <div style={{ ...T.overline, color: C.accent }}>Étape {numero} sur 4</div>
      <h1 style={{ ...T.h1, margin: "4px 0 4px" }}>{titre}</h1>
      {sousTitre && (
        <p style={{ ...T.small, color: C.muted, margin: 0 }}>{sousTitre}</p>
      )}
    </div>
  );
}

function NavEtape({ onPrecedent, onSuivant, labelSuivant }) {
  return (
    <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
      {onPrecedent && (
        <Button
          variant="secondary"
          onClick={onPrecedent}
          icon={<ChevronLeft size={17} />}
          style={{ flex: 1 }}
        >
          Retour
        </Button>
      )}
      {onSuivant && (
        <Button onClick={onSuivant} style={{ flex: 1.5 }}>
          {labelSuivant || "Continuer"}
          <ChevronRight size={17} />
        </Button>
      )}
    </div>
  );
}

/* ================================================================== */
/* Rail d'étapes                                                       */
/* ================================================================== */

const ETAPES = [
  { n: 1, label: "Besoins" },
  { n: 2, label: "Site & stockage" },
  { n: 3, label: "Résultats" },
  { n: 4, label: "Devis" },
];

function RailEtapes({ etape, onAller }) {
  return (
    <nav aria-label="Étapes du dimensionnement" style={{ display: "flex", gap: 6 }}>
      {ETAPES.map((e) => {
        const active = etape === e.n;
        const done = etape > e.n;
        return (
          <button
            key={e.n}
            type="button"
            onClick={() => onAller(e.n)}
            className="eb-btn"
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 5,
              padding: "8px 4px",
              border: `1px solid ${
                active
                  ? C.accentBorder
                  : done
                  ? "rgba(34,197,94,0.35)"
                  : C.border
              }`,
              borderRadius: R.md,
              background: active ? C.accentSoft : C.surface,
              cursor: "pointer",
            }}
          >
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                background: done ? C.successSoft : active ? C.accent : "transparent",
                border: done || active ? "none" : `1px solid ${C.borderStrong}`,
                color: done ? C.success : active ? C.onAccent : C.muted,
                fontFamily: FONT_DISPLAY,
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              {done ? <Check size={13} strokeWidth={3} /> : e.n}
            </span>
            <span
              style={{
                fontFamily: FONT_BODY,
                fontSize: 10.5,
                fontWeight: active ? 700 : 600,
                color: active ? C.text : done ? C.textSoft : C.muted,
                lineHeight: 1.15,
                textAlign: "center",
              }}
            >
              {e.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

/* ================================================================== */
/* Schéma de l'installation                                            */
/* ================================================================== */

function Schema({ r }) {
  const actif = r.energieJour > 0;
  const noeuds = [
    {
      icon: Sun,
      label: "Soleil",
      valeur: actif ? `${r.ensoleillement} h/j` : "—",
      sous: "",
    },
    {
      icon: Zap,
      label: "Panneaux",
      valeur: actif ? `${r.nbPanneaux} ×` : "—",
      sous: actif ? `${r.panneau.wc} Wc` : "",
    },
    {
      icon: Calculator,
      label: "Régulateur",
      valeur: actif && r.regulateurChoisi ? `${r.regulateurChoisi.calibre} A` : "—",
      sous: actif ? r.typeRegulateur.toUpperCase() : "",
    },
    {
      icon: Battery,
      label: "Batteries",
      valeur: actif ? `${r.nbBatteriesTotal} ×` : "—",
      sous: actif ? `${r.capaciteInstalleeAh} Ah` : "",
    },
    {
      icon: Plug,
      label: "Onduleur",
      valeur: actif && r.onduleurChoisi ? `${r.onduleurChoisi.va} VA` : "—",
      sous: actif ? "230 V" : "",
    },
    {
      icon: BatteryCharging,
      label: "Appareils",
      valeur: actif ? `${formatNombre(r.energieJour)} Wh` : "—",
      sous: actif ? "par jour" : "",
    },
  ];

  return (
    <Card style={{ padding: "11px 11px 8px", marginBottom: 12 }}>
      <div
        style={{
          ...T.caption,
          color: C.muted,
          fontWeight: 700,
          marginBottom: 8,
          paddingLeft: 2,
        }}
      >
        Schéma de l'installation
      </div>
      <div
        className="dz-scroll-x"
        style={{
          display: "flex",
          alignItems: "stretch",
          gap: 2,
          overflowX: "auto",
          paddingBottom: 4,
        }}
      >
        {noeuds.map((n, i) => {
          const Icon = n.icon;
          return (
            <Fragment key={n.label}>
              {i > 0 && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    color: C.faint,
                    flexShrink: 0,
                  }}
                >
                  <ChevronRight size={13} />
                </div>
              )}
              <div
                style={{
                  flexShrink: 0,
                  width: 92,
                  background: actif ? C.accentSoft : C.bg,
                  border: `1px solid ${actif ? C.accentBorder : C.border}`,
                  borderRadius: R.sm,
                  padding: "8px 5px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    color: actif ? C.accent : C.faint,
                    display: "flex",
                    justifyContent: "center",
                  }}
                >
                  <Icon size={15} />
                </div>
                <div
                  style={{
                    ...T.caption,
                    color: C.muted,
                    fontWeight: 700,
                    marginTop: 3,
                  }}
                >
                  {n.label}
                </div>
                <div
                  style={{
                    fontFamily: FONT_DISPLAY,
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: C.text,
                    whiteSpace: "nowrap",
                  }}
                >
                  {n.valeur}
                </div>
                <div
                  style={{
                    ...T.caption,
                    color: C.faint,
                    fontSize: 10,
                    whiteSpace: "nowrap",
                  }}
                >
                  {n.sous || "\u00A0"}
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>
      <div
        style={{
          ...T.caption,
          color: C.faint,
          textAlign: "right",
          marginTop: 2,
          fontSize: 10,
        }}
      >
        défiler →
      </div>
    </Card>
  );
}

/* ================================================================== */
/* Répartition de l'énergie                                            */
/* ================================================================== */

function BarresEnergie({ appareils }) {
  const items = appareils
    .map((a) => ({
      id: a.id,
      nom: a.nom || "Appareil",
      energie: a.puissance * a.heures * a.quantite,
    }))
    .filter((i) => i.energie > 0)
    .sort((a, b) => b.energie - a.energie);

  if (!items.length) {
    return (
      <p style={{ ...T.small, color: C.faint, margin: 0 }}>
        Ajoute des appareils pour voir la répartition de l'énergie.
      </p>
    );
  }

  const max = items[0].energie || 1;

  return (
    <div>
      {items.map((it) => (
        <div key={it.id} style={{ marginBottom: 9 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 3,
            }}
          >
            <span
              style={{
                ...T.caption,
                color: C.textSoft,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {it.nom}
            </span>
            <span style={{ ...T.caption, color: C.muted, flexShrink: 0 }}>
              {formatNombre(it.energie)} Wh
            </span>
          </div>
          <div
            style={{
              height: 6,
              background: C.bg,
              borderRadius: R.pill,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.max(4, (it.energie / max) * 100)}%`,
                height: "100%",
                borderRadius: R.pill,
                background: `linear-gradient(90deg, ${C.accent}, #f97316)`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ================================================================== */
/* Étape 1 — Besoins                                                   */
/* ================================================================== */

function EtapeBesoins({ etat, resultats, actions, onSuivant }) {
  return (
    <>
      <TitreEtape
        numero={1}
        titre="Le projet et ses besoins"
        sousTitre="Décris le projet, puis liste les appareils à alimenter pour calculer l'énergie consommée chaque jour."
      />

      <Bloc title="Projet" icon={<FileText size={16} />}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 10,
          }}
        >
          <DzText
            label="Nom du projet"
            value={etat.projet.nom}
            onValue={(v) => actions.majProjet("nom", v)}
            placeholder="Ex. Maison Zagré, Ouagadougou"
            style={{ gridColumn: "1 / -1" }}
          />
          <DzText
            label="Client"
            value={etat.projet.client}
            onValue={(v) => actions.majProjet("client", v)}
            placeholder="Nom du client"
          />
          <DzText
            label="Lieu"
            value={etat.projet.lieu}
            onValue={(v) => actions.majProjet("lieu", v)}
            placeholder="Ville / quartier"
          />
        </div>
      </Bloc>

      <Bloc title="Démarrage rapide" icon={<Zap size={16} />}>
        <p style={{ ...T.caption, color: C.faint, margin: "0 0 9px" }}>
          Charge une liste d'appareils typique, puis modifie-la selon le projet réel.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {SCENARIOS.map((sc) => (
            <Chip key={sc.id} onClick={() => actions.chargerScenario(sc)}>
              {sc.label}
            </Chip>
          ))}
        </div>
      </Bloc>

      <Bloc
        title="Appareils à alimenter"
        icon={<Plug size={16} />}
        action={
          <span style={{ ...T.caption, color: C.muted, fontWeight: 700 }}>
            {formatNombre(resultats.energieJour)} Wh/j
          </span>
        }
      >
        {etat.appareils.length === 0 ? (
          <EmptyState
            icon={<Plug size={22} />}
            title="Aucun appareil"
            text="Ajoute les équipements à alimenter, ou choisis un scénario ci-dessus."
            action={
              <Button
                size="sm"
                icon={<Plus size={15} />}
                onClick={actions.ajouterAppareil}
              >
                Ajouter un appareil
              </Button>
            }
          />
        ) : (
          <>
            {etat.appareils.map((a, index) => {
              const energie = a.puissance * a.heures * a.quantite;
              return (
                <div
                  key={a.id}
                  style={{
                    background: C.bg,
                    border: `1px solid ${C.border}`,
                    borderRadius: R.md,
                    padding: 11,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      className="eb-input"
                      type="text"
                      value={a.nom}
                      placeholder={`Appareil ${index + 1}`}
                      onChange={(e) =>
                        actions.majAppareil(a.id, "nom", e.target.value)
                      }
                      style={{ ...inputBase, flex: 1, height: 38 }}
                    />
                    <IconButton
                      label="Supprimer cet appareil"
                      size={34}
                      onClick={() => actions.supprimerAppareil(a.id)}
                      style={{ color: C.danger }}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                      gap: 8,
                      marginTop: 8,
                    }}
                  >
                    <DzNumber
                      label="Puissance"
                      suffix="W"
                      value={a.puissance}
                      min={0}
                      step={1}
                      onValue={(v) =>
                        actions.majAppareil(
                          a.id,
                          "puissance",
                          v === "" ? 0 : Math.max(0, v)
                        )
                      }
                    />
                    <DzNumber
                      label="Heures / j"
                      suffix="h"
                      value={a.heures}
                      min={0}
                      max={24}
                      step={0.5}
                      onValue={(v) =>
                        actions.majAppareil(
                          a.id,
                          "heures",
                          v === "" ? 0 : Math.max(0, Math.min(24, v))
                        )
                      }
                    />
                    <DzNumber
                      label="Quantité"
                      suffix="×"
                      value={a.quantite}
                      min={0}
                      step={1}
                      onValue={(v) =>
                        actions.majAppareil(
                          a.id,
                          "quantite",
                          v === "" ? 0 : Math.max(0, Math.round(v))
                        )
                      }
                    />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 8,
                    }}
                  >
                    <span style={{ ...T.caption, color: C.faint }}>
                      Énergie / jour
                    </span>
                    <span
                      style={{
                        ...T.smallStrong,
                        color: energie > 0 ? C.accent : C.faint,
                      }}
                    >
                      {formatNombre(energie)} Wh
                    </span>
                  </div>
                </div>
              );
            })}

            <Button
              variant="secondary"
              size="sm"
              full
              icon={<Plus size={15} />}
              onClick={actions.ajouterAppareil}
              style={{ marginTop: 2 }}
            >
              Ajouter un appareil
            </Button>
          </>
        )}
      </Bloc>

      <Bloc title="Répartition de l'énergie" icon={<Calculator size={16} />}>
        <BarresEnergie appareils={etat.appareils} />
      </Bloc>

      <NavEtape onSuivant={onSuivant} labelSuivant="Site & stockage" />
    </>
  );
}

/* ================================================================== */
/* Étape 2 — Site & stockage                                           */
/* ================================================================== */

function EtapeSite({ etat, actions, onPrecedent, onSuivant }) {
  const batteries = CATALOGUE_BATTERIES.map((b, i) => ({ b, i })).filter(
    (o) => o.b.chimie === etat.stockage.chimie
  );
  const profondeur = PROFONDEUR_DECHARGE[etat.stockage.chimie] || 0.5;

  return (
    <>
      <TitreEtape
        numero={2}
        titre="Site et stockage"
        sousTitre="Ces valeurs dépendent du lieu et du matériel choisi. Elles sont pré-remplies avec des estimations à ajuster."
      />

      <Bloc title="Ensoleillement" icon={<Sun size={16} />}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 10,
          }}
        >
          <DzNumber
            label="Ensoleillement équivalent"
            suffix="h/jour"
            value={etat.site.ensoleillement}
            min={1}
            max={10}
            step={0.1}
            hint="Heures de soleil « plein » équivalent par jour."
            onValue={(v) => actions.majSite("ensoleillement", v === "" ? 0 : v)}
          />
          <DzNumber
            label="Rendement global"
            suffix="0 – 1"
            value={etat.site.rendement}
            min={0.3}
            max={1}
            step={0.01}
            hint="Pertes cumulées : câbles, onduleur, poussière, température."
            onValue={(v) => actions.majSite("rendement", v === "" ? 0 : v)}
          />
        </div>
        <p style={{ ...T.caption, color: C.faint, margin: "10px 0 6px" }}>
          Estimations indicatives pour quelques villes (à confirmer avec des données
          locales ou ton fournisseur) :
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {ENSOLEILLEMENT_PRESETS.map((p) => (
            <Chip
              key={p.ville}
              active={etat.site.ensoleillement === p.valeur}
              onClick={() => actions.appliquerVille(p)}
            >
              {p.ville} — {p.valeur} h/j
            </Chip>
          ))}
        </div>
      </Bloc>

      <Bloc title="Système de stockage" icon={<BatteryCharging size={16} />}>
        <span style={labelStyle}>Tension du système</span>
        <Segmented
          value={etat.stockage.tension}
          onChange={(v) => actions.majStockage("tension", v)}
          options={[
            { value: 12, label: "12 V" },
            { value: 24, label: "24 V" },
            { value: 48, label: "48 V" },
          ]}
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 10,
            marginTop: 12,
          }}
        >
          <DzNumber
            label="Autonomie souhaitée"
            suffix="jours"
            value={etat.stockage.autonomie}
            min={1}
            max={10}
            step={1}
            onValue={(v) =>
              actions.majStockage("autonomie", v === "" ? 0 : Math.round(v))
            }
          />
        </div>

        <span style={{ ...labelStyle, marginTop: 12 }}>Technologie de batterie</span>
        <Segmented
          value={etat.stockage.chimie}
          onChange={actions.majChimie}
          options={[
            { value: "plomb", label: "Plomb (AGM/gel)" },
            { value: "lithium", label: "Lithium (LiFePO4)" },
          ]}
        />

        <DzSelect
          label="Batterie unitaire"
          value={etat.stockage.batterieIndex}
          onValue={(v) => actions.majBatterie(Number(v))}
          style={{ marginTop: 12 }}
        >
          {batteries.map((o) => (
            <option key={o.i} value={o.i}>
              {o.b.v} V / {o.b.ah} Ah — {formatMontant(o.b.prix, etat.devis.devise)}
            </option>
          ))}
        </DzSelect>

        <p style={{ ...T.caption, color: C.faint, margin: "9px 0 0" }}>
          Profondeur de décharge utilisée : {Math.round(profondeur * 100)} % (
          {etat.stockage.chimie === "lithium"
            ? "lithium, décharge profonde possible"
            : "plomb, à ne pas décharger davantage pour préserver la durée de vie"}
          ).
        </p>
      </Bloc>

      <Bloc title="Matériel de référence" icon={<Package size={16} />}>
        <DzSelect
          label="Puissance d'un panneau"
          value={etat.materiel.panneauIndex}
          onValue={(v) => actions.majPanneau(Number(v))}
        >
          {CATALOGUE_PANNEAUX.map((p, i) => (
            <option key={i} value={i}>
              {p.wc} Wc — {formatMontant(p.prix, etat.devis.devise)}
            </option>
          ))}
        </DzSelect>

        <span style={{ ...labelStyle, marginTop: 12 }}>Type de régulateur</span>
        <Segmented
          value={etat.materiel.regulateurType}
          onChange={actions.majTypeRegulateur}
          options={[
            { value: "mppt", label: "MPPT (meilleur)" },
            { value: "pwm", label: "PWM (économique)" },
          ]}
        />
      </Bloc>

      <NavEtape
        onPrecedent={onPrecedent}
        onSuivant={onSuivant}
        labelSuivant="Calculer les résultats"
      />
    </>
  );
}

/* ================================================================== */
/* Étape 3 — Résultats                                                 */
/* ================================================================== */

const POINTS_NORMES = [
  "Installer un disjoncteur DC entre les panneaux et le régulateur.",
  "Installer un disjoncteur DC entre la batterie et l'onduleur.",
  "Prévoir un fusible par chaîne (string) dès que plus de deux chaînes de panneaux sont en parallèle.",
  "Installer un parafoudre côté DC si les câbles des panneaux sont longs ou exposés à la foudre.",
  "Relier à la terre toutes les structures métalliques (châssis des panneaux, armoire).",
  "Vérifier systématiquement la polarité avant tout branchement : une inversion peut détruire le régulateur.",
  "Prévoir une ventilation locale suffisante pour des batteries au plomb (dégagement de gaz en charge).",
  "Dimensionner les câbles batterie – onduleur pour une chute de tension faible (fort courant).",
];

function EtapeResultats({ etat, resultats: r, cable, actions, onPrecedent, onSuivant }) {
  const [cableOuvert, setCableOuvert] = useState(false);

  return (
    <>
      <TitreEtape
        numero={3}
        titre="Résultats du dimensionnement"
        sousTitre="Calculé à partir des besoins, du site et du matériel choisis à l'étape précédente."
      />

      {r.energieJour <= 0 ? (
        <Avertissement tone="info">
          <strong>Aucun appareil saisi.</strong> Ajoute des appareils à l'étape 1 pour
          obtenir un dimensionnement.
        </Avertissement>
      ) : (
        <Avertissement tone="success">
          <strong>Dimensionnement calculé.</strong> Vérifie les protections et la section
          de câble avant de finaliser le devis.
        </Avertissement>
      )}

      <Bloc title="Production et stockage" icon={<Zap size={16} />}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 8,
          }}
        >
          <CarteResultat
            label="Énergie consommée"
            valeur={formatNombre(r.energieJour)}
            unite="Wh/j"
          />
          <CarteResultat
            label="Puissance crête"
            valeur={formatNombre(r.puissanceCrete)}
            unite="Wc"
            detail={`${r.ensoleillement} h/j · rendement ${Math.round(
              r.rendement * 100
            )} %`}
          />
          <CarteResultat
            label="Panneaux"
            valeur={`${formatNombre(r.nbPanneaux)} ×`}
            unite={`${r.panneau.wc} Wc`}
            detail={`Total installé : ${formatNombre(r.puissanceInstallee)} Wc`}
            accent
          />
          <CarteResultat
            label="Capacité requise"
            valeur={formatNombre(r.capaciteRequiseAh)}
            unite={`Ah à ${r.tension} V`}
            detail={`${r.autonomie} j d'autonomie · décharge ${Math.round(
              r.profondeur * 100
            )} %`}
          />
          <CarteResultat
            label="Batteries"
            valeur={`${r.nbBatteriesTotal}`}
            unite="unités"
            detail={`${r.nbSerie} série × ${r.nbParallele} parallèle (${r.batterie.v} V / ${r.batterie.ah} Ah)`}
            accent
          />
          <CarteResultat
            label="Capacité installée"
            valeur={formatNombre(r.capaciteInstalleeAh)}
            unite="Ah"
          />
          <CarteResultat
            label="Régulateur"
            valeur={r.regulateurChoisi ? `${r.regulateurChoisi.calibre}` : "—"}
            unite={`A ${r.typeRegulateur.toUpperCase()}`}
            detail={`Courant théorique : ${formatNombre(
              r.courantRegulateurTheorique,
              1
            )} A`}
            accent
          />
          <CarteResultat
            label="Onduleur"
            valeur={r.onduleurChoisi ? `${r.onduleurChoisi.va}` : "—"}
            unite="VA"
            detail={`Puissance simultanée : ${formatNombre(
              r.puissanceSimultanee
            )} W + 25 %`}
            accent
          />
        </div>
      </Bloc>

      <Bloc title="Protections conseillées" icon={<Wrench size={16} />}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 8,
          }}
        >
          <CarteResultat
            label="Disjoncteur DC panneaux"
            valeur={r.calibreDisjPanneaux}
            unite="A"
          />
          <CarteResultat
            label="Disjoncteur DC batterie"
            valeur={r.calibreDisjBatterie}
            unite="A"
          />
        </div>
      </Bloc>

      {(r.alertes.length > 0 ||
        (r.chimie === "plomb" && r.autonomie < 2) ||
        r.energieJour > 0) && (
        <Bloc title="Points d'attention" icon={<AlertTriangle size={16} />}>
          {r.alertes.map((a, i) => (
            <Avertissement key={i} tone={a.type}>
              {a.texte}
            </Avertissement>
          ))}
          {r.chimie === "plomb" && r.autonomie < 2 && (
            <Avertissement tone="warning">
              <strong>Autonomie faible pour du plomb.</strong> Avec une batterie au
              plomb, une autonomie d'au moins 2 jours est généralement recommandée
              pour préserver sa durée de vie.
            </Avertissement>
          )}
          {r.energieJour > 0 && r.alertes.length === 0 && (
            <Avertissement tone="success">
              Aucun dépassement de catalogue détecté pour ce dimensionnement.
            </Avertissement>
          )}
        </Bloc>
      )}

      <Bloc title="Vérifications et sécurité" icon={<Check size={16} />}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {POINTS_NORMES.map((texte, i) => (
            <li
              key={texte}
              style={{
                display: "flex",
                gap: 9,
                alignItems: "flex-start",
                padding: "7px 0",
                borderBottom:
                  i < POINTS_NORMES.length - 1 ? `1px solid ${C.border}` : "none",
                ...T.small,
                color: C.textSoft,
              }}
            >
              <span
                style={{
                  flexShrink: 0,
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: i < 2 ? C.accent : C.info,
                  marginTop: 7,
                }}
              />
              <span>{texte}</span>
            </li>
          ))}
        </ul>
        <p style={{ ...T.caption, color: C.faint, margin: "10px 0 0" }}>
          Cet outil donne une estimation technique de pré-dimensionnement. L'installation
          doit être réalisée ou validée par un professionnel qualifié, dans le respect des
          normes en vigueur (IEC 60364, IEC 62548).
        </p>
      </Bloc>

      <Bloc
        title="Section de câble et chute de tension"
        icon={<Wrench size={16} />}
        action={
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setCableOuvert((v) => !v)}
          >
            {cableOuvert ? "Fermer" : "Ouvrir"}
          </Button>
        }
      >
        {!cableOuvert ? (
          <p style={{ ...T.small, color: C.faint, margin: 0 }}>
            Outil avancé : calcule la section normalisée et la chute de tension d'un
            circuit.
          </p>
        ) : (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 10,
              }}
            >
              <DzNumber
                label="Courant"
                suffix="A"
                value={etat.cable.courant}
                min={0}
                step={0.1}
                onValue={(v) => actions.majCable("courant", v === "" ? 0 : v)}
              />
              <DzNumber
                label="Longueur (aller)"
                suffix="m"
                value={etat.cable.longueur}
                min={0}
                step={0.5}
                onValue={(v) => actions.majCable("longueur", v === "" ? 0 : v)}
              />
              <DzNumber
                label="Tension du circuit"
                suffix="V"
                value={etat.cable.tension}
                min={1}
                step={1}
                onValue={(v) => actions.majCable("tension", v === "" ? 1 : v)}
              />
              <DzNumber
                label="Chute maximale"
                suffix="%"
                value={etat.cable.chuteMax}
                min={0.5}
                max={10}
                step={0.1}
                onValue={(v) => actions.majCable("chuteMax", v === "" ? 0.5 : v)}
              />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 8,
                marginTop: 12,
              }}
            >
              <CarteResultat
                label="Section minimale"
                valeur={formatNombre(cable.sectionMini, 2)}
                unite="mm²"
              />
              <CarteResultat
                label="Section conseillée"
                valeur={cable.section}
                unite="mm²"
                accent
              />
              <CarteResultat
                label="Chute réelle"
                valeur={formatNombre(cable.chuteReellePct, 1)}
                unite="%"
                detail={`${formatNombre(cable.chuteReelleV, 2)} V`}
                accent={cable.conforme}
              />
              <CarteResultat
                label="Conformité"
                valeur={cable.conforme ? "OK" : "Trop forte"}
                unite={cable.conforme ? "" : "chute"}
              />
            </div>
            {!cable.conforme && (
              <Avertissement tone="warning">
                La chute de tension dépasse la limite choisie. Augmente la section du
                câble ou réduis la longueur.
              </Avertissement>
            )}
            <p style={{ ...T.caption, color: C.faint, margin: "8px 0 0" }}>
              Calcul avec une résistivité du cuivre de 0,023 Ω·mm²/m, câble aller-retour
              (ΔU = 2 × ρ × L × I / S).
            </p>
          </>
        )}
      </Bloc>

      <NavEtape
        onPrecedent={onPrecedent}
        onSuivant={onSuivant}
        labelSuivant="Préparer le devis"
      />
    </>
  );
}

/* ================================================================== */
/* Étape 4 — Devis                                                     */
/* ================================================================== */

function EtapeDevis({ etat, lignes, totaux, actions, onPrecedent, onImprimer }) {
  const d = etat.devis;
  const clesMateriel = ["panneau", "batterie", "regulateur", "onduleur"];

  return (
    <>
      <TitreEtape
        numero={4}
        titre="Devis"
        sousTitre="Les quantités viennent du dimensionnement. Les prix sont des estimations : ajuste-les selon tes fournisseurs."
      />

      <Bloc title="Informations du devis" icon={<FileText size={16} />}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 10,
          }}
        >
          <DzText
            label="Entreprise / installateur"
            value={d.entreprise}
            onValue={(v) => actions.majDevis("entreprise", v)}
            placeholder="Nom de l'entreprise"
            style={{ gridColumn: "1 / -1" }}
          />
          <DzText
            label="Contact"
            value={d.contact}
            onValue={(v) => actions.majDevis("contact", v)}
            placeholder="Téléphone / e-mail"
            style={{ gridColumn: "1 / -1" }}
          />
          <DzText
            label="Référence"
            value={d.reference}
            onValue={(v) => actions.majDevis("reference", v)}
          />
          <DzText
            label="Date"
            type="date"
            value={d.date}
            onValue={(v) => actions.majDevis("date", v)}
          />
          <DzNumber
            label="Validité"
            suffix="jours"
            value={d.validite}
            min={1}
            step={1}
            onValue={(v) =>
              actions.majDevis("validite", v === "" ? 1 : Math.round(v))
            }
          />
          <DzText
            label="Devise"
            value={d.devise}
            onValue={(v) => actions.majDevis("devise", v)}
          />
        </div>
      </Bloc>

      <Bloc
        title="Prix unitaires (modifiables)"
        icon={<Package size={16} />}
        action={
          <span style={{ ...T.caption, color: C.muted, fontWeight: 700 }}>
            {formatMontant(totaux.total, d.devise)}
          </span>
        }
      >
        {lignes.length === 0 && (
          <Avertissement tone="info">
            Ajoute des appareils à l'étape 1 : le devis se remplit automatiquement à
            partir du dimensionnement.
          </Avertissement>
        )}
        {lignes.map((l) => (
          <div
            key={l.cle}
            style={{
              background: C.bg,
              border: `1px solid ${C.border}`,
              borderRadius: R.sm,
              padding: "9px 10px",
              marginBottom: 7,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 8,
              }}
            >
              <div style={{ ...T.smallStrong, color: C.text, flex: 1, minWidth: 0 }}>
                {l.nom}
              </div>
              <div
                style={{
                  ...T.smallStrong,
                  color: C.accent,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
              >
                {formatMontant((l.qte || 0) * (l.pu || 0), d.devise)}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 7 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={microLabel}>Quantité</span>
                {l.qteModifiable ? (
                  <input
                    className="eb-input"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={1}
                    value={l.qte || ""}
                    onChange={(e) =>
                      actions.majPrix(
                        "metresCable",
                        e.target.value === "" ? "" : Number(e.target.value),
                        false
                      )
                    }
                    style={{ ...inputBase, height: 36, fontSize: 13 }}
                  />
                ) : (
                  <div
                    style={{
                      ...inputBase,
                      height: 36,
                      fontSize: 13,
                      display: "flex",
                      alignItems: "center",
                      color: C.textSoft,
                      borderStyle: "dashed",
                    }}
                  >
                    {l.qte}
                  </div>
                )}
              </div>
              <div style={{ flex: 1.5, minWidth: 0 }}>
                <span style={microLabel}>Prix unitaire</span>
                <input
                  className="eb-input"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={100}
                  value={l.pu ? Math.round(l.pu) : ""}
                  placeholder="0"
                  onChange={(e) =>
                    actions.majPrix(
                      l.cle,
                      e.target.value === "" ? "" : Number(e.target.value),
                      clesMateriel.includes(l.cle)
                    )
                  }
                  style={{ ...inputBase, height: 36, fontSize: 13 }}
                />
              </div>
            </div>
          </div>
        ))}

        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginTop: 4,
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={d.inclureParafoudre}
            onChange={(e) => actions.majDevis("inclureParafoudre", e.target.checked)}
            style={{ accentColor: C.accent, width: 16, height: 16 }}
          />
          <span style={{ ...T.small, color: C.textSoft }}>
            Inclure un parafoudre DC dans le devis
          </span>
        </label>

        <div style={{ marginTop: 12 }}>
          <DzNumber
            label="Main d'œuvre"
            suffix="% du matériel"
            value={d.mainOeuvrePct}
            min={0}
            max={100}
            step={1}
            onValue={(v) => actions.majDevis("mainOeuvrePct", v === "" ? 0 : v)}
          />
        </div>

        <div
          style={{
            marginTop: 12,
            background: C.bg,
            border: `1px solid ${C.border}`,
            borderRadius: R.sm,
            padding: "10px 12px",
          }}
        >
          {[
            { label: "Sous-total matériel", value: totaux.sousTotal },
            { label: `Main d'œuvre (${totaux.pct} %)`, value: totaux.mainOeuvre },
          ].map((l) => (
            <div
              key={l.label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
                ...T.small,
                color: C.muted,
                padding: "3px 0",
              }}
            >
              <span>{l.label}</span>
              <span style={{ color: C.textSoft }}>{formatMontant(l.value, d.devise)}</span>
            </div>
          ))}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              marginTop: 6,
              paddingTop: 8,
              borderTop: `1px solid ${C.borderStrong}`,
            }}
          >
            <span style={{ ...T.bodyStrong, color: C.text }}>Total</span>
            <span style={{ ...T.h3, color: C.accent }}>
              {formatMontant(totaux.total, d.devise)}
            </span>
          </div>
        </div>
      </Bloc>

      <Button
        full
        icon={<Printer size={17} />}
        onClick={onImprimer}
        style={{ marginTop: 4 }}
      >
        Télécharger le devis (PDF)
      </Button>
      <p
        style={{
          ...T.caption,
          color: C.faint,
          textAlign: "center",
          margin: "8px 0 14px",
        }}
      >
        Ouvre l'impression du navigateur — choisis « Enregistrer au format PDF ».
      </p>

      <div style={{ ...T.overline, color: C.muted, marginBottom: 8 }}>
        Aperçu du devis
      </div>
      <ApercuDevis etat={etat} lignes={lignes} totaux={totaux} />

      <NavEtape onPrecedent={onPrecedent} />
    </>
  );
}

/* ================================================================== */
/* Aperçu imprimable du devis                                          */
/* ================================================================== */

const INK = "#0f1f30";
const INK_SOFT = "#3c5068";
const INK_FAINT = "#6b7e8f";
const PAPIER_LIGNE = "#cbd6d2";

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function ApercuDevis({ etat, lignes, totaux, print }) {
  const d = etat.devis;
  const devise = d.devise || "FCFA";

  return (
    <div
      className={`dz-quote-paper${print ? " dz-print-paper" : ""}`}
      style={{
        background: "#ffffff",
        color: INK,
        borderRadius: print ? 0 : R.md,
        padding: print ? 0 : "20px 16px",
        boxShadow: print ? "none" : SHADOW.card,
        fontFamily: FONT_BODY,
        width: "100%",
        printColorAdjust: "exact",
        WebkitPrintColorAdjust: "exact",
      }}
    >
      {/* En-tête */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          borderBottom: `2px solid ${INK}`,
          paddingBottom: 10,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 18,
              fontWeight: 700,
              lineHeight: 1.2,
            }}
          >
            {d.entreprise || "Entreprise / installateur"}
          </div>
          {d.contact && (
            <div style={{ fontSize: 11, color: INK_SOFT, marginTop: 2 }}>
              {d.contact}
            </div>
          )}
        </div>
        <div style={{ textAlign: "right", fontSize: 11, color: INK_SOFT }}>
          <div
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 13,
              fontWeight: 700,
              color: INK,
            }}
          >
            Devis {d.reference || "—"}
          </div>
          <div>Date : {formatDate(d.date)}</div>
          <div>Valable {d.validite} jours</div>
        </div>
      </div>

      {/* Client / projet / lieu */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
          gap: 12,
          marginTop: 14,
          fontSize: 11.5,
        }}
      >
        {[
          { titre: "Client", valeur: etat.projet.client || "—" },
          { titre: "Projet", valeur: etat.projet.nom || "—" },
          { titre: "Lieu", valeur: etat.projet.lieu || "—" },
        ].map((bloc) => (
          <div key={bloc.titre} style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 8.5,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: INK_FAINT,
                marginBottom: 2,
                fontWeight: 700,
              }}
            >
              {bloc.titre}
            </div>
            <div style={{ color: INK, wordBreak: "break-word" }}>{bloc.valeur}</div>
          </div>
        ))}
      </div>

      {/* Lignes */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          marginTop: 14,
          fontSize: 10.5,
          tableLayout: "fixed",
        }}
      >
        <thead>
          <tr>
            <th
              style={{
                width: "46%",
                textAlign: "left",
                padding: "5px 4px",
                borderBottom: `1px solid ${PAPIER_LIGNE}`,
                color: INK_FAINT,
                fontSize: 9,
                textTransform: "uppercase",
                letterSpacing: "0.03em",
              }}
            >
              Désignation
            </th>
            {["Qté", "P.U.", "Total"].map((h, i) => (
              <th
                key={h}
                className={h === "P.U." ? "dz-col-pu" : undefined}
                style={{
                  width: ["10%", "22%", "22%"][i],
                  textAlign: "right",
                  padding: "5px 4px",
                  borderBottom: `1px solid ${PAPIER_LIGNE}`,
                  color: INK_FAINT,
                  fontSize: 9,
                  textTransform: "uppercase",
                  letterSpacing: "0.03em",
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={l.cle}>
              <td
                style={{
                  padding: "5px 4px",
                  borderBottom: "1px solid #e6ece9",
                  color: INK,
                  wordBreak: "break-word",
                }}
              >
                {l.nom}
              </td>
              <td
                style={{
                  padding: "5px 4px",
                  borderBottom: "1px solid #e6ece9",
                  textAlign: "right",
                  color: INK_SOFT,
                }}
              >
                {l.qte}
              </td>
              <td
                className="dz-col-pu"
                style={{
                  padding: "5px 4px",
                  borderBottom: "1px solid #e6ece9",
                  textAlign: "right",
                  color: INK_SOFT,
                }}
              >
                {formatMontant(l.pu || 0, devise)}
              </td>
              <td
                style={{
                  padding: "5px 4px",
                  borderBottom: "1px solid #e6ece9",
                  textAlign: "right",
                  color: INK,
                  fontWeight: 600,
                }}
              >
                {formatMontant((l.qte || 0) * (l.pu || 0), devise)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totaux */}
      <div style={{ marginLeft: "auto", maxWidth: 300, marginTop: 6 }}>
        {[
          { label: "Sous-total matériel", value: totaux.sousTotal },
          { label: `Main d'œuvre (${totaux.pct} %)`, value: totaux.mainOeuvre },
        ].map((l) => (
          <div
            key={l.label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              padding: "4px 0",
              fontSize: 11.5,
              color: INK_SOFT,
            }}
          >
            <span>{l.label}</span>
            <span>{formatMontant(l.value, devise)}</span>
          </div>
        ))}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 10,
            marginTop: 4,
            paddingTop: 8,
            borderTop: `2px solid ${INK}`,
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: 15,
            fontWeight: 700,
            color: INK,
          }}
        >
          <span>Total</span>
          <span>{formatMontant(totaux.total, devise)}</span>
        </div>
      </div>

      {/* Notes */}
      <div
        style={{
          marginTop: 18,
          paddingTop: 10,
          borderTop: `1px dashed ${PAPIER_LIGNE}`,
          fontSize: 9.5,
          color: INK_FAINT,
          lineHeight: 1.5,
        }}
      >
        <p style={{ margin: "0 0 4px", color: "inherit" }}>
          Prix indicatifs, à confirmer avant commande. Devis établi avec DimZagre à
          partir des besoins déclarés par le client. L'installation doit respecter les
          normes électriques en vigueur et être réalisée par un professionnel qualifié.
        </p>
      </div>

      {/* Signatures */}
      <div
        style={{
          display: "flex",
          gap: 30,
          marginTop: 26,
          flexWrap: "wrap",
        }}
      >
        {["Le client — date et signature", "L'installateur — date et signature"].map(
          (label) => (
            <div key={label} style={{ flex: 1, minWidth: 160 }}>
              <div
                style={{
                  borderTop: `1px solid ${INK_SOFT}`,
                  marginTop: 34,
                  paddingTop: 5,
                  fontSize: 9.5,
                  color: INK_FAINT,
                }}
              >
                {label}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

/* ================================================================== */
/* Composant principal                                                 */
/* ================================================================== */

export default function DimZagre({ onClose }) {
  const [projetsData, setProjetsData] = useState(() => chargerProjets());
  const projetActif =
    projetsData.projets.find((p) => p.id === projetsData.actifId) ||
    projetsData.projets[0];
  const [etat, setEtat] = useState(() => normaliserEtat(projetActif.etat));
  const [projetsOuverts, setProjetsOuverts] = useState(false);
  const [renommage, setRenommage] = useState(null);
  const [notif, setNotif] = useState(null);
  const [printHost] = useState(() => {
    if (typeof document === "undefined") return null;
    const el = document.createElement("div");
    el.className = "dz-print-root";
    return el;
  });
  const fileRef = useRef(null);
  const notifTimer = useRef(null);

  const resultats = useMemo(() => calculerDimensionnement(etat), [etat]);
  const cable = useMemo(() => calculerCable(etat.cable), [etat.cable]);
  const lignes = useMemo(() => lignesDevis(etat, resultats), [etat, resultats]);
  const totaux = useMemo(
    () => totauxDevis(lignes, etat.devis.mainOeuvrePct),
    [lignes, etat.devis.mainOeuvrePct]
  );

  /* ---------------- persistance ---------------- */
  useEffect(() => {
    setProjetsData((prev) => {
      const projets = prev.projets.map((p) =>
        p.id === prev.actifId
          ? {
              ...p,
              nom: nomProjet(etat, p.nom),
              modifie: Date.now(),
              etat,
            }
          : p
      );
      const next = { ...prev, projets };
      sauvegarderProjets(next);
      return next;
    });
  }, [etat]);

  useEffect(() => {
    if (!printHost) return undefined;
    document.body.appendChild(printHost);
    document.body.classList.add("dz-active");
    return () => {
      printHost.remove();
      document.body.classList.remove("dz-active");
    };
  }, [printHost]);

  useEffect(
    () => () => {
      if (notifTimer.current) clearTimeout(notifTimer.current);
    },
    []
  );

  const notifier = (msg, type = "success") => {
    setNotif({ msg, type });
    if (notifTimer.current) clearTimeout(notifTimer.current);
    notifTimer.current = setTimeout(() => setNotif(null), 3400);
  };

  /* ---------------- mises à jour ---------------- */
  const majProjet = (cle, valeur) =>
    setEtat((e) => ({ ...e, projet: { ...e.projet, [cle]: valeur } }));

  const majSite = (cle, valeur) =>
    setEtat((e) => ({ ...e, site: { ...e.site, [cle]: valeur } }));

  const majStockage = (cle, valeur) =>
    setEtat((e) => ({ ...e, stockage: { ...e.stockage, [cle]: valeur } }));

  const majMateriel = (cle, valeur) =>
    setEtat((e) => ({ ...e, materiel: { ...e.materiel, [cle]: valeur } }));

  const majCable = (cle, valeur) =>
    setEtat((e) => ({ ...e, cable: { ...e.cable, [cle]: valeur } }));

  const majDevis = (cle, valeur) =>
    setEtat((e) => ({ ...e, devis: { ...e.devis, [cle]: valeur } }));

  const majPrix = (cle, valeur, estMateriel) =>
    setEtat((e) => {
      const vide = valeur === "" || valeur == null;
      const v = vide ? (estMateriel ? null : 0) : Math.max(0, Number(valeur) || 0);
      return {
        ...e,
        devis: {
          ...e.devis,
          prix: { ...e.devis.prix, [cle]: v },
        },
      };
    });

  const ajouterAppareil = () =>
    setEtat((e) => {
      const id = e.appareils.reduce((m, a) => Math.max(m, a.id), 0) + 1;
      return {
        ...e,
        appareils: [
          ...e.appareils,
          { id, nom: "", puissance: 0, heures: 0, quantite: 1 },
        ],
      };
    });

  const majAppareil = (id, cle, valeur) =>
    setEtat((e) => ({
      ...e,
      appareils: e.appareils.map((a) => (a.id === id ? { ...a, [cle]: valeur } : a)),
    }));

  const supprimerAppareil = (id) =>
    setEtat((e) => ({
      ...e,
      appareils: e.appareils.filter((a) => a.id !== id),
    }));

  const chargerScenario = (sc) => {
    if (
      etat.appareils.length > 0 &&
      !window.confirm(
        `Remplacer la liste actuelle d'appareils par le scénario « ${sc.label} » ?`
      )
    ) {
      return;
    }
    setEtat((e) => ({
      ...e,
      appareils: sc.items.map((it, i) => ({ id: i + 1, ...it })),
    }));
    notifier(`Scénario « ${sc.label} » chargé.`);
  };

  const majChimie = (chimie) =>
    setEtat((e) => {
      const idx = CATALOGUE_BATTERIES.findIndex((b) => b.chimie === chimie);
      return {
        ...e,
        stockage: {
          ...e.stockage,
          chimie,
          batterieIndex: idx >= 0 ? idx : e.stockage.batterieIndex,
        },
        devis: {
          ...e.devis,
          prix: { ...e.devis.prix, batterie: null },
        },
      };
    });

  const majBatterie = (index) =>
    setEtat((e) => ({
      ...e,
      stockage: { ...e.stockage, batterieIndex: index },
      devis: { ...e.devis, prix: { ...e.devis.prix, batterie: null } },
    }));

  const majPanneau = (index) =>
    setEtat((e) => ({
      ...e,
      materiel: { ...e.materiel, panneauIndex: index },
      devis: {
        ...e.devis,
        prix: { ...e.devis.prix, panneau: null, regulateur: null },
      },
    }));

  const majTypeRegulateur = (type) =>
    setEtat((e) => ({
      ...e,
      materiel: { ...e.materiel, regulateurType: type },
      devis: { ...e.devis, prix: { ...e.devis.prix, regulateur: null } },
    }));

  const appliquerVille = (p) =>
    setEtat((e) => ({
      ...e,
      site: { ...e.site, ensoleillement: p.valeur },
      projet: { ...e.projet, lieu: e.projet.lieu || p.ville },
    }));

  const actions = {
    majProjet,
    majSite,
    majStockage,
    majMateriel,
    majCable,
    majDevis,
    majPrix,
    ajouterAppareil,
    majAppareil,
    supprimerAppareil,
    chargerScenario,
    majChimie,
    majBatterie,
    majPanneau,
    majTypeRegulateur,
    appliquerVille,
  };

  /* ---------------- actions globales ---------------- */
  const allerEtape = (n) => setEtat((e) => ({ ...e, etape: n }));

  /* ---------------- multi-projets ---------------- */

  const memoriserProjets = (next) => {
    setProjetsData(next);
    sauvegarderProjets(next);
  };

  const ouvrirProjet = (id) => {
    const projet = projetsData.projets.find((p) => p.id === id);
    if (!projet) return;
    setEtat(normaliserEtat(projet.etat));
    memoriserProjets({ ...projetsData, actifId: id });
    setProjetsOuverts(false);
    setRenommage(null);
  };

  const creerNouveauProjet = () => {
    const projet = creerProjet(etatParDefaut(), "Nouveau projet");
    memoriserProjets({
      actifId: projet.id,
      projets: [projet, ...projetsData.projets],
    });
    setEtat(normaliserEtat(projet.etat));
    setProjetsOuverts(false);
    setRenommage(null);
    notifier("Nouveau projet créé.");
  };

  const renommerProjet = (id, valeur) => {
    const nom = String(valeur || "").trim();
    if (!nom) return;
    const projets = projetsData.projets.map((p) =>
      p.id === id
        ? {
            ...p,
            nom,
            etat: { ...p.etat, projet: { ...p.etat.projet, nom } },
          }
        : p
    );
    memoriserProjets({ ...projetsData, projets });
    if (id === projetsData.actifId) {
      setEtat((e) => ({ ...e, projet: { ...e.projet, nom } }));
    }
    setRenommage(null);
  };

  const dupliquerProjet = (id) => {
    const source = projetsData.projets.find((p) => p.id === id);
    if (!source) return;
    const nom = `${source.nom} (copie)`;
    const copie = creerProjet(
      { ...source.etat, projet: { ...source.etat.projet, nom } },
      nom
    );
    memoriserProjets({
      actifId: copie.id,
      projets: [copie, ...projetsData.projets],
    });
    setEtat(normaliserEtat(copie.etat));
    setProjetsOuverts(false);
    setRenommage(null);
    notifier("Projet dupliqué.");
  };

  const supprimerProjet = (id) => {
    if (projetsData.projets.length <= 1) {
      notifier("Garde au moins un projet enregistré.", "error");
      return;
    }
    if (!window.confirm("Supprimer définitivement ce projet ?")) return;
    const restants = projetsData.projets.filter((p) => p.id !== id);
    const actifId =
      id === projetsData.actifId ? restants[0].id : projetsData.actifId;
    memoriserProjets({ actifId, projets: restants });
    if (id === projetsData.actifId) {
      setEtat(normaliserEtat(restants[0].etat));
    }
    setRenommage(null);
    notifier("Projet supprimé.");
  };

  const exporterProjet = () => {
    try {
      const blob = new Blob([JSON.stringify(etat, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(etat.projet.nom || "projet-dimzagre").replace(
        /[^a-z0-9_-]+/gi,
        "_"
      )}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notifier("Projet exporté.");
    } catch {
      notifier("Export impossible sur cet appareil.", "error");
    }
  };

  const importerProjet = (fichier) => {
    const lecteur = new FileReader();
    lecteur.onload = () => {
      try {
        const donnees = JSON.parse(String(lecteur.result));
        const etatImporte = normaliserEtat(donnees);
        const nom = nomProjet(etatImporte, "Projet importé");
        const projet = creerProjet(etatImporte, nom);
        memoriserProjets({
          actifId: projet.id,
          projets: [projet, ...projetsData.projets],
        });
        setEtat(etatImporte);
        setProjetsOuverts(false);
        notifier(`Projet « ${nom} » importé.`);
      } catch {
        notifier("Le fichier choisi n'est pas un projet DimZagre valide.", "error");
      }
    };
    lecteur.readAsText(fichier, "UTF-8");
  };

  const imprimer = () => {
    window.print();
  };

  /* ---------------- rendu ---------------- */
  return (
    <div
      className="dz-root"
      style={{
        minHeight: "100vh",
        background: C.bg,
        color: C.text,
        fontFamily: FONT_BODY,
        overflowX: "hidden",
      }}
    >
      {notif && <Toast n={notif} />}

      <div
        className="dz-shell"
        style={{
          width: "100%",
          maxWidth: 540,
          margin: "0 auto",
          padding: "0 14px calc(32px + env(safe-area-inset-bottom))",
        }}
      >
        {/* En-tête */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            paddingTop: "max(14px, env(safe-area-inset-top))",
          }}
        >
          {onClose && (
            <IconButton label="Retour" onClick={onClose}>
              <ChevronLeft size={20} />
            </IconButton>
          )}
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: C.accentSoft,
              border: `1px solid ${C.accentBorder}`,
              display: "grid",
              placeItems: "center",
              color: C.accent,
              flexShrink: 0,
            }}
          >
            <Sun size={20} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...T.h2, lineHeight: 1.1 }}>DimZagre</div>
            <div style={{ ...T.caption, color: C.muted }}>
              Dimensionnement solaire & devis
            </div>
          </div>
          <IconButton
            label="Mes projets"
            size={34}
            onClick={() => setProjetsOuverts(true)}
          >
            <FolderOpen size={17} />
          </IconButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={(e) => {
              const fichier = e.target.files && e.target.files[0];
              if (fichier) importerProjet(fichier);
              e.target.value = "";
            }}
          />
        </header>

        {/* Projet actif */}
        <button
          type="button"
          onClick={() => setProjetsOuverts(true)}
          className="eb-btn"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: "100%",
            marginTop: 10,
            padding: "9px 11px",
            borderRadius: R.md,
            background: C.surface,
            border: `1px solid ${C.border}`,
            color: C.text,
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <FolderOpen size={15} style={{ color: C.accent, flexShrink: 0 }} />
          <span
            style={{
              flex: 1,
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              ...T.smallStrong,
            }}
          >
            {nomProjet(etat, projetActif.nom)}
          </span>
          <span style={{ ...T.caption, color: C.faint, flexShrink: 0 }}>
            {projetsData.projets.length} projet
            {projetsData.projets.length > 1 ? "s" : ""}
          </span>
          <ChevronRight size={15} style={{ color: C.faint, flexShrink: 0 }} />
        </button>

        {/* Étapes + schéma */}
        <div style={{ marginTop: 12 }}>
          <RailEtapes etape={etat.etape} onAller={allerEtape} />
        </div>
        <div style={{ marginTop: 12 }}>
          <Schema r={resultats} />
        </div>

        {/* Contenu de l'étape */}
        <div className="eb-fade" key={etat.etape}>
          {etat.etape === 1 && (
            <EtapeBesoins
              etat={etat}
              resultats={resultats}
              actions={actions}
              onSuivant={() => allerEtape(2)}
            />
          )}
          {etat.etape === 2 && (
            <EtapeSite
              etat={etat}
              actions={actions}
              onPrecedent={() => allerEtape(1)}
              onSuivant={() => allerEtape(3)}
            />
          )}
          {etat.etape === 3 && (
            <EtapeResultats
              etat={etat}
              resultats={resultats}
              cable={cable}
              actions={actions}
              onPrecedent={() => allerEtape(2)}
              onSuivant={() => allerEtape(4)}
            />
          )}
          {etat.etape === 4 && (
            <EtapeDevis
              etat={etat}
              lignes={lignes}
              totaux={totaux}
              actions={actions}
              onPrecedent={() => allerEtape(3)}
              onImprimer={imprimer}
            />
          )}
        </div>

        <p
          style={{
            ...T.caption,
            color: C.faint,
            textAlign: "center",
            margin: "18px 0 0",
            lineHeight: 1.5,
          }}
        >
          Pré-dimensionnement indicatif — une validation par un professionnel qualifié
          reste nécessaire. Les données restent sur cet appareil.
        </p>
      </div>

      {/* Liste des projets */}
      <Sheet
        open={projetsOuverts}
        onClose={() => {
          setProjetsOuverts(false);
          setRenommage(null);
        }}
        maxWidth={480}
      >
        <div style={{ padding: "6px 18px 8px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div>
              <div style={{ ...T.h2 }}>Mes projets</div>
              <div style={{ ...T.caption, color: C.muted, marginTop: 2 }}>
                {projetsData.projets.length} projet
                {projetsData.projets.length > 1 ? "s" : ""} enregistré
                {projetsData.projets.length > 1 ? "s" : ""} sur cet appareil
              </div>
            </div>
            <IconButton
              label="Fermer"
              onClick={() => {
                setProjetsOuverts(false);
                setRenommage(null);
              }}
            >
              <X size={18} />
            </IconButton>
          </div>

          <Button
            full
            size="sm"
            icon={<Plus size={15} />}
            onClick={creerNouveauProjet}
            style={{ marginBottom: 8 }}
          >
            Nouveau projet
          </Button>

          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <Button
              variant="outline"
              full
              size="sm"
              icon={<Download size={15} />}
              onClick={exporterProjet}
            >
              Exporter
            </Button>
            <Button
              variant="outline"
              full
              size="sm"
              icon={<Upload size={15} />}
              onClick={() => fileRef.current && fileRef.current.click()}
            >
              Importer
            </Button>
          </div>

          {projetsData.projets.map((p) => {
            const actif = p.id === projetsData.actifId;
            const enRenommage = renommage && renommage.id === p.id;
            return (
              <div
                key={p.id}
                style={{
                  background: actif ? C.accentSoft : C.bg,
                  border: `1px solid ${actif ? C.accentBorder : C.border}`,
                  borderRadius: R.md,
                  padding: "10px 11px",
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => ouvrirProjet(p.id)}
                    className="eb-btn"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      textAlign: "left",
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        ...T.bodyStrong,
                        color: actif ? C.accent : C.text,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {p.nom}
                    </div>
                    <div style={{ ...T.caption, color: C.faint, marginTop: 2 }}>
                      {actif ? "Projet actif · " : ""}
                      {(p.etat.appareils || []).length} appareil
                      {(p.etat.appareils || []).length > 1 ? "s" : ""} ·{" "}
                      {timeAgo(p.modifie)}
                    </div>
                  </button>
                  {actif && (
                    <Check size={15} style={{ color: C.accent, flexShrink: 0 }} />
                  )}
                </div>

                {enRenommage ? (
                  <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                    <input
                      className="eb-input"
                      autoFocus
                      value={renommage.valeur}
                      onChange={(e) =>
                        setRenommage({ id: p.id, valeur: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") renommerProjet(p.id, renommage.valeur);
                        if (e.key === "Escape") setRenommage(null);
                      }}
                      style={{ ...inputBase, height: 36, flex: 1 }}
                    />
                    <Button
                      size="sm"
                      onClick={() => renommerProjet(p.id, renommage.valeur)}
                    >
                      OK
                    </Button>
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                    <IconButton
                      label="Renommer"
                      size={30}
                      onClick={() => setRenommage({ id: p.id, valeur: p.nom })}
                    >
                      <Pencil size={14} />
                    </IconButton>
                    <IconButton
                      label="Dupliquer"
                      size={30}
                      onClick={() => dupliquerProjet(p.id)}
                    >
                      <Copy size={14} />
                    </IconButton>
                    {projetsData.projets.length > 1 && (
                      <IconButton
                        label="Supprimer"
                        size={30}
                        onClick={() => supprimerProjet(p.id)}
                        style={{ color: C.danger }}
                      >
                        <Trash2 size={14} />
                      </IconButton>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <p
            style={{
              ...T.caption,
              color: C.faint,
              textAlign: "center",
              margin: "10px 0 0",
              lineHeight: 1.5,
            }}
          >
            Les projets restent sur cet appareil. Exporte un projet en JSON pour
            le sauvegarder ailleurs.
          </p>
        </div>
      </Sheet>

      {/* Copie papier réservée à l'impression */}
      {printHost &&
        createPortal(
          <ApercuDevis etat={etat} lignes={lignes} totaux={totaux} print />,
          printHost
        )}
    </div>
  );
}
