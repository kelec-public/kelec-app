import { useEffect, useRef, useState } from "react";
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, StyleSheet, useColorScheme, useWindowDimensions, View } from "react-native";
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

/** La feuille prend la hauteur de son contenu, sans dépasser cette part de l'écran (au-delà, le contenu défile). */
const MAX_HEIGHT_RATIO = 0.85;

const BottomSheet = (props: Props) => {
    const { title, children, visible, onClose, testID, avoidKeyboard } = props;

    const isDarkMode = useColorScheme() === 'dark';
    const { height } = useWindowDimensions();

    // 0 : fermée, 1 : ouverte. Le fond assombri apparaît en fondu et la feuille monte depuis le bas ;
    // à la fermeture, la fenêtre reste affichée jusqu'à la fin de l'animation inverse.
    const progress = useRef(new Animated.Value(0)).current;
    const [isMounted, setIsMounted] = useState(visible);
    useEffect(() => {
        if (visible) setIsMounted(true);
        const animation = Animated.timing(progress, {
            toValue: visible ? 1 : 0,
            duration: visible ? 300 : 220,
            easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
            useNativeDriver: true,
        });
        animation.start(({ finished }) => {
            if (finished && !visible) setIsMounted(false);
        });
        return () => animation.stop();
    }, [visible, progress]);
    const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] });

    // pendant la fermeture, le contenu reste celui de la feuille ouverte (le parent peut déjà l'avoir retiré)
    const shownChildren = useRef(children);
    if (visible) shownChildren.current = children;

    return (
        <Modal
            animationType="none"
            transparent={true}
            visible={isMounted}
            onRequestClose={onClose}
            testID={testID}
        >
            <SafeAreaProvider>
                {/* toucher le fond assombri ferme la feuille */}
                <Animated.View style={[styles.backdrop, { opacity: progress }]}>
                    <Pressable
                        testID={testID + "Backdrop"}
                        style={commonStyles.flex}
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel={title}
                    />
                </Animated.View>
                <KeyboardAvoidingView
                    pointerEvents="box-none"
                    style={[commonStyles.flex, commonStyles.flexEnd]}
                    behavior={getKeyboardAvoidingView()}
                    enabled={avoidKeyboard === true}
                >
                    {/* haut : la feuille ne monte pas sous la barre d'état ni l'encoche (elle rétrécit, son contenu défile) */}
                    <SafeAreaView pointerEvents="box-none" edges={['top']} style={[commonStyles.flex, commonStyles.flexEnd]}>
                        <Animated.View style={[styles.slide, { maxHeight: height * MAX_HEIGHT_RATIO, transform: [{ translateY }] }]}>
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
                                    {shownChildren.current}
                                </View>
                            </SafeAreaView>
                        </Animated.View>
                    </SafeAreaView>
                </KeyboardAvoidingView>
            </SafeAreaProvider>
        </Modal>
    )
};

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    slide: {
        // rétrécit avec la feuille (contenu défilant) au lieu de dépasser de l'écran
        flexShrink: 1,
    },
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