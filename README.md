# Elec-Burkina
Application pour électricien 

## Profils, responsables et candidatures

- **Modification de profil contrôlée** : un membre dépose sa demande, un
  administrateur la valide avant qu'elle ne devienne publique
  (`users/{uid}.pendingProfile`).
- **Responsables** : l'administrateur peut nommer un membre responsable avec un
  titre et une liste de travaux précis. Le rôle et les travaux sont visibles sur
  son profil.
- **Badge vérifié** : l'administrateur peut vérifier un membre.
- **Candidatures aux missions** : chaque mission accepte des candidatures
  (`posts/{postId}/candidatures`) ; l'auteur et l'administrateur voient la liste.
- **Avis et notes** : chaque membre peut noter un autre membre (1 à 5 étoiles,
  un avis par auteur) avec un commentaire (`users/{uid}/avis`). La moyenne et
  les avis sont affichés sur le profil.
- **Historique des notifications** : les notifications push sont aussi
  enregistrées dans `users/{uid}/notifications` et consultables via la cloche
  de l'en-tête (compteur non-lus, marquage lu).
- **Filtres annuaire** : les membres se filtrent par ville et par spécialité en
  plus de la recherche texte.

## Tests des règles Firestore

Les règles de sécurité de `firestore.rules` sont vérifiées automatiquement
par une suite de tests exécutée dans l'émulateur Firestore.

```bash
npm run test:rules
```

Prérequis local : **Java 11+** (l'émulateur Firestore est une application Java).
Sur GitHub, les tests tournent automatiquement à chaque modification de
`firestore.rules` ou de `tests/rules.test.js` (workflow *Tests règles Firestore*).

