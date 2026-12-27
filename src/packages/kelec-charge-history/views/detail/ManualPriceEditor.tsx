import { surfaces } from "../../../kelec-model/view/surfaces";
import { useContext } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import MainContext from "../../../../lib/Contexts/MainContext";
import Text from "../../../../screen/Common/CustomText";
import { ORANGE_ONE, SECONDARY_COLOUR } from "../../../kelec-model/lib/colours";
import { fontFamilyBold, fontWeightBold } from "../../../kelec-model/lib/fonts";
import Segments from "../../../kelec-model/view/Segments";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2, subTitle3 } from "../../../kelec-model/view/Titles";
import { Currency, currencySymbol, formatPrice, formatPricePerKwh } from "../../../kelec-charge-cost";
import { ManualPriceUnit } from "../../models/ChargePrice";
import { pricePerKwh } from "../../services/manualPrice";
import { useHistoryColours } from "../historyColours";

type Props = {
    readonly amount: string;
    readonly onChangeAmount: (text: string) => void;
    readonly unit: ManualPriceUnit;
    readonly onChangeUnit: (unit: ManualPriceUnit) => void;
    /** Total saisi (montant, ou prix au kWh × énergie), `null` s'il n'est pas valide. */
    readonly total: number | null;
    readonly energyKwh: number;
    /** Coût au tarif de la maison, pour comparer ; `null` : pas de comparaison. */
    readonly tariffCost: number | null;
    readonly currency: Currency;
};

const UNITS: { unit: ManualPriceUnit; labelKey: string }[] = [
    { unit: 'total', labelKey: 'manualPriceTotal' },
    { unit: 'perKwh', labelKey: 'pricePerKwh' },
];

/**
 * Saisie du prix payé : le montant total ou le prix au kWh (pratique sur une borne publique), avec la conversion
 * dans l'autre unité et l'écart avec le tarif de la maison.
 */
function ManualPriceEditor({ amount, onChangeAmount, unit, onChangeUnit, total, energyKwh, tariffCost, currency }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const symbol = currencySymbol(currency);
    const captionStyle = [subTitle3, { color: colours.secondaryText }];

    // l'autre unité : prix au kWh d'un montant, ou total d'un prix au kWh
    const perKwh = pricePerKwh(total, energyKwh);
    const conversion = unit === 'total'
        ? perKwh !== null && formatPricePerKwh(perKwh, currency)
        : total !== null && formatPrice(total, currency);
    const difference = total !== null && tariffCost !== null ? total - tariffCost : null;

    return (
        <View style={styles.container}>
            {/* une charge sans énergie ne peut pas avoir de prix au kWh */}
            {energyKwh > 0 && (
                <Segments
                    testID="manualPriceUnit"
                    options={UNITS.map(option => ({ value: option.unit, label: t(option.labelKey) }))}
                    value={unit}
                    onChange={onChangeUnit}
                />
            )}

            <View style={[styles.inputRow, { backgroundColor: colours.surface }]}>
                <TextInput
                    testID="chargeCostInput"
                    value={amount}
                    onChangeText={onChangeAmount}
                    placeholder={unit === 'total' ? '0,00' : '0,0000'}
                    placeholderTextColor={colours.placeholder}
                    keyboardType="decimal-pad"
                    style={[styles.input, { color: colours.text }]}
                />
                <Text style={[subTitle2, { color: colours.secondaryText }]}>{unit === 'total' ? symbol : `${symbol}/kWh`}</Text>
            </View>

            {!!conversion && <Text testID="chargeCostConversion" style={captionStyle}>{`= ${conversion}`}</Text>}
            {difference !== null && (
                <View style={styles.difference}>
                    <Text testID="chargeCostDifference" style={[subTitle3, { color: difference > 0 ? ORANGE_ONE : SECONDARY_COLOUR }]}>
                        {`${difference > 0 ? '+' : ''}${formatPrice(difference, currency)}`}
                    </Text>
                    <Text style={captionStyle}>{t("comparedToHomeTariff")}</Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: spacerS * 2,
    },
    difference: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacerS,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS,
        ...surfaces.inset,
        paddingHorizontal: spacerM,
    },
    input: {
        flex: 1,
        minHeight: 52,
        fontSize: 24,
        fontFamily: fontFamilyBold,
        fontWeight: fontWeightBold,
    },
});

export default ManualPriceEditor;
