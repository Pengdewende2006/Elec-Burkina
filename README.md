# Elec-Burkina
Application pour électricien 

## Tests des règles Firestore

Les règles de sécurité de `firestore.rules` sont vérifiées automatiquement
par une suite de tests exécutée dans l'émulateur Firestore.

```bash
npm run test:rules
```

Prérequis local : **Java 11+** (l'émulateur Firestore est une application Java).
Sur GitHub, les tests tournent automatiquement à chaque modification de
`firestore.rules` ou de `tests/rules.test.js` (workflow *Tests règles Firestore*).

