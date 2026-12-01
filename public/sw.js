// Service worker minimal d'ElecBurkina.
// Il rend l'application installable (critère du navigateur) sans mettre en
// cache le HTML : une nouvelle version publiée est donc toujours servie.
// Les notifications push sont gérées séparément par firebase-messaging-sw.js.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Gestionnaire de fetch volontairement en réseau seul.
self.addEventListener("fetch", () => {});
