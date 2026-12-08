/**
 * Lance les tests des règles Firestore dans l'émulateur.
 *
 * Utilisé par `npm run test:rules` et par la CI GitHub Actions.
 * On passe par un script plutôt que par une commande npm contenant des
 * guillemets, pour rester fiable sous Windows comme sous Linux.
 */

const { spawnSync } = require("node:child_process");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
// La commande passée à `emulators:exec` doit rester un seul argument.
// On l'entoure de guillemets car le shell est utilisé sur toutes les plateformes.
const command = '"node --test tests/rules.test.js"';

const result = spawnSync(
  "firebase",
  [
    "emulators:exec",
    "--only",
    "firestore",
    "--project",
    "demo-elecburkina",
    command,
  ],
  {
    cwd: root,
    stdio: "inherit",
    shell: true,
    env: process.env,
  }
);

if (result.error) {
  console.error("Impossible de lancer firebase :", result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
