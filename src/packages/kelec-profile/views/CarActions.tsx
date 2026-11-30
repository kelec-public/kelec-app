import { useContext, useState } from "react";
import { StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import CarModel from "../../../lib/clients/cars/carModel";
import { getBlackColour } from "../../../lib/graphics/utils";
import { Fonts } from "../../../../theme/typography";
import RenameCarDialog from "./RenameCarDialog";
import DeleteCarDialog from "./DeleteCarDialog";
import { borderColour } from "./profileStyles";

type Props = {
    readonly carModel: CarModel;
    readonly onRename: (name: string) => void;
    readonly onDelete: () => void;
}

/** Boutons « Renommer » et « Supprimer » d'une voiture, l'un sous l'autre. */
function CarActions({ carModel, onRename, onDelete }: Props): React.JSX.Element {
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
    const isDarkMode = useColorScheme() === 'dark';
    return (
        <TouchableOpacity
            testID={testID}
            onPress={onPress}
            style={[styles.button, { borderColor: borderColour(isDarkMode) }]}
        >
            <Icon name={icon} size={15} color={getBlackColour(isDarkMode)} />
            <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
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
        minHeight: 28,
        paddingHorizontal: 8,
        borderWidth: 1,
        borderRadius: 6,
    },
    label: {
        fontFamily: Fonts.regular,
        fontSize: 12,
        flexShrink: 1,
    },
});

export default CarActions;
