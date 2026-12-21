/* DimPlan — fiche imprimable du dossier */

function vueFiche(conteneur) {
  const site = siteCourant;
  const circuits = site.circuits;
  const totalModules = site.tableau.modules.reduce((n, m) => n + m.modules, 0);

  conteneur.innerHTML = `
    <div class="card no-print">
      <h2 style="margin:0">Fiche d'installation</h2>
      <p class="muted small">Le document à laisser dans la maison : tableau, plan, circuits et boîtes.</p>
      <div class="row wrap" style="gap:14px;margin:10px 0">
        <span class="metric"><strong>${totalModules}</strong> modules</span>
        <span class="metric"><strong>${circuits.length}</strong> circuits</span>
        <span class="metric"><strong>${(site.points || []).length}</strong> points</span>
        <span class="metric"><strong>${(site.boites || []).length}</strong> boîtes</span>
      </div>
      <button class="btn primary block" id="btnImprimer">🖨️ Imprimer / Enregistrer en PDF</button>
      <p class="tiny muted" style="margin-top:8px">Sur téléphone : choisir « Enregistrer au format PDF » dans la fenêtre d'impression.</p>
    </div>

    <div class="card no-print">
      <h3>Aperçu du dossier</h3>
      <div id="apercu" style="font-size:0.84rem"></div>
    </div>

    <div class="print-sheet" id="feuilleImprimee"></div>
  `;

  $("#btnImprimer").addEventListener("click", () => window.print());
  construireFeuilleImprimee(site);

  const apercu = $("#apercu");
  apercu.innerHTML = `
    <p><strong>1. Page de garde</strong> — ${echapper(site.nom)}, ${echapper(site.client || "client")}, ${dateCourte(site.cree)}</p>
    <p><strong>2. Tableau</strong> — ${totalModules} modules dans l'ordre réel</p>
    <p><strong>3. Plan</strong> — ${site.plan.photo ? "photo du plan" : "fond quadrillé"}, ${(site.points || []).length} points, ${(site.boites || []).length} boîtes</p>
    <p><strong>4. Circuits</strong> — tableau des protections, sections, longueurs</p>
    <p><strong>5. Boîtes</strong> — ce qui entre et sort de chaque boîte</p>
  `;
}

/* Mini-schéma de câblage de puissance pour la fiche imprimée :
   par rangée, arrivée → différentiel(s) → peigne → disjoncteurs,
   canaux neutre et terre. */
