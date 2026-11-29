import { useContext } from "react";
import { StyleSheet, View, useColorScheme } from "react-native";
import { useTheme } from "@react-navigation/native";
import MainContext from "../../../lib/Contexts/MainContext";
import Button from "../../kelec-model/view/Button";
import GlassButton from "../../kelec-model/view/GlassButton";
import { borderColour } from "./profileStyles";

/** Hauteur des deux boutons (celle de `Button`). */
export const ACTION_HEIGHT = 50;

type Props = {
    readonly canReorder: boolean;
    readonly onAddCar: () => void;
    readonly onReorder: () => void;
}

/**
 * Boutons flottants en bas de la page compte, sans panneau : « Ajouter un véhicule » (bouton plein, opaque)
 * et, avec plusieurs voitures, « Modifier l'ordre » en verre (iOS 26+), comme la barre d'onglets juste en dessous.
 */
function ProfileActionsBar({ canReorder, onAddCar, onReorder }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);

    return (
        <View style={styles.bar}>
            <View style={styles.add}>
                <Button
                    testID="profileViewAddCarButton"
                    text={languageHandler.getTranslation("addACar")}
                    icon="add"
                    iconPosition="start"
                    onPress={onAddCar}
                />
            </View>
            {canReorder && (
                <GlassButton
                    testID="profileViewReorderButton"
                    icon="swap-vert"
                    iconSize={24}
                    onPress={onReorder}
                    glassStyle={styles.reorder}
                    fallbackStyle={[
                        styles.reorder,
                        styles.reorderFallback,
                        { backgroundColor: theme.colors.primaryContainer, borderColor: borderColour(isDarkMode) },
                    ]}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    add: {
        flex: 1,
    },
    reorder: {
        width: ACTION_HEIGHT,
        height: ACTION_HEIGHT,
        borderRadius: ACTION_HEIGHT / 2,
    },
    reorderFallback: {
        borderWidth: 1,
    },
});

export default ProfileActionsBar;
