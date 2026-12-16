import { Fragment, useContext } from "react";
import { StyleSheet, View, useColorScheme } from "react-native";
import { useTheme } from "@react-navigation/native";
import Icon from "react-native-vector-icons/MaterialIcons";
import CommunityIcon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { formatNumberWithLeadingZero } from "../../../../lib/graphics/utils";
import { NEUTRAL_500, NEUTRAL_ZERO } from "../../../kelec-model/lib/colours";
import { surfaces } from "../../../kelec-model/view/surfaces";
import { BlockSize, SummaryItemId } from "../../models/ChargesHistoryLayout";
import ChargeCostsContext from "../../controllers/ChargeCostsContext";
import { useChargesYearSummary } from "../../controllers/useChargesYearSummary";
import { GridBlock } from "../../services/blockGrid";
import { SUMMARY_ROW_LIMITS, summaryGroups } from "../../services/summaryCard";
import BatteryPlusIcon from "../BatteryPlusIcon";
import { useHistoryColours } from "../historyColours";
import ChargesYearChart, { MEDIUM_PLOT_HEIGHT, PLOT_HEIGHT } from "./ChargesYearChart";
import SummaryTotalRow, { ICON_BOX_SIZE, ROW_GAP } from "./SummaryTotalRow";
import { useCardScale, useScaledStyles } from "../cardScale";

type Summary = ReturnType<typeof useChargesYearSummary>;
type StatId = Exclude<SummaryItemId, 'chart'>;

/** Styles d'une valeur : le nombre, et son unité (plus petite, grisée). */
type ValueStyles = { value: object; unit: object };

/** Contenu d'un bloc chiffré, à toutes les tailles. */
type StatContent = {
    icon: (size: number, colour: string) => React.ReactNode;
    label: string;
    value: (styles: ValueStyles) => React.ReactNode;
    /** Ligne plus discrète (grand et moyen). */
    detail?: string;
    /** Part de la barre AC / DC (grand et moyen) : AC, de 0 à 1. */
    acShare?: number;
};

/** Une valeur rapetisse plutôt que de déborder de sa tuile (grande police). */
const FIT = { numberOfLines: 1, adjustsFontSizeToFit: true } as const;

const formatDecimal = (value: number, language: string, digits = 1) => value.toLocaleString(language, { maximumFractionDigits: digits });

/** Ce qu'il faut pour écrire les blocs chiffrés : traductions, thème, coûts, chiffres de la période. */
type StatContext = {
    t: (key: string) => string;
    language: string;
    chargeAdded: string;
    costs: React.ContextType<typeof ChargeCostsContext>;
    summary: Summary['summary'];
    stats: Summary['stats'];
};

const material = (name: string, colour?: string) => (size: number, fallback: string) => <Icon name={name} size={size} color={colour ?? fallback} />;
const community = (name: string) => (size: number, colour: string) => <CommunityIcon name={name} size={size} color={colour} />;
const dash = (testID: string) => ({ value }: ValueStyles) => <Text testID={testID} style={value} {...FIT}>–</Text>;
const plain = (text: string | number, testID: string) => ({ value }: ValueStyles) => <Text style={value} testID={testID} {...FIT}>{text}</Text>;
const duration = (minutes: number, testID: string) => ({ value, unit }: ValueStyles) => (
    <Text style={value} testID={testID} {...FIT}>
        {Math.floor(minutes / 60)}
        <Text style={unit}>{'h '}</Text>
        {formatNumberWithLeadingZero(Math.floor(minutes % 60))}
        <Text style={unit}>{'min'}</Text>
    </Text>
);
const withUnit = (text: string, unitText: string, testID: string) => ({ value, unit }: ValueStyles) => (
    <Text style={value} testID={testID} {...FIT}>
        {text}
        <Text style={unit}>{unitText}</Text>
    </Text>
);
/** Une moyenne en décimales avec son unité, ou un tiret si la période n'en a pas. */
const decimalOrDash = (value: number | null, unitText: string, testID: string, language: string) =>
    value === null ? dash(testID) : withUnit(formatDecimal(value, language), unitText, testID);
