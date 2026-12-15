import { surfaces } from "../../../kelec-model/view/surfaces";
import { Pressable, StyleSheet, View } from "react-native";
import { useContext } from "react";
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import ChargesMonthView from "../../../../lib/appPreferences/interface/chargesMonthView";
import { useHistoryColours } from "../historyColours";

type Props = {
    readonly view: ChargesMonthView;
    readonly onChange: (view: ChargesMonthView) => void;
}

const OPTIONS: { view: ChargesMonthView; labelKey: string; testID: string }[] = [
    { view: 'calendar', labelKey: 'calendarView', testID: 'monthCalendarViewButton' },
    { view: 'list', labelKey: 'listView', testID: 'monthListViewButton' },
];

/** Choix « Vue calendrier » / « Vue liste » d'un mois déplié. */
function ChargeMonthViewToggle({ view, onChange }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);

    return (
        <View style={[surfaces.segments, { backgroundColor: colours.surface }]}>
            {OPTIONS.map(option => {
                const selected = option.view === view;
                return (
                    <Pressable
                        key={option.view}
                        testID={option.testID}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => onChange(option.view)}
                        style={[surfaces.segment, selected && [surfaces.selected, { backgroundColor: colours.selected }]]}
                    >
                        <Text style={[styles.label, { color: selected ? colours.text : colours.secondaryText }]}>
                            {languageHandler.getTranslation(option.labelKey)}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    label: {
        textAlign: 'center',
        fontSize: 13,
    },
});

export default ChargeMonthViewToggle;
