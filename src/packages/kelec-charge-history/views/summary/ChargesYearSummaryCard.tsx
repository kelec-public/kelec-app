import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import { Pressable, StyleSheet, View, useColorScheme } from "react-native";
import { useContext, useState } from "react";
import { useTheme } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import CarsViewContext from "../../../../lib/Contexts/CarsViewContext";
import { formatNumberWithLeadingZero } from "../../../../lib/graphics/utils";
import { NEUTRAL_500, NEUTRAL_ZERO } from "../../../kelec-model/lib/colours";
import { fontFamilyBold, fontWeightBold } from "../../../kelec-model/lib/fonts";
import { ALL_YEARS, CHARGES_SUMMARY_METRICS, ChargesSummaryMetric, ChargesSummaryPeriod } from "../../models/ChargesYearSummary";
import { useChargesYearSummary } from "../../controllers/useChargesYearSummary";
import { useHistoryColours } from "../historyColours";
import ChargesYearChart from "./ChargesYearChart";
import SummaryChoiceSheet from "./SummaryChoiceSheet";
import SummaryTotalRow, { useSummaryTotalStyles } from "./SummaryTotalRow";

/** Énergie au format de la langue de l'app, au dixième (« 6 715,6 »). */
const formatEnergy = (kwh: number, language: string): string =>
    kwh.toLocaleString(language, { maximumFractionDigits: 1 });

/** Clé de traduction du titre de chaque donnée du graphique. */
const METRIC_KEYS: Record<ChargesSummaryMetric, string> = {
    count: "summaryChargesCount",
    energy: "summaryEnergy",
    time: "summaryTime",
};

type Props = {
    readonly summary: ReturnType<typeof useChargesYearSummary>;
    /** Barre d'un mois touchée (mois avec des charges) : 0-11, dans l'année affichée. */
    readonly onPressMonth: (monthNumber: number) => void;
}

/**
 * Bilan annuel en haut de l'historique : donnée tracée (titre, touché pour la changer), année (liste à droite),
 * graphique par mois et totaux de l'année. Il porte sur les charges affichées (filtres et fusion compris).
 */
