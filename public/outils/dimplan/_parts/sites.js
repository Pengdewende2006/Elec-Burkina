/* DimPlan — écran d'accueil : liste des installations */

async function vueSites() {
  const app = $("#app");
  const sites = await Store.tous();
  const attente = lireAttenteVision();
  $("#boutonExport").classList.add("hidden");

  app.innerHTML = `
    <div class="row between" style="margin-bottom:12px">
      <div>
        <h1>Mes installations</h1>
        <p class="muted small" style="margin:0">${sites.length} dossier${sites.length > 1 ? "s" : ""} enregistré${sites.length > 1 ? "s" : ""} sur cet appareil</p>
      </div>
    </div>

    ${attente ? `
    <div class="warn-box" style="margin:0 0 12px">
      <strong>Plan analysé reçu de VisionElec</strong>
      <p class="small muted" style="margin:6px 0">
        ${attente.pieces.length} pièce(s) · ${(attente.pointsSuggeres || []).length} point(s) suggéré(s) · ${(attente.ouvertures || []).length} ouverture(s) détectée(s)
      </p>
      <div class="row" style="margin-top:0">
        <button class="btn primary small" id="importVision">Ouvrir dans DimPlan</button>
        <button class="btn ghost small" id="ignorerVision">Ignorer</button>
      </div>
    </div>` : ""}

    <button class="btn primary block" id="nouveauSite">＋ Nouvelle installation</button>

    <div class="site-list" style="margin-top:14px">
      ${sites.length ? sites.map((s) => `
        <div class="site-item" data-site="${s.id}">
          <span class="avatar" aria-hidden="true">🏠</span>
          <span class="grow">
            <strong>${echapper(s.nom)}</strong>
            <small>${echapper(s.client || "Client non renseigné")}${s.quartier ? " · " + echapper(s.quartier) : ""}</small>
            <small style="display:block">${(s.tableau && s.tableau.modules ? s.tableau.modules.length : 0)} module(s) · ${(s.points || []).length} point(s) · ${(s.boites || []).length} boîte(s)</small>
          </span>
          <button class="btn icon ghost" data-suppr="${s.id}" aria-label="Supprimer ${echapper(s.nom)}">🗑</button>
        </div>`).join("") : `
        <div class="empty">
          <span class="big" aria-hidden="true">🗂️</span>
          Aucune installation pour l'instant.<br />
          Créez un dossier, photographiez le plan du client, puis enregistrez le tableau.
        </div>`}
    </div>

    <p class="tiny muted" style="margin-top:18px">
      Les dossiers restent sur cet appareil. Pensez à exporter une sauvegarde avant de changer de téléphone.
    </p>
    <div class="row" style="margin-top:8px">
      <button class="btn ghost small" id="importer">Importer un dossier (.json)</button>
      <input type="file" id="fichierImport" accept="application/json" class="hidden" />
    </div>
  `;

  $("#nouveauSite").addEventListener("click", feuilleNouveauSite);

  if (attente) {
    $("#importVision").addEventListener("click", () => importerAnalyseVision(attente));
    $("#ignorerVision").addEventListener("click", () => {
      oublierAttenteVision();
      toast("Analyse ignorée");
      vueSites();
    });
  }

  $$("[data-site]").forEach((el) => {
    el.addEventListener("click", async (ev) => {
      if (ev.target.closest("[data-suppr]")) return;
      await ouvrirSite(el.dataset.site);
    });
  });

  $$("[data-suppr]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const s = sites.find((x) => x.id === btn.dataset.suppr);
      if (!s) return;
      if (!confirm(`Supprimer définitivement « ${s.nom} » ?`)) return;
      await Store.supprimer(s.id);
      toast("Dossier supprimé");
      vueSites();
    });
  });

  $("#importer").addEventListener("click", () => $("#fichierImport").click());
  $("#fichierImport").addEventListener("change", async (ev) => {
    const fichier = ev.target.files[0];
    if (!fichier) return;
    try {
      const site = JSON.parse(await fichier.text());
      if (!site || !site.id) throw new Error("format");
      site.id = site.id + "-" + Date.now().toString(36);
      await Store.enregistrer(site);
      toast("Dossier importé");
      vueSites();
    } catch (e) {
      toast("Fichier illisible");
    }
  });
}

