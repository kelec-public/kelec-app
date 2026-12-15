import { StyleSheet } from "react-native";
import { Fonts } from "../../../../theme/typography";
import { cardSpacing, surfaces } from "../../kelec-model/view/surfaces";

export const settingsStyles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 14,
        paddingHorizontal: cardSpacing.inset,
    },
    icon: {
        ...surfaces.pill,
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontFamily: Fonts.regular,
        fontSize: 15,
    },
    description: {
        fontFamily: Fonts.regular,
        fontSize: 12,
    },
});
