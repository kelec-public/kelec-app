import { Platform } from "react-native";
import MapView from "react-native-maps";
import { act, renderHook } from "@testing-library/react-native";
import { CAR_REGION_DELTA, useMapRegion } from "../../../src/packages/kelec-map/controllers/useMapRegion";
import { CarLocation } from "../../../src/packages/kelec-map/models/CarLocation";

const location: CarLocation = { latitude: 51.5, longitude: -0.12, updatedAt: new Date('2026-01-01T10:00:00Z') };
const expectedRegion = { latitude: 51.5, longitude: -0.12, latitudeDelta: CAR_REGION_DELTA, longitudeDelta: CAR_REGION_DELTA };

const renderWithMap = (initial: CarLocation | null = location) => {
    const animateToRegion = jest.fn();
    const hook = renderHook(({ loc }: { loc: CarLocation | null }) => useMapRegion(loc), { initialProps: { loc: initial } });
    (hook.result.current.mapRef as { current: unknown }).current = { animateToRegion } as unknown as MapView;
    return { ...hook, animateToRegion };
};

const withOS = (os: typeof Platform.OS, fn: () => void) => {
    const originalOS = Platform.OS;
    Platform.OS = os;
    try {
        fn();
    } finally {
        Platform.OS = originalOS;
    }
};

test('région centrée sur la voiture, et aucune région sans position', () => {
    expect(renderWithMap().result.current.region).toEqual(expectedRegion);
    expect(renderWithMap(null).result.current.region).toBeUndefined();
});

test('la région garde la même référence tant que la position ne change pas (pas de recentrage intempestif)', () => {
    const { result, rerender } = renderWithMap();
    const first = result.current.region;
    rerender({ loc: { ...location } });
    expect(result.current.region).toBe(first);
});

test('iOS : la région est réappliquée sans animation quand la carte est prête (sinon MapKit peut afficher tout le pays)', () => {
    withOS('ios', () => {
        const { result, animateToRegion } = renderWithMap();
        result.current.onMapReady();
        expect(animateToRegion).toHaveBeenCalledWith(expectedRegion, 0);
    });
});

test('Android : rien à réappliquer quand la carte est prête', () => {
    withOS('android', () => {
        const { result, animateToRegion } = renderWithMap();
        result.current.onMapReady();
        expect(animateToRegion).not.toHaveBeenCalled();
    });
});

test('recentrer : anime vers la voiture et masque le bouton', () => {
    const { result, animateToRegion } = renderWithMap();
    act(() => result.current.onPanDrag());
    expect(result.current.hasRegionChanged).toBe(true);

    act(() => result.current.recenter());
    expect(animateToRegion).toHaveBeenCalledWith(expectedRegion);
    expect(result.current.hasRegionChanged).toBe(false);
});
