/* DimPlan — écran Tableau : le coffret réel, module par module */

let protectionChoisie = null;
let modeTableau = "facade";

/* Règle de câblage retenue (terrain) : sur une rangée, un interrupteur
   différentiel alimente les modules situés à sa droite, jusqu'au
   différentiel suivant. Les modules avant le premier différentiel de
   la rangée ne sont pas protégés par un différentiel. */
function analyserCablage(site) {
  const parModule = {};
  const groupes = [];
  for (let r = 0; r < site.tableau.rangees; r++) {
    let courant = null;
    modulesRangee(site, r).forEach((m) => {
      if (m.classe === "diff") {
        courant = { rangee: r, diff: m, modules: [] };
        groupes.push(courant);
        parModule[m.uid] = { diff: m, protege: true };
      } else if (courant) {
        parModule[m.uid] = { diff: courant.diff, protege: true };
        courant.modules.push(m);
      } else {
        parModule[m.uid] = { diff: null, protege: false };
      }
    });
  }
  return { parModule, groupes };
}

function diffDuModule(site, module) {
  if (!module) return null;
  const analyse = analyserCablage(site);
  const entree = analyse.parModule[module.uid];
  return entree ? entree.diff : null;
}

function modulesRangee(site, rangee) {
  return site.tableau.modules.filter((m) => m.rangee === rangee).sort((a, b) => a.pos - b.pos);
}

function nomCircuitUnique(site, base) {
  const noms = site.circuits.map((c) => c.nom);
  if (!noms.includes(base)) return base;
  let i = 2;
  while (noms.includes(base + " " + i)) i++;
  return base + " " + i;
}

function creerCircuitPourModule(module) {
  const site = siteCourant;
  const modele = protectionParId(module.type);
  const circuit = nouveauCircuit(site, nomCircuitUnique(site, modele.circuit || "Circuit"), modele.section || 2.5);
  site.circuits.push(circuit);
  module.circuitId = circuit.id;
  return circuit;
}

function circuitDuModule(module) {
  return siteCourant.circuits.find((c) => c.id === module.circuitId) || null;
}

function poserModule(rangee, pos, typeId) {
  const site = siteCourant;
  const modele = protectionParId(typeId);
  const rangeeModules = modulesRangee(site, rangee);
  const deja = rangeeModules.reduce((n, m) => n + m.modules, 0);
  if (deja + modele.modules > site.tableau.largeur) {
    toast("Plus de place sur cette rangée");
    return;
  }
  const module = {
    uid: "m" + Date.now() + Math.floor(Math.random() * 999),
    type: modele.id,
    nom: modele.nom,
    classe: modele.classe,
    calibre: modele.calibre,
    section: modele.section,
    modules: modele.modules,
    rangee,
    pos,
  };
  rangeeModules.filter((m) => m.pos >= pos).forEach((m) => { m.pos += modele.modules; });
  site.tableau.modules.push(module);
  if (modele.classe === "disj") creerCircuitPourModule(module);
  persister();
  vueTableau($("#vue"));
}

function retirerModule(uid) {
  const site = siteCourant;
  const module = site.tableau.modules.find((m) => m.uid === uid);
  if (!module) return;
  const pointsLies = (site.points || []).filter((p) => p.circuitId === module.circuitId);
  if (pointsLies.length && !confirm(`Ce disjoncteur protège ${pointsLies.length} point(s). Les supprimer du circuit ?`)) return;
  site.tableau.modules = site.tableau.modules.filter((m) => m.uid !== uid);
  modulesRangee(site, module.rangee).filter((m) => m.pos > module.pos).forEach((m) => { m.pos -= module.modules; });
  if (module.circuitId) {
    site.circuits = site.circuits.filter((c) => c.id !== module.circuitId);
    site.liaisons = site.liaisons.filter((l) => l.circuitId !== module.circuitId);
    site.points.forEach((p) => { if (p.circuitId === module.circuitId) p.circuitId = null; });
  }
  persister();
  vueTableau($("#vue"));
}

