import { useCallback, useRef, useState } from "react";
import { Animated } from "react-native";
import { Rect, placeBoxOn } from "../services/flight";

export type Flight = {
    readonly vin: string;
    readonly uri: string;
    readonly from: Rect;
    readonly to: Rect;
};

/** Mesure une vue dans la fenêtre ; `undefined` si elle n'est pas affichée. */
export const measureInWindow = (view: { measureInWindow?: (callback: (x: number, y: number, width: number, height: number) => void) => void } | null | undefined): Promise<Rect | undefined> =>
    new Promise(resolve => {
        if (!view?.measureInWindow) return resolve(undefined);
        view.measureInWindow((x, y, width, height) => resolve(width > 0 && height > 0 ? { x, y, width, height } : undefined));
    });

/**
 * « Matched geometry » des images de voiture : chaque image vole de son emplacement de départ (`from`)
 * à son emplacement d'arrivée (`to`). Les images volantes ont la taille `base` et ne sont que déplacées
 * et agrandies (translate / scale, pilote natif). Pendant le vol, l'appelant cache les vraies images.
 */
export function useCarFlight(base: { width: number; height: number }) {
    const progress = useRef(new Animated.Value(0)).current;
    const [flights, setFlights] = useState<Flight[]>([]);

    const fly = useCallback((next: Flight[], animation: (value: Animated.Value) => Animated.CompositeAnimation) =>
        new Promise<void>(resolve => {
            progress.setValue(0);
            setFlights(next);
            animation(progress).start(() => {
                setFlights([]);
                resolve();
            });
        }), [progress]);

    const styleOf = (flight: Flight) => {
        const from = placeBoxOn(flight.from, base);
        const to = placeBoxOn(flight.to, base);
        const between = (start: number, end: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
        return {
            transform: [
                { translateX: between(from.translateX, to.translateX) },
                { translateY: between(from.translateY, to.translateY) },
                { scale: between(from.scale, to.scale) },
            ],
        };
    };

    return { flights, isFlying: flights.length > 0, fly, styleOf };
}
