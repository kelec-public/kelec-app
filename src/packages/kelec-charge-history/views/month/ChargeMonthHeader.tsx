import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { useContext, useEffect, useMemo, useRef } from "react";
import { useTheme } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../../screen/Common/CustomText";
import { formatNumberWithLeadingZero } from "../../../../lib/graphics/utils";
import MainContext from "../../../../lib/Contexts/MainContext";
import { fontFamilyLight, fontWeightLight } from "../../../kelec-model/lib/fonts";
import { ChargeMonth } from "../../models/ChargeMonth";
import { sumCosts } from "../../services/chargeCost";
import ChargeCostsContext from "../../controllers/ChargeCostsContext";
import { useHistoryColours } from "../historyColours";

/** Clés de traduction des mois, indexées par numéro de mois (0-11). */
const MONTH_KEYS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août",
    "Septembre", "Octobre", "Novembre", "Décembre"];

const STAT_ICON_SIZE = 12;
const COUNT_LINE_HEIGHT = 14;
/** Durée de la rotation du chevron, alignée sur l'animation d'ouverture du mois. */
export const MONTH_TOGGLE_DURATION = 250;

type Props = {
    readonly month: ChargeMonth;
    readonly expanded: boolean;
    readonly onToggle: () => void;
}

/**
 * En-tête d'un mois : mois, nombre de charges, totaux (énergie, durée, coût s'il y a des tarifs) et chevron.
 * Tout l'en-tête replie ou déplie le mois.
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
    const statTextStyle = [styles.statText, { color: colours.text }];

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

    return (
        <Pressable testID="chargeIndexArrow" onPress={onToggle} style={styles.container}>
            <View style={styles.titleColumn}>
                <Text style={[styles.title, { color: colours.text }]} testID="chargeIndexTitle">
                    {languageHandler.getTranslation(MONTH_KEYS[month.monthNumber]) + " " + month.year}
                </Text>
                {/* nombre de charges du mois ; l'éclair est centré sur la hauteur de ligne du texte */}
                <View style={styles.countRow}>
                    <Text style={[styles.count, { color: colours.text }]} testID="chargeIndexCount">{month.charges.length}</Text>
                    <Icon name="bolt" size={COUNT_LINE_HEIGHT} color={theme.colors.chargeAdded} style={styles.countIcon} />
                </View>
            </View>

            <View style={styles.stat}>
                <Icon name="battery-3-bar" size={STAT_ICON_SIZE} color={colours.text} />
                <Text style={statTextStyle} testID="chargeIndexEnergyRecovered">{month.totalEnergyRecovered} kWh</Text>
            </View>
            <View style={styles.stat}>
                <Icon name="schedule" size={STAT_ICON_SIZE} color={colours.text} />
                <Text style={statTextStyle} testID="chargeIndexTimeCharged">
                    {month.totalTimeCharged[0]}{'h '}{formatNumberWithLeadingZero(month.totalTimeCharged[1])}{'min'}
                </Text>
            </View>
            {costs && totalCost !== null && (
                <View style={styles.stat}>
                    <Icon name="payments" size={STAT_ICON_SIZE} color={colours.text} />
                    <Text style={statTextStyle} testID="chargeIndexCost">{' '}{costs.format(totalCost)}</Text>
                </View>
            )}

            {/* chevron vers la droite : mois replié ; vers le bas : mois déplié */}
            <Animated.View style={{ transform: [{ rotate }] }}>
                <Icon name="arrow-forward-ios" size={20} color={colours.text} />
            </Animated.View>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 17,
        paddingVertical: 11,
    },
    titleColumn: {
        flex: 1,
        gap: 5,
    },
    title: {
        fontSize: 14,
        fontFamily: fontFamilyLight,
        fontWeight: fontWeightLight,
        textTransform: 'uppercase',
    },
    countRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        height: COUNT_LINE_HEIGHT,
    },
    count: {
        fontSize: 12,
        lineHeight: COUNT_LINE_HEIGHT,
        includeFontPadding: false,
    },
    countIcon: {
        lineHeight: COUNT_LINE_HEIGHT,
    },
    stat: {
        alignItems: 'center',
        gap: 2,
    },
    statText: {
        fontSize: 10,
    },
});

export default ChargeMonthHeader;
