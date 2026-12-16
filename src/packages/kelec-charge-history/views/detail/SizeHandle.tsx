import { useRef } from "react";
import { Pressable, StyleSheet, useColorScheme } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { NEUTRAL_300, NEUTRAL_400 } from "../../../kelec-model/lib/colours";

/** Un rectangle à l'écran, en points (`measureInWindow`). */
export type ScreenRect = { x: number; y: number; width: number; height: number };

/** Ce que fait le bouton de taille d'un bloc : libellé et valeur lus par le lecteur d'écran (déjà traduits), ouverture du menu. */
export type SizeHandleProps = {
    readonly label: string;
    readonly value: string;
    /** Ouvre le menu des tailles, près du bouton (`null` tant qu'il n'est pas mesuré). */
    readonly onOpen: (anchor: ScreenRect | null) => void;
};

type Props = SizeHandleProps & {
    readonly testID: string;
    /** Le doigt se pose sur le bouton / le quitte : la carte qui le contient ne doit pas être saisie pendant ce temps. */
    readonly onTouchChange?: (touched: boolean) => void;
};

export const HANDLE_SIZE = 22;
/** Tenu un instant (comme pour tirer une poignée), le bouton ouvre aussi le menu, avant que la carte ne soit saisie (150 ms). */
const LONG_PRESS_MS = 100;

/** Bouton en bas à droite d'un bloc : un appui (court ou long) ouvre le menu de ses tailles. */
function SizeHandle({ label, value, onOpen, testID, onTouchChange }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const ref = useRef<React.ComponentRef<typeof Pressable>>(null);
    const opened = useRef(false);

    const open = () => {
        if (opened.current) return;
        opened.current = true;
        onOpen(null);
        ref.current?.measureInWindow((x, y, width, height) => onOpen({ x, y, width, height }));
    };

    return (
        <Pressable
            ref={ref}
            testID={testID}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityValue={{ text: value }}
            hitSlop={10}
            delayLongPress={LONG_PRESS_MS}
            onPressIn={() => {
                opened.current = false;
                onTouchChange?.(true);
            }}
            onPressOut={() => onTouchChange?.(false)}
            onPress={open}
            onLongPress={open}
            style={[styles.handle, { backgroundColor: isDarkMode ? NEUTRAL_300 : NEUTRAL_400 }]}
        >
            <Icon name="open-in-full" size={12} color="white" />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    handle: {
        position: 'absolute',
        right: -HANDLE_SIZE / 3,
        bottom: -HANDLE_SIZE / 3,
        width: HANDLE_SIZE,
        height: HANDLE_SIZE,
        borderRadius: HANDLE_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default SizeHandle;
