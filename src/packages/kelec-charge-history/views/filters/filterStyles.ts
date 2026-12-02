import { StyleSheet, useColorScheme } from "react-native";
import { NEUTRAL_100, NEUTRAL_200, NEUTRAL_300, NEUTRAL_400, NEUTRAL_450, NEUTRAL_ZERO } from "../../../kelec-model/lib/colours";
import { fontFamilyLight, fontWeightLight } from "../../../kelec-model/lib/fonts";

/** Couleurs de la feuille des filtres (Figma : neutral-450 pour les textes, neutral-200 pour les bordures et l'exemple). */
export const useFilterColours = () => {
    const isDarkMode = useColorScheme() === 'dark';
    return {
        text: isDarkMode ? NEUTRAL_ZERO : NEUTRAL_450,
        placeholder: isDarkMode ? NEUTRAL_300 : NEUTRAL_200,
        border: isDarkMode ? NEUTRAL_400 : NEUTRAL_200,
        separator: isDarkMode ? NEUTRAL_400 : NEUTRAL_100,
    };
};

export const filterStyles = StyleSheet.create({
    title: {
        fontSize: 14,
        fontFamily: fontFamilyLight,
        fontWeight: fontWeightLight,
    },
    /** Deux champs côte à côte (min / max, début / fin). */
    columns: {
        flexDirection: 'row',
        gap: 8,
    },
    column: {
        flex: 1,
        gap: 4,
    },
    label: {
        fontSize: 12,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    inputBox: {
        height: 30,
        borderWidth: 1,
        borderRadius: 3,
        paddingHorizontal: 7,
        flexDirection: 'row',
        alignItems: 'center',
    },
    inputText: {
        fontSize: 12,
    },
});
