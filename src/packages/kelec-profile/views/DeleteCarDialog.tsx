import { useContext } from "react";
import { StyleSheet, useColorScheme } from "react-native";
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import { Fonts } from "../../../../theme/typography";
import { BLACK_COLOUR } from "../../kelec-model/lib/colours";
import CarDialog from "./CarDialog";

type Props = {
    readonly visible: boolean;
    readonly onCancel: () => void;
    readonly onConfirm: () => void;
}

/** Fenêtre « Supprimer » : demande de confirmation. */
function DeleteCarDialog({ visible, onCancel, onConfirm }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const { languageHandler } = useContext(MainContext);

    return (
        <CarDialog
            visible={visible}
            icon="trash-can-outline"
            title={languageHandler.getTranslation("deleteVehicle")}
            testIDPrefix="deleteCarModal"
            onClose={onCancel}
            onConfirm={onConfirm}
        >
            <Text style={[styles.message, { color: BLACK_COLOUR(isDarkMode) }]}>{languageHandler.getTranslation("deleteVehicleMessage")}</Text>
        </CarDialog>
    );
}

const styles = StyleSheet.create({
    message: {
        fontFamily: Fonts.regular,
        fontSize: 14,
    },
});

export default DeleteCarDialog;
