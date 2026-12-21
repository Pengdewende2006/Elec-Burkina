/* DimPlan — écran Circuits : longueurs, protections, alertes */

function moduleDuCircuit(site, circuitId) {
  return site.tableau.modules.find((m) => m.circuitId === circuitId) || null;
}

function bilanCircuit(site, circuit) {
  const module = moduleDuCircuit(site, circuit.id);
  const longueur = longueurCircuit(site, circuit.id);
  const calibre = module ? module.calibre : 0;
  const chute = longueur && calibre ? chuteTension(longueur, calibre, circuit.section) : null;
  const nbPoints = pointsDuCircuit(site, circuit.id).length;
  const nbBoites = (site.boites || []).filter((b) =>
    (site.liaisons || []).some((l) => l.circuitId === circuit.id && (l.de === b.id || l.vers === b.id))
  ).length;

  let etat = "neutral";
  let message = "";
  if (!module) { etat = "danger"; message = "Sans protection"; }
  else if (longueur === null) { etat = "neutral"; message = "Échelle à définir"; }
  else if (!longueur) { etat = "neutral"; message = "Non dessiné"; }
  else if (chute && chute.pourcent > 3) { etat = "warn"; message = "Chute > 3 %"; }
  else { etat = "ok"; message = "Cohérent"; }

  return { module, longueur, chute, nbPoints, nbBoites, etat, message };
}

function vueCircuits(conteneur) {
  const site = siteCourant;

  if (!site.circuits.length) {
    conteneur.innerHTML = `
      <div class="empty">
        <span class="big" aria-hidden="true">⚡</span>
        Aucun circuit pour l'instant.<br />
        Ouvrez l'onglet <strong>Tableau</strong> et posez un disjoncteur : le circuit se crée automatiquement.
      </div>`;
    return;
  }

  conteneur.innerHTML = `
    <div class="row between" style="margin-bottom:8px">
      <h2 style="margin:0">Circuits</h2>
      <span class="badge">${site.circuits.length}</span>
    </div>
    <p class="tiny muted">Une ligne = un disjoncteur du tableau. Les longueurs sont calculées à partir du tracé des câbles et de l'échelle du plan.</p>

    ${site.circuits.map((c) => {
      const b = bilanCircuit(site, c);
      return `<div class="circuit-row" data-circuit="${c.id}">
        <span class="dot" style="background:${c.couleur}"></span>
        <span class="grow">
          <span class="name">${echapper(c.nom)}</span>
          <span class="sub">${b.module ? b.module.calibre + " A · " + nombre(c.section) + " mm²" : "sans protection"}</span>
        </span>
        <span class="count">
          <span class="pill ${b.etat}">${b.message}</span>
          <span class="sub" style="display:block;margin-top:3px">
            ${b.longueur != null ? nombre(b.longueur) + " m" : "longueur ?"} · ${b.nbPoints} pt · ${b.nbBoites} boîte(s)
          </span>
        </span>
      </div>`;
    }).join("")}

    <div class="hint" style="margin-top:14px">
      Astuce : travaillez circuit par circuit. Choisissez un circuit dans l'onglet Plan, puis tracez ses câbles et posez ses points : ils seront affectés automatiquement.
    </div>
  `;

  $$("[data-circuit]").forEach((row) => {
    row.addEventListener("click", () => feuilleCircuit(row.dataset.circuit));
  });
}

function feuilleCircuit(circuitId) {
  const site = siteCourant;
  const circuit = site.circuits.find((c) => c.id === circuitId);
  if (!circuit) return;
  const b = bilanCircuit(site, circuit);
  const points = pointsDuCircuit(site, circuitId);
  const parcours = parcoursCircuit(site, circuitId);

  ouvrirFeuille({
    titre: circuit.nom,
    contenu: `
      <div class="row wrap" style="gap:12px;margin-bottom:12px">
        <span class="metric"><strong>${b.module ? b.module.calibre + " A" : "—"}</strong> protection</span>
        <span class="metric"><strong>${nombre(circuit.section)} mm²</strong> câble</span>
        <span class="metric"><strong>${b.longueur != null ? nombre(b.longueur) + " m" : "?"}</strong> longueur</span>
        <span class="metric"><strong>${b.chute ? nombre(b.chute.pourcent) + " %" : "?"}</strong> chute</span>
      </div>

      <div class="section-title">Points du circuit (${points.length})</div>
      ${points.length ? `<p class="small">${points.map((p) => `<span class="badge" style="margin:0 4px 4px 0;display:inline-block">${p.id} · ${(TYPES_POINTS[p.type] || TYPES_POINTS.autre).nom}</span>`).join("")}</p>` : `<p class="small muted">Aucun point affecté.</p>`}

      <div class="section-title">Boîtes traversées</div>
      ${parcours.length ? `<p class="small">${parcours.map((n, i) => `${i + 1}. <strong>${n.id}</strong>`).join(" · ")}</p>` : `<p class="small muted">Aucune boîte sur le parcours.</p>`}

      ${b.chute && b.chute.pourcent > 3 ? `<div class="warn-box">Chute de tension de ${nombre(b.chute.pourcent)} % : pour un circuit de ${b.module ? b.module.calibre : "?"} A, augmentez la section ou réduisez la longueur.</div>` : ""}
    `,
    actions: [
      { label: "Renommer", classe: "ghost", onClick: () => { feuilleRenommerCircuit(circuitId); return false; } },
      { label: "Voir sur le plan", classe: "primary", onClick: () => {
        filtreCircuit = circuitId;
        outilPlan = null;
        ongletActif = "plan";
        afficherOnglets();
      } },
    ],
  });
}

function feuilleRenommerCircuit(circuitId) {
  const circuit = siteCourant.circuits.find((c) => c.id === circuitId);
  if (!circuit) return;
  ouvrirFeuille({
    titre: "Renommer le circuit",
    contenu: `
      <div class="field"><label for="rc-nom">Nom</label><input id="rc-nom" value="${echapper(circuit.nom)}" /></div>
      <div class="field"><label for="rc-section">Section du câble (mm²)</label>
        <input id="rc-section" type="number" step="0.5" value="${circuit.section}" /></div>
      <div class="field"><label for="rc-couleur">Couleur</label>
        <select id="rc-couleur">${COULEURS.map((c) => `<option value="${c}" ${c === circuit.couleur ? "selected" : ""}>${c}</option>`).join("")}</select>
      </div>
    `,
    actions: [
      { label: "Annuler", classe: "ghost" },
      { label: "Enregistrer", classe: "primary", onClick: (back) => {
        circuit.nom = $("#rc-nom", back).value.trim() || circuit.nom;
        circuit.section = Number($("#rc-section", back).value) || circuit.section;
        circuit.couleur = $("#rc-couleur", back).value;
        persister();
        vueCircuits($("#vue"));
      } },
    ],
  });
}
