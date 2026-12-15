import { cardSpacing, surfaces, useSurfaceColours } from "../../../../kelec-model/view/surfaces";
import { View, Image, useColorScheme, ActivityIndicator, StyleSheet } from "react-native";
import CarModel from "../../../../../lib/clients/cars/carModel";
import Text from "../../../../../screen/Common/CustomText";
import { capitlizeFirstLetter, getBlackColour } from "../../../../../lib/graphics/utils";
import { getCarMakerLogo } from "../../../../kelec-model/lib/logos";
import { useContext, useEffect, useState } from "react";
import Icon from "react-native-vector-icons/MaterialIcons";
import { CommonStyles } from "../../../../kelec-model/view/Styles";
import { spacerL, spacerM, spacerS, spacerXL } from "../../../../kelec-model/view/Spacers";
import KelecCard from "../../../../kelec-model/view/Card";
import { subTitle2, subTitle3, title2 } from "../../../../kelec-model/view/Titles";
import { fetchVehicleImage } from "../../../services/vehicleImages";
import { formatLicencePlate } from "../../../../kelec-licence-plate";
import { ListedVehicle, PairingStatus, pairingStatus } from "../../../models/listedVehicle";
import { fontFamilyBold, fontWeightBold } from "../../../../kelec-model/lib/fonts";
import MainContext from "../../../../../lib/Contexts/MainContext";
import { PRIMARY_COLOUR, RED_COLOUR, SECONDARY_COLOUR } from "../../../../kelec-model/lib/colours";

type Props = {
    selectedVehicle: ListedVehicle | undefined;
    setSelectedVehicle: (vehicle: ListedVehicle) => void;
    vehicles: ListedVehicle[];
}

const CarSelector = (props: Props) => {
    const { selectedVehicle, setSelectedVehicle, vehicles } = props;
    return (
        <View
            style={{
                gap: cardSpacing.gap
            }}
        >
            {vehicles.map((vehicle, index) => (
                <KelecCard
                    variant="surface"
                    isSelected={selectedVehicle?.car.getVin() === vehicle.car.getVin()}
                    key={vehicle.car.getVin()}
                    onPress={() => setSelectedVehicle(vehicles[index])}
                    testID="carRowCard"
                >
                    <CarRow
                        key={vehicle.car.getVin()}
                        carModel={vehicle.car}
                        pairing={pairingStatus(vehicle)}
                    />
                </KelecCard>
            ))}
        </View>
    )
};

type CarRowProps = {
    carModel: CarModel;
    /** undefined : pas de pastille (constructeur sans connectedStatus). */
    pairing?: PairingStatus;
}

const CarRow = (props: CarRowProps) => {
    const colours = useSurfaceColours();
    const { isDarkMode } = colours;
    const { carModel, pairing } = props;
    const registration = carModel.getRegistrationNumber();

    return (
        <View
            style={styles.carRowContainer}
        >
            <View style={styles.imageSlot}>
                <ImageRow imageUrl={carModel.getImageUrl()} carVin={carModel.getVin()} />
            </View>

            <View
                style={CommonStyles.container}
            >
                {/* car maker logo */}
                <View
                    style={styles.carMakerLogoContainer}
                >
                    <Image
                        source={getCarMakerLogo(carModel.getCarmaker(), isDarkMode)}
                        style={styles.carMakerLogo} />
                    <Text>{capitlizeFirstLetter(carModel.getCarmaker())}</Text>
                </View>
                {/* car model name */}
                <Text
                    style={title2}>
                    {carModel.getModel()}
                </Text>
                {pairing !== undefined && <PairingPill status={pairing} />}
                {/* car license plate */}
                {!!registration && (
                    <Text
                        testID={'registrationText'}
                        style={subTitle3}
                    >{formatLicencePlate(registration, carModel.getRegistrationCountry())}</Text>
                )}
                {/* car vin */}
                <Text
                    testID={'vinText'}
                    style={[subTitle2, { color: colours.secondaryText }]}
                >{carModel.getVin()}</Text>
            </View>
        </View>
    )
};

/** Pastille d'appairage : point + texte sur un fond teinté (vert si appairée, rouge sinon). */
const PairingPill = ({ status }: { status: PairingStatus }) => {
    const { languageHandler } = useContext(MainContext);
    const isPaired = status === 'paired';
    const color = isPaired ? SECONDARY_COLOUR : RED_COLOUR;
    const backgroundColor = (isPaired ? PRIMARY_COLOUR : RED_COLOUR) + '26';
    return (
        <View testID="pairingPill" style={[styles.pill, { backgroundColor }]}>
            <View style={[styles.pillDot, { backgroundColor: color }]} />
            <Text testID="pairingText" style={[styles.pillText, { color }]}>
                {languageHandler.getTranslation(isPaired ? "paired" : "notPaired")}
            </Text>
        </View>
    );
};

type ImageProps = {
    imageUrl: string;
    carVin: string;
}

enum ViewState {
    LOADING,
    LOADED,
    ERROR
}
const ImageRow = (props: ImageProps) => {
    const isDarkMode = useColorScheme() === 'dark';
    const { imageUrl, carVin } = props;

    const [imageData, setImageData] = useState<string | null>(null);
    const [viewState, setViewState] = useState<ViewState>(ViewState.LOADING);

    // Affichage seul. La confirmation enregistre l’image de la voiture choisie.
    useEffect(() => {
        let active = true;
        fetchVehicleImage(imageUrl).then(data => {
            if (!active) return;
            setImageData(data);
            setViewState(data == null ? ViewState.ERROR : ViewState.LOADED);
        });
        return () => { active = false; };
    }, [carVin, imageUrl]);

    switch (viewState) {
        case ViewState.LOADING: {
            return (
                <ActivityIndicator size='large' />
            );
        }
        case ViewState.ERROR: {
            return (
                <Icon name="error" size={30} color={getBlackColour(isDarkMode)} />
            );
        }
        case ViewState.LOADED: {
            return (
                <Image
                    testID={'addImageRow'}
                    source={{ uri: `data:image/jpeg;base64,${imageData}` }}
                    style={styles.carImage}
                />
            );
        }
    }

};


const styles = StyleSheet.create({
    imageSlot: { width: '34%', maxWidth: 100, aspectRatio: 1, justifyContent: 'center' },
    carRowContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerL
    },
    carMakerLogoContainer:
    {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS,
    },
    carMakerLogo: {
        width: spacerXL,
        height: spacerXL,
        resizeMode: 'contain'
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: spacerS,
        ...surfaces.pill,
        paddingVertical: 3,
        paddingHorizontal: spacerM,
        marginVertical: spacerS,
    },
    pillDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    pillText: {
        fontSize: 12,
        fontWeight: fontWeightBold,
        fontFamily: fontFamilyBold,
    },
    carImage: {
        flex: 1,
        width: '100%',
        height: '100%',
        ...surfaces.inset,
        resizeMode: 'contain'
    }
});

export default CarSelector;