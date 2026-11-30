# Package `kelec-charge-control`

Pause / reprise de la charge depuis la carte batterie : un bouton « Mettre en pause la charge » quand la voiture charge,
« Reprendre la charge » quand elle est branchée sans charger, puis une feuille de confirmation avant l'envoi.

Pattern général : voir [packages-pattern.md](./packages-pattern.md).

## Structure

```
kelec-charge-control/
├── models/chargeControlAction.ts      availableChargeAction(état) → pause / reprise / null ; PAUSE_RESUME_MODEL_CODES
├── types/chargeControlSource.ts       Interface ChargeControlSource (send)
├── services/
│   ├── createChargeControlSource.ts   Choix de la source selon le constructeur et le code modèle
│   └── sources/
│       ├── renaultChargeControlSource.ts   Renault / Dacia / Alpine : account.pauseResumeCharge
│       └── demoChargeControlSource.ts      Démo : pause simulée en mémoire (DemoChargePause)
├── controllers/useChargeControlController.ts   Commande proposée, feuille, envoi, alertes
├── views/
│   ├── ChargeControlButton.tsx   Bouton de la carte batterie (+ feuille)
│   └── ChargeControlSheet.tsx    Feuille de confirmation
└── index.ts                      ChargeControlButton
```

Pas de Provider : la feature n'a pas de donnée réseau à synchroniser. L'état affiché (branchée, en charge) vient de
l'`ApiHandler` de `CarViewContext`, comme le reste de la carte batterie.

## Quand le bouton s'affiche

`BatteryCard` affiche `ChargeControlButton` dans le bloc « branchée ». Le bouton n'apparaît que si :

1. une source existe pour la voiture (`createChargeControlSource`, voir plus bas) ;
2. `availableChargeAction` renvoie une commande :

| État | Commande |
|---|---|
| Débranchée | aucune |
| V2G / V2L | aucune |
| En charge (`chargingStatus` 1.0) | pause |
| Branchée sans charger, batterie < 100 % | reprise |
| Branchée sans charger, batterie à 100 % | aucune |

La commande est figée à l'ouverture de la feuille : un rafraîchissement pendant qu'elle est ouverte ne la change pas.

## Quelles voitures

L'API Kamereon (adapter `kcm`) :

```
POST /commerce/v1/accounts/{accountId}/kamereon/kcm/v1/vehicles/{vin}/charge/pause-resume?country=FR
{ "data": { "type": "ChargePauseResume", "attributes": { "action": "pause" | "resume" } } }
```

La commande est acceptée si la réponse est un `ChargePauseResume` avec un `id` (`RenaultClient.pauseResumeCharge`).

D'après la table par modèle de [renault-api](https://github.com/hacf-fr/renault-api) (`kamereon/models.py`),
seul le modèle `XBG1VE` (Dacia Spring 1re génération) accepte pause **et** reprise par cet endpoint :

| Code modèle | Voiture | Démarrage | Arrêt |
|---|---|---|---|
| `XBG1VE` | Dacia Spring | `pause-resume` (`resume`) | `pause-resume` (`pause`) |
| `XBG2VE` | Dacia Spring MY25 | `ev/settings` (désactive les programmes) | non (`pause-resume` → `err.func.wired.forbidden`) |
| `X102VE` | Zoé phase 2 | `kca` `actions/charging-start` | `pause-resume` (`pause`) |

Seul `XBG1VE` (`RenaultModelCode.DACIA_SPRING`) est dans `PAUSE_RESUME_MODEL_CODES`. Les codes modèle et les `featureId`
Renault sont regroupés dans `src/lib/clients/carMakers/renault/kamereonIds.ts`. Pas encore vérifié sur une vraie voiture : les Spring de test
remontent `connectedStatus.connected: false`.

### Code modèle

Le code modèle est `vehicleDetails.model.code` dans la liste des véhicules (`/connected-vehicles`).
Il est enregistré par `kelec-garage` (`CarModelCodeRepository`, clé `<vin>/modelCode`) :

- à l'ajout de la voiture (`useAddCarFlow`, depuis `ListedVehicle.modelCode`) ;
- puis à chaque rafraîchissement du `connectedStatus` (`refreshConnectedStatus`, au plus tous les 3 jours), qui lit la même
  réponse. Ce rafraîchissement est sorti dans la même version : aucune voiture déjà ajoutée n'a de date de vérification,
  l'appel part donc au premier chargement et rattrape le code modèle. Il n'est pas attendu : sur une voiture ancienne,
  le bouton apparaît au chargement suivant de la page.

## Après l'envoi

- **Succès** (Renault et démo) : alerte « Informations envoyées » (`chargePauseSent` / `chargeResumeSent`).
  Comme pour la climatisation, pas de rafraîchissement ni de mise à jour optimiste : la carte change au prochain fetch
  (tirer pour rafraîchir, bouton de rafraîchissement ou retour sur la page).
- **Échec** : alerte d'erreur (`commandSendError`), la feuille reste ouverte.

## Démo

Seule la voiture classique (`VF1AA`, plaque AA-001-AA) le permet (`DEMO_CHARGE_PAUSE_RESUME_VIN`). Rien n'est envoyé :
`DemoChargePause` (`demoCars.ts`) garde en mémoire les VIN en pause, et `DemoCarLoader` les affiche, au rafraîchissement
suivant, branchés mais plus en charge (`chargingStatus` 0, puissance et temps restant à 0). La pause est perdue au redémarrage de l'app,
et n'apparaît ni dans les widgets ni sur la montre.

## Stockage

| Clé | Contenu | Propriétaire |
|---|---|---|
| `<vin>/modelCode` | Code modèle Kamereon (ex. `XBG1VE`) | `kelec-garage` (`CarModelCodeRepository`) |

## Tests

- `__tests__/packages/kelec-charge-control/chargeControl.test.ts` : commande selon l'état, choix de la source (XBG1VE,
  XBG2VE, code inconnu, Hyundai, voitures démo), pause simulée.
- `__tests__/packages/kelec-garage/connectedStatusRefresh.test.ts` : code modèle enregistré avec le `connectedStatus`.
- `__tests__/CarView/DemoAccount.test.tsx` : pause puis reprise sur la voiture démo : feuille de confirmation, alerte, nouvel état seulement après rafraîchissement.

## Traductions

`pauseCharge`, `resumeCharge`, `pauseChargeConfirmation`, `resumeChargeConfirmation`, `chargePauseSent`, `chargeResumeSent`.
