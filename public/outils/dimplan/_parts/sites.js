/* DimPlan — écran d'accueil : liste des installations */

async function vueSites() {
  const app = $("#app");
  const sites = await Store.tous();
  $("#boutonExport").classList.add("hidden");

  app.innerHTML = `
    <div class="row between" style="margin-bottom:12px">
      <div>
        <h1>Mes installations</h1>
        <p class="muted small" style="margin:0">${sites.length} dossier${sites.length > 1 ? "s" : ""} enregistré${sites.length > 1 ? "s" : ""} sur cet appareil</p>
      </div>
    </div>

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
