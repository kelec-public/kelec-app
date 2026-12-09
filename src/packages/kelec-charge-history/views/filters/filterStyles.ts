import { StyleSheet } from "react-native";
import { fontFamilyLight, fontWeightLight } from "../../../kelec-model/lib/fonts";
import { useHistoryColours } from "../historyColours";

/** Couleurs de la feuille des filtres : celles de l'historique. */
export const useFilterColours = useHistoryColours;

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