function vueTableau(conteneur) {
  const site = siteCourant;
  const t = site.tableau;
  const total = t.modules.length;
  const libres = t.rangees * t.largeur - t.modules.reduce((n, m) => n + m.modules, 0);

  conteneur.innerHTML = `
    <div class="card">
      <div class="row between">
        <div>
          <h2 style="margin:0">Tableau électrique</h2>
          <p class="muted small" style="margin:2px 0 0">${total} protection(s) · ${libres} module(s) libre(s)</p>
        </div>
        <button class="btn small ghost" id="photoTableau">📷 Photo</button>
      </div>
      <div class="field" style="margin-top:10px">
        <label for="modeleCoffret">Coffret</label>
        <select id="modeleCoffret">
          ${MODELES_COFFRET.map((m) => `<option value="${m.id}" ${m.id === t.modele ? "selected" : ""}>${m.nom}</option>`).join("")}
        </select>
      </div>
      <div class="seg" role="tablist" aria-label="Affichage du tableau">
        <button class="seg-btn ${modeTableau === "facade" ? "is-on" : ""}" data-mode="facade" role="tab">Façade</button>
        <button class="seg-btn ${modeTableau === "cablage" ? "is-on" : ""}" data-mode="cablage" role="tab">Câblage</button>
        <button class="seg-btn ${modeTableau === "photo" ? "is-on" : ""}" data-mode="photo" role="tab">Photo${t.photo ? "" : " · aucune"}</button>
      </div>
      ${modeTableau === "photo" && !t.photo ? `<p class="tiny" style="color:var(--warn);margin:10px 0 0">Aucune photo du tableau : touchez « 📷 Photo » puis photographiez le coffret de face. Les modules resteront cliquables par-dessus la photo.</p>` : ""}
      ${modeTableau === "photo" && t.photo ? `<p class="tiny muted" style="margin:10px 0 0">Zones cliquables posées sur la photo réelle. Photographiez le tableau bien de face pour que les rangées correspondent.</p>` : ""}
    </div>

    <div class="section-title">Ajouter une protection</div>
    <div class="palette" id="palette">
      ${TYPES_PROTECTIONS.map((p) => `
        <button data-prot="${p.id}" class="${protectionChoisie === p.id ? "is-on" : ""}">
          <span class="mini-app ${p.classe}" aria-hidden="true"><i></i></span>
          ${p.court}
          <span>${p.modules} mod.</span>
        </button>`).join("")}
    </div>

    <div class="board-wrap">
      <div class="board-box ${modeTableau === "photo" && t.photo ? "avec-photo" : ""}" id="boardBox">
        ${modeTableau === "photo" && t.photo ? `<img class="photo-fond" src="${t.photo}" alt="Photo du tableau réel" />` : ""}
        <div class="coffret ${modeTableau === "photo" && t.photo ? "photo-mode" : ""}">
          <div class="coffret-head">
            <span class="coffret-brand">TABLEAU</span>
            <span class="coffret-nom">${echapper(site.nom || "")}</span>
          </div>
          <div class="board">
            ${Array.from({ length: t.rangees }).map((_, r) => `
              <div class="rangee-bloc" data-rangee="${r}">
                <div class="board-row" style="--cols:${t.largeur}">
                  ${cellulesRangee(r)}
                </div>
                <div class="bornier-strip">
                  <span class="bornier bornier-n" title="Bornier neutre">N</span>
                  <span class="bornier bornier-t" title="Bornier de terre">PE</span>
                </div>
              </div>`).join("")}
          </div>
        </div>
        ${modeTableau === "cablage" ? `<svg id="cablageSvg" class="cablage-layer" aria-hidden="true"></svg>` : ""}
      </div>
    </div>
    <p class="board-scroll-hint" id="boardHint">↔ Glissez la rangée pour voir tous les modules.</p>
    ${modeTableau === "cablage" ? `
      <div class="legend-cablage">
        <span><i style="background:#8a4b12"></i>Phase</span>
        <span><i style="background:#2563eb"></i>Neutre</span>
        <span><i style="background:repeating-linear-gradient(45deg,#65a30d 0 3px,#facc15 3px 6px)"></i>Terre</span>
        <span><i style="background:repeating-linear-gradient(90deg,#94a3b8 0 4px,transparent 4px 8px)"></i>Non protégé par différentiel</span>
      </div>
      <p class="tiny muted" style="margin-top:6px">Règle appliquée : sur chaque rangée, un différentiel alimente les modules à sa droite jusqu'au différentiel suivant. L'arrivée alimente le différentiel de sa rangée.</p>
    ` : `
      <p class="tiny muted" style="margin-top:8px">
        Touchez un module pour le modifier. Touchez un emplacement vide pour y poser la protection sélectionnée.
        L'ordre doit être celui du coffret réel, de gauche à droite.
      </p>
    `}
  `;

  $("#modeleCoffret").addEventListener("change", async (ev) => {
    const modele = MODELES_COFFRET.find((m) => m.id === ev.target.value);
    const utilises = t.modules.reduce((n, m) => n + m.modules, 0);
    if (utilises > modele.rangees * modele.largeur) {
      toast("Trop de modules pour ce coffret");
      ev.target.value = t.modele;
      return;
    }
    t.modele = modele.id;
    t.rangees = modele.rangees;
    t.largeur = modele.largeur;
    t.modules = t.modules.filter((m) => m.rangee < modele.rangees);
    await persister();
    vueTableau($("#vue"));
  });

  $("#photoTableau").addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.capture = "environment";
    input.addEventListener("change", () => redimensionnerEtStocker(input.files[0], 1400, async (dataUrl) => {
      site.tableau.photo = dataUrl;
      await persister();
      vueTableau($("#vue"));
      toast("Photo enregistrée");
    }));
    input.click();
  });

  $$("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      modeTableau = btn.dataset.mode;
      vueTableau($("#vue"));
    });
  });

  if (modeTableau === "cablage") {
    requestAnimationFrame(() => dessinerCablage());
  }

  $$("#palette [data-prot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      protectionChoisie = protectionChoisie === btn.dataset.prot ? null : btn.dataset.prot;
      vueTableau($("#vue"));
    });
  });

  $$("[data-cellule]").forEach((cell) => {
    cell.addEventListener("click", () => {
      if (!protectionChoisie) {
        toast("Choisissez d'abord une protection ci-dessus");
        return;
      }
      poserModule(Number(cell.dataset.rangee), Number(cell.dataset.pos), protectionChoisie);
    });
  });

  $$("[data-module]").forEach((el) => {
    el.addEventListener("click", () => feuilleModule(el.dataset.module));
  });

  const enveloppe = $(".board-wrap");
  const indice = $("#boardHint");
  if (enveloppe && indice && enveloppe.scrollWidth > enveloppe.clientWidth + 4) {
    indice.style.display = "block";
  }
}

