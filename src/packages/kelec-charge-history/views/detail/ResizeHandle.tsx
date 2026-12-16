import { StyleSheet, View, useColorScheme } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import Icon from "react-native-vector-icons/MaterialIcons";
import { NEUTRAL_300, NEUTRAL_400 } from "../../../kelec-model/lib/colours";

/** Ce que fait la poignée : début, glissement (déplacement horizontal depuis le début), fin, et un cran au lecteur d'écran. */
export type ResizeCallbacks = {
    /** Libellé et valeur lus par le lecteur d'écran (déjà traduits), ex. « Taille », « Moyen ». */
    readonly label: string;
    readonly value: string;
    readonly onStart: () => void;
    readonly onChange: (deltaX: number) => void;
    readonly onEnd: (deltaX: number) => void;
    readonly onStep: (delta: 1 | -1) => void;
};

const noop = () => undefined;
export const HANDLE_SIZE = 22;

/**
 * Le glissement de la poignée, et `isTouched` : le doigt est posé sur la poignée (dès qu'il la touche, avant tout mouvement).
 * Le glissement de la carte qui la contient doit l'ignorer : sinon, tenue un instant, la poignée saisissait aussi la carte.
 */
export function useResizePan(resize: ResizeCallbacks | undefined) {
    const onStart = resize?.onStart ?? noop;
    const onChange = resize?.onChange ?? noop;
    const onEnd = resize?.onEnd ?? noop;
    const translation = useSharedValue(0);
    const isTouched = useSharedValue(false);
    const gesture = usePanGesture({
        enabled: resize !== undefined,
        // tout de suite, sans appui long : la poignée ne sert qu'à redimensionner
        minDistance: 2,
        onBegin: () => {
            'worklet';
            isTouched.value = true;
        },
        onFinalize: () => {
            'worklet';
            isTouched.value = false;
        },
        onActivate: () => {
            'worklet';
            translation.value = 0;
            scheduleOnRN(onStart);
        },
        onUpdate: event => {
            'worklet';
            translation.value = event.translationX;
            scheduleOnRN(onChange, event.translationX);
        },
        onDeactivate: () => {
            'worklet';
            scheduleOnRN(onEnd, translation.value);
        },
    });
    return { gesture, isTouched };
}

type Props = {
    readonly gesture: ReturnType<typeof useResizePan>['gesture'];
    readonly resize: ResizeCallbacks;
    readonly testID: string;
};

/** Poignée en bas à droite d'un bloc, comme celle d'une zone de texte : la tirer agrandit ou réduit le bloc. */
function ResizeHandle({ gesture, resize, testID }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    return (
        <GestureDetector gesture={gesture}>
            <View
                testID={testID}
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={resize.label}
                accessibilityValue={{ text: resize.value }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={event => resize.onStep(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
                hitSlop={10}
                style={[styles.handle, { backgroundColor: isDarkMode ? NEUTRAL_300 : NEUTRAL_400 }]}
            >
                <Icon name="open-in-full" size={12} color="white" />
            </View>
        </GestureDetector>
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

export default ResizeHandle;
