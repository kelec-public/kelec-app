import { StyleSheet, TextInput, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { spacerM } from "../../kelec-model/view/Spacers";
import { subTitle2, textBody } from "../../kelec-model/view/Titles";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import IconBox from "./IconBox";

type Props = {
    readonly icon: string;
    /** Couleur de l'icône, aussi utilisée (transparente) pour son fond. */
    readonly iconColour: string;
    /** Libellé déjà traduit. */
    readonly label: string;
    readonly value: string;
    readonly onChangeText: (text: string) => void;
    /** « €/kWh ». */
    readonly unit: string;
    readonly testID: string;
    /** Par défaut « 0,00 ». */
    readonly placeholder?: string;
};

/** Prix au kWh : icône, libellé, champ aligné à droite et unité. */
function PriceRow({ icon, iconColour, label, value, onChangeText, unit, testID, placeholder = "0,00" }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <View style={styles.row}>
            <IconBox icon={icon} colour={iconColour} />
            <Text style={[textBody, styles.label, { color: colours.text }]}>{label}</Text>
            <View style={[styles.input, { backgroundColor: colours.surface }]}>
                <TextInput
                    testID={testID}
                    placeholder={placeholder}
                    placeholderTextColor={colours.secondaryText}
                    value={value}
                    onChangeText={onChangeText}
                    keyboardType="decimal-pad"
                    style={[textBody, styles.inputText, { color: colours.text }]}
                />
                <Text style={[subTitle2, { color: colours.secondaryText }]}>{unit}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
    },
    label: {
        flex: 1,
        flexWrap: 'wrap',
    },
    input: {
        ...surfaces.inset,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: spacerM,
    },
    inputText: {
        // la hauteur suit la taille de la police
        minHeight: 40,
        minWidth: 60,
        textAlign: 'right',
    },
});

export default PriceRow;
