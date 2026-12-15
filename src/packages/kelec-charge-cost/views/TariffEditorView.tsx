import { useContext, useRef } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { useTheme } from '@react-navigation/native';
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import TariffPageLayout from "./TariffPageLayout";
import Button from "../../kelec-model/view/Button";
import { ORANGE_ONE, PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerL, spacerM, spacerS, spacerXL } from "../../kelec-model/view/Spacers";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { subTitle2, textBody } from "../../kelec-model/view/Titles";
import { Currency, minutesOfDay, OffPeakSlot, parseLocalDate, slotDays, Tariff, TariffKind, timeOfDayFromDate, toLocalDate, withDays } from "../models/Tariff";
import { DEFAULT_OFF_PEAK_SLOT, parsePrice, TariffDraft } from "../models/tariffDraft";
import ChoicePills from "./ChoicePills";
import Badge from "./Badge";
import PickerButton from "./PickerButton";
import PriceRow from "./PriceRow";
import OffPeakTimeline from "./OffPeakTimeline";
import { tariffEnd, withPeriod } from "../services/tariffList";
import { currencySymbol, formatLocalDate } from "../services/priceFormat";
import { dayCoverages, formatDays, formatDuration, offPeakMinutesPerWeek, offPeakSaving, rangesMinutes } from "../services/offPeakSummary";
import DayPicker from "./DayPicker";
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

/** « 22:00 » → aujourd'hui à 22:00, pour le sélecteur d'heure. */
function timeAsDate(time: string): Date {
    const minutes = minutesOfDay(time);
    const date = new Date();
    date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    return date;
}

/**
 * Saisie d'un tarif : période, type, carte des prix au kWh,
 * puis pour les heures pleines / creuses une carte des plages avec la journée en frise.
 */
