import { useContext } from "react";
import { StyleSheet } from "react-native";
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import { Fonts } from "../../../../theme/typography";
import { useSurfaceColours } from "../../kelec-model/view/surfaces";
import CarDialog from "./CarDialog";

type Props = {
    readonly visible: boolean;
    readonly onCancel: () => void;
    readonly onConfirm: () => void;
}

/** Fenêtre « Supprimer » : demande de confirmation. */
function DeleteCarDialog({ visible, onCancel, onConfirm }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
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
            <Text style={[styles.message, { color: colours.text }]}>{languageHandler.getTranslation("deleteVehicleMessage")}</Text>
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
