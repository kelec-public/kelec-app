import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { surfaces } from "../../../kelec-model/view/surfaces";
import { ChargeMonth } from "../../models/ChargeMonth";
import { useHistoryColours } from "../historyColours";
import ChargeCard from "../ChargeCard";

type Props = {
    readonly month: ChargeMonth;
}

/** Charges d'un mois quand l'historique n'est pas regroupé par mois : chacune dans sa carte, sans en-tête ni séparation entre les mois. */
function ChargeMonthCharges({ month }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View testID="monthCharges">
            {month.charges.map(charge => (
                <View key={charge.getStartDate().toISOString()} style={[styles.card, { backgroundColor: colours.card }]}>
                    <ChargeCard charge={charge} />
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        ...surfaces.listCard,
        overflow: 'hidden',
        paddingVertical: 4,
    },
});

export default memo(ChargeMonthCharges);
