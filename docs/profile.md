# Packages `kelec-profile` et `kelec-garage`

L'onglet « Compte » liste les voitures de l'utilisateur. Il permet de les réordonner,
de les renommer, de changer leur image (photo de l'utilisateur), de les supprimer et d'en ajouter une.

Il n'y a pas de « véhicule par défaut » : la **première voiture de la liste** est affichée en grand,
les autres sont dans « Mes véhicules » (grille de deux colonnes). En bas, deux boutons flottent sur le contenu, sans panneau :
« Ajouter un véhicule » (bouton plein) et, avec plusieurs voitures, « Modifier l'ordre » (rond, en verre sur iOS 26+).
Un fondu de la couleur du fond, derrière eux, efface les cartes qui défilent dessous.

- **`kelec-profile`** (feature) : l'écran, avec ses contrôleurs et ses vues.
- **`kelec-garage`** (domaine partagé) : les voitures de l'utilisateur. On y trouve la persistance du compte, les mots de passe,
  le modèle technique de chaque voiture, son image, les actions sur la liste et la déconnexion.
  Ce package est utilisé par Profile, et aussi par `Main` (chargement), la connexion (`kelec-login`), la page voiture,
  l'historique de charge (support V2G), le QuickSwitch et Réglages (déconnexion).

Pattern général : voir [packages-pattern.md](./packages-pattern.md).

## Invariant

**Un VIN est unique dans toute l'app, et chaque VIN a exactement un compte.** Toutes les actions identifient donc
une voiture par son VIN seul. Par exemple, `GarageService.deleteCar(vin)` retrouve le compte, et donc l'email, à partir du VIN.

## Structure

```
kelec-garage/                         (domaine partagé, importé via index.ts)
├── models/
│   └── userAccountFactory.ts   JSON stocké → UserAccount (RenaultAccount / HyundaiAccount / DemoAccount)
├── services/
│   ├── accountRepository.ts    load / save du compte (clés "account" + "kelecNextGen")
│   ├── passwordVault.ts        Mots de passe dans le stockage chiffré natif (clé <vin>_password)
│   ├── carTypeRepository.ts    Modèle technique de la voiture (<vin>/carType)
│   ├── carImageRepository.ts   Image de la voiture : get / save (+ envoi aux widgets natifs), peek (copie en mémoire), toImageUri,
│   │                           photo de l'utilisateur (saveCustom / restoreOriginal / hasCustom), subscribe (vues prévenues d'un changement)
│   ├── carPhotoSource.ts       Photo d'origine de l'image de l'utilisateur (fichier) et son cadrage (<vin>/customImageSource)
│   ├── connectedStatusRepository.ts   Connectivité Renault (connectedStatus) : get / save / date de dernière vérification
│   ├── connectedStatusRefresh.ts      Rafraîchissement du connectedStatus, au plus tous les 3 jours (couvre les voitures ajoutées avant)
│   ├── carChargingLimitRepository.ts  Limite de charge lue dans la voiture (<vin>/carChargingLimit) : get / save / clear
│   ├── carChargingLimitSync.ts        syncCarChargingLimit : appel soc-levels + enregistrement (voir « Limite de charge lue dans la voiture »)
│   ├── garageService.ts        reorderCars, renameCar, deleteCar (modifie le UserAccount + enregistre)
│   ├── session.ts              logOut : efface les identifiants du trousseau, tout le stockage local et le compte des widgets
│   └── carLabel.ts             carLabel (« modèle · plaque », ou « modèle · VIN » sans plaque), findCar (voiture du garage par VIN)
├── controllers/
│   └── useCarImage.ts          Hook : image d'une voiture (suit ses changements)
└── index.ts

kelec-profile/                        (feature)
├── controllers/
│   ├── useProfileController.ts Liste des voitures, ouverture de « Modifier l'ordre », actions (+ reloadUser), confirmation de suppression
│   ├── useReorderController.ts Ordre en cours de modification (enregistré seulement à la confirmation)
│   ├── useCarFlight.ts         Images de voiture qui volent entre la page compte et « Modifier l'ordre » (matched geometry)
│   ├── useCarImages.ts         Images de plusieurs voitures et leurs proportions, chargées d'un coup (avant le vol)
│   ├── useShownImages.ts       Images affichées sur la page compte, par place (la modale attend qu'elles le soient pour disparaître)
│   └── useRowPositions.ts      Position animée de chaque ligne de « Modifier l'ordre » (glisse jusqu'à sa nouvelle place)
├── services/
│   ├── carOrder.ts             moveItem / sameOrder (fonctions pures)
│   ├── flight.ts               placeBoxOn / containIn : position et échelle d'une image volante
│   ├── pickCarPhoto.ts         Galerie (react-native-image-picker) : photo réduite à 2048 px, base64 dans son format (un PNG garde sa transparence), avec ses dimensions
│   ├── cropGeometry.ts         coverSize / clampZoom / clampOffset / zoomAround : recadrage (fonctions pures, aussi worklets)
│   ├── captureCarPhoto.ts      Capture du cadre (react-native-view-shot), 640 px, toujours en PNG (transparence)
│   └── waitUntil.ts            Attente d'une condition, image par image, avec délai maximum
└── views/
    ├── ProfileView.tsx         Écran (onglet « Compte ») : grande carte, « Mes véhicules », barre du bas
    ├── ProfileHeader.tsx       Titre
    ├── FeaturedCarCard.tsx     Première voiture, en grand (image à gauche, nom et actions à droite)
    ├── CarTile.tsx             Une autre voiture, dans la grille de « Mes véhicules »
    ├── CarIdentity.tsx         Logo + constructeur, nom, plaque ou VIN
    ├── CarActions.tsx          Boutons « Renommer » (+ boîte de dialogue), « Image » (changeCarImageButton) et « Supprimer »
    ├── CarImage.tsx            Image de la voiture
    ├── ProfileActionsBar.tsx   Boutons du bas : « Ajouter un véhicule », « Modifier l'ordre » (GlassButton)
    ├── ReorderCarsModal.tsx    Écran « Modifier l'ordre » : monter / descendre, puis « Confirmer les modifications »
    ├── CarDialog.tsx           Fenêtre commune (icône, titre, croix, bouton « Confirmer »)
├── RenameCarDialog.tsx     « Renommer » : champ prérempli (testIDs carNameInput, carNameModalConfirm / carNameModalCancel)
├── DeleteCarDialog.tsx     « Supprimer » : demande de confirmation (deleteCarModalConfirm / deleteCarModalCancel)
├── CarPhotoCropDialog.tsx  Recadrage de la photo choisie : glisser / pincer, Carrée / Ronde (carPhotoCropFrame, carPhotoCropConfirm / carPhotoCropCancel, carPhotoShapeSquare / carPhotoShapeRound)
```

Il n'y a ni source ni Provider : Profile ne fait aucun appel réseau et ne dépend pas du constructeur.
Le modèle `UserAccount` reste dans `src/lib`, parce qu'il est utilisé dans toute l'app.

## Flux d'une action

1. La vue appelle le contrôleur (ex. `controller.renameCar(vin, name)`, ou `controller.saveOrder(vins)` à la confirmation de « Modifier l'ordre »).
2. `useProfileController` appelle `GarageService`, qui modifie le `UserAccount` puis l'enregistre (`AccountRepository.save`).
3. Le contrôleur appelle ensuite `reloadUser()` (`MainContext`) pour mettre toute l'app à jour.

La suppression passe d'abord par une alerte de confirmation. Les boutons sont dans l'ordre [annuler, confirmer], et les tests s'appuient sur cet ordre.

## Image de la voiture choisie par l'utilisateur

Le bouton « Image » ouvre la galerie (`pickCarPhoto`), puis la fenêtre de recadrage (`CarPhotoCropDialog`) :
on déplace et on zoome la photo dans un cadre carré, et on choisit la forme, carrée ou ronde.
Sans zoom, la photo est vue en entier (`fitSize`) : une photo plus large que haute (ou l'inverse) laisse des bandes vides,
transparentes, en haut et en bas. On peut zoomer jusqu'à `MAX_COVER_ZOOM` fois le zoom où elle couvre tout le cadre.
L'image enregistrée est une **capture du cadre** (`captureCarPhoto`, react-native-view-shot), toujours en PNG :
les bandes vides, les coins de la forme ronde et le fond d'un PNG transparent restent transparents (en JPEG, ils seraient noirs). La forme est donc dans l'image elle-même, et se voit partout sans code en plus
(page compte, QuickSwitch, carte, widgets), car elle est écrite sous la même clé `<vin>/image`.
`toImageUri` reconnaît le PNG à sa signature.
React Native ne sait pas découper une image : sans la capture, il aurait fallu recadrer dans chaque vue et dans le natif des widgets.
L'image du constructeur est mise de côté sous `<vin>/originalImage` (vide si la voiture n'en avait pas).
Si une photo est déjà affichée, une alerte propose [annuler, image d'origine, autre photo].

- `CarImageRepository.save` (ajout de la voiture, `kelec-login`) **garde la photo de l'utilisateur** : une voiture réajoutée
  ne la perd pas, seule l'image d'origine mise de côté est remplacée.
- Les vues qui affichent l'image (`useCarImage`) sont prévenues par `CarImageRepository.subscribe` : pas besoin de `reloadUser`.
- L'image enregistrée fait 640 px de côté, car elle est stockée en base64 et envoyée aux widgets.
- Les gestes (gesture-handler 3, `useSimultaneousGestures` pan + pinch) gardent toujours l'image sur tout le cadre (`clampOffset`).
  La fenêtre est un `Modal` : le contenu est dans son propre `GestureHandlerRootView` (nécessaire sur Android).
- **Reprendre le recadrage** : un appui sur l'image (page compte, `carImage-<vin>`) rouvre la fenêtre avec la photo d'origine
  et le dernier cadrage (zoom, décalage, forme). `saveCustom` les garde : la photo dans un fichier
  (`<Documents>/carPhotos/<vin>.jpg`, trop grande pour AsyncStorage sur Android), les dimensions et le cadrage sous `<vin>/customImageSource`.
  Le décalage est enregistré en fraction du côté du cadre, pour ne pas dépendre de la taille de l'écran.
  Sans source (image du constructeur, ou photo enregistrée avant), l'appui fait comme le bouton « Image ».
  `restoreOriginal` efface la source.

## Suppression d'une voiture

- Les identifiants enregistrés pour l'email du compte sont effacés (`RenaultCredentials.clearCredentials`), puis la voiture est retirée.
- **Les données locales de la voiture sont volontairement conservées** : historique de charge, image, caches…
  Elles sont réutilisées si la voiture est réimportée. Il ne faut pas les « nettoyer ».

## Stockage

| Clé | Contenu | Propriétaire |
|---|---|---|
| `<vin>/image` | Image de la voiture (base64 JPEG, ou PNG pour une image de l'utilisateur), aussi envoyée aux widgets natifs | `kelec-garage` (`CarImageRepository`) |
| `<vin>/originalImage` | Image du constructeur, mise de côté tant que l'utilisateur affiche sa propre photo (absente sinon, `''` si la voiture n'avait pas d'image) | `kelec-garage` (`CarImageRepository`) |
| `<vin>/customImageSource` | Dimensions et cadrage (`{ width, height, crop: { zoom, x, y, shape } }`) de la photo d'origine de l'image de l'utilisateur ; la photo est dans `<Documents>/carPhotos/<vin>.jpg` | `kelec-garage` (`CarPhotoSourceStore`) |
| `<vin>/connectedStatus` | `connectedStatus` Renault de la liste des véhicules, brut, enregistré à l'ajout puis rafraîchi tous les 3 jours | `kelec-garage` (`ConnectedStatusRepository`) |
| `<vin>/connectedStatusCheckedAt` | Date (ms) de la dernière réponse de l'API pour ce VIN, avec ou sans `connectedStatus` | `kelec-garage` (`ConnectedStatusRepository`) |
| `account` | `UserAccount` (liste des voitures), **sans mot de passe**. L'ancien champ `selectedCar` (voiture par défaut) n'est plus écrit ni lu | `kelec-garage` (`AccountRepository`) |
| `kelecNextGen` | Marqueur de la nouvelle interface d'ajout : sans lui, `load` ignore le compte | `kelec-garage` (`AccountRepository`) |
| `<vin>/carChargingLimit` | Limite de charge lue dans la voiture (`{ socTarget, lastEnergyUpdateTimestamp? }`), Renault / Dacia / Alpine / démo. Absente si la voiture ne la remonte pas. Lue par la page voiture et l'écran du modèle. |
| `<vin>/carType` | Modèle technique de la voiture (batterie, puissances, V2G…) | `kelec-garage` (`CarTypeRepository`) |
| `<vin>_password` (stockage chiffré natif) | Mot de passe du compte. **Nom à ne pas changer** : lu par les widgets et l'intent Siri | `kelec-garage` (`PasswordVault`) |
| `account` (stockage partagé natif) | Même JSON sans mot de passe, pour les widgets | `kelec-garage` (via `saveNativeAccount`) |

## Enregistrement du compte

`AccountRepository.save(user)` :
1. écrit chaque mot de passe dans le stockage chiffré (`<vin>_password`), en **attendant** la fin de l'écriture ;
2. crée une **copie JSON sans mot de passe** ;
3. envoie cette copie aux widgets (`saveNativeAccount`) et l'enregistre dans AsyncStorage.

Le compte en mémoire n'est pas modifié.

`AccountRepository.load()` reconstruit le compte (`buildUserAccount`) avec les mots de passe du stockage chiffré.
Si un mot de passe n'y est pas encore (anciennes versions, où il était stocké en clair), il est repris depuis le JSON puis le compte est réenregistré (migration).

## Historique du refactor

### PR « account » (persistance du compte)

- `storageHandler.saveAccount` / `loadAccount` / `buildUserAccount` ont été remplacés par `AccountRepository` et `buildUserAccount`,
  `getCarType` / `setCarType` par `CarTypeRepository`, et `logOut` par `logOut` (kelec-garage). `loadCarMaker`, inutilisé, a été supprimé.
- **Correctif de sécurité** : `saveNativeAccount` lançait l'écriture chiffrée des mots de passe dans un `forEach(async …)` non attendu,
  puis écrivait tout de suite le JSON du compte dans le stockage partagé des widgets, qui n'est **pas chiffré**. Ce JSON contenait donc
  les mots de passe en clair, à chaque enregistrement. Désormais, les mots de passe sont écrits (et attendus) dans le stockage chiffré,
  et seule une copie sans mot de passe est envoyée aux widgets. `saveNativeAccount` ne fait plus qu'écrire ce JSON.
  Les JSON déjà présents sur les téléphones sont nettoyés au prochain enregistrement du compte (pas de réécriture forcée au démarrage, choix assumé).
- **Déconnexion** : elle efface maintenant aussi le stockage chiffré de chaque voiture (`<vin>_password`, `jwt_<email>`, `cookieValue_<email>`).
  Avant, ces identifiants restaient dans le trousseau après la déconnexion. Un identifiant introuvable n'empêche pas la déconnexion (`Promise.allSettled`).
- Conséquence visible dans les tests : l'ajout d'une voiture n'entraîne plus qu'un seul enregistrement, au lieu de deux,
  puisque le rechargement trouve directement le mot de passe dans le stockage chiffré et n'a plus rien à migrer.

### PR « profile »

- `screen/loggedIn/ProfileTab/` (`ProfileView`, `CarRow`, `RenameModal`) a été déplacé dans `kelec-profile`.
  La logique métier (5 fois `currentUser.xxx()` + `saveAccount` + `reloadUser` dans les vues) est passée dans `GarageService` et `useProfileController`.
- **Image** : `storageHandler.storeImage` a été remplacé par `CarImageRepository`. La clé `<vin>/image`, qui était lue en dur à 3 endroits
  (`CarRow`, `QuickSwitchElementView`, `useCarProfile`), n'est plus accessible que via `kelec-garage`. C'est la première étape de la migration de `storageHandler`.
- `MoveDirection` était défini deux fois (`account.tsx` et `userAccount.tsx`) : il n'en reste qu'un, dans `account.tsx`.
- L'erreur TypeScript de `ProfileView.tsx` (`account.car` pouvant être `undefined`) est corrigée : les comptes sans voiture sont ignorés.
- **Animation de tremblement** : l'animation en cours était gardée dans une variable locale recréée à chaque rendu, donc jamais arrêtée
  proprement. Elle est maintenant gérée dans un effet avec nettoyage (`useShakeAnimation`).
- **Renommage** : la boîte de dialogue repart du nom actuel à chaque ouverture. Avant, elle gardait le texte saisi puis annulé.

### PR « redesign profile »

- Nouvelle maquette : la première voiture en grand, les autres en grille, la barre « Ajouter un véhicule » / « Modifier l'ordre » en bas.
  Le mode édition (crayon, cartes qui tremblent, flèches sur chaque carte) est remplacé par l'écran « Modifier l'ordre » :
  l'ordre n'est enregistré qu'à la confirmation (`GarageService.reorderCars`), et la fermeture l'annule.
- **Animation** : les lignes de « Modifier l'ordre » ont une hauteur fixe et sont placées en absolu. Quand l'ordre change,
  chacune glisse (`Animated.spring`, pilote natif) jusqu'à sa nouvelle place, et la voiture déplacée grossit légèrement et passe au-dessus.
- **Ouverture / fermeture** (`useCarFlight`) : les images des voitures passent de leur place sur la page compte à leur ligne
  dans « Modifier l'ordre » (matched geometry). `ProfileView` mesure ses images (`measureInWindow`, par place : 0 = grande carte),
  la modale calcule la place de l'image de chaque ligne (lignes de hauteur fixe). Une copie de chaque image vole (translate + scale
  uniforme, pilote natif) pendant que les vraies sont cachées des deux côtés. Le fond s'assombrit et les cartes de l'écran apparaissent en même temps.
  À la fermeture, chaque image revient à sa place sur la page compte : sa **nouvelle** place si l'ordre a été confirmé, l'ancienne sinon.
  Tant que l'écran est ouvert, la page compte garde ses images cachées (elles sont « dans » la modale).
  Les images sont chargées avant le départ (`useCarImages`), pour ne pas voler vides.
  **Pièges** : la liste est mesurée juste avant chaque vol (une image après la mise en page), pas dans `onLayout` ; l'en-tête prend sa marge
  du haut en JS (`useSafeAreaInsets` + `initialMetrics`), pas avec une `SafeAreaView` native qui l'applique parfois après la mesure
  (les images arrivaient trop haut puis sautaient). Les cadres (grande carte, grille, ligne) n'ont pas la même forme et chaque photo
  a ses proportions : on vole de la voiture **dessinée** à la voiture dessinée (`containIn`, avec les proportions lues par `Image.getSize`),
  sinon un léger décalage apparaissait selon la voiture placée dans chaque cadre.
  Après confirmation, une voiture qui change de place est un nouveau composant (ex. grille → grande carte) : son image est recréée.
  Pour éviter un flash (surtout sur Android, qui décode l'image) : `CarImageRepository` garde en mémoire les photos déjà lues (`peek`,
  utilisé par `useCarImage` au premier rendu), et les copies volantes restent posées à l'arrivée jusqu'à ce que la page compte
  affiche ses images à leur place (`onLoad`, par « place:VIN », 1 s maximum), puis la modale disparaît. Chaque ouverture crée un contenu neuf (`key`), même pendant une fermeture en cours. La modale est `statusBarTranslucent`
  pour que ses coordonnées soient celles de la fenêtre sur Android.
  `LayoutAnimation` n'a pas été retenu : avec la nouvelle architecture, réordonner des enfants est traité comme une suppression + création (fondu), pas comme un déplacement.
- `GarageService.moveCar` et `UserAccount.moveCar` sont remplacés par `reorderCars(vins)`.
- Les maquettes ont une poignée de glisser-déposer sur chaque ligne de « Modifier l'ordre » : elle n'est pas implémentée
  (pas de bibliothèque de gestes dans l'app). On réordonne avec les flèches.

## Tests

- `__tests__/packages/kelec-garage/account.test.ts` :
  - enregistrement : mots de passe dans le stockage chiffré, jamais dans le JSON ni pour les widgets ; compte en mémoire non modifié ;
  - chargement : bon type de compte, mots de passe, migration d'un ancien mot de passe en clair ;
  - `CarTypeRepository` ;
  - `logOut` : identifiants du trousseau effacés pour chaque voiture, et déconnexion effectuée même si un effacement échoue.
- `__tests__/packages/kelec-garage/garage.test.ts` :
  - actions de `GarageService`, dont la suppression : les identifiants sont effacés et les données conservées ;
  - un VIN inconnu ne fait rien ;
  - `CarImageRepository`, dont la photo de l'utilisateur (remplacement, retour à l'originale, voiture réajoutée, `useCarImage` mis à jour).
- `__tests__/packages/kelec-profile/` : `moveItem` / `sameOrder`, `placeBoxOn` / `containIn`, `waitUntil`, et les hooks
  (`useReorderController`, `useCarFlight`, `useCarImages`, `useShownImages`), `CarImage` (signalement « affichée »).
- `__tests__/ProfileView/ReorderTransition.test.tsx` : le vol des images, aller et retour (confirmation, annulation).
  jest ne met rien en page : `measureInWindow` est simulé et la mise en page de la liste est signalée à la main (`onLayout`).
- Tests d'intégration : `__tests__/ProfileView/ProfileView.test.tsx` (grande carte, « Modifier l'ordre » : monter, descendre, annuler ; suppression ; ajout)
  `RenameCar.test.tsx` et `CarImage.test.tsx` (galerie et capture simulées dans `jest.setup.js` ; les gestes ne se testent pas,
leur calcul est testé dans `cropGeometry.test.ts`).
