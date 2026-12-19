# Natif Android : widget, bridge RN, préparation de Wear OS

Synthèse du refactor du code natif Android (6 octobre 2026) : le diagnostic de départ, les décisions prises,
et l'organisation qui en résulte. Pendant de [native-ios.md](native-ios.md).

Périmètre : le bridge React Native, le widget de l'écran d'accueil, sa configuration et son rafraîchissement,
les clients d'API Renault, l'app Wear OS. Hyundai reste hors périmètre (le widget Android ne gère que Renault group et la démo).

## Diagnostic de départ

~1 400 lignes de Java / Kotlin :

- **Duplication** : l'ouverture du stockage chiffré écrite 4 fois, la même donnée batterie enregistrée sous
  2 clés (`<vin>_batteryStatus` et `<vin>/carData`), Java et Kotlin mélangés pour le même rôle.
- **Bridge RN** différent de l'iOS : autres noms de méthodes, callbacks au lieu de promesses,
  `""` au lieu de `null` pour une clé absente.
- **Bugs** :
  - plantage de l'app si l'appel du kilométrage (cockpit) échoue (exception sortie d'une coroutine sans gestionnaire) ;
  - mot de passe exigé pour Renault alors que seul le cookie de session sert ;
  - `getEncrypted` renvoyait l'erreur (`"ERROR: …"`) comme une valeur ;
  - `SharedStorage.set` plantait sans activité (`getCurrentActivity()` nul) ;
  - chaque écriture (compte, préférences, image) relançait le réseau pour tous les widgets, et `refreshWidget()` ne faisait rien ;
  - « NE CHARGE PAS » affiché « EN CHARGE », « aucune voiture » affiché « connectez-vous », erreurs en anglais en dur ;
  - `widgetLogs` jamais écrit (export des logs vide sur Android).

## Décisions prises

| Sujet | Décision |
|---|---|
| Hyundai | **Hors périmètre** : le widget Android ne gère toujours que Renault group et la démo. |
| Nissan | **Hors périmètre**, comme Hyundai (`CarMaker.UNKNOWN`) : voir [nissan.md](./nissan.md). |
| Rendu du widget | **Jetpack Glance** (Compose) depuis l'ajout des tailles 2x2 / 4x2 et des widgets Tempo (8 octobre 2026). Le receiver `KelecMainWIdget` est gardé (il hérite de `GlanceAppWidgetReceiver`) : les widgets déjà posés restent. |
| Stockage chiffré | **Inchangé** : `EncryptedSharedPreferences` (`security-crypto`), fichier `DATA`, partagé avec les données en clair. |
| Vérification | Pas de build Gradle pendant le refactor : jest et `tsc`. La compilation et les tests sur appareil sont faits à la fin. |
| Code partagé | **Modules Gradle** `:carapi` et `:shared`, l'équivalent de `ios/Packages/RenaultApi` et `ios/Shared`, pour être réutilisés par l'app Wear OS. |
| Bridge RN | **Même module que l'iOS** (`RNSharedWidget`, mêmes méthodes) : `sharedPlatformsData.tsx` n'a plus de branche par plateforme pour le stockage. |
| Statut batterie | Écrit sous une seule clé (`<vin>_batteryStatus`). L'ancienne `<vin>/carData` est encore relue, plus écrite. |
| Images des voitures | Écrites par l'app RN (`<vin>/image`), affichées par les widgets 2x2 et 4x2 (réduites à 400 px de large). |
| Type de voiture | Écrit par l'app RN (`<vin>/carType`, même JSON que dans AsyncStorage : batterie, puissances AC/DC) à chaque sauvegarde du `CarType`. Pas encore lu sur Android. |
| Widgets Tempo | **Comme sur iOS** : Tempo du jour (avec les prix HP / HC) et Tempo 2 jours, en 4x2, la voiture à gauche. Client RTE porté dans `:carapi` (`RteApiClient`). |

## Organisation actuelle

```
android/
├── carapi/                 Kotlin pur (sans Android), testable en JUnit (`src/test`)
│   ├── RenaultApiClient    fetchStatus(vin) : jeton Gigya (cookie de session) → batterie → kilométrage (facultatif)
│   ├── RenaultServices     Retrofit Gigya / Kamereon, RenaultApiKeys (clés passées par l'app)
│   ├── RteApiClient        Calendrier Tempo de RTE (jeton OAuth puis tempo_like_calendars)
│   ├── Tempo               Deux derniers jours connus, couleurs et prix HP / HC (mêmes valeurs que iOS)
│   ├── BatteryStatus       Statut batterie (format JSON relu par l'app RN), BatteryStatus.demo(vin)
│   ├── DemoCar             Les 3 voitures de démo (mêmes VIN et valeurs que l'app RN et iOS)
│   └── ChargingState       État de charge à partir du chargingStatus brut
├── shared/                 Bibliothèque Android (com.kelec.shared), pour l'app et la future montre
│   ├── StorageKey          Fichier DATA et toutes les clés (jamais renommées)
│   ├── SharedStore         Stockage en clair : compte, préférences, voiture de chaque widget
│   ├── SecureStore         Stockage chiffré (inchangé) : get / set / remove, cookie Renault
│   ├── SharedHistory       Dernier statut batterie, kilométrage (30 jours), widgetLogs (5 jours)
│   ├── VehicleLoader       Requête + enregistrement + repli sur le cache → VehicleStatus ; cached() : même résultat sans réseau
│   ├── TempoLoader         Requête RTE + cache `tempo` + repli sur le cache
│   ├── Models              UserAccount (carFor), UserCar, CarMaker, AppPreferences
│   ├── Formatting          « 14:05 », « 07/10 14:05 », « 2h05 », « 300 km » / « 186 mi », prix Tempo, libellés des états de charge
│   └── res/values*/        Textes du widget partagés (états de charge, erreurs), 22 langues
└── app/
    ├── KelecMainWIdget     Receiver du widget batterie (CarStatusWidget)
    ├── ApiKeys             Clés d'API du .env (BuildConfig) pour :carapi (Renault, RTE)
    ├── bridge/             Turbo Modules RNSharedWidget, NativeLanguage, WearSync (synchro de la montre), OpenCarRequests, KelecPackage
    ├── shortcuts/          CarShortcuts : un raccourci par voiture, lien kelec://car/<vin> (docs/car-shortcuts.md)
    ├── widgets/            KelecWidgetReceiver (base des receivers + receivers Tempo, RefreshWidgetsAction),
    │                       CarStatusWidget (4x1, 2x2, 4x2), TempoWidget / Tempo2DaysWidget, WidgetComponents,
    │                       WidgetData (état lu sans réseau), WidgetRedraw (redessin qui relit le cache),
    │                       WidgetUpdater (cache, réseau, cache),
    │                       WidgetRefreshWorker (CoroutineWorker), WidgetConfigureActivity
    └── modules/autofill/   Turbo Module de l'autofill du formulaire de connexion (AutofillModule, AutofillPackage)
wear/                       App Wear OS (Compose for Wear OS) : écrans, synchro reçue, complications
```

Java 17 et les dépôts Maven des nouveaux modules sont réglés par le plugin Gradle de React Native
(`JdkConfiguratorUtils`, `DependencyUtils`) : ne pas fixer `sourceCompatibility` à la main
(conflit avec la toolchain).

## Widgets

| Widget | Receiver (ne jamais renommer) | Tailles | Contenu |
|---|---|---|---|
| Batterie | `com.kelec.KelecMainWIdget` | 4x2 par défaut, redimensionnable : barre 4x1 (le widget historique), carré 2x2, large 4x2 | Selon la taille : 4x1 = logo, nom, niveau, jauge, état, autonomie, temps de charge, heure ; 2x2 = petit widget iOS ; 4x2 = widget moyen iOS ; bouton de confort thermique dans les trois tailles |
| Tempo | `com.kelec.widgets.KelecTempoWidgetReceiver` | 4x2 | Voiture (vue 2x2) + dernier jour Tempo connu, avec les prix HP / HC |
| Tempo 2 jours | `com.kelec.widgets.KelecTempo2DaysWidgetReceiver` | 4x2 | Voiture (vue 2x2) + les deux derniers jours connus |

- **Glance dessine sans réseau** (`WidgetData`) : compte, voiture du widget, `VehicleLoader.cached` (démo, pas de session,
  dernier statut enregistré), image de la voiture, cache Tempo. C'est exactement le résultat du dernier chargement.
- **Le réseau passe par `WidgetRefreshWorker`** : `WidgetUpdater.update` redessine les widgets avec le cache, charge chaque
  voiture une fois (et Tempo s'il y a un widget Tempo), ce qui met le cache à jour, puis les redessine.
- **Redessiner = `WidgetRedraw.all`**, jamais `updateAll` seul : Glance garde la session d'un widget ouverte ~45 s après un
  rendu, et `update` recompose alors sans relancer `provideGlance`. `WidgetRedraw` incrémente une version dans l'état Glance
  du widget, et `rememberWidgetData` relit le cache quand elle change (sinon : mauvaise voiture ou erreur après la pose).
- La mise en page du widget batterie suit `SizeMode.Responsive` (110x40, 110x110, 250x110 dp) : `LocalSize` choisit la vue.
- Aperçus du sélecteur : `kelec_main_w_idget.xml` (widget 4x2) et `tempo_*_widget_preview.xml`, des layouts statiques
  avec la Mégane en dur (`widget_preview_megane`, comme les aperçus iOS).

### Bouton de confort thermique

`HvacButton` (`WidgetComponents.kt`), sur tous les widgets : pastille ronde avec l'icône seule (30 dp, 26 dp en compact).
Masqué si l'utilisateur le désactive dans les Réglages de l'app (`AppPreferences.widgetHvacButton`, champ `widgetHvacButton`
de `appPreferences`, `true` s'il est absent). Le changement passe par `saveNativePreferences` (`setData`), qui redessine les widgets.

| Où | Bouton |
|---|---|
| Widget batterie 4x2 | Dans l'en-tête, entre le nom et le niveau |
| Barre 4x1 | Compact, sur la dernière ligne, avant l'heure |
| Carré 2x2 et moitié voiture des widgets Tempo (`CarSquareView`) | Compact, en bas à gauche, l'heure en bas à droite, par-dessus l'image |

Le tap demande d'abord une confirmation. Elle et le retour recouvrent tout le widget, Tempo compris
(`HvacFeedbackView`, sur une ligne pour la barre 4x1) :
- `CONFIRMING` : icône du confort thermique, « Lancer le confort thermique », Annuler et Confirmer (bleu). Sur le carré
  2x2, les deux boutons se partagent la largeur ;
- `SENDING` : indicateur de chargement et « Envoi… » ;
- `SUCCESS` : coche verte, « Confort thermique actif » et OK ;
- `ERROR` : croix rouge, « Erreur » et OK (pas de Réessayer : le bouton revient avec le widget).

OK et Annuler (`DismissHvacFeedbackAction`) effacent le retour tout de suite. Chaque changement redessine tous les widgets posés
(`WidgetUpdater.redrawAll`), Tempo compris.

1. Le tap lance `LaunchHvacAction` (`HvacWidgetCommand.kt`) : retour `CONFIRMING` enregistré sous `<vin>/widgetHvacStatus`,
   redessin, et `HvacFeedbackClearWorker` programmé dans 10 s (sans réponse, la confirmation disparaît).
   Rien n'est envoyé.
2. Confirmer lance `ConfirmHvacAction` (ignoré si un `SENDING` est en cours) : retour `SENDING`,
   redessin (chargement), puis `HvacWidgetWorker` (tâche unique `kelec_widget_hvac_<vin>`, `KEEP`) :
   le BroadcastReceiver de Glance est limité à ~10 s. La tâche est *expedited* (`RUN_AS_NON_EXPEDITED_WORK_REQUEST` sans quota) :
   une tâche normale peut être retardée dans un bucket App Standby bas. Android 10 et 11 la font tourner dans un service
   au premier plan, avec une notification discrète le temps de l'envoi (canal `kelec_widget_hvac`, `getForegroundInfo`).
3. Le worker envoie `VehicleCommands.launchHvac` à 21 °C (`WidgetHvacFeedback.TEMPERATURE`), enregistre `SUCCESS`
   ou `ERROR`, redessine, et programme `HvacFeedbackClearWorker` dans 10 s (`DISPLAY_DURATION_MS`).
   Voiture de démo : `launchHvac` attend 3 s avant de réussir, pour simuler une requête.
4. `HvacFeedbackClearWorker` efface la confirmation ou le retour et redessine (jamais un `SENDING`) : le widget normal
   revient (WorkManager peut le retarder un peu en veille). Le retour est aussi ignoré à la lecture une fois expiré
   (`WidgetHvacFeedback.isExpired` : 10 s, 2 min pour un `SENDING` dont le processus aurait été tué).
   Un Confirmer touché sur une confirmation déjà expirée mais encore affichée envoie quand même la commande.

Textes : `widget_launch_pre_heat`, `widget_pre_heat_launched`, `widget_pre_heat_error`, repris de `launchPreHeat`,
`preHeatLaunched` et `error` des `Localizable.strings` iOS ; `widget_ok` comme `widgetHvacOk` sur iOS ; `widget_cancel` et `widget_confirm` repris de `cancel` et `confirm` ;
`widget_pre_heat_sending` (Android seulement).

## Rafraîchissement des widgets

- Tout passe par `WidgetRefreshWorker` : toutes les 15 min (tâche périodique `kelec_widget_refresh`),
  et à la demande en tâche unique `kelec_widget_refresh_now` (bridge RN, bouton de l'heure, choix de la voiture).
- `refreshNow` ne fait rien s'il n'y a aucun widget, et reprogramme la tâche périodique (`KEEP`).
  Tant qu'une tâche reste en attente, WorkManager ne désactive pas son `RescheduleReceiver` :
  sinon, le changement de composant renverrait `APPWIDGET_UPDATE` et relancerait un rafraîchissement en boucle.
- Plusieurs widgets sur la même voiture ne font qu'une requête.
- Voiture du widget : celle configurée (`widget_vin_<id>`), sinon la première du compte.

### Parcours d'un rafraîchissement

1. Un déclencheur : la tâche périodique, `APPWIDGET_UPDATE` (pose du widget, redémarrage), l'heure du widget
   (`RefreshWidgetsAction`), l'app RN (`setData` après 0,5 s ou `refreshWidgets`), le choix de la voiture.
2. `KelecWidgetReceiver.onReceive` → `WidgetRefreshWorker.refreshNow` → tâche unique `kelec_widget_refresh_now`
   (`APPEND_OR_REPLACE` : une demande pendant un chargement passe après lui, sans l'annuler).
   Pour `APPWIDGET_UPDATE`, Glance dessine d'abord avec le cache.
3. `WidgetRefreshWorker.doWork` → `WidgetUpdater.update` (tous les widgets, tous types) :
   - lit les préférences et le compte (`SharedStore`) ;
   - choisit la voiture de chaque widget ;
   - charge chaque voiture une seule fois avec `VehicleLoader.load`, et Tempo avec `TempoLoader.load` s'il y a un widget Tempo ;
   - redessine les widgets (`WidgetRedraw.all`) avant et après le chargement : ils relisent le cache.
4. `VehicleLoader.load(car)` :
   - voiture de démo → `BatteryStatus.demo(vin)` (voir `DemoCar`) et son kilométrage, sans réseau ;
   - pas de cookie de session (`SecureStore.renaultCookieValue`) → `NotLoggedIn` ;
   - sinon `RenaultApiClient.fetchStatus` → enregistre `<vin>_batteryStatus` et le kilométrage → `Loaded` ;
   - en cas d'échec → dernier statut enregistré (`Loaded(fromCache = true)`), sinon `Unavailable`.

## Affichage du widget

| Cas | Affichage (`WidgetData` → `CarStatusWidget`) |
|---|---|
| Pas de compte (déconnecté) | « Vous devez d'abord vous connecter sur l'appli » (`not_yet_logged_in`) |
| Compte sans voiture | « Vous devez d'abord sélectionner une voiture… » (`no_car_added`) |
| Pas de session Renault | `not_yet_logged_in` |
| Échec sans cache | « Impossible de se connecter au serveur » (`widget_server_error`), « … serveur Renault » sur les widgets Tempo (`tempo_car_server_error`) |
| Widget Tempo sans données RTE (ni réseau ni cache) | « Impossible de se connecter au serveur RTE » (`tempo_rte_server_error`) |
| Statut chargé (réseau ou cache) | Logo du constructeur, modèle, niveau (%), barre de progression, autonomie, heure du statut |
| Branchée | Libellé de l'état (`EN CHARGE |`, `CHARGE PLANIFIÉE |`, `CHARGE TERMINÉE |`, `NE CHARGE PAS |`, `V2G`, `V2L`), barre « en charge » |
| En charge | Durée restante (« 2h05 ») et heure de fin, sinon « --h-- » |

- Widget vide (lignes « Pas de compte » à « sans données RTE ») : `WidgetMessage`, une illustration (`MessageIllustration`,
  `drawable/widget_empty_account|car|error` : icône sur un disque clair, « + » vert pour la voiture) au-dessus du texte,
  côte à côte sur la barre 4x1. Compte → `ACCOUNT`, voiture → `CAR`, erreurs serveur → `ERROR`.
- Autonomie : convertie en miles si `convertToMiles`, unité « mi » si `displayMiles` (deux réglages distincts, comme l'app).
- Toucher le widget ouvre l'app sur la page de sa voiture (`CarShortcuts.openIntent`) ; toucher l'heure relance le chargement.
- Une voiture Hyundai est traitée comme Renault (hors périmètre) : elle affiche `not_yet_logged_in`.

## Textes et traductions

- `shared/src/main/res/values*/strings.xml` : textes utilisés par `:shared` (états de charge, erreurs), à lire avec
  `com.kelec.shared.R` (alias `SharedR` dans l'app).
- `app/src/main/res/values*/strings.xml` : textes propres à l'app (configuration du widget, widgets Tempo, textes des aperçus).
  Les textes Tempo viennent des `Localizable.strings` iOS (`BLUE`, `tempoRteServerError`…).
- Clé `<vin>/widgetHvacStatus` (`StorageKey.widgetHvacStatus`, en clair) : retour du bouton de confort thermique,
  `{"status":"SUCCESS","date":<ms>}` (`CONFIRMING`, `SENDING`, `SUCCESS` ou `ERROR`), propre au widget.
- `values/` est le français (langue par défaut), puis 21 langues (`values-en`, `values-de`…). Un nouveau texte doit être
  ajouté dans les 22 dossiers ; les traductions des widgets iOS (`ios/<langue>.lproj/Localizable.strings`) peuvent servir.

## Compiler et tester

- `cd android && ./gradlew :carapi:test` : tests JUnit du client et des modèles (sans émulateur).
- `./gradlew :app:assembleDebug` : compile les trois modules (l'app avec Compose et Glance).
- À vérifier sur appareil après un changement du widget : un widget déjà posé s'affiche toujours, le bouton de l'heure,
  le choix de la voiture, les trois tailles du widget batterie (redimensionner), les widgets Tempo (jour et 2 jours),
  le mode sombre, le bouton de confort thermique dans chaque taille et sur les widgets Tempo (chargement, réussite, échec, retour du bouton après 60 s), l'historique de kilométrage dans l'app, l'export des logs.
- Réglages → Debug → « Debug zone » (côté RN) : choix d'une voiture, puis « Battery status » (appel Renault pas à pas)
  ou « Mileage history » (10 dernières entrées écrites par le widget), avec export des logs en fichier texte.

## Logs du widget

Comme sur iOS : `SharedHistory.writeWidgetLog` ajoute `{date ISO, message}` à `widgetLogs` (5 derniers jours),
exporté depuis Réglages → Debug → « export widget logs » (iOS : `Share`, Android : `react-native-share`).
Messages : début du rafraîchissement, préférences trouvées ou non, compte ou voiture absents, voiture configurée
ou repli sur la première, cookie chargé ou absent, jeton JWT et statut batterie (OK ou erreur avec la cause),
kilométrage en échec, données chargées ou repli sur le cache.

## Turbo Modules

Tous les modules natifs de l'app sont des Turbo Modules (nouvelle architecture) :

- Specs TypeScript dans `src/specs/Native<Module>.ts`, déclarées par `codegenConfig` (`KelecSpec`) dans `package.json`.
  Le plugin Gradle de RN génère au build les classes Java `com.kelec.specs.Native<Module>Spec` et le JNI de `KelecSpec`
  (`app/build/generated/source/codegen`), lié par le CMake par défaut de RN.
- Chaque module étend sa spec générée (`override` des méthodes, plus de `@ReactMethod` ni de `getName`).
  `OpenCarRequests` émet l'évènement de la spec (`emitOnOpenCarRequested`).
- `KelecPackage` et `AutofillPackage` sont des `BaseReactPackage` (`getModule` + `getReactModuleInfoProvider`, `isTurboModule = true`).
- Les noms des modules ne changent pas : `RNSharedWidget`, `NativeLanguage`, `WearSync`, `OpenCarRequests`, `AutofillModule`.
  `RNSharedWidget` et `OpenCarRequests` ont la même spec que sur iOS ; les trois autres n'existent que sur Android.
- Les Turbo Modules des librairies ne sont enregistrés que par l'**autolinking** (il génère leur JNI). Ne jamais lier une
  librairie à la main (`include` dans `settings.gradle`, `add(...Package())` dans `MainApplication`, `android: null` dans
  `react-native.config.js`) : son module est introuvable au lancement et l'app plante (cas de `react-native-config` 1.7 en 2.7.5).
  `app/build.gradle` lit `dotenv.gradle` dans le projet `:react-native-config` créé par l'autolinking.

### `RNSharedWidget`

Même nom et mêmes méthodes que sur iOS, toutes en promesses :
`setData`, `getData` (`null` si absente), `setCryptedData`, `getCryptedData` (`null` si absente ou illisible),
`clearCryptedData`, `refreshWidgets`. Une série de `setData` ne recharge le widget qu'une fois (après 0,5 s).
`sha256Base64Url` est synchrone (`MessageDigest`) : elle calcule le challenge PKCE de la connexion Nissan.
`NativeLanguage.getLanguage()` (synchrone) reste à part.

## App Wear OS (`:wear`)

Pendant de l'app Apple Watch (8 octobre 2026). Module `:wear` (Compose for Wear OS), qui dépend de `:shared`.

| Apple Watch | Wear OS |
|---|---|
| `ContentView` : une page par voiture, puis les Réglages | `KelecWearApp` : `HorizontalPager` + indicateur de page |
| `CarView` / `BatteryCardView` : cache puis réseau, niveau, image, jauge, état et autonomie, temps de charge | `CarScreen` (`VehicleLoader.cached` puis `load`) |
| Confort thermique : feuille avec `Stepper` et couronne, 17 à 27 °C, `<vin>/savedTemperature` | `HvacConfirmDialog` : - / +, couronne ou lunette (`onRotaryScrollEvent`), même clé |
| `MapView` (MapKit) | `CarMapDialog` (Google Maps, `maps-compose`, clé `MAPS_API_KEY` du `.env`) |
| `WatchSettingsView` : voiture des widgets (`watchWidgetCar`) | `SettingsScreen` : voiture des complications, même clé |
| Widgets (circulaire, coin, inline, rectangulaire) | Complications `BatteryComplicationService` : `RANGED_VALUE`, `SHORT_TEXT`, `LONG_TEXT`, toutes les 15 min |
| `WatchSync` (`updateApplicationContext`) | `WatchSync` + `WatchSyncListenerService` (Wearable Data Layer) |

- **Constructeurs** : Renault group et démo, comme le widget Android (`VehicleCommands` pour le confort thermique et la position).
  Hyundai est hors périmètre : la page affiche l'erreur serveur.
- **Même `applicationId`** que l'app du téléphone (`com.myrenaultplus`, obligatoire pour la Data Layer) et même signature.
  `versionCode` différent : 2 000 000 + celui de l'app (`kelecVersionCode` dans `android/build.gradle`, donné par la CI).
- `com.google.android.wearable.standalone = false` : l'app a besoin du téléphone pour le compte et les sessions.

### Synchro téléphone → montre

1. Réglages RN → « Synchroniser avec la montre » (`syncWithWearOsWatch` sur Android) → `sendDataToAppleWatch`
   (`sharedPlatformsData.tsx`), qui appelle le module natif `WearSync` sur Android.
2. `WearSync.sync` écrit un seul `DataItem` (`/kelec/sync`, `WearSyncContract`) : compte sans mot de passe (`message`),
   `appPreferences`, sessions Renault par email (`cookieValue`), mots de passe Hyundai par VIN (`passwords`), `timestamp`.
   Même contenu que pour l'Apple Watch. La dernière valeur est livrée même si l'app de la montre est fermée.
3. Sur la montre, `WatchSyncListenerService` (réveillé par le système) et `WatchSync.loadLatest` (au lancement) :
   - sessions → stockage chiffré (`cookieValue_<email>`), mots de passe → `<vin>_password` (une clé absente n'efface rien) ;
   - compte et préférences → `account` / `appPreferences` s'ils ont changé, puis complications rechargées
     et `WatchSync.lastSync` mis à jour (les écrans se rechargent).

### Textes

`wear/src/main/res/values*/strings.xml`, 22 langues, repris des `Localizable.strings` iOS. Les deux textes qui parlaient
de l'iPhone (`watch_open_phone_to_sync`, `watch_add_vehicle_on_phone`) ont été réécrits avec « téléphone ».

### Compiler

`./gradlew :wear:assembleDebug`, puis installer sur une montre appairée avec le même téléphone (même signature que l'app).
