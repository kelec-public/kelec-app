import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, LayoutChangeEvent, StyleSheet, View } from "react-native";
import LinearGradient from "react-native-linear-gradient";
import ApiHandler from "../../../../../lib/clients/apiHandlers/apiHandler";
import { getChargingBarColour } from "../../../../../lib/graphics/utils";

const SWEEP_DURATION_MS = 3000;
/** Largeur de la vague lumineuse, en part de la diagonale de la carte (le trajet qu'elle parcourt). */
const BAND_RATIO = 2.3;
/** Opacité de la vague, des bords au centre : une courbe en cloche pour des bords très fondus. */
const BAND_OPACITIES = [0, 0.02, 0.07, 0.15, 0.23, 0.28, 0.23, 0.15, 0.07, 0.02, 0];

/** Branchée ET en charge (ou en décharge V2G/V2L) : la carte batterie est animée. Branchée seule : rien. */
export function isActivelyCharging(apiHandler: ApiHandler): boolean {
    return apiHandler.getIsCarPlugged() && apiHandler.getIsCarCharging() && apiHandler.getBatteryLevel() < 100;
}

type Props = {
    /** Orange pour le V2G/V2L, vert sinon (mêmes couleurs que la barre de batterie). */
    isV2G: boolean;
};

/**
 * Fond de la carte batterie pendant une charge : une vague lumineuse la traverse en diagonale
 * (du coin haut gauche au coin bas droit), puis fond normal,
 * pour voir du premier coup d'œil « branchée et en charge » plutôt que « branchée sans charger ».
 * À placer en premier enfant d'une vue en `overflow: 'hidden'` : il en occupe toute la surface, derrière le contenu.
 */
function ChargingBackground({ isV2G }: Readonly<Props>): React.JSX.Element {
    const [size, setSize] = useState({ width: 0, height: 0 });
    const onLayout = (event: LayoutChangeEvent) => {
        const width = Math.round(event.nativeEvent.layout.width);
        const height = Math.round(event.nativeEvent.layout.height);
        setSize(previous => (previous.width === width && previous.height === height ? previous : { width, height }));
    };
    const { width, height } = size;
    const isMeasured = width > 0 && height > 0;
    const progress = useRef(new Animated.Value(0)).current;
    const [reduceMotion, setReduceMotion] = useState(false);

    useEffect(() => {
        let mounted = true;
        AccessibilityInfo.isReduceMotionEnabled?.()
            .then(enabled => { if (mounted) setReduceMotion(enabled); })
            .catch(() => { });
        const subscription = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
        return () => {
            mounted = false;
            subscription?.remove();
        };
    }, []);

    // La vague ne démarre qu'une fois la carte mesurée : avec le driver natif, une animation lancée
    // sur une largeur de 0 garde ce trajet nul même après la mesure. On la relance si la largeur change.
    useEffect(() => {
        if (reduceMotion || !isMeasured) {
            return;
        }
        const animation = Animated.loop(
                Animated.timing(progress, {
                    toValue: 1,
                    duration: SWEEP_DURATION_MS,
                    easing: Easing.inOut(Easing.quad),
                    useNativeDriver: true,
                }),
        );
        animation.start();
        return () => {
            animation.stop();
            progress.setValue(0);
        };
    }, [progress, reduceMotion, isMeasured, width, height]);

    // Une bande verticale tournée de 45° : son dégradé suit alors la direction haut gauche → bas droite.
    // Elle est centrée sur la carte et glisse le long de cette diagonale.
    const diagonalSpan = (width + height) / Math.SQRT2; // étendue de la carte mesurée le long de la diagonale
    const bandWidth = diagonalSpan * BAND_RATIO;
    const bandLength = 2 * (width + height); // assez long pour couvrir toute la carte une fois tourné
    const travel = (diagonalSpan + bandWidth) / 2; // du centre jusqu'à ce que la bande soit hors de la carte
    const offset = useMemo(
        () => progress.interpolate({ inputRange: [0, 1], outputRange: [-travel / Math.SQRT2, travel / Math.SQRT2] }),
        [progress, travel],
    );

    return (
        <View testID="chargingBackground" pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={onLayout}>
            {reduceMotion ? (
                // « Réduire les animations » : teinte fixe à la place de la vague
                <LinearGradient
                    colors={[getChargingBarColour(isV2G, 0.28), getChargingBarColour(isV2G, 0.08), getChargingBarColour(isV2G, 0.16)]}
                    locations={[0, 0.55, 1]}
                    style={StyleSheet.absoluteFill}
                />
            ) : isMeasured && (
                <Animated.View
                    key={`${width}x${height}`}
                    style={[styles.band, {
                        width: bandWidth,
                        height: bandLength,
                        left: (width - bandWidth) / 2,
                        top: (height - bandLength) / 2,
                        transform: [{ translateX: offset }, { translateY: offset }, { rotate: '45deg' }],
                    }]}
                >
                    <LinearGradient
                        colors={BAND_OPACITIES.map(opacity => getChargingBarColour(isV2G, opacity))}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={StyleSheet.absoluteFill}
                    />
                </Animated.View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    band: {
        position: 'absolute',
    },
});

export default ChargingBackground;
