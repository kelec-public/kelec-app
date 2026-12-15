import { View, Image, StyleSheet } from "react-native";
import Text from "../../../../../screen/Common/CustomText";
import { CarMaker } from "../../../../../lib/clients/accounts/account";
import { getCarMakerLogo } from "../../../../kelec-model/lib/logos";
import { useContext } from "react";
import MainContext from "../../../../../lib/Contexts/MainContext";
import StepLayout from "../../../../kelec-model/view/StepLayout";
import { SELECTABLE_CAR_MAKERS } from "../../../models/carMakers";
import { ViewsAvailable } from "../../../../../Main";
import KelecCard from "../../../../kelec-model/view/Card";
import { cardSpacing, surfaces, useSurfaceColours } from "../../../../kelec-model/view/surfaces";
import { spacerXXL } from "../../../../kelec-model/view/Spacers";

type Props = {
    selectedCarMaker?: CarMaker;
    setSelectedCarMaker: (carMaker?: CarMaker) => void;
    navigation?: any;
}

const CarMakerSelectView = (props: Props) => {
    const { selectedCarMaker, setSelectedCarMaker, navigation } = props;
    const { currentUser, languageHandler, setCurrentView } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    const colours = useSurfaceColours();

    const carMakerRow = (carMakerElem: { brand: CarMaker; display: string }, isSelected: boolean) => {
        return <KelecCard
            variant="surface"
            isSelected={isSelected}
            onPress={() => {
                setSelectedCarMaker(carMakerElem.brand);
            }}
            key={carMakerElem.brand}
            testID={carMakerElem.brand + "Logo"}
        >
            <Image
                style={styles.logo}
                source={getCarMakerLogo(carMakerElem.brand, colours.isDarkMode)}
            />
            <Text style={[surfaces.sectionTitle, { color: colours.text }]}>{carMakerElem.display}</Text>
        </KelecCard>
    }

    return (
        <StepLayout
            variant="surface"
            testID="carMakerSelectView"
            title={t("addCar")}
            subtitle={t("theCarBrand")}
            helpText={t("selectTheCarBrand")}
            nextLabel={t("next")}
            onNext={() => {
                if (selectedCarMaker) {
                    navigation.navigate("CredentialsView", { selectedCarMaker: selectedCarMaker });
                }
            }}
            // fermeture seulement s'il y a déjà une voiture à afficher
            onDismiss={currentUser?.getCars().length > 0 ? () => setCurrentView(ViewsAvailable.LOGGEDIN) : undefined}
        >
            <View
                style={{
                    gap: cardSpacing.gap
                }}
            >
                {
                    SELECTABLE_CAR_MAKERS.map((carMakerElem) => {
                        const isSelected = selectedCarMaker === carMakerElem.brand;
                        return (
                            carMakerRow(carMakerElem, isSelected)
                        )
                    })
                }
            </View>
        </StepLayout>
    );
};

const styles = StyleSheet.create({
    logo: { width: spacerXXL, height: spacerXXL, resizeMode: 'contain' },
});

export default CarMakerSelectView;