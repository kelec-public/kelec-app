import { LayoutAnimation, StyleSheet, View, useColorScheme } from "react-native";
import { useCallback, useContext, useMemo, memo, useState } from "react";
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import ChargesMonthView from "../../../../lib/appPreferences/interface/chargesMonthView";
import { WHITE_COLOUR } from "../../../kelec-model/lib/colours";
import { ChargeMonth } from "../../models/ChargeMonth";
import { getChargesOfDay, getMonthDays } from "../../services/chargeMonths";
import { useChargesHistory } from "../../controllers/ChargesHistoryProvider";
import { useChargesMonthView } from "../../controllers/useChargesMonthView";
import { useHistoryColours } from "../historyColours";
import ChargeCard from "../ChargeCard";
import ChargeMonthHeader, { MONTH_TOGGLE_DURATION } from "./ChargeMonthHeader";
import ChargeMonthViewToggle from "./ChargeMonthViewToggle";
import ChargeMonthCalendar from "./ChargeMonthCalendar";
import ChargeMonthBars from "./ChargeMonthBars";

type Props = {
    readonly month: ChargeMonth;
    /** État tenu par l'écran : le premier mois est déplié, une barre du bilan ne déplie que son mois. */
    readonly expanded: boolean;
    readonly onToggle: (monthYear: string) => void;
}

/**
 * Un mois de l'historique, dans une carte : en-tête (replie / déplie), puis vue calendrier ou barres par jour,
 * et la liste des charges. En vue calendrier, toucher un jour ne garde que ses charges ; le retoucher les remet toutes.
 */
function ChargeMonthSection({ month, expanded, onToggle }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const { dcThresholdKw } = useChargesHistory();
    const { view, setView } = useChargesMonthView();

    // jour sélectionné dans le calendrier (aucun par défaut)
    const [selectedDay, setSelectedDay] = useState<number | null>(null);

    const days = useMemo(() => getMonthDays(month, new Date(), dcThresholdKw), [month, dcThresholdKw]);
    const isCalendar = view === 'calendar';
    const charges = isCalendar && selectedDay !== null ? getChargesOfDay(month, selectedDay) : month.charges;

    const toggleDay = useCallback((day: number) => {
        setSelectedDay(current => current === day ? null : day);
    }, []);

    const changeView = useCallback((next: ChargesMonthView) => {
        setSelectedDay(null);
        setView(next);
    }, [setView]);

    // le contenu apparaît (ou disparaît) en fondu pendant que la carte s'agrandit, et les mois suivants glissent
    const toggleExpanded = useCallback(() => {
        LayoutAnimation.configureNext(LayoutAnimation.create(
            MONTH_TOGGLE_DURATION,
            LayoutAnimation.Types.easeInEaseOut,
            LayoutAnimation.Properties.opacity,
        ));
        onToggle(month.monthYear);
    }, [onToggle, month.monthYear]);

    const separatorStyle = [styles.separator, { backgroundColor: colours.border }];

    return (
        <View style={[styles.card, { backgroundColor: WHITE_COLOUR(isDarkMode), borderColor: colours.border }]}>
            <ChargeMonthHeader month={month} expanded={expanded} onToggle={toggleExpanded} />
            {expanded && (
                <>
                    <View style={separatorStyle} />
                    <View style={styles.content}>
                        <ChargeMonthViewToggle view={view} onChange={changeView} />
                        {isCalendar
                            ? <ChargeMonthCalendar month={month} days={days} selectedDay={selectedDay} onPressDay={toggleDay} />
                            : <ChargeMonthBars days={days} />}
                        <Text style={[styles.listTitle, { color: colours.text }]}>{languageHandler.getTranslation("chargesList")}</Text>
                    </View>
                    {charges.map((charge, index) => (
                        <View key={charge.getStartDate().toISOString()}>
                            <ChargeCard charge={charge} />
                            {index !== charges.length - 1 && <View style={[separatorStyle, styles.chargeSeparator]} />}
                        </View>
                    ))}
                </>
            )}
        </View>
    )
};

const styles = StyleSheet.create({
    card: {
        marginHorizontal: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderRadius: 2,
        overflow: 'hidden',
    },
    separator: {
        height: 1,
    },
    content: {
        paddingHorizontal: 19,
        paddingTop: 14,
        gap: 14,
    },
    listTitle: {
        fontSize: 12,
        marginTop: 13,
    },
    chargeSeparator: {
        marginHorizontal: 21,
    },
});

export default memo(ChargeMonthSection);
