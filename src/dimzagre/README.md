# DimZagre — dimensionnement solaire & devis

Module intégré à ElecBurkina, accessible depuis l'onglet **Outils**.
Il reprend le prototype HTML `dimzagre.html` dans le langage visuel de
l'application (thème sombre, composants `ui.js`).

## Accès

Dans l'application : onglet **Outils** → **Dimensionnement solaire**.

## Contenu

| Fichier | Rôle |
| --- | --- |
| `src/dimzagre/modele.js` | Catalogues (panneaux, batteries, régulateurs, onduleurs), calculs, devis, projets et persistance locale |
| `src/dimzagre/DimZagre.js` | Interface en 4 étapes + schéma + liste de projets + aperçu imprimable |
| `src/dimzagre/dimzagre.css` | Défilement horizontal, impression et adaptations petit écran |

## Fonctionnalités

- **Besoins** : projet, scénarios prêts à l'emploi, liste d'appareils, énergie par jour,
  répartition graphique.
- **Site & stockage** : ensoleillement, rendement, tension (12/24/48 V), autonomie,
  plomb/lithium, modèle de batterie, panneau et type de régulateur.
- **Résultats** : puissance crête, panneaux, batteries, régulateur, onduleur,
  protections DC, points d'attention, checklist sécurité, outil de section de câble.
- **Devis** : prix unitaires modifiables, main d'œuvre, total, aperçu papier et
  impression PDF (`window.print()`).
- **Multi-projets** : créer, renommer, dupliquer, supprimer et rouvrir plusieurs
  projets. Chaque projet est sauvegardé automatiquement sur l'appareil.
- **Sauvegarde** : `localStorage` (`elecburkina_dimzagre_projets_v1`) + export/import
  `.json` depuis la feuille « Mes projets ».

## Persistance

Tout reste sur l'appareil : aucun projet n'est envoyé sur Firestore.
L'ancienne clé mono-projet `elecburkina_dimzagre_v1` est migrée automatiquement
vers la nouvelle structure au premier lancement.

## Points d'intégration

1. L'onglet **Outils** est prévu pour accueillir d'autres outils : ajouter une entrée
   dans la constante `OUTILS` de `src/App.js`.
2. Pour un usage multi-appareils, remplacer `chargerProjets` / `sauvegarderProjets`
   par Firestore (une collection `projets` par utilisateur).
3. Sur Android/Capacitor, `window.print()` n'ouvre pas toujours l'impression.
   Prévoir un export PDF natif ou un partage de fichier.
4. Les prix et les caractéristiques matériel sont indicatifs : ils sont centralisés
   dans `modele.js` pour être remplacés par un catalogue réel.

## Formules utilisées

- Puissance crête : `énergie/jour ÷ (ensoleillement × rendement)`
- Capacité batterie : `énergie/jour × autonomie ÷ (tension × profondeur de décharge)`
- Courant régulateur : `puissance installée ÷ tension × 1,25`
- Onduleur : `puissance simultanée × 1,25`
- Section câble : `S = 2 × ρ × L × I ÷ ΔU` avec `ρ = 0,023 Ω·mm²/m`
