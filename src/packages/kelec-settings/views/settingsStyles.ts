import { StyleSheet } from "react-native";
import { Fonts } from "../../../../theme/typography";
import { NEUTRAL_100, NEUTRAL_200, NEUTRAL_400 } from "../../kelec-model/lib/colours";

/** Bordure fine des cartes (comme la page Compte). */
export const borderColour = (isDarkMode: boolean): string => isDarkMode ? NEUTRAL_400 : NEUTRAL_200;

/** Séparateur entre deux lignes d'une carte. */
export const separatorColour = (isDarkMode: boolean): string => isDarkMode ? NEUTRAL_400 : NEUTRAL_100;

/** Styles partagés par la carte d'intro, les sections et les lignes. */
export const settingsStyles = StyleSheet.create({
    card: {
        borderWidth: 1,
        borderRadius: 2,
    },
    sectionTitle: {
        fontFamily: Fonts.light,
        fontSize: 16,
        textTransform: 'uppercase',
    },
    title: {
        fontFamily: Fonts.light,
        fontSize: 14,
    },
    description: {
        fontFamily: Fonts.regular,
        fontSize: 12,
    },
});
