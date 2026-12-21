/* DimPlan — écran Plan : photo, points, boîtes, câbles */

let outilPlan = null;
let lienSource = null;
let echellePointA = null;
let echelleTypeChoisi = "horizontale";

/* Vue du plan (zoom deux doigts / molette, panoramique au glisser du fond) */
let planVue = { x: 0, y: 0, w: 1000, h: 700 };
const pointeursPlan = new Map();
let gestePlan = null;
let minuteurLongAppui = null;
let appuiLongFait = false;
let dernierPointerPlan = 0;

function vuePlan(conteneur) {
  const site = siteCourant;
  const boites = site.boites || [];
  const points = site.points || [];
  const sansCircuit = points.filter((p) => !p.circuitId).length;

  conteneur.innerHTML = `
    <div class="card" style="padding:12px">
      <div class="row between wrap">
        <div>
          <h2 style="margin:0">Plan de l'installation</h2>
          <p class="muted small" style="margin:2px 0 0">${points.length} point(s) · ${boites.length} boîte(s) · ${(site.liaisons || []).length} liaison(s)</p>
        </div>
        <div class="row">
          <button class="btn small ghost" id="btnPhoto">Photo du plan</button>
          <button class="btn small ghost" id="btnCadrage">Cadrage</button>
          <button class="btn small ghost" id="btnEchelle">Échelle</button>
          <button class="btn small ghost" id="btnVue" title="Réinitialiser le zoom du plan">⤢ Vue</button>
        </div>
      </div>

      <div class="row wrap" style="margin-top:10px;gap:6px">
        <button class="chip-btn ${filtreCircuit === null ? "is-on" : ""}" data-filtre="">Tous</button>
        ${site.circuits.map((c) => `
          <button class="chip-btn ${filtreCircuit === c.id ? "is-on" : ""}" data-filtre="${c.id}">
            <span class="dot" style="background:${c.couleur}"></span> ${echapper(c.nom)}
          </button>`).join("")}
      </div>
      ${sansCircuit ? `<p class="tiny" style="color:var(--warn);margin:8px 0 0">${sansCircuit} point(s) sans circuit : touchez-les pour les affecter.</p>` : ""}
      ${(() => {
        const f = facteursEchelle(site);
        if (f.xExact && !f.yExact) return `<p class="tiny" style="color:var(--warn);margin:8px 0 0">Échelle verticale manquante : le facteur horizontal est réutilisé pour les segments verticaux (mesurez un mur vertical pour corriger).</p>`;
        if (f.yExact && !f.xExact) return `<p class="tiny" style="color:var(--warn);margin:8px 0 0">Échelle horizontale manquante : le facteur vertical est réutilisé pour les segments horizontaux (mesurez un mur horizontal pour corriger).</p>`;
        return "";
      })()}
      ${!site.circuits.length ? `<div class="hint" style="margin-top:10px">Posez d'abord les protections dans l'onglet <strong>Tableau</strong> : chaque disjoncteur crée son circuit et sa couleur.</div>` : ""}
    </div>

    <div class="plan-stage" id="planStage" style="margin-top:10px">
      <svg id="planSvg" viewBox="0 0 1000 700" role="img" aria-label="Plan de l'installation"></svg>
    </div>

    <div class="plan-tools" id="planTools">
      <button class="tool ${!outilPlan ? "is-on" : ""}" data-outil="">
        <span class="g"><svg viewBox="-22 -22 44 44" width="24" height="24" aria-hidden="true"><circle cx="0" cy="0" r="7" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="0" cy="0" r="2.2" fill="currentColor"/></svg></span>Toucher
      </button>
      ${Object.entries(TYPES_POINTS).map(([id, t]) => `
        <button class="tool ${outilPlan === id ? "is-on" : ""}" data-outil="${id}">
          <span class="g">${symboleMini(id)}</span>${id === "vaetvient" ? "Va-et-vient" : t.nom.split(" ")[0]}
        </button>`).join("")}
      <button class="tool ${outilPlan === "boite" ? "is-on" : ""}" data-outil="boite">
        <span class="g"><svg viewBox="-22 -22 44 44" width="24" height="24" aria-hidden="true"><rect x="-13" y="-13" width="26" height="26" rx="5" fill="none" stroke="currentColor" stroke-width="3"/></svg></span>Boîte
      </button>
      <button class="tool ${outilPlan === "lien" ? "is-on" : ""}" data-outil="lien">
        <span class="g"><svg viewBox="-22 -22 44 44" width="24" height="24" aria-hidden="true"><polyline points="-14,10 0,-12 14,10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-14" cy="10" r="3.2" fill="currentColor"/><circle cx="14" cy="10" r="3.2" fill="currentColor"/></svg></span>Câble
      </button>
    </div>

    <p class="tiny muted" id="aidePlan" style="margin-top:4px">${texteAide()}</p>
  `;

  dessinerPlan($("#planSvg"), site, { editable: true, ordreParcours: filtreCircuit ? parcoursCircuit(site, filtreCircuit).map((n) => n.id) : null });
  appliquerVue($("#planSvg"));
  brancherSurfacePlan();

  $$("[data-filtre]").forEach((btn) => {
    btn.addEventListener("click", () => {
      filtreCircuit = btn.dataset.filtre || null;
      lienSource = null;
      vuePlan($("#vue"));
    });
  });

  $$("[data-outil]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const valeur = btn.dataset.outil || null;
      outilPlan = outilPlan === valeur ? null : valeur;
      lienSource = null;
      echellePointA = null;
      echelleApercu = null;
      vuePlan($("#vue"));
    });
  });

  $("#btnVue").addEventListener("click", () => {
    planVue = { x: 0, y: 0, w: 1000, h: 700 };
    appliquerVue($("#planSvg"));
  });

  $("#btnPhoto").addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.capture = "environment";
    input.addEventListener("change", () => redimensionnerEtStocker(input.files[0], 1600, async (dataUrl) => {
      site.plan.photo = dataUrl;
      await persister();
      vuePlan($("#vue"));
      toast("Photo du plan enregistrée");
    }));
    input.click();
  });

  $("#btnCadrage").addEventListener("click", feuilleCadrage);
  $("#btnEchelle").addEventListener("click", feuilleChoixEchelle);

  $("#aidePlan").innerHTML = texteAide();
}

