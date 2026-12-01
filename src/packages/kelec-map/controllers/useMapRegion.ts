import { useCallback, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import MapView, { Region } from "react-native-maps";
import { CarLocation } from "../models/CarLocation";

/** Zoom de la carte centrée sur la voiture. */
export const CAR_REGION_DELTA = 0.0222;

/**
 * Région d'une carte centrée sur la voiture, bouton « recentrer » compris.
 *
 * iOS : la prop `region` n'est envoyée à MapKit qu'une fois, au montage, quand la carte n'a pas encore de taille.
 * MapKit peut alors l'ignorer et garder sa région par défaut (tout le pays de l'appareil), surtout quand
 * react-native-maps réutilise une vue recyclée (carte rouverte). La région est donc réappliquée quand la carte
 * commence son rendu (`onMapReady`). Android n'en a pas besoin : la région y est appliquée une fois la carte mesurée.
 */
export function useMapRegion(location: CarLocation | null) {
    const mapRef = useRef<MapView>(null);
    const [hasRegionChanged, setHasRegionChanged] = useState<boolean>(false);

    const latitude = location?.latitude;
    const longitude = location?.longitude;
    const region = useMemo<Region | undefined>(() => (
        latitude === undefined || longitude === undefined ? undefined : {
            latitude,
            longitude,
            latitudeDelta: CAR_REGION_DELTA,
            longitudeDelta: CAR_REGION_DELTA,
        }
    ), [latitude, longitude]);

    const recenter = useCallback(() => {
        if (!region) return;
        mapRef.current?.animateToRegion(region);
        setHasRegionChanged(false);
    }, [region]);

    const onMapReady = useCallback(() => {
        if (Platform.OS !== 'ios' || !region) return;
        mapRef.current?.animateToRegion(region, 0);
    }, [region]);

    const onPanDrag = useCallback(() => setHasRegionChanged(true), []);

    return { mapRef, region, hasRegionChanged, recenter, onMapReady, onPanDrag };
}

export type MapRegionController = ReturnType<typeof useMapRegion>;
