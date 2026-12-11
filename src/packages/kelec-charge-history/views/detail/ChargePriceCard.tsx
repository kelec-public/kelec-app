import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import MainContext from "../../../../lib/Contexts/MainContext";
import Text from "../../../../screen/Common/CustomText";
import { BLUE_ONE, PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2, subTitle3, title1 } from "../../../kelec-model/view/Titles";
import { Currency, formatPrice, formatPricePerKwh } from "../../../kelec-charge-cost";
import { ChargeDetailController } from "../../controllers/useChargeDetail";
import Charge from "../../models/Charge";
import { useHistoryColours } from "../historyColours";
import DetailCard from "./DetailCard";
import ManualPriceEditor from "./ManualPriceEditor";
import PriceSourceOption from "./PriceSourceOption";
import TariffBreakdown from "./TariffBreakdown";

type Props = {
    readonly charge: Charge;
    readonly currency: Currency;
    readonly detail: ChargeDetailController;
    /** Ouvre les tarifs de la voiture (quand il n'y en a pas) ; absent : pas de lien. */
    readonly onOpenTariffs?: () => void;
};

/**
 * Prix de la charge : le montant (de la source choisie, brouillon compris) et son prix au kWh,
 * puis la liste des sources de prix, chacune avec son détail quand elle est choisie.
 */
function ChargePriceCard({ charge, currency, detail, onOpenTariffs }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const captionStyle = [subTitle3, { color: colours.secondaryText }];

    return (
        <DetailCard testID="chargePriceCard">
            <View style={styles.header}>
                <Text style={[subTitle2, { color: colours.secondaryText }]}>{t("chargeCost")}</Text>
                <Text testID="chargeDetailCost" style={[title1, styles.cost, { color: colours.text }]}>
                    {detail.cost === null ? '—' : formatPrice(detail.cost, currency)}
                </Text>
                {detail.costPerKwh !== null && (
                    <Text testID="chargeDetailCostPerKwh" style={captionStyle}>{formatPricePerKwh(detail.costPerKwh, currency)}</Text>
                )}
            </View>

            <Text style={[subTitle3, styles.sectionTitle, { color: colours.secondaryText }]}>{t("priceSourceTitle")}</Text>
            <View style={styles.options}>
                <PriceSourceOption
                    testID="priceSourcehomeTariff"
                    icon="house"
                    iconColour={PRIMARY_COLOUR}
                    label={t("priceSourceHomeTariff")}
                    caption={!charge.isV2G && !detail.hasTariffs ? t("noTariff") : undefined}
                    price={detail.tariffCost === null ? undefined : formatPrice(detail.tariffCost, currency)}
                    priceTestID="tariffCostText"
                    selected={detail.source === 'homeTariff'}
                    onSelect={() => detail.setSource('homeTariff')}
                >
                    <TariffBreakdown
                        parts={detail.hasTariffs ? detail.tariffBreakdown : null}
                        currency={currency}
                        chargingLoss={detail.chargingLoss}
                        isV2G={charge.isV2G}
                        onOpenTariffs={onOpenTariffs}
                    />
                </PriceSourceOption>
                <PriceSourceOption
                    testID="priceSourcemanual"
                    icon="receipt-long"
                    iconColour={BLUE_ONE}
                    label={t("priceSourceManual")}
                    caption={t("manualPriceHint")}
                    price={detail.savedManual === null ? undefined : formatPrice(detail.savedManual, currency)}
                    priceTestID="savedManualCostText"
                    selected={detail.source === 'manual'}
                    onSelect={() => detail.setSource('manual')}
                >
                    <ManualPriceEditor
                        amount={detail.amount}
                        onChangeAmount={detail.setAmount}
                        unit={detail.unit}
                        onChangeUnit={detail.changeUnit}
                        total={detail.draftManual}
                        energyKwh={charge.getEnergyRecovered()}
                        tariffCost={detail.tariffCost}
                        currency={currency}
                    />
                </PriceSourceOption>
            </View>
        </DetailCard>
    );
}

const styles = StyleSheet.create({
    header: {
        gap: 2,
        marginBottom: spacerS,
    },
    cost: {
        fontSize: 34,
        lineHeight: 42,
    },
    sectionTitle: {
        marginTop: spacerS,
    },
    options: {
        gap: spacerM,
    },
});

export default ChargePriceCard;
