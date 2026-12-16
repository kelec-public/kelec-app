# Package `kelec-car-type`

Formulaire du **modèle technique** d'une voiture : marque, modèle, batterie, limite de charge, leasing et V2G.
Il est ouvert :
- **à l'ajout d'une voiture** (`kelec-login`), comme dernière étape ;
- **depuis la page voiture** (bouton réglages de la carte résumé), pour modifier le modèle.

Pattern général : voir [packages-pattern.md](./packages-pattern.md).

## Structure

```
kelec-car-type/                        (feature, importée via index.ts)
├── models/carTypeForm.ts              CarTypeForm, options des menus (marque / modèle / batterie), validité,
│                                      limite de charge disponible, conversions formulaire ⇄ CarType
├── services/carCatalog.ts             catalogue de l'API Kelec (marques, modèles, batteries) → options
├── controllers/useCarTypeForm.ts      état du formulaire, pré-remplissage, enchaînement des choix, enregistrement
├── views/
│   ├── CarTypeScreen.tsx              écran (StepLayout)
│   ├── AsyncDropDown.tsx              menu déroulant à options chargées de façon asynchrone
│   ├── ChargeLimitSlider.tsx          limite de charge saisie (slider)
│   ├── LockedChargeLimit.tsx          limite de charge lue dans la voiture (valeur, pastille, barre, date de mise à jour)
│   └── LeasingCard.tsx                leasing (SwitchCard + champs du contrat)
├── routes.ts                          CAR_TYPE_ROUTE, CarTypeRouteParams
└── index.ts
```

L'enregistrement passe par `CarTypeRepository` (kelec-garage), sous la clé `<vin>/carType`.

## Utilisation

Chaque navigateur enregistre l'écran sous `CAR_TYPE_ROUTE` **et fournit l'action de fin** (`onConfirmed`) :

```tsx
<Stack.Screen name={CAR_TYPE_ROUTE}>
  {props => <CarTypeScreen {...props} onConfirmed={onConfirmCarAdd} />}
</Stack.Screen>
```

puis navigue avec des paramètres **sérialisables** :

```ts
navigation.navigate(CAR_TYPE_ROUTE, { vin, imageUrl, titleKey: 'carModel', nextButtonTextKey: 'confirm' });
```

| Appelant | `onConfirmed` |
|---|---|
| Ajout de voiture (`LoginEntryView`) | ajoute la voiture au compte (`onConfirmCarAdd`) |
| Page voiture (`CarsPageView`) | `navigation.goBack()`. `CarView` relit le modèle enregistré quand il reprend le focus (`useFocusEffect`) ; l'image suit seule ses changements (`useCarImage`) |

## Règles

- **Obligatoire** : marque, modèle et batterie. Si « leasing » est activé : dates de début et de fin, et kilométrage total.
  Une validation incomplète met les champs manquants en rouge.
- **Choix en cascade** : changer de marque vide le modèle et la batterie ; changer de modèle vide la batterie.
- **Limite de charge** (`chargingLimitMode`) :
  - si la voiture remonte sa limite (`CarChargingLimitRepository`, kelec-garage), elle est affichée sans slider (`LockedChargeLimit`, `chargingLimitLocked`) :
    valeur, pastille « lue depuis la voiture », barre de progression, quel que soit le modèle, avec la date de sa dernière mise à jour par la voiture si l'API la donne (`lastEnergyUpdateTimestamp`). La limite saisie par l'utilisateur (`CarType.chargingLimit`) n'est pas modifiée : elle sert de repli ;
  - sinon, le slider est libre pour les modèles de `AUTHORISED_MODELS` (voir `CarType`), et caché pour les autres.

## Limite de charge lue dans la voiture (Renault / Dacia / Alpine)

L'API Renault renvoie la limite réglée dans la voiture (`GET …/kamereon/kcm/v1/vehicles/{vin}/ev/soc-levels`, champ `socTarget`).
`syncCarChargingLimit(account, vin)` (kelec-garage) l'appelle et l'enregistre sous `<vin>/carChargingLimit` :

| Réponse (`parseSocLevelsResponse`, `carMakers/renault/socLevels.ts`) | Effet |
|---|---|
| 200 avec `socTarget` entier de 1 à 100 | limite enregistrée |
| 4xx (sauf 408 / 429), ou 200 sans `socTarget` valide : la voiture ne la gère pas | limite effacée : retour à la limite saisie |
| 5xx, 408, 429, réseau, connexion impossible : échec temporaire | rien ne change : la dernière limite connue est gardée |

Elle est récupérée :
- **sur la page voiture**, après le statut batterie, en parallèle du cockpit et de la programmation de charge (`RenaultCarLoader`),
  au chargement et à chaque tirer-pour-rafraîchir. La dernière limite connue est lue dès le cache ;
- **à l'ajout d'une voiture**, quand on valide le choix de la voiture, avant cet écran (`prepareChargingLimit`, kelec-login).

Côté page voiture, `RenaultApiHandler.setCarChargingLimit` la rend prioritaire : `getChargingLimit` (barre, puissance estimée)
renvoie la limite de la voiture, sinon la limite saisie (modèle compatible), sinon 100. `shouldDisplayChargingLimit`
affiche la barre dès que la voiture remonte sa limite, même pour un modèle hors de `AUTHORISED_MODELS`.

Démo : 80 % (`DEMO_SOC_TARGET`), sans appel. Hyundai : inchangé (la limite vient de son statut).
Natif (widgets, montre) : non concerné pour l'instant, la limite Renault n'y est pas affichée.

## Historique du refactor

- `kelec-login/views/Steps/Step4/` a été déplacé dans `kelec-car-type` (avec `git mv`) :
  `CarModelSelector` → `CarTypeScreen`, `CarModelChoiceLeasing` → `LeasingCard`, `DropDownView` → `AsyncDropDown`.
- **Paramètres de route rendus sérialisables** : il n'y a plus d'objet `CarModel` (on passe `vin` et `imageUrl`). L'écran affiche l'image enregistrée pour ce VIN (`useCarImage`, dont la photo de l'utilisateur), et `imageUrl` seulement s'il n'y en a pas encore (ajout)
  ni de callback `onConfirmUpdate` dans les paramètres (il devient la prop `onConfirmed` de l'écran).
- La page voiture n'importe plus de fichier interne de `kelec-login`.
- Au passage (PR précédente) : le style du lien « Ma voiture n'est pas listée » est corrigé.

## Tests

- `__tests__/packages/kelec-car-type/carTypeForm.test.ts` : libellé de batterie, validité, limite de charge,
  aller-retour formulaire ⇄ CarType, enchaînement des choix, formulaire incomplet non enregistré, pré-remplissage puis enregistrement.
- Tests d'intégration existants : `__tests__/CarView/CarModelChoiceStep.test.tsx`, `CarModelChoiceStep/CarModelChoiceLeasing.test.tsx`, `AddView/*`.
