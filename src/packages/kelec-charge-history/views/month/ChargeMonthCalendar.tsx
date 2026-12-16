import { Pressable, StyleSheet, View } from "react-native";
import { useContext, useMemo } from "react";
import { useTheme } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { ChargeMonth, ChargeMonthDay } from "../../models/ChargeMonth";
import { getCalendarWeeks } from "../../services/chargeMonths";
import { useHistoryColours } from "../historyColours";
import { useCardScale, useScaledStyles } from "../cardScale";

type Props = {
    readonly month: ChargeMonth;
    readonly days: ChargeMonthDay[];
    /** Jour sélectionné (1-31) : la liste du mois ne montre que ses charges. */
    readonly selectedDay: number | null;
    readonly onPressDay: (day: number) => void;
}

/** Noms courts des jours, du lundi au dimanche, dans la langue de l'app (« Lun. », « Mar. »…). */
const getWeekdayLabels = (language: string): string[] =>
    // le 1er janvier 2024 est un lundi
    Array.from({ length: 7 }, (_, index) => {
        const label = new Date(2024, 0, 1 + index).toLocaleDateString(language, { weekday: 'short' });
        return label.charAt(0).toUpperCase() + label.slice(1);
    });

/**
 * Calendrier d'un mois, du lundi au dimanche. Un éclair sous les jours avec une charge
 * (bleu si l'un d'eux est DC et que la préférence « mettre en évidence les charges DC » est active).
 * Aujourd'hui est en rouge, les jours futurs grisés. Toucher un jour avec une charge le sélectionne (cadre vert).
 */
function ChargeMonthCalendar({ month, days, selectedDay, onPressDay }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler, appPreferences } = useContext(MainContext);

    const { size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);
    // la case d'un jour grandit avec les textes, sans dépasser sa colonne
    const dayBox = { width: scaled(DAY_WIDTH), minHeight: scaled(DAY_HEIGHT) };
    const weekdays = useMemo(() => getWeekdayLabels(languageHandler.getLanguage()), [languageHandler]);
    const weeks = useMemo(() => getCalendarWeeks(month, days), [month, days]);

    const renderDay = (day: ChargeMonthDay | null, index: number) => {
        if (!day) return <View key={'empty' + index} style={styles.cell} />;

        const selected = day.day === selectedDay;
        const boltColour = appPreferences.highlightDCCharges && day.hasDCCharge ? theme.colors.chargeStart : theme.colors.chargeAdded;
        return (
            <View key={day.day} style={styles.cell}>
                <Pressable
                    testID={'calendarDay' + day.day}
                    accessibilityRole="button"
                    // seuls les jours avec une charge sont sélectionnables (les jours futurs n'en ont pas)
                    accessibilityState={{ selected, disabled: !day.hasCharge }}
                    disabled={!day.hasCharge}
                    onPress={() => onPressDay(day.day)}
                    style={[styles.day, dayBox, selected && { borderColor: theme.colors.chargeAdded, backgroundColor: colours.surface }]}
                >
                    <Text style={[
                        scaledStyles.dayNumber,
                        { color: day.isToday ? colours.today : colours.text }, day.isFuture && styles.future,
                    ]}>
                        {day.day}
                    </Text>
                    {day.hasCharge
                        ? <Icon testID={'calendarDayCharge' + day.day} name="bolt" size={scaled(10)} color={boltColour} />
                        : <View style={{ height: scaled(10) }} />}
                </Pressable>
            </View>
        );
    };

    return (
        <View testID="monthCalendar" style={styles.container}>
            <View style={styles.week}>
                {weekdays.map(label => (
                    <View key={label} style={styles.cell}>
                        <Text style={[scaledStyles.weekday, { color: colours.secondaryText }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
                    </View>
                ))}
            </View>
            {weeks.map((week, weekIndex) => (
                // une semaine a toujours au moins un jour du mois : son premier jour l'identifie
                <View key={week.find(day => day !== null)?.day} style={styles.week}>
                    {week.map((day, index) => renderDay(day, weekIndex * 7 + index))}
                </View>
            ))}
        </View>
    );
}

const DAY_WIDTH = 34;
const DAY_HEIGHT = 38;

const styles = StyleSheet.create({
    future: {
        opacity: 0.2,
    },
    container: {
        gap: 4,
    },
    week: {
        flexDirection: 'row',
    },
    cell: {
        flex: 1,
        alignItems: 'center',
    },
    weekday: {
        fontSize: 12,
    },
    day: {
        maxWidth: '100%',
        alignItems: 'center',
        paddingTop: 3,
        gap: 2,
        borderWidth: 1,
        borderColor: 'transparent',
        borderRadius: 10,
    },
    dayNumber: {
        fontSize: 14,
    },
});

export default ChargeMonthCalendar;
