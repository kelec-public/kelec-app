import { StyleSheet, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../screen/Common/CustomText";
import { formatNumberWithLeadingZero } from "../../../lib/graphics/utils";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerM, spacerS } from "../../kelec-model/view/Spacers";
import { subTitle3 } from "../../kelec-model/view/Titles";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { BeforeAfter, ImportSummary } from "../models/ImportPreview";

type Labels = {
    title: string;
    charges: string;
    energy: string;
    time: string;
    /** Textes déjà traduits et remplis, absents s'il n'y a rien à signaler. */
    alreadyKnown?: string;
    rejected?: string;
    manualCosts?: string;
    corrections?: string;
};

type Props = {
    readonly summary: ImportSummary;
    readonly labels: Labels;
};

const formatMinutes = (minutes: number): string =>
    `${Math.floor(minutes / 60)}h${formatNumberWithLeadingZero(minutes % 60)}`;

type RowProps = {
    readonly testID: string;
    readonly icon: string;
    readonly label: string;
    readonly values: BeforeAfter;
    readonly format?: (value: number) => string;
    readonly unit?: string;
};

/** Une ligne « avant → après », avec le nombre ajouté en badge. */
function PreviewRow({ testID, icon, label, values, format = String, unit }: RowProps): React.JSX.Element {
    const colours = useSurfaceColours();
    const added = values.after - values.before;

    return (
        <View style={styles.row} testID={testID}>
            <View style={[styles.iconCircle, { backgroundColor: colours.surface }]}>
                <Icon name={icon} size={20} color={colours.text} />
            </View>
            <View style={styles.rowText}>
                <Text style={[subTitle3, { color: colours.secondaryText }]}>{label}</Text>
                <View style={styles.values}>
                    <Text style={[styles.value, { color: colours.secondaryText }]} testID={`${testID}Before`}>{format(values.before)}</Text>
                    <Icon name="arrow-forward" size={14} color={colours.secondaryText} />
                    <Text style={[styles.value, styles.after, { color: colours.text }]} testID={`${testID}After`}>{format(values.after)}</Text>
                    {unit && <Text style={[styles.unit, { color: colours.secondaryText }]}>{unit}</Text>}
                </View>
            </View>
            {added > 0 && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>+{format(parseFloat(added.toFixed(2)))}</Text>
                </View>
            )}
        </View>
    );
}

/** Aperçu de l'import : totaux de l'historique avant / après, lignes déjà présentes ou ignorées, prix saisis repris. */
function ImportPreviewSection({ summary, labels }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const note = [styles.note, { color: colours.secondaryText }];
    return (
        <View style={styles.container} testID="importPreview">
            <Text style={[surfaces.sectionTitle, { color: colours.text }]}>{labels.title}</Text>
            <View style={[styles.card, { backgroundColor: colours.card }]}>
                <PreviewRow testID="importPreviewCharges" icon="ev-station" label={labels.charges} values={summary.charges} />
                <PreviewRow testID="importPreviewEnergy" icon="bolt" label={labels.energy} values={summary.energyKwh} unit="kWh" />
                <PreviewRow testID="importPreviewTime" icon="hourglass-empty" label={labels.time} values={summary.minutes} format={formatMinutes} />
            </View>
            {!!labels.alreadyKnown && <Text style={note} testID="importPreviewAlreadyKnown">{labels.alreadyKnown}</Text>}
            {!!labels.rejected && <Text style={note} testID="importPreviewRejected">{labels.rejected}</Text>}
            {!!labels.manualCosts && <Text style={note} testID="importPreviewManualCosts">{labels.manualCosts}</Text>}
            {!!labels.corrections && <Text style={note} testID="importPreviewCorrections">{labels.corrections}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: 10,
    },
    card: {
        ...surfaces.card,
        gap: cardSpacing.gap,
        padding: cardSpacing.inset,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
    },
    iconCircle: {
        width: 40,
        height: 40,
        ...surfaces.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rowText: {
        flex: 1,
        gap: 2,
    },
    values: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS,
    },
    value: {
        fontSize: 18,
    },
    after: {
        fontWeight: '600',
    },
    unit: {
        fontSize: 14,
    },
    badge: {
        backgroundColor: PRIMARY_COLOUR,
        ...surfaces.pill,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    badgeText: {
        fontSize: 12,
        fontWeight: '500',
        color: 'black',
    },
    note: {
        fontSize: 13,
    },
});

export default ImportPreviewSection;
