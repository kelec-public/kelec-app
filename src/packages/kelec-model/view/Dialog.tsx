import { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../screen/Common/CustomText";
import { Fonts } from "../../../../theme/typography";
import { BLACK_COLOUR, NEUTRAL_200, NEUTRAL_400, WHITE_COLOUR } from "../lib/colours";

type Props = {
    readonly visible: boolean;
    /** Icône MaterialCommunityIcons avant le titre. */
    readonly icon: string;
    /** Titre déjà traduit. */
    readonly title: string;
    readonly onClose: () => void;
    /** testID de la croix de fermeture. */
    readonly closeTestID: string;
    readonly children: ReactNode;
    /** Boutons en bas de la fenêtre. */
    readonly actions: ReactNode;
}

/**
 * Fenêtre centrée sur fond assombri : titre avec icône, croix pour fermer, contenu, puis les boutons.
 * Toucher en dehors de la fenêtre la ferme aussi. Utilisée pour renommer / supprimer une voiture
 * et pour les questions posées à l'utilisateur.
 */
function Dialog({ visible, icon, title, onClose, closeTestID, children, actions }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colour = BLACK_COLOUR(isDarkMode);

    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <Pressable style={styles.backdrop} onPress={onClose}>
                    {/* l'intérieur de la fenêtre ne ferme pas */}
                    <Pressable
                        style={[styles.card, { backgroundColor: WHITE_COLOUR(isDarkMode), borderColor: isDarkMode ? NEUTRAL_400 : NEUTRAL_200 }]}
                        onPress={() => { }}
                    >
                        <View style={styles.header}>
                            <Icon name={icon} size={16} color={colour} />
                            <Text style={[styles.title, { color: colour }]} numberOfLines={1}>{title}</Text>
                            <TouchableOpacity testID={closeTestID} onPress={onClose} hitSlop={10}>
                                <Icon name="close" size={28} color={colour} />
                            </TouchableOpacity>
                        </View>
                        {children}
                        {actions}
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

export default Dialog;
