import { StyleSheet, useColorScheme } from "react-native";
import { NEUTRAL_100, NEUTRAL_200, NEUTRAL_400, NEUTRAL_450, NEUTRAL_500, NEUTRAL_ZERO } from "../lib/colours";
import { fontFamilyBold, fontWeightBold } from "../lib/fonts";

export const cardSpacing = { inset: 16, gap: 14 } as const;

const light = {
    isDarkMode: false,
    background: '#F3F5F6',
    card: NEUTRAL_ZERO,
    surface: '#F0F3F4',
    selected: NEUTRAL_ZERO,
    text: NEUTRAL_450,
    secondaryText: '#646B71',
    separator: NEUTRAL_100,
    border: NEUTRAL_200,
};

const dark: typeof light = {
    isDarkMode: true,
    background: '#101112',
    card: NEUTRAL_500,
    surface: NEUTRAL_450,
    selected: NEUTRAL_400,
    text: NEUTRAL_ZERO,
    secondaryText: NEUTRAL_200,
    separator: NEUTRAL_400,
    border: NEUTRAL_400,
};

export const useSurfaceColours = () => useColorScheme() === 'dark' ? dark : light;

/** La grille ou la liste gère les marges. La carte reste utilisable dans une vue animée. */
const card = { borderRadius: 22 };

export const surfaces = StyleSheet.create({
    card,
    listCard: {
        ...card,
        marginHorizontal: cardSpacing.inset,
        marginBottom: cardSpacing.gap,
    },
    inset: { borderRadius: 14 },
    pill: { borderRadius: 999 },
    divider: { height: StyleSheet.hairlineWidth },
    sectionTitle: {
        fontFamily: fontFamilyBold,
        fontWeight: fontWeightBold,
        fontSize: 16,
    },
    segments: {
        flexDirection: 'row',
        borderRadius: 20,
        padding: 4,
    },
    segment: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 32,
        borderRadius: 20,
    },
    selected: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
});
