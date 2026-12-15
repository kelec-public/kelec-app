import { Platform, TouchableOpacity, StyleSheet, View } from "react-native";
import Text from "../../../../Common/CustomText";
import { surfaces, useSurfaceColours } from "../../../../../packages/kelec-model/view/surfaces";
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useContext, useState } from "react";
import MainContext from "../../../../../lib/Contexts/MainContext";
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

type Props = {
    readonly updateDate: (date: Date) => void;
    readonly dateValue?: Date;
    readonly placeholder: string;
}

function DatePickerField({ updateDate, dateValue, placeholder }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);

    const [datePickerVisible, setDatePickerVisible] = useState<boolean>(false);

    const getDate = (): Date | undefined => {
        return dateValue ? new Date(dateValue) : undefined;
    }

    const displayButton = (date: Date | undefined, openModal: () => {}) => {
        return (
            <TouchableOpacity
                onPress={openModal}
                testID={"dateButton" + placeholder}
            >
                <View style={[styles.field, { backgroundColor: colours.surface }]}>
                    <Text style={[styles.label, { color: colours.text }]}>
                        {date ? date.toLocaleDateString() : languageHandler.getTranslation(placeholder)}
                    </Text>
                    <Icon name="calendar-today" size={18} color={colours.secondaryText} />
                </View>
            </TouchableOpacity>
        );
    };

    const closeModal = () => {
        setDatePickerVisible(false);
    };

    return (
        <View>
            {displayButton(getDate(), async () => {
                if (Platform.OS === 'android') {
                    DateTimePickerAndroid.open({
                        value: getDate() ?? new Date(),
                        mode: 'date',
                        onValueChange: (_, selectedDate) => {
                            updateDate(selectedDate);
                        },
                    })
                }
                if (Platform.OS === 'ios') {
                    setDatePickerVisible(true)
                }

            }
            )}
            {datePickerVisible && (
                <DateTimePicker
                    value={getDate() ?? new Date()}
                    mode={"date"}
                    display="default"
                    onValueChange={(_, selectedDate) => {
                        updateDate(selectedDate);
                        closeModal();
                    }}
                    onDismiss={closeModal}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    field: {
        ...surfaces.inset,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 40,
        padding: 10,
        gap: 4,
    },
    label: { fontSize: 14, flexShrink: 1 },
});

export default DatePickerField;