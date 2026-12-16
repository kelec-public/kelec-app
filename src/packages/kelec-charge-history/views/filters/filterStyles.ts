import { StyleSheet } from "react-native";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { surfaces } from "../../../kelec-model/view/surfaces";
import { useHistoryColours } from "../historyColours";

/** Couleurs de la feuille des filtres : celles de l'historique. */
export const useFilterColours = useHistoryColours;

/** Largeur de l'icône d'une section : les champs et les séparateurs s'alignent sur le titre. */
export const FILTER_ICON_SIZE = 20;
export const FILTER_TITLE_GAP = spacerM;
export const FILTER_TEXT_INDENT = FILTER_ICON_SIZE + FILTER_TITLE_GAP;

export const filterStyles = StyleSheet.create({
    /** Deux champs côte à côte (min / max, début / fin). */
    columns: {
        flexDirection: 'row',
        gap: spacerM,
    },
    column: {
        flex: 1,
        gap: spacerS,
    },
    /** Champ : bloc interne du design system (`colours.surface`), valeur à gauche, unité ou icône à droite. */
    inputBox: {
        ...surfaces.inset,
        minHeight: 44,
        paddingHorizontal: spacerM,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS,
    },
});
