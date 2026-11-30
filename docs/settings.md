# Packages `kelec-settings` et `kelec-preferences`

L'onglet « Réglages » contient :
- des liens (feedback, traduction, Discord) ;
- la synchro Apple Watch ;
- la déconnexion ;
- les préférences d'affichage et de la voiture ;
- les tarifs de l'électricité ([`kelec-charge-cost`](./charge-cost.md), pages poussées par-dessus les réglages) ;
- une section Debug.

Deux packages le composent :
- **`kelec-settings`** (feature) : l'écran, avec ses contrôleurs et ses vues.
- **`kelec-preferences`** (domaine partagé) : les préférences de l'app (`AppPreferences`), leur stockage et leur mise à jour.
  Ce package est utilisé par Réglages, la page carte (type de carte) et `Main` (chargement), et lu par de nombreuses features via `MainContext`.

Pattern général : voir [packages-pattern.md](./packages-pattern.md).

## Structure

```
kelec-preferences/                    (domaine partagé, importé via index.ts)
├── models/preferencesChanges.ts      applyChanges (copie + dépendances), affectsWidgets
├── services/preferencesRepository.ts get / update (stockage + envoi aux widgets si besoin)
├── services/colorTheme.ts            COLOR_THEMES, applyColorTheme (thème auto / clair / sombre)
├── controllers/usePreferences.ts     { preferences, update(patch) } : enregistre puis recharge dans toute l'app
└── index.ts

kelec-settings/                       (feature)
├── services/
│   ├── externalLinks.ts        URLs (feedback, traduction, Discord, LinkedIn, don) + ouverture
│   ├── appleWatchSync.ts       Envoi du compte, des préférences et des cookies à la montre
│   ├── widgetLogsExport.ts     (Debug) export des logs des widgets
│   └── timezoneOffsets.ts      Décalages proposés (-5 … +5)
├── controllers/
│   ├── settingsTypes.ts        OptionType, SettingItem, SettingSection
│   └── useSettingsController.ts Sections (déclaratives) + actions + état des modales
├── routes.ts                   SETTINGS_ROUTE, SettingsParamList
└── views/
    ├── SettingsNavigator.tsx   Pile native de l'onglet : réglages, puis pages des tarifs
    ├── SettingsView.tsx        Écran
    ├── SettingsHeader.tsx      Titre « Réglages »
    ├── AuthorCard.tsx          Carte du haut : crédits (lien LinkedIn) et bouton « Offrez-moi un café »
    ├── SettingsSection.tsx     Titre + carte qui regroupe les lignes (séparateurs entre lignes visibles)
    ├── SettingRow.tsx          Une ligne (navigation ou interrupteur)
    ├── settingsStyles.ts       Styles partagés (carte, titres, séparateur)
    ├── ChoiceModal.tsx         Choix d'une valeur dans une liste (décalage horaire des charges programmées, thème)
    └── debug/DebugZoneView.tsx Zone de debug (laissée telle quelle, exclue de Sonar)
```

Le modèle `AppPreferences` reste dans `src/lib/appPreferences` : il est importé par `src/lib` (apiHandlers, utils graphiques).
Le déplacer dans un package ferait dépendre `src/lib` d'un package, c'est-à-dire la dépendance à l'envers.

## Mise à jour d'une préférence

1. Un contrôleur appelle `usePreferences().update({ champ: valeur })`.
2. `PreferencesRepository.update` crée une **copie** des préférences avec les changements (`applyChanges`). Il ne modifie plus l'objet du contexte.
   Règle de dépendance : désactiver `displayMiles` désactive aussi `convertToMiles`.
3. La copie est enregistrée (`AppStorage`, clé `appPreferences`).
4. **Widgets natifs** : ils ne lisent que `displayMiles` et `convertToMiles` (iOS et Android). `saveNativePreferences` n'est donc appelé
   que si l'un de ces deux champs change (`affectsWidgets`).
5. `reloadAppPreferences()` recharge les préférences dans toute l'app.

## Thème (clair / sombre)

