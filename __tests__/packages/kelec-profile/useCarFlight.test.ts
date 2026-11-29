import { Animated } from "react-native";
import { act, renderHook } from "@testing-library/react-native";
import { Flight, measureInWindow, useCarFlight } from "../../../src/packages/kelec-profile/controllers/useCarFlight";

const BASE = { width: 100, height: 50 };

/** Une animation qui se termine dès son lancement. */
const instant = (value: Animated.Value) => ({
    start: (callback?: Animated.EndCallback) => {
        value.setValue(1);
        callback?.({ finished: true });
    },
    stop: () => { },
    reset: () => { },
}) as Animated.CompositeAnimation;

const flight = (aspect?: number): Flight => ({
    vin: 'vin1',
    uri: 'data:image/jpeg;base64,',
    from: { x: 0, y: 0, width: 200, height: 200 },
    to: { x: 300, y: 400, width: 100, height: 50 },
    aspect,
});

/** Valeur de départ (`progress` à 0) de chaque transformation. */
const startTransform = (style: ReturnType<ReturnType<typeof useCarFlight>['styleOf']>) =>
    style.transform.map(transform => {
        const [name, value] = Object.entries(transform)[0];
        return [name, (value as Animated.AnimatedInterpolation<number>).__getValue()];
    });

describe('measureInWindow', () => {
    test('renvoie le rectangle mesuré', async () => {
        const view = { measureInWindow: (callback: (x: number, y: number, w: number, h: number) => void) => callback(1, 2, 3, 4) };
        expect(await measureInWindow(view)).toEqual({ x: 1, y: 2, width: 3, height: 4 });
    });

    test('renvoie undefined sans vue ou pour une vue vide', async () => {
        expect(await measureInWindow(null)).toBeUndefined();
        expect(await measureInWindow({})).toBeUndefined();
        const empty = { measureInWindow: (callback: (x: number, y: number, w: number, h: number) => void) => callback(1, 2, 0, 0) };
        expect(await measureInWindow(empty)).toBeUndefined();
    });
});

describe('useCarFlight', () => {
    test('les copies volent puis disparaissent à l\'arrivée', async () => {
        const { result } = renderHook(() => useCarFlight(BASE));
        await act(async () => {
            await result.current.fly([flight()], instant);
        });
        expect(result.current.flights).toEqual([]);
        expect(result.current.isFlying).toBe(false);
    });

    test('avec keepAtEnd, les copies restent posées jusqu\'à land()', async () => {
        const { result } = renderHook(() => useCarFlight(BASE));
        await act(async () => {
            await result.current.fly([flight()], instant, true);
        });
        expect(result.current.isFlying).toBe(true);

        act(() => result.current.land());
        expect(result.current.isFlying).toBe(false);
    });

    test('sans proportions : la copie a la taille de base et part du cadre de départ', () => {
        const { result } = renderHook(() => useCarFlight(BASE));
        const style = result.current.styleOf(flight());
        expect(style).toMatchObject(BASE);
        // cadre 200×200 en (0, 0) : centré, agrandi de 2 (limité par la largeur)
        expect(startTransform(style)).toEqual([['translateX', 50], ['translateY', 75], ['scale', 2]]);
    });

    test('avec les proportions : la copie suit la voiture dessinée (contain)', () => {
        const { result } = renderHook(() => useCarFlight(BASE));
        const style = result.current.styleOf(flight(4));
        // photo 4:1 dans la boîte 100×50 : 100×25
        expect(style).toMatchObject({ width: 100, height: 25 });
        // dans le cadre 200×200, la photo est dessinée en 200×50 : agrandie de 2
        expect(startTransform(style)).toEqual([['translateX', 50], ['translateY', 87.5], ['scale', 2]]);
    });
});
