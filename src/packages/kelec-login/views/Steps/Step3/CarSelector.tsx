import { cardSpacing, surfaces, useSurfaceColours } from "../../../../kelec-model/view/surfaces";
import { View, Image, useColorScheme, ActivityIndicator, StyleSheet } from "react-native";
import CarModel from "../../../../../lib/clients/cars/carModel";
import Text from "../../../../../screen/Common/CustomText";
import { capitlizeFirstLetter, getBlackColour } from "../../../../../lib/graphics/utils";
import { getCarMakerLogo } from "../../../../kelec-model/lib/logos";
import { useContext, useEffect, useState } from "react";
import Icon from "react-native-vector-icons/MaterialIcons";
import { spacerM, spacerS } from "../../../../kelec-model/view/Spacers";
import KelecCard from "../../../../kelec-model/view/Card";
import { title2 } from "../../../../kelec-model/view/Titles";
import { fetchVehicleImage } from "../../../services/vehicleImages";
import { formatLicencePlate } from "../../../../kelec-licence-plate";
import { ListedVehicle, PairingStatus, pairingStatus } from "../../../models/listedVehicle";
import MainContext from "../../../../../lib/Contexts/MainContext";
import { RED_COLOUR } from "../../../../kelec-model/lib/colours";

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
    /** undefined : aucun état affiché (constructeur sans connectedStatus). */
    pairing?: PairingStatus;
}

const CarRow = (props: CarRowProps) => {
    const colours = useSurfaceColours();
    const { carModel, pairing } = props;
    const registration = carModel.getRegistrationNumber();

    return (
        <View style={styles.vehicle}>
            <View style={styles.identity}>
                <View style={styles.details}>
                    <View style={styles.maker}>
                        <Image
                            source={getCarMakerLogo(carModel.getCarmaker(), colours.isDarkMode)}
                            style={styles.logo}
                        />
                        <Text style={[styles.caption, { color: colours.secondaryText }]}>
                            {capitlizeFirstLetter(carModel.getCarmaker())}
                        </Text>
                    </View>
                    <Text style={[title2, { color: colours.text }]}>{carModel.getModel()}</Text>
                    {!!registration && (
                        <Text testID="registrationText" style={{ color: colours.text }}>
                            {formatLicencePlate(registration, carModel.getRegistrationCountry())}
                        </Text>
                    )}
                </View>
                <View style={styles.imageSlot}>
                    <ImageRow imageUrl={carModel.getImageUrl()} carVin={carModel.getVin()} />
                </View>
            </View>
            <View style={[styles.metadata, { borderTopColor: colours.separator }]}>
                <Text testID="vinText" style={[styles.caption, { color: colours.secondaryText }]}>
                    {carModel.getVin()}
                </Text>
                {pairing !== undefined && <PairingLabel status={pairing} />}
            </View>
        </View>
    );
};

const PairingLabel = ({ status }: { status: PairingStatus }) => {
    const { languageHandler } = useContext(MainContext);
    const colours = useSurfaceColours();
    const isPaired = status === 'paired';
    return (
        <View testID="pairingPill" style={styles.pairing}>
            <Icon name={isPaired ? 'link' : 'link-off'} size={16} color={isPaired ? colours.secondaryText : RED_COLOUR} />
            <Text testID="pairingText" style={[styles.caption, { color: isPaired ? colours.secondaryText : colours.text }]}>
                {languageHandler.getTranslation(status)}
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
    vehicle: { flex: 1, gap: spacerM },
    identity: { flexDirection: 'row', alignItems: 'center', gap: spacerM },
    details: { flex: 1, gap: spacerS },
    maker: { flexDirection: 'row', alignItems: 'center', gap: spacerS },
    logo: { width: 18, height: 18, resizeMode: 'contain' },
    imageSlot: { width: '42%', maxWidth: 150, aspectRatio: 1.4, justifyContent: 'center' },
    metadata: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacerM,
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingTop: spacerM,
    },
    pairing: { flexDirection: 'row', alignItems: 'center', gap: spacerS, maxWidth: '100%' },
    caption: { fontSize: 12, flexShrink: 1 },
    carImage: {
        flex: 1,
        width: '100%',
        height: '100%',
        ...surfaces.inset,
        resizeMode: 'contain'
    }
});

export default CarSelector;