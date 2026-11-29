import { Ref } from "react";
import { StyleSheet, View, useColorScheme } from "react-native";
import { useTheme } from "@react-navigation/native";
import CarModel from "../../../lib/clients/cars/carModel";
import CarIdentity from "./CarIdentity";
import CarActions from "./CarActions";
import CarImage, { CarImageHandle } from "./CarImage";
import { borderColour } from "./profileStyles";

type Props = {
    readonly carModel: CarModel;
    readonly onRename: (name: string) => void;
    readonly onDelete: () => void;
    readonly imageRef?: Ref<CarImageHandle>;
    readonly hideImage?: boolean;
    readonly onImageShownChange?: (shown: boolean) => void;
}

/** Une voiture de « Mes véhicules » (grille de deux colonnes) : image, nom puis actions. */
function CarTile({ carModel, onRename, onDelete, imageRef, hideImage, onImageShownChange }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();

    return (
        <View style={[styles.tile, { backgroundColor: theme.colors.primaryContainer, borderColor: borderColour(isDarkMode) }]}>
            <CarImage vin={carModel.getVin()} style={styles.image} imageRef={imageRef} hidden={hideImage} onShownChange={onImageShownChange} />
            <View style={styles.identity}>
                <CarIdentity carModel={carModel} />
            </View>
            <CarActions carModel={carModel} onRename={onRename} onDelete={onDelete} />
        </View>
    );
}

const styles = StyleSheet.create({
    tile: {
        // deux colonnes, séparées par le `gap` de la grille
        width: '48.5%',
        borderWidth: 1,
        borderRadius: 2,
        padding: 8,
        justifyContent: 'space-between',
    },
    image: {
        width: '100%',
        height: 110,
    },
    identity: {
        marginTop: 4,
        marginBottom: 10,
    },
});

export default CarTile;
