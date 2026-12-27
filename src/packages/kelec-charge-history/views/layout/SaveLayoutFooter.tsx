import { useContext } from "react";
import { Platform, StyleSheet } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";
import MainContext from "../../../../lib/Contexts/MainContext";
import Button from "../../../kelec-model/view/Button";
import { spacerM } from "../../../kelec-model/view/Spacers";
import { cardSpacing } from "../../../kelec-model/view/surfaces";

/** iOS : la barre d'onglets flotte par-dessus l'écran, sa hauteur est dans la marge du bas ; Android : l'écran s'arrête au-dessus. */
const FOOTER_EDGES: Edge[] = Platform.OS === 'ios' ? ['bottom'] : [];

/** « Enregistrer », fixé en bas d'une personnalisation (historique ou détail d'une charge) : enregistre et quitte. */
function SaveLayoutFooter({ onSave }: { readonly onSave: () => void }): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);
    return (
        <SafeAreaView edges={FOOTER_EDGES} style={styles.footer}>
            <Button testID="saveLayoutButton" text={languageHandler.getTranslation("saveChargeEdits")} onPress={onSave} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    footer: {
        paddingHorizontal: cardSpacing.inset,
        paddingVertical: spacerM,
    },
});

export default SaveLayoutFooter;
