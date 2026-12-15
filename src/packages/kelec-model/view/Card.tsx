import { StyleSheet, TouchableOpacity, View } from "react-native";
import { spacerL, spacerM, spacerS } from "./Spacers";
import { NEUTRAL_200, PRIMARY_COLOUR } from "../lib/colours";
import { cardSpacing, surfaces, useSurfaceColours } from "./surfaces";

type Props = {
    variant?: 'outlined' | 'surface';
    isSelected?: boolean;
    onPress?: () => void;
    testID?: string;
    children?: React.ReactNode;
};

const KelecCard = (props: Props) => {
    const { isSelected, onPress, testID, children } = props;
    const colours = useSurfaceColours();
    const surface = props.variant === 'surface';
    const border = surface ? colours.border : NEUTRAL_200;
    const ViewComponent = onPress ? TouchableOpacity : View;
    return (
        <ViewComponent
            testID={testID}
            onPress={onPress}
            accessibilityRole={onPress ? 'radio' : undefined}
            accessibilityState={onPress ? { checked: !!isSelected } : undefined}
            style={[
                styles.row,
                surface ? [styles.surface, { backgroundColor: colours.card }] : styles.outlined,
                isSelected && styles.selected,
            ]}
        >
            {onPress && (
                <View
                    style={[
                        styles.thumb,
                        surface && styles.indicator,
                        isSelected ? styles.checked : { borderColor: border },
                    ]}
                />
            )}
            {children}
        </ViewComponent>
    )
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    surface: {
        ...surfaces.card,
        gap: spacerM,
        padding: cardSpacing.inset,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    checked: { borderColor: PRIMARY_COLOUR, backgroundColor: PRIMARY_COLOUR },
    selected: { borderColor: PRIMARY_COLOUR },
    indicator: { width: 16, height: 16, borderWidth: 2 },
    outlined: {
        gap: spacerL,
        borderWidth: 1,
        borderColor: NEUTRAL_200,
        padding: spacerM,
        borderRadius: spacerS,
    },
    thumb: {
        width: spacerM,
        height: spacerM,
        borderRadius: spacerM,
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: NEUTRAL_200,
    }
})

export default KelecCard;