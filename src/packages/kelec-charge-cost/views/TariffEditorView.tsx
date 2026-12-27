import { useContext } from "react";
import { StyleSheet, Switch, View } from "react-native";
import { useTheme } from '@react-navigation/native';
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import TariffPageLayout from "./TariffPageLayout";
import Button from "../../kelec-model/view/Button";
import { BLUE_ONE, ORANGE_ONE, PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerM } from "../../kelec-model/view/Spacers";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { subTitle2, textBody } from "../../kelec-model/view/Titles";
import { Currency, parseLocalDate, Tariff, TariffKind, toLocalDate } from "../models/Tariff";
import { parsePrice, TariffDraft } from "../models/tariffDraft";
import ChoicePills from "./ChoicePills";
import Badge from "./Badge";
import PickerButton from "./PickerButton";
import PriceRow from "./PriceRow";
import OffPeakSlotsEditor from "./OffPeakSlotsEditor";
import { tariffEnd, withPeriod } from "../services/tariffList";
import { currencySymbol, formatLocalDate } from "../services/priceFormat";
import { offPeakSaving } from "../services/offPeakSummary";
import SectionCard from "./SectionCard";

type Props = {
    /** Voiture dont ce sont les tarifs (déjà mise en forme). */
    readonly vehicleName?: string;
    readonly draft: TariffDraft;
    readonly tariffs: Tariff[];
    readonly currency: Currency;
    readonly canDelete: boolean;
    readonly onChange: (patch: Partial<TariffDraft>) => void;
    readonly onSave: () => void;
    readonly onDelete: () => void;
    readonly onBack: () => void;
};

/**
 * Saisie d'un tarif : période, type, carte des prix au kWh,
 * puis une carte par type de plage avec la journée en frise.
 */
