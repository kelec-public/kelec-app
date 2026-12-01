import { useContext, useState } from "react";
import { LayoutChangeEvent, StyleProp, ViewStyle } from "react-native";
import MapView from "react-native-maps";
import MainContext from "../../../lib/Contexts/MainContext";
import { getDisplayDate } from "../../../lib/graphics/utils";
import { usePreferences } from "../../kelec-preferences";
import { useCarImage } from "../../kelec-garage";
import { useCarLocation } from "../controllers/MapProvider";
import { MapRegionController } from "../controllers/useMapRegion";
import CarMarker from "./CarMarker";

type Props = {
    readonly testID: string;
    readonly style: StyleProp<ViewStyle>;
    /** Résultat de `useMapRegion`, partagé avec le bouton « recentrer » de l'écran. */
    readonly mapRegion: MapRegionController;
    readonly markerSize?: 'small' | 'large';
    /** N'affiche le pin qu'une fois la carte mesurée (comportement historique de la carte plein écran). */
    readonly waitForLayout?: boolean;
};

/** Carte centrée sur la voiture, avec son pin. Commune à la mini-carte et à la carte plein écran. */
function CarMapView({ testID, style, mapRegion, markerSize = 'small', waitForLayout = false }: Props): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);
    const { preferences } = usePreferences();
    const { location, carModel } = useCarLocation();
    const image = useCarImage(carModel?.getVin() ?? '');
    const { mapRef, region, onMapReady, onPanDrag } = mapRegion;

    const [isLaidOut, setIsLaidOut] = useState(false);
    const onLayout = (event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setIsLaidOut(width > 0 && height > 0);
    };

    return (
        <MapView
            testID={testID}
            style={style}
            onLayout={waitForLayout ? onLayout : undefined}
            ref={mapRef}
            region={region}
            onMapReady={onMapReady}
            mapType={preferences.mapType}
            onPanDrag={onPanDrag}
        >
            {location && (!waitForLayout || isLaidOut) && (
                <CarMarker
                    location={location}
                    image={image}
                    size={markerSize}
                    title={carModel?.getModel()}
                    description={languageHandler.getTranslation("lastUpdated") + getDisplayDate(location.updatedAt)}
                />
            )}
        </MapView>
    );
}

export default CarMapView;
