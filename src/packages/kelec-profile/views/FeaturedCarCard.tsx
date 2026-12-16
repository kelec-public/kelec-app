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

/** Grande carte de la première voiture du garage : image à gauche, nom et actions à droite. */
function FeaturedCarCard({ carModel, onRename, onDelete, onChangeImage, onPressImage, imageRef, hideImage, onImageShownChange }: Props): React.JSX.Element {
    const colours = useSurfaceColours();

    return (
        <View
            testID="profileFeaturedCar"
            style={[styles.card, { backgroundColor: colours.card }]}
        >
            <CarImage vin={carModel.getVin()} onPress={onPressImage} style={styles.image} imageRef={imageRef} hidden={hideImage} onShownChange={onImageShownChange} />
            <View style={styles.details}>
                <CarIdentity carModel={carModel} />
                <CarActions carModel={carModel} onRename={onRename} onDelete={onDelete} onChangeImage={onChangeImage} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        ...surfaces.card,
        paddingVertical: 8,
        paddingRight: 12,
    },
    image: {
        flex: 1,
        height: 140,
        // l'image déborde légèrement de la carte, comme sur la maquette
        transform: [{ scale: 1.1 }],
    },
    details: {
        width: 135,
        gap: 10,
    },
});

export default FeaturedCarCard;
