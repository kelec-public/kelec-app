import { useEffect, useRef } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import Animated, {
    cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from "react-native-reanimated";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import Icon from "react-native-vector-icons/MaterialIcons";
import { NEUTRAL_300, NEUTRAL_400 } from "../../../kelec-model/lib/colours";
import SizeHandle, { SizeHandleProps } from "./SizeHandle";

/** Un rectangle, en points, dans la grille. */
type Rect = { x: number; y: number; width: number; height: number };

type Props<T extends string> = {
    readonly id: T;
    /** Place dans la grille ; `null` tant que la largeur de la grille n'est pas connue (carte posée l'une sous l'autre). */
    readonly rect: Rect | null;
    /** Rang dans la grille : décale le départ du tremblement d'une carte à l'autre. */
    readonly index: number;
    readonly isLarge: boolean;
    readonly isArranging: boolean;
    /** Toutes les cartes sont mesurées : les changements de place sont animés. */
    readonly animate: boolean;
    /** Libellé du bouton « masquer » (déjà traduit). */
    readonly hideLabel: string;
    readonly onMeasure: (id: T, height: number, width: number) => void;
    readonly onDragStart: () => void;
    /** Centre de la carte glissée, dans la grille, à sa taille au moment de la saisie (il suit le doigt sans dépendre de sa largeur). */
    readonly onDragMove: (id: T, centerX: number, centerY: number) => void;
    readonly onDrop: () => void;
    readonly onHide: (id: T) => void;
    /** En mode disposition, toucher la carte (ex. ouvrir ses réglages). */
    readonly onPress?: (id: T) => void;
    /** Tremblement en mode disposition (par défaut). */
    readonly jiggle?: boolean;
    /** Bouton de taille en bas à droite, en mode disposition (testID `size<Prefix>Card<id>`) : il ouvre le menu des tailles. */
    readonly sizeHandle?: SizeHandleProps;
    /**
     * Hauteur minimale de la carte placée (la hauteur de sa ligne) : ses boutons et sa zone touchable vont jusqu'en bas
     * de la ligne. La hauteur mesurée (`onMeasure`) reste celle de son contenu.
     */
    readonly minHeight?: number;
    /** Préfixe des testID : `<prefix>Card<id>`, `hide<Prefix>Card<id>` (par défaut `detail`). */
    readonly testIDPrefix?: string;
    readonly children: React.ReactNode;
};

const SPRING = { damping: 18, stiffness: 220, mass: 0.6 };
/** Appui long avant de saisir une carte : un glissement plus rapide fait défiler la page. */
const LONG_PRESS_MS = 150;
/** Tremblement du mode disposition, en degrés : moins fort pour une grande carte (elle bouge plus sur ses bords). */
const JIGGLE_SMALL = 1.2;
const JIGGLE_LARGE = 0.4;
const JIGGLE_MS = 120;
const REMOVE_SIZE = 24;

/**
 * Une carte de la grille du détail : placée et animée par Reanimated (translation vers sa place en mode disposition),
 * glissée après un appui long en mode disposition (elle suit le doigt, les autres se décalent), et masquée par « – ».
 */
function DetailGridCard<T extends string>(props: Props<T>): React.JSX.Element {
    const { id, rect, index, isLarge, isArranging, animate, hideLabel, onMeasure, onDragStart, onDragMove, onDrop, onHide, onPress, children } = props;
    const { jiggle = true, testIDPrefix = 'detail', sizeHandle, minHeight } = props;
    const prefixUpper = testIDPrefix.charAt(0).toUpperCase() + testIDPrefix.slice(1);
    const isDarkMode = useColorScheme() === 'dark';
    // le contenu est mesuré, pas la carte : étirée à `minHeight`, elle ne grandit pas d'elle-même
    const measure = (event: LayoutChangeEvent) => onMeasure(id, event.nativeEvent.layout.height, event.nativeEvent.layout.width);

    const x = useSharedValue(rect?.x ?? 0);
    const y = useSharedValue(rect?.y ?? 0);
    const cardWidth = useSharedValue(rect?.width ?? 0);
    // place visée (mise à jour à chaque rendu), lue au dépôt sur le thread UI
    const targetX = useSharedValue(rect?.x ?? 0);
    const targetY = useSharedValue(rect?.y ?? 0);
    const halfWidth = useSharedValue((rect?.width ?? 0) / 2);
    const halfHeight = useSharedValue((rect?.height ?? 0) / 2);
    const dragging = useSharedValue(false);
    const startX = useSharedValue(0);
    const startY = useSharedValue(0);
    const translationX = useSharedValue(0);
    const translationY = useSharedValue(0);
    // point saisi : à une fraction de la largeur (la carte peut changer de largeur sous le doigt)
    const grabX = useSharedValue(0);
    const grabWidth = useSharedValue(0);
    const grabHeight = useSharedValue(0);
    const grabFraction = useSharedValue(0.5);
    const rotation = useSharedValue(0);
    const wasAnimated = useRef(false);

    useEffect(() => {
        if (!rect) return;
        targetX.value = rect.x;
        targetY.value = rect.y;
        halfWidth.value = rect.width / 2;
        halfHeight.value = rect.height / 2;
        // la largeur change en douceur, même pour la carte glissée (elle prend la taille de sa nouvelle place)
        cardWidth.value = animate && wasAnimated.current ? withSpring(rect.width, SPRING) : rect.width;
        if (dragging.value) {
            wasAnimated.current = animate;
            return;
        }
        if (animate && wasAnimated.current) {
            x.value = withSpring(rect.x, SPRING);
            y.value = withSpring(rect.y, SPRING);
        } else {
            // première place : posée directement
            x.value = rect.x;
            y.value = rect.y;
        }
        wasAnimated.current = animate;
    }, [rect, animate, x, y, cardWidth, targetX, targetY, halfWidth, halfHeight, dragging]);

    useEffect(() => {
        if (isArranging && jiggle) {
            const angle = isLarge ? JIGGLE_LARGE : JIGGLE_SMALL;
            rotation.value = withDelay(
                (index % 3) * 40,
                withRepeat(withSequence(withTiming(-angle, { duration: JIGGLE_MS }), withTiming(angle, { duration: JIGGLE_MS })), -1, true),
            );
        } else {
            cancelAnimation(rotation);
            rotation.value = withTiming(0, { duration: JIGGLE_MS });
        }
    }, [isArranging, jiggle, isLarge, index, rotation]);

    // bord gauche de la carte glissée : le point saisi reste sous le doigt, même quand la carte s'élargit ou se réduit
    const draggedX = () => {
        'worklet';
        return startX.value + grabX.value + translationX.value - grabFraction.value * cardWidth.value;
    };

    // le doigt est sur le bouton de taille : tenu, il ouvre le menu des tailles et ne saisit pas la carte
    const isHandleTouched = useSharedValue(false);
    const isIgnored = useSharedValue(false);
    const pan = usePanGesture({
        enabled: isArranging && rect !== null,
        activateAfterLongPress: LONG_PRESS_MS,
        onActivate: event => {
            'worklet';
            isIgnored.value = isHandleTouched.value;
            if (isIgnored.value) return;
            startX.value = x.value;
            startY.value = y.value;
            translationX.value = 0;
            translationY.value = 0;
            const width = cardWidth.value > 0 ? cardWidth.value : halfWidth.value * 2;
            grabFraction.value = width > 0 ? Math.min(1, Math.max(0, event.x / width)) : 0.5;
            grabX.value = grabFraction.value * width;
            grabWidth.value = width;
            grabHeight.value = halfHeight.value * 2;
            dragging.value = true;
            scheduleOnRN(onDragStart);
        },
        onUpdate: event => {
            'worklet';
            if (isIgnored.value) return;
            translationX.value = event.translationX;
            translationY.value = event.translationY;
            // centre à la largeur de la saisie : il ne bouge pas quand la carte change de largeur (sinon sa place change
            // sa largeur, qui change son centre, qui change sa place : la carte faisait des allers-retours)
            scheduleOnRN(
                onDragMove,
                id,
                startX.value + grabWidth.value / 2 + event.translationX,
                startY.value + grabHeight.value / 2 + event.translationY,
            );
        },
        onDeactivate: () => {
            'worklet';
            if (isIgnored.value) {
                isIgnored.value = false;
                return;
            }
            // la carte part de là où le doigt l'a lâchée, vers sa nouvelle place
            x.value = draggedX();
            y.value = startY.value + translationY.value;
            dragging.value = false;
            x.value = withSpring(targetX.value, SPRING);
            y.value = withSpring(targetY.value, SPRING);
            scheduleOnRN(onDrop);
        },
    });

    // Hors du mode disposition, la carte est posée par `left` / `top`, pas par une translation : le ScrollView d'Android ne compte pas
    // les translations quand il amène à l'écran le champ touché (il défilait comme si la carte était tout en haut,
    // et la saisie du prix restait sous le clavier).
    const animatedStyle = useAnimatedStyle(() => {
        // calculé ici et pas dans une fonction à part : Reanimated ne suit que les valeurs lues directement dans ce style
        let translateX = 0;
        let translateY = 0;
        if (isArranging && dragging.value) {
            translateX = draggedX();
            translateY = startY.value + translationY.value;
        } else if (isArranging) {
            translateX = x.value;
            translateY = y.value;
        }
        return {
            width: cardWidth.value,
            left: isArranging ? 0 : x.value,
            top: isArranging ? 0 : y.value,
            transform: [
                { translateX },
                { translateY },
                { rotate: `${dragging.value ? 0 : rotation.value}deg` },
                { scale: withSpring(dragging.value ? 1.04 : 1, SPRING) },
            ],
            zIndex: dragging.value ? 10 : 1,
            shadowOpacity: withTiming(dragging.value ? 0.25 : 0),
        };
    });

    return (
        <GestureDetector gesture={pan}>
            <Animated.View
                testID={testIDPrefix + 'Card' + id}
                style={rect ? [styles.placed, animatedStyle, minHeight !== undefined && { minHeight }] : undefined}
            >
                {/* en mode disposition, le contenu de la carte (champs, boutons) ne réagit plus ; la carte entière peut être touchée */}
                {isArranging && onPress ? (
                    <Pressable testID={'press' + prefixUpper + 'Card' + id} accessibilityRole="button" onPress={() => onPress(id)} style={styles.content}>
                        <View pointerEvents="none" onLayout={measure}>{children}</View>
                    </Pressable>
                ) : (
                    <View pointerEvents={isArranging ? 'none' : 'auto'} onLayout={measure}>{children}</View>
                )}
                {isArranging && (
                    <TouchableOpacity
                        testID={'hide' + prefixUpper + 'Card' + id}
                        accessibilityRole="button"
                        accessibilityLabel={hideLabel}
                        hitSlop={10}
                        onPress={() => onHide(id)}
                        style={[styles.remove, { backgroundColor: isDarkMode ? NEUTRAL_300 : NEUTRAL_400 }]}
                    >
                        <Icon name="remove" size={18} color="white" />
                    </TouchableOpacity>
                )}
                {isArranging && sizeHandle && (
                    <SizeHandle
                        {...sizeHandle}
                        testID={'size' + prefixUpper + 'Card' + id}
                        onTouchChange={touched => { isHandleTouched.value = touched; }}
                    />
                )}
            </Animated.View>
        </GestureDetector>
    );
}

const styles = StyleSheet.create({
    placed: {
        position: 'absolute',
        top: 0,
        left: 0,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowRadius: 16,
    },
    content: {
        flexGrow: 1,
    },
    remove: {
        position: 'absolute',
        top: -REMOVE_SIZE / 3,
        left: -REMOVE_SIZE / 3,
        width: REMOVE_SIZE,
        height: REMOVE_SIZE,
        borderRadius: REMOVE_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default DetailGridCard;
