import { StyleSheet, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerS } from "../../kelec-model/view/Spacers";
import { subTitle3 } from "../../kelec-model/view/Titles";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";

const DAY_MINUTES = 24 * 60;
const HOURS = ['00h', '06h', '12h', '18h', '24h'];

/** Journée de 00h à 24h, heures creuses en vert. */
function OffPeakTimeline({ ranges, testID = "offPeakTimeline", showHours = true }: {
    /** Heures creuses du jour, en minutes dans la journée (`dayCoverages`). */
    readonly ranges: [number, number][];
    readonly testID?: string;
    /** Heures sous la frise (00h … 24h) : seulement sous la dernière quand il y a une frise par groupe de jours. */
    readonly showHours?: boolean;
}): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <View testID={testID} style={styles.container}>
            <View style={[styles.bar, { backgroundColor: colours.surface }]}>
                {ranges.map(([start, end]) => (
                    <View
                        key={`${start}-${end}`}
                        style={[styles.range, { left: `${start / DAY_MINUTES * 100}%`, width: `${(end - start) / DAY_MINUTES * 100}%` }]}
                    />
                ))}
            </View>
            {showHours && (
                <View style={styles.hours}>
                    {HOURS.map(hour => <Text key={hour} style={[subTitle3, { color: colours.secondaryText }]}>{hour}</Text>)}
                </View>
            )}
        </View>
    );
}

const BAR_HEIGHT = 12;

const styles = StyleSheet.create({
    container: {
        gap: spacerS,
    },
    bar: {
        height: BAR_HEIGHT,
        ...surfaces.pill,
        overflow: 'hidden',
    },
    range: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        backgroundColor: PRIMARY_COLOUR,
    },
    hours: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
});

export default OffPeakTimeline;
