import { StyleSheet, TouchableOpacity, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { spacerS } from "../../kelec-model/view/Spacers";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";

export type PillChoice<T> = {
    readonly value: T;
    /** Libellé déjà traduit. */
    readonly label: string;
    readonly testID: string;
};

type Props<T> = {
    readonly choices: PillChoice<T>[];
    readonly selected: T;
    readonly onSelect: (value: T) => void;
};

/** Choix d'une valeur parmi deux ou trois (type de tarif) : sélecteur du design system, les options se partagent la largeur. */
function ChoicePills<T>({ choices, selected, onSelect }: Props<T>): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <View style={[surfaces.segments, { backgroundColor: colours.surface }]}>
            {choices.map(choice => {
                const isSelected = choice.value === selected;
                return (
                    <TouchableOpacity
                        key={choice.testID}
                        testID={choice.testID}
                        onPress={() => onSelect(choice.value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        style={[surfaces.segment, styles.segment, isSelected && [surfaces.selected, { backgroundColor: colours.selected }]]}
                    >
                        <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={{ color: isSelected ? colours.text : colours.secondaryText }}
                        >
                            {choice.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    segment: {
        paddingHorizontal: spacerS,
    },
});

export default ChoicePills;
