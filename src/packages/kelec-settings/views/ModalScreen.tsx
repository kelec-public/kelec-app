import { useContext } from "react";
import { Modal, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from '@react-navigation/native';
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import Button from '../../kelec-model/view/Button';
import { title1 } from "../../kelec-model/view/Titles";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";

type Props = {
    readonly visible: boolean;
    /** Titre déjà traduit. */
    readonly title: string;
    readonly onClose: () => void;
    readonly children: React.ReactNode;
};

/** Écran plein des réglages ouvert par-dessus l'onglet : titre, contenu défilant, bouton « Retour » en bas. */
function ModalScreen({ visible, ...props }: Props): React.JSX.Element {
    return (
        <Modal animationType="slide" visible={visible} onRequestClose={props.onClose}>
            {/* les marges de l'écran se lisent sous un SafeAreaProvider propre à la modale */}
            <SafeAreaProvider>
                <ModalScreenContent {...props} />
            </SafeAreaProvider>
        </Modal>
    );
}

function ModalScreenContent({ title, onClose, children }: Omit<Props, 'visible'>): React.JSX.Element {
    const colours = useSurfaceColours();
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    // en bas : la marge de l'appareil (barre d'accueil) ou 20, pas les deux
    const { bottom } = useSafeAreaInsets();

    return (
        <SafeAreaView
            edges={['top', 'left', 'right']}
            style={[styles.container, { backgroundColor: colours.background }]}>
            <View style={styles.content}>
                <Text style={[title1, styles.title, { color: colours.text }]}>{title}</Text>
                <ScrollView>{children}</ScrollView>
            </View>
            <View style={[styles.footer, { paddingBottom: Math.max(bottom, 20) }]}>
                <Button
                    testID='addBackButton'
                    buttonStyle={{ ...theme.buttons.primary, radius: surfaces.pill.borderRadius }}
                    text={languageHandler.getTranslation("back")}
                    onPress={onClose}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'space-between',
    },
    content: {
        flexShrink: 1,
        paddingHorizontal: cardSpacing.inset,
        paddingTop: cardSpacing.inset,
        gap: cardSpacing.gap,
    },
    title: {
        flexShrink: 1,
    },
    footer: {
        paddingHorizontal: cardSpacing.inset,
        paddingTop: cardSpacing.gap,
    },
});

export default ModalScreen;