function feuilleNouveauSite() {
  ouvrirFeuille({
    titre: "Nouvelle installation",
    contenu: `
      <div class="field"><label for="f-nom">Nom du site</label>
        <input id="f-nom" placeholder="Ex. Villa Zogona" autocomplete="off" /></div>
      <div class="field"><label for="f-client">Client</label>
        <input id="f-client" placeholder="Nom du client" autocomplete="off" /></div>
      <div class="field"><label for="f-quartier">Quartier / adresse</label>
        <input id="f-quartier" placeholder="Ex. Ouaga 2000" autocomplete="off" /></div>
      <div class="field"><label for="f-tel">Téléphone</label>
        <input id="f-tel" inputmode="tel" placeholder="+226 …" autocomplete="off" /></div>
      <div class="field"><label for="f-coffret">Coffret</label>
        <select id="f-coffret">
          ${MODELES_COFFRET.map((m) => `<option value="${m.id}">${m.nom}</option>`).join("")}
        </select>
      </div>
    `,
    actions: [
      { label: "Annuler", classe: "ghost" },
      {
        label: "Créer le dossier",
        classe: "primary",
        onClick: async (back) => {
          const nom = $("#f-nom", back).value.trim();
          if (!nom) { toast("Donnez un nom au site"); return false; }
          const modele = MODELES_COFFRET.find((m) => m.id === $("#f-coffret", back).value) || MODELES_COFFRET[1];
          const site = creerSite(nom, $("#f-client", back).value.trim(), $("#f-quartier", back).value.trim(), $("#f-tel", back).value.trim());
          site.tableau = { modele: modele.id, rangees: modele.rangees, largeur: modele.largeur, modules: [], pos: { x: 72, y: 55 } };
          await Store.enregistrer(site);
          await ouvrirSite(site.id);
        },
      },
    ],
  });
}

async function ouvrirSite(id) {
  const sites = await Store.tous();
  const trouve = sites.find((s) => s.id === id);
  if (!trouve) { toast("Dossier introuvable"); return vueSites(); }
  siteCourant = trouve;
  ongletActif = "plan";
  afficherOnglets();
}

/* ---------- Passage VisionElec → DimPlan ----------
   VisionElec (outil OpenCV) analyse la photo d'un plan puis propose
   « Exporter vers DimPlan ». L'analyse est déposée dans le stockage local
   partagé (même origine) ; DimPlan la reprend ici et la convertit en
   dossier complet : photo redressée, échelle, boîtes des pièces, points
   suggérés, circuits et liaisons de départ. Rien n'est écrasé. */

const CLE_ANALYSE_VISION = "visionelec-vers-dimplan";

function analyserValide(d) {
  return !!(d && d.format === "dimplan-plan-analyse-v1" && Array.isArray(d.pieces));
}

function lireAttenteVision() {
  try {
    const brut = localStorage.getItem(CLE_ANALYSE_VISION);
    if (!brut) return null;
    const d = JSON.parse(brut);
    return analyserValide(d) ? d : null;
  } catch (e) {
    return null;
  }
}

function oublierAttenteVision() {
  try { localStorage.removeItem(CLE_ANALYSE_VISION); } catch (e) {}
}

function bornerPlan(v, max) {
  return Math.max(4, Math.min(max - 4, v));
}

