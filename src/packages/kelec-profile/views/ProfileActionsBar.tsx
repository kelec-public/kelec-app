import { useContext } from "react";
import { StyleSheet, View, useColorScheme } from "react-native";
import { useTheme } from "@react-navigation/native";
import MainContext from "../../../lib/Contexts/MainContext";
import Button from "../../kelec-model/view/Button";
import { NEUTRAL_100 } from "../../kelec-model/lib/colours";

type Props = {
    readonly canReorder: boolean;
    readonly onAddCar: () => void;
    readonly onReorder: () => void;
}

/** Barre posée en bas de la page compte : « Ajouter un véhicule » et, avec plusieurs voitures, « Modifier l'ordre ». */
function ProfileActionsBar({ canReorder, onAddCar, onReorder }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);

    return (
        <View style={[styles.bar, isDarkMode ? styles.barDark : styles.barLight]}>
            <View style={styles.add}>
                <Button
                    testID="profileViewAddCarButton"
                    text={languageHandler.getTranslation("addACar")}
                    icon="add"
                    onPress={onAddCar}
                />
            </View>
            {canReorder && (
                <View style={styles.reorder}>
                    <Button
                        testID="profileViewReorderButton"
                        buttonStyle={theme.buttons.neutral}
                        icon="swap-vert"
                        onPress={onReorder}
                    />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        gap: 10,
        padding: 12,
        borderWidth: 1,
        borderRadius: 2,
    },
    barLight: {
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
        borderColor: NEUTRAL_100,
    },
    barDark: {
        backgroundColor: 'rgba(28, 28, 28, 0.85)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    add: {
        flex: 1,
    },
    reorder: {
        width: 64,
    },
});

export default ProfileActionsBar;
