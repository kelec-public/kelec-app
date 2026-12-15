import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { spacerL } from "../../kelec-model/view/Spacers";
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

/**
 * Choix d'une valeur parmi quelques-unes (devise, type de tarif) : sélecteur du design system.
 * Les options se partagent la largeur, et la ligne défile si elle déborde (nombreuses devises, grande police).
 */
function ChoicePills<T>({ choices, selected, onSelect }: Props<T>): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <View style={[styles.track, { backgroundColor: colours.surface }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {choices.map(choice => {
                    const isSelected = choice.value === selected;
                    return (
                        <TouchableOpacity
                            key={choice.testID}
                            testID={choice.testID}
                            onPress={() => onSelect(choice.value)}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            style={[
                                surfaces.segment,
                                styles.segment,
                                isSelected && [surfaces.selected, { backgroundColor: colours.selected }],
                            ]}
                        >
                            <Text style={{ color: isSelected ? colours.text : colours.secondaryText }}>{choice.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    track: {
        borderRadius: surfaces.segments.borderRadius,
        overflow: 'hidden',
    },
    row: {
        flexGrow: 1,
        padding: surfaces.segments.padding,
    },
    segment: {
        // largeur du libellé au minimum : la ligne défile plutôt que de couper le texte
        flexShrink: 0,
        flexBasis: 'auto',
        paddingHorizontal: spacerL,
    },
});

export default ChoicePills;
