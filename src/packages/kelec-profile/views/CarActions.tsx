import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { useContext, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import CarModel from "../../../lib/clients/cars/carModel";
import { Fonts } from "../../../../theme/typography";
import RenameCarDialog from "./RenameCarDialog";
import DeleteCarDialog from "./DeleteCarDialog";

type Props = {
    readonly carModel: CarModel;
    readonly onRename: (name: string) => void;
    readonly onDelete: () => void;
    readonly onChangeImage: () => void;
}

/** Boutons « Renommer », « Image » (photo de l'utilisateur) et « Supprimer » d'une voiture, l'un sous l'autre. */
function CarActions({ carModel, onRename, onDelete, onChangeImage }: Props): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);
    const [isRenaming, setIsRenaming] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    return (
        <View style={styles.actions}>
            <RenameCarDialog
                visible={isRenaming}
                currentName={carModel.getModel()}
                onCancel={() => setIsRenaming(false)}
                onConfirm={name => {
                    setIsRenaming(false);
                    onRename(name);
                }}
            />
            <DeleteCarDialog
                visible={isDeleting}
                onCancel={() => setIsDeleting(false)}
                onConfirm={() => {
                    setIsDeleting(false);
                    onDelete();
                }}
            />
            <CarActionButton
                testID="renameCarOpenButton"
                icon="pencil-outline"
                label={languageHandler.getTranslation("renameCar")}
                onPress={() => setIsRenaming(true)}
            />
            <CarActionButton
                testID="changeCarImageButton"
                icon="image-edit-outline"
                label={languageHandler.getTranslation("carImage")}
                onPress={onChangeImage}
            />
            <CarActionButton
                testID="deleteTheCar"
                icon="trash-can-outline"
                label={languageHandler.getTranslation("deleteVehicle")}
                onPress={() => setIsDeleting(true)}
            />
        </View>
    );
}

type ButtonProps = {
    readonly testID: string;
    readonly icon: string;
    readonly label: string;
    readonly onPress: () => void;
}

function CarActionButton({ testID, icon, label, onPress }: ButtonProps): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <TouchableOpacity
            testID={testID}
            onPress={onPress}
            style={[styles.button, { backgroundColor: colours.surface }]}
        >
            <Icon name={icon} size={15} color={colours.text} />
            <Text style={[styles.label, { color: colours.text }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    actions: {
        gap: 5,
    },
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        minHeight: 34,
        paddingHorizontal: 8,
        ...surfaces.pill,
    },
    label: {
        fontFamily: Fonts.regular,
        fontSize: 12,
        flexShrink: 1,
    },
});

export default CarActions;
