import { StyleSheet, View, useColorScheme } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useContext } from "react";
import Text from "../../../screen/Common/CustomText";
import commonStyles from "../../../lib/graphics/commonStyle";
import MainContext from "../../../lib/Contexts/MainContext";
import { getBlackColour } from "../../../lib/graphics/utils";
import FloatingPill, { FLOATING_PILL_ICON_SIZE } from "../../kelec-model/view/FloatingPill";
import { modalSafeAreaEdges } from "../../kelec-model/view/modalSafeArea";
import { usePreferences } from "../../kelec-preferences";
import { WeatherBadge } from "../../kelec-weather";
import { useCarLocation } from "../controllers/MapProvider";
import { useMapRegion } from "../controllers/useMapRegion";
import { openInMapsApp } from "../services/mapLinks";
import CarMapView from "./CarMapView";
import MapTypeSelector from "./MapTypeSelector";
import RecenterButton from "./RecenterButton";

type Props = {
    readonly navigation: { goBack: () => void };
}

/** Carte plein écran : position de la voiture, météo, type de carte et itinéraire. */
const FullScreenMapView = ({ navigation }: Props): React.JSX.Element => {
    const isDarkMode = useColorScheme() === 'dark';
    const { languageHandler } = useContext(MainContext);
    const { preferences, update: updatePreferences } = usePreferences();
    const { location, carModel, weather } = useCarLocation();
    const carName = carModel?.getModel() ?? '';
    const mapRegion = useMapRegion(location);

    return (
        <View style={commonStyles.flex} testID="mapCardFullModal">
            <CarMapView
                testID="mapCardFullRegion"
                style={commonStyles.flex}
                mapRegion={mapRegion}
                markerSize="large"
                waitForLayout
            />
            {/* en haut : retour + météo, sur la même ligne (même hauteur) */}
            {/* gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté */}
            <SafeAreaView edges={['top', 'left', 'right']} style={styles.top} pointerEvents="box-none">
                <View style={styles.topRow} pointerEvents="box-none">
                    <FloatingPill testID="closeModalButton" onPress={() => navigation.goBack()}>
                        <Icon name="chevron-left" color={getBlackColour(isDarkMode)} size={FLOATING_PILL_ICON_SIZE}></Icon>
                        <Text style={{ color: getBlackColour(isDarkMode) }}>{languageHandler.getTranslation("backToVehicle")}</Text>
                    </FloatingPill>
                    <WeatherBadge state={weather} />
                </View>
            </SafeAreaView>
            {/* en bas à droite : recentrer, type de carte, itinéraire */}
            {/* SafeAreaView : au-dessus de la barre d'accueil en modale iOS ; sur Android, la barre d'onglets s'en charge.
                À droite : en paysage, l'encoche ou la caméra peuvent être de ce côté */}
            <SafeAreaView edges={modalSafeAreaEdges(['bottom', 'right'])} style={styles.bottomArea} pointerEvents="box-none">
                <View style={styles.bottom} pointerEvents="box-none">
                    {mapRegion.hasRegionChanged && (
                        <View style={styles.bottomRow} pointerEvents="box-none">
                            <RecenterButton testID="resetFullRegionButton" onPress={mapRegion.recenter} />
                        </View>
                    )}
                    <MapTypeSelector
                        selected={preferences.mapType}
                        onSelect={mapType => { updatePreferences({ mapType }); }}
                    />
                    <View style={styles.bottomRow} pointerEvents="box-none">
                        <FloatingPill testID="navigateToButton" onPress={() => location && openInMapsApp(location, carName)}>
                            <Text style={{ color: getBlackColour(isDarkMode) }}>{languageHandler.getTranslation("walkTo")} {carName}</Text>
                            <Icon name="directions" color={getBlackColour(isDarkMode)} size={FLOATING_PILL_ICON_SIZE}></Icon>
                        </FloatingPill>
                    </View>
                </View>
            </SafeAreaView>
        </View>
    )
};

const styles = StyleSheet.create({
    top: {
        position: 'absolute',
        top: 0,
        width: '100%',
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'stretch',
        marginHorizontal: 15,
        // la carte s'ouvre en modale : pas de marge de sécurité en haut
        marginTop: 15,
    },
    bottomArea: {
        position: 'absolute',
        right: 0,
        bottom: 0,
    },
    bottom: {
        margin: 15,
        gap: 15,
    },
    bottomRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'stretch',
    },
});

export default FullScreenMapView;
