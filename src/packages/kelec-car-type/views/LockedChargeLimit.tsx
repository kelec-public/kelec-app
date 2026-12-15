import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import KelecCard from "../../kelec-model/view/Card";
import { PRIMARY_COLOUR, SECONDARY_COLOUR } from "../../kelec-model/lib/colours";
import { fontFamilyBold, fontWeightBold } from "../../kelec-model/lib/fonts";
import { spacerL, spacerM } from "../../kelec-model/view/Spacers";
import { subTitle, subTitle3 } from "../../kelec-model/view/Titles";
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
    const colours = useSurfaceColours();

    return (
        <View style={styles.section}>
            <Text style={[subTitle, { color: colours.text }]}>{t("chargingLimitSetInTheCar")}</Text>
            <KelecCard variant="surface">
                <View testID="chargingLimitLocked" style={[CommonStyles.container, styles.content]}>
                    <View style={styles.row}>
                        <Text testID="chargingLimitLockedValue" style={[styles.value, { color: colours.text }]}>
                            {chargingLimit}
                            <Text style={[styles.unit, { color: colours.secondaryText }]}>%</Text>
                        </Text>
                        <View style={styles.pill}>
                            <Text testID="chargingLimitReadFromTheCar" style={styles.pillText}>
                                {t("chargingLimitReadFromTheCar")}
                            </Text>
                        </View>
                    </View>
                    <View style={[styles.track, { backgroundColor: colours.surface }]}>
                        <View style={[styles.fill, { width: `${chargingLimit}%` }]} />
                    </View>
                    {lastUpdate && (
                        <Text testID="chargingLimitLastUpdate" style={[subTitle3, { color: colours.secondaryText }]}>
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
        ...surfaces.pill,
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        ...surfaces.pill,
        backgroundColor: PRIMARY_COLOUR,
    },
});

export default LockedChargeLimit;
