import { StyleSheet, View, useColorScheme } from "react-native";
import { useTheme } from "@react-navigation/native";
import CarModel from "../../../lib/clients/cars/carModel";
import CarIdentity from "./CarIdentity";
import CarActions from "./CarActions";
import CarImage from "./CarImage";
import { borderColour } from "./profileStyles";

type Props = {
    readonly carModel: CarModel;
    readonly onRename: (name: string) => void;
    readonly onDelete: () => void;
}

/** Grande carte de la première voiture du garage : image à gauche, nom et actions à droite. */
function FeaturedCarCard({ carModel, onRename, onDelete }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();

    return (
        <View
            testID="profileFeaturedCar"
            style={[styles.card, { backgroundColor: theme.colors.primaryContainer, borderColor: borderColour(isDarkMode) }]}
        >
            <CarImage vin={carModel.getVin()} style={styles.image} />
            <View style={styles.details}>
                <CarIdentity carModel={carModel} />
                <CarActions carModel={carModel} onRename={onRename} onDelete={onDelete} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 2,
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