function cellulesRangee(rangee) {
  const site = siteCourant;
  const largeur = site.tableau.largeur;
  const modules = modulesRangee(site, rangee);
  const cellules = [];
  const occupees = new Array(largeur + 2).fill(false);

  modules.forEach((m) => {
    for (let i = 0; i < m.modules; i++) occupees[m.pos + i] = true;
    const circuit = circuitDuModule(m);
    const estDiff = m.classe === "diff";
    const estArrivee = m.type === "arrivee";
    cellules.push({
      pos: m.pos,
      html: `<div class="slot-cell" style="grid-column:${m.pos} / span ${m.modules}">
        <div class="module ${m.classe} ${estArrivee ? "arrivee" : ""}" data-module="${m.uid}">
          <span class="term term-haut" aria-hidden="true"><i></i></span>
          <span class="manette" aria-hidden="true">
            ${estDiff ? `<span class="bouton-test" title="Bouton test">T</span>` : ""}
            ${estArrivee ? `<span class="bouton-i">I</span>` : ""}
          </span>
          <span class="label">${m.classe === "disj" ? m.calibre + " A" : echapper(protectionParId(m.type).court)}</span>
          ${estDiff ? `<span class="sous-label">40A · 30mA</span>` : ""}
          <span class="repere" style="color:${circuit ? couleurPapier(circuit.couleur) : "#4a5b74"}">${circuit ? echapper(circuit.nom.slice(0, 14)) : estDiff ? "Différentiel" : ""}</span>
          <span class="term term-bas" aria-hidden="true"><i></i></span>
        </div>
      </div>`,
    });
  });

  for (let p = 1; p <= largeur; p++) {
    if (occupees[p]) continue;
    const fin = cellules.length ? "" : "";
    cellules.push({
      pos: p,
      html: `<div class="slot-cell empty" data-cellule data-pos="${p}" data-rangee="${rangee}"
               style="grid-column:${p}" aria-label="Emplacement libre ${p}"></div>`,
    });
  }

  return cellules.map((c) => c.html).join("");
}

