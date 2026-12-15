import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import MainContext from "../../../../lib/Contexts/MainContext";
import Text from "../../../../screen/Common/CustomText";
import { BLUE_ONE, PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2, subTitle3, title1 } from "../../../kelec-model/view/Titles";
import { ChargeProfileChips, Currency, formatPrice, formatPricePerKwh } from "../../../kelec-charge-cost";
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
    /** Ouvre les tarifs d'un profil de la voiture (quand il n'en a pas) ; absent : pas de lien. */
    readonly onOpenTariffs?: (profileId?: string) => void;
    /** Crée un profil de recharge ; absent : pas de pastille d'ajout. */
    readonly onAddProfile?: () => void;
};

/**
 * Prix de la charge : le montant (de la source choisie, brouillon compris) et son prix au kWh,
 * le profil de recharge (une pastille par profil, pour passer de l'un à l'autre),
 * puis la liste des sources de prix, chacune avec son détail quand elle est choisie.
 * Un profil au prix variable n'a pas de tarif : seule la saisie du prix payé est proposée.
 */
function ChargePriceCard({ charge, currency, detail, onOpenTariffs, onAddProfile }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const captionStyle = [subTitle3, { color: colours.secondaryText }];
    const { profile } = detail;

    const manualEditor = (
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
    );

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

            {detail.profiles.length > 0 && (
                <>
                    <Text style={[subTitle3, styles.sectionTitle, { color: colours.secondaryText }]}>{t("chargeProfile")}</Text>
                    <ChargeProfileChips
                        profiles={detail.profiles}
                        selectedId={profile?.id}
                        onSelect={detail.selectProfile}
                        onAdd={onAddProfile}
                    />
                </>
            )}

            <Text style={[subTitle3, styles.sectionTitle, { color: colours.secondaryText }]}>{t("priceSourceTitle")}</Text>
            {profile?.variablePrice ? (
                <View testID="variablePriceEditor" style={styles.options}>
                    <Text style={captionStyle}>{t("variablePriceHint")}</Text>
                    {manualEditor}
                </View>
            ) : (
                <View style={styles.options}>
                    <PriceSourceOption
                        testID="priceSourcehomeTariff"
                        icon={profile?.icon ?? "house"}
                        iconColour={PRIMARY_COLOUR}
                        label={t("priceSourceTariff")}
                        caption={!charge.isV2G && !detail.hasTariffs ? t("noTariff") : undefined}
                        price={detail.tariffCost === null ? undefined : formatPrice(detail.tariffCost, currency)}
                        priceTestID="tariffCostText"
                        selected={detail.source === 'tariff'}
                        onSelect={() => detail.setSource('tariff')}
                    >
                        <TariffBreakdown
                            parts={detail.hasTariffs ? detail.tariffBreakdown : null}
                            currency={currency}
                            chargingLoss={detail.chargingLoss}
                            isV2G={charge.isV2G}
                            onOpenTariffs={onOpenTariffs && (() => onOpenTariffs(profile?.id))}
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
                        {manualEditor}
                    </PriceSourceOption>
                </View>
            )}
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
