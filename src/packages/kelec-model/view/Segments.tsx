import { Pressable, StyleSheet, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { spacerS } from "./Spacers";
import { surfaces, useSurfaceColours } from "./surfaces";

export type SegmentOption<T extends string> = {
    readonly value: T;
    /** Libellé déjà traduit. */
    readonly label: string;
    /** Par défaut `<testID><value>`. */
    readonly testID?: string;
    /** Part de la largeur (1 par défaut) : plus pour un libellé plus long que les autres. */
    readonly flex?: number;
};

type Props<T extends string> = {
    /** Préfixe du testID de chaque option. */
    readonly testID?: string;
    readonly options: readonly SegmentOption<T>[];
    /** `null` : aucune option choisie (ex. une carte qui n'est plus un modèle). */
    readonly value: T | null;
    readonly onChange: (value: T) => void;
};

/**
 * Sélecteur du design system : les options se partagent la largeur, celle choisie est en relief.
 * À poser sur une carte : son fond se confond avec celui de l'écran.
 */
function Segments<T extends string>({ testID = '', options, value, onChange }: Props<T>): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <View style={[surfaces.segments, { backgroundColor: colours.surface }]}>
            {options.map(option => {
                const selected = option.value === value;
                return (
                    <Pressable
                        key={option.value}
                        testID={option.testID ?? testID + option.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => onChange(option.value)}
                        style={[
                            surfaces.segment,
                            styles.segment,
                            option.flex !== undefined && { flex: option.flex },
                            selected && [surfaces.selected, { backgroundColor: colours.selected }],
                        ]}
                    >
                        <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={[styles.label, { color: selected ? colours.text : colours.secondaryText }]}
                        >
                            {option.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    segment: {
        paddingHorizontal: spacerS,
    },
    label: {
        textAlign: 'center',
        fontSize: 13,
    },
});

export default Segments;
