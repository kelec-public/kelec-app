import { useColorScheme } from "react-native";
import { NEUTRAL_100, NEUTRAL_200, NEUTRAL_300, NEUTRAL_400, NEUTRAL_450, NEUTRAL_50, NEUTRAL_500, NEUTRAL_ZERO, RED_COLOUR } from "../../kelec-model/lib/colours";

export const historyCard = {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 22,
};
export const useHistoryColours = () => {
    const isDarkMode = useColorScheme() === 'dark';
    return {
        background: isDarkMode ? '#101112' : '#F3F5F6',
        card: isDarkMode ? NEUTRAL_500 : NEUTRAL_ZERO,
        text: isDarkMode ? NEUTRAL_ZERO : NEUTRAL_450,
        /** Libellés et unités secondaires (totaux du bilan annuel). */
        secondaryText: isDarkMode ? NEUTRAL_200 : '#646B71',
        placeholder: isDarkMode ? NEUTRAL_300 : NEUTRAL_200,
        border: isDarkMode ? NEUTRAL_400 : NEUTRAL_200,
        separator: isDarkMode ? NEUTRAL_400 : NEUTRAL_100,
        /** Fond de l'anneau de niveau (partie non chargée). */
        track: isDarkMode ? NEUTRAL_400 : NEUTRAL_100,
        /** Fond des boutons « Vue calendrier » / « Vue liste », et du bouton choisi. */
        segment: isDarkMode ? NEUTRAL_450 : '#F0F3F4',
        segmentSelected: isDarkMode ? NEUTRAL_400 : NEUTRAL_ZERO,
        /** Lignes horizontales du graphique du bilan annuel. */
        grid: isDarkMode ? NEUTRAL_400 : NEUTRAL_50,
        /** Fond des blocs à l'intérieur d'une carte (détail d'une charge). */
        surface: isDarkMode ? NEUTRAL_500 : NEUTRAL_50,
        /** Numéro du jour courant dans le calendrier. */
        today: RED_COLOUR,
    };
};