function TariffEditorView({ vehicleName, draft, tariffs, currency, canDelete, onChange, onSave, onDelete, onBack }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    const unit = `${currencySymbol(currency)}/kWh`;
    const periodEnd = tariffEnd(withPeriod(tariffs, draft), draft.id);
    const saving = offPeakSaving(parsePrice(draft.peakPrice), parsePrice(draft.offPeakPrice));

    const kindChoices = (['flat', 'peakOffPeak'] as TariffKind[]).map(kind => (
        { value: kind, label: t(kind === 'flat' ? "flatRate" : "peakOffPeak"), testID: 'tariffKind' + kind }
    ));

    return (
        <TariffPageLayout
            testID="tariffEditorView"
            title={t("electricityTariff")}
            subtitle={vehicleName}
            onBack={onBack}
            backTestID="tariffEditorBackButton"
            action={{ icon: "check", onPress: onSave, testID: "saveTariffButton" }}
            footer={canDelete && (
                <Button
                    testID="deleteTariffButton"
                    buttonStyle={theme.buttons.neutral}
                    text={t("deleteTariff")}
                    onPress={onDelete}
                />
            )}
        >
            <View style={styles.content}>
                <SectionCard testID="tariffPeriod">
                    <View style={styles.headerRow}>
                        <Text style={[surfaces.sectionTitle, styles.headerLabel, { color: colours.text }]}>{t("applicationPeriod")}</Text>
                        {draft.validFrom === null ? (
                            <Text style={[textBody, { color: colours.secondaryText }]}>{t("sinceTheBeginning")}</Text>
                        ) : (
                            <PickerButton
                                mode="date"
                                testID="dateButtonvalidFrom"
                                value={parseLocalDate(draft.validFrom)}
                                label={`${t("fromDate")} ${formatLocalDate(draft.validFrom)}`}
                                onChange={date => onChange({ validFrom: toLocalDate(date) })}
                            />
                        )}
                    </View>
                    {periodEnd !== null && (
                        <Text style={[subTitle2, styles.periodEnd, { color: colours.secondaryText }]}>
                            {`${t("untilDate")} ${formatLocalDate(periodEnd)}`}
                        </Text>
                    )}
                    <ChoicePills choices={kindChoices} selected={draft.kind} onSelect={kind => onChange({ kind })} />
                    {draft.kind === 'peakOffPeak' && (
                        <>
                            <View style={styles.headerRow}>
                                <Text style={[textBody, styles.headerLabel, { color: colours.text }]}>{t("superOffPeakPrice")}</Text>
                                <Switch
                                    testID="superOffPeakSwitch"
                                    accessibilityLabel={t("superOffPeakPrice")}
                                    value={draft.superOffPeakEnabled}
                                    onValueChange={superOffPeakEnabled => onChange({ superOffPeakEnabled })}
                                    trackColor={{ true: PRIMARY_COLOUR }}
                                />
                            </View>
                            {draft.superOffPeakEnabled && (
                                <Text style={[subTitle2, { color: colours.secondaryText }]}>{t("superOffPeakPriority")}</Text>
                            )}
                        </>
                    )}
                </SectionCard>

                <SectionCard>
                    <View style={styles.headerRow}>
                        <Text style={[surfaces.sectionTitle, styles.headerLabel, { color: colours.text }]}>{t("pricePerKwh")}</Text>
                        {draft.kind === 'peakOffPeak' && saving !== null && (
                            <Badge testID="offPeakSavingBadge" text={t("offPeakSaving").replace('{percent}', String(saving))} />
                        )}
                    </View>
                    {draft.kind === 'flat' ? (
                        <PriceRow
                            testID="priceInputpricePerKwh"
                            icon="bolt"
                            iconColour={PRIMARY_COLOUR}
                            label={t("flatRate")}
                            value={draft.pricePerKwh}
                            onChangeText={pricePerKwh => onChange({ pricePerKwh })}
                            unit={unit}
                        />
                    ) : (
                        <>
                            <PriceRow
                                testID="priceInputpeakPrice"
                                icon="wb-sunny"
                                iconColour={ORANGE_ONE}
                                label={t("peakPrice")}
                                value={draft.peakPrice}
                                onChangeText={peakPrice => onChange({ peakPrice })}
                                unit={unit}
                            />
                            <View style={[surfaces.divider, { backgroundColor: colours.separator }]} />
                            <PriceRow
                                testID="priceInputoffPeakPrice"
                                icon="nightlight-round"
                                iconColour={PRIMARY_COLOUR}
                                label={t("offPeakPrice")}
                                value={draft.offPeakPrice}
                                onChangeText={offPeakPrice => onChange({ offPeakPrice })}
                                unit={unit}
                            />
                            {draft.superOffPeakEnabled && (
                                <>
                                    <View style={[surfaces.divider, { backgroundColor: colours.separator }]} />
                                    <PriceRow
                                        testID="priceInputsuperOffPeakPrice"
                                        icon="nights-stay"
                                        iconColour={BLUE_ONE}
                                        label={t("superOffPeakPrice")}
                                        value={draft.superOffPeakPrice}
                                        onChangeText={superOffPeakPrice => onChange({ superOffPeakPrice })}
                                        unit={unit}
                                    />
                                </>
                            )}
                        </>
                    )}
                </SectionCard>

                {draft.kind === 'peakOffPeak' && (
                    <OffPeakSlotsEditor
                        kind="offPeak"
                        slots={draft.offPeakSlots}
                        excluded={draft.superOffPeakEnabled ? draft.superOffPeakSlots : undefined}
                        onChange={offPeakSlots => onChange({ offPeakSlots })}
                    />
                )}
                {draft.kind === 'peakOffPeak' && draft.superOffPeakEnabled && (
                    <OffPeakSlotsEditor
                        kind="superOffPeak"
                        slots={draft.superOffPeakSlots}
                        onChange={superOffPeakSlots => onChange({ superOffPeakSlots })}
                    />
                )}
            </View>
        </TariffPageLayout>
    );
}

const styles = StyleSheet.create({
    content: {
        gap: cardSpacing.gap,
    },
    headerRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacerM,
    },
    headerLabel: {
        flexShrink: 1,
    },
    periodEnd: {
        textAlign: 'right',
    },
});

export default TariffEditorView;
