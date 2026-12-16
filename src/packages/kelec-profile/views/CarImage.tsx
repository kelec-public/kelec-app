import { ComponentRef, Ref, useContext, useEffect } from "react";
import { Image, ImageStyle, StyleProp, StyleSheet, TouchableWithoutFeedback } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import { toImageUri, useCarImage } from "../../kelec-garage";

export type CarImageHandle = ComponentRef<typeof Image>;

type Props = {
    readonly vin: string;
    readonly style: StyleProp<ImageStyle>;
    /** Pour mesurer l'image (elle vole vers l'écran « Modifier l'ordre »). */
    readonly imageRef?: Ref<CarImageHandle>;
    /** Cachée pendant que sa copie est ailleurs (écran « Modifier l'ordre »). */
    readonly hidden?: boolean;
    /** Appelé quand la photo est affichée, ou à nouveau en cours de chargement (`false`). */
    readonly onShownChange?: (shown: boolean) => void;
    /** Appui sur l'image (ajuster la photo). */
    readonly onPress?: () => void;
}

/** Image de la voiture (enregistrée à l'ajout), ajustée sans être rognée. */
function CarImage({ vin, style, imageRef, hidden = false, onShownChange, onPress }: Props): React.JSX.Element {
    const image = useCarImage(vin);
    const { languageHandler } = useContext(MainContext);

    // une image démontée n'est plus affichée
    useEffect(() => () => onShownChange?.(false), [onShownChange]);

    const imageView = (
        <Image
            ref={imageRef}
            style={[styles.image, style, hidden && styles.hidden]}
            source={{ uri: toImageUri(image) }}
            onLoadStart={() => onShownChange?.(false)}
            onLoad={() => onShownChange?.(image !== '')}
        />
    );
    if (!onPress) return imageView;

    // sans vue en plus autour de l'image : sa place et sa mesure (vol vers « Modifier l'ordre ») ne changent pas
    return (
        <TouchableWithoutFeedback
            testID={`carImage-${vin}`}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={languageHandler.getTranslation("carImage")}
        >
            {imageView}
        </TouchableWithoutFeedback>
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