function siteDepuisAnalyseVision(d) {
  const date = new Date().toLocaleDateString("fr-FR");
  const site = creerSite("Plan analysé du " + date, "", "", "");

  /* Photo du plan redressée par VisionElec */
  site.plan.photo = d.imageRedressee || null;

  /* Échelles synthétiques : l'export est déjà dans le repère 1000 × 700
     de DimPlan, avec les mètres par unité calculés par VisionElec. */
  const ex = d.echelle && d.echelle.metresParUniteX > 0 ? d.echelle.metresParUniteX : null;
  const ey = d.echelle && d.echelle.metresParUniteY > 0 ? d.echelle.metresParUniteY : null;
  site.plan.echelle = {
    horizontale: ex ? { a: { x: 0, y: 0 }, b: { x: 1000, y: 0 }, metres: Math.round(1000 * ex * 1000) / 1000 } : null,
    verticale: ey ? { a: { x: 0, y: 0 }, b: { x: 0, y: 700 }, metres: Math.round(700 * ey * 1000) / 1000 } : null,
  };

  /* Circuits de départ : éclairage et prises */
  site.circuits = [
    { id: "cL", nom: "Éclairage", couleur: "#facc15", section: 1.5 },
    { id: "cP", nom: "Prises", couleur: "#38bdf8", section: 2.5 },
  ];

  const pieces = (d.pieces || []).filter((p) => p.largeur > 0 && p.hauteur > 0);

  /* Une boîte de dérivation par pièce, près de sa porte (ou à son centre
     s'il n'y a pas de porte connue), sans se superposer au point central. */
  const boitesPiece = pieces.map((p, i) => {
    const cx = p.centre && isFinite(p.centre.x) ? p.centre.x : p.x + p.largeur / 2;
    const cy = p.centre && isFinite(p.centre.y) ? p.centre.y : p.y + p.hauteur / 2;
    const x1 = p.x, y1 = p.y, x2 = p.x + p.largeur, y2 = p.y + p.hauteur;
    let bx = cx, by = cy;
    let porteProche = null, meilleure = Infinity;
    (d.ouvertures || []).forEach((o) => {
      if (o.type !== "porte" || !o.centre) return;
      if (o.centre.x < x1 - 25 || o.centre.x > x2 + 25 || o.centre.y < y1 - 25 || o.centre.y > y2 + 25) return;
      const dd = Math.hypot(o.centre.x - cx, o.centre.y - cy);
      if (dd < meilleure) { meilleure = dd; porteProche = o.centre; }
    });
    if (porteProche) {
      const vx = cx - porteProche.x, vy = cy - porteProche.y, L = Math.hypot(vx, vy) || 1;
      const pas = Math.min(30, L * 0.5);
      bx = porteProche.x + (vx / L) * pas;
      by = porteProche.y + (vy / L) * pas;
    }
    if (Math.hypot(bx - cx, by - cy) < 8) { bx = cx - 18; by = cy + 18; }
    const boite = { id: "B" + (i + 1), x: bornerPlan(bx, 1000), y: bornerPlan(by, 700), note: p.nom || "Pièce " + (i + 1) };
    site.boites.push(boite);
    return boite;
  });

  /* Points suggérés → vrais points typés */
  const correspondance = {
    lumiere: { type: "lumiere", circuitId: "cL" },
    prise: { type: "prise", circuitId: "cP" },
    interrupteur: { type: "interrupteur", circuitId: "cL" },
  };
  let nPoint = 0;
  (d.pointsSuggeres || []).forEach((ps) => {
    const c = correspondance[ps.type];
    if (!c) return;
    nPoint++;
    site.points.push({
      id: TYPES_POINTS[c.type].prefixe + nPoint,
      type: c.type,
      x: bornerPlan(ps.x, 1000),
      y: bornerPlan(ps.y, 700),
      circuitId: c.circuitId,
      note: ps.piece || "",
    });
  });

  /* Liaisons de départ, orthogonales au rendu : TD → BD → points */
  function lier(de, vers, circuitId) {
    const a = noeudParId(site, de), b = noeudParId(site, vers);
    if (!a || !b) return;
    if (Math.hypot(a.x - b.x, a.y - b.y) < 1) return;
    site.liaisons.push({
      id: "l" + (site.liaisons.length + 1),
      de, vers, circuitId,
      chemin: [{ x: a.x, y: a.y }, { x: b.x, y: b.y }],
    });
  }
  boitesPiece.forEach((b) => lier("T", b.id, "cL"));
  site.points.forEach((pt) => {
    let idx = -1;
    pieces.forEach((p, i) => {
      if (pt.x >= p.x && pt.x <= p.x + p.largeur && pt.y >= p.y && pt.y <= p.y + p.hauteur) idx = i;
    });
    if (idx < 0 && boitesPiece.length) {
      let bd = Infinity;
      boitesPiece.forEach((b, i) => {
        const dd = Math.hypot(b.x - pt.x, b.y - pt.y);
        if (dd < bd) { bd = dd; idx = i; }
      });
    }
    if (idx >= 0) lier(boitesPiece[idx].id, pt.id, pt.circuitId);
  });

  /* Cotes lues : simples annotations, affichées sur le plan */
  (d.cotesLues || []).slice(0, 20).forEach((c, i) => {
    site.plan.cotes.push({
      id: "cot" + Date.now() + i,
      a: { x: bornerPlan(c.x, 1000), y: bornerPlan(c.y, 700) },
      b: { x: bornerPlan(c.x + 40, 1000), y: bornerPlan(c.y, 700) },
      metres: c.valeur,
      label: c.texte || "",
    });
  });

  return site;
}

async function importerAnalyseVision(d) {
  if (!analyserValide(d)) { toast("Analyse illisible"); return; }
  const site = siteDepuisAnalyseVision(d);
  await Store.enregistrer(site);
  oublierAttenteVision();
  toast("Plan importé dans DimPlan");
  await ouvrirSite(site.id);
}
