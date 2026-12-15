import { surfaces } from "../../kelec-model/view/surfaces";
import { useContext } from "react";
import { StyleSheet, useColorScheme, View } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import KelecCard from "../../kelec-model/view/Card";
import { NEUTRAL_100, NEUTRAL_300, NEUTRAL_450, PRIMARY_COLOUR, SECONDARY_COLOUR } from "../../kelec-model/lib/colours";
import { fontFamilyBold, fontWeightBold } from "../../kelec-model/lib/fonts";
import { spacerL, spacerM } from "../../kelec-model/view/Spacers";
import { subTitle3 } from "../../kelec-model/view/Titles";
import { CommonStyles } from "../../kelec-model/view/Styles";
import { formatChargingLimitUpdate } from "../models/carTypeForm";

type Props = {
    chargingLimit: number;
    /** Dernière mise à jour de la limite par la voiture ; rien n'est affiché si absente. */
    lastUpdate?: Date;
};

/** Limite de charge lue dans la voiture : affichée comme une information (pas de slider, elle ne se modifie pas ici). */
const LockedChargeLimit = ({ chargingLimit, lastUpdate }: Props) => {
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const isDarkMode = useColorScheme() === 'dark';

    return (
        <View style={styles.section}>
            <Text style={surfaces.sectionTitle}>{t("chargingLimitSetInTheCar")}</Text>
            <KelecCard variant="surface">
                <View testID="chargingLimitLocked" style={[CommonStyles.container, styles.content]}>
                    <View style={styles.row}>
                        <Text testID="chargingLimitLockedValue" style={styles.value}>
                            {chargingLimit}
                            <Text style={styles.unit}>%</Text>
                        </Text>
                        <View style={styles.pill}>
                            <Text testID="chargingLimitReadFromTheCar" style={styles.pillText}>
                                {t("chargingLimitReadFromTheCar")}
                            </Text>
                        </View>
                    </View>
                    <View style={[styles.track, { backgroundColor: isDarkMode ? NEUTRAL_450 : NEUTRAL_100 }]}>
                        <View style={[styles.fill, { width: `${chargingLimit}%` }]} />
                    </View>
                    {lastUpdate && (
                        <Text testID="chargingLimitLastUpdate" style={[subTitle3, styles.caption]}>
                            {formatChargingLimitUpdate(lastUpdate, new Date(), t)}
                        </Text>
                    )}
                </View>
            </KelecCard>
        </View>
    );
};

const styles = StyleSheet.create({
    section: {
        gap: spacerM,
    },
    content: {
        paddingVertical: spacerL,
        gap: spacerM,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacerM,
    },
    value: {
        fontSize: 34,
        // la police NouvelR a une hauteur de ligne naturelle très haute : sans ça, un grand vide apparaît au-dessus du chiffre
        lineHeight: 38,
        includeFontPadding: false,
        fontFamily: fontFamilyBold,
        fontWeight: fontWeightBold,
    },
    unit: {
        fontSize: 18,
        color: NEUTRAL_300,
    },
    pill: {
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: spacerM,
        ...surfaces.pill,
        backgroundColor: 'rgba(99, 210, 163, 0.15)',
    },
    pillText: {
        flexShrink: 1,
        fontSize: 13,
        fontFamily: fontFamilyBold,
        fontWeight: fontWeightBold,
        color: SECONDARY_COLOUR,
    },
    track: {
        height: 6,
        borderRadius: 3,
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        borderRadius: 3,
        backgroundColor: PRIMARY_COLOUR,
    },
    caption: {
        color: NEUTRAL_300,
    },
});

export default LockedChargeLimit;