function texteAide() {
  if (outilPlan === "lien") return lienSource
    ? `Partez de <strong>${echapper(lienSource)}</strong> : touchez le point suivant du même circuit. Touchez à nouveau le dernier point pour terminer.`
    : "Touchez le départ du câble : le tableau (T), une boîte ou un point.";
  if (outilPlan === "echelle") return echellePointA
    ? "Touchez la seconde extrémité, puis saisissez sa longueur réelle et vérifiez le type proposé (horizontale, verticale ou cote)."
    : `Mesure : ${libelleAxe(echelleTypeChoisi).toLowerCase()}. Touchez la première extrémité d'un mur dont vous connaissez la longueur.`;
  if (outilPlan === "boite") return "Touchez le plan pour poser une boîte de dérivation (B1, B2…).";
  if (outilPlan) return `Touchez le plan pour poser : ${TYPES_POINTS[outilPlan] ? TYPES_POINTS[outilPlan].nom : outilPlan}. Glissez le fond pour déplacer la vue, pincez pour zoomer.`;
  return "Toucher : ouvrir la fiche · Glisser : déplacer le tableau, un point, une boîte ou un coude de câble · Appui long sur un câble : ajouter un point de passage · Deux doigts : zoomer.";
}

function appliquerVue(svg) {
  if (!svg) return;
  svg.setAttribute("viewBox", `${planVue.x} ${planVue.y} ${planVue.w} ${planVue.h}`);
}

function coordonneesPlan(ev, svg) {
  const rect = svg.getBoundingClientRect();
  const x = planVue.x + ((ev.clientX - rect.left) / rect.width) * planVue.w;
  const y = planVue.y + ((ev.clientY - rect.top) / rect.height) * planVue.h;
  return { x: Math.round(borner(x, 8, 992)), y: Math.round(borner(y, 8, 692)) };
}

function redessinerPlanEditable() {
  const svg = $("#planSvg");
  if (!svg || !siteCourant) return;
  dessinerPlan(svg, siteCourant, {
    editable: true,
    ordreParcours: filtreCircuit ? parcoursCircuit(siteCourant, filtreCircuit).map((n) => n.id) : null,
  });
  appliquerVue(svg);
}

function arrondir5(v) {
  return Math.round(v / 5) * 5;
}

function majExtremitesLiaisons(site, id, pos) {
  (site.liaisons || []).forEach((l) => {
    if (!l.chemin || !l.chemin.length) return;
    if (l.de === id) l.chemin[0] = { x: pos.x, y: pos.y };
    if (l.vers === id) l.chemin[l.chemin.length - 1] = { x: pos.x, y: pos.y };
    /* Le nœud a bougé en diagonale : réinsère les coudes pour que le
       câble reste posé le long des murs. */
    if (l.de === id || l.vers === id) l.chemin = orthogonaliser(l.chemin, true);
  });
}

function deplacerNoeudVers(site, id, posBrute) {
  if (id === "T") {
    const dims = dimensionsTableau(site);
    const pos = {
      x: borner(arrondir5(posBrute.x), dims.largeur / 2 + 8, 1000 - dims.largeur / 2 - 8),
      y: borner(arrondir5(posBrute.y), dims.hauteur / 2 + 8, 700 - dims.hauteur / 2 - 8),
    };
    positionTableau(site);
    site.tableau.pos = pos;
    majExtremitesLiaisons(site, "T", pos);
    return pos;
  }
  const noeud = noeudParId(site, id);
  if (!noeud) return null;
  const pos = { x: borner(arrondir5(posBrute.x), 24, 976), y: borner(arrondir5(posBrute.y), 24, 676) };
  noeud.x = pos.x;
  noeud.y = pos.y;
  majExtremitesLiaisons(site, id, pos);
  return pos;
}

/* Rend un chemin strictement orthogonal : entre deux points diagonaux,
   insère le coude (x d'arrivée, y de départ), comme un câble posé le long
   des murs. */