const signed = (value: number) => (value >= 0 ? '+' : '') + Math.round(value);

function costContent({ t, costs, stats }: StatContext): StatContent | null {
    if (!costs) return null;
    const cost = stats.cost;
    const missing = cost?.missing ?? 0;
    return {
        icon: material('payments'),
        label: t("totalCost"),
        value: cost ? plain(costs.format(cost.total), "summaryTotalCost") : dash("summaryTotalCost"),
        detail: missing > 0 ? t("chargesWithoutPrice").replace('{count}', String(missing)) : undefined,
    };
}

function kwhPriceContent({ t, costs, stats }: StatContext): StatContent | null {
    if (!costs) return null;
    const price = stats.kwhPrice;
    if (!price) return { icon: material('local-offer'), label: t("averageKwhPrice"), value: dash("summaryKwhPrice") };
    return {
        icon: material('local-offer'),
        label: t("averageKwhPrice"),
        value: withUnit(costs.format(price.average), '/kWh', "summaryKwhPrice"),
        // du kWh le moins cher au plus cher payé
        detail: price.max > price.min ? `${costs.format(price.min)} – ${costs.format(price.max)}` : undefined,
    };
}

function acDcContent({ t, stats }: StatContext): StatContent {
    const { ac, dc } = stats.acDc;
    const total = ac + dc;
    const base = { icon: community('ev-plug-type2'), label: t("acDcSplit") };
    if (total === 0) return { ...base, value: dash("summaryAcDc") };
    const acPercent = Math.round(ac / total * 100);
    return {
        ...base,
        value: withUnit(String(acPercent), ' % AC', "summaryAcDc"),
        detail: `DC ${100 - acPercent} %`,
        acShare: ac / total,
    };
}

/**
 * Contenu de chaque bloc chiffré du bilan. `null` : le bloc n'a rien à montrer ici (coût sans tarif ni prix saisi).
 * Une valeur que la période n'a pas est un tiret.
 */
const STAT_CONTENTS: Record<StatId, (context: StatContext) => StatContent | null> = {
    count: ({ t, chargeAdded, summary }) => ({
        icon: material('bolt', chargeAdded),
        label: t("totalChargesCount"),
        value: plain(summary.totalCount, "summaryTotalCount"),
    }),
    time: ({ t, summary }) => ({ icon: material('schedule'), label: t("totalChargingTime"), value: duration(summary.totalMinutes, "summaryTotalTime") }),
    energy: ({ t, language, summary }) => ({
        icon: material('battery-full'),
        label: t("totalEnergyCharged"),
        value: withUnit(formatDecimal(summary.totalEnergy, language), ' kWh', "summaryTotalEnergy"),
    }),
    cost: costContent,
    kwhPrice: kwhPriceContent,
    acDc: acDcContent,
    averageEnergy: ({ t, language, stats }) => ({
        icon: material('battery-3-bar'),
        label: t("averageChargeEnergy"),
        value: decimalOrDash(stats.averageEnergy, ' kWh', "summaryAverageEnergy", language),
    }),
    averageTime: ({ t, stats }) => ({
        icon: material('timelapse'),
        label: t("averageChargeTime"),
        value: stats.averageMinutes === null ? dash("summaryAverageTime") : duration(stats.averageMinutes, "summaryAverageTime"),
    }),
    averagePower: ({ t, language, stats }) => ({
        icon: community('diameter-variant'),
        label: t("averagePowerLabel"),
        value: decimalOrDash(stats.averagePower, ' kW', "summaryAveragePower", language),
    }),
    averageLevelDelta: ({ t, stats }) => ({
        icon: (size, colour) => <BatteryPlusIcon color={colour} size={size - 2} />,
        label: t("averageLevelDelta"),
        value: stats.averageLevelDelta === null
            ? dash("summaryAverageLevelDelta")
            : withUnit(signed(stats.averageLevelDelta), ' %', "summaryAverageLevelDelta"),
    }),
};