`colorTheme` vaut `auto` (par défaut : l'app suit le téléphone), `light` ou `dark`. Les préférences enregistrées avant ce réglage n'ont pas
ce champ et restent donc en `auto`.

`Main` appelle `applyColorTheme` à chaque changement, qui passe par `Appearance.setColorScheme` de React Native :
- tous les `useColorScheme()` de l'app renvoient le thème forcé, sans rien changer dans les vues ;
- iOS : `overrideUserInterfaceStyle` sur les fenêtres de l'app ;
- Android : `AppCompatDelegate.setDefaultNightMode`. `MainActivity` déclare `uiMode` dans `configChanges` : l'activité n'est pas recréée,
  et `ReactActivity` transmet le changement à JS.

Avant le chargement des préférences (écran de chargement), l'app suit le téléphone. Les widgets et les montres ne sont pas concernés.

L'**Apple Watch** ne reçoit les préférences que via le bouton « Sync with Apple Watch » (`syncWithAppleWatch`), jamais automatiquement.

## Mise en page

Même style que la page Compte ([profile.md](./profile.md)) : titre simple, puis une `ScrollView` de cartes (`primaryContainer`, bordure fine, coins à 2).
Le nom de l'utilisateur n'est plus affiché en haut (la maquette n'a que « Réglages »). Le bas défile sous la barre d'onglets flottante.

## Sections

Les sections sont décrites de façon déclarative dans `useSettingsController`. Chaque ligne a :
- `icon` (qui sert aussi au `testID` : `testSettingRow<icon>`), `title`, `description` éventuelle ;
- `type` (`NAVIGATE` ou `SWITCH`), `onPress`, `switchValue` ;
- `visible` (ex. « Convertir en miles » n'est visible que si les miles sont activés) ;
- `showTitle` au niveau de la section (la section « Général » n'a pas de titre).

Ces indicateurs remplacent les anciennes comparaisons de textes traduits (`item.title == getTranslation("convertToMiles")`).

## Stockage

| Clé | Contenu | Propriétaire |
|---|---|---|
| `appPreferences` | `AppPreferences` (JSON) | `kelec-preferences` |
| `appPreferences` (stockage partagé natif) | Mêmes préférences, lues par les widgets | `kelec-preferences` (`saveNativePreferences`) |

## Historique du refactor

- `screen/loggedIn/SettingsTab/` a été déplacé dans `kelec-settings`, et `SettingsView` (455 lignes) a été découpé en contrôleur, services et vues.
- `storageHandler.getAppPreferences` / `setAppPreferences` ont été remplacés par `PreferencesRepository`. La page carte (`mapType`) passe aussi par `usePreferences`.
- **Fuseau horaire** : la sélection rechargeait les préférences sans attendre la fin de l'enregistrement. Elle attend maintenant, puis ferme la fenêtre.
- **Modification directe de l'objet du contexte** (`appPreferences.hideMap = …`) : elle est remplacée par une copie.
- **Debug zone** : seul le fichier a été déplacé, sans toucher au contenu en dehors des chemins d'import. L'exclusion correspondante a été mise à jour dans `sonar-project.properties`.
  Elle contient un import de `BigButton`, un fichier qui n'existe plus : c'est l'une des 2 erreurs TypeScript connues.
  Babel supprime cet import inutilisé, donc il n'a pas d'effet à l'exécution.
- La déconnexion passe par `logOut(currentUser)` de `kelec-garage` (PR « account »), qui efface aussi les identifiants du trousseau.

## Tests

- `__tests__/packages/kelec-preferences/preferences.test.ts` :
  - valeurs par défaut, copie sans modifier l'original ;
  - widgets mis à jour seulement quand les unités changent ;
  - dépendance miles → conversion ;
  - thème `auto` par défaut, y compris pour des préférences enregistrées sans ce champ.
- `__tests__/packages/kelec-settings/settingsServices.test.ts` : nom affiché, décalages horaires.
- Tests d'intégration : `__tests__/SettingsView/SettingsView.test.tsx`, avec un test sur la sélection du fuseau horaire (valeur enregistrée, fenêtre fermée, valeur affichée à la réouverture)
  et un sur le choix du thème (`auto` appliqué au démarrage, `dark` enregistré et appliqué).
