import { useEffect, useState } from "react";
import { Briefcase, MapPin, UserRound } from "lucide-react";
import { C, T } from "../theme";
import { Button, Select, Sheet } from "../ui";
import {
  SPECIALITES,
  VILLES_NOMS,
  specialiteCanonique,
  villeCanonique,
} from "./helpers";

/**
 * Formulaire affiché aux comptes existants dont la ville (ou la spécialité)
 * a été saisie librement et ne correspond pas à la liste officielle.
 * Il ne peut pas être fermé : la donnée doit être normalisée une fois.
 */
export default function CompletionProfil({ open, profil, onSave }) {
  const [ville, setVille] = useState("");
  const [specialite, setSpecialite] = useState("");
  const [saving, setSaving] = useState(false);
  const [erreur, setErreur] = useState("");

  const estElectricien =
    profil?.role !== "client" && profil?.role !== "admin";

  useEffect(() => {
    if (!open) return;
    setVille(villeCanonique(profil?.ville || ""));
    setSpecialite(specialiteCanonique(profil?.specialite || ""));
    setErreur("");
  }, [open, profil?.ville, profil?.specialite]);

  const valide = Boolean(ville) && (!estElectricien || Boolean(specialite));

  const enregistrer = async () => {
    if (!valide || saving) return;
    setSaving(true);
    setErreur("");
    try {
      await onSave({
        ville,
        specialite: estElectricien ? specialite : "",
      });
    } catch (e) {
      setErreur("Enregistrement impossible. Vérifiez votre connexion.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onClose={() => {}}>
      <div style={{ padding: "4px 18px 20px" }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            background: C.accentSoft,
            border: `1px solid ${C.accentBorder}`,
            display: "grid",
            placeItems: "center",
            color: C.accent,
            marginBottom: 14,
          }}
        >
          <UserRound size={24} />
        </div>

        <h2 style={{ ...T.h2, margin: "0 0 6px", color: C.text }}>
          Complétez votre profil
        </h2>
        <p style={{ ...T.small, color: C.muted, margin: "0 0 18px" }}>
          Choisissez votre ville{estElectricien ? " et votre spécialité" : ""}{" "}
          dans les listes. Cela nous permet de vous proposer les bonnes demandes
          et de vous afficher au bon endroit sur la carte.
        </p>

        <Select
          label="Ville"
          icon={<MapPin size={16} />}
          placeholder="Choisir une ville…"
          value={ville}
          onChange={(e) => setVille(e.target.value)}
          style={{ marginBottom: 14 }}
        >
          {VILLES_NOMS.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </Select>

        {estElectricien && (
          <Select
            label="Spécialité"
            icon={<Briefcase size={16} />}
            placeholder="Choisir une spécialité…"
            value={specialite}
            onChange={(e) => setSpecialite(e.target.value)}
            style={{ marginBottom: 14 }}
          >
            {SPECIALITES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        )}

        {erreur && (
          <div
            style={{
              ...T.caption,
              color: C.danger,
              background: C.dangerSoft,
              border: "1px solid rgba(240,82,82,0.35)",
              borderRadius: 10,
              padding: "9px 11px",
              marginBottom: 12,
            }}
          >
            {erreur}
          </div>
        )}

        <Button
          full
          size="lg"
          loading={saving}
          disabled={!valide}
          onClick={enregistrer}
        >
          Enregistrer
        </Button>

        <p
          style={{
            ...T.caption,
            color: C.faint,
            textAlign: "center",
            margin: "12px 0 0",
          }}
        >
          Cette étape n'apparaît qu'une seule fois.
        </p>
      </div>
    </Sheet>
  );
}
