import { useState } from "react";
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../../screen/Common/CustomText";
import { textBody } from "../../../kelec-model/view/Titles";
import { surfaces } from "../../../kelec-model/view/surfaces";
import { useHistoryColours } from "../historyColours";
import { ScreenRect } from "./SizeHandle";

export type SizeMenuOption<T extends string> = { value: T; label: string };

type Props<T extends string> = {
    readonly testID: string;
    readonly visible: boolean;
    /** Bouton qui a ouvert le menu : il s'affiche juste en dessous (au-dessus s'il manque de place), aligné à sa droite. */
    readonly anchor: ScreenRect | null;
    readonly options: readonly SizeMenuOption<T>[];
    readonly value: T | null;
    readonly onSelect: (value: T) => void;
    readonly onClose: () => void;
};

const MENU_WIDTH = 190;
const MARGIN = 8;
const OFFSET = 6;

/** Petit menu des tailles d'un bloc, près de son bouton (comme un menu iOS) : toucher une taille l'applique, toucher ailleurs ferme. */
function SizeMenu<T extends string>({ testID, visible, anchor, options, value, onSelect, onClose }: Props<T>): React.JSX.Element {
    const colours = useHistoryColours();
    const screen = useWindowDimensions();
    const [menuHeight, setMenuHeight] = useState(0);

    // sous le bouton, aligné à sa droite, sans sortir de l'écran ; au-dessus s'il n'y a pas la place en dessous
    let position = { left: (screen.width - MENU_WIDTH) / 2, top: (screen.height - menuHeight) / 2 };
    if (anchor) {
        const below = anchor.y + anchor.height + OFFSET;
        const above = anchor.y - OFFSET - menuHeight;
        position = {
            left: Math.min(Math.max(MARGIN, anchor.x + anchor.width - MENU_WIDTH), screen.width - MENU_WIDTH - MARGIN),
            top: below + menuHeight > screen.height - MARGIN && above > MARGIN ? above : below,
        };
    }

    return (
        // Android : la modale commence en haut de l'écran, comme les mesures du bouton (measureInWindow)
        <Modal transparent statusBarTranslucent animationType="fade" visible={visible} onRequestClose={onClose}>
            <Pressable testID={testID + 'Backdrop'} accessibilityRole="button" style={StyleSheet.absoluteFill} onPress={onClose} />
            <View
                testID={testID}
                onLayout={event => setMenuHeight(event.nativeEvent.layout.height)}
                style={[styles.menu, surfaces.inset, position, { backgroundColor: colours.card, borderColor: colours.border }, (menuHeight === 0 || !anchor) && styles.measuring]}
            >
                {options.map((option, index) => {
                    const selected = option.value === value;
                    return (
                        <View key={option.value}>
                            {index > 0 && <View style={[surfaces.divider, { backgroundColor: colours.separator }]} />}
                            <Pressable
                                testID={testID + option.value}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                onPress={() => onSelect(option.value)}
                                style={({ pressed }) => [styles.option, pressed && { backgroundColor: colours.surface }]}
                            >
                                <Text style={[textBody, styles.label, { color: colours.text }]}>{option.label}</Text>
                                {selected && <Icon name="check" size={18} color={colours.text} />}
                            </Pressable>
                        </View>
                    );
                })}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    menu: {
        position: 'absolute',
        width: MENU_WIDTH,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 20,
        elevation: 8,
    },
    // tant que sa hauteur ou le bouton ne sont pas mesurés, sa place n'est pas connue
    measuring: {
        opacity: 0,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
        paddingHorizontal: 14,
        gap: 8,
    },
    label: {
        flex: 1,
    },
});

export default SizeMenu;
