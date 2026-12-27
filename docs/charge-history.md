# Package `kelec-charge-history`

Historique des charges d'une voiture : carte résumé sur la page voiture, écran d'historique par mois,
filtres, tri, fusion des charges, coût des charges et export Excel. L'import d'un export est dans un package à part,
[`kelec-charge-import`](./charge-import.md), qui passe par l'`index.ts` de ce package.

Pattern général : voir [packages-pattern.md](./packages-pattern.md).

## Structure

```
kelec-charge-history/
├── models/
│   ├── Charge.ts              Une charge (ou une session V2G), construction depuis le JSON / l'API V2G
│   ├── ChargesHistory.ts      Toutes les charges d'une voiture + totaux (énergie, durée)
│   ├── ChargeMonth.ts         Charges regroupées par mois (+ jours du mini-graphique)
│   ├── ChargesYearSummary.ts  Bilan annuel : totaux par mois et de l'année, donnée tracée, échelle du graphique
│   ├── ChargeCosts.ts         Coût d'une charge et format du montant (devise des tarifs)
│   ├── ChargeCostOverrides.ts Prix saisis à la main, retrouvés par le début de la charge (à 5 s près)
│   ├── ChargeDetailLayout.ts  Cartes du détail (identifiants, tailles fixes), disposition (ordre, cartes masquées)
│   ├── ChargesHistoryLayout.ts Personnalisation de l'historique : cartes affichées, éléments de chaque carte (ordre, masqués),
│   │                          blocs de la carte d'une charge (tailles permises, jauge) et ses modèles
│   ├── ChargeEdits.ts         Corrections saisies à la main (sans le début), appliquées par-dessus l'historique
│   ├── ChargePrice.ts         Source du prix d'une charge (tarif du profil / prix payé) et unité de saisie (total / au kWh)
│   ├── ChargeProfileAssignments.ts   Profil de recharge choisi par charge, retrouvée par son début (à 5 s près)
│   └── Filter.ts              Types de filtres et liste des filtres disponibles
├── services/
│   ├── chargesFilters.ts      Application, édition et libellés des filtres (pur)
│   ├── chargeMonths.ts        Tri, fusion, regroupement par mois, jours du graphique (pur)
│   ├── mileageAtStart.ts      Kilométrage au début d'une charge (pur)
│   ├── chargesYearSummary.ts  Années de l'historique, bilan d'une année, échelle « ronde » du graphique (pur)
│   ├── chargePeriod.ts        Période d'une charge (« 08:00 - 11:22 (04/07/25) »), jour et heures du détail, au format de l'appareil (pur)
│   ├── statsRow.ts            Les stats d'une carte tiennent-elles sur une ligne ? (sinon, grande police : grille de deux colonnes)
│   ├── detailGrid.ts          Grille du détail : placement (packGrid), positions, place de dépôt, déplacer / masquer (pur)
│   ├── chargeDetailLayoutRepository.ts   Disposition du détail (chargeDetailLayout, commune à toutes les voitures)
│   ├── chargesSummaryMetricRepository.ts Donnée tracée par le graphique du bilan (chargesSummaryMetric, commune à toutes les voitures)
│   ├── itemsLayout.ts         Liste d'éléments personnalisable : lecture du stockage, éléments affichés, déplacer, masquer (pur)
│   ├── sameLayout.ts          Deux personnalisations sont-elles identiques ? (rien à enregistrer) (pur)
│   ├── chargesHistoryLayout.ts  Personnalisation lue du stockage (valeurs par défaut, tailles permises) (pur)
│   ├── blockGrid.ts           Carte en blocs (carte d'une charge, bilan) : lignes, positions, place de dépôt d'un bloc glissé (pur)
│   ├── cardTextScale.ts       Styles aux textes mis à l'échelle (taille des textes des cartes) (pur)
│   ├── chargeCardGrid.ts      Carte d'une charge : blocs affichés, lignes (sur blockGrid), tailles du menu, modèles (pur)
│   ├── summaryCard.ts         Bilan : blocs proposés et affichés, lignes (3 petites tuiles, 2 moyennes), groupes de lignes (pur)
│   ├── chargesSummaryStats.ts Chiffres des blocs du bilan pour une période : coût, prix du kWh, AC / DC, moyennes (pur)
│   ├── chargesHistoryLayoutRepository.ts Personnalisation de l'historique (chargesHistoryLayout, commune à toutes les voitures)
│   ├── chargeEditDraft.ts     Brouillon du mode édition → correction (seuls les champs ≠ voiture), validation, miles (pur)
│   ├── chargeEditsRepository.ts   Corrections (<vin>/chargeEdits)
│   ├── manualPrice.ts         Prix payé : total à partir d'un montant ou d'un prix au kWh, conversion de la saisie (pur)
│   ├── chargesRepository.ts   Persistance locale (BatchedList de kelec-storage)
│   ├── knownChargeStarts.ts   Débuts de charge déjà vus, pour les doublons (à 5 s près)
│   ├── chargesExport.ts       Génération xlsx + feuille de partage
│   ├── chargeCost.ts          Coût d'une charge : prix saisi, sinon tarif (V2G : aucun ; fusionnée : somme des sous-charges) (pur)
│   ├── chargeCostOverridesRepository.ts   Prix saisis à la main (<vin>/chargeCostOverrides)
│   ├── createChargesSource.ts Choix de la source selon le constructeur
│   └── sources/
│       ├── renaultChargesSource.ts   Renault / Dacia / Alpine : API historique + sessions V2G
│       └── demoChargesSource.ts      Données de démo par VIN (dont sessions V2G), import gardé en mémoire
├── controllers/
│   ├── ChargesHistoryProvider.tsx      Historique partagé d'une voiture : useChargesHistory() → { history, sync, importCharges, dcThresholdKw… }
│   ├── useChargesHistoryController.ts  État de l'écran : filtres, tri, pagination, modales, export
│   ├── ChargesFiltersContext.ts        Filtres actifs, pour les vues de filtres
│   ├── ChargeCostsContext.ts, useChargeCosts.ts   Coût des charges pour les vues (null sans tarif ni prix saisi)
│   ├── OpenChargeContext.ts            Ouverture du détail d'une charge depuis sa carte
│   ├── useChargesHistoryLayout.ts      Personnalisation de l'historique : lue à l'ouverture, partagée entre écrans à chaque enregistrement
│   ├── ChargesLayoutContext.ts         Personnalisation appliquée aux cartes (mois, charges) ; par défaut, l'affichage d'origine
│   ├── useChargesHistoryLayoutDraft.ts Brouillon de la personnalisation de l'historique (vue des mois comprise)
│   ├── useLeaveLayoutEditor.ts        Enregistrer et quitter, ou demander quoi faire des changements (historique et détail)
│   ├── useChargeDetailLayout.ts       Disposition du détail et mode « disposition » (brouillon) : déplacer, masquer, remettre, enregistrer
│   ├── useChargeEditor.ts             Mode édition du détail : brouillon, enregistrement, retour aux données de la voiture
│   ├── useChargeDetail.ts              Détail d'une charge : profil et source du prix en brouillon, coût au tarif du profil (et détail HP / HC / HSC), enregistrement
│   ├── useChargesYearSummary.ts        Bilan : période (année, la plus récente par défaut, ou « depuis le début ») et donnée tracée
│   ├── useScrollToMonth.ts             Défilement vers le mois d'une barre touchée (attend la pagination, mois pas encore rendus)
│   ├── useChargesFiltersDraft.ts       Brouillon de la feuille des filtres : appliqué par « Appliquer », vidé par « Réinitialiser »
│   └── useNumericalFilterController.ts Champs min / max d'un filtre numérique
├── views/
│   ├── ChargesSummaryCard.tsx   Carte de la page voiture (totaux)
│   ├── ChargesHistoryView.tsx   Écran d'historique
│   ├── ChargesOptionsSheet.tsx  Feuille « … » : tri, personnalisation, tarifs, import (si proposé) et export
│   ├── layout/ChargesHistoryLayoutView.tsx  Personnalisation (CHARGES_HISTORY_LAYOUT_ROUTE) : cartes affichées, puis par carte
│   │                            un aperçu en direct (vraie carte, inerte) et ses éléments (ReorderableList de kelec-model)
│   ├── layout/BlockGridEditor.tsx   Éditeur d'une carte en blocs : modèles, blocs à glisser, bouton et menu des tailles, réglages, blocs masqués
│   ├── layout/ChargeCardEditor.tsx  Carte d'une charge dans BlockGridEditor (anneau à gauche, style de la jauge)
│   ├── layout/SummaryCardEditor.tsx Bilan dans BlockGridEditor (sous son en-tête, inerte)
│   ├── layout/SaveLayoutFooter.tsx  « Enregistrer », fixé en bas (historique et détail)
│   ├── cardScale.ts                 Taille des textes et des icônes des cartes (useCardScale, useScaledStyles)
│   ├── card/ChargeCardBlocks.tsx    Blocs de la carte d'une charge (petits, moyens, grands, jauge en barre), communs à la carte et à l'éditeur
│   ├── SetTariffBanner.tsx      Invitation à définir un tarif (tant qu'il n'y en a pas)
│   ├── detail/                  Détail d'une charge (CHARGE_DETAIL_ROUTE, param chargeStartDate) :
│   │   ├── ChargeDetailView.tsx     Écran : en-tête (disposition + crayon collés), grille des cartes
│   │   ├── AddCardSheet.tsx         Feuille « Ajouter une carte » : aperçu (vraie carte, inerte) de chaque carte masquée
│   │   ├── ChargeDetailGrid.tsx     Grille façon widgets iOS : mesure des cartes, place de chacune, dépôt de la carte glissée
│   │   ├── SizeHandle.tsx           Bouton de taille d'un bloc (appui court ou long)
│   │   ├── SizeMenu.tsx             Petit menu des tailles, près du bouton
│   │   ├── DetailGridCard.tsx       Une carte : place animée (Reanimated), glissement après appui long, tremblement, « – »
│   │   ├── ChargeDetailHero.tsx     Anneau de niveau (% ajouté au centre), AC / DC / V2G, niveaux, jour et heures
│   │   ├── ChargeStatTiles.tsx      Tuiles (une carte chacune) : durée, énergie, puissance, kilométrage (V2G : chargée, rendue, bilan)
│   │   ├── ChargePriceCard.tsx      Prix (de la source choisie, brouillon compris), profil de recharge (pastilles), puis les sources de prix
│   │   ├── PriceSourceOption.tsx    Une source (bouton radio) et son détail une fois choisie
│   │   ├── TariffBreakdown.tsx      Coût au tarif par type de prix (fixe / HP / HC / HSC), pertes, ou lien vers les tarifs
│   │   ├── ChargeEditView.tsx       Mode édition (crayon de l'en-tête) : fin, niveaux, énergie, kilométrage, V2G, AC / DC
│   │   ├── EditRow.tsx, DateTimeField.tsx   Ligne du mode édition (pastille, retour à la valeur de la voiture), date et heure
│   │   ├── ManualPriceEditor.tsx    Saisie du prix payé (total ou au kWh), conversion, écart avec le tarif
│   │   └── DetailCard.tsx, DetailIcon.tsx   Carte et icône teintée du détail
│   ├── ActiveFiltersRow.tsx     Bouton Filtres + pastilles des filtres actifs
│   ├── summary/                 Bilan annuel, en haut de la liste :
│   │   ├── ChargesYearSummaryCard.tsx  En-tête (donnée tracée et année, `SummaryHeader`), puis les blocs du bilan
│   │   ├── SummaryBlocks.tsx        Blocs du bilan à leur taille : graphique (grand ou plus bas), chiffres (ligne, tuile, petite tuile)
│   │   ├── SummaryTotalRow.tsx      Ligne d'un chiffre en grand : icône, libellé (et détail), valeur
│   │   ├── ChargesYearChart.tsx     Une barre par mois (dégradé `chargeAdded` → `chargeAddedEnd` ; gris : mois sans charge)
│   │   └── SummaryChoiceSheet.tsx   Feuille de choix (donnée, année)
│   ├── month/                   Un mois, dans une carte :
│   │   ├── ChargeMonthSection.tsx   En-tête, vue calendrier ou barres, liste des charges (filtrée par le jour sélectionné)
│   │   ├── ChargeMonthCharges.tsx   Sans regroupement par mois : les charges du mois, chacune dans sa carte
│   │   ├── ChargeMonthHeader.tsx    Mois, nombre de charges + éclair, kWh / durée / coût, chevron ; tout l'en-tête replie le mois
│   │   ├── ChargeMonthViewToggle.tsx  « Vue calendrier » / « Vue liste »
│   │   ├── ChargeMonthCalendar.tsx  Calendrier lundi → dimanche : éclair par jour chargé, aujourd'hui en rouge, futur grisé
│   │   └── ChargeMonthBars.tsx      Vue liste : une barre par jour (couleurs du thème `chargeAdded` / `chargeStart`)
│   ├── ChargeCard.tsx           Une charge : anneau de niveau, période, prise + niveaux, stats, coût / km, fusion
│   ├── ChargeLevelRing.tsx      Anneau de niveau (thème : `chargeStart` niveau bas, `chargeAdded` ajouté, `chargeV2G` V2G ; gris : reste)
│   ├── BatteryPlusIcon.tsx      Icône « batterie + » (Figma), pour le % ajouté
│   ├── historyColours.ts        Couleurs des vues de l'historique (textes, bordures, séparateurs)
│   └── filters/                 Feuille des filtres (BottomSheet) : ChargesFiltersSheet, une FilterSection par filtre
│                                (numériques « Supérieure à / Inférieure à », dates, AC / DC / fusionnées uniquement en interrupteurs)
├── types/chargesSource.ts       Interface ChargesSource
├── routes.ts                    CHARGES_HISTORY_ROUTE, CHARGE_DETAIL_ROUTE, CHARGES_HISTORY_LAYOUT_ROUTE
└── index.ts                     API publique : Charge, useChargesHistory, KnownChargeStarts (utilisés par kelec-charge-import)
```

