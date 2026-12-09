import { StyleSheet, View } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../../screen/Common/CustomText";
import { useHistoryColours } from "../historyColours";

type Props = {
    readonly icon: string;
    /** Couleur de l'icône (par défaut : couleur des textes). */
    readonly iconColour?: string;
    readonly label: string;
    /** Valeur, alignée à droite : nombres en `valueStyle`, unités en `unitStyle` (voir `useSummaryTotalStyles`). */
    readonly children: React.ReactNode;
}

/** Ligne d'un total du bilan annuel : icône dans une pastille, libellé à gauche, valeur à droite. */
function SummaryTotalRow({ icon, iconColour, label, children }: Props): React.JSX.Element {
    const colours = useHistoryColours();

    return (
        <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: colours.segment }]}>
                <Icon name={icon} size={16} color={iconColour ?? colours.text} />
            </View>
            <Text style={[styles.label, { color: colours.secondaryText }]} numberOfLines={1}>{label}</Text>
            {children}
        </View>
    );
}

/** Styles de la valeur d'un total : nombre et unité (plus petite, grisée). */
export const useSummaryTotalStyles = (valueColour: string) => {
    const colours = useHistoryColours();
    return {
        valueStyle: [styles.value, { color: valueColour }],
        unitStyle: [styles.unit, { color: colours.secondaryText }],
    };
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 11,
    },
    iconBox: {
        width: 30,
        height: 30,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    label: {
        flex: 1,
        fontSize: 13,
    },
    value: {
        fontSize: 16,
    },
    unit: {
        fontSize: 11,
    },
});

export default SummaryTotalRow;
