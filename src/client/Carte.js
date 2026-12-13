import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { C, T, R } from "../theme";
import { Badge } from "../ui";
import {
  positionDe,
  distanceKm,
  formatDistance,
  estEnLigne,
  disponiblePourIntervention,
  TYPES_DEMANDE,
} from "./helpers";

// Marqueur dessiné en HTML : évite les icônes PNG de Leaflet qui ne se
// résolvent pas toujours avec le bundler de Create React App.
function marqueur({ enLigne, disponible, verified, moi, nom }) {
  const couleur = moi
    ? C.info
    : disponible
      ? C.success
      : enLigne
        ? C.accent
        : C.faint;
  const anneau = enLigne && !moi;
  return L.divIcon({
    className: "eb-map-marker",
    html: `
      <div style="position:relative;width:34px;height:34px;display:grid;place-items:center">
        ${
          anneau
            ? `<span style="position:absolute;inset:0;border-radius:50%;background:${couleur};opacity:.22;animation:ebPulse 2s ease-out infinite"></span>`
            : ""
        }
        <span style="position:relative;width:26px;height:26px;border-radius:50%;background:${couleur};border:3px solid #070b14;box-shadow:0 4px 12px rgba(0,0,0,.55);display:grid;place-items:center;color:#070b14;font:700 11px 'Inter',sans-serif">
          ${moi ? "M" : verified ? "✓" : "⚡"}
        </span>
      </div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -15],
    title: nom,
  });
}

function marqueurDemande({ type }) {
  const couleur = type === "installation" ? C.accent : C.danger;
  return L.divIcon({
    className: "eb-map-marker",
    html: `
      <div style="position:relative;width:34px;height:34px;display:grid;place-items:center">
        <span style="position:absolute;inset:0;border-radius:50%;background:${couleur};opacity:.22;animation:ebPulse 2s ease-out infinite"></span>
        <span style="position:relative;width:28px;height:28px;border-radius:9px;background:${couleur};border:3px solid #070b14;box-shadow:0 4px 12px rgba(0,0,0,.55);display:grid;place-items:center;color:#070b14;font:800 14px 'Inter',sans-serif">!</span>
      </div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -15],
  });
}

function AjusterVue({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 13);
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds.pad(0.22), { maxZoom: 13, animate: true });
  }, [map, points]);
  return null;
}

function PopupPersonne({ personne, distance, onOpenProfile, onMessage, moi }) {
  return (
    <div style={{ minWidth: 190, fontFamily: "'Inter', system-ui, sans-serif" }}>
      <div style={{ fontWeight: 700, fontSize: 13.5, color: "#0e1728" }}>
        {moi ? "Ma position" : personne.name}
      </div>
      {!moi && (
        <>
          <div style={{ fontSize: 11.5, color: "#54637a", marginTop: 2 }}>
            {[personne.specialite || "Électricité générale", personne.ville]
              .filter(Boolean)
              .join(" · ")}
          </div>
          <div style={{ display: "flex", gap: 4, marginTop: 6, flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                padding: "2px 6px",
                borderRadius: 99,
                background: estEnLigne(personne) ? "#dcfce7" : "#eef1f6",
                color: estEnLigne(personne) ? "#15803d" : "#64748b",
              }}
            >
              {estEnLigne(personne) ? "En ligne" : "Hors ligne"}
            </span>
            {disponiblePourIntervention(personne) && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: 99,
                  background: "#fef3c7",
                  color: "#b45309",
                }}
              >
                Disponible
              </span>
            )}
            {distance != null && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: 99,
                  background: "#e0e7ff",
                  color: "#3730a3",
                }}
              >
                {formatDistance(distance)}
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <button
              onClick={() => onOpenProfile?.(personne)}
              style={{
                flex: 1,
                border: "none",
                borderRadius: 8,
                background: "#f59e0b",
                color: "#141005",
                font: "700 11px 'Inter',sans-serif",
                padding: "6px 8px",
                cursor: "pointer",
              }}
            >
              Profil
            </button>
            {onMessage && (
              <button
                onClick={() => onMessage(personne)}
                style={{
                  flex: 1,
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  background: "#fff",
                  color: "#0e1728",
                  font: "700 11px 'Inter',sans-serif",
                  padding: "6px 8px",
                  cursor: "pointer",
                }}
              >
                Message
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function PopupDemande({ demande, distance, onOpenDemande }) {
  const type = TYPES_DEMANDE[demande.type] || TYPES_DEMANDE.depannage;
  return (
    <div style={{ minWidth: 200, fontFamily: "'Inter', system-ui, sans-serif" }}>
      <div style={{ fontWeight: 700, fontSize: 13.5, color: "#0e1728" }}>
        {type.label}
      </div>
      <div style={{ fontSize: 11.5, color: "#54637a", marginTop: 2 }}>
        {[demande.quartier, demande.ville].filter(Boolean).join(", ") ||
          "Position approximative"}
      </div>
      {demande.description && (
        <div
          style={{
            fontSize: 11.5,
            color: "#54637a",
            marginTop: 4,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {demande.description}
        </div>
      )}
      <div style={{ display: "flex", gap: 4, marginTop: 6, flexWrap: "wrap" }}>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            padding: "2px 6px",
            borderRadius: 99,
            background: "#fef3c7",
            color: "#b45309",
          }}
        >
          {demande.clientName || "Client"}
        </span>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            padding: "2px 6px",
            borderRadius: 99,
            background:
              demande.type === "installation" ? "#dbeafe" : "#fee2e2",
            color: demande.type === "installation" ? "#1d4ed8" : "#b91c1c",
          }}
        >
          {type.label}
        </span>
        {distance != null && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: "2px 6px",
              borderRadius: 99,
              background: "#e0e7ff",
              color: "#3730a3",
            }}
          >
            {formatDistance(distance)}
          </span>
        )}
      </div>
      <button
        onClick={() => onOpenDemande?.(demande)}
        style={{
          width: "100%",
          marginTop: 8,
          border: "none",
          borderRadius: 8,
          background: "#f59e0b",
          color: "#141005",
          font: "700 11px 'Inter',sans-serif",
          padding: "6px 8px",
          cursor: "pointer",
        }}
      >
        Voir la demande
      </button>
    </div>
  );
}

