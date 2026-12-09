import { KeyboardAvoidingView, Modal, StyleSheet, useColorScheme, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import commonStyles from "../../../lib/graphics/commonStyle";
import { getGrayBackgroundColour } from "../../../lib/graphics/utils";
import Text from "../CustomText";
import GlassButton from "../../../packages/kelec-model/view/GlassButton";
import { getKeyboardAvoidingView } from "../../../lib/storage/sharedPlatformsData";

type Props = {
    title: string;
    testID: string;
    visible: boolean;
    onClose: () => void;
    children: React.ReactNode;
    /** La feuille remonte au-dessus du clavier (feuille avec des champs de saisie). */
    avoidKeyboard?: boolean;
}

const BottomSheet = (props: Props) => {
    const { title, children, visible, onClose, testID, avoidKeyboard } = props;

    const isDarkMode = useColorScheme() === 'dark';

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
            testID={testID}
        >
            <SafeAreaProvider>
                <KeyboardAvoidingView
                    style={[commonStyles.flex, commonStyles.flexEnd]}
                    behavior={getKeyboardAvoidingView()}
                    enabled={avoidKeyboard === true}
                >
                    {/* haut : la feuille ne monte pas sous la barre d'état ni l'encoche (elle rétrécit, son contenu défile) */}
                    <SafeAreaView edges={['top']} style={[commonStyles.flex, commonStyles.flexEnd]}>
                        <SafeAreaView
                            style={
                                [
                                    {
                                        backgroundColor: getGrayBackgroundColour(isDarkMode),
                                    },
                                    styles.mainView,
                                ]}
                            // gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté
                            edges={['bottom', 'left', 'right']}
                        >
                            <View style={styles.mainViewContent}>
                                <View style={[commonStyles.rowFlex, { justifyContent: 'space-between', alignItems: 'center' }]}>
                                    <Text style={[commonStyles.bottomSheetTitle, styles.title]}>{title}</Text>
                                    <GlassButton
                                        testID={testID + "CloseButton"}
                                        icon="close"
                                        iconSize={30}
                                        onPress={onClose}
                                        glassStyle={styles.glassCloseButton}
                                    />
                                </View>
                                {children}
                            </View>
                        </SafeAreaView>
                    </SafeAreaView>
                </KeyboardAvoidingView>
            </SafeAreaProvider>
        </Modal>
    )
};

const styles = StyleSheet.create({
    mainView: {
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 12,
        },
        shadowOpacity: 1,
        shadowRadius: 16.00,
        elevation: 24,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        marginTop: 10,
        // rétrécit (contenu défilant) au lieu de dépasser de l'écran
        flexShrink: 1,
    },
    // le titre passe à la ligne au lieu de pousser le bouton fermer hors de l'écran
    title: {
        flexShrink: 1,
        marginRight: 10,
    },
    glassCloseButton: {
        padding: 6,
        borderRadius: 999,
    },
    mainViewContent: {
        paddingHorizontal: 15,
        paddingTop: 15,
        flexShrink: 1,
    },
})

export default BottomSheet;