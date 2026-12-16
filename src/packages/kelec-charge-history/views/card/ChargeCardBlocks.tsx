import { Fragment, useContext, useState } from "react";
import { Alert, LayoutChangeEvent, StyleSheet, TouchableOpacity, View } from "react-native";
import { useTheme } from "@react-navigation/native";
import Icon from "react-native-vector-icons/MaterialIcons";
import CommunityIcon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { formatNumberWithSpaces, getDistance } from "../../../../lib/graphics/utils";
import { fontFamilyBold, fontWeightBold } from "../../../kelec-model/lib/fonts";
import Charge from "../../models/Charge";
import { ChargeBlockId, ChargeBlockSize } from "../../models/ChargesHistoryLayout";
import ChargeCostsContext from "../../controllers/ChargeCostsContext";
import { useChargesHistory } from "../../controllers/ChargesHistoryProvider";
import { formatChargePeriod } from "../../services/chargePeriod";
import { statsFitOnOneLine } from "../../services/statsRow";
import BatteryPlusIcon from "../BatteryPlusIcon";
import { useHistoryColours } from "../historyColours";
import { useCardScale, useScaledStyles } from "../cardScale";

const STAT_ICON_SIZE = 14;
const LARGE_ICON_SIZE = 18;

/** Contenu d'un bloc de stat ou d'info : icône et valeur (le texte et ses testID ne dépendent pas de la taille). */
type BlockContent = {
    icon: React.ReactNode;
    value: React.ReactNode;
    /** Après la valeur (prix saisi à la main, kilométrage approximatif). */
    accessory?: React.ReactNode;
};

/**
 * Contenu des blocs de valeur d'une charge, à la taille demandée. `placeholder` : dans l'éditeur, une valeur que la charge
 * n'a pas (coût, kilométrage) est remplacée par un tiret, pour que le bloc reste visible et déplaçable.
 */
function useBlockContent(charge: Charge, placeholder: boolean) {
    const colours = useHistoryColours();
    const { appPreferences, languageHandler } = useContext(MainContext);
    const costs = useContext(ChargeCostsContext);
    const { size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);

    return (id: ChargeBlockId, size: ChargeBlockSize): BlockContent | null => {
        const iconColour = size === 'medium' ? colours.text : colours.secondaryText;
        const iconBase = size === 'large' ? LARGE_ICON_SIZE : STAT_ICON_SIZE;
        const iconSize = scaled(iconBase);
        const textStyle = [size === 'large' ? scaledStyles.largeText : scaledStyles.statText, { color: colours.text }];
        const icon = (name: string, testID?: string) => <Icon testID={testID} name={name} size={iconSize} color={iconColour} />;
        const levelDelta = charge.getEndPercentage() - charge.getStartPercentage();

        switch (id) {
            case 'length':
                return { icon: icon('schedule'), value: <Text testID={'chargeLengthText'} style={textStyle}>{charge.getChargeLength()}</Text> };
            case 'energy':
                return {
                    icon: icon('battery-3-bar', 'batteryChargedIcon'),
                    value: <Text testID={'kwhChargedText'} style={textStyle}>{charge.getEnergyRecovered().toFixed(2)} kWh</Text>,
                };
            case 'levelDelta':
                return {
                    icon: <BatteryPlusIcon color={iconColour} size={scaled(size === 'large' ? 15 : 10)} />,
                    value: <Text testID={'batteryPercentageCharged'} style={textStyle}>{levelDelta >= 0 ? '+' : ''}{levelDelta}%</Text>,
                };
            case 'power':
                // icône plutôt qu'un « ø » écrit : elle ne grossit pas avec la police (le texte débordait de la place de l'icône)
                return {
                    icon: <CommunityIcon name="diameter-variant" size={scaled(iconBase + 2)} color={iconColour} />,
                    value: <Text testID={'averagePowerText'} style={textStyle}>{charge.getAverageChargeSpeed().toFixed(2)} kW</Text>,
                };
            case 'v2gCharged':
                return {
                    icon: icon('battery-3-bar', 'V2GbatteryChargedIcon'),
                    value: <Text testID={'V2GTotalkWhChargedText'} style={textStyle}>+{charge.getV2GEnergyCharged().toFixed(2)} kWh</Text>,
                };
            case 'v2gDischarged':
                return {
                    icon: icon('house', 'v2gChargedIcon'),
                    value: <Text testID={'V2GDischargedkWhText'} style={textStyle}>-{charge.getV2GEnergyDischarged().toFixed(2)} kWh</Text>,
                };
            case 'v2gBalance':
                return {
                    icon: icon('electric-car'),
                    value: (
                        <Text testID={'V2GEnergyRecoveredText'} style={textStyle}>
                            {charge.getV2GEnergyCharged() >= 0 ? '+' : ''}{charge.getEnergyRecovered().toFixed(2)} kWh
                        </Text>
                    ),
                };
            case 'cost': {
                // coût : prix saisi à la main, ou tarif de la maison
                const cost = costs?.costOf(charge) ?? null;
                if (!costs || cost === null) {
                    return placeholder ? { icon: icon('payments'), value: <Text style={textStyle}>–</Text> } : null;
                }
                return {
                    icon: icon('payments'),
                    value: <Text testID={'chargeCostText'} style={textStyle}>{costs.format(cost)}</Text>,
                    // prix saisi à la main (pour une charge fusionnée : pour une de ses sous-charges)
                    accessory: costs.isManual(charge) && <Icon testID={'manualCostIcon'} name="edit" size={iconSize} color={iconColour} />,
                };
            }
            case 'mileage': {
                const mileage = charge.getMileageAtStart();
                if (mileage === undefined) {
                    return placeholder ? { icon: icon('speed'), value: <Text style={textStyle}>–</Text> } : null;
                }
                return {
                    icon: icon('speed'),
                    value: <Text style={textStyle}>{formatNumberWithSpaces(getDistance(mileage, appPreferences))} {appPreferences.distanceUnits}</Text>,
                    accessory: charge.getIsInaccurateMileage() && (
                        <TouchableOpacity
                            testID="inaccurateMileageButton"
                            hitSlop={10}
                            onPress={() => {
                                Alert.alert(languageHandler.getTranslation('inaccurate_mileage'), languageHandler.getTranslation('inaccurate_mileage_alert'));
                            }}
                        >
                            <Icon name="warning" size={scaled(14)} color="red" />
                        </TouchableOpacity>
                    ),
                };
            }
            default:
                return null;
        }
    };
}

