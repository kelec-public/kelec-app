import { Alert, LayoutChangeEvent, ScrollView, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import { Fragment, memo, useContext, useState } from "react";
import Icon from 'react-native-vector-icons/MaterialIcons';
import CommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import Text from "../../../screen/Common/CustomText";
import Charge from "../models/Charge";
import MainContext from "../../../lib/Contexts/MainContext";
import CarsViewContext from "../../../lib/Contexts/CarsViewContext";
import { formatNumberWithSpaces, getDistance } from "../../../lib/graphics/utils";
import { fontFamilyBold, fontWeightBold } from "../../kelec-model/lib/fonts";
import BottomSheet from "../../../screen/Common/bottomSheet/BottomSheet";
import ChargeCostsContext from "../controllers/ChargeCostsContext";
import OpenChargeContext from "../controllers/OpenChargeContext";
import { useChargesHistory } from "../controllers/ChargesHistoryProvider";
import { formatChargePeriod } from "../services/chargePeriod";
import { statsFitOnOneLine } from "../services/statsRow";
import ChargeLevelRing from "./ChargeLevelRing";
import BatteryPlusIcon from "./BatteryPlusIcon";
import { useHistoryColours } from "./historyColours";
import { useChargesLayout } from "../controllers/ChargesLayoutContext";
import { ChargeItemId } from "../models/ChargesHistoryLayout";
import { chargeCardRows } from "../services/chargesHistoryLayout";
import { visibleItems } from "../services/itemsLayout";

type ChargeCardProps = {
    readonly charge: Charge;
    /** Avant d'ouvrir le détail de la charge (ex. fermer la feuille des sous-charges). */
    readonly onBeforeOpen?: () => void;
}

const STAT_ICON_SIZE = 14;

type StatProps = {
    readonly icon: React.ReactNode;
    /** Les stats ne tiennent pas sur une ligne : elles passent en grille de deux colonnes, sans séparateurs. */
    readonly inGrid: boolean;
    /** Largeur du contenu de la stat (icône et valeur), qui ne dépend pas de la grille. */
    readonly onMeasure: (width: number) => void;
    readonly testID: string;
    readonly children: React.ReactNode;
};

/** Une colonne de la ligne des stats : icône au-dessus, valeur en dessous. */
function Stat({ icon, inGrid, onMeasure, testID, children }: StatProps): React.JSX.Element {
    return (
        <View style={[styles.stat, inGrid && styles.statInGrid]}>
            <View testID={testID} style={styles.stat} onLayout={(event: LayoutChangeEvent) => onMeasure(event.nativeEvent.layout.width)}>
                <View style={styles.statIcon}>{icon}</View>
                {children}
            </View>
        </View>
    );
}

function StatSeparator({ hidden }: { readonly hidden: boolean }): React.JSX.Element | null {
    const colours = useHistoryColours();
    if (hidden) return null;
    return <View testID="statSeparator" style={[styles.statSeparator, { backgroundColor: colours.separator }]} />;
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

/**
 * Ligne d'infos : coût et kilométrage au début, dans l'ordre choisi (`items` : ceux que la charge connaît).
 * Même texte et mêmes séparateurs que les stats ; chaque info est centrée dans sa part de la largeur.
 */
function ChargeInfoRow({ charge, items }: { readonly charge: Charge; readonly items: readonly ChargeItemId[] }): React.JSX.Element {
    const colours = useHistoryColours();
    const { appPreferences, languageHandler } = useContext(MainContext);
    const costs = useContext(ChargeCostsContext);
    const cost = costs?.costOf(charge) ?? null;
    const mileage = charge.getMileageAtStart();

    const textStyle = [styles.statText, { color: colours.text }];
    const renderItem = (id: ChargeItemId) => {
        if (id === 'cost' && costs && cost !== null) {
            // coût : prix saisi à la main, ou tarif de la maison
            return (
                <View style={[styles.inlineItem, styles.infoItem]}>
                    <Icon name="payments" size={STAT_ICON_SIZE} color={colours.text} />
                    <Text testID={'chargeCostText'} style={textStyle}>{costs.format(cost)}</Text>
                    {/* prix saisi à la main (pour une charge fusionnée : pour une de ses sous-charges) */}
                    {costs.isManual(charge) && <Icon testID={'manualCostIcon'} name="edit" size={STAT_ICON_SIZE} color={colours.text} />}
                </View>
            );
        }
        if (id === 'mileage' && mileage !== undefined) {
            return (
                <View style={[styles.inlineItem, styles.infoItem]}>
                    <Icon name="speed" size={STAT_ICON_SIZE} color={colours.text} />
                    <Text style={textStyle}>{formatNumberWithSpaces(getDistance(mileage, appPreferences))} {appPreferences.distanceUnits}</Text>
                    {charge.getIsInaccurateMileage() && (
                        <TouchableOpacity
                            testID="inaccurateMileageButton"
                            hitSlop={10}
                            onPress={() => {
                                Alert.alert(languageHandler.getTranslation('inaccurate_mileage'), languageHandler.getTranslation('inaccurate_mileage_alert'));
                            }}
                        >
                            <Icon name="warning" size={14} color="red" />
                        </TouchableOpacity>
                    )}
                </View>
            );
        }
        return null;
    };

    return (
        <View style={styles.infoRow}>
            {items.map((id, index) => (
                <Fragment key={id}>
                    {index > 0 && <StatSeparator hidden={false} />}
                    {renderItem(id)}
                </Fragment>
            ))}
        </View>
    );
}

/**
 * Ligne de stats (icône au-dessus de la valeur), dans l'ordre choisi. Si elles ne tiennent pas sur une ligne (grande police),
 * elles passent en grille de deux colonnes, sans séparateurs.
 */
function ChargeStatsRow({ charge, items }: { readonly charge: Charge; readonly items: readonly ChargeItemId[] }): React.JSX.Element {
    const colours = useHistoryColours();
    const statsLayout = useStatsFitOnOneLine(items);
    const inGrid = !statsLayout.fits;
    const statProps = (key: string) => ({ inGrid, onMeasure: statsLayout.measure(key), testID: 'chargeStat' + key });
    const statTextStyle = [styles.statText, { color: colours.text }];
    const levelDelta = charge.getEndPercentage() - charge.getStartPercentage();

    const renderStat = (id: ChargeItemId) => {
        switch (id) {
            case 'length':
                return (
                    <Stat {...statProps('length')} icon={<Icon name="schedule" size={STAT_ICON_SIZE} color={colours.secondaryText} />}>
                        <Text testID={'chargeLengthText'} style={statTextStyle}>{charge.getChargeLength()}</Text>
                    </Stat>
                );
            case 'energy':
                return (
                    <Stat {...statProps('energy')} icon={<Icon testID={'batteryChargedIcon'} name="battery-3-bar" size={STAT_ICON_SIZE} color={colours.secondaryText} />}>
                        <Text testID={'kwhChargedText'} style={statTextStyle}>{charge.getEnergyRecovered().toFixed(2)} kWh</Text>
                    </Stat>
                );
            case 'levelDelta':
                return (
                    <Stat {...statProps('levelDelta')} icon={<BatteryPlusIcon color={colours.secondaryText} />}>
                        <Text testID={'batteryPercentageCharged'} style={statTextStyle}>{levelDelta >= 0 ? '+' : ''}{levelDelta}%</Text>
                    </Stat>
                );
            case 'power':
                // icône plutôt qu'un « ø » écrit : elle ne grossit pas avec la police (le texte débordait de la place de l'icône)
                return (
                    <Stat {...statProps('power')} icon={<CommunityIcon name="diameter-variant" size={STAT_ICON_SIZE + 2} color={colours.secondaryText} />}>
                        <Text testID={'averagePowerText'} style={statTextStyle}>{charge.getAverageChargeSpeed().toFixed(2)} kW</Text>
                    </Stat>
                );
            case 'v2gCharged':
                return (
                    <Stat {...statProps('v2gCharged')} icon={<Icon testID={'V2GbatteryChargedIcon'} name="battery-3-bar" size={STAT_ICON_SIZE} color={colours.secondaryText} />}>
                        <Text testID={'V2GTotalkWhChargedText'} style={statTextStyle}>+{charge.getV2GEnergyCharged().toFixed(2)} kWh</Text>
                    </Stat>
                );
            case 'v2gDischarged':
                return (
                    <Stat {...statProps('v2gDischarged')} icon={<Icon testID={'v2gChargedIcon'} name="house" size={STAT_ICON_SIZE} color={colours.secondaryText} />}>
                        <Text testID={'V2GDischargedkWhText'} style={statTextStyle}>-{charge.getV2GEnergyDischarged().toFixed(2)} kWh</Text>
                    </Stat>
                );
            case 'v2gBalance':
                return (
                    <Stat {...statProps('v2gBalance')} icon={<Icon name="electric-car" size={STAT_ICON_SIZE} color={colours.secondaryText} />}>
                        <Text testID={'V2GEnergyRecoveredText'} style={statTextStyle}>{charge.getV2GEnergyCharged() >= 0 ? '+' : ''}{charge.getEnergyRecovered().toFixed(2)} kWh</Text>
                    </Stat>
                );
            default:
                return null;
        }
    };

    return (
        <View testID="chargeStats" style={[styles.stats, inGrid && styles.statsGrid]} onLayout={statsLayout.onRowLayout}>
            {items.map((id, index) => (
                <Fragment key={id}>
                    {index > 0 && <StatSeparator hidden={inGrid} />}
                    {renderStat(id)}
                </Fragment>
            ))}
        </View>
    );
}

/** Éléments que cette charge peut afficher : pas d'énergie ni de puissance pour une session V2G, coût et kilométrage s'ils sont connus. */
function availableItems(charge: Charge, hasCost: boolean): ChargeItemId[] {
    const items: ChargeItemId[] = ['period', 'levels', 'length', 'levelDelta'];
    if (charge.isV2G) items.push('v2gCharged', 'v2gDischarged', 'v2gBalance');
    else items.push('energy', 'power');
    if (hasCost) items.push('cost');
    if (charge.getMileageAtStart() !== undefined) items.push('mileage');
    return items;
}

/**
 * Une charge de l'historique : anneau de niveau à gauche ; à droite la période, la prise (AC / DC) et les niveaux,
 * les stats (durée, énergie, %, puissance moyenne ; pour une session V2G : énergie chargée, rendue à la maison et bilan),
 * le coût et le kilométrage, puis le détail d'une charge fusionnée.
 * Anneau et éléments : ceux choisis dans la personnalisation, dans son ordre (les stats et infos qui se suivent forment une ligne).
 */
function ChargeCard({ charge, onBeforeOpen }: ChargeCardProps): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colours = useHistoryColours();

    const { appPreferences, languageHandler } = useContext(MainContext);
    const { handleModalAnim } = useContext(CarsViewContext);
    const openCharge = useContext(OpenChargeContext);
    const { dcThresholdKw, edits } = useChargesHistory();
    const costs = useContext(ChargeCostsContext);
    const { charge: cardLayout } = useChargesLayout();
    const isDC = charge.isDCCharge(dcThresholdKw);

    const getBackgroundColour = () => {
        if (appPreferences.highlightDCCharges && isDC) {
            return isDarkMode ? 'rgba(0,142,255,0.22)' : 'rgba(0,142,255,0.1)';
        }
        return colours.card;
    }

    const [shouldOpenSubChargesModal, setShouldOpenSubChargesModal] = useState(false);
    const openSubCharges = () => {
        handleModalAnim(true);
        setShouldOpenSubChargesModal(true);
    };

    // une charge fusionnée n'a pas de détail à elle : la toucher affiche ses sous-charges, qui ont chacune le leur
    const onPressCard = charge.getIsAMergeCharge()
        ? openSubCharges
        : openCharge && (() => {
            onBeforeOpen?.();
            openCharge(charge);
        });
    const CardContainer = onPressCard ? TouchableOpacity : View;

    const startLevel = charge.getStartPercentage();
    const endLevel = charge.getEndPercentage();
    const hasCost = costs !== null && costs.costOf(charge) !== null;
    const rows = chargeCardRows(visibleItems(cardLayout, availableItems(charge, hasCost)));

    return (
        // toute la carte ouvre le détail de la charge (les boutons qu'elle contient gardent leur action)
        <CardContainer
            testID={'ChargeCard'}
            onPress={onPressCard ?? undefined}
            style={[styles.card, { backgroundColor: getBackgroundColour() }]}
        >
            {charge.getIsAMergeCharge() && (
                <BottomSheet
                    testID="mergeViewBottomSheet"
                    onClose={() => {
                        setShouldOpenSubChargesModal(false);
                        handleModalAnim(false);
                    }}
                    visible={shouldOpenSubChargesModal}
                    title={languageHandler.getTranslation('mergeCharges')}
                >
                    {/* espace entre les sous-charges : les cartes ont le même fond, elles se collaient */}
                    <ScrollView contentContainerStyle={styles.subCharges}>
                        {charge.getSubCharges().map((subCharge) => (
                            <ChargeCard
                                key={subCharge.getStartDate().toISOString()}
                                charge={subCharge}
                                onBeforeOpen={() => {
                                    setShouldOpenSubChargesModal(false);
                                    handleModalAnim(false);
                                }}
                            />
                        ))}
                    </ScrollView>
                </BottomSheet>
            )}
            <View style={styles.row}>
                {cardLayout.showRing && <ChargeLevelRing size={62} startLevel={startLevel} endLevel={endLevel} isV2G={charge.isV2G} />}
                <View style={styles.details}>
                    {rows.map(row => {
                        switch (row.kind) {
                            case 'period':
                                return (
                                    <View key="period" style={styles.inlineItem}>
                                        <Text testID={'chargePeriod'} style={[styles.caption, { color: colours.secondaryText }]}>
                                            {formatChargePeriod(charge.getStartDate(), charge.getEndDate())}
                                        </Text>
                                        {/* corrigée à la main (pour une charge fusionnée : une de ses sous-charges) */}
                                        {edits.isEdited(charge) && <Icon testID={'editedChargeIcon'} name="edit-note" size={14} color={colours.text} />}
                                    </View>
                                );
                            case 'levels':
                                return (
                                    <View key="levels" style={styles.levelsRow}>
                                        {/* prise Type 2 en AC, CCS2 en DC */}
                                        <View testID={'chargeCurrentType'} accessible={true} accessibilityLabel={isDC ? 'DC' : 'AC'}>
                                            <CommunityIcon name={isDC ? 'ev-plug-ccs2' : 'ev-plug-type2'} size={18} color={colours.text} />
                                        </View>
                                        <Text testID={'chargeStartLevelText'} style={[styles.levelText, { color: colours.text }]}>{startLevel}%</Text>
                                        <Icon name="arrow-forward" size={17} color={colours.secondaryText} />
                                        <Text testID={'endPercentage'} style={[styles.levelText, styles.endLevel, { color: colours.text }]}>{endLevel}%</Text>
                                    </View>
                                );
                            case 'stats':
                                return <ChargeStatsRow key={'stats' + row.items.join('-')} charge={charge} items={row.items} />;
                            case 'info':
                                return <ChargeInfoRow key={'info' + row.items.join('-')} charge={charge} items={row.items} />;
                        }
                    })}

                    {charge.getIsAMergeCharge() && (
                        <TouchableOpacity
                            testID="mergeChargeDetailsButton"
                            style={styles.inlineItem}
                            hitSlop={8}
                            onPress={openSubCharges}
                        >
                            <Icon testID={'mergeChargeIcon'} name="merge" size={13} color={colours.text} />
                            <Text testID={'mergeChargeCount'} style={[styles.caption, { color: colours.secondaryText }]}>{charge.getSubCharges().length}</Text>
                            <Text style={[styles.caption, { color: colours.secondaryText }]}>{languageHandler.getTranslation('mergedChargesLabel')}</Text>
                            <Icon name="arrow-forward-ios" size={11} color={colours.text} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </CardContainer>
    );
}

const styles = StyleSheet.create({
    card: {
        paddingVertical: 14,
        paddingHorizontal: 8,
        marginHorizontal: 8,
        marginVertical: 4,
        borderRadius: 16,
    },
    subCharges: {
        paddingBottom: 20,
        gap: 10,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 13,
    },
    details: {
        flex: 1,
        gap: 6,
    },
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
        height: 16,
        justifyContent: 'flex-end',
    },
    statText: {
        fontSize: 11,
    },
    statSeparator: {
        width: 1,
        height: 18,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoItem: {
        flex: 1,
        justifyContent: 'center',
    },
    inlineItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
});

export default memo(ChargeCard);
