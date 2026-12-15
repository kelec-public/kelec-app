import { surfaces } from "../../../kelec-model/view/surfaces";
import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from '@react-navigation/native';
import CommunityIcon from "react-native-vector-icons/MaterialCommunityIcons";
import MainContext from "../../../../lib/Contexts/MainContext";
import Text from "../../../../screen/Common/CustomText";
import { spacerL, spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2, subTitle3, title1, title2 } from "../../../kelec-model/view/Titles";
import Charge from "../../models/Charge";
import { formatChargeDay, formatChargeHours } from "../../services/chargePeriod";
import ChargeLevelRing from "../ChargeLevelRing";
import { useHistoryColours } from "../historyColours";
import DetailCard from "./DetailCard";

type Props = {
    readonly charge: Charge;
    readonly isDC: boolean;
    /** Corrigée à la main : étiquette « Corrigée ». */
    readonly isEdited: boolean;
};

const RING_SIZE = 96;

/** Petite étiquette : prise (AC / DC), session V2G. */
function Tag({ label, colour, icon, testID }: { readonly label: string; readonly colour: string; readonly icon?: string; readonly testID?: string }): React.JSX.Element {
    return (
        <View testID={testID} style={[styles.tag, { backgroundColor: colour + '26' }]}>
            {icon && <CommunityIcon name={icon} size={14} color={colour} />}
            <Text style={[subTitle3, { color: colour }]}>{label}</Text>
        </View>
    );
}

/** Haut du détail d'une charge : anneau de niveau (avec le % ajouté), niveaux de début et de fin, jour et heures. */
function ChargeDetailHero({ charge, isDC, isEdited }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const language = languageHandler.getLanguage();

    const startLevel = charge.getStartPercentage();
    const endLevel = charge.getEndPercentage();
    const delta = endLevel - startLevel;
    const accent = charge.isV2G ? theme.colors.chargeV2G : theme.colors.chargeAdded;

    return (
        <DetailCard testID="chargeDetailHero">
            <View style={styles.row}>
                <View style={styles.ring}>
                    <ChargeLevelRing startLevel={startLevel} endLevel={endLevel} isV2G={charge.isV2G} size={RING_SIZE} />
                    <View style={styles.ringCenter} pointerEvents="none">
                        <Text testID="chargeDetailLevelDelta" style={[title2, { color: colours.text }]}>
                            {`${delta >= 0 ? '+' : ''}${delta}%`}
                        </Text>
                    </View>
                </View>
                <View style={styles.texts}>
                    <View style={styles.tags}>
                        <Tag
                            label={isDC ? 'DC' : 'AC'}
                            icon={isDC ? 'ev-plug-ccs2' : 'ev-plug-type2'}
                            colour={isDC ? theme.colors.chargeStart : accent}
                            testID="chargeDetailCurrentType"
                        />
                        {charge.isV2G && <Tag label="V2G" colour={theme.colors.chargeV2G} />}
                        {isEdited && <Tag testID="chargeDetailEditedTag" label={languageHandler.getTranslation("editedCharge")} icon="pencil" colour={colours.secondaryText} />}
                    </View>
                    <Text testID="chargeDetailLevels" style={[title1, { color: colours.text }]} numberOfLines={1} adjustsFontSizeToFit>
                        {`${startLevel}% → ${endLevel}%`}
                    </Text>
                </View>
            </View>
            <View style={[styles.when, { backgroundColor: colours.surface }]}>
                <Text testID="chargeDetailDay" style={[subTitle2, { color: colours.text }]}>{formatChargeDay(charge.getStartDate(), language)}</Text>
                <Text testID="chargeDetailHours" style={[subTitle2, { color: colours.secondaryText }]}>
                    {formatChargeHours(charge.getStartDate(), charge.getEndDate(), language)}
                </Text>
            </View>
        </DetailCard>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerL,
    },
    ring: {
        width: RING_SIZE,
        height: RING_SIZE,
    },
    ringCenter: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    texts: {
        flex: 1,
        gap: spacerS,
    },
    tags: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacerS,
    },
    tag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderRadius: 999,
        paddingVertical: 3,
        paddingHorizontal: spacerM,
    },
    when: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: spacerS,
        ...surfaces.inset,
        padding: spacerM,
    },
});

export default ChargeDetailHero;
