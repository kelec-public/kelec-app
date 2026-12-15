import { Fragment } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../screen/Common/CustomText";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { settingsStyles } from "./settingsStyles";
import ModalScreen from "./ModalScreen";

export type Choice<T> = {
    readonly value: T;
    readonly label: string;
    readonly testID: string;
};

type Props<T> = {
    readonly visible: boolean;
    readonly title: string;
    readonly choices: Choice<T>[];
    readonly selected: T;
    readonly onSelect: (value: T) => void;
    readonly onClose: () => void;
}

/**
 * Choix d'une valeur dans une liste (ex. décalage horaire des charges programmées, thème) :
 * des lignes regroupées dans une carte, comme les réglages ; une coche marque la valeur choisie.
 */
function ChoiceModal<T>({ visible, title, choices, selected, onSelect, onClose }: Props<T>): React.JSX.Element {
    const colours = useSurfaceColours();

    return (
        <ModalScreen visible={visible} title={title} onClose={onClose}>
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
        </ModalScreen>
    );
}

const styles = StyleSheet.create({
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
});

export default ChoiceModal;
