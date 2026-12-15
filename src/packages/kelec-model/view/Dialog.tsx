import { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Text from "../../../screen/Common/CustomText";
import { cardSpacing, surfaces, useSurfaceColours } from "./surfaces";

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
    const colours = useSurfaceColours();
    const colour = colours.text;

    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <Pressable style={styles.backdrop} onPress={onClose}>
                    {/* l'intérieur de la fenêtre ne ferme pas */}
                    <Pressable
                        style={[styles.card, { backgroundColor: colours.card }]}
                        onPress={() => { }}
                    >
                        <View style={styles.header}>
                            <Icon name={icon} size={16} color={colour} />
                            <Text style={[styles.title, { color: colour }]}>{title}</Text>
                            <TouchableOpacity testID={closeTestID} onPress={onClose} hitSlop={10}>
                                <Icon name="close" size={24} color={colours.secondaryText} />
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
        padding: cardSpacing.inset,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    card: {
        width: '100%',
        maxWidth: 360,
        ...surfaces.card,
        gap: cardSpacing.gap,
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    title: {
        ...surfaces.sectionTitle,
        flex: 1,
        fontSize: 18,
    },
});

export default Dialog;
