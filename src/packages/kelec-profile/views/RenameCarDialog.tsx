import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { useContext, useEffect, useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import { Fonts } from "../../../../theme/typography";
import CarDialog from "./CarDialog";

type Props = {
    readonly visible: boolean;
    readonly currentName: string;
    readonly onCancel: () => void;
    readonly onConfirm: (name: string) => void;
}

/** Fenêtre « Renommer » : un champ prérempli avec le nom actuel. */
function RenameCarDialog({ visible, currentName, onCancel, onConfirm }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const [name, setName] = useState(currentName);

    // repart du nom actuel à chaque ouverture
    useEffect(() => {
        if (visible) setName(currentName);
    }, [visible, currentName]);

    return (
        <CarDialog
            visible={visible}
            icon="pencil-outline"
            title={languageHandler.getTranslation("renameCar")}
            testIDPrefix="carNameModal"
            onClose={onCancel}
            onConfirm={() => onConfirm(name)}
        >
            <TextInput
                testID="carNameInput"
                value={name}
                onChangeText={setName}
                style={[styles.input, { color: colours.text, borderColor: colours.border }]}
            />
        </CarDialog>
    );
}

const styles = StyleSheet.create({
    input: {
        height: 40,
        paddingHorizontal: 8,
        borderWidth: 1,
        ...surfaces.inset,
        fontFamily: Fonts.regular,
        fontSize: 16,
    },
});

export default RenameCarDialog;
