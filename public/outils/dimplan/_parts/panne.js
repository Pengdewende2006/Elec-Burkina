/* DimPlan — mode panne : retrouver le circuit et les boîtes */

let circuitPanne = null;

function vuePanne(conteneur) {
  const site = siteCourant;

  if (!site.circuits.length) {
    conteneur.innerHTML = `
      <div class="empty">
        <span class="big" aria-hidden="true">🛠️</span>
        Renseignez d'abord le tableau : le mode panne a besoin des circuits.
      </div>`;
    return;
  }

  if (!circuitPanne) circuitPanne = site.circuits[0].id;
  if (!site.circuits.some((c) => c.id === circuitPanne)) circuitPanne = site.circuits[0].id;

  const circuit = site.circuits.find((c) => c.id === circuitPanne);
  const b = bilanCircuit(site, circuit);
  const parcours = parcoursCircuit(site, circuit.id);
  const points = pointsDuCircuit(site, circuit.id);
  const diffProtecteur = b.module ? diffDuModule(site, b.module) : null;

  conteneur.innerHTML = `
    <h2 style="margin-bottom:6px">Quel circuit est en cause ?</h2>
    <div class="row wrap" style="gap:6px;margin-bottom:12px">
      ${site.circuits.map((c) => `
        <button class="chip-btn ${c.id === circuitPanne ? "is-on" : ""}" data-panne="${c.id}">
          <span class="dot" style="background:${c.couleur}"></span> ${echapper(c.nom)}
        </button>`).join("")}
    </div>

    <div class="card">
      <div class="row between">
        <div>
          <h3 style="margin:0;color:${circuit.couleur}">${echapper(circuit.nom)}</h3>
          <p class="muted small" style="margin:2px 0 0">
            ${b.module ? "Disjoncteur " + b.module.calibre + " A" : "Protection non définie"} ·
            ${nombre(circuit.section)} mm²
            ${b.longueur != null ? "· " + nombre(b.longueur) + " m" : ""}
          </p>
        </div>
        <span class="pill ${b.etat}">${b.message}</span>
      </div>

      ${b.module ? (diffProtecteur
        ? `<p class="tiny muted" style="margin-top:8px">Protégé par le différentiel de la rangée ${diffProtecteur.rangee + 1} (position ${diffProtecteur.pos}, ${(diffProtecteur.calibre || 40)} A / 30 mA) — si ce différentiel a sauté, plusieurs circuits de la rangée sont coupés.</p>`
        : `<p class="tiny" style="color:var(--warn);margin-top:8px">Aucun différentiel en amont de ce disjoncteur sur sa rangée : vérifiez aussi les différentiels des autres rangées en cas de fuite à la terre.</p>`) : ""}
    </div>

    <div class="plan-stage" style="margin-top:10px">
      <svg id="planPanne" viewBox="0 0 1000 700" role="img" aria-label="Circuit en cause"></svg>
    </div>

    <div class="section-title">Boîtes sur le parcours (${parcours.length})</div>
    ${parcours.length ? parcours.map((n, i) => {
      const entrees = site.liaisons.filter((l) => l.vers === n.id && l.circuitId === circuit.id).map((l) => l.de);
      const sorties = site.liaisons.filter((l) => l.de === n.id && l.circuitId === circuit.id).map((l) => l.vers);
      return `<div class="circuit-row">
        <span class="dot" style="background:#f97316"></span>
        <span class="grow">
          <span class="name">${i + 1}. ${n.id}${n.note ? " · " + echapper(n.note) : ""}</span>
          <span class="sub">arrive de ${entrees.join(", ") || "—"} · repart vers ${sorties.join(", ") || "—"}</span>
        </span>
      </div>`;
    }).join("") : `<p class="small muted">Aucune boîte enregistrée sur ce circuit.</p>`}

    <div class="section-title">Points desservis (${points.length})</div>
    <p class="small">${points.length
      ? points.map((p) => `<span class="badge" style="display:inline-block;margin:0 4px 4px 0">${p.id} · ${(TYPES_POINTS[p.type] || TYPES_POINTS.autre).nom}${p.note ? " · " + echapper(p.note) : ""}</span>`).join("")
      : `<span class="muted">Aucun point affecté à ce circuit.</span>`}</p>

    <div class="section-title">Vérifications, dans l'ordre</div>
    <div class="card">
      <ol class="checks">
        <li>Couper ${b.module ? "le disjoncteur " + b.module.calibre + " A" : "la protection"} et vérifier l'absence de tension avant tout contrôle.</li>
        ${parcours.slice(0, 1).map((n) => `<li>Ouvrir <strong>${n.id}</strong> en premier : c'est la boîte la plus proche du tableau.</li>`).join("")}
        ${parcours.slice(1).map((n) => `<li>Contrôler les connexions de <strong>${n.id}</strong>${n.note ? " (" + echapper(n.note) + ")" : ""}.</li>`).join("")}
        ${points.length ? `<li>Tester les points : ${points.slice(0, 6).map((p) => p.id).join(", ")}${points.length > 6 ? "…" : ""}.</li>` : ""}
        <li>Si le défaut persiste, mesurer l'isolement entre conducteurs et terre sur le tronçon concerné.</li>
        <li>Ne remettre sous tension qu'après avoir éliminé la cause.</li>
      </ol>
      <div class="warn-box">Aide au diagnostic, pas une certitude. Toute intervention se fait hors tension et par un professionnel.</div>
    </div>

    <div class="section-title">Historique du dossier (${(site.interventions || []).length})</div>
    <div id="historique">
      ${(site.interventions || []).length ? (site.interventions || []).slice().reverse().map((it) => `
        <div class="history-item">
          <div class="row between">
            <strong>${echapper(it.titre || "Intervention")}</strong>
            <span class="tiny muted">${dateCourte(it.date)}</span>
          </div>
          ${it.cause ? `<div class="tiny">Cause : ${echapper(it.cause)}</div>` : ""}
          ${it.action ? `<div class="tiny">Action : ${echapper(it.action)}</div>` : ""}
        </div>`).join("") : `<p class="small muted">Aucune intervention enregistrée.</p>`}
    </div>

    <button class="btn block" id="btnIntervention" style="margin-top:10px">＋ Enregistrer une intervention</button>
  `;

  dessinerPlan($("#planPanne"), site, {
    ordreParcours: parcours.map((n) => n.id),
    epais: true,
  });

  $$("[data-panne]").forEach((btn) => {
    btn.addEventListener("click", () => {
      circuitPanne = btn.dataset.panne;
      vuePanne($("#vue"));
    });
  });

  $("#btnIntervention").addEventListener("click", feuilleIntervention);
}

function feuilleIntervention() {
  const site = siteCourant;
  const circuit = site.circuits.find((c) => c.id === circuitPanne);
  ouvrirFeuille({
    titre: "Nouvelle intervention",
    contenu: `
      <div class="field"><label for="i-titre">Objet</label>
        <input id="i-titre" value="Panne ${circuit ? echapper(circuit.nom) : ""}" /></div>
      <div class="field"><label for="i-sympt">Symptôme constaté</label>
        <textarea id="i-sympt" rows="2" placeholder="Ex. le disjoncteur saute dès qu'on rebranche"></textarea></div>
      <div class="field"><label for="i-cause">Cause trouvée</label>
        <input id="i-cause" placeholder="Ex. fil desserré dans B3" /></div>
      <div class="field"><label for="i-action">Action réalisée</label>
        <input id="i-action" placeholder="Ex. borne resserrée, essai concluant" /></div>
    `,
    actions: [
      { label: "Annuler", classe: "ghost" },
      { label: "Enregistrer", classe: "primary", onClick: async (back) => {
        site.interventions = site.interventions || [];
        site.interventions.push({
          id: "i" + Date.now(),
          date: new Date().toISOString(),
          titre: $("#i-titre", back).value.trim() || "Intervention",
          symptome: $("#i-sympt", back).value.trim(),
          cause: $("#i-cause", back).value.trim(),
          action: $("#i-action", back).value.trim(),
        });
        await persister();
        vuePanne($("#vue"));
        toast("Intervention enregistrée");
      } },
    ],
  });
}
