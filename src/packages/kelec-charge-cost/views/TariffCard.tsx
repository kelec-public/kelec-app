import { useContext } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import { BLUE_ONE, ORANGE_ONE, PRIMARY_COLOUR, SECONDARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerM, spacerS, spacerXL } from "../../kelec-model/view/Spacers";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { subTitle2, textBody, title2 } from "../../kelec-model/view/Titles";
import { Currency, OffPeakSlot, Tariff } from "../models/Tariff";
import { dayCoverages, DayCoverage, formatDays, formatDuration, offPeakSaving, rangesMinutes, rangesToSlots } from "../services/offPeakSummary";
import { currencySymbol, formatKwhPrice } from "../services/priceFormat";
import { TariffPeriod, TariffStatus } from "../services/tariffList";
import Badge from "./Badge";
import IconBox from "./IconBox";
import { periodLabel } from "./tariffLabels";

type Props = {
    readonly tariff: Tariff;
    readonly tariffs: TariffPeriod[];
    readonly currency: Currency;
    readonly status: TariffStatus;
    readonly onPress: () => void;
    readonly testID: string;
};

const STATUS_LABELS: Record<TariffStatus, string> = {
    current: "tariffActive",
    past: "tariffArchived",
    upcoming: "tariffUpcoming",
};

const slotsText = (slots: OffPeakSlot[]) => slots.map(slot => `${slot.start} → ${slot.end}`).join(', ');

/** Les horaires affichés correspondent à la durée facturée, y compris le lendemain d'une plage de nuit. */
function slotCaption(schedules: DayCoverage[], allDay: string, showDuration = true): string {
    const daily = schedules.length === 1;
    return schedules.flatMap(({ days, ranges }) => {
        const minutes = rangesMinutes(ranges);
        if (!minutes) return [];
        const hours = minutes === 24 * 60 ? allDay : slotsText(rangesToSlots(ranges, daily));
        const duration = showDuration ? ` (${formatDuration(minutes)})` : '';
        return [`${daily ? '' : formatDays(days) + ' : '}${hours}${duration}`];
    }).join('\n');
}

/** Un tarif de la liste : état, type, période, puis une ligne par prix. Toute la carte ouvre la saisie du tarif. */
function TariffCard({ tariff, tariffs, currency, status, onPress, testID }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const unit = `${currencySymbol(currency)}/kWh`;

    const priceLine = (line: {
        icon: string; iconColour: string; label: string; caption?: string; badge?: React.ReactNode;
        price: number; highlighted?: boolean;
    }) => (
        <View style={[
            styles.priceLine,
            { backgroundColor: line.highlighted ? PRIMARY_COLOUR + '14' : colours.surface },
        ]}>
            <IconBox icon={line.icon} colour={line.iconColour} />
            <View style={styles.priceText}>
                <View style={styles.labelRow}>
                    <Text style={[textBody, styles.label, { color: colours.text }]}>{line.label}</Text>
                    {line.badge}
                </View>
                {!!line.caption && <Text style={[subTitle2, { color: colours.secondaryText }]}>{line.caption}</Text>}
            </View>
            <View style={styles.price}>
                <Text style={[title2, { color: line.highlighted ? SECONDARY_COLOUR : colours.text }]}>{formatKwhPrice(line.price)}</Text>
                <Text style={[subTitle2, { color: colours.secondaryText }]}>{unit}</Text>
            </View>
        </View>
    );

    const saving = tariff.kind === 'peakOffPeak' ? offPeakSaving(tariff.peakPrice, tariff.offPeakPrice) : null;
    const superOffPeak = tariff.kind === 'peakOffPeak' ? tariff.superOffPeak : undefined;
    const superSaving = tariff.kind === 'peakOffPeak' && superOffPeak ? offPeakSaving(tariff.peakPrice, superOffPeak.price) : null;
    const superSlots = superOffPeak?.slots ?? [];
    const allDay = t("allDay");

    return (
        <TouchableOpacity
            testID={testID}
            onPress={onPress}
            accessibilityRole="button"
            // le tarif actif est entouré : c'est celui qui s'applique aux nouvelles charges
            style={[styles.card, { backgroundColor: colours.card }, status === 'current' && styles.current]}
        >
            <View style={styles.header}>
                <View style={styles.badges}>
                    <Badge
                        testID={testID + 'Status'}
                        text={t(STATUS_LABELS[status])}
                        variant={status === 'current' ? 'success' : 'neutral'}
                        withDot={status === 'current'}
                    />
                    <Badge text={t(tariff.kind === 'flat' ? "flatRate" : "peakOffPeak")} variant="neutral" />
                    {superOffPeak && <Badge text={t("superOffPeakPrice")} variant="neutral" />}
                </View>
                <Icon name="keyboard-arrow-right" size={spacerXL} color={colours.secondaryText} />
            </View>
            <Text style={[surfaces.sectionTitle, { color: colours.text }]}>{periodLabel(tariffs, tariff, t)}</Text>
            {tariff.kind === 'flat' ? (
                priceLine({ icon: "bolt", iconColour: PRIMARY_COLOUR, label: t("flatRate"), price: tariff.pricePerKwh })
            ) : (
                <>
                    {priceLine({
                        icon: "wb-sunny", iconColour: ORANGE_ONE, label: t("peakPrice"),
                        caption: slotCaption(dayCoverages('allDay', [...tariff.offPeakSlots, ...superSlots]), allDay, false),
                        price: tariff.peakPrice,
                    })}
                    {priceLine({
                        icon: "nightlight-round", iconColour: PRIMARY_COLOUR, label: t("offPeakPrice"),
                        caption: slotCaption(dayCoverages(tariff.offPeakSlots, superSlots), allDay),
                        badge: saving !== null ? <Badge text={`-${saving} %`} /> : undefined,
                        price: tariff.offPeakPrice, highlighted: true,
                    })}
                    {superOffPeak && priceLine({
                        icon: "nights-stay", iconColour: BLUE_ONE, label: t("superOffPeakPrice"),
                        caption: slotCaption(dayCoverages(superSlots), allDay),
                        badge: superSaving !== null ? <Badge text={`-${superSaving} %`} /> : undefined,
                        price: superOffPeak.price,
                    })}
                </>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        ...surfaces.card,
        gap: cardSpacing.gap,
        padding: cardSpacing.inset,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    current: {
        borderColor: PRIMARY_COLOUR,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
    },
    badges: {
        flex: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacerS,
    },
    priceLine: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
        padding: spacerM,
        ...surfaces.inset,
    },
    priceText: {
        flex: 1,
        gap: 2,
    },
    label: {
        flexShrink: 1,
    },
    labelRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacerS,
    },
    price: {
        alignItems: 'flex-end',
    },
});

export default TariffCard;
