import React from "react";
import { StyleSheet, View, useColorScheme } from "react-native";
import { getBlackColour } from "../../../lib/graphics/utils";
import FloatingPill, { FLOATING_PILL_ICON_SIZE } from "../../kelec-model/view/FloatingPill";
import Icon from 'react-native-vector-icons/MaterialIcons';
import { WeatherBadge } from "../../kelec-weather";
import { useCarLocation } from "../controllers/MapProvider";
import { MAP_ROUTE } from "../routes";
import { useMapRegion } from "../controllers/useMapRegion";
import CarMapView from "./CarMapView";
import RecenterButton from "./RecenterButton";

type Props = {
    readonly navigation: { navigate: (route: typeof MAP_ROUTE) => void };
}

/** Mini-carte de la page voiture. À n'afficher que si `useCarLocation().isMapVisible`. */
function MapCard({ navigation }: Props): React.JSX.Element | null {
    const isDarkMode = useColorScheme() === 'dark';
    const { location, weather } = useCarLocation();
    const mapRegion = useMapRegion(location);

    if (!location) return null;

    return (
        <View
            style={styles.mapCard}
            testID="mapCard"
        >
            <CarMapView testID="mapCardSmallRegion" style={styles.mapView} mapRegion={mapRegion} />
            <View style={styles.overlay} pointerEvents="box-none">
                {/* météo et plein écran sur la même ligne : même hauteur */}
                <View style={styles.row} pointerEvents="box-none">
                    <WeatherBadge state={weather} />
                    <FloatingPill testID="fullScreenButton" onPress={() => navigation.navigate(MAP_ROUTE)} round>
                        <Icon name="open-in-full" color={getBlackColour(isDarkMode)} size={FLOATING_PILL_ICON_SIZE}></Icon>
                    </FloatingPill>
                </View>
                {mapRegion.hasRegionChanged && (
                    <View style={[styles.row, styles.end]} pointerEvents="box-none">
                        <RecenterButton testID="resetSmallRegionButton" onPress={mapRegion.recenter} />
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    mapCard: {
        marginHorizontal: 15,
        flex: 1,
        height: 200,
        borderRadius: 7
    },
    mapView: {
        flex: 1,
        borderRadius: 7
    },
    overlay: {
        zIndex: 99,
        elevation: 99,
        position: 'absolute',
        top: 10,
        left: 10,
        right: 10,
        gap: 10,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'stretch',
    },
    end: {
        justifyContent: 'flex-end',
    },
});

export default React.memo(MapCard);