function schemaCablagePrint(site) {
  const analyse = analyserCablage(site);
  const largeur = site.tableau.largeur || 13;
  const rangees = site.tableau.rangees || 1;
  const W = 700;
  const pasX = (W - 90) / largeur;
  const hRow = 58;
  const H = 30 + rangees * hRow;
  let svg = "";
  const texte = (x, y, txt, taille, gras, couleur) =>
    `<text x="${x}" y="${y}" font-size="${taille || 9}" font-weight="${gras ? 700 : 400}" fill="${couleur || "#111"}" font-family="Arial, sans-serif">${echapper(txt)}</text>`;

  svg += texte(0, 14, "Schéma de câblage (puissance) — par rangée, de gauche à droite", 10, true);
  for (let r = 0; r < rangees; r++) {
    const y0 = 30 + r * hRow;
    const mods = (site.tableau.modules || []).filter((m) => m.rangee === r).sort((a, b) => a.pos - b.pos);
    svg += texte(0, y0 + 26, "R" + (r + 1), 10, true, "#555");
    const xDe = (pos) => 46 + (pos - 1) * pasX;

    /* canaux neutre / terre */
    svg += `<line x1="46" y1="${y0 + 40}" x2="${W - 10}" y2="${y0 + 40}" stroke="#2563eb" stroke-width="2"/>`;
    svg += `<line x1="46" y1="${y0 + 46}" x2="${W - 10}" y2="${y0 + 46}" stroke="#65a30d" stroke-width="2" stroke-dasharray="6 3"/>`;
    svg += texte(46, y0 + 36, "N", 8, true, "#2563eb") + texte(60, y0 + 36, "PE", 8, true, "#4d7c0f");

    /* peigne par groupe de différentiel */
    analyse.groupes.filter((g) => g.rangee === r).forEach((g) => {
      if (!g.modules.length) return;
      const dernier = g.modules[g.modules.length - 1];
      svg += `<line x1="${xDe(g.diff.pos) + pasX}" y1="${y0 + 14}" x2="${xDe(dernier.pos) + pasX / 2}" y2="${y0 + 14}" stroke="#8a4b12" stroke-width="2.5"/>`;
    });

    mods.forEach((m) => {
      const x = xDe(m.pos);
      const w = pasX * m.modules - 3;
      const circuit = site.circuits.find((c) => c.id === m.circuitId);
      const entree = analyse.parModule[m.uid];
      const protege = entree && entree.protege;
      const bordure = m.type === "arrivee" ? "#b91c1c" : m.classe === "diff" ? "#c2410c" : protege ? "#666" : "#b91c1c";
      const fond = m.classe === "diff" ? "#fff7ed" : "#ffffff";
      svg += `<rect x="${x}" y="${y0 + 18}" width="${Math.max(14, w)}" height="20" rx="2" fill="${fond}" stroke="${bordure}" stroke-width="${m.classe === "diff" || m.type === "arrivee" ? 2 : 1.2}"/>`;
      const etiquette = m.classe === "disj" ? m.calibre + "A" : protectionParId(m.type).court.replace(" ", "");
      svg += `<text x="${x + Math.max(14, w) / 2}" y="${y0 + 32}" text-anchor="middle" font-size="${w < 26 ? 7.5 : 9}" font-weight="700" fill="#111" font-family="Arial, sans-serif">${echapper(etiquette)}</text>`;
      /* départs vers le bas */
      if (m.classe === "disj") {
        const coul = circuit ? couleurPapier(circuit.couleur) : "#8a4b12";
        svg += `<line x1="${x + Math.max(14, w) / 2}" y1="${y0 + 38}" x2="${x + Math.max(14, w) / 2}" y2="${y0 + 40}" stroke="${coul}" stroke-width="3"/>`;
      }
      if (m.classe === "diff") {
        svg += `<line x1="${x + Math.max(14, w) / 2}" y1="${y0 + 2}" x2="${x + Math.max(14, w) / 2}" y2="${y0 + 14}" stroke="#8a4b12" stroke-width="2.5"/>`;
      }
    });
  }
  return `<svg class="print-schema" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}

function construireFeuilleImprimee(site) {
  const cible = $("#feuilleImprimee");
  if (!cible) return;

  const filtreSauve = filtreCircuit;
  const selectionSauvee = noeudSelectionne;
  const liaisonSauvee = liaisonSelectionnee;
  const apercuSauve = echelleApercu;
  filtreCircuit = null;
  noeudSelectionne = null;
  liaisonSelectionnee = null;
  echelleApercu = null;
  const planHtml = planMarkup(site, { clair: true });
  filtreCircuit = filtreSauve;
  noeudSelectionne = selectionSauvee;
  liaisonSelectionnee = liaisonSauvee;
  echelleApercu = apercuSauve;

  const modules = site.tableau.modules.slice().sort((a, b) => a.rangee - b.rangee || a.pos - b.pos);

  cible.innerHTML = `
    <div class="print-page">
      <h2>${echapper(site.nom)}</h2>
      <div class="print-meta">
        Client : ${echapper(site.client || "—")}${site.quartier ? " · " + echapper(site.quartier) : ""}<br />
        ${site.tel ? "Téléphone : " + echapper(site.tel) + "<br />" : ""}
        Dossier créé le ${dateCourte(site.cree)} · imprimé le ${dateCourte(new Date().toISOString())}
      </div>
      <table class="print-table">
        <tr><th>Modules posés</th><td>${site.tableau.modules.reduce((n, m) => n + m.modules, 0)}</td>
            <th>Circuits</th><td>${site.circuits.length}</td></tr>
        <tr><th>Points</th><td>${(site.points || []).length}</td>
            <th>Boîtes</th><td>${(site.boites || []).length}</td></tr>
      </table>
      <h3>Sommaire</h3>
      <p>1. Tableau électrique · 2. Plan et passages de câbles · 3. Circuits · 4. Boîtes de dérivation · 5. Historique</p>
      <p class="print-note">Document établi par l'électricien installateur. Les tracés correspondent aux câbles posés lors des travaux.</p>
      <div style="margin-top:18mm;display:flex;gap:12mm;font-size:9pt">
        <div style="flex:1">Électricien : ______________________________</div>
        <div style="flex:1">Signature : ______________________________</div>
      </div>
      <div class="print-foot">DimPlan — dossier d'installation ElecBurkina</div>
    </div>

    <div class="print-page">
      <h2>1. Tableau électrique</h2>
      <div class="print-meta">${site.tableau.rangees} rangée(s) · ${site.tableau.largeur} modules par rangée · ordre réel du coffret</div>
      ${Array.from({ length: site.tableau.rangees }).map((_, r) => `
        <div class="print-row">
          <span class="print-row-label">Rangée ${r + 1}</span>
          <div class="print-board">
            ${modules.filter((m) => m.rangee === r).map((m) => {
              const circuit = site.circuits.find((c) => c.id === m.circuitId);
              return `<div class="print-module">
                <b>${m.classe === "disj" ? m.calibre + "A" : echapper(protectionParId(m.type).court)}</b>
                ${circuit ? echapper(circuit.nom) : echapper(protectionParId(m.type).nom)}
              </div>`;
            }).join("")}
          </div>
        </div>`).join("")}
      <h3>Groupes différentiels</h3>
      <p class="print-note">Sur chaque rangée, un différentiel alimente les modules à sa droite jusqu'au différentiel suivant.</p>
      ${(() => {
        const analyse = analyserCablage(site);
        if (!analyse.groupes.length) return `<p class="print-note">Aucun différentiel enregistré.</p>`;
        return `<table class="print-table">
          <tr><th>Rangée</th><th>Différentiel</th><th>Modules alimentés</th></tr>
          ${analyse.groupes.map((g) => `<tr>
            <td>${g.rangee + 1}</td>
            <td>Position ${g.diff.pos} · ${(g.diff.calibre || 40)} A / 30 mA</td>
            <td>${g.modules.length ? g.modules.map((m) => {
              const c = site.circuits.find((x) => x.id === m.circuitId);
              return `${m.classe === "disj" ? m.calibre + "A" : echapper(protectionParId(m.type).court)}${c ? " (" + echapper(c.nom) + ")" : ""}`;
            }).join(" · ") : "aucun"}</td>
          </tr>`).join("")}
        </table>`;
      })()}
      <h3>Schéma de câblage</h3>
      ${schemaCablagePrint(site)}
      <p class="print-note">Marron : phase (arrivée, différentiels, peigne). Bleu : neutre. Vert/jaune en tirets : terre. Bordure rouge : module non protégé par un différentiel sur sa rangée.</p>
      <h3>Détail</h3>
      <table class="print-table">
        <tr><th>Rangée</th><th>Position</th><th>Protection</th><th>Calibre</th><th>Circuit</th></tr>
        ${modules.map((m) => `<tr>
          <td>${m.rangee + 1}</td><td>${m.pos}</td>
          <td>${echapper(protectionParId(m.type).nom)}</td>
          <td>${m.calibre ? m.calibre + " A" : "—"}</td>
          <td>${echapper((site.circuits.find((c) => c.id === m.circuitId) || {}).nom || "—")}</td>
        </tr>`).join("")}
      </table>
    </div>

    <div class="print-page">
      <h2>2. Plan et passages de câbles</h2>
      <svg class="print-plan" viewBox="0 0 1000 700" xmlns="http://www.w3.org/2000/svg">${planHtml}</svg>
      <p class="print-note">Symboles dessinés, étiquetés par leur code (P : prise, I : interrupteur, V : va-et-vient, L : luminaire, C : climatiseur, M : pompe/moteur) ·
        B : boîte de dérivation · T : tableau. Les traits colorés indiquent le passage des câbles par circuit. (H)/(V) : échelles horizontale/verticale ; les cotes sont en violet.</p>
    </div>

    <div class="print-page">
      <h2>3. Circuits</h2>
      <table class="print-table">
        <tr><th>Circuit</th><th>Protection</th><th>Section</th><th>Longueur</th><th>Chute</th><th>Points</th><th>Boîtes</th></tr>
        ${site.circuits.map((c) => {
          const b = bilanCircuit(site, c);
          return `<tr>
            <td>${echapper(c.nom)}</td>
            <td>${b.module ? b.module.calibre + " A" : "—"}</td>
            <td>${nombre(c.section)} mm²</td>
            <td>${b.longueur != null ? nombre(b.longueur) + " m" : "—"}</td>
            <td>${b.chute ? nombre(b.chute.pourcent) + " %" : "—"}</td>
            <td>${b.nbPoints}</td>
            <td>${b.nbBoites}</td>
          </tr>`;
        }).join("")}
      </table>
      ${site.circuits.length ? "" : `<p class="print-note">Aucun circuit enregistré.</p>`}
    </div>

    <div class="print-page">
      <h2>4. Boîtes de dérivation</h2>
      ${(site.boites || []).length ? `<table class="print-table">
        <tr><th>Boîte</th><th>Note</th><th>Arrive de</th><th>Repart vers</th></tr>
        ${site.boites.map((b) => `<tr>
          <td>${echapper(b.id)}</td>
          <td>${echapper(b.note || "—")}</td>
          <td>${(site.liaisons || []).filter((l) => l.vers === b.id).map((l) => l.de).join(", ") || "—"}</td>
          <td>${(site.liaisons || []).filter((l) => l.de === b.id).map((l) => l.vers).join(", ") || "—"}</td>
        </tr>`).join("")}
      </table>` : `<p class="print-note">Aucune boîte enregistrée.</p>`}

      <h3>Historique</h3>
      ${(site.interventions || []).length ? (site.interventions || []).map((it) => `
        <p style="font-size:9pt">${dateCourte(it.date)} — ${echapper(it.titre)}
          ${it.cause ? " · cause : " + echapper(it.cause) : ""}
          ${it.action ? " · action : " + echapper(it.action) : ""}</p>`).join("")
        : `<p class="print-note">Aucune intervention enregistrée.</p>`}

      <div class="print-foot">DimPlan — dossier d'installation ElecBurkina · ${echapper(site.nom)}</div>
    </div>
  `;
}
