import { Image, ImageStyle, StyleProp, StyleSheet } from "react-native";
import { toImageUri, useCarImage } from "../../kelec-garage";

type Props = {
    readonly vin: string;
    readonly style: StyleProp<ImageStyle>;
}

/** Image de la voiture (enregistrée à l'ajout), ajustée sans être rognée. */
function CarImage({ vin, style }: Props): React.JSX.Element {
    const image = useCarImage(vin);
    return <Image style={[styles.image, style]} source={{ uri: toImageUri(image) }} />;
}

const styles = StyleSheet.create({
    image: {
        resizeMode: 'contain',
    },
});

export default CarImage;
