import { useSurfaceColours } from "../../kelec-model/view/surfaces";
import { Image, StyleSheet, View, useColorScheme } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { CAR_MAKER_DISPLAY } from "../../../lib/clients/accounts/account";
import CarModel from "../../../lib/clients/cars/carModel";
import { getCarMakerLogo } from "../../kelec-model/lib/logos";
import { formatLicencePlate } from "../../kelec-licence-plate";
import { Fonts } from "../../../../theme/typography";

type Props = {
    readonly carModel: CarModel;
}

/** Logo et constructeur, nom de la voiture, puis plaque (ou VIN sans plaque). */
function CarIdentity({ carModel }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colours = useSurfaceColours();
    const registration = carModel.getRegistrationNumber();

    return (
        <View>
            <View style={styles.maker}>
                <Image style={styles.logo} source={getCarMakerLogo(carModel.getCarmaker(), isDarkMode)} />
                <Text style={styles.makerText}>{CAR_MAKER_DISPLAY[carModel.getCarmaker()]}</Text>
            </View>
            <Text testID="profileCarRowModel" style={styles.model} numberOfLines={2}>{carModel.getModel()}</Text>
            <Text testID="vinOrRegistrationCarRow" style={[styles.registration, { color: colours.secondaryText }]} numberOfLines={1}>
                {registration ? formatLicencePlate(registration, carModel.getRegistrationCountry()) : carModel.getVin()}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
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
        fontFamily: Fonts.light,
        fontSize: 12,
    },
    model: {
        fontFamily: Fonts.semibold,
        fontSize: 20,
    },
    registration: {
        fontFamily: Fonts.light,
        fontSize: 11,
    },
});

export default CarIdentity;
