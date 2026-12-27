import { useContext, useRef } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import { BLUE_ONE, PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerL, spacerM, spacerS, spacerXL } from "../../kelec-model/view/Spacers";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { subTitle2, textBody } from "../../kelec-model/view/Titles";
import { minutesOfDay, OffPeakSlot, slotDays, timeOfDayFromDate, withDays } from "../models/Tariff";
import { DEFAULT_OFF_PEAK_SLOT, DEFAULT_SUPER_OFF_PEAK_SLOT } from "../models/tariffDraft";
import { dayCoverages, formatDays, formatDuration, weeklyMinutes, rangesMinutes } from "../services/offPeakSummary";
import PickerButton from "./PickerButton";
import OffPeakTimeline from "./OffPeakTimeline";
import DayPicker from "./DayPicker";
import SectionCard from "./SectionCard";

type Props = {
    readonly kind: 'offPeak' | 'superOffPeak';
    readonly slots: OffPeakSlot[];
    readonly excluded?: OffPeakSlot[];
    readonly onChange: (slots: OffPeakSlot[]) => void;
};

/** « 22:00 » → aujourd'hui à 22:00, pour le sélecteur d'heure. */
function timeAsDate(time: string): Date {
    const minutes = minutesOfDay(time);
    const date = new Date();
    date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    return date;
}

function OffPeakSlotsEditor({ kind, slots, excluded, onChange }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const isSuper = kind === 'superOffPeak';
    const colour = isSuper ? BLUE_ONE : PRIMARY_COLOUR;
    const defaultSlot = isSuper ? DEFAULT_SUPER_OFF_PEAK_SLOT : DEFAULT_OFF_PEAK_SLOT;
    const slotId = isSuper ? 'superSlot' : 'slot';

    // Clés stables des lignes de plages (les plages n'ont pas d'identifiant) : une par plage, retirée avec elle.
    const slotKeys = useRef<number[]>([]);
    const nextSlotKey = useRef(0);
    while (slotKeys.current.length < slots.length) slotKeys.current.push(nextSlotKey.current++);
    const removeSlot = (index: number) => {
        slotKeys.current.splice(index, 1);
        onChange(slots.filter((_, i) => i !== index));
    };

    const updateSlot = (index: number, update: (slot: OffPeakSlot) => OffPeakSlot) => {
        onChange(slots.map((slot, i) => i === index ? update(slot) : slot));
    };

    // une frise par groupe de jours quand les heures creuses changent selon le jour (jours du calendrier :
    // le matin d'une plage qui passe minuit est sur la frise du lendemain)
    const schedules = dayCoverages(slots, excluded);
    const sameEveryDay = schedules.length === 1;

    const timeButton = (testID: string, value: string, onTimeChange: (time: string) => void) => (
        <PickerButton
            mode="time"
            testID={testID}
            value={timeAsDate(value)}
            label={value}
            onChange={date => onTimeChange(timeOfDayFromDate(date))}
            onSurface
        />
    );

    return (
        <SectionCard>
            <View style={styles.title}>
                <Text style={[surfaces.sectionTitle, { color: colours.text }]}>{t(isSuper ? "superOffPeakPrice" : "offPeakSlots")}</Text>
                <Text style={[subTitle2, { color: colours.secondaryText }]}>
                    {sameEveryDay
                        ? t("offPeakTotalPerDay").replace('{duration}', formatDuration(rangesMinutes(schedules[0].ranges)))
                        : t("offPeakTotalPerWeek").replace('{duration}', formatDuration(weeklyMinutes(schedules)))}
                </Text>
            </View>
            {sameEveryDay ? (
                <OffPeakTimeline colour={colour} testID={kind + 'Timeline'} ranges={schedules[0].ranges} />
            ) : (
                <View style={styles.schedules}>
                    {schedules.map((schedule, index) => (
                        <View key={schedule.days.join()} testID={kind + 'Schedule' + index} style={styles.schedule}>
                            <View style={styles.scheduleHeader}>
                                <Text style={[subTitle2, styles.scheduleDays, { color: colours.text }]}>{formatDays(schedule.days)}</Text>
                                <Text style={[subTitle2, { color: colours.secondaryText }]}>
                                    {formatDuration(rangesMinutes(schedule.ranges))}
                                </Text>
                            </View>
                            <OffPeakTimeline
                                colour={colour}
                                testID={kind + 'Timeline' + index}
                                ranges={schedule.ranges}
                                showHours={index === schedules.length - 1}
                            />
                        </View>
                    ))}
                </View>
            )}
            {slots.map((slot, index) => (
                <View key={slotKeys.current[index]} style={[styles.slotRow, { backgroundColor: colours.surface }]}>
                    <View style={styles.slotTimes}>
                        {timeButton(slotId + 'Start' + index, slot.start, start => updateSlot(index, current => ({ ...current, start })))}
                        <Icon name="arrow-forward" size={spacerL} color={colours.secondaryText} />
                        {timeButton(slotId + 'End' + index, slot.end, end => updateSlot(index, current => ({ ...current, end })))}
                        <View style={styles.spacer} />
                        <TouchableOpacity
                            testID={(isSuper ? 'removeSuperSlot' : 'removeSlot') + index}
                            accessibilityRole="button"
                            onPress={() => removeSlot(index)}
                        >
                            <Icon name="delete-outline" size={spacerXL} color={colours.secondaryText} />
                        </TouchableOpacity>
                    </View>
                    <DayPicker
                        colour={colour}
                        testID={slotId + 'Day' + index + '-'}
                        selected={slotDays(slot)}
                        onChange={days => updateSlot(index, current => withDays(current, days))}
                    />
                </View>
            ))}
            <TouchableOpacity
                testID={isSuper ? "addSuperOffPeakSlotButton" : "addOffPeakSlotButton"}
                accessibilityRole="button"
                onPress={() => onChange([...slots, defaultSlot])}
                style={[styles.addSlot, { borderColor: colours.border }]}
            >
                <Icon name="add" size={spacerXL} color={colour} />
                <Text style={[textBody, styles.addSlotText, { color: colours.text }]}>{t(isSuper ? "addSuperOffPeakSlot" : "addOffPeakSlot")}</Text>
            </TouchableOpacity>
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    title: {
        gap: 2,
    },
    schedules: {
        gap: spacerM,
    },
    schedule: {
        gap: spacerS,
    },
    scheduleHeader: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: spacerS,
    },
    scheduleDays: {
        flexShrink: 1,
    },
    slotRow: {
        gap: spacerM,
        padding: spacerM,
        ...surfaces.inset,
    },
    slotTimes: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacerM,
    },
    spacer: {
        flex: 1,
    },
    addSlot: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacerS,
        padding: spacerM,
        borderWidth: 1,
        borderStyle: 'dashed',
        ...surfaces.inset,
    },
    addSlotText: {
        flexShrink: 1,
        textAlign: 'center',
    },
});

export default OffPeakSlotsEditor;
