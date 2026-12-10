import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";
import App from "./App";
import { notifyAppReady } from "./update";

// Valide le paquet web courant auprès du module de mise à jour à chaud.
// Si une mise à jour vient d'être appliquée et fonctionne, elle est
// conservée ; sinon Android revient automatiquement à la version d'avant.
notifyAppReady();

// Démo locale : http://localhost:3000/?demo=1
// Chargée à la demande (chunk séparé) et jamais incluse dans le parcours réel.
const DemoApp = lazy(() => import("./demo/DemoApp"));
const modeDemo =
  process.env.NODE_ENV !== "production" &&
  new URLSearchParams(window.location.search).has("demo");

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    {modeDemo ? (
      <Suspense fallback={null}>
        <DemoApp />
      </Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>
);
