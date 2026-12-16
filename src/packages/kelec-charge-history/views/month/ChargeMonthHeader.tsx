import { surfaces } from "../../../kelec-model/view/surfaces";
import { Animated, Easing, LayoutChangeEvent, Pressable, StyleSheet, View } from "react-native";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../../screen/Common/CustomText";
import { formatNumberWithLeadingZero } from "../../../../lib/graphics/utils";
import MainContext from "../../../../lib/Contexts/MainContext";
import { ChargeMonth } from "../../models/ChargeMonth";
import { sumCosts } from "../../services/chargeCost";
import ChargeCostsContext from "../../controllers/ChargeCostsContext";
import { useHistoryColours } from "../historyColours";
import { useCardScale, useScaledStyles } from "../cardScale";
import { useChargesLayout } from "../../controllers/ChargesLayoutContext";
import { visibleItems } from "../../services/itemsLayout";

/** Clés de traduction des mois, indexées par numéro de mois (0-11). */
const MONTH_KEYS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août",
    "Septembre", "Octobre", "Novembre", "Décembre"];

const STAT_ICON_SIZE = 12;
const COUNT_ICON_SIZE = 14;
const CONTENT_GAP = 12;
/** Durée de la rotation du chevron, alignée sur l'animation d'ouverture du mois. */
export const MONTH_TOGGLE_DURATION = 250;

type Props = {
    readonly month: ChargeMonth;
    readonly expanded: boolean;
    readonly onToggle: () => void;
}

/**
 * En-tête d'un mois : mois, nombre de charges, totaux (énergie, durée, coût s'il y a des tarifs) et chevron.
 * Tout l'en-tête replie ou déplie le mois. Totaux et nombre de charges : ceux choisis dans la personnalisation, dans son ordre.
 */
function ChargeMonthHeader({ month, expanded, onToggle }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);

    const costs = useContext(ChargeCostsContext);
    const totalCost = useMemo(
        () => costs && sumCosts(month.charges.map(costs.costOf)),
        [costs, month],
    );
    const { scale: textScale, size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);
    const statTextStyle = [scaledStyles.statText, { color: colours.text }];
    const { monthHeader } = useChargesLayout();
    // le coût n'existe qu'avec des tarifs
    const stats = visibleItems(monthHeader).filter(id => id !== 'cost' || (costs && totalCost !== null));

    // 0 : replié (chevron vers la droite), 1 : déplié (chevron vers le bas)
    const rotation = useRef(new Animated.Value(expanded ? 1 : 0)).current;
    useEffect(() => {
        Animated.timing(rotation, {
            toValue: expanded ? 1 : 0,
            duration: MONTH_TOGGLE_DURATION,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
        }).start();
    }, [expanded, rotation]);
    const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });

    // Titre et totaux côte à côte s'ils tiennent, sinon (grande police) les totaux passent sous le titre.
    // Largeurs mesurées : la place, le titre sur une ligne (copie invisible) et les totaux ; aucune ne dépend de la disposition.
    const [widths, setWidths] = useState({ content: 0, title: 0, stats: 0 });
    const measure = (key: keyof typeof widths) => (event: LayoutChangeEvent) => {
        const width = event.nativeEvent.layout.width;
        setWidths(current => current[key] === width ? current : { ...current, [key]: width });
    };
    const stacked = stats.length > 0 && widths.content > 0 && widths.title > 0 && widths.stats > 0
        && widths.title + CONTENT_GAP + widths.stats > widths.content;
    const title = languageHandler.getTranslation(MONTH_KEYS[month.monthNumber]) + " " + month.year;
    const titleStyle = [surfaces.sectionTitle, { fontSize: surfaces.sectionTitle.fontSize * textScale, color: colours.text }];

    return (
        <Pressable testID="chargeIndexArrow" onPress={onToggle} style={styles.container}>
            <View testID="chargeIndexContent" style={[styles.content, stacked && styles.contentStacked]} onLayout={measure('content')}>
                {/* copie invisible du titre, sur une ligne : sa largeur sans être écrasé */}
                <View
                    testID="chargeIndexTitleMeasure"
                    style={styles.titleMeasure}
                    onLayout={measure('title')}
                    pointerEvents="none"
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                >
                    <Text style={titleStyle} numberOfLines={1}>{title}</Text>
                </View>
                <View style={stacked ? styles.titleStacked : styles.titleColumn}>
                    <Text style={titleStyle} testID="chargeIndexTitle">{title}</Text>
                    {/* nombre de charges du mois ; l'éclair est centré sur le texte */}
                    {monthHeader.showCount && (
                        <View style={styles.countRow}>
                            <Text style={[scaledStyles.count, { color: colours.text }]} testID="chargeIndexCount">{month.charges.length}</Text>
                            <Icon name="bolt" size={scaled(COUNT_ICON_SIZE)} color={theme.colors.chargeAdded} />
                        </View>
                    )}
                </View>

                {stats.length > 0 && (
                    <View testID="chargeIndexStats" style={[styles.stats, stacked && styles.statsStacked]} onLayout={measure('stats')}>
                        {stats.map(id => {
                            switch (id) {
                                case 'energy':
                                    return (
                                        <View key={id} style={styles.stat}>
                                            <Icon name="battery-3-bar" size={scaled(STAT_ICON_SIZE)} color={colours.secondaryText} />
                                            <Text style={statTextStyle} testID="chargeIndexEnergyRecovered">{month.totalEnergyRecovered} kWh</Text>
                                        </View>
                                    );
                                case 'time':
                                    return (
                                        <View key={id} style={styles.stat}>
                                            <Icon name="schedule" size={scaled(STAT_ICON_SIZE)} color={colours.secondaryText} />
                                            <Text style={statTextStyle} testID="chargeIndexTimeCharged">
                                                {month.totalTimeCharged[0]}{'h '}{formatNumberWithLeadingZero(month.totalTimeCharged[1])}{'min'}
                                            </Text>
                                        </View>
                                    );
                                case 'cost':
                                    return costs && totalCost !== null && (
                                        <View key={id} style={styles.stat}>
                                            <Icon name="payments" size={scaled(STAT_ICON_SIZE)} color={colours.secondaryText} />
                                            <Text style={statTextStyle} testID="chargeIndexCost">{' '}{costs.format(totalCost)}</Text>
                                        </View>
                                    );
                            }
                        })}
                    </View>
                )}
            </View>

            {/* chevron vers la droite : mois replié ; vers le bas : mois déplié */}
            <Animated.View style={{ transform: [{ rotate }] }}>
                <Icon name="arrow-forward-ios" size={scaled(15)} color={colours.secondaryText} />
            </Animated.View>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
    },
    content: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: CONTENT_GAP,
    },
    // grande police : totaux sous le titre
    contentStacked: {
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 8,
    },
    titleMeasure: {
        position: 'absolute',
        top: 0,
        left: 0,
        opacity: 0,
    },
    titleColumn: {
        flex: 1,
        gap: 5,
    },
    titleStacked: {
        alignSelf: 'stretch',
        gap: 5,
    },
    // largeur de leur contenu (mesurée), à côté du titre ou dessous
    stats: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    statsStacked: {
        flexWrap: 'wrap',
    },
    // pas de hauteur fixe : le nombre grossit avec la police (une hauteur de ligne fixe le coupait)
    countRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    count: {
        fontSize: 12,
        includeFontPadding: false,
    },
    stat: {
        alignItems: 'center',
        gap: 2,
    },
    statText: {
        fontSize: 11,
    },
});

export default ChargeMonthHeader;
