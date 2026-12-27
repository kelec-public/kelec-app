import { surfaces } from "../../../kelec-model/view/surfaces";
import { useContext } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import MainContext from "../../../../lib/Contexts/MainContext";
import Text from "../../../../screen/Common/CustomText";
import { BLUE_ONE, ORANGE_ONE, PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2, subTitle3 } from "../../../kelec-model/view/Titles";
import { CostPart, Currency, formatPrice } from "../../../kelec-charge-cost";
import { useHistoryColours } from "../historyColours";

type Props = {
    /** `null` : pas de tarif. */
    readonly parts: CostPart[] | null;
    readonly currency: Currency;
    readonly chargingLoss: number;
    readonly isV2G: boolean;
    /** Ouvre les tarifs de la voiture ; absent : pas de lien. */
    readonly onOpenTariffs?: () => void;
};

const PART_STYLE: Record<CostPart['kind'], { icon: string; colour: string; labelKey: string }> = {
    flat: { icon: 'bolt', colour: PRIMARY_COLOUR, labelKey: 'flatRate' },
    peak: { icon: 'wb-sunny', colour: ORANGE_ONE, labelKey: 'peakPrice' },
    offPeak: { icon: 'nightlight-round', colour: PRIMARY_COLOUR, labelKey: 'offPeakPrice' },
    superOffPeak: { icon: 'nights-stay', colour: BLUE_ONE, labelKey: 'superOffPeakPrice' },
};

/** Détail du coût au tarif de la maison : une ligne par type de prix (énergie et coût), pertes, ou invitation à définir un tarif. */
function TariffBreakdown({ parts, currency, chargingLoss, isV2G, onOpenTariffs }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const textStyle = [subTitle2, { color: colours.text }];
    const captionStyle = [subTitle3, { color: colours.secondaryText }];

    if (isV2G) {
        return <Text style={captionStyle}>{t("noTariffCostForV2G")}</Text>;
    }
    if (parts === null) {
        return (
            <TouchableOpacity
                testID="chargeDetailSetTariff"
                disabled={!onOpenTariffs}
                onPress={onOpenTariffs}
                style={[styles.line, styles.surface, { backgroundColor: colours.surface }]}
            >
                <Icon name="electrical-services" size={18} color={colours.text} />
                <Text style={[textStyle, styles.flex]}>{t("setTariffToSeeCosts")}</Text>
                {onOpenTariffs && <Icon name="chevron-right" size={18} color={colours.text} />}
            </TouchableOpacity>
        );
    }

    return (
        <View testID="tariffBreakdown" style={[styles.surface, { backgroundColor: colours.surface }]}>
            {parts.map(part => {
                const style = PART_STYLE[part.kind];
                return (
                    <View key={part.kind} style={styles.line}>
                        <Icon name={style.icon} size={16} color={style.colour} />
                        <Text style={[textStyle, styles.flex]}>{t(style.labelKey)}</Text>
                        <Text style={captionStyle}>{`${part.kwh.toFixed(2)} kWh`}</Text>
                        <Text testID={'tariffPart' + part.kind} style={[textStyle, styles.amount]}>{formatPrice(part.cost, currency)}</Text>
                    </View>
                );
            })}
            {chargingLoss > 0 && (
                <Text style={captionStyle}>{`${t("chargingLossIncluded")} (+${chargingLoss} %)`}</Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    surface: {
        ...surfaces.inset,
        padding: spacerM,
        gap: spacerS * 2,
    },
    line: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS * 2,
    },
    flex: {
        flex: 1,
    },
    amount: {
        minWidth: 64,
        textAlign: 'right',
    },
});

export default TariffBreakdown;
