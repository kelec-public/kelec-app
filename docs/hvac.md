# Package `kelec-hvac`

Climatisation / préchauffage : carte sur la page voiture (animée quand la climatisation tourne),
choix de la température, avertissement de SOC minimum, envoi des commandes de lancement et d'arrêt.

Pattern général : voir [packages-pattern.md](./packages-pattern.md).

## Structure

```
kelec-hvac/
├── models/
│   ├── HvacCycle.ts         Durée du cycle et calcul des minutes restantes
│   ├── HvacStatus.ts        isRunning, minimumSoc (null si inconnu), isBelowMinimumSoc(level)
│   └── Temperature.ts       Plage 17–27 °C, défaut 21, libellés LOW / HIGH, stepTemperature
├── services/
│   ├── lastHvacLaunch.ts          Heure du dernier lancement accepté, par voiture
│   ├── temperaturePreferences.ts   Dernière température choisie, par voiture
│   ├── createHvacSource.ts         Choix de la source selon le constructeur
│   └── sources/
│       ├── commandOnlyHvacSource.ts   Lancement seul, pas de statut ni d'arrêt (classe de base)
│       ├── demoHvacSource.ts          Démo : SOC minimum fixe de 10 %, arrêt simulé
│       ├── renaultHvacSource.ts       Renault / Dacia / Alpine : statut via l'API HVAC + cache, arrêt
│       └── hyundaiHvacSource.ts       Hyundai : statut lu dans la réponse de statut de la voiture
├── controllers/
│   ├── HvacProvider.tsx           Statut partagé d'une voiture : useHvac() → { status, launchedAt, sync, launch, canStop, stop }
│   ├── useHvacCountdown.ts        Décompte et rafraîchissement au retour au premier plan
│   └── useHvacCardController.ts   Température, feuille de lancement, envoi, arrêt, alertes
├── views/
│   ├── HvacCard.tsx          Carte de la page voiture (+ animations « en cours »)
│   ├── HvacSheet.tsx         Feuille de lancement (+ avertissement et bouton d'arrêt quand la climatisation tourne)
│   ├── TemperaturePicker.tsx Boutons − / + et température affichée
│   ├── MinSocWarning.tsx     Avertissement batterie sous le minimum requis
│   └── temperatureStyle.ts   Couleurs (bleu LOW, rouge HIGH) et affichage de l'unité
└── types/hvacSource.ts       Interface HvacSource
```

## Flux de données

1. `HvacProvider` est monté par voiture dans `CarsPageView`, à côté de `ChargesHistoryProvider`.
2. Au montage : `source.loadCachedStatus()`.
3. Après un fetch batterie réussi, `CarView` appelle `sync()` dans le même `onNetworkLoaded` que les charges.
4. `HvacCard` lit le statut via `useHvacCardController` → `useHvac()`. Le niveau de batterie de l'avertissement vient de `CarViewContext` (`apiHandler.getBatteryLevel()`).
5. Lancement : `launch(temperature)` → `account.launchHVAC(temperature)`. En cas de succès, une alerte s'affiche et la feuille se ferme ; sinon, une alerte d'erreur s'affiche et la feuille reste ouverte.
   Le statut **n'est pas** mis à jour de façon optimiste après un lancement : la carte passe en « actif » au prochain fetch.
6. Arrêt : quand la climatisation tourne (`status.isRunning`) et que la source le permet (`canStop`), la feuille affiche
   sous le bouton de lancement un avertissement « fonction expérimentale » (`hvacStopExperimentalWarning`)
   et un bouton d'arrêt (`stopButton`). `stop()` → `account.stopHVAC(vin, action)`, avec « stop » puis « cancel ».
   Mêmes alertes et même absence de mise à jour optimiste que pour le lancement : la carte s'éteint au prochain fetch.

## Temps restant

L'app relève l'heure d'envoi de la commande et la conserve pour ce VIN uniquement si l'API accepte le lancement.
Un refus laisse intacte l'heure du précédent succès. Le statut peut rester éteint quelques minutes avant la confirmation du véhicule.

La carte affiche une estimation si la climatisation est active et que le dernier lancement remonte à moins de dix minutes.
Pour une commande envoyée à 8 h 12, la carte indique « ≈ 7 min » à 8 h 15 et « ≈ 1 min » pendant la dernière minute.
À 8 h 22, l'estimation disparaît. Seul le statut du véhicule détermine si la carte reste active.

Au retour d'arrière-plan pendant ces dix minutes, la carte demande le rafraîchissement habituel de la voiture,
qui synchronise la climatisation après la batterie. Entre deux rafraîchissements, le décompte se recale sur l'heure
de lancement à chaque changement de minute, sans requête réseau.

En démo, le décompte détermine directement l'état de la carte. Le lancement et l'arrêt sont immédiats,
sans rafraîchissement de la voiture. L'arrêt efface l'heure de lancement simulée pour ce VIN.
La carte s'éteint aussi à la fin des dix minutes, même si l'app reste ouverte.

## Statut par constructeur

| Constructeur | Source | « En cours » | SOC minimum | Arrêt |
|---|---|---|---|---|
| Renault / Dacia / Alpine | `RenaultHvacSource` | `hvacStatus === 'on'` (API HVAC) | `socThreshold` | oui |
| Hyundai | `HyundaiHvacSource` | `vehicleStatus.airCtrlOn === true` | non fourni (`null`) | non |
| Démo | `DemoHvacSource` | pendant le cycle local de dix minutes | 10 % (fixe) | oui, simulé |

