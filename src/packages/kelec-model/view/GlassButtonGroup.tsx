import { StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import CommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import { LiquidGlassView, isLiquidGlassSupported } from "@callstack/liquid-glass";
import { getBlackColour } from "../../../lib/graphics/utils";

export type GlassGroupButton = {
    readonly icon: string;
    /** MaterialIcons par défaut, ou MaterialCommunityIcons. */
    readonly iconFamily?: 'material' | 'community';
    readonly onPress: () => void;
    readonly testID?: string;
    readonly disabled?: boolean;
    /** Libellé d'accessibilité (déjà traduit). */
    readonly accessibilityLabel?: string;
};

type Props = {
    readonly buttons: readonly GlassGroupButton[];
    readonly iconSize: number;
    /** Espace autour de chaque icône. */
    readonly padding: number;
};

const DISABLED_OPACITY = 0.4;

/**
 * Plusieurs boutons icône collés dans une même capsule (comme les groupes de boutons des barres d'iOS 26) :
 * une seule vue en verre sur iOS 26+, les icônes côte à côte ailleurs.
 */
function GlassButtonGroup({ buttons, iconSize, padding }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colour = getBlackColour(isDarkMode);

    const content = buttons.map(button => {
        const IconComponent = button.iconFamily === 'community' ? CommunityIcon : Icon;
        return (
            <TouchableOpacity
                key={button.testID ?? button.icon}
                testID={button.testID}
                onPress={button.onPress}
                disabled={button.disabled}
                accessibilityRole="button"
                accessibilityLabel={button.accessibilityLabel}
                style={[{ padding }, button.disabled && styles.disabled]}
            >
                <IconComponent name={button.icon} size={iconSize} color={colour} />
            </TouchableOpacity>
        );
    });

    if (!isLiquidGlassSupported) {
        return <View style={styles.row}>{content}</View>;
    }
    return (
        <LiquidGlassView
            style={[styles.row, styles.capsule, { paddingHorizontal: padding }]}
            interactive
            colorScheme={isDarkMode ? 'dark' : 'light'}
        >
            {content}
        </LiquidGlassView>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    capsule: {
        borderRadius: 999,
    },
    disabled: {
        opacity: DISABLED_OPACITY,
    },
});

export default GlassButtonGroup;