/** Contenu des blocs chiffrés du bilan, pour la période choisie (voir `STAT_CONTENTS`). */
function useStatContent(controller: Summary) {
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    const costs = useContext(ChargeCostsContext);
    const context: StatContext = {
        t: (key: string) => languageHandler.getTranslation(key),
        language: languageHandler.getLanguage(),
        chargeAdded: theme.colors.chargeAdded,
        costs,
        summary: controller.summary,
        stats: controller.stats,
    };
    return (id: StatId): StatContent | null => STAT_CONTENTS[id](context);
}

/** Barre AC | DC (couleurs de la mise en avant des charges DC). */
function AcDcBar({ acShare }: { readonly acShare: number }): React.JSX.Element {
    const theme = useTheme();
    const colours = useHistoryColours();
    return (
        <View testID="summaryAcDcBar" style={[styles.bar, { backgroundColor: colours.track }]}>
            <View style={{ flex: acShare, backgroundColor: theme.colors.chargeAdded }} />
            <View style={{ flex: 1 - acShare, backgroundColor: theme.colors.chargeStart }} />
        </View>
    );
}

type StatProps = {
    readonly content: StatContent;
    readonly size: BlockSize;
    /** Fond des tuiles (moyennes et petites) ; sans fond, l'éditeur en dessine un à la hauteur de la ligne. */
    readonly filled: boolean;
};

/**
 * Un bloc chiffré : en grand, une ligne (icône, libellé, valeur à droite) ; en moyen, une tuile (icône et libellé,
 * puis la valeur) ; en petit, une tuile compacte centrée (icône, valeur, libellé).
 */
function SummaryStat({ content, size, filled }: StatProps): React.JSX.Element {
    const colours = useHistoryColours();
    const isDarkMode = useColorScheme() === 'dark';
    const valueColour = isDarkMode ? NEUTRAL_ZERO : NEUTRAL_500;
    const { size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);
    const unit = [scaledStyles.unit, { color: colours.secondaryText }];
    const background = filled && { backgroundColor: colours.surface };

    if (size === 'large') {
        return (
            <View>
                <SummaryTotalRow icon={content.icon(scaled(16), colours.text)} label={content.label} detail={content.detail}>
                    {content.value({ value: [scaledStyles.largeValue, { color: valueColour }], unit })}
                </SummaryTotalRow>
                {content.acShare !== undefined && <View style={[styles.largeBar, { marginLeft: scaled(ICON_BOX_SIZE) + ROW_GAP }]}><AcDcBar acShare={content.acShare} /></View>}
            </View>
        );
    }
    if (size === 'medium') {
        return (
            <View style={[styles.tile, background]}>
                <View style={styles.tileHeader}>
                    {content.icon(scaled(15), colours.secondaryText)}
                    <Text style={[scaledStyles.tileLabel, { color: colours.secondaryText }]} numberOfLines={2}>{content.label}</Text>
                </View>
                {content.value({ value: [scaledStyles.mediumValue, { color: valueColour }], unit })}
                {content.acShare !== undefined && <AcDcBar acShare={content.acShare} />}
                {content.detail && content.acShare === undefined && (
                    <Text style={[scaledStyles.tileDetail, { color: colours.secondaryText }]} numberOfLines={1}>{content.detail}</Text>
                )}
            </View>
        );
    }
    return (
        <View style={[styles.tile, styles.smallTile, background]}>
            {content.icon(scaled(15), colours.secondaryText)}
            {content.value({ value: [scaledStyles.smallValue, { color: valueColour }], unit: [scaledStyles.smallUnit, { color: colours.secondaryText }] })}
            <Text style={[scaledStyles.smallLabel, { color: colours.secondaryText }]} numberOfLines={2}>{content.label}</Text>
        </View>
    );
}

