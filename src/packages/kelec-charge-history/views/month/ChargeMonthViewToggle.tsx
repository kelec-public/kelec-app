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
        <View style={[styles.container, { backgroundColor: colours.segment }]}>
            {OPTIONS.map(option => {
                const selected = option.view === view;
                return (
                    <Pressable
                        key={option.view}
                        testID={option.testID}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => onChange(option.view)}
                        style={[styles.option, selected && [styles.selected, { backgroundColor: colours.segmentSelected }]]}
                    >
                        <Text style={[styles.label, { color: colours.text, opacity: selected ? 1 : 0.6 }]}>
                            {languageHandler.getTranslation(option.labelKey)}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        borderRadius: 3,
        padding: 2,
    },
    option: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        height: 23,
        borderRadius: 3,
    },
    selected: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.25,
        shadowRadius: 3,
        elevation: 2,
    },
    label: {
        fontSize: 12,
    },
});

export default ChargeMonthViewToggle;
