import { surfaces } from "../../../kelec-model/view/surfaces";
import { StyleSheet, TextInput, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../../screen/Common/CustomText";
import { PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2, subTitle3, textBody } from "../../../kelec-model/view/Titles";
import { useHistoryColours } from "../historyColours";

type Props = {
    /** Libellé déjà traduit. */
    readonly label: string;
    /** Ligne grise sous le libellé (ex. valeur de la voiture). */
    readonly caption?: string;
    /** Valeur différente de celle de la voiture : pastille et bouton pour y revenir. */
    readonly isChanged?: boolean;
    readonly onReset?: () => void;
    readonly resetTestID?: string;
    /** Champ sous le libellé plutôt qu'à droite (date et heure). */
    readonly stacked?: boolean;
    /** Champ à droite : `NumberInput`, `DateTimeField`… */
    readonly children: React.ReactNode;
};

/** Ligne du mode édition : libellé (et pastille si la valeur diffère de la voiture), champ, et retour à la valeur de la voiture. */
export function EditRow({ label, caption, isChanged = false, onReset, resetTestID, stacked = false, children }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const reset = isChanged && onReset && (
        <TouchableOpacity testID={resetTestID} hitSlop={8} onPress={onReset} accessibilityRole="button">
            <Icon name="undo" size={18} color={colours.secondaryText} />
        </TouchableOpacity>
    );
    const texts = (
        <View style={styles.texts}>
            <View style={styles.labelRow}>
                <Text style={[textBody, { color: colours.text }]}>{label}</Text>
                {isChanged && <View testID={resetTestID && resetTestID + 'Dot'} style={styles.dot} />}
            </View>
            {!!caption && <Text style={[subTitle3, { color: colours.secondaryText }]}>{caption}</Text>}
        </View>
    );

    if (stacked) {
        return (
            <View style={styles.stacked}>
                <View style={styles.row}>
                    {texts}
                    {reset}
                </View>
                {children}
            </View>
        );
    }
    return (
        <View style={styles.row}>
            {texts}
            {children}
            {reset}
        </View>
    );
}

type InputProps = {
    readonly value: string;
    readonly onChangeText: (text: string) => void;
    readonly unit: string;
    readonly testID: string;
};

/** Nombre aligné à droite, avec son unité. */
export function NumberInput({ value, onChangeText, unit, testID }: InputProps): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View style={[styles.input, { backgroundColor: colours.surface }]}>
            <TextInput
                testID={testID}
                value={value}
                onChangeText={onChangeText}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colours.placeholder}
                style={[textBody, styles.inputText, { color: colours.text }]}
            />
            <Text style={[subTitle2, { color: colours.secondaryText }]}>{unit}</Text>
        </View>
    );
}

const DOT = 7;

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
        minHeight: 44,
    },
    stacked: {
        gap: spacerS,
    },
    texts: {
        flex: 1,
        gap: 2,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS,
    },
    dot: {
        width: DOT,
        height: DOT,
        borderRadius: DOT / 2,
        backgroundColor: PRIMARY_COLOUR,
    },
    input: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        ...surfaces.inset,
        paddingHorizontal: spacerM,
        minWidth: 110,
    },
    inputText: {
        flex: 1,
        minHeight: 40,
        textAlign: 'right',
    },
});