function orthogonaliser(pts, nettoyer) {
  const sortie = [];
  pts.forEach((pt) => {
    const p = { x: arrondir5(pt.x), y: arrondir5(pt.y) };
    const dernier = sortie[sortie.length - 1];
    if (dernier && dernier.x !== p.x && dernier.y !== p.y) {
      sortie.push({ x: p.x, y: dernier.y });
    }
    if (!dernier || dernier.x !== p.x || dernier.y !== p.y) sortie.push(p);
  });
  if (!nettoyer) return sortie;
  /* Retire les points intermédiaires alignés sur un segment droit :
     sinon les déplacements successifs empilent les poignées. (Optionnel :
     un point ajouté par appui long sur un câble droit doit rester.) */
  return sortie.filter((p, i) => {
    if (i === 0 || i === sortie.length - 1) return true;
    const avant = sortie[i - 1];
    const apres = sortie[i + 1];
    const aligneH = avant.y === p.y && p.y === apres.y;
    const aligneV = avant.x === p.x && p.x === apres.x;
    return !(aligneH || aligneV);
  });
}

function deplacerPoigneeVers(site, liaison, indexDepart, baseDepart, posBrute) {
  const base = baseDepart.map((pt) => ({ x: pt.x, y: pt.y }));
  if (indexDepart < 1 || indexDepart > base.length - 2) return;
  base[indexDepart] = { x: borner(arrondir5(posBrute.x), 16, 984), y: borner(arrondir5(posBrute.y), 16, 684) };
  liaison.chemin = orthogonaliser(base);
  majExtremitesLiaisons(site, liaison.de, base[0]);
  majExtremitesLiaisons(site, liaison.vers, base[base.length - 1]);
}

function cibleGestuelle(ev) {
  const t = ev.target;
  if (!t || !t.closest) return { type: "fond" };
  const poignee = t.closest("[data-poignee]");
  if (poignee) return { type: "poignee", liaisonId: poignee.dataset.liaison, index: Number(poignee.dataset.index) };
  const noeud = t.closest("[data-noeud]");
  if (noeud) return { type: "noeud", id: noeud.dataset.noeud };
  const cote = t.closest("[data-cote]");
  if (cote) return { type: "cote", id: cote.dataset.cote };
  const ech = t.closest("[data-echelle]");
  if (ech) return { type: "echelle", axe: ech.dataset.echelle };
  const lia = t.closest("[data-liaison]");
  if (lia) return { type: "liaison", id: lia.dataset.liaison };
  return { type: "fond" };
}

function distanceDeuxDoigts() {
  const pts = Array.from(pointeursPlan.values());
  if (pts.length < 2) return 0;
  return Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY);
}

function centreDeuxDoigts(svg) {
  const pts = Array.from(pointeursPlan.values());
  const rect = svg.getBoundingClientRect();
  return {
    clientX: (pts[0].clientX + pts[1].clientX) / 2,
    clientY: (pts[0].clientY + pts[1].clientY) / 2,
    rect,
  };
}

