/* DimPlan — routeur et ossature des écrans */

let ongletActif = "plan";

const ONGLETS = [
  { id: "plan", nom: "Plan", icone: "🗺️" },
  { id: "tableau", nom: "Tableau", icone: "🗄️" },
  { id: "circuits", nom: "Circuits", icone: "⚡" },
  { id: "panne", nom: "Panne", icone: "🛠️" },
  { id: "fiche", nom: "Fiche", icone: "🖨️" },
];

function afficherOnglets() {
  const site = siteCourant;
  const app = $("#app");
  $("#boutonExport").classList.remove("hidden");

  app.innerHTML = `
    <div class="site-head">
      <div class="row between">
        <div class="grow">
          <h1>${echapper(site.nom)}</h1>
          <div class="meta">${echapper(site.client || "Client non renseigné")}${site.quartier ? " · " + echapper(site.quartier) : ""}</div>
        </div>
        <button class="btn icon ghost" id="optionsSite" aria-label="Options du dossier">⋯</button>
      </div>
    </div>

    <nav class="tabs" aria-label="Sections du dossier">
      ${ONGLETS.map((o) => `
        <button class="tab ${o.id === ongletActif ? "is-on" : ""}" data-onglet="${o.id}">
          <span aria-hidden="true">${o.icone}</span> ${o.nom}
        </button>`).join("")}
    </nav>

    <div id="vue"></div>
  `;

  $$("[data-onglet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ongletActif = btn.dataset.onglet;
      afficherOnglets();
    });
  });

  $("#optionsSite").addEventListener("click", feuilleOptionsSite);

  const vue = $("#vue");
  if (ongletActif === "plan") vuePlan(vue);
  else if (ongletActif === "tableau") vueTableau(vue);
  else if (ongletActif === "circuits") vueCircuits(vue);
  else if (ongletActif === "panne") vuePanne(vue);
  else vueFiche(vue);

  window.scrollTo(0, 0);
}

function feuilleOptionsSite() {
  const site = siteCourant;
  ouvrirFeuille({
    titre: "Dossier",
    contenu: `
      <div class="field"><label for="o-nom">Nom du site</label><input id="o-nom" value="${echapper(site.nom)}" /></div>
      <div class="field"><label for="o-client">Client</label><input id="o-client" value="${echapper(site.client)}" /></div>
      <div class="field"><label for="o-quartier">Quartier / adresse</label><input id="o-quartier" value="${echapper(site.quartier)}" /></div>
      <div class="field"><label for="o-tel">Téléphone</label><input id="o-tel" value="${echapper(site.tel)}" /></div>
      <p class="tiny muted">Créé le ${dateCourte(site.cree)} · modifié le ${dateCourte(site.modifie)}</p>
      <button class="btn block ghost" id="o-exporter">Exporter une sauvegarde</button>
      <button class="btn block danger" id="o-suppr" style="margin-top:8px">Supprimer ce dossier</button>
    `,
    actions: [
      { label: "Fermer", classe: "ghost" },
      {
        label: "Enregistrer",
        classe: "primary",
        onClick: async (back) => {
          site.nom = $("#o-nom", back).value.trim() || site.nom;
          site.client = $("#o-client", back).value.trim();
          site.quartier = $("#o-quartier", back).value.trim();
          site.tel = $("#o-tel", back).value.trim();
          await persister();
          afficherOnglets();
          toast("Dossier enregistré");
        },
      },
    ],
  });

  $("#o-exporter").addEventListener("click", () => exporterSite(site));
  $("#o-suppr").addEventListener("click", async () => {
    if (!confirm(`Supprimer « ${site.nom} » ?`)) return;
    await Store.supprimer(site.id);
    siteCourant = null;
    fermerFeuille();
    vueSites();
    toast("Dossier supprimé");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  $("#retourAccueil").addEventListener("click", () => {
    siteCourant = null;
    vueSites();
  });
  $("#boutonExport").addEventListener("click", () => siteCourant && exporterSite(siteCourant));
  /* VisionElec peut déposer une analyse pendant que DimPlan est ouvert :
     on rafraîchit l'accueil pour faire apparaître le bandeau d'import. */
  window.addEventListener("storage", (e) => {
    if (e.key === CLE_ANALYSE_VISION && !siteCourant) vueSites();
  });
  vueSites();
});
