# Design system des écrans React Native

Pour tout nouvel écran, partir de [surfaces.ts](../src/packages/kelec-model/view/surfaces.ts) dans `kelec-model`. Ce module regroupe les couleurs des deux thèmes, les formes et les espacements. Les vues de chaque fonctionnalité gardent leur disposition et leurs interactions.

## Composer un écran

Exemple depuis `src/packages/kelec-*/views`. Le parent gère les zones sûres et le défilement. Le titre arrive déjà traduit.

```tsx
import { StyleSheet, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    const colours = useSurfaceColours();
    return (
        <View style={[styles.card, { backgroundColor: colours.card }]}>
            <Text style={[surfaces.sectionTitle, { color: colours.text }]}>{title}</Text>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        ...surfaces.card,
        padding: cardSpacing.inset,
        gap: cardSpacing.gap,
    },
});
```

Appliquer `colours.background` au conteneur de l'écran. Choisir un seul propriétaire des marges.

| Situation | Style partagé | Exemple |
| --- | --- | --- |
| Liste pleine largeur | `surfaces.listCard` inclut les marges horizontales et l'espace sous chaque carte | [Bilan annuel](../src/packages/kelec-charge-history/views/summary/ChargesYearSummaryCard.tsx) |
| Grille ou parent avec marges | `surfaces.card` sur les enfants, `cardSpacing.inset` et `cardSpacing.gap` sur le parent | [Détail](../src/packages/kelec-charge-history/views/detail/ChargeDetailGrid.tsx), [profil](../src/packages/kelec-profile/views/ProfileView.tsx) |
| Section titrée | `surfaces.sectionTitle` au-dessus d'une carte `surfaces.card` | [Tarifs](../src/packages/kelec-charge-cost/views/SectionCard.tsx) |
| Lignes regroupées | `surfaces.divider` avec `colours.separator`, aligné sur le texte | [Réglages](../src/packages/kelec-settings/views/SettingsSection.tsx) |
| Champ ou bloc interne | `surfaces.inset` avec `colours.surface` | [Identifiants](../src/packages/kelec-model/view/Field.tsx) |
| Badge, action compacte | `surfaces.pill` | [Actions du profil](../src/packages/kelec-profile/views/CarActions.tsx) |
| Sélecteur | `surfaces.segments` sur le groupe, `surfaces.segment` sur chaque option, `surfaces.selected` et `colours.selected` sur l'option active | [Calendrier et liste](../src/packages/kelec-charge-history/views/month/ChargeMonthViewToggle.tsx) |

Les cartes ont un rayon de 22, les blocs internes de 14. La marge de référence est de 16 et l'espacement de 14. Utiliser les exports du module pour que les ajustements futurs se propagent. Dans une grille animée, transmettre le même espacement au calcul des positions et au rendu.

## Couleurs et texte

- Appeler `useSurfaceColours()` dans la vue. Garder les styles statiques dans `StyleSheet.create` et ajouter les couleurs au rendu pour suivre le changement de thème.
- Réserver le gras au titre de page (`title1`) et aux vrais titres de section (`surfaces.sectionTitle`). Une carte peut contenir un simple choix, comme une marque de voiture. Dans ce cas, garder la graisse normale de `CustomText`. Le contour et le bouton radio indiquent la sélection.
- Pour les sous-titres d’étape et les libellés de formulaire, utiliser `subTitle` de [Titles.tsx](../src/packages/kelec-model/view/Titles.tsx) en graisse légère. Utiliser `colours.text` pour les valeurs et `colours.secondaryText` pour les légendes, unités et aides.
- Séparer les cartes par le fond et l'espace. Réserver `colours.border` aux contours utiles. Conserver les couleurs métier du thème pour la charge, les avertissements et les erreurs. Accompagner une sélection d'un indicateur et de son état accessible.
- Pour une variante propre à un domaine, composer la palette commune comme dans [historyColours.ts](../src/packages/kelec-charge-history/views/historyColours.ts). Ajouter les nouveaux styles réutilisables dans `kelec-model` sans y importer une fonctionnalité.

## Parcours en étapes

Utiliser `<StepLayout variant="surface">` pour les titres, le clavier, le défilement et les boutons fixes. Pour un choix, utiliser `<KelecCard variant="surface" isSelected={selected} onPress={onSelect}>` depuis `kelec-model/view/Card`. Le composant dessine son indicateur quand il reçoit `onPress`. Pour un simple groupe de champs, utiliser une carte comme dans [CredentialsView](../src/packages/kelec-login/views/Steps/Step2/CredentialsView.tsx). Les variantes par défaut de ces deux composants préservent les écrans existants.

## Vérifications avant livraison

1. Rechercher les autres usages des composants modifiés. Préserver les actions, les identifiants de test, les états désactivés et les zones sûres.
2. Contrôler les thèmes clair et sombre, les libellés longs, une grande police et un écran étroit. Pour les formulaires, vérifier le clavier, la visibilité du dernier champ et les messages d'erreur.
3. Lancer `npx tsc --noEmit`, ESLint sur les fichiers modifiés et `npx jest`. Signaler les contrôles visuels qui n'ont pas pu être effectués.
