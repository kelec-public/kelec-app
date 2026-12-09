import { Pressable, StyleSheet, View } from "react-native";
import { useContext, useMemo } from "react";
import { useTheme } from '@react-navigation/native';
import LinearGradient from "react-native-linear-gradient";
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { ChargesSummaryMetric, ChargesYearSummary } from "../../models/ChargesYearSummary";
import { getChartScale, getMetricValue } from "../../services/chargesYearSummary";
import { useHistoryColours } from "../historyColours";

/** Hauteur de la zone des barres, de la ligne 0 à la graduation la plus haute. */
const PLOT_HEIGHT = 162;
const GRID_LINE_HEIGHT = 2;
const AXIS_LABEL_HEIGHT = 12;
const BAR_WIDTH = 14;
/** Barre d'un mois sans charge (ou à venir). */
const EMPTY_BAR_HEIGHT = 6;

/** Initiale de chaque mois dans la langue de l'app (« J », « F », « M »…). */
const getMonthInitials = (language: string): string[] =>
    Array.from({ length: 12 }, (_, month) => new Date(2024, month, 1).toLocaleDateString(language, { month: 'narrow' }));

type Props = {
    readonly summary: ChargesYearSummary;
    readonly metric: ChargesSummaryMetric;
    /** Colonne d'un mois avec des charges touchée (0-11). */
    readonly onPressMonth: (monthNumber: number) => void;
}

/** Graphique du bilan annuel : une barre par mois (dégradé vert), axe gradué de 0 à une valeur ronde. */
function ChargesYearChart({ summary, metric, onPressMonth }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);

    const monthInitials = useMemo(() => getMonthInitials(languageHandler.getLanguage()), [languageHandler]);
    const values = summary.months.map(month => getMetricValue(month, metric));
    const scale = getChartScale(Math.max(...values));
    const ticks = Array.from({ length: scale.max / scale.step + 1 }, (_, index) => index * scale.step);
    const toHeight = (value: number) => value / scale.max * PLOT_HEIGHT;

    return (
        <View testID="yearChart" style={styles.container}>
            <View style={styles.axis}>
                {ticks.map(tick => (
                    <Text
                        key={tick}
                        style={[styles.axisLabel, { color: colours.text, bottom: toHeight(tick) - AXIS_LABEL_HEIGHT / 2 }]}
                    >
                        {tick}
                    </Text>
                ))}
            </View>

            <View style={styles.plotColumn}>
                <View style={styles.plot}>
                    {ticks.map(tick => (
                        <View
                            key={tick}
                            style={[styles.gridLine, { backgroundColor: colours.grid, bottom: toHeight(tick) - GRID_LINE_HEIGHT / 2 }]}
                        />
                    ))}
                    <View style={styles.bars}>
                        {summary.months.map((month, index) => (
                            // toute la colonne est touchable, pas seulement la barre ; un mois sans charge n'a rien à ouvrir
                            <Pressable
                                key={month.monthNumber}
                                testID={`yearChartMonth${index}`}
                                style={styles.slot}
                                disabled={month.count === 0}
                                onPress={() => onPressMonth(month.monthNumber)}
                            >
                                {values[index] > 0
                                    ? (
                                        <LinearGradient
                                            testID={`yearChartBar${index}`}
                                            colors={[theme.colors.chargeAdded, theme.colors.chargeAddedEnd]}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 0 }}
                                            style={[styles.bar, { height: Math.max(toHeight(values[index]), EMPTY_BAR_HEIGHT) }]}
                                        />
                                    )
                                    : <View testID={`yearChartBar${index}`} style={[styles.bar, styles.emptyBar, { backgroundColor: colours.border }]} />}
                            </Pressable>
                        ))}
                    </View>
                </View>
                <View style={styles.monthLabels}>
                    {monthInitials.map((initial, index) => (
                        <Text key={index} style={[styles.monthLabel, { color: colours.text }]}>{initial}</Text>
                    ))}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        gap: 6,
    },
    axis: {
        width: 19,
        height: PLOT_HEIGHT,
    },
    axisLabel: {
        position: 'absolute',
        right: 0,
        fontSize: 10,
        lineHeight: AXIS_LABEL_HEIGHT,
        includeFontPadding: false,
    },
    plotColumn: {
        flex: 1,
    },
    plot: {
        height: PLOT_HEIGHT,
    },
    gridLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: GRID_LINE_HEIGHT,
    },
    bars: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    slot: {
        flex: 1,
        alignSelf: 'stretch',
        justifyContent: 'flex-end',
        alignItems: 'center',
    },
    bar: {
        width: BAR_WIDTH,
        borderRadius: 2,
    },
    emptyBar: {
        height: EMPTY_BAR_HEIGHT,
    },
    monthLabels: {
        flexDirection: 'row',
        marginTop: 3,
    },
    monthLabel: {
        flex: 1,
        fontSize: 12,
        textAlign: 'center',
        textTransform: 'uppercase',
    },
});

export default ChargesYearChart;
