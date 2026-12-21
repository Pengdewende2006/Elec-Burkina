# Elec-Burkina
Application pour électricien 

## Profils, responsables et candidatures

- **Modification de profil contrôlée** : un membre dépose sa demande, un
  administrateur la valide avant qu'elle ne devienne publique
  (`users/{uid}.pendingProfile`).
- **Responsables** : l'administrateur peut nommer un membre responsable avec un
  titre et une liste de travaux précis. Le rôle et les travaux sont visibles sur
  son profil.
- **Espace responsable** : les membres nommés disposent d'un onglet dédié qui
  n'ouvre que les outils correspondant à leurs travaux :
  - *Modération du fil* : file des signalements (traiter / classer sans suite) ;
  - *Validation des profils* : modifications de profil et
    dossiers de vérification (les inscriptions sont actives immédiatement) ;
  - *Gestion des missions* : suivi des demandes d'intervention ;
  - *Support aux membres* : annuaire et message direct ;
  - *Animation du réseau* : répartition des membres par ville ;
  - *Publication des mises à jour* : publication du paquet web préparé par
    GitHub.
- **Signalements** : chaque membre peut signaler une publication, un profil ou
  une demande depuis un bouton discret. Les signalements sont stockés dans
  `signalements/{id}` et examinés par les responsables de la modération.
- **Vérification guidée** : un électricien remplit un dossier en 4 étapes
  (identité, diplôme, expérience, engagement) dans `verifications/{uid}`. Un
  responsable attribue ensuite un niveau de confiance (1 identité, 2
  professionnel, 3 partenaire), affiché comme badge sur le profil.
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

## Demandes de dépannage et d'installation

- **Photos et budget** : le client joint jusqu'à 3 photos (compressées avant
  envoi) et un budget indicatif, affichés aux électriciens dans la liste et
  sur la carte des demandes.
- **Avis après intervention** : à la clôture, le client est invité à noter
  l'électricien (1 à 5 étoiles + commentaire). L'avis est lié à la demande
  (`demandes/{id}.avisClient`) et le bouton disparaît une fois noté.
- **WhatsApp** : depuis un profil ou une intervention acceptée, un bouton
  ouvre une discussion WhatsApp avec le numéro au format international
  (8 chiffres burkinabè préfixés par `226`).
- **Devis avant travaux** : une fois la demande acceptée, l'électricien
  attribué propose un montant et un détail (`devisMontant`, `devisTexte`,
  `devisStatut`). Le client accepte ou refuse ; l'électricien ne peut pas
  démarrer les travaux tant que le devis est en attente ou refusé. Chaque
  nouvelle proposition est conservée sur la demande et notifiée.
- **Suivi d'intervention** : quatre étapes visibles des deux côtés —
  *Acceptée → En route → Sur place → Terminée* (`etape`, `etapeAt`). Le client
  reçoit une notification à chaque avancement et peut suivre la frise depuis
  ses demandes.
- **Photos avant / après** : l'électricien attribué joint jusqu'à 3 photos
  avant et 3 photos après l'intervention (`photosAvant`, `photosApres`). Elles
  restent visibles sur la demande terminée comme preuve du travail.
- **Discussion liée à la demande** : le client et l'électricien attribué
  échangent dans la sous-collection `demandes/{id}/messages`. Le fil reste
  attaché au dossier (devis, étapes, photos, litige) même après la clôture.
  L'onglet *Messages* affiche le total des messages non lus de ces discussions
  (`messagesUnread` sur la demande) en plus des conversations directes.
- **Litiges** : une fois l'intervention terminée ou annulée, le client ou
  l'électricien attribué peut ouvrir un litige dans les 7 jours
  (`litigeStatut`, `litigeMotif`, `litigeDetails`). Les photos avant / après
  sont alors gelées jusqu'à la décision. Un membre chargé de la *Gestion des
  missions* prend le dossier en examen, puis le résout ou le rejette avec une
  décision motivée, notifiée aux deux parties.

## Publications et mises à jour

Chaque envoi sur `main` déclenche le workflow *Build Android APK*, qui :

1. construit l'interface (`build/`) et l'archive en `www.zip` ;
2. archive ce paquet web et l'APK signée dans une release GitHub
   `v1.0.<numéro de build>`.

Dans l'onglet **Admin → Mise à jour de l'app**, le bouton *Publier cette
version* enregistre la release dans `appConfig/version`. Les téléphones
récupèrent ensuite :

- **le paquet web** (`bundleUrl`) : téléchargé dans l'application avec une
  barre de progression, puis l'interface redémarre seule — aucune
  installation à faire ;
- **l'APK** (`apkUrl`) : uniquement si la version contient des changements
  natifs (nouveau module, nouvelle permission), signalés par
  `minNativeCode` dans `appConfig/version`.

La toute première APK embarquant le module de mise à jour à chaud
(`@capgo/capacitor-updater`) doit être installée manuellement une seule
fois ; ensuite, les évolutions de l'interface arrivent automatiquement.

Si un paquet web ne démarre pas, le module de mise à jour revient tout seul
à la version précédente au lancement suivant (`notifyAppReady` dans
`src/index.js`).

Le téléchargement est retenté automatiquement trois fois (réseau mobile ou
propagation GitHub juste après la publication). Le bloc **Sur ce téléphone**
(Admin → Mise à jour) affiche la version active, la version publiée et, si
le téléphone est en retard, un bouton *Réessayer la mise à jour*. Une erreur
déjà résolue n'est plus affichée.

**Somme de contrôle obligatoire** : le module `@capgo/capacitor-updater`
refuse un téléchargement sans empreinte SHA-256. Le workflow calcule donc
celle de `www.zip` et l'inscrit dans les notes de la release
(`SHA256: …`) ; *Publier cette version* la recopie dans
`appConfig/version.bundleChecksum`. Une version publiée sans cette empreinte
ne peut pas être téléchargée : il faut la republier depuis une application
1.0.60 ou plus récente.

**Anciens téléphones (APK 1.0.55 à 1.0.59)** : leur code web ne transmet pas
encore cette empreinte, donc la mise à jour à chaud y échoue. Pour ne pas
les laisser bloqués, chaque publication fixe `minNativeCode` à **60 au
minimum** : ces téléphones reçoivent la fenêtre habituelle « nouvelle
version disponible » et installent l'APK une seule fois. Le compte, les
messages et les données sont conservés (même application, même signature).
Une fois en 1.0.60 ou plus, les mises à jour redeviennent automatiques.

## Tests des règles Firestore

Les règles de sécurité de `firestore.rules` sont vérifiées automatiquement
par une suite de tests exécutée dans l'émulateur Firestore.

```bash
npm run test:rules
```

Prérequis local : **Java 11+** (l'émulateur Firestore est une application Java).
Sur GitHub, les tests tournent automatiquement à chaque modification de
`firestore.rules` ou de `tests/rules.test.js` (workflow *Tests règles Firestore*).

