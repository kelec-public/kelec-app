import { useContext } from "react";
import { Alert, StyleSheet, TouchableOpacity, View } from "react-native";
import { useTheme } from '@react-navigation/native';
import Icon from "react-native-vector-icons/MaterialIcons";
import MainContext from "../../../../lib/Contexts/MainContext";
import { formatNumberWithSpaces, getDistance } from "../../../../lib/graphics/utils";
import Text from "../../../../screen/Common/CustomText";
import { BLUE_ONE, ORANGE_ONE, RED_COLOUR } from "../../../kelec-model/lib/colours";
import { spacerM } from "../../../kelec-model/view/Spacers";
import { subTitle3, title2 } from "../../../kelec-model/view/Titles";
import Charge from "../../models/Charge";
import { useHistoryColours } from "../historyColours";
import DetailCard from "./DetailCard";
import DetailIcon from "./DetailIcon";

type Stat = {
    readonly icon: string;
    readonly colour: string;
    readonly value: string;
    readonly label: string;
    readonly testID: string;
    /** Bouton d'information à côté de la valeur (kilométrage approximatif). */
    readonly warning?: () => void;
};

function StatTile({ stat }: { readonly stat: Stat }): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <DetailCard style={styles.tile}>
            <DetailIcon icon={stat.icon} colour={stat.colour} />
            <View style={styles.valueRow}>
                <Text testID={stat.testID} style={[title2, styles.value, { color: colours.text }]} numberOfLines={1} adjustsFontSizeToFit>
                    {stat.value}
                </Text>
                {stat.warning && (
                    <TouchableOpacity testID="inaccurateMileageButton" hitSlop={10} onPress={stat.warning}>
                        <Icon name="warning" size={16} color={RED_COLOUR} />
                    </TouchableOpacity>
                )}
            </View>
            <Text style={[subTitle3, { color: colours.secondaryText }]}>{stat.label}</Text>
        </DetailCard>
    );
}

/**
 * Chiffres d'une charge, deux par ligne : durée, énergie, puissance moyenne, kilométrage au départ (s'il est connu).
 * Session V2G : durée, énergie chargée, rendue à la maison et bilan.
 */
function ChargeDetailStats({ charge }: { readonly charge: Charge }): React.JSX.Element {
    const theme = useTheme();
    const { appPreferences, languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const kwh = (value: number, sign = '') => `${sign}${value.toFixed(2)} kWh`;

    const duration: Stat = {
        icon: 'schedule', colour: BLUE_ONE, value: charge.getChargeLength(), label: t("summaryTime"), testID: 'chargeDetailDuration',
    };
    const stats: Stat[] = charge.isV2G
        ? [
            duration,
            {
                icon: 'battery-charging-full', colour: theme.colors.chargeAdded, value: kwh(charge.getV2GEnergyCharged(), '+'),
                label: t("summaryEnergy"), testID: 'chargeDetailV2GCharged',
            },
            {
                icon: 'house', colour: theme.colors.chargeV2G, value: kwh(charge.getV2GEnergyDischarged(), '-'),
                label: t("v2gEnergyReturned"), testID: 'chargeDetailV2GDischarged',
            },
            {
                icon: 'electric-car', colour: theme.colors.chargeStart,
                value: kwh(charge.getEnergyRecovered(), charge.getEnergyRecovered() >= 0 ? '+' : ''),
                label: t("v2gBalance"), testID: 'chargeDetailV2GBalance',
            },
        ]
        : [
            duration,
            {
                icon: 'battery-charging-full', colour: theme.colors.chargeAdded, value: kwh(charge.getEnergyRecovered()),
                label: t("summaryEnergy"), testID: 'chargeDetailEnergy',
            },
            {
                icon: 'bolt', colour: ORANGE_ONE, value: `${charge.getAverageChargeSpeed().toFixed(2)} kW`,
                label: t("averagePowerLabel"), testID: 'chargeDetailPower',
            },
        ];

    const mileage = charge.getMileageAtStart();
    if (mileage !== undefined) {
        stats.push({
            icon: 'speed', colour: theme.colors.chargeStart,
            value: `${formatNumberWithSpaces(getDistance(mileage, appPreferences))} ${appPreferences.distanceUnits}`,
            label: t("mileageAtChargeStart"), testID: 'chargeDetailMileage',
            warning: charge.getIsInaccurateMileage()
                ? () => Alert.alert(t('inaccurate_mileage'), t('inaccurate_mileage_alert'))
                : undefined,
        });
    }

    return (
        <View style={styles.grid}>
            {stats.map(stat => <StatTile key={stat.testID} stat={stat} />)}
        </View>
    );
}

const styles = StyleSheet.create({
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacerM,
    },
    tile: {
        // deux tuiles par ligne ; une tuile seule sur la dernière ligne garde la même largeur
        flexBasis: '45%',
        flexGrow: 1,
        maxWidth: '50%',
        gap: 6,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 4,
    },
    value: {
        flexShrink: 1,
    },
});

export default ChargeDetailStats;