function TariffEditorView({ vehicleName, draft, tariffs, currency, canDelete, onChange, onSave, onDelete, onBack }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    const unit = `${currencySymbol(currency)}/kWh`;
    const periodEnd = tariffEnd(withPeriod(tariffs, draft), draft.id);
    const saving = offPeakSaving(parsePrice(draft.peakPrice), parsePrice(draft.offPeakPrice));

    // Clés stables des lignes de plages (les plages n'ont pas d'identifiant) : une par plage, retirée avec elle.
    const slotKeys = useRef<number[]>([]);
    const nextSlotKey = useRef(0);
    while (slotKeys.current.length < draft.offPeakSlots.length) slotKeys.current.push(nextSlotKey.current++);
    const removeSlot = (index: number) => {
        slotKeys.current.splice(index, 1);
        onChange({ offPeakSlots: draft.offPeakSlots.filter((_, i) => i !== index) });
    };

    const updateSlot = (index: number, update: (slot: OffPeakSlot) => OffPeakSlot) => {
        onChange({ offPeakSlots: draft.offPeakSlots.map((slot, i) => i === index ? update(slot) : slot) });
    };

    // une frise par groupe de jours quand les heures creuses changent selon le jour (jours du calendrier :
    // le matin d'une plage qui passe minuit est sur la frise du lendemain)
    const schedules = dayCoverages(draft.offPeakSlots);
    const sameEveryDay = schedules.length === 1;

    const kindChoices = (['flat', 'peakOffPeak'] as TariffKind[]).map(kind => (
        { value: kind, label: t(kind === 'flat' ? "flatRate" : "peakOffPeak"), testID: 'tariffKind' + kind }
    ));

    const cardHeader = (title: string, caption?: string, badgeElement?: React.ReactNode) => (
        <View style={styles.cardHeader}>
            <View style={styles.cardTitle}>
                <Text style={[surfaces.sectionTitle, { color: colours.text }]}>{title}</Text>
                {!!caption && <Text style={[subTitle2, { color: colours.secondaryText }]}>{caption}</Text>}
            </View>
            {badgeElement}
        </View>
    );

    const timeButton = (testID: string, value: string, onTimeChange: (time: string) => void) => (
        <PickerButton
            mode="time"
            testID={testID}
            value={timeAsDate(value)}
            label={value}
            onChange={date => onTimeChange(timeOfDayFromDate(date))}
            onSurface
        />
    );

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
                    <View style={styles.periodRow}>
                        <Text style={[surfaces.sectionTitle, styles.periodLabel, { color: colours.text }]}>{t("applicationPeriod")}</Text>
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
                </SectionCard>

                <SectionCard>
                    {cardHeader(t("pricePerKwh"), undefined, draft.kind === 'peakOffPeak' && saving !== null
                        ? <Badge testID="offPeakSavingBadge" text={t("offPeakSaving").replace('{percent}', String(saving))} />
                        : undefined)}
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
                        </>
                    )}
                </SectionCard>

                {draft.kind === 'peakOffPeak' && (
                    <SectionCard>
                        {cardHeader(
                            t("offPeakSlots"),
                            sameEveryDay
                                ? t("offPeakTotalPerDay").replace('{duration}', formatDuration(rangesMinutes(schedules[0].ranges)))
                                : t("offPeakTotalPerWeek").replace('{duration}', formatDuration(offPeakMinutesPerWeek(draft.offPeakSlots))),
                        )}
                        {sameEveryDay ? (
                            <OffPeakTimeline ranges={schedules[0].ranges} />
                        ) : (
                            <View style={styles.schedules}>
                                {schedules.map((schedule, index) => (
                                    <View key={schedule.days.join()} testID={'offPeakSchedule' + index} style={styles.schedule}>
                                        <View style={styles.scheduleHeader}>
                                            <Text style={[subTitle2, styles.scheduleDays, { color: colours.text }]}>{formatDays(schedule.days)}</Text>
                                            <Text style={[subTitle2, { color: colours.secondaryText }]}>
                                                {formatDuration(rangesMinutes(schedule.ranges))}
                                            </Text>
                                        </View>
                                        <OffPeakTimeline
                                            testID={'offPeakTimeline' + index}
                                            ranges={schedule.ranges}
                                            showHours={index === schedules.length - 1}
                                        />
                                    </View>
                                ))}
                            </View>
                        )}
                        {draft.offPeakSlots.map((slot, index) => (
                            <View key={slotKeys.current[index]} style={[styles.slotRow, { backgroundColor: colours.surface }]}>
                                <View style={styles.slotTimes}>
                                    {timeButton('slotStart' + index, slot.start, start => updateSlot(index, current => ({ ...current, start })))}
                                    <Icon name="arrow-forward" size={spacerL} color={colours.secondaryText} />
                                    {timeButton('slotEnd' + index, slot.end, end => updateSlot(index, current => ({ ...current, end })))}
                                    <View style={styles.spacer} />
                                    <TouchableOpacity
                                        testID={'removeSlot' + index}
                                        accessibilityRole="button"
                                        onPress={() => removeSlot(index)}
                                    >
                                        <Icon name="delete-outline" size={spacerXL} color={colours.secondaryText} />
                                    </TouchableOpacity>
                                </View>
                                <DayPicker
                                    testID={'slotDay' + index + '-'}
                                    selected={slotDays(slot)}
                                    onChange={days => updateSlot(index, current => withDays(current, days))}
                                />
                            </View>
                        ))}
                        <TouchableOpacity
                            testID="addOffPeakSlotButton"
                            accessibilityRole="button"
                            onPress={() => onChange({ offPeakSlots: [...draft.offPeakSlots, DEFAULT_OFF_PEAK_SLOT] })}
                            style={[styles.addSlot, { borderColor: colours.border }]}
                        >
                            <Icon name="add" size={spacerXL} color={PRIMARY_COLOUR} />
                            <Text style={[textBody, styles.addSlotText, { color: colours.text }]}>{t("addOffPeakSlot")}</Text>
                        </TouchableOpacity>
                    </SectionCard>
                )}

            </View>
        </TariffPageLayout>
    );
}

const styles = StyleSheet.create({
    content: {
        gap: cardSpacing.gap,
    },
    periodRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacerM,
    },
    periodLabel: {
        flexShrink: 1,
    },
    periodEnd: {
        textAlign: 'right',
    },
    cardHeader: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacerM,
    },
    cardTitle: {
        flexShrink: 1,
        gap: 2,
    },
    schedules: {
        gap: spacerM,
    },
    schedule: {
        gap: spacerS,
    },
    scheduleHeader: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: spacerS,
    },
    scheduleDays: {
        flexShrink: 1,
    },
    slotRow: {
        gap: spacerM,
        padding: spacerM,
        ...surfaces.inset,
    },
    slotTimes: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacerM,
    },
    spacer: {
        flex: 1,
    },
    addSlot: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacerS,
        padding: spacerM,
        borderWidth: 1,
        borderStyle: 'dashed',
        ...surfaces.inset,
    },
    addSlotText: {
        flexShrink: 1,
        textAlign: 'center',
    },
});

export default TariffEditorView;