## Flux de données

1. `ChargesHistoryProvider` est monté par voiture dans `CarsPageView`.
2. Au montage : `source.loadCached()` lit `ChargesRepository` et met à jour l'historique.
3. Après un fetch batterie réussi (`useCarData` → `onNetworkLoaded`), `CarView` appelle `sync()` :
   - `RenaultChargesSource` récupère l'historique (`account.fetchChargesHistory`), le fusionne avec le stockage, puis fait de même avec les sessions V2G si le `CarType` les supporte ;
   - l'historique complet est renvoyé et diffusé.
4. `ChargesSummaryCard` et `ChargesHistoryView` lisent `useChargesHistory()`. L'écran d'historique se met donc à jour si la synchro se termine pendant qu'il est ouvert.
5. La carte résumé n'est affichée que si l'historique est disponible (`history.shouldDisplayChargesCard()`).
   Hyundai n'a pas de source (`createChargesSource` renvoie `null`) : l'historique reste indisponible et la carte n'apparaît pas.

## Charge AC ou DC

Une charge est DC si sa puissance moyenne dépasse ce que le chargeur embarqué de la voiture permet en AC :
`Charge.dcThresholdKw(maxAcPower)` = puissance AC maximale du `CarType` × 1,1 (marge : la durée est arrondie à la minute).
Si le modèle n'est pas renseigné (`max_ac_power` à 0), le seuil reste à 26 kW (`Charge.DC_THRESHOLD_KW`).
`ChargesHistoryProvider` lit le `CarType` et expose `dcThresholdKw` (lu par les cartes et l'en-tête des mois, passé aux filtres).
`ChargesHistoryView` le relit à l'ouverture (`reloadDcThreshold`) : le modèle a pu être modifié depuis le montage du Provider.

## Stockage

| Clé | Contenu |
|---|---|
| `<vin>/chargesHistoryAmount` | Nombre de charges |
| `<vin>/chargesHistoryIndex<i>` | Lots de 50 charges (JSON) |
| `<vin>/chargesHistorySaved` | Ancien format (toutes les charges dans une seule entrée) : relu si présent, supprimé à la première écriture |
| `<vin>/chargeCostOverrides` | Prix saisis à la main : `[{ chargeStartDate, amount }]` |
| `chargeDetailLayout` | Disposition du détail d'une charge (commune à toutes les voitures) : `{ order, hidden }` |
| `chargesHistoryLayout` | Personnalisation de l'historique (commune à toutes les voitures) : `{ showSummary, groupByMonth, summary, monthHeader, monthContent, charge }` |
| `chargesSummaryMetric` | Donnée tracée par le graphique du bilan (commune à toutes les voitures) : `count`, `energy` ou `time` (texte brut) |
| `<vin>/chargeEdits` | Corrections saisies à la main : `[{ chargeStartDate, <champs corrigés> }]` |

- Les noms des champs sérialisés de `Charge` (`chargeStartDate`, `V2GEnergyDischarged`…) **ne doivent pas changer** : ils servent au stockage et à l'export.
- Lors d'un enregistrement, l'app dédoublonne sur l'**instant** de début, **à 5 secondes près** (`KnownChargeStarts`) : une date peut avoir ou non des millisecondes, et l'API Renault a déjà renvoyé une même charge avec une seconde d'écart d'un jour à l'autre. Elle trie ensuite par date croissante et calcule le kilométrage de départ quand l'historique kilométrique natif le permet.
  - `saveNewCharges` (API) : en cas de doublon, la nouvelle charge l'emporte.
  - `addMissingCharges` (import) : en cas de doublon, la charge déjà stockée l'emporte.
- Import : une source qui accepte des charges implémente `importCharges` (Renault : stockées ; démo : en mémoire, perdues au redémarrage). Le provider expose alors `importCharges`, sinon `null` et le bouton d'import n'est pas affiché.
  `ChargesHistoryView` reçoit `onImport` de `CarsPageView`, qui seul connaît la route d'import : `kelec-charge-history` ne dépend pas de `kelec-charge-import`.

## Coût des charges

Les tarifs sont ceux de la voiture, dans [`kelec-charge-cost`](./charge-cost.md) (VIN fourni par `ChargesHistoryProvider`, devise commune à l'app), lus via son `index.ts` et mis à jour à chaque enregistrement
(au retour des pages des tarifs, ou depuis l'onglet Réglages).

- `ChargeCard` : coût de la charge (`chargeCostText`) sur la ligne d'infos sous les stats, avec le kilométrage au début.
  Le type de charge (`chargeCurrentType`) est la prise avant les niveaux : Type 2 en AC, CCS2 en DC (`isDCCharge`, seuil de la voiture),
  avec « AC » / « DC » en libellé d'accessibilité.
  Stats : durée | kWh | % | puissance moyenne ; session V2G : durée | % | kWh chargés | kWh rendus à la maison | bilan. En-tête du mois : total des charges affichées (`chargeIndexCost`).
- Rien n'est affiché sans tarif ; une bannière (`setTariffBanner`) ouvre alors les tarifs. La feuille « … » a aussi un bouton « Tarif d'électricité ».
- `ChargesHistoryView` reçoit `onOpenTariffs` de `CarsPageView`, qui enregistre les pages des tarifs (`TARIFF_LIST_ROUTE`, `TARIFF_EDITOR_ROUTE`) et les ouvre pour cette voiture.
- Les pertes à la recharge de la voiture (en %, page des tarifs) s'ajoutent au coût au tarif, pas aux prix saisis à la main.
- Session V2G : pas de coût. Charge fusionnée : somme du coût des sous-charges, chacune à ses horaires (HP / HC / HSC).
- Le coût est calculé à l'affichage, jamais stocké : changer un tarif met à jour tout l'historique.

### Détail d'une charge et prix saisis à la main

Toucher la carte d'une charge simple (n'importe où, hors de ses boutons) ouvre son détail (`CHARGE_DETAIL_ROUTE`), même sans tarif.
Toucher une charge fusionnée affiche ses sous-charges, qui ont chacune leur détail (la feuille se ferme avant l'ouverture).
- **Détail** : niveaux, jour et heures, prise (AC / DC selon le seuil de la voiture), V2G, durée, énergie, puissance moyenne, kilométrage au départ.
- **Prix** : le montant de la source choisie et son prix au kWh, puis la **liste des sources de prix** (`ChargePriceSource`) :
  - « Au tarif » : coût au tarif du profil de la charge, détaillé par type de prix (fixe, heures pleines, heures creuses, heures super creuses : `computeCostBreakdown`
    de `kelec-charge-cost`), pertes comprises. Sans tarif : lien vers les tarifs de ce profil. Session V2G : pas de coût au tarif.
  - « Prix payé » : montant **total** ou **prix au kWh** (× l'énergie de la charge), avec la conversion dans l'autre unité et l'écart avec le tarif.
    Changer d'unité convertit la saisie. C'est toujours le total qui est enregistré.
- Le choix et la saisie sont un **brouillon** : « Enregistrer » (fixé en bas) n'apparaît qu'après un changement. On reste sur le détail après l'enregistrement.
  Choisir « Tarif de la maison » puis enregistrer retire le prix saisi.
- **Le prix saisi l'emporte** sur le tarif (y compris pour une session V2G). Il est signalé par une icône ✎ à côté du coût dans l'historique.
- **Charge fusionnée** : pas de prix à elle (elle commence comme sa première sous-charge, on ne cherche donc pas de prix pour elle) ;
  son coût est la somme des sous-charges, chacune avec son prix saisi ou au tarif ; ✎ si l'une d'elles a un prix saisi.
- **Stockage des prix** : `<vin>/chargeCostOverrides`, liste de `{ chargeStartDate, amount }`, **à part des charges** : une synchro remplace la charge
  stockée par celle de l'API (`saveNewCharges`) et effacerait un champ ajouté à `Charge`. La charge est retrouvée par son début à 5 s près,
  comme les doublons. L'état est porté par `ChargesHistoryProvider` (partagé par l'historique et le détail).
- Sans aucun tarif, le coût n'est pas affiché dans l'historique ; les prix déjà saisis restent affichés.
- Supprimer une voiture garde ses données locales, prix saisis compris (comme l'historique).

### Profil de recharge d'une charge

Les profils (domicile, extérieur…) et leurs tarifs sont dans [`kelec-charge-cost`](./charge-cost.md#profils-de-recharge).

- **Détail** : sur la carte du prix, une pastille par profil (`chargeProfile<id>`) pour passer de l'un à l'autre, et « Nouveau profil »
  (`addChargeProfileButton`, page fournie par `CarsPageView`). Le choix fait partie du brouillon (« Enregistrer »).
- **Profil au prix variable** : pas de sources, seulement la saisie du prix payé (`variablePriceEditor`). On peut enregistrer le profil sans prix
  (la charge n'a alors pas de coût) et le saisir plus tard. Revenir d'un prix variable à un profil avec tarif repasse sur « Au tarif ».
- **Coût** : prix saisi, sinon tarif du profil de la charge (`profileTariffs(findProfile(...))`, aucun pour un prix variable). Charge fusionnée : chaque sous-charge avec son profil.
- **Stockage** : `<vin>/chargeProfileAssignments`, à part des charges comme les prix saisis. La clé appartient à `kelec-charge-cost`
  (`ChargeProfileAssignmentsRepository`, via son `index.ts`), qui y reporte les charges d'un profil supprimé sur le profil par défaut.
  Le profil choisi est toujours enregistré, domicile compris ; une charge jamais modifiée n'a pas d'entrée (profil par défaut).
  L'import / l'export ne reprennent pas le profil.

### Disposition du détail (cartes façon widgets iOS)

Le détail est une grille de cartes à **taille fixe** : deux colonnes, une petite carte (une tuile de chiffre) en occupe une,
une grande (niveaux, prix) toute la largeur (`DETAIL_CARD_SIZES`).

- **Placement** (`packGrid`) : dans l'ordre, chaque carte prend la première place libre où elle tient. Une petite carte
  comble donc le trou laissé à côté d'une autre petite carte avant une grande. La hauteur d'une ligne est celle de sa plus haute carte :
  les cartes sont mesurées (`onLayout`, à leur largeur dans la grille), puis posées en absolu ; la grille reste invisible
  tant qu'elles ne sont pas toutes mesurées. Tant que la largeur n'est pas connue (et dans Jest), elles sont l'une sous l'autre.
- **Mode disposition** : bouton à gauche du crayon (les deux collés, `PageHeader` `actions`). Les cartes tremblent ;
  leur contenu ne réagit plus. Un **appui long** (150 ms, un glissement plus rapide fait défiler) saisit une carte, qui suit le doigt
  (`react-native-gesture-handler` + `react-native-reanimated`, sur le thread UI) ; les autres se décalent vers leur nouvelle place
  (`dropIndex` : la place dont le centre est le plus proche de la carte). La page ne défile pas pendant le glissement
  (`scrollEnabled`) : sa liste a donc `contentInsetAdjustmentBehavior="always"`, car avec « automatic » iOS retire la marge de la barre
  d'onglets d'une liste qui ne défile plus, et tout le contenu sautait vers le bas. La place et la largeur des cartes changent en douceur
  (ressort) ; une fois affichée, la grille ne redevient pas invisible pendant ces changements.
- **Masquer** : « – » en haut à gauche de chaque carte, en mode disposition. **Remettre** : « Ajouter une carte » sous la grille
  (grisé sans carte masquée) ouvre une feuille des cartes masquées que la charge peut afficher ; une carte remise retrouve sa place dans l'ordre.
  « Disposition par défaut », juste en dessous, n'est affiché que si elle a changé (`isDefaultLayout`). Comme la galerie des widgets iOS, chaque carte
  de la feuille est montrée telle quelle, à sa taille de grille, sans touche ni lecteur d'écran dedans (la touche entière porte son nom : en test,
  `includeHiddenElements` pour lire l'aperçu). Toutes les cartes masquées : un cadre invite à en remettre et ouvre directement la feuille.
- **Enregistrer / quitter** : voir [plus bas](#enregistrer-ou-quitter-une-personnalisation).
- **Position des cartes** : en mode disposition, par translation (animée) ; sinon par `left` / `top`. Le `ScrollView` d'Android ne compte pas les
  translations quand il amène à l'écran le champ touché : la saisie du prix restait sous le clavier.
- **Une seule disposition** pour toutes les charges et toutes les voitures (`chargeDetailLayout`, `AppStorage`) : `order` contient
  toutes les cartes, masquées comprises. Une carte qu'une charge n'a pas (V2G, kilométrage inconnu) est sautée, sa place est gardée.
  À la lecture, les identifiants inconnus sont retirés et les cartes ajoutées depuis à l'app mises à la fin (`normalizeLayout`).
- Le retour (‹, geste d'iOS, touche d'Android) termine le mode disposition ou édition avant de quitter le détail (`usePreventRemove`).

### Enregistrer ou quitter une personnalisation

La même règle pour l'historique et le détail (`useLeaveLayoutEditor`, `SaveLayoutFooter`) :

- Les changements sont un **brouillon** (`useChargesHistoryLayoutDraft`, `useChargeDetailLayout`), visible à l'écran mais ni enregistré ni appliqué.
- **« Enregistrer »**, fixé en bas (`saveLayoutButton`), enregistre et quitte. L'en-tête n'a que le retour.
- **Retour** : sans changement (`isSameLayout`), on quitte ; sinon une alerte propose Annuler, Quitter sans enregistrer ou Enregistrer.

### Personnalisation de l'historique

Bouton de l'en-tête, collé à « … » (`customizeHistoryHeaderButton`), ou feuille « … » → « Personnaliser l'affichage » (`CHARGES_HISTORY_LAYOUT_ROUTE`).
Même icône que la disposition du détail (`LAYOUT_ICON`, `view-dashboard-edit-outline` : un tableau de bord et un crayon ; pas `tune`, des curseurs qui évoquent les réglages ou les filtres). Par défaut, l'historique est celui d'avant la personnalisation.

- **Taille des textes** : boutons − / + de la carte « Affichage » (`layoutTextSmaller`, `layoutTextBigger`).
  Un facteur (`textScale`, un de `CARD_TEXT_SCALES` : 0,85 à 1,6) appliqué aux textes et aux icônes des cartes (bilan, mois, charges),
  par-dessus la taille du système : les textes suivent déjà la police du système, le facteur s'y ajoute. Le reste de l'app ne change pas.
  Les pastilles, cases du calendrier, anneau et séparateurs grandissent avec ; pour ne pas déborder, les valeurs des tuiles du bilan
  et les libellés étroits (mois du graphique, jours de la semaine) rapetissent s'il le faut, les valeurs de la carte d'une charge passent à la ligne.
- **Premier niveau** : bilan affiché ou non ; charges regroupées par mois, ou toutes à la suite (une carte par charge, sans en-tête ni séparation).
- **Bilan** : un éditeur en blocs (`SummaryCardEditor`, même mécanique que la carte d'une charge : `BlockGridEditor`), sur le bilan
  de l'année la plus récente, sous son en-tête (inerte). Sans graphique, le titre est celui du bilan.
  - **Blocs** : graphique, nombre total, temps total, énergie totale, et (masqués par défaut, `SUMMARY_NEW_ITEMS`) coût total
    (avec « dont N sans prix »), prix moyen du kWh (coût ÷ énergie des charges qui ont un prix, avec le moins cher et le plus cher),
    répartition AC / DC (part des charges, barre), énergie, durée, puissance (énergie totale ÷ durée totale) et % gagné moyens par charge.
    Chiffres de la période choisie (`chargesSummaryStats`), sans les sessions V2G. Coût et prix du kWh seulement s'il y a des tarifs ou des prix saisis.
  - **Tailles** : un chiffre en grand est une ligne (les grandes lignes qui se suivent sont séparées par un trait, comme les totaux d'origine),
    en moyen une tuile (deux par ligne), en petit une tuile compacte (trois par ligne) ; le graphique en grand ou plus bas (moyen).
  - **Modèles** : Détaillé (par défaut, le bilan d'origine), Compact (les trois totaux en petites tuiles, graphique moyen), Graphique.
  - Un bilan personnalisé avant ces blocs les a masqués à la lecture (`normalizeItems`, `hiddenByDefault`) : il ne change pas.
- **Mois** : nombre de charges ; énergie, durée, coût (afficher, réordonner). Vue du mois : calendrier, liste (préférence `chargesMonthView`) ou aucune ;
  sélecteur calendrier / liste affiché ou non (sans lui, la vue choisie sur la page s'applique).
- **Carte d'une charge** : un éditeur, comme les widgets iOS, sur la dernière charge. Des blocs (jauge, période, niveaux, stats, coût, kilométrage) :
  appui long pour glisser (même mécanique que la grille du détail : `DetailGridCard`), « – » pour masquer, « Ajouter un bloc » pour les remettre,
  et une touche ouvre les réglages du bloc : taille (seulement celles qui ont du sens : `CHARGE_BLOCK_SIZES`), style de la jauge, monter / descendre, masquer.
  - **Tailles** : les petits blocs qui se suivent forment une ligne de stats (séparateurs, grille de deux colonnes en grande police),
    les moyens vont par deux, un grand bloc prend toute la ligne (`cardRows`). La carte par défaut est donc celle d'avant la personnalisation.
  - **Glisser à côté d'un bloc d'une autre taille** (`cardDropTarget`) : le bloc glissé prend la taille de son voisin (si elle lui est permise)
    pour partager sa ligne, et le bloc en place se réduit en douceur pendant que le doigt est encore posé ; seul sur sa ligne, il reprend sa taille.
    Le bloc glissé change de largeur autour du point saisi (il reste sous le doigt), et sa place se calcule avec sa taille
    au moment de la saisie : sinon sa nouvelle largeur déplaçait son centre, qui changeait sa place, et il faisait des allers-retours.
  - **Bouton de taille** (en bas à droite de chaque bloc qui a plusieurs tailles, et de l'anneau : `SizeHandle`) : un appui, court ou long
    (100 ms, avant que le bloc ne soit saisi), ouvre un petit menu près du bouton (`SizeMenu`, une modale transparente placée par
    `measureInWindow`) avec les tailles proposées (`resizeSteps`), l'actuelle cochée ; toucher une taille l'applique, toucher ailleurs ferme.
    La jauge y va de l'anneau à la barre. Les autres blocs s'ajustent en douceur (deux moyens côte à côte : l'un passé en grand prend
    sa ligne, l'autre, seul, toute la largeur). Le doigt posé sur le bouton, l'appui long du bloc est ignoré (`isHandleTouched`).
    Un glissement de la poignée a été essayé et abandonné : peu pratique, il saisissait aussi le bloc.
  - **Jauge** : anneau à gauche de la carte (hors de la grille), ou barre pleine largeur placée parmi les blocs.
  - **Modèles** : Détaillé (par défaut), Compact, Minimal, Barre. Le modèle est sélectionné tant que la carte lui est identique (`isSameCard`).
  - Les blocs V2G ne sont proposés que si l'historique a une session V2G, le coût que s'il y a des tarifs ou des prix saisis ;
    dans l'éditeur, une valeur que la dernière charge n'a pas est remplacée par un tiret.
- **Réordonner** (mois) : poignée ≡ à glisser (`ReorderableList`, la page ne défile pas pendant le glissement, marges « always » comme le détail) ; au lecteur d'écran, « monter » / « descendre ».
- Lecture : la personnalisation est lue dès l'affichage de la carte « Charges » de la page voiture (`preloadChargesHistoryLayout`)
  et gardée en mémoire ; l'historique s'ouvre donc directement avec elle. Si elle n'est pas encore lue, la liste attend
  (jamais l'historique par défaut, puis un saut vers la personnalisation).
- Une fois enregistrée, la personnalisation est appliquée aux écrans montés (`useChargesHistoryLayout`). « Disposition par défaut » par carte,
  seulement si elle a été changée. À la lecture, les valeurs invalides reprennent leur valeur par défaut et les éléments ajoutés depuis à l'app
  reviennent après leur voisin par défaut (`normalizeItems`).

### Corrections d'une charge

Le crayon de l'en-tête du détail passe en mode édition. Seuls les champs qui **n'identifient pas** la charge sont modifiables.

- **Identité d'une charge** : son instant de début, à 5 s près (`KnownChargeStarts`). C'est lui qui dédoublonne la synchro
  (`saveNewCharges` : la charge de l'API remplace la charge stockée), l'import (`addMissingCharges` : la charge stockée l'emporte),
  et qui retrouve les prix saisis et le détail (route). **Le début n'est donc pas modifiable** (affiché grisé).
- **Champs corrigeables** (`CORRECTION_FIELDS`) : fin (la durée est recalculée), niveaux de début et de fin (0 à 100 %), énergie,
  kilométrage au départ (saisi dans l'unité affichée, stocké en km ; il n'est plus « approximatif »), énergie rendue (session V2G),
  et le **type de courant** : « Auto » (déduit de la puissance : `isDCByPower`) ou forcé AC / DC (`Charge.currentType`, lu par `isDCCharge`).
- **Stockage à part** (`<vin>/chargeEdits`) : une correction enregistrée dans la charge serait effacée à la synchro suivante.
  `ChargesHistoryProvider` expose `storedHistory` (données de la voiture) et `history` (corrections appliquées : copies, jamais enregistrées).
  Tout l'affichage (cartes, mois, bilan, filtres, fusion, coût, export) utilise `history` ; l'import compare le fichier à `storedHistory`.
- Seuls les champs **différents des données de la voiture** sont enregistrés : remettre une valeur (bouton ↺) retire sa correction.
  « Revenir aux données de la voiture » retire toute la correction. Une pastille signale un champ corrigé ; « Corrigée » dans le détail,
  ✎ sur la carte (charge fusionnée : si une sous-charge est corrigée).
- **Charge fusionnée** : pas de correction à elle (on corrige ses sous-charges). Sa ligne d'export n'a pas de correction (`editedFields` vide).
- **Import** : voir [charge-import.md](./charge-import.md) : les corrections sont reprises comme les prix saisis.

## Règles métier

- **Seuil DC** : une charge est DC si sa puissance moyenne est **≥ 26 kW** (`Charge.DC_THRESHOLD_KW`, `charge.isDCCharge()`).
  Ce seuil est utilisé par le filtre « DC uniquement », le mini-graphique du mois et le surlignage des cartes.
- **Fusion** (préférence `mergeCharges`) : deux charges qui se suivent sont fusionnées quand le niveau de début de la seconde est à ±1 % du niveau de fin de la première, qu'elle commence moins de 12 h après la fin de la première, et qu'elles sont du même type (V2G ou non). Les charges d'origine sont gardées en `subCharges`.
  La fusion ne sert qu'à l'affichage et à l'export : le stockage garde les charges d'origine. Elle se fait toujours sur une liste triée par date croissante (`selectCharges`).
- **Filtre date** : les dates choisies couvrent des **journées entières** (début à 00:00:00, fin à 23:59:59.999), quelle que soit l'heure de la sélection.
- **Feuille des filtres** : les saisies modifient un brouillon (initialisé avec les filtres actifs à chaque ouverture).
  « Appliquer » remplace les filtres actifs et ferme la feuille ; la croix ferme sans appliquer ; « Réinitialiser » vide le brouillon
  (il faut ensuite appliquer). Les pastilles sous l'en-tête retirent un filtre actif immédiatement.
- **AC / DC uniquement** : « AC uniquement » garde les charges sous le seuil DC (`!isDCCharge`, sessions V2G comprises). Les deux s'excluent :
  activer l'un désactive l'autre (`getExclusiveFilter`).
- **Fusionnées uniquement** : proposé seulement si la préférence `mergeCharges` est active. Il est appliqué **après** la fusion
  (`isAfterMergeFilter`, dans `selectCharges`) ; les autres filtres portent sur les charges d'origine, avant la fusion.
- **Filtres numériques** : un champ vide n'impose pas de borne (0 pour le min, 9999 pour le max). Vider les deux champs retire le filtre.
- **Vue d'un mois déplié** : calendrier par défaut, ou barres par jour (« Vue liste »). Le choix vaut pour tous les mois et est
  enregistré dans les préférences (`chargesMonthView`, `useChargesMonthView`).
  - Calendrier : un éclair sous chaque jour où une charge **commence** (vert ; bleu si l'une est DC et que `highlightDCCharges` est active).
    Aujourd'hui est en rouge, les jours futurs grisés.
  - Toucher un jour **avec une charge** le sélectionne (cadre vert ; les jours sans charge ne sont pas sélectionnables) : seule la liste de ses charges est affichée. Toucher un autre jour change la sélection,
    retoucher le même la retire. Aucun jour sélectionné par défaut ; changer de vue retire la sélection.
- **Bilan annuel** : porte sur toutes les charges affichées (filtres et fusion compris, sans la pagination).
  Une charge compte pour le mois où elle commence. Donnée tracée au choix : nombre de charges, énergie (kWh) ou durée (heures) ;
  période au choix parmi les années qui ont des charges (la plus récente par défaut, et si les filtres retirent la période choisie),
  ou « depuis le début » s'il y a au moins deux années d'historique : une barre par année, de la première à la dernière
  (années sans charge comprises), totaux de tout l'historique ; toucher une année l'affiche.
  L'axe va de 0 à une valeur ronde (pas de 1, 2 ou 5 × 10ⁿ, 7 graduations au plus). Le bilan n'est pas affiché sans charge.
  Toucher la colonne d'un mois avec des charges replie tous les mois, déplie celui-ci et fait défiler la liste jusqu'à lui
  (`focusMonth`) ; s'il n'est pas encore chargé, la pagination est étendue jusqu'à lui.
- **Mois dépliés** : tenus par `useChargesHistoryController` (`expandedMonths`). Le premier mois de la liste est déplié ;
  un mois que les filtres retirent revient replié.
- **Question sur le nouvel historique** : `ChargesHistoryView` pose `<FeedbackPrompt form={CHARGES_HISTORY_FEEDBACK} />`
  (package `kelec-feedback`, voir [feedback.md](./feedback.md)) : à partir de la 10e ouverture, « J'aime » / « Je n'aime pas ».
- **Pagination** : 2 mois affichés au départ, un de plus à chaque fin de liste. On revient à 2 quand on change le tri.
  Le nombre de mois disponibles (`countMonths`) est calculé après la fusion : un mois dont toutes les charges sont fusionnées
  dans une charge du mois précédent n'est pas compté (sinon « charger plus » ajouterait un mois vide).
- **Export** : les charges affichées (filtrées, fusionnées si l'option est active), dans l'ordre du tri, avec les dates en heure locale.
  Une ligne fusionnée a `isAMergeCharge = true` et le nombre de sous-charges dans `subChargesCount` (dernières colonnes).
  Avec des tarifs, `cost` (arrondi au centime, vide pour une session V2G), `currency` et `isManualCost` sont ajoutés juste avant ces deux colonnes.
  Les valeurs exportées sont les valeurs corrigées. `currentType` (AC / DC) n'est écrit que s'il a été choisi à la main ; avec des corrections,
  `editedFields` liste les champs corrigés de la ligne (séparés par des virgules, vide pour une ligne fusionnée).

## Historique du refactor

1. **Vues + MVC** : le code de `screen/loggedIn/CarsTab/CarView/ChargesView.tsx/` a été déplacé dans le package.
   `RenaultCharge` a été renommé `Charge`, et `RenaultChargesHandler` a été découpé entre `ChargesHistory` et les services.
   `ChargesStorageController` est devenu `ChargesRepository`, et `lib/model/filters` est devenu `models/Filter` + `services/chargesFilters`.
2. **Données** : le fetch est sorti de `RenaultCarLoader`. `setChargesHistory`, `getChargesHistory` et `shouldDisplayChargesCard` ont été retirés de l'`ApiHandler`.
   Le provider remplace le passage de l'historique par les paramètres de route, qui n'était pas sérialisable et donnait une copie figée.
3. **Stockage** : la logique de lots est passée dans `BatchedList` (`kelec-storage`), avec les mêmes clés.
4. **Corrections apportées au passage** :
   - seuil DC unifié à 26 kW (avant : > 25 sur la carte, > 26 sur le graphique, ≥ 26 dans le filtre) ;
   - le filtre date ignorait les charges faites avant l'heure courante le jour de début (et après, le jour de fin) ;
   - vider un seul champ d'un filtre numérique laissait l'ancienne borne appliquée ;
   - calcul des jours futurs du mini-graphique (débordement de `setDate` / `setMonth`) ;
   - le tri modifiait le tableau d'origine des charges ;
   - la prop `carType`, jamais utilisée, a été supprimée des vues.

## Tests

- `__tests__/packages/kelec-charge-history/chargeServices.test.ts` :
  - filtres (dont les journées entières du filtre date), regroupement par mois, jours du graphique ;
  - fusion : critères (±1 % de niveau, moins de 12 h d'écart, même type V2G), fusion d'une liste non triée (`selectCharges`),
    mois non comptés après fusion (`countMonths`) ;
  - lignes d'export (`toRows`) : `isAMergeCharge` et `subChargesCount` en dernières colonnes, sans le détail `subCharges`.
- `__tests__/lib/chargesStorageController.test.tsx` : stockage via `ChargesRepository`, dédoublonnage sur l'instant de début,
  charges importées (`addMissingCharges`) conservées après une nouvelle synchro avec l'API.
- `__tests__/packages/kelec-storage/BatchedList.test.ts` : stockage par lots et migration de l'ancien format.
- Tests d'intégration : `__tests__/CarView/ChargesCard.renault.test.tsx` (dont « pas de fetch des charges si la batterie est en erreur »), `ChargesView.renault.test.tsx`, `FilterView/`, `Charges/MergeCharges.test.tsx`, `Elements/ChargeCard/`.
  Le parcours d'import (bouton « Importer » de la feuille d'options) est couvert par `Charges/ImportCharges.test.tsx`, décrit dans [charge-import.md](./charge-import.md).
