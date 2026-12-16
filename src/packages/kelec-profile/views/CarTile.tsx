import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { Ref } from "react";
import { StyleSheet, View } from "react-native";
import CarModel from "../../../lib/clients/cars/carModel";
import CarIdentity from "./CarIdentity";
import CarActions from "./CarActions";
import CarImage, { CarImageHandle } from "./CarImage";

type Props = {
    readonly carModel: CarModel;
    readonly onRename: (name: string) => void;
    readonly onDelete: () => void;
    readonly onChangeImage: () => void;
    /** Appui sur l'image : reprendre son recadrage. */
    readonly onPressImage: () => void;
    readonly imageRef?: Ref<CarImageHandle>;
    readonly hideImage?: boolean;
    readonly onImageShownChange?: (shown: boolean) => void;
}

/** Une voiture de « Mes véhicules » (grille de deux colonnes) : image, nom puis actions. */
function CarTile({ carModel, onRename, onDelete, onChangeImage, onPressImage, imageRef, hideImage, onImageShownChange }: Props): React.JSX.Element {
    const colours = useSurfaceColours();

    return (
        <View style={[styles.tile, { backgroundColor: colours.card }]}>
            <CarImage vin={carModel.getVin()} onPress={onPressImage} style={styles.image} imageRef={imageRef} hidden={hideImage} onShownChange={onImageShownChange} />
            <View style={styles.identity}>
                <CarIdentity carModel={carModel} />
            </View>
            <CarActions carModel={carModel} onRename={onRename} onDelete={onDelete} onChangeImage={onChangeImage} />
        </View>
    );
}

const styles = StyleSheet.create({
    tile: {
        // deux colonnes, séparées par le `gap` de la grille
        width: '48.5%',
        ...surfaces.card,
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