Quand le SOC minimum est inconnu, l'avertissement « SOC minimum inconnu » est toujours affiché (comportement d'origine).

### Cas Hyundai

Hyundai ne fournit pas de statut de climatisation séparé. `airCtrlOn` fait partie de la réponse `/car/status`,
que le car loader Hyundai récupère déjà pour la batterie. Pour éviter un deuxième appel réseau :

- `HyundaiCarLoader` enregistre cette réponse via `CarStatusCache.saveHyundaiStatus` ;
- `HyundaiHvacSource` la relit via `CarStatusCache.getHyundaiStatus`, importé depuis l'API publique `kelec-car-page/index.ts` ;
- `syncStatus()` ne fait que relire le cache : il est appelé après le fetch batterie, donc le cache vient d'être mis à jour.

### Arrêt Renault : « stop » et « cancel »

L'arrêt passe par le même endpoint que le lancement (`actions/hvac-start`), avec une autre `action` dans le body.
Selon le modèle, l'API attend `stop` ou `cancel`. La table par modèle de
[renault-api](https://github.com/hacf-fr/renault-api) (`kamereon/models.py`, `set_ac_stop`) indique :

| Action | Modèles |
|---|---|
| `stop` | Mégane E-Tech, R5, Alpine A290, Spring |
| `cancel` | R4, Master E-Tech, Zoé phase 1 |

renault-api précise ne pas avoir pu le vérifier sur tous les véhicules, et ne documente pas la Scénic E-Tech ni la Zoé phase 2.

**Scénic E-Tech : `stop`, vérifié sur une voiture** (model code `XCB1SE`, novembre 2026). L'API accepte aussi `cancel`
(réponse `HvacStart` avec un `id`), mais la climatisation continue de tourner. Une action acceptée sans effet ne peut
donc pas être détectée, et une table par modèle fausse ne se corrigerait jamais d'elle-même.

`RenaultHvacSource.stop()` envoie donc toujours les deux actions, quel que soit le modèle : `stop`, puis `cancel`.
L'arrêt est réussi si l'API accepte au moins l'une des deux. Chaque arrêt coûte deux appels à l'API (quota Kamereon).
L'envoi de `cancel` juste après `stop` n'a pas été vérifié sur une voiture.

La feuille signale que l'arrêt est une fonction expérimentale (`hvacStopExperimental`).

## Stockage

| Clé | Contenu | Propriétaire |
|---|---|---|
| `<vin>/hvacStatus` | Réponse brute de l'API HVAC Renault | `RenaultHvacSource` |
| `<vin>/lastHvacLaunchAt` | Heure d'envoi du dernier lancement accepté, en millisecondes Unix | `LastHvacLaunch` |
| `<vin>/savedTemperature` | Dernière température choisie | `TemperaturePreferences` |
| `<vin>/batteryStatus` | Réponse de statut Hyundai (lue seulement) | `kelec-car-page` (`CarStatusCache`) |

- `savedTemperature` remplace l'ancienne clé `<vin>_savedTemperature` pour suivre le format `<vin>/<clé>`.
  Les anciennes valeurs ne sont pas reprises (décision assumée) : l'app revient à 21 °C.
- Une température stockée en dehors de la plage 17–27 est ignorée, et l'app revient à 21 °C.

## Historique du refactor

- `screen/loggedIn/CarsTab/CarView/Elements/HVACCard.tsx` (306 lignes) a été découpé entre modèles, contrôleurs et 4 vues.
- `lib/model/TemperatureHandler` a été remplacé par `services/temperaturePreferences`.
- `setHVACStatus`, `getIsHVACRunning`, `getMinimumHvacSOC` et `shouldDisplayHVACCard` ont été retirés de l'`ApiHandler` et de ses implémentations Renault et Hyundai.
- Le slot `hvacStatus` a été retiré de `RenaultCarLoader` : le fetch passe par `HvacProvider.sync()`, toujours seulement après une batterie OK.
- Nouveau : statut « en cours » sur Hyundai via `airCtrlOn`. Avant, il valait toujours `false` (`// to implement`).

## Tests

- `__tests__/packages/kelec-hvac/hvacServices.test.ts` : températures, `HvacStatus`, préférences (nouvelle clé, valeur hors plage), sources Renault (cache, erreur, arrêt : « stop » puis « cancel », une seule action acceptée, double refus) et Hyundai (`airCtrlOn`, pas d'arrêt).
- Tests d'intégration : `__tests__/CarView/HVACCard/HVACCard.renault.test.tsx` (dont avertissement et bouton d'arrêt absents quand la climatisation est éteinte, arrêt quand elle tourne), `HVACCard.hyundai.test.tsx` (dont affichage « en cours » avec `airCtrlOn` à `true` / `false`), `DemoAccount.test.tsx`.

## Traductions à ajouter

Clés nouvelles, absentes de `localizations.json` (en attendant, `getTranslation` affiche la clé) :

| Clé | Utilisation | Texte proposé (fr) |
|---|---|---|
| `stopPreHeat` | bouton d'arrêt de la feuille | Arrêter le confort thermique |
| `preHeatStopped` | alerte après un arrêt réussi | Le confort thermique a été arrêté |
| `hvacStopExperimental` | avertissement au-dessus du bouton d'arrêt | L'arrêt du confort thermique est expérimental et peut ne pas fonctionner sur tous les modèles. |

