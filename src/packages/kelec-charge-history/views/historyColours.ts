import { useColorScheme } from "react-native";
import { NEUTRAL_100, NEUTRAL_200, NEUTRAL_300, NEUTRAL_400, NEUTRAL_450, NEUTRAL_50, NEUTRAL_500, NEUTRAL_ZERO, RED_COLOUR } from "../../kelec-model/lib/colours";

/** Couleurs de l'historique (Figma : neutral-450 pour les textes, neutral-200 pour les bordures, neutral-100 pour les séparateurs). */
export const useHistoryColours = () => {
    const isDarkMode = useColorScheme() === 'dark';
    return {
        text: isDarkMode ? NEUTRAL_ZERO : NEUTRAL_450,
        /** Libellés et unités secondaires (totaux du bilan annuel). */
        secondaryText: isDarkMode ? NEUTRAL_200 : NEUTRAL_300,
        placeholder: isDarkMode ? NEUTRAL_300 : NEUTRAL_200,
        border: isDarkMode ? NEUTRAL_400 : NEUTRAL_200,
        separator: isDarkMode ? NEUTRAL_400 : NEUTRAL_100,
        /** Fond de l'anneau de niveau (partie non chargée). */
        track: isDarkMode ? NEUTRAL_400 : NEUTRAL_100,
        /** Fond des boutons « Vue calendrier » / « Vue liste », et du bouton choisi. */
        segment: isDarkMode ? NEUTRAL_400 : NEUTRAL_50,
        segmentSelected: isDarkMode ? NEUTRAL_300 : NEUTRAL_50,
        /** Lignes horizontales du graphique du bilan annuel. */
        grid: isDarkMode ? NEUTRAL_400 : NEUTRAL_50,
        /** Fond des blocs à l'intérieur d'une carte (détail d'une charge). */
        surface: isDarkMode ? NEUTRAL_500 : NEUTRAL_50,
        /** Numéro du jour courant dans le calendrier. */
        today: RED_COLOUR,
    };
};