function brancherSurfacePlan() {
  const svg = $("#planSvg");
  if (!svg || svg.dataset.branche) return;
  svg.dataset.branche = "1";

  svg.addEventListener("pointerdown", (ev) => {
    try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
    /* Protection : si un pointerup a été perdu (élément redessiné pendant
       le geste), les pointeurs orphelins ne doivent pas bloquer les
       touchers suivants en faux mode « deux doigts ». */
    const maintenant = Date.now();
    if (!gestePlan && maintenant - dernierPointerPlan > 900) pointeursPlan.clear();
    dernierPointerPlan = maintenant;
    pointeursPlan.set(ev.pointerId, { clientX: ev.clientX, clientY: ev.clientY });
    clearTimeout(minuteurLongAppui);
    appuiLongFait = false;

    if (pointeursPlan.size >= 2) {
      const c = centreDeuxDoigts(svg);
      gestePlan = {
        type: "pince",
        distanceDepart: distanceDeuxDoigts(),
        vueDepart: { ...planVue },
        ancre: coordonneesPlan({ clientX: c.clientX, clientY: c.clientY }, svg),
      };
      return;
    }

    const pos = coordonneesPlan(ev, svg);
    const info = cibleGestuelle(ev);
    const base = { posDepart: pos, clientDepart: { x: ev.clientX, y: ev.clientY }, moved: false };

    if (outilPlan === "echelle") {
      gestePlan = { type: "echelle", ...base };
      return;
    }
    if (info.type === "poignee" && !outilPlan) {
      const site = siteCourant;
      const liaison = (site.liaisons || []).find((l) => l.id === info.liaisonId);
      gestePlan = {
        type: "poignee", liaisonId: info.liaisonId, index: info.index,
        baseDepart: liaison ? cheminEffectif(site, liaison) : [], ...base,
      };
      minuteurLongAppui = setTimeout(() => retirerPointPassage(info.liaisonId, info.index), 550);
      return;
    }
    if (info.type === "noeud") {
      if (outilPlan === "lien") {
        gestePlan = { type: "tapNoeud", id: info.id, ...base };
      } else if (!outilPlan) {
        const noeud = noeudParId(siteCourant, info.id);
        gestePlan = { type: "noeud", id: info.id, noeudDepart: noeud ? { x: noeud.x, y: noeud.y } : pos, ...base };
      } else {
        gestePlan = { type: "ignore", ...base };
      }
      return;
    }
    if (info.type === "liaison" && !outilPlan) {
      gestePlan = { type: "liaison", id: info.id, ...base };
      minuteurLongAppui = setTimeout(() => ajouterPointPassage(info.id, pos), 550);
      return;
    }
    if (info.type === "cote" && !outilPlan) {
      gestePlan = { type: "coteExistante", id: info.id, ...base };
      return;
    }
    if (info.type === "echelle" && !outilPlan) {
      gestePlan = { type: "echelleExistante", axe: info.axe || "horizontale", ...base };
      return;
    }
    gestePlan = { type: "fond", vueDepart: { ...planVue }, ...base };
  });

  svg.addEventListener("pointermove", (ev) => {
    if (pointeursPlan.has(ev.pointerId)) pointeursPlan.set(ev.pointerId, { clientX: ev.clientX, clientY: ev.clientY });
    if (!gestePlan) return;
    const site = siteCourant;
    if (!site) return;

    if (gestePlan.type === "pince") {
      const dist = distanceDeuxDoigts();
      if (!dist || !gestePlan.distanceDepart) return;
      const c = centreDeuxDoigts(svg);
      const w = borner(gestePlan.vueDepart.w * (gestePlan.distanceDepart / dist), 180, 1000);
      planVue = {
        x: gestePlan.ancre.x - ((c.clientX - c.rect.left) / c.rect.width) * w,
        y: gestePlan.ancre.y - ((c.clientY - c.rect.top) / c.rect.height) * (w * 0.7),
        w,
        h: w * 0.7,
      };
      appliquerVue(svg);
      return;
    }

    const pos = coordonneesPlan(ev, svg);
    const ecartClient = Math.hypot(ev.clientX - gestePlan.clientDepart.x, ev.clientY - gestePlan.clientDepart.y);

    if (gestePlan.type === "echelle") {
      if (echellePointA) {
        echelleApercu = { a: echellePointA, b: pos };
        redessinerPlanEditable();
      }
      return;
    }

    if (ecartClient > 9) {
      gestePlan.moved = true;
      clearTimeout(minuteurLongAppui);
    }
    if (!gestePlan.moved) return;

    if (gestePlan.type === "noeud") {
      const dx = pos.x - gestePlan.posDepart.x;
      const dy = pos.y - gestePlan.posDepart.y;
      deplacerNoeudVers(site, gestePlan.id, { x: gestePlan.noeudDepart.x + dx, y: gestePlan.noeudDepart.y + dy });
      redessinerPlanEditable();
    } else if (gestePlan.type === "poignee") {
      const liaison = (site.liaisons || []).find((l) => l.id === gestePlan.liaisonId);
      if (liaison) {
        deplacerPoigneeVers(site, liaison, gestePlan.index, gestePlan.baseDepart, pos);
        redessinerPlanEditable();
      }
    } else if (gestePlan.type === "fond") {
      const rect = svg.getBoundingClientRect();
      const v = gestePlan.vueDepart;
      planVue = {
        x: borner(v.x - ((ev.clientX - gestePlan.clientDepart.x) / rect.width) * v.w, -250, 1250 - v.w),
        y: borner(v.y - ((ev.clientY - gestePlan.clientDepart.y) / rect.height) * v.h, -250, 950 - v.h),
        w: v.w,
        h: v.h,
      };
      appliquerVue(svg);
    }
  });

  const terminer = async (ev) => {
    pointeursPlan.delete(ev.pointerId);
    clearTimeout(minuteurLongAppui);
    if (gestePlan && gestePlan.type === "pince") { gestePlan = null; return; }
    if (!gestePlan || appuiLongFait) { gestePlan = null; return; }
    const geste = gestePlan;
    gestePlan = null;
    const pos = coordonneesPlan(ev, svg);

    if (geste.type === "noeud") {
      if (geste.moved) { await persister(); redessinerPlanEditable(); }
      else surClicNoeud(geste.id);
    } else if (geste.type === "tapNoeud") {
      if (!geste.moved) surClicNoeud(geste.id);
    } else if (geste.type === "poignee") {
      if (geste.moved) { await persister(); redessinerPlanEditable(); }
      else feuilleLiaison(geste.liaisonId);
    } else if (geste.type === "liaison") {
      if (!geste.moved) {
        if (liaisonSelectionnee === geste.id) feuilleLiaison(geste.id);
        else {
          liaisonSelectionnee = geste.id;
          noeudSelectionne = null;
          redessinerPlanEditable();
        }
      }
    } else if (geste.type === "echelle") {
      if (!geste.moved) traiterTapEchelle(pos);
    } else if (geste.type === "echelleExistante") {
      if (!geste.moved) feuilleEchelleExistant(geste.axe);
    } else if (geste.type === "coteExistante") {
      if (!geste.moved) feuilleCote(geste.id);
    } else if (geste.type === "fond") {
      if (!geste.moved) {
        if (outilPlan && outilPlan !== "lien") poserSurPlan(pos);
        else if (!outilPlan) { liaisonSelectionnee = null; redessinerPlanEditable(); }
      }
    }
  };
  svg.addEventListener("pointerup", terminer);
  svg.addEventListener("pointercancel", terminer);

  svg.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const ancre = coordonneesPlan(ev, svg);
    const rect = svg.getBoundingClientRect();
    const w = borner(planVue.w * Math.exp(ev.deltaY * 0.0012), 180, 1000);
    planVue = {
      x: ancre.x - ((ev.clientX - rect.left) / rect.width) * w,
      y: ancre.y - ((ev.clientY - rect.top) / rect.height) * (w * 0.7),
      w,
      h: w * 0.7,
    };
    appliquerVue(svg);
  }, { passive: false });
}

