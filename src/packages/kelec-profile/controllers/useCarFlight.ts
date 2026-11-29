import { useCallback, useRef, useState } from "react";
import { Animated } from "react-native";
import { Rect, containIn, placeBoxOn } from "../services/flight";

export type Flight = {
    readonly vin: string;
    readonly uri: string;
    readonly from: Rect;
    readonly to: Rect;
    /** Proportions de la photo : avec elles, l'image volante suit exactement la voiture dessinée de chaque côté. */
    readonly aspect?: number;
};

/** Mesure une vue dans la fenêtre ; `undefined` si elle n'est pas affichée. */
export const measureInWindow = (view: { measureInWindow?: (callback: (x: number, y: number, width: number, height: number) => void) => void } | null | undefined): Promise<Rect | undefined> =>
    new Promise(resolve => {
        if (!view?.measureInWindow) return resolve(undefined);
        view.measureInWindow((x, y, width, height) => resolve(width > 0 && height > 0 ? { x, y, width, height } : undefined));
    });

/**
 * « Matched geometry » des images de voiture : chaque image vole de son emplacement de départ (`from`)
 * à son emplacement d'arrivée (`to`). Les images volantes ne sont que déplacées et agrandies (translate / scale, pilote natif).
 * Pendant le vol, l'appelant cache les vraies images.
 *
 * Les cadres n'ont pas tous la même forme (grande carte, grille, ligne) et chaque photo a ses proportions :
 * en `contain`, la voiture n'occupe donc pas la même partie de chaque cadre. On vole donc d'une voiture dessinée
 * à l'autre (`containIn`), avec une image volante aux proportions de la photo, ce qui rend l'échelle exacte.
 * Sans proportions connues, on vole d'un cadre à l'autre avec une image de taille `base` (approximation).
 */
export function useCarFlight(base: { width: number; height: number }) {
    const progress = useRef(new Animated.Value(0)).current;
    const [flights, setFlights] = useState<Flight[]>([]);

    /**
     * Lance le vol. Les copies volantes disparaissent à l'arrivée, sauf avec `keepAtEnd` : elles restent posées
     * à l'arrivée (ex. le temps que les vraies images de la page compte soient affichées), jusqu'à `land()`.
     */
    const fly = useCallback((next: Flight[], animation: (value: Animated.Value) => Animated.CompositeAnimation, keepAtEnd = false) =>
        new Promise<void>(resolve => {
            progress.setValue(0);
            setFlights(next);
            animation(progress).start(() => {
                if (!keepAtEnd) setFlights([]);
                resolve();
            });
        }), [progress]);

    const land = useCallback(() => setFlights([]), []);

    /** Taille de l'image volante (sans agrandissement). */
    const sizeOf = (flight: Flight) => flight.aspect
        ? containIn({ x: 0, y: 0, ...base }, flight.aspect)
        : { width: base.width, height: base.height };

    const styleOf = (flight: Flight) => {
        const size = sizeOf(flight);
        const drawn = (rect: Rect) => flight.aspect ? containIn(rect, flight.aspect) : rect;
        const from = placeBoxOn(drawn(flight.from), size);
        const to = placeBoxOn(drawn(flight.to), size);
        const between = (start: number, end: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
        return {
            width: size.width,
            height: size.height,
            transform: [
                { translateX: between(from.translateX, to.translateX) },
                { translateY: between(from.translateY, to.translateY) },
                { scale: between(from.scale, to.scale) },
            ],
        };
    };

    return { flights, isFlying: flights.length > 0, fly, land, styleOf };
}
