import { useState } from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import Text from "../../../../screen/Common/CustomText";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2 } from "../../../kelec-model/view/Titles";
import { useHistoryColours } from "../historyColours";

type Props = {
    readonly value: Date;
    readonly onChange: (value: Date) => void;
    readonly language: string;
    readonly testID: string;
    readonly disabled?: boolean;
};

type Mode = 'date' | 'time';

/** Date et heure : deux boutons qui ouvrent le sélecteur du système (jour, puis heure). */
function DateTimeField({ value, onChange, language, testID, disabled = false }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const [iosMode, setIosMode] = useState<Mode | null>(null);

    const open = (mode: Mode) => {
        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({ value, mode, is24Hour: true, onValueChange: (_, selected) => onChange(selected) });
        } else {
            setIosMode(mode);
        }
    };

    const button = (mode: Mode, label: string) => (
        <TouchableOpacity
            testID={testID + mode}
            disabled={disabled}
            onPress={() => open(mode)}
            style={[styles.button, { backgroundColor: colours.surface }]}
        >
            <Text style={[subTitle2, { color: disabled ? colours.secondaryText : colours.text }]}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <View>
            <View style={styles.row}>
                {button('date', value.toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' }))}
                {button('time', value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}
            </View>
            {iosMode && (
                <DateTimePicker
                    value={value}
                    mode={iosMode}
                    is24Hour
                    onValueChange={(_, selected) => {
                        onChange(selected);
                        setIosMode(null);
                    }}
                    onDismiss={() => setIosMode(null)}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: spacerS,
    },
    button: {
        borderRadius: 999,
        paddingVertical: spacerS + 2,
        paddingHorizontal: spacerM + 2,
    },
});

export default DateTimeField;
