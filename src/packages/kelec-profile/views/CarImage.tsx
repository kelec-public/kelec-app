import { ComponentRef, Ref } from "react";
import { Image, ImageStyle, StyleProp, StyleSheet } from "react-native";
import { toImageUri, useCarImage } from "../../kelec-garage";

export type CarImageHandle = ComponentRef<typeof Image>;

type Props = {
    readonly vin: string;
    readonly style: StyleProp<ImageStyle>;
    /** Pour mesurer l'image (elle vole vers l'écran « Modifier l'ordre »). */
    readonly imageRef?: Ref<CarImageHandle>;
    /** Cachée pendant que sa copie est ailleurs (écran « Modifier l'ordre »). */
    readonly hidden?: boolean;
}

/** Image de la voiture (enregistrée à l'ajout), ajustée sans être rognée. */
function CarImage({ vin, style, imageRef, hidden = false }: Props): React.JSX.Element {
    const image = useCarImage(vin);
    return (
        <Image
            ref={imageRef}
            style={[styles.image, style, hidden && styles.hidden]}
            source={{ uri: toImageUri(image) }}
        />
    );
}

const styles = StyleSheet.create({
    image: {
        resizeMode: 'contain',
    },
    hidden: {
        opacity: 0,
    },
});

export default CarImage;
