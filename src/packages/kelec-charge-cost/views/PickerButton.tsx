import { useState } from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../screen/Common/CustomText";
import { spacerL, spacerM, spacerS } from "../../kelec-model/view/Spacers";
import { textBody } from "../../kelec-model/view/Titles";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";

type Props = {
    readonly mode: 'date' | 'time';
    readonly value: Date;
    /** Valeur affichée, déjà formatée. */
    readonly label: string;
    readonly onChange: (value: Date) => void;
    readonly testID: string;
    /** Bouton posé sur un bloc interne (`colours.surface`) plutôt que sur une carte. */
    readonly onSurface?: boolean;
};

/** Date ou heure : bouton qui ouvre le sélecteur du système. */
function PickerButton({ mode, value, label, onChange, testID, onSurface = false }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const [isPickerVisible, setIsPickerVisible] = useState(false);

    const open = () => {
        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({
                value,
                mode,
                is24Hour: true,
                onValueChange: (_, selected) => onChange(selected),
            });
        } else {
            setIsPickerVisible(true);
        }
    };

    return (
        <View>
            <TouchableOpacity testID={testID} onPress={open} style={[styles.button, { backgroundColor: onSurface ? colours.card : colours.surface }]}>
                <Text style={[textBody, { color: colours.text }]}>{label}</Text>
                {mode === 'date' && <Icon name="expand-more" size={spacerL} color={colours.secondaryText} />}
            </TouchableOpacity>
            {isPickerVisible && (
                <DateTimePicker
                    value={value}
                    mode={mode}
                    is24Hour
                    onValueChange={(_, selected) => {
                        onChange(selected);
                        setIsPickerVisible(false);
                    }}
                    onDismiss={() => setIsPickerVisible(false)}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS,
        ...surfaces.pill,
        paddingVertical: spacerM,
        paddingHorizontal: spacerL,
    },
});

export default PickerButton;