/* ---------------------------------- PETITS ---------------------------------- */

type StatProps = {
    readonly content: BlockContent;
    /** Les stats ne tiennent pas sur une ligne : elles passent en grille de deux colonnes, sans séparateurs. */
    readonly inGrid: boolean;
    /** Largeur du contenu de la stat (icône et valeur), qui ne dépend pas de la grille. */
    readonly onMeasure?: (width: number) => void;
    readonly testID: string;
};

/** Petit bloc : icône au-dessus, valeur en dessous. */
function Stat({ content, inGrid, onMeasure, testID }: StatProps): React.JSX.Element {
    const { size: scaled } = useCardScale();
    return (
        <View style={[styles.stat, inGrid && styles.statInGrid]}>
            <View testID={testID} style={styles.stat} onLayout={(event: LayoutChangeEvent) => onMeasure?.(event.nativeEvent.layout.width)}>
                <View style={[styles.statIcon, { height: scaled(16) }]}>{content.icon}</View>
                <View style={styles.inline}>
                    {content.value}
                    {content.accessory}
                </View>
            </View>
        </View>
    );
}

function StatSeparator({ hidden }: { readonly hidden: boolean }): React.JSX.Element | null {
    const colours = useHistoryColours();
    const { size: scaled } = useCardScale();
    if (hidden) return null;
    return <View testID="statSeparator" style={[styles.statSeparator, { height: scaled(18), backgroundColor: colours.separator }]} />;
}

/**
 * Les stats tiennent-elles sur une ligne ? Avec une grande police, elles passent à la ligne : un séparateur resterait alors
 * en bout de ligne, et la grille de deux colonnes est plus lisible.
 * Les largeurs mesurées sont celles du contenu des stats, qui ne changent pas avec la grille (pas d'aller-retour).
 */