/* --- Calque de câblage (puissance : phase, neutre, terre) --- */

const CAB_PHASE = "#8a4b12";
const CAB_NEUTRE = "#2563eb";
const CAB_TERRE = "#65a30d";

function rectRelatif(el, boite, enveloppe) {
  const r = el.getBoundingClientRect();
  const b = boite.getBoundingClientRect();
  return {
    x: r.left - b.left + (enveloppe ? enveloppe.scrollLeft : 0),
    y: r.top - b.top + (enveloppe ? enveloppe.scrollTop : 0),
    largeur: r.width,
    hauteur: r.height,
    cx: r.left - b.left + (enveloppe ? enveloppe.scrollLeft : 0) + r.width / 2,
    haut: r.top - b.top + (enveloppe ? enveloppe.scrollTop : 0),
    bas: r.top - b.top + (enveloppe ? enveloppe.scrollTop : 0) + r.height,
  };
}

function dessinerCablage() {
  const site = siteCourant;
  const boite = $("#boardBox");
  const svg = $("#cablageSvg");
  if (!site || !boite || !svg) return;
  const enveloppe = $(".board-wrap");
  const analyse = analyserCablage(site);

  svg.setAttribute("viewBox", `0 0 ${boite.scrollWidth} ${boite.scrollHeight}`);
  svg.setAttribute("width", boite.scrollWidth);
  svg.setAttribute("height", boite.scrollHeight);
  svg.style.width = boite.scrollWidth + "px";
  svg.style.height = boite.scrollHeight + "px";

  const chemin = (points, couleur, trait) =>
    `<polyline points="${points.map((p) => p[0] + "," + p[1]).join(" ")}" fill="none" stroke="${couleur}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" ${trait ? `stroke-dasharray="${trait}"` : ""}/>`;
  const point = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${CAB_PHASE}"/>`;

  let html = "";
  const infos = {};
  site.tableau.modules.forEach((m) => {
    const el = boite.querySelector(`[data-module="${m.uid}"]`);
    if (el) infos[m.uid] = rectRelatif(el, boite, enveloppe);
  });

  const arrivee = site.tableau.modules.find((m) => m.type === "arrivee") || null;
  const infoArrivee = arrivee ? infos[arrivee.uid] : null;

  analyse.groupes.forEach((groupe) => {
    const infoDiff = infos[groupe.diff.uid];
    if (!infoDiff) return;
    const alimenta = groupe.modules.filter((m) => infos[m.uid]);
    const barY = infoDiff.haut - 13;

    /* Alimentation du différentiel */
    if (infoArrivee && arrivee.rangee === groupe.diff.rangee && arrivee.uid !== groupe.diff.uid) {
      const yBascule = Math.max(infoArrivee.bas, infoDiff.bas) + 12;
      html += chemin([[infoArrivee.cx, infoArrivee.bas], [infoArrivee.cx, yBascule], [infoDiff.cx, yBascule], [infoDiff.cx, infoDiff.haut]], CAB_PHASE);
    } else {
      html += chemin([[infoDiff.cx, infoDiff.haut - 16], [infoDiff.cx, infoDiff.haut]], CAB_PHASE);
      html += `<text x="${infoDiff.cx + 7}" y="${infoDiff.haut - 8}" font-size="10" fill="${CAB_PHASE}" font-weight="700">Ph amont</text>`;
    }

    /* Peigne : du différentiel vers les modules alimentés */
    if (alimenta.length) {
      const dernier = infos[alimenta[alimenta.length - 1].uid];
      html += chemin([[infoDiff.cx, infoDiff.haut], [infoDiff.cx, barY], [dernier.cx, barY], [dernier.cx, infos[alimenta[alimenta.length - 1].uid].haut]], CAB_PHASE);
      alimenta.forEach((m) => {
        const inf = infos[m.uid];
        html += point(inf.cx, barY);
        if (m.uid !== alimenta[alimenta.length - 1].uid) {
          html += chemin([[inf.cx, barY], [inf.cx, inf.haut]], CAB_PHASE);
        }
      });
    }
  });

  /* Modules non alimentés par un différentiel et arrivée */
  site.tableau.modules.forEach((m) => {
    const inf = infos[m.uid];
    if (!inf) return;
    const entree = analyse.parModule[m.uid];
    if (m.classe === "disj" && !(entree && entree.protege)) {
      html += chemin([[inf.cx, inf.haut - 14], [inf.cx, inf.haut]], "#94a3b8", "5 4");
    }
    if (m.type === "arrivee") {
      html += chemin([[inf.cx, inf.haut - 16], [inf.cx, inf.haut]], CAB_PHASE);
      html += `<text x="${inf.cx + 7}" y="${inf.haut - 10}" font-size="10" fill="${CAB_PHASE}" font-weight="700">Arrivée</text>`;
    }
  });

  /* Sorties, neutre et terre, rangée par rangée */
  document.querySelectorAll(".rangee-bloc").forEach((bloc) => {
    const rangee = Number(bloc.dataset.rangee);
    const strip = bloc.querySelector(".bornier-strip");
    if (!strip) return;
    const rectStrip = rectRelatif(strip, boite, enveloppe);
    const disjs = modulesRangee(site, rangee).filter((m) => m.classe === "disj" && infos[m.uid]);
    const yNeutre = rectStrip.haut - 9;
    const yTerre = rectStrip.haut - 21;
    const ySortie = rectStrip.bas + 7;

    disjs.forEach((m) => {
      const inf = infos[m.uid];
      /* Sortie phase vers la charge (marron), pointe colorée du circuit */
      html += chemin([[inf.cx, inf.bas], [inf.cx, ySortie - 9]], CAB_PHASE);
      const circuit = circuitDuModule(m);
      html += chemin([[inf.cx, ySortie - 9], [inf.cx, ySortie]], circuit ? couleurPapier(circuit.couleur) : CAB_PHASE);
      /* Neutre : canal bleu + dérivations */
      html += chemin([[inf.cx + 8, inf.bas - 4], [inf.cx + 8, yNeutre]], CAB_NEUTRE);
      /* Terre : canal vert/jaune en tirets + dérivations */
      html += chemin([[inf.cx + 16, inf.bas - 4], [inf.cx + 16, yTerre]], CAB_TERRE, "6 3");
    });

    if (disjs.length) {
      const premier = infos[disjs[0].uid];
      const dernier = infos[disjs[disjs.length - 1].uid];
      html += chemin([[premier.cx + 8, yNeutre], [dernier.cx + 8, yNeutre]], CAB_NEUTRE);
      html += chemin([[premier.cx + 16, yTerre], [dernier.cx + 16, yTerre]], CAB_TERRE, "6 3");
      html += `<text x="${premier.cx - 4}" y="${yNeutre - 4}" font-size="10" fill="${CAB_NEUTRE}" font-weight="700">N</text>`;
      html += `<text x="${premier.cx - 4}" y="${yTerre - 4}" font-size="10" fill="${CAB_TERRE}" font-weight="700">PE</text>`;
    }

    /* Parafoudre : phase en haut, terre en bas */
    modulesRangee(site, rangee).filter((m) => m.type === "parafoudre" && infos[m.uid]).forEach((m) => {
      const inf = infos[m.uid];
      html += chemin([[inf.cx + 10, inf.bas], [inf.cx + 10, yTerre]], CAB_TERRE, "6 3");
    });
  });

  svg.innerHTML = html;
}

