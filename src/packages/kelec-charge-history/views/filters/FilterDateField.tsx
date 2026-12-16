import { useState } from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import Text from "../../../../screen/Common/CustomText";
import { subTitle2, textBody } from "../../../kelec-model/view/Titles";
import { formatFilterDate } from "../../services/chargesFilters";
import { filterStyles, useFilterColours } from "./filterStyles";

type Props = {
    readonly label: string;
    readonly value?: Date;
    readonly onChange: (date: Date) => void;
    /** Suffixe du testID du bouton (`dateButton<testIDSuffix>`). */
    readonly testIDSuffix: string;
}

/** Champ date de la feuille des filtres : libellé, puis un bloc avec la date (ou un exemple vide) et une icône calendrier. */
function FilterDateField({ label, value, onChange, testIDSuffix }: Props): React.JSX.Element {
    const colours = useFilterColours();
    const [iosPickerVisible, setIosPickerVisible] = useState(false);

    const open = () => {
        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({
                value: value ?? new Date(),
                mode: 'date',
                onValueChange: (_, selectedDate) => onChange(selectedDate),
            });
        } else {
            setIosPickerVisible(true);
        }
    };

    return (
        <View style={filterStyles.column}>
            <Text style={[subTitle2, { color: colours.secondaryText }]}>{label}</Text>
            <TouchableOpacity
                onPress={open}
                testID={"dateButton" + testIDSuffix}
                accessibilityRole="button"
                accessibilityLabel={label}
                style={[filterStyles.inputBox, styles.dateBox, { backgroundColor: colours.surface }]}
            >
                <Text style={[textBody, styles.date, { color: value ? colours.text : colours.placeholder }]}>
                    {formatFilterDate(value) ?? "--/--/----"}
                </Text>
                <Icon name="calendar-today" size={18} color={colours.secondaryText} />
            </TouchableOpacity>
            {iosPickerVisible && (
                <DateTimePicker
                    value={value ?? new Date()}
                    mode="date"
                    display="default"
                    onValueChange={(_, selectedDate) => {
                        onChange(selectedDate);
                        setIosPickerVisible(false);
                    }}
                    onDismiss={() => setIosPickerVisible(false)}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    dateBox: {
        justifyContent: 'space-between',
    },
    date: {
        flexShrink: 1,
    },
});

export default FilterDateField;