type BlockProps = {
    readonly controller: Summary;
    readonly id: SummaryItemId;
    readonly size: BlockSize;
    /** Colonne du graphique touchée (voir `ChargesYearChart`). */
    readonly onPressBar: (key: number) => void;
    /** Fond des tuiles (par défaut) : voir `SummaryStat`. */
    readonly filled?: boolean;
};

/** Un bloc du bilan à sa taille : le graphique (grand ou plus bas), ou un chiffre. `null` s'il n'a rien à montrer. */
export function SummaryBlock({ controller, id, size, onPressBar, filled = true }: BlockProps): React.JSX.Element | null {
    const contentOf = useStatContent(controller);
    if (id === 'chart') {
        return (
            <ChargesYearChart
                summary={controller.summary}
                metric={controller.metric}
                onPressBar={onPressBar}
                height={size === 'large' ? PLOT_HEIGHT : MEDIUM_PLOT_HEIGHT}
            />
        );
    }
    const content = contentOf(id);
    return content && <SummaryStat content={content} size={size} filled={filled} />;
}

type BlocksProps = {
    readonly controller: Summary;
    /** Blocs affichés, dans l'ordre, à leur taille. */
    readonly blocks: readonly GridBlock<SummaryItemId>[];
    readonly onPressBar: (key: number) => void;
};

/**
 * Les blocs du bilan, par lignes : les grands chiffres qui se suivent séparés par un trait (comme les totaux d'origine),
 * les tuiles moyennes par deux, les petites par trois.
 */
export function SummaryBlocks({ controller, blocks, onPressBar }: BlocksProps): React.JSX.Element {
    const colours = useHistoryColours();
    const { size: scaled } = useCardScale();
    return (
        <>
            {summaryGroups(blocks, SUMMARY_ROW_LIMITS).map(group => {
                if (group.kind === 'lines') {
                    return (
                        <View key={group.ids.join('-')}>
                            {group.ids.map((id, index) => (
                                <Fragment key={id}>
                                    {index > 0 && <View style={[styles.separator, { marginLeft: scaled(ICON_BOX_SIZE) + ROW_GAP, backgroundColor: colours.separator }]} />}
                                    <SummaryBlock controller={controller} id={id} size="large" onPressBar={onPressBar} />
                                </Fragment>
                            ))}
                        </View>
                    );
                }
                const { row } = group;
                if (row.size === 'large') {
                    return <SummaryBlock key={row.ids[0]} controller={controller} id={row.ids[0]} size="large" onPressBar={onPressBar} />;
                }
                return (
                    <View key={row.ids.join('-')} style={styles.tiles}>
                        {row.ids.map(id => (
                            <View key={id} style={styles.tileCell}>
                                <SummaryBlock controller={controller} id={id} size={row.size} onPressBar={onPressBar} />
                            </View>
                        ))}
                    </View>
                );
            })}
        </>
    );
}

const styles = StyleSheet.create({
    separator: {
        ...surfaces.divider,
    },
    largeValue: {
        fontSize: 16,
    },
    unit: {
        fontSize: 11,
    },
    largeBar: {
        marginBottom: 9,
    },
    bar: {
        height: 6,
        borderRadius: 3,
        flexDirection: 'row',
        overflow: 'hidden',
    },
    tiles: {
        flexDirection: 'row',
        gap: 8,
    },
    tileCell: {
        flex: 1,
    },
    tile: {
        ...surfaces.inset,
        flexGrow: 1,
        padding: 12,
        gap: 6,
    },
    tileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    tileLabel: {
        flex: 1,
        fontSize: 12,
    },
    mediumValue: {
        fontSize: 18,
    },
    tileDetail: {
        fontSize: 11,
    },
    smallTile: {
        alignItems: 'center',
        paddingHorizontal: 6,
        paddingVertical: 10,
        gap: 3,
    },
    smallValue: {
        fontSize: 15,
        textAlign: 'center',
    },
    smallUnit: {
        fontSize: 10,
    },
    smallLabel: {
        fontSize: 10.5,
        textAlign: 'center',
    },
});
