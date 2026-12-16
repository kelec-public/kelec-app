import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import { Pressable, StyleSheet, View, useColorScheme } from "react-native";
import { useContext, useState } from "react";
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import CarsViewContext from "../../../../lib/Contexts/CarsViewContext";
import { NEUTRAL_500, NEUTRAL_ZERO } from "../../../kelec-model/lib/colours";
import { fontFamilyBold, fontWeightBold } from "../../../kelec-model/lib/fonts";
import { ALL_YEARS, CHARGES_SUMMARY_METRICS, ChargesSummaryMetric, ChargesSummaryPeriod } from "../../models/ChargesYearSummary";
import { SUMMARY_CARD_PRESETS, SummaryItemId } from "../../models/ChargesHistoryLayout";
import { useChargesYearSummary } from "../../controllers/useChargesYearSummary";
import { GridBlock } from "../../services/blockGrid";
import { summaryBlocks, summaryShownItems } from "../../services/summaryCard";
import { useHistoryColours } from "../historyColours";
import { useCardScale, useScaledStyles } from "../cardScale";
import SummaryChoiceSheet from "./SummaryChoiceSheet";
import { SummaryBlocks } from "./SummaryBlocks";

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
    /** Blocs affichés sous l'en-tête, dans l'ordre et à leur taille (personnalisation). Par défaut : graphique, puis les trois totaux. */
    readonly blocks?: readonly GridBlock<SummaryItemId>[];
}

const DEFAULT_BLOCKS = summaryBlocks(SUMMARY_CARD_PRESETS.detailed(), summaryShownItems(false));

/**
 * Bilan annuel en haut de l'historique : donnée tracée (titre, touché pour la changer), année (liste à droite),
 * graphique par mois et totaux de l'année. Il porte sur les charges affichées (filtres et fusion compris).
 * Sans graphique, le titre est celui du bilan (la donnée tracée n'a plus d'effet).
 */
function ChargesYearSummaryCard({ summary: controller, onPressMonth, blocks = DEFAULT_BLOCKS }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const { handleModalAnim } = useContext(CarsViewContext);
    const [openSheet, setOpenSheet] = useState<'metric' | 'year' | null>(null);

    const { metric, periods, period } = controller;
    const periodLabel = usePeriodLabel();
    // « depuis le début » : toucher une année l'affiche ; sinon, toucher un mois l'ouvre dans la liste
    const onPressBar = (key: number) => period === ALL_YEARS ? controller.setPeriod(key) : onPressMonth(key);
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
            <SummaryHeader
                controller={controller}
                hasChart={blocks.some(block => block.id === 'chart')}
                onPressMetric={() => showSheet('metric')}
                onPressYear={() => showSheet('year')}
            />
            <SummaryBlocks controller={controller} blocks={blocks} onPressBar={onPressBar} />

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

/** Nom de la période : l'année, ou « depuis le début ». */
function usePeriodLabel() {
    const { languageHandler } = useContext(MainContext);
    return (value: ChargesSummaryPeriod) => value === ALL_YEARS ? languageHandler.getTranslation("sinceBeginning") : String(value);
}

type HeaderProps = {
    readonly controller: ReturnType<typeof useChargesYearSummary>;
    /** Avec le graphique, le titre est la donnée tracée (touché pour la changer) ; sinon, le titre du bilan. */
    readonly hasChart: boolean;
    /** Absents : en-tête inerte (aperçu de l'éditeur), sans testID. */
    readonly onPressMetric?: () => void;
    readonly onPressYear?: () => void;
};

/** En-tête du bilan : donnée tracée (ou titre du bilan) et sa période, puis la liste des années à droite. */
export function SummaryHeader({ controller, hasChart, onPressMetric, onPressYear }: HeaderProps): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const periodLabel = usePeriodLabel();
    const { metric, period } = controller;
    const valueColour = isDarkMode ? NEUTRAL_ZERO : NEUTRAL_500;
    const isInteractive = onPressMetric !== undefined;
    const testID = (id: string) => isInteractive ? id : undefined;
    const { size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);

    const subtitle = (
        <Text style={[scaledStyles.subtitle, { color: colours.secondaryText }]}>
            {languageHandler.getTranslation(period === ALL_YEARS ? "yearlySummary" : "monthlySummary")}
        </Text>
    );

    return (
        <View style={styles.header}>
            {hasChart ? (
                <Pressable testID={testID("summaryMetricButton")} disabled={!isInteractive} onPress={onPressMetric} style={styles.titleColumn}>
                    <View style={styles.titleRow}>
                        <Text style={[scaledStyles.title, { color: colours.text }]} testID={testID("summaryMetricTitle")}>
                            {languageHandler.getTranslation(METRIC_KEYS[metric])}
                        </Text>
                        <Icon name="arrow-forward-ios" size={scaled(12)} color={colours.text} style={styles.chevronDown} />
                    </View>
                    {subtitle}
                </Pressable>
            ) : (
                <View style={styles.titleColumn}>
                    <Text style={[scaledStyles.title, { color: colours.text }]} testID={testID("summaryTitle")}>
                        {languageHandler.getTranslation("chargesSummaryTitle")}
                    </Text>
                    {subtitle}
                </View>
            )}

            <Pressable
                testID={testID("summaryYearButton")}
                disabled={!isInteractive}
                onPress={onPressYear}
                style={[styles.yearBox, { backgroundColor: colours.surface }]}
            >
                <Text style={[scaledStyles.yearText, { color: valueColour }]} testID={testID("summaryYear")}>{periodLabel(period)}</Text>
                <Icon name="arrow-forward-ios" size={scaled(14)} color={valueColour} style={styles.chevronDown} />
            </Pressable>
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
});

export default ChargesYearSummaryCard;
