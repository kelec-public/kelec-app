import { Fragment, useContext } from "react";
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from '@react-navigation/native';
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import Button from '../../kelec-model/view/Button';
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { title1 } from "../../kelec-model/view/Titles";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { settingsStyles } from "./settingsStyles";

export type Choice<T> = {
    readonly value: T;
    readonly label: string;
    readonly testID: string;
};

type ContentProps<T> = {
    readonly title: string;
    readonly choices: Choice<T>[];
    readonly selected: T;
    readonly onSelect: (value: T) => void;
    readonly onClose: () => void;
}

type Props<T> = ContentProps<T> & {
    readonly visible: boolean;
}

/** Choix d'une valeur dans une liste (ex. décalage horaire des charges programmées, thème). */
function ChoiceModal<T>({ visible, ...props }: Props<T>): React.JSX.Element {
    return (
        <Modal animationType="slide" visible={visible} onRequestClose={props.onClose}>
            {/* les marges de l'écran se lisent sous un SafeAreaProvider propre à la modale */}
            <SafeAreaProvider>
                <ChoiceModalContent {...props} />
            </SafeAreaProvider>
        </Modal>
    );
}

/** Les choix sont des lignes regroupées dans une carte, comme les réglages ; une coche marque la valeur choisie. */
function ChoiceModalContent<T>({ title, choices, selected, onSelect, onClose }: ContentProps<T>): React.JSX.Element {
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
                <ScrollView>
                    <View style={[surfaces.card, { backgroundColor: colours.card }]}>
                        {choices.map((choice, index) => {
                            const isSelected = choice.value === selected;
                            return (
                                <Fragment key={choice.testID}>
                                    <TouchableOpacity
                                        onPress={() => onSelect(choice.value)}
                                        testID={choice.testID}
                                        accessibilityRole="radio"
                                        accessibilityState={{ checked: isSelected }}
                                        style={styles.row}
                                    >
                                        <Text style={[settingsStyles.title, styles.label, { color: colours.text }]}>{choice.label}</Text>
                                        {isSelected && <Icon name="check" size={20} color={PRIMARY_COLOUR} />}
                                    </TouchableOpacity>
                                    {index !== choices.length - 1 && (
                                        <View style={[styles.separator, { backgroundColor: colours.separator }]} />
                                    )}
                                </Fragment>
                            );
                        })}
                    </View>
                </ScrollView>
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
    row: {
        ...settingsStyles.row,
        minHeight: 50,
        justifyContent: 'space-between',
    },
    label: {
        flexShrink: 1,
    },
    separator: {
        ...surfaces.divider,
        marginHorizontal: cardSpacing.inset,
    },
    footer: {
        paddingHorizontal: cardSpacing.inset,
        paddingTop: cardSpacing.gap,
    },
});

export default ChoiceModal;
