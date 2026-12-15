import { surfaces } from "../../../kelec-model/view/surfaces";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Text from "../../../../screen/Common/CustomText";
import { PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle3, textBody } from "../../../kelec-model/view/Titles";
import { useHistoryColours } from "../historyColours";
import DetailIcon from "./DetailIcon";

type Props = {
    readonly icon: string;
    readonly iconColour: string;
    /** Libellés déjà traduits. */
    readonly label: string;
    readonly caption?: string;
    /** Prix de cette source, déjà mis en forme (à droite). */
    readonly price?: string;
    readonly priceTestID?: string;
    readonly selected: boolean;
    readonly onSelect: () => void;
    readonly testID: string;
    /** Détail de la source, affiché sous la ligne quand elle est choisie. */
    readonly children?: React.ReactNode;
};

const RADIO = 20;

/** Une source de prix au choix (tarif de la maison, prix payé…) : ligne avec bouton radio, et son détail une fois choisie. */
function PriceSourceOption({ icon, iconColour, label, caption, price, priceTestID, selected, onSelect, testID, children }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View style={[styles.option, { borderColor: selected ? PRIMARY_COLOUR : colours.border }]}>
            <TouchableOpacity
                testID={testID}
                onPress={onSelect}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={styles.row}
            >
                <DetailIcon icon={icon} colour={iconColour} />
                <View style={styles.texts}>
                    <Text style={[textBody, { color: colours.text }]}>{label}</Text>
                    {!!caption && <Text style={[subTitle3, { color: colours.secondaryText }]}>{caption}</Text>}
                </View>
                {!!price && <Text testID={priceTestID} style={[textBody, { color: colours.text }]}>{price}</Text>}
                <View style={[styles.radio, { borderColor: selected ? PRIMARY_COLOUR : colours.border }]}>
                    {selected && <View style={styles.radioDot} />}
                </View>
            </TouchableOpacity>
            {selected && children && <View style={styles.details}>{children}</View>}
        </View>
    );
}

const styles = StyleSheet.create({
    option: {
        borderWidth: 1,
        ...surfaces.inset,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
        padding: spacerM,
    },
    texts: {
        flex: 1,
        gap: 2,
    },
    radio: {
        width: RADIO,
        height: RADIO,
        borderRadius: RADIO / 2,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioDot: {
        width: RADIO / 2,
        height: RADIO / 2,
        borderRadius: RADIO / 4,
        backgroundColor: PRIMARY_COLOUR,
    },
    details: {
        gap: spacerS * 2,
        paddingHorizontal: spacerM,
        paddingBottom: spacerM,
    },
});

export default PriceSourceOption;
