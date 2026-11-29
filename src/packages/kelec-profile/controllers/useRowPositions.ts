import { useEffect, useRef } from "react";
import { Animated } from "react-native";

/**
 * Position verticale animée de chaque ligne d'une liste réordonnable (lignes de même hauteur, placées en absolu).
 * Quand l'ordre change, chaque ligne glisse jusqu'à sa nouvelle place au lieu de sauter.
 * À la première apparition, la ligne est posée directement à sa place.
 */
export function useRowPositions(keys: string[], step: number): (key: string) => Animated.Value {
    const positions = useRef(new Map<string, Animated.Value>()).current;

    const positionOf = (key: string): Animated.Value => {
        let value = positions.get(key);
        if (!value) {
            value = new Animated.Value(Math.max(keys.indexOf(key), 0) * step);
            positions.set(key, value);
        }
        return value;
    };

    useEffect(() => {
        const animations = keys.map((key, index) => Animated.spring(positionOf(key), {
            toValue: index * step,
            useNativeDriver: true,
            speed: 18,
            bounciness: 4,
        }));
        Animated.parallel(animations).start();
        return () => animations.forEach(animation => animation.stop());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [keys.join('|'), step]);

    return positionOf;
}
