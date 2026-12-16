import { ScrollView, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import { memo, useContext, useState } from "react";
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../screen/Common/CustomText";
import Charge from "../models/Charge";
import MainContext from "../../../lib/Contexts/MainContext";
import CarsViewContext from "../../../lib/Contexts/CarsViewContext";
import BottomSheet from "../../../screen/Common/bottomSheet/BottomSheet";
import ChargeCostsContext from "../controllers/ChargeCostsContext";
import OpenChargeContext from "../controllers/OpenChargeContext";
import { useChargesHistory } from "../controllers/ChargesHistoryProvider";
import ChargeLevelRing from "./ChargeLevelRing";
import { useHistoryColours } from "./historyColours";
import { useCardScale, useScaledStyles } from "./cardScale";
import { useChargesLayout } from "../controllers/ChargesLayoutContext";
import { ChargeBlockId } from "../models/ChargesHistoryLayout";
import { CardRow, cardBlocks, cardRows, showsRing } from "../services/chargeCardGrid";
import { LargeBlock, MediumBlocksRow, SmallBlocksRow } from "./card/ChargeCardBlocks";

type ChargeCardProps = {
    readonly charge: Charge;
    /** Avant d'ouvrir le détail de la charge (ex. fermer la feuille des sous-charges). */
    readonly onBeforeOpen?: () => void;
}

/**
 * Blocs que cette charge peut afficher : pas d'énergie ni de puissance pour une session V2G (ni d'éléments V2G pour une charge),
 * coût et kilométrage s'ils sont connus.
 */
function availableBlocks(charge: Charge, hasCost: boolean): ChargeBlockId[] {
    const blocks: ChargeBlockId[] = ['gauge', 'period', 'levels', 'length', 'levelDelta'];
    if (charge.isV2G) blocks.push('v2gCharged', 'v2gDischarged', 'v2gBalance');
    else blocks.push('energy', 'power');
    if (hasCost) blocks.push('cost');
    if (charge.getMileageAtStart() !== undefined) blocks.push('mileage');
    return blocks;
}

/** Une ligne de blocs de la carte : petits (ligne de stats), moyens (deux au plus) ou un grand. */
export function ChargeCardRowView({ charge, row }: { readonly charge: Charge; readonly row: CardRow }): React.JSX.Element {
    if (row.size === 'small') return <SmallBlocksRow charge={charge} ids={row.ids} />;
    if (row.size === 'medium') return <MediumBlocksRow charge={charge} ids={row.ids} />;
    return <LargeBlock charge={charge} id={row.ids[0]} />;
}

/**
 * Une charge de l'historique : anneau de niveau à gauche ; à droite la période, la prise (AC / DC) et les niveaux,
 * les stats (durée, énergie, %, puissance moyenne ; pour une session V2G : énergie chargée, rendue à la maison et bilan),
 * le coût et le kilométrage, puis le détail d'une charge fusionnée.
 * Blocs, tailles et jauge (anneau ou barre) : ceux de la personnalisation (`cardRows`).
 */
function ChargeCard({ charge, onBeforeOpen }: ChargeCardProps): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colours = useHistoryColours();

    const { appPreferences, languageHandler } = useContext(MainContext);
    const { handleModalAnim } = useContext(CarsViewContext);
    const openCharge = useContext(OpenChargeContext);
    const { dcThresholdKw } = useChargesHistory();
    const costs = useContext(ChargeCostsContext);
    const { charge: cardLayout } = useChargesLayout();
    const { size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);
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
    const rows = cardRows(cardBlocks(cardLayout, availableBlocks(charge, hasCost)));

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
                {/* l'anneau, centré sur la hauteur des blocs */}
                {showsRing(cardLayout) && (
                    <View style={styles.ring}>
                        <ChargeLevelRing size={scaled(62)} startLevel={startLevel} endLevel={endLevel} isV2G={charge.isV2G} />
                    </View>
                )}
                <View style={styles.details}>
                    {rows.map(row => <ChargeCardRowView key={row.size + row.ids.join('-')} charge={charge} row={row} />)}

                    {charge.getIsAMergeCharge() && (
                        <TouchableOpacity
                            testID="mergeChargeDetailsButton"
                            style={styles.inlineItem}
                            hitSlop={8}
                            onPress={openSubCharges}
                        >
                            <Icon testID={'mergeChargeIcon'} name="merge" size={scaled(13)} color={colours.text} />
                            <Text testID={'mergeChargeCount'} style={[scaledStyles.caption, { color: colours.secondaryText }]}>{charge.getSubCharges().length}</Text>
                            <Text style={[scaledStyles.caption, { color: colours.secondaryText }]}>{languageHandler.getTranslation('mergedChargesLabel')}</Text>
                            <Icon name="arrow-forward-ios" size={scaled(11)} color={colours.text} />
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
    ring: {
        alignSelf: 'center',
    },
    details: {
        flex: 1,
        gap: 6,
    },
    caption: {
        flexShrink: 1,
        fontSize: 12,
    },
    inlineItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
});

export default memo(ChargeCard);