let resizeCablageBranche = false;
window.addEventListener("resize", () => {
  if (modeTableau === "cablage") requestAnimationFrame(dessinerCablage);
});

function feuilleModule(uid) {
  const site = siteCourant;
  const module = site.tableau.modules.find((m) => m.uid === uid);
  if (!module) return;
  const circuit = circuitDuModule(module);
  const disjoncteurs = TYPES_PROTECTIONS.filter((p) => p.classe === "disj");

  ouvrirFeuille({
    titre: module.classe === "disj" ? `Disjoncteur ${module.calibre} A` : protectionParId(module.type).nom,
    contenu: `
      ${circuit ? `<p class="small">Circuit : <strong style="color:${circuit.couleur}">${echapper(circuit.nom)}</strong></p>` : ""}
      ${module.classe === "disj" ? (() => {
        const diff = diffDuModule(site, module);
        return diff
          ? `<p class="small">Protégé par le différentiel de la rangée ${diff.rangee + 1} (position ${diff.pos}, 40 A / 30 mA).</p>`
          : `<p class="small" style="color:var(--warn)">Aucun différentiel en amont sur cette rangée : ce disjoncteur n'est pas protégé par un différentiel 30 mA.</p>`;
      })() : ""}
      ${module.classe === "disj" ? `
        <div class="field"><label for="m-cal">Calibre</label>
          <select id="m-cal">${disjoncteurs.map((d) => `<option value="${d.id}" ${d.calibre === module.calibre ? "selected" : ""}>${d.nom}</option>`).join("")}</select>
        </div>
        <div class="field"><label for="m-nom">Nom du circuit</label>
          <input id="m-nom" value="${circuit ? echapper(circuit.nom) : ""}" /></div>
        <div class="field"><label for="m-section">Section du câble (mm²)</label>
          <input id="m-section" type="number" step="0.5" value="${circuit ? circuit.section : module.section}" /></div>
      ` : `<p class="small muted">Ce module ne pilote pas directement un circuit dans cette version.</p>`}
      <p class="tiny muted">Emplacement : rangée ${module.rangee + 1}, position ${module.pos} · ${module.modules} module(s)</p>
    `,
    actions: [
      { label: "Supprimer", classe: "danger", onClick: () => { retirerModule(uid); } },
      {
        label: "Enregistrer",
        classe: "primary",
        onClick: (back) => {
          if (module.classe === "disj") {
            const cal = disjoncteurs.find((d) => d.id === $("#m-cal", back).value);
            if (cal) {
              module.type = cal.id;
              module.calibre = cal.calibre;
              module.section = cal.section;
              module.nom = cal.nom;
            }
            if (circuit) {
              circuit.nom = $("#m-nom", back).value.trim() || circuit.nom;
              circuit.section = Number($("#m-section", back).value) || circuit.section;
            }
          }
          persister();
          vueTableau($("#vue"));
          toast("Module mis à jour");
        },
      },
    ],
  });
}

/* Réduit une photo avant stockage */
function redimensionnerEtStocker(fichier, largeurMax, apres) {
  if (!fichier) return;
  const lecteur = new FileReader();
  lecteur.onload = () => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, largeurMax / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      apres(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.src = lecteur.result;
  };
  lecteur.readAsDataURL(fichier);
}