async function poserSurPlan(pos) {
  const site = siteCourant;
  if (outilPlan === "boite") {
    const boite = { id: prochainId(site, "B"), x: pos.x, y: pos.y, note: "" };
    site.boites.push(boite);
    await persister();
    noeudSelectionne = boite.id;
    vuePlan($("#vue"));
    toast(boite.id + " posée");
    return;
  }
  const type = TYPES_POINTS[outilPlan] ? outilPlan : "autre";
  site.points.push({
    id: prochainId(site, TYPES_POINTS[type].prefixe),
    type,
    x: pos.x,
    y: pos.y,
    circuitId: filtreCircuit || null,
    note: "",
  });
  await persister();
  vuePlan($("#vue"));
}

function traiterTapEchelle(pos) {
  if (!echellePointA) {
    echellePointA = pos;
    echelleApercu = { a: pos, b: pos };
    redessinerPlanEditable();
    toast("Premier repère posé : touchez la seconde extrémité");
    return;
  }
  const a = echellePointA;
  const b = pos;
  echellePointA = null;
  echelleApercu = null;
  feuilleNouvelleEchelle(a, b);
}

function libelleAxe(axe) {
  return axe === "verticale" ? "Échelle verticale" : axe === "cote" ? "Cote" : "Échelle horizontale";
}

function parseMetres(brut) {
  const v = Number(String(brut == null ? "" : brut).replace(",", ".").trim());
  return v > 0 ? v : null;
}

function demarrerMesure(type) {
  fermerFeuille();
  echelleTypeChoisi = type;
  outilPlan = "echelle";
  echellePointA = null;
  echelleApercu = null;
  lienSource = null;
  vuePlan($("#vue"));
  toast(type === "cote" ? "Touchez les deux extrémités de la cote" : "Touchez les deux extrémités de l'échelle " + (type === "verticale" ? "verticale" : "horizontale"));
}

function feuilleChoixEchelle() {
  const site = siteCourant;
  const ech = normaliserEchelles(site);
  const etat = (ref) => referenceValide(ref) ? nombre(ref.metres) + " m" : "non définie";
  ouvrirFeuille({
    titre: "Mesures du plan",
    contenu: `
      <p class="small muted">Deux échelles de référence — une horizontale, une verticale — servent aux calculs. Les cotes sont des annotations affichées, sans effet sur les calculs.</p>
      <button class="btn block" data-mesure-type="horizontale" style="margin-top:10px">↔ ${libelleAxe("horizontale")} · ${etat(ech.horizontale)}</button>
      <button class="btn block" data-mesure-type="verticale" style="margin-top:8px">↕ ${libelleAxe("verticale")} · ${etat(ech.verticale)}</button>
      <button class="btn block ghost" data-mesure-type="cote" style="margin-top:8px">Ajouter une cote (${(site.plan.cotes || []).length} enregistrée(s))</button>
    `,
    actions: [{ label: "Fermer", classe: "ghost" }],
  });
  $$("[data-mesure-type]").forEach((btn) => {
    btn.addEventListener("click", () => demarrerMesure(btn.dataset.mesureType));
  });
}