export default function CarteElectriciens({
  profil,
  electriciens = [],
  demandes = [],
  onOpenProfile,
  onMessage,
  onOpenDemande,
  hauteur = 300,
  afficherListe = false,
}) {
  const moi = useMemo(() => positionDe(profil), [profil]);
  const personnes = useMemo(
    () =>
      electriciens
        .map((e) => ({
          ...e,
          _position: positionDe(e),
          _distance: distanceKm(moi, positionDe(e)),
        }))
        .filter((e) => e._position),
    [electriciens, moi]
  );

  const demandesPoints = useMemo(
    () =>
      demandes
        .map((d) => ({
          ...d,
          _position: positionDe(d),
          _distance: distanceKm(moi, positionDe(d)),
        }))
        .filter((d) => d._position),
    [demandes, moi]
  );

  const points = useMemo(
    () => [
      moi,
      ...personnes.map((p) => p._position),
      ...demandesPoints.map((d) => d._position),
    ].filter(Boolean),
    [moi, personnes, demandesPoints]
  );

  const centre = moi || points[0] || { lat: 12.3714, lng: -1.5197 };

  if (!points.length) {
    return (
      <div
        style={{
          borderRadius: R.md,
          border: `1px dashed ${C.border}`,
          background: C.bg,
          padding: 22,
          textAlign: "center",
          ...T.caption,
          color: C.faint,
        }}
      >
        Aucune position connue pour le moment. Les membres et les demandes
        apparaîtront ici dès qu'une ville aura été renseignée.
      </div>
    );
  }

  return (
    <div>
      <div
        className="eb-map-frame"
        style={{
          position: "relative",
          height: hauteur,
          borderRadius: R.md,
          overflow: "hidden",
          border: `1px solid ${C.border}`,
          background: C.surfaceAlt,
          zIndex: 0,
        }}
      >
        <MapContainer
          center={[centre.lat, centre.lng]}
          zoom={12}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%", zIndex: 0 }}
          attributionControl
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <AjusterVue points={points} />
          {moi && (
            <Marker
              position={[moi.lat, moi.lng]}
              icon={marqueur({ moi: true, nom: "Ma position" })}
            >
              <Popup>
                <PopupPersonne moi distance={null} />
              </Popup>
            </Marker>
          )}
          {personnes.map((p) => (
            <Marker
              key={p.id || p.uid || p.name}
              position={[p._position.lat, p._position.lng]}
              icon={marqueur({
                enLigne: estEnLigne(p),
                disponible: disponiblePourIntervention(p),
                verified: p.verified,
                nom: p.name,
              })}
            >
              <Popup>
                <PopupPersonne
                  personne={p}
                  distance={p._distance}
                  onOpenProfile={onOpenProfile}
                  onMessage={onMessage}
                />
              </Popup>
            </Marker>
          ))}
          {demandesPoints.map((d) => (
            <Marker
              key={`demande-${d.id}`}
              position={[d._position.lat, d._position.lng]}
              icon={marqueurDemande({ type: d.type })}
            >
              <Popup>
                <PopupDemande
                  demande={d}
                  distance={d._distance}
                  onOpenDemande={onOpenDemande}
                />
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {afficherListe && personnes.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: 6,
            overflowX: "auto",
            padding: "10px 0 2px",
          }}
        >
          {personnes.slice(0, 12).map((p) => (
            <button
              key={p.id || p.uid || p.name}
              onClick={() => onOpenProfile?.(p)}
              className="eb-btn"
              style={{
                flexShrink: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 2,
                minWidth: 128,
                padding: "8px 10px",
                borderRadius: R.sm,
                background: C.bg,
                border: `1px solid ${C.border}`,
                color: C.text,
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <span style={{ ...T.smallStrong, color: C.text }}>{p.name}</span>
              <span style={{ ...T.caption, color: C.faint }}>
                {[formatDistance(p._distance), p.ville].filter(Boolean).join(" · ")}
              </span>
              <span style={{ display: "flex", gap: 4, marginTop: 2 }}>
                <Badge tone={estEnLigne(p) ? "success" : "neutral"}>
                  {estEnLigne(p) ? "En ligne" : "Hors ligne"}
                </Badge>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