function ChargesYearSummaryCard({ summary: controller, onPressMonth }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const { handleModalAnim } = useContext(CarsViewContext);
    const [openSheet, setOpenSheet] = useState<'metric' | 'year' | null>(null);

    const { summary, metric, periods, period } = controller;
    const periodLabel = (value: ChargesSummaryPeriod) =>
        value === ALL_YEARS ? languageHandler.getTranslation("sinceBeginning") : String(value);
    // « depuis le début » : toucher une année l'affiche ; sinon, toucher un mois l'ouvre dans la liste
    const onPressBar = (key: number) => period === ALL_YEARS ? controller.setPeriod(key) : onPressMonth(key);
    const valueColour = isDarkMode ? NEUTRAL_ZERO : NEUTRAL_500;
    const { valueStyle, unitStyle } = useSummaryTotalStyles(valueColour);
    // fond sombre de l'écran des voitures, comme les autres feuilles de l'historique (options, filtres)
    const showSheet = (sheet: 'metric' | 'year') => {
        setOpenSheet(sheet);
        handleModalAnim(true);
    };
    const closeSheet = () => {
        setOpenSheet(null);
        handleModalAnim(false);
    };

    return (
        <View testID="yearSummary" style={[styles.container, { backgroundColor: colours.card }]}>
            <View style={styles.header}>
                <Pressable testID="summaryMetricButton" onPress={() => showSheet('metric')} style={styles.titleColumn}>
                    <View style={styles.titleRow}>
                        <Text style={[styles.title, { color: colours.text }]} testID="summaryMetricTitle">
                            {languageHandler.getTranslation(METRIC_KEYS[metric])}
                        </Text>
                        <Icon name="arrow-forward-ios" size={12} color={colours.text} style={styles.chevronDown} />
                    </View>
                    <Text style={[styles.subtitle, { color: colours.secondaryText }]}>{languageHandler.getTranslation(period === ALL_YEARS ? "yearlySummary" : "monthlySummary")}</Text>
                </Pressable>

                <Pressable
                    testID="summaryYearButton"
                    onPress={() => showSheet('year')}
                    style={[styles.yearBox, { backgroundColor: colours.surface }]}
                >
                    <Text style={[styles.yearText, { color: valueColour }]} testID="summaryYear">{periodLabel(period)}</Text>
                    <Icon name="arrow-forward-ios" size={14} color={valueColour} style={styles.chevronDown} />
                </Pressable>
            </View>

            <ChargesYearChart summary={summary} metric={metric} onPressBar={onPressBar} />

            <View>
                <SummaryTotalRow icon="bolt" iconColour={theme.colors.chargeAdded} label={languageHandler.getTranslation("totalChargesCount")}>
                    <Text style={valueStyle} testID="summaryTotalCount">{summary.totalCount}</Text>
                </SummaryTotalRow>
                <View style={[styles.totalSeparator, { backgroundColor: colours.separator }]} />
                <SummaryTotalRow icon="schedule" label={languageHandler.getTranslation("totalChargingTime")}>
                    <Text style={valueStyle} testID="summaryTotalTime">
                        {Math.floor(summary.totalMinutes / 60)}
                        <Text style={unitStyle}>{'h '}</Text>
                        {formatNumberWithLeadingZero(summary.totalMinutes % 60)}
                        <Text style={unitStyle}>{'min'}</Text>
                    </Text>
                </SummaryTotalRow>
                <View style={[styles.totalSeparator, { backgroundColor: colours.separator }]} />
                <SummaryTotalRow icon="battery-full" label={languageHandler.getTranslation("totalEnergyCharged")}>
                    <Text style={valueStyle} testID="summaryTotalEnergy">
                        {formatEnergy(summary.totalEnergy, languageHandler.getLanguage())}
                        <Text style={unitStyle}>{' kWh'}</Text>
                    </Text>
                </SummaryTotalRow>
            </View>

            <SummaryChoiceSheet
                title={languageHandler.getTranslation("summaryData")}
                testID="summaryMetricSheet"
                visible={openSheet === 'metric'}
                onClose={closeSheet}
                choices={CHARGES_SUMMARY_METRICS.map(value => ({ value, label: languageHandler.getTranslation(METRIC_KEYS[value]) }))}
                selected={metric}
                onSelect={controller.setMetric}
            />
            <SummaryChoiceSheet
                title={languageHandler.getTranslation("summaryYear")}
                testID="summaryYearSheet"
                visible={openSheet === 'year'}
                onClose={closeSheet}
                choices={periods.map(value => ({ value, label: periodLabel(value) }))}
                selected={period}
                onSelect={controller.setPeriod}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...surfaces.listCard,
        paddingHorizontal: cardSpacing.inset,
        paddingTop: 18,
        paddingBottom: 6,
        gap: cardSpacing.gap,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
    titleColumn: {
        flexShrink: 1,
        gap: 3,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    title: {
        flexShrink: 1,
        fontSize: 17,
        fontFamily: fontFamilyBold,
        fontWeight: fontWeightBold,
    },
    subtitle: {
        fontSize: 12,
    },
    // chevron « arrow-forward-ios » tourné vers le bas (liste déroulante)
    chevronDown: {
        transform: [{ rotate: '90deg' }],
    },
    yearBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minWidth: 85,
        minHeight: 34,
        maxWidth: '50%',
        gap: 8,
        paddingHorizontal: 12,
        ...surfaces.pill,
    },
    yearText: {
        flexShrink: 1,
        fontSize: 14,
    },
    totalSeparator: {
        ...surfaces.divider,
        marginLeft: 42,
    },
});

export default ChargesYearSummaryCard;