function feuilleNouvelleEchelle(a, b) {
  const site = siteCourant;
  const ech = normaliserEchelles(site);
  const detecte = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y) ? "horizontale" : "verticale";
  const typeInitial = echelleTypeChoisi === "cote" ? "cote" : detecte;
  const nomType = (t) => t === "cote" ? "Ajouter la cote" : "Enregistrer l'échelle";
  ouvrirFeuille({
    titre: "Longueur réelle du mur",
    contenu: `
      <div class="field"><label for="e-type">Type de mesure</label>
        <select id="e-type">
          <option value="horizontale" ${typeInitial === "horizontale" ? "selected" : ""}>Échelle horizontale (sert aux calculs)</option>
          <option value="verticale" ${typeInitial === "verticale" ? "selected" : ""}>Échelle verticale (sert aux calculs)</option>
          <option value="cote" ${typeInitial === "cote" ? "selected" : ""}>Cote simple (annotation)</option>
        </select>
      </div>
      <div id="e-avertissement"></div>
      <div class="field"><label for="e-metres">Longueur entre les deux repères (mètres)</label>
        <input id="e-metres" type="text" inputmode="decimal" placeholder="Ex. 4,2" /></div>
      <div class="field hidden" id="e-champ-label"><label for="e-label">Nom de la cote (facultatif)</label>
        <input id="e-label" type="text" placeholder="Ex. mur salon" /></div>
      <p class="tiny muted">Les échelles horizontale et verticale servent au calcul des longueurs de câbles et des chutes de tension. Une cote simple ne change aucun calcul.</p>
    `,
    actions: [
      { label: "Annuler", classe: "ghost" },
      {
        label: nomType(typeInitial),
        classe: "primary",
        onClick: async (back) => {
          const type = $("#e-type", back).value;
          const metres = parseMetres($("#e-metres", back).value);
          if (!metres) { toast("Saisissez une longueur en mètres"); return false; }
          const echActuelle = normaliserEchelles(site);
          if (type === "cote") {
            site.plan.cotes.push({
              id: "cot" + Date.now(),
              a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, metres,
              label: $("#e-label", back).value.trim(),
            });
            toast("Cote ajoutée");
          } else {
            echActuelle[type] = { a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, metres };
            toast(libelleAxe(type) + " enregistrée");
          }
          outilPlan = null;
          await persister();
          vuePlan($("#vue"));
        },
      },
    ],
  });

  const majType = (back) => {
    const type = $("#e-type", back).value;
    const existante = type !== "cote" ? normaliserEchelles(site)[type] : null;
    $("#e-avertissement", back).innerHTML = referenceValide(existante)
      ? `<div class="warn-box" style="margin:0 0 10px">Une échelle ${type === "verticale" ? "verticale" : "horizontale"} est déjà enregistrée (${nombre(existante.metres)} m). La valider remplacera l'ancienne mesure.</div>`
      : "";
    $("#e-champ-label", back).classList.toggle("hidden", type !== "cote");
    const bouton = back.querySelectorAll("[data-action]");
    if (bouton.length) bouton[bouton.length - 1].textContent = type === "cote" ? "Ajouter la cote" : referenceValide(existante) ? "Remplacer l'échelle" : "Enregistrer l'échelle";
  };
  const back = document.querySelector(".sheet-back");
  if (back) {
    $("#e-type", back).addEventListener("change", () => majType(back));
    majType(back);
  }
}

function feuilleEchelleExistant(axe) {
  const site = siteCourant;
  const ech = normaliserEchelles(site);
  const axeFinal = axe === "verticale" ? "verticale" : "horizontale";
  const ref = ech[axeFinal];
  if (!referenceValide(ref)) return;
  ouvrirFeuille({
    titre: libelleAxe(axeFinal),
    contenu: `
      <div class="field"><label for="e2-metres">Longueur réelle entre les deux repères (mètres)</label>
        <input id="e2-metres" type="text" inputmode="decimal" value="${ref.metres}" /></div>
      <p class="tiny muted">Cette échelle sert au calcul des longueurs dans son axe. Touchez « Échelle » puis les deux extrémités pour refaire la mesure.</p>
    `,
    actions: [
      { label: "Supprimer", classe: "danger", onClick: async () => {
        normaliserEchelles(site)[axeFinal] = null;
        await persister();
        vuePlan($("#vue"));
        toast("Échelle supprimée");
      } },
      {
        label: "Enregistrer",
        classe: "primary",
        onClick: async (back) => {
          const metres = parseMetres($("#e2-metres", back).value);
          if (!metres) { toast("Saisissez une longueur en mètres"); return false; }
          ref.metres = metres;
          await persister();
          vuePlan($("#vue"));
          toast("Échelle mise à jour");
        },
      },
    ],
  });
}

function feuilleCote(id) {
  const site = siteCourant;
  const cote = (site.plan.cotes || []).find((c) => c.id === id);
  if (!cote) return;
  ouvrirFeuille({
    titre: "Cote",
    contenu: `
      <div class="field"><label for="ct-label">Nom (facultatif)</label>
        <input id="ct-label" type="text" value="${echapper(cote.label || "")}" placeholder="Ex. mur salon" /></div>
      <div class="field"><label for="ct-metres">Longueur réelle (mètres)</label>
        <input id="ct-metres" type="text" inputmode="decimal" value="${cote.metres}" /></div>
      <p class="tiny muted">Une cote est une annotation affichée sur le plan ; elle ne modifie pas les calculs de longueurs.</p>
    `,
    actions: [
      { label: "Supprimer", classe: "danger", onClick: async () => {
        site.plan.cotes = site.plan.cotes.filter((c) => c.id !== id);
        await persister();
        vuePlan($("#vue"));
        toast("Cote supprimée");
      } },
      {
        label: "Enregistrer",
        classe: "primary",
        onClick: async (back) => {
          const metres = parseMetres($("#ct-metres", back).value);
          if (!metres) { toast("Saisissez une longueur en mètres"); return false; }
          cote.metres = metres;
          cote.label = $("#ct-label", back).value.trim();
          await persister();
          vuePlan($("#vue"));
          toast("Cote mise à jour");
        },
      },
    ],
  });
}

