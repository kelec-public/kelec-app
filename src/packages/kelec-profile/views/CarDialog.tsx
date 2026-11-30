import { ReactNode, useContext } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import { Fonts } from "../../../../theme/typography";
import Button from "../../kelec-model/view/Button";
import { BLACK_COLOUR, WHITE_COLOUR } from "../../kelec-model/lib/colours";
import { borderColour } from "./profileStyles";

type Props = {
    readonly visible: boolean;
    readonly icon: string;
    readonly title: string;
    readonly onClose: () => void;
    readonly onConfirm: () => void;
    /** testID du bouton « Confirmer » ; le bouton de fermeture (croix) prend le même préfixe avec « Cancel ». */
    readonly testIDPrefix: string;
    readonly children: ReactNode;
}

/**
 * Fenêtre d'une action sur une voiture (renommer, supprimer) : titre avec icône, croix pour fermer,
 * contenu, puis un seul bouton « Confirmer ». Toucher en dehors de la fenêtre la ferme aussi.
 */
function CarDialog({ visible, icon, title, onClose, onConfirm, testIDPrefix, children }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const { languageHandler } = useContext(MainContext);
    const colour = BLACK_COLOUR(isDarkMode);

    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <Pressable style={styles.backdrop} onPress={onClose}>
                    {/* l'intérieur de la fenêtre ne ferme pas */}
                    <Pressable
                        style={[styles.card, { backgroundColor: WHITE_COLOUR(isDarkMode), borderColor: borderColour(isDarkMode) }]}
                        onPress={() => { }}
                    >
                        <View style={styles.header}>
                            <Icon name={icon} size={16} color={colour} />
                            <Text style={[styles.title, { color: colour }]} numberOfLines={1}>{title}</Text>
                            <TouchableOpacity testID={testIDPrefix + 'Cancel'} onPress={onClose} hitSlop={10}>
                                <Icon name="close" size={28} color={colour} />
                            </TouchableOpacity>
                        </View>
                        {children}
                        <Button
                            testID={testIDPrefix + 'Confirm'}
                            text={languageHandler.getTranslation("confirm")}
                            onPress={onConfirm}
                        />
                    </Pressable>
                </Pressable>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    backdrop: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    card: {
        width: '100%',
        maxWidth: 360,
        gap: 15,
        padding: 24,
        borderWidth: 2,
        borderRadius: 5,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    title: {
        flex: 1,
        fontFamily: Fonts.bold,
        fontSize: 18,
    },
});

export default CarDialog;
