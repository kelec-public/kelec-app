import { useContext, useEffect, useState } from "react";
import { StyleSheet, TextInput, useColorScheme } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import { Fonts } from "../../../../theme/typography";
import { BLACK_COLOUR } from "../../kelec-model/lib/colours";
import CarDialog from "./CarDialog";
import { borderColour } from "./profileStyles";

type Props = {
    readonly visible: boolean;
    readonly currentName: string;
    readonly onCancel: () => void;
    readonly onConfirm: (name: string) => void;
}

/** Fenêtre « Renommer » : un champ prérempli avec le nom actuel. */
function RenameCarDialog({ visible, currentName, onCancel, onConfirm }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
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
                style={[styles.input, { color: BLACK_COLOUR(isDarkMode), borderColor: borderColour(isDarkMode) }]}
            />
        </CarDialog>
    );
}

const styles = StyleSheet.create({
    input: {
        height: 40,
        paddingHorizontal: 8,
        borderWidth: 1,
        borderRadius: 3,
        fontFamily: Fonts.regular,
        fontSize: 16,
    },
});

export default RenameCarDialog;
