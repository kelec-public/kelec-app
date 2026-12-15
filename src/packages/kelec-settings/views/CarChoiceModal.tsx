import { StyleSheet, View } from "react-native";
import CarModel from "../../../lib/clients/cars/carModel";
import { CarRow } from "../../kelec-garage";
import { cardSpacing } from "../../kelec-model/view/surfaces";
import ModalScreen from "./ModalScreen";

type Props = {
    readonly visible: boolean;
    /** Titre déjà traduit. */
    readonly title: string;
    readonly cars: CarModel[];
    readonly onSelect: (vin: string) => void;
    readonly onClose: () => void;
    /** Préfixe des `testID` : une ligne par voiture, `<testIDPrefix><vin>`. */
    readonly testIDPrefix: string;
};

/** Choix d'une voiture (ex. pour ses tarifs) : une carte par voiture, avec sa photo. */
function CarChoiceModal({ visible, title, cars, onSelect, onClose, testIDPrefix }: Props): React.JSX.Element {
    return (
        <ModalScreen visible={visible} title={title} onClose={onClose}>
            <View style={styles.list}>
                {cars.map(car => (
                    <CarRow
                        key={car.getVin()}
                        testID={testIDPrefix + car.getVin()}
                        carModel={car}
                        onPress={() => onSelect(car.getVin())}
                    />
                ))}
            </View>
        </ModalScreen>
    );
}

const styles = StyleSheet.create({
    list: {
        gap: cardSpacing.gap,
    },
});

export default CarChoiceModal;
