import { surfaces } from "../../../kelec-model/view/surfaces";
import { StyleSheet, View } from "react-native";
import { useContext } from "react";
import { useTheme } from '@react-navigation/native';
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { ChargeMonthDay } from "../../models/ChargeMonth";
import { useHistoryColours } from "../historyColours";
import { useScaledStyles } from "../cardScale";

type Props = {
    readonly days: ChargeMonthDay[];
}

/**
 * Vue liste d'un mois : une barre par jour, sur toute la largeur. Mêmes couleurs que les charges :
 * vert si le jour a une charge, bleu si l'une est DC et que la préférence « mettre en évidence les charges DC » est active.
 */
function ChargeMonthBars({ days }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useHistoryColours();
    const { appPreferences } = useContext(MainContext);
    const scaledStyles = useScaledStyles(styles);

    const getBarColour = (day: ChargeMonthDay): string => {
        if (appPreferences.highlightDCCharges && day.hasDCCharge) return theme.colors.chargeStart;
        return day.hasCharge ? theme.colors.chargeAdded : colours.border;
    };

    return (
        <View testID="monthBars" style={[styles.card, { backgroundColor: colours.surface }]}>
            <View style={styles.days}>
                {days.map(day => (
                    <View key={day.day} style={styles.day}>
                        <View style={[styles.dayBar, { backgroundColor: getBarColour(day) }, day.isFuture && styles.future]} />
                    </View>
                ))}
            </View>
            <View style={styles.dayNumbers}>
                <Text style={scaledStyles.dayNumber}>1</Text>
                <Text style={scaledStyles.dayNumber}>{days.length}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    future: {
        opacity: 0.3,
    },
    card: {
        padding: 15,
        ...surfaces.inset,
    },
    days: {
        flexDirection: 'row',
        gap: 3,
        height: 30,
    },
    day: {
        flex: 1,
    },
    dayBar: {
        height: '100%',
        borderRadius: 10,
    },
    dayNumbers: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 3,
    },
    dayNumber: {
        fontSize: 10,
        color: 'gray',
    },
});

export default ChargeMonthBars;
