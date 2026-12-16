import { Pressable, StyleSheet, View } from "react-native";
import { useContext, useMemo } from "react";
import { useTheme } from '@react-navigation/native';
import LinearGradient from "react-native-linear-gradient";
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { ALL_YEARS, ChargesSummary, ChargesSummaryMetric } from "../../models/ChargesYearSummary";
import { formatAxisValue, getChartScale, getMetricValue } from "../../services/chargesYearSummary";
import { useHistoryColours } from "../historyColours";
import { useCardScale, useScaledStyles } from "../cardScale";

/** Hauteur de la zone des barres, de la ligne 0 à la graduation la plus haute (graphique en grand ; `height` sinon). */
export const PLOT_HEIGHT = 162;
/** Graphique en moyen : plus bas, avec moins de graduations. */
export const MEDIUM_PLOT_HEIGHT = 90;
const GRID_LINE_HEIGHT = 2;
const AXIS_LABEL_HEIGHT = 12;
/** Largeur des graduations (à la taille des textes des cartes). */
const AXIS_WIDTH = 24;
const BAR_WIDTH = 14;
/** Au-delà, les années sont abrégées sous les barres (« '24 ») pour tenir dans leur colonne. */
const MAX_FULL_YEAR_LABELS = 6;
/** Barre d'une période sans charge (ou à venir). */
const EMPTY_BAR_HEIGHT = 6;

/** Initiale de chaque mois dans la langue de l'app (« J », « F », « M »…). */
const getMonthInitials = (language: string): string[] =>
    Array.from({ length: 12 }, (_, month) => new Date(2024, month, 1).toLocaleDateString(language, { month: 'narrow' }));

/** Libellés sous les barres : initiales des mois, ou années (« depuis le début »). */
const getBarLabels = (summary: ChargesSummary, monthInitials: string[]): string[] => {
    if (summary.period !== ALL_YEARS) return monthInitials;
    const short = summary.bars.length > MAX_FULL_YEAR_LABELS;
    return summary.bars.map(bar => short ? "'" + String(bar.key).slice(-2) : String(bar.key));
};

type Props = {
    readonly summary: ChargesSummary;
    readonly metric: ChargesSummaryMetric;
    /** Colonne touchée (une période avec des charges) : `key` de la barre (mois 0-11, ou année). */
    readonly onPressBar: (key: number) => void;
    /** Hauteur de la zone des barres (par défaut : `PLOT_HEIGHT`). */
    readonly height?: number;
}

/** Graphique du bilan : une barre par mois ou par année (dégradé vert), axe gradué de 0 à une valeur ronde. */
function ChargesYearChart({ summary, metric, onPressBar, height = PLOT_HEIGHT }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const { scale: textScale } = useCardScale();
    const scaledStyles = useScaledStyles(styles);

    const monthInitials = useMemo(() => getMonthInitials(languageHandler.getLanguage()), [languageHandler]);
    const labels = getBarLabels(summary, monthInitials);
    const values = summary.bars.map(bar => getMetricValue(bar, metric));
    // plus bas : moitié moins de graduations, pour que leurs libellés ne se touchent pas
    const scale = getChartScale(Math.max(...values), height < PLOT_HEIGHT ? 4 : undefined);
    const ticks = Array.from({ length: scale.max / scale.step + 1 }, (_, index) => index * scale.step);
    const toHeight = (value: number) => value / scale.max * height;

    return (
        <View testID="yearChart" style={styles.container}>
            <View style={{ width: AXIS_WIDTH * textScale, height }}>
                {ticks.map(tick => (
                    <Text
                        key={tick}
                        numberOfLines={1}
                        style={[scaledStyles.axisLabel, { color: colours.secondaryText, bottom: toHeight(tick) - AXIS_LABEL_HEIGHT * textScale / 2 }]}
                    >
                        {formatAxisValue(tick, languageHandler.getLanguage())}
                    </Text>
                ))}
            </View>

            <View style={styles.plotColumn}>
                <View style={{ height }}>
                    {ticks.map(tick => (
                        <View
                            key={tick}
                            style={[styles.gridLine, { backgroundColor: colours.grid, bottom: toHeight(tick) - GRID_LINE_HEIGHT / 2 }]}
                        />
                    ))}
                    <View style={styles.bars}>
                        {summary.bars.map((bar, index) => (
                            // toute la colonne est touchable, pas seulement la barre ; une période sans charge n'a rien à ouvrir
                            <Pressable
                                key={bar.key}
                                testID={`yearChartColumn${index}`}
                                style={styles.slot}
                                disabled={bar.count === 0}
                                onPress={() => onPressBar(bar.key)}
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
                    {labels.map((label, index) => (
                        <Text key={summary.bars[index].key} testID={`yearChartLabel${index}`} style={[scaledStyles.monthLabel, { color: colours.text }]} numberOfLines={1} adjustsFontSizeToFit>
                            {label}
                        </Text>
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
        borderRadius: BAR_WIDTH / 2,
        overflow: 'hidden',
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