async function retirerPointPassage(liaisonId, index) {
  const site = siteCourant;
  const liaison = (site.liaisons || []).find((l) => l.id === liaisonId);
  if (!liaison) return;
  const pts = cheminEffectif(site, liaison);
  if (pts.length <= 3) { toast("Ce câble a un seul coude : ajoutez d'abord un point (appui long sur le câble)"); return; }
  pts.splice(index, 1);
  liaison.chemin = orthogonaliser(pts);
  appuiLongFait = true;
  await persister();
  redessinerPlanEditable();
  toast("Point de passage retiré");
}

async function ajouterPointPassage(liaisonId, pos) {
  const site = siteCourant;
  const liaison = (site.liaisons || []).find((l) => l.id === liaisonId);
  if (!liaison) return;
  const pts = cheminEffectif(site, liaison);
  let meilleur = null;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1];
    const q = pts[i];
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const t = (dx || dy) ? borner(((pos.x - p.x) * dx + (pos.y - p.y) * dy) / (dx * dx + dy * dy), 0.05, 0.95) : 0;
    const projete = { x: p.x + t * dx, y: p.y + t * dy };
    const dist = Math.hypot(pos.x - projete.x, pos.y - projete.y);
    if (!meilleur || dist < meilleur.dist) meilleur = { i, dist, p, q };
  }
  if (!meilleur) return;
  const { p, q } = meilleur;
  const nouveaux = [];
  if (p.x === q.x || p.y === q.y) {
    nouveaux.push(p.x === q.x ? { x: p.x, y: pos.y } : { x: pos.x, y: p.y });
  } else {
    nouveaux.push({ x: pos.x, y: p.y }, { x: pos.x, y: q.y });
  }
  pts.splice(meilleur.i, 0, ...nouveaux);
  liaison.chemin = orthogonaliser(pts);
  liaisonSelectionnee = liaisonId;
  appuiLongFait = true;
  await persister();
  redessinerPlanEditable();
  toast("Point de passage ajouté : glissez-le");
}

function feuilleLiaison(liaisonId) {
  const site = siteCourant;
  const liaison = (site.liaisons || []).find((l) => l.id === liaisonId);
  if (!liaison) return;
  const longueur = longueurLiaisonMetres(liaison, site);
  ouvrirFeuille({
    titre: `Câble ${liaison.de} → ${liaison.vers}`,
    contenu: `
      <p class="small muted">Glissez les poignées orange pour déplacer les coudes. Appui long sur une poignée : retirer le point. Appui long sur le câble : en ajouter un.</p>
      ${longueur != null ? `<p class="small">Longueur du câble : <strong>${nombre(longueur)} m</strong></p>` : ""}
      <div class="field"><label for="l-circuit">Circuit</label>
        <select id="l-circuit">
          <option value="">— sans circuit —</option>
          ${site.circuits.map((c) => `<option value="${c.id}" ${c.id === liaison.circuitId ? "selected" : ""}>${echapper(c.nom)}</option>`).join("")}
        </select>
      </div>
    `,
    actions: [
      { label: "Supprimer le câble", classe: "danger", onClick: async () => {
        site.liaisons = site.liaisons.filter((l) => l.id !== liaisonId);
        liaisonSelectionnee = null;
        await persister();
        vuePlan($("#vue"));
        toast("Câble supprimé");
      } },
      { label: "Enregistrer", classe: "primary", onClick: async (back) => {
        liaison.circuitId = $("#l-circuit", back).value || null;
        await persister();
        vuePlan($("#vue"));
      } },
    ],
  });
}

function surClicNoeud(id) {
  /* En mode pose ou échelle, toucher un élément existant n'ouvre rien :
     le geste sert à poser / mesurer, jamais à ouvrir une fiche. */
  if (outilPlan === "echelle") return;
  if (outilPlan && outilPlan !== "lien") return;
  if (outilPlan === "lien") {
    traiterLien(id);
    return;
  }
  noeudSelectionne = id;
  ouvrirFeuilleNoeud(id);
}

async function traiterLien(id) {
  const site = siteCourant;
  if (!lienSource) {
    lienSource = id;
    redessinerPlanEditable();
    $("#aidePlan").innerHTML = texteAide();
    return;
  }
  if (lienSource === id) {
    lienSource = null;
    $("#aidePlan").innerHTML = texteAide();
    return;
  }
  const a = noeudParId(site, lienSource) || { id: "T", x: 72, y: 55 };
  const b = noeudParId(site, id);
  if (!b) return;

  const circuitId = filtreCircuit
    || (b.circuitId || null)
    || (a.circuitId || null)
    || (site.circuits[0] ? site.circuits[0].id : null);

  site.liaisons = (site.liaisons || []).filter((l) => !(l.de === a.id && l.vers === b.id));
  site.liaisons.push({
    id: "l" + Date.now() + Math.floor(Math.random() * 99),
    circuitId,
    de: a.id,
    vers: b.id,
    chemin: [
      { x: a.x, y: a.y },
      { x: b.x, y: a.y },
      { x: b.x, y: b.y },
    ],
  });
  await persister();
  lienSource = id;
  redessinerPlanEditable();
  $("#aidePlan").innerHTML = texteAide();
  toast("Liaison " + a.id + " → " + b.id);
}

