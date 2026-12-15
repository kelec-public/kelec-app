import { Image, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../screen/Common/CustomText";
import { CAR_MAKER_DISPLAY } from "../../../lib/clients/accounts/account";
import CarModel from "../../../lib/clients/cars/carModel";
import { Fonts } from "../../../../theme/typography";
import { getCarMakerLogo } from "../../kelec-model/lib/logos";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { formatLicencePlate } from "../../kelec-licence-plate";
import { useCarImage } from "../controllers/useCarImage";
import { toImageUri } from "../services/carImageRepository";

type Props = {
    readonly carModel: CarModel;
    readonly onPress: () => void;
    readonly testID?: string;
};

/**
 * Une voiture dans une liste de choix : photo, constructeur, modèle et plaque (ou VIN), sur une carte.
 * Toute la carte est touchable ; le chevron indique qu'elle ouvre la suite.
 */
function CarRow({ carModel, onPress, testID }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const isDarkMode = useColorScheme() === 'dark';
    const vin = carModel.getVin();
    const image = useCarImage(vin);
    const registration = carModel.getRegistrationNumber();

    return (
        <TouchableOpacity
            testID={testID}
            accessibilityRole="button"
            onPress={onPress}
            style={[styles.row, { backgroundColor: colours.card }]}
        >
            {/* la photo garde sa place même avant d'être chargée : les textes ne bougent pas */}
            <Image style={styles.image} source={{ uri: toImageUri(image) }} />
            <View style={styles.texts}>
                <View style={styles.maker}>
                    <Image style={styles.logo} source={getCarMakerLogo(carModel.getCarmaker(), isDarkMode)} />
                    <Text style={[styles.makerText, { color: colours.secondaryText }]} numberOfLines={1}>
                        {CAR_MAKER_DISPLAY[carModel.getCarmaker()]}
                    </Text>
                </View>
                <Text style={[styles.model, { color: colours.text }]} numberOfLines={1}>{carModel.getModel()}</Text>
                <Text style={[styles.registration, { color: colours.secondaryText }]} numberOfLines={1}>
                    {registration ? formatLicencePlate(registration, carModel.getRegistrationCountry()) : vin}
                </Text>
            </View>
            <Icon name="chevron-right" size={24} color={colours.secondaryText} />
        </TouchableOpacity>
    );
}

const IMAGE_WIDTH = 104;
const IMAGE_HEIGHT = 64;

const styles = StyleSheet.create({
    row: {
        ...surfaces.card,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 10,
        paddingRight: cardSpacing.inset,
    },
    image: {
        width: IMAGE_WIDTH,
        height: IMAGE_HEIGHT,
        resizeMode: 'contain',
    },
    texts: {
        flex: 1,
        gap: 2,
    },
    maker: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    logo: {
        width: 20,
        height: 12,
        resizeMode: 'contain',
    },
    makerText: {
        flexShrink: 1,
        fontFamily: Fonts.light,
        fontSize: 12,
    },
    model: {
        fontFamily: Fonts.semibold,
        fontSize: 17,
    },
    registration: {
        fontFamily: Fonts.light,
        fontSize: 12,
    },
});

export default CarRow;
