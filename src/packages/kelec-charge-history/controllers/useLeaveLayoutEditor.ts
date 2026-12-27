import { useContext } from "react";
import { Alert } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";

type Options = {
    readonly isDirty: boolean;
    readonly save: () => void;
    /** Quitte la personnalisation ; ce qui n'est pas enregistré est perdu. */
    readonly leave: () => void;
};

/**
 * Sortie d'une personnalisation, la même pour l'historique et le détail d'une charge : « Enregistrer » enregistre et quitte ;
 * le retour quitte aussitôt s'il n'y a rien à enregistrer, sinon il demande quoi faire des changements.
 */
export function useLeaveLayoutEditor({ isDirty, save, leave }: Options) {
    const { languageHandler } = useContext(MainContext);

    const saveAndLeave = () => {
        if (isDirty) save();
        leave();
    };
    const requestLeave = () => {
        if (!isDirty) {
            leave();
            return;
        }
        Alert.alert(languageHandler.getTranslation("unsavedLayoutTitle"), undefined, [
            { text: languageHandler.getTranslation("cancel"), style: 'cancel' },
            { text: languageHandler.getTranslation("leaveWithoutSaving"), style: 'destructive', onPress: leave },
            { text: languageHandler.getTranslation("saveChargeEdits"), onPress: saveAndLeave },
        ]);
    };

    return { saveAndLeave, requestLeave };
}