function feuilleCadrage() {
  const site = siteCourant;
  const p = site.plan;
  ouvrirFeuille({
    titre: "Cadrage du plan",
    contenu: `
      <div class="field">
        <label for="c-rot">Rotation : <span id="valRot">${p.rotation || 0}°</span></label>
        <input id="c-rot" type="range" min="-15" max="15" step="0.5" value="${p.rotation || 0}" />
      </div>
      <div class="field">
        <label for="c-zoom">Zoom : <span id="valZoom">${p.zoom || 1}</span></label>
        <input id="c-zoom" type="range" min="0.8" max="1.6" step="0.02" value="${p.zoom || 1}" />
      </div>
      <p class="tiny muted">Redressez la photo pour que les murs soient droits, puis ajustez le zoom pour remplir la zone.</p>
      ${p.photo ? `<button class="btn block ghost" id="c-supprPhoto" style="margin-top:6px">Retirer la photo</button>` : ""}
    `,
    actions: [
      { label: "Fermer", classe: "ghost" },
      { label: "Appliquer", classe: "primary", onClick: () => { persister(); vuePlan($("#vue")); } },
    ],
  });

  $("#c-rot").addEventListener("input", (ev) => {
    p.rotation = Number(ev.target.value);
    $("#valRot").textContent = p.rotation + "°";
    redessinerPlanEditable();
  });
  $("#c-zoom").addEventListener("input", (ev) => {
    p.zoom = Number(ev.target.value);
    $("#valZoom").textContent = p.zoom;
    redessinerPlanEditable();
  });
  const suppr = $("#c-supprPhoto");
  if (suppr) suppr.addEventListener("click", () => {
    p.photo = null;
    fermerFeuille();
    persister();
    vuePlan($("#vue"));
  });
}

function ouvrirFeuilleNoeud(id) {
  const site = siteCourant;
  if (id === "T") {
    const t = site.tableau || {};
    ouvrirFeuille({
      titre: "Tableau électrique",
      contenu: `
        <p class="small muted">Glissez la mini-façade sur le plan pour la placer à son emplacement réel : les câbles qui en partent suivent automatiquement.</p>
        <p class="small">${(t.modules || []).length} protection(s) · ${t.rangees || 2} rangée(s) · ${t.largeur || 13} modules par rangée</p>
      `,
      actions: [
        { label: "Fermer", classe: "ghost" },
        { label: "Ouvrir le tableau", classe: "primary", onClick: () => {
          ongletActif = "tableau";
          afficherOnglets();
        } },
      ],
    });
    return;
  }
  const boite = (site.boites || []).find((b) => b.id === id);
  const point = (site.points || []).find((p) => p.id === id);
  const noeud = boite || point;
  if (!noeud) return;

  const estBoite = !!boite;
  const type = estBoite ? null : TYPES_POINTS[point.type] || TYPES_POINTS.autre;

  ouvrirFeuille({
    titre: `${id} · ${estBoite ? "Boîte de dérivation" : type.nom}`,
    contenu: `
      ${estBoite ? "" : `
        <div class="field"><label for="n-circuit">Circuit</label>
          <select id="n-circuit">
            <option value="">— non affecté —</option>
            ${site.circuits.map((c) => `<option value="${c.id}" ${c.id === point.circuitId ? "selected" : ""}>${echapper(c.nom)}</option>`).join("")}
          </select>
        </div>`}
      <div class="field"><label for="n-note">Note</label>
        <input id="n-note" value="${echapper(noeud.note || "")}" placeholder="${estBoite ? "Ex. au-dessus de la porte" : "Ex. plan de travail"}" />
      </div>
      ${estBoite ? `<p class="small muted">Arrivées : ${(site.liaisons || []).filter((l) => l.vers === id).map((l) => l.de).join(", ") || "aucune"}<br />
        Départs : ${(site.liaisons || []).filter((l) => l.de === id).map((l) => l.vers).join(", ") || "aucun"}</p>` : ""}
    `,
    actions: [
      { label: "Supprimer", classe: "danger", onClick: () => supprimerNoeud(id) },
      {
        label: "Enregistrer",
        classe: "primary",
        onClick: (back) => {
          noeud.note = $("#n-note", back).value.trim();
          if (!estBoite) point.circuitId = $("#n-circuit", back).value || null;
          persister();
          noeudSelectionne = null;
          vuePlan($("#vue"));
        },
      },
    ],
  });
}

async function supprimerNoeud(id) {
  const site = siteCourant;
  const liees = (site.liaisons || []).filter((l) => l.de === id || l.vers === id);
  if (liees.length && !confirm(`${id} est relié à ${liees.length} câble(s). Supprimer le point et ses câbles ?`)) return;
  site.boites = (site.boites || []).filter((b) => b.id !== id);
  site.points = (site.points || []).filter((p) => p.id !== id);
  site.liaisons = (site.liaisons || []).filter((l) => l.de !== id && l.vers !== id);
  noeudSelectionne = null;
  liaisonSelectionnee = null;
  lienSource = null;
  await persister();
  vuePlan($("#vue"));
  toast(id + " supprimé");
}