function useStatsFitOnOneLine(keys: readonly string[]) {
    const [rowWidth, setRowWidth] = useState(0);
    const [widths, setWidths] = useState<Record<string, number>>({});
    const measure = (key: string) => (width: number) =>
        setWidths(current => current[key] === width ? current : { ...current, [key]: width });
    return {
        fits: statsFitOnOneLine(keys.map(key => widths[key]), rowWidth),
        measure,
        onRowLayout: (event: LayoutChangeEvent) => setRowWidth(event.nativeEvent.layout.width),
    };
}

type RowProps = {
    readonly charge: Charge;
    readonly ids: readonly ChargeBlockId[];
};

/** Ligne de petits blocs, séparés par des traits ; en grille de deux colonnes s'ils ne tiennent pas sur une ligne. */
export function SmallBlocksRow({ charge, ids }: RowProps): React.JSX.Element {
    const contentOf = useBlockContent(charge, false);
    const statsLayout = useStatsFitOnOneLine(ids);
    const inGrid = !statsLayout.fits;
    const shown = ids.map(id => ({ id, content: contentOf(id, 'small') })).filter(item => item.content !== null);

    return (
        <View testID="chargeStats" style={[styles.stats, inGrid && styles.statsGrid]} onLayout={statsLayout.onRowLayout}>
            {shown.map(({ id, content }, index) => (
                <Fragment key={id}>
                    {index > 0 && <StatSeparator hidden={inGrid} />}
                    <Stat content={content!} inGrid={inGrid} onMeasure={statsLayout.measure(id)} testID={'chargeStat' + id} />
                </Fragment>
            ))}
        </View>
    );
}

/* ---------------------------------- MOYENS ---------------------------------- */

/** Bloc moyen : icône à côté de la valeur, centré dans sa moitié de ligne. */
function MediumBlock({ charge, id, content }: { readonly charge: Charge; readonly id: ChargeBlockId; readonly content: BlockContent | null }): React.JSX.Element | null {
    if (id === 'levels') return <LevelsBlock charge={charge} size="medium" />;
    if (!content) return null;
    return (
        <View style={[styles.inline, styles.mediumItem]}>
            {content.icon}
            {content.value}
            {content.accessory}
        </View>
    );
}

/** Ligne d'un ou deux blocs moyens, séparés par un trait. */
export function MediumBlocksRow({ charge, ids }: RowProps): React.JSX.Element {
    const contentOf = useBlockContent(charge, false);
    return (
        <View style={styles.mediumRow}>
            {ids.map((id, index) => (
                <Fragment key={id}>
                    {index > 0 && <StatSeparator hidden={false} />}
                    <MediumBlock charge={charge} id={id} content={contentOf(id, 'medium')} />
                </Fragment>
            ))}
        </View>
    );
}

/* ---------------------------------- GRANDS ---------------------------------- */

/** Prise (AC / DC) et niveaux de début et de fin ; plus petits en bloc moyen. */
function LevelsBlock({ charge, size }: { readonly charge: Charge; readonly size: ChargeBlockSize }): React.JSX.Element {
    const colours = useHistoryColours();
    const { dcThresholdKw } = useChargesHistory();
    const isDC = charge.isDCCharge(dcThresholdKw);
    const { size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);
    const isLarge = size === 'large';
    const levelStyle = [isLarge ? scaledStyles.levelText : scaledStyles.levelTextMedium, { color: colours.text }];
    return (
        <View style={[styles.levelsRow, !isLarge && styles.mediumItem]}>
            {/* prise Type 2 en AC, CCS2 en DC */}
            <View testID={'chargeCurrentType'} accessible={true} accessibilityLabel={isDC ? 'DC' : 'AC'}>
                <CommunityIcon name={isDC ? 'ev-plug-ccs2' : 'ev-plug-type2'} size={scaled(isLarge ? 18 : 15)} color={colours.text} />
            </View>
            <Text testID={'chargeStartLevelText'} style={levelStyle}>{charge.getStartPercentage()}%</Text>
            <Icon name="arrow-forward" size={scaled(isLarge ? 17 : 14)} color={colours.secondaryText} />
            <Text testID={'endPercentage'} style={[levelStyle, styles.endLevel]}>{charge.getEndPercentage()}%</Text>
        </View>
    );
}

/** Jauge en barre : niveau de départ, puis l'énergie ajoutée (ou rendue, en V2G), et le reste en gris. */
export function ChargeLevelBar({ charge }: { readonly charge: Charge }): React.JSX.Element {
    const colours = useHistoryColours();
    const theme = useTheme();
    const clamp = (level: number) => Math.min(100, Math.max(0, level));
    const low = clamp(Math.min(charge.getStartPercentage(), charge.getEndPercentage()));
    const high = clamp(Math.max(charge.getStartPercentage(), charge.getEndPercentage()));
    return (
        <View testID="chargeLevelBar" style={[styles.bar, { backgroundColor: colours.track }]}>
            <View style={[styles.barPart, { width: `${low}%`, backgroundColor: theme.colors.chargeStart }]} />
            <View style={[styles.barPart, { width: `${high - low}%`, backgroundColor: charge.isV2G ? theme.colors.chargeV2G : theme.colors.chargeAdded }]} />
        </View>
    );
}

/** Grand bloc, sur toute la largeur. `placeholder` : voir `useBlockContent`. */
export function LargeBlock({ charge, id, placeholder = false }: { readonly charge: Charge; readonly id: ChargeBlockId; readonly placeholder?: boolean }): React.JSX.Element | null {
    const colours = useHistoryColours();
    const { edits } = useChargesHistory();
    const contentOf = useBlockContent(charge, placeholder);
    const { size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);

    if (id === 'period') {
        return (
            <View style={styles.inline}>
                <Text testID={'chargePeriod'} style={[scaledStyles.caption, { color: colours.secondaryText }]}>
                    {formatChargePeriod(charge.getStartDate(), charge.getEndDate())}
                </Text>
                {/* corrigée à la main (pour une charge fusionnée : une de ses sous-charges) */}
                {edits.isEdited(charge) && <Icon testID={'editedChargeIcon'} name="edit-note" size={scaled(14)} color={colours.text} />}
            </View>
        );
    }
    if (id === 'levels') return <LevelsBlock charge={charge} size="large" />;
    if (id === 'gauge') return <ChargeLevelBar charge={charge} />;
    const content = contentOf(id, 'large');
    if (!content) return null;
    return (
        <View style={[styles.inline, styles.largeItem]}>
            {content.icon}
            {content.value}
            {content.accessory}
        </View>
    );
}

/**
 * Un bloc seul, à sa taille (éditeur de la carte, aperçus) : petit centré, moyen centré, grand sur toute la largeur.
 * Les valeurs que la charge n'a pas sont remplacées par un tiret.
 */
export function ChargeBlockPreview({ charge, id, size }: { readonly charge: Charge; readonly id: ChargeBlockId; readonly size: ChargeBlockSize }): React.JSX.Element | null {
    const contentOf = useBlockContent(charge, true);
    if (size === 'large') return <LargeBlock charge={charge} id={id} placeholder />;
    if (size === 'medium') return <View style={styles.mediumRow}><MediumBlock charge={charge} id={id} content={contentOf(id, 'medium')} /></View>;
    const content = contentOf(id, 'small');
    return content && <Stat content={content} inGrid={false} testID={'chargeBlockPreview' + id} />;
}

const styles = StyleSheet.create({
    caption: {
        flexShrink: 1,
        fontSize: 12,
    },
    endLevel: {
        fontFamily: fontFamilyBold,
        fontWeight: fontWeightBold,
    },
    levelsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    levelText: {
        fontSize: 20,
    },
    levelTextMedium: {
        fontSize: 15,
    },
    stats: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        rowGap: 6,
    },
    // grande police : deux colonnes, sans séparateurs
    statsGrid: {
        justifyContent: 'flex-start',
    },
    stat: {
        alignItems: 'center',
        gap: 2,
    },
    statInGrid: {
        minWidth: '50%',
    },
    statIcon: {
        justifyContent: 'flex-end',
    },
    // les valeurs passent à la ligne plutôt que de déborder (grande police)
    statText: {
        flexShrink: 1,
        fontSize: 11,
    },
    largeText: {
        flexShrink: 1,
        fontSize: 16,
    },
    statSeparator: {
        width: 1,
    },
    mediumRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    mediumItem: {
        flex: 1,
        justifyContent: 'center',
    },
    largeItem: {
        gap: 8,
    },
    inline: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    bar: {
        height: 8,
        borderRadius: 4,
        flexDirection: 'row',
        overflow: 'hidden',
    },
    barPart: {
        height: '100%',
    },
});
