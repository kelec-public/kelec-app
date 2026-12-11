import { useContext } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from '@react-navigation/native';
import Icon from "react-native-vector-icons/MaterialIcons";
import MainContext from "../../../../lib/Contexts/MainContext";
import Text from "../../../../screen/Common/CustomText";
import Button from "../../../kelec-model/view/Button";
import { spacerL, spacerM, spacerS, spacerXXL } from "../../../kelec-model/view/Spacers";
import { subTitle3 } from "../../../kelec-model/view/Titles";
import { useChargeEditor } from "../../controllers/useChargeEditor";
import { CurrentTypeChoice } from "../../services/chargeEditDraft";
import { useHistoryColours } from "../historyColours";
import DateTimeField from "./DateTimeField";
import DetailCard from "./DetailCard";
import { EditRow, NumberInput } from "./EditRow";

type Props = {
    readonly chargeStartDate: string;
    /** Après l'enregistrement ou le retour aux données de la voiture : retour au détail. */
    readonly onDone: () => void;
};

const FOOTER_EDGES: Edge[] = Platform.OS === 'ios' ? ['bottom'] : [];

/**
 * Mode édition du détail d'une charge : seuls les champs qui n'identifient pas la charge sont modifiables.
 * Le début reste affiché mais grisé : c'est lui qui retrouve la charge (synchro, import, prix saisi).
 */
function ChargeEditView({ chargeStartDate, onDone }: Props): React.JSX.Element | null {
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler, appPreferences } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const language = languageHandler.getLanguage();
    const editor = useChargeEditor(chargeStartDate, onDone);
    const { stored, draft, storedDraft, update } = editor;
    if (!stored || !draft || !storedDraft) return null;

    const numberRow = (
        key: 'startLevel' | 'endLevel' | 'energy' | 'mileage' | 'v2gDischarged',
        label: string,
        unit: string,
    ) => (
        <EditRow
            label={label}
            isChanged={draft[key] !== storedDraft[key]}
            onReset={() => update({ [key]: storedDraft[key] })}
            resetTestID={'resetEdit' + key}
        >
            <NumberInput testID={'editInput' + key} value={draft[key]} onChangeText={text => update({ [key]: text })} unit={unit} />
        </EditRow>
    );

    // une seule ligne : « Auto · AC » (le type détecté d'après la puissance)
    const autoLabel = `${t("currentTypeAuto")} · ${editor.autoIsDC ? 'DC' : 'AC'}`;
    const typeChoices: { value: CurrentTypeChoice; label: string }[] = [
        { value: 'auto', label: autoLabel },
        { value: 'AC', label: 'AC' },
        { value: 'DC', label: 'DC' },
    ];

    return (
        <>
            <ScrollView
                testID="chargeEditView"
                contentInsetAdjustmentBehavior="automatic"
                automaticallyAdjustKeyboardInsets
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.content}
            >
                <DetailCard>
                    <EditRow label={t("chargeStart")} caption={t("chargeStartNotEditable")} stacked>
                        <View style={styles.locked}>
                            <Icon name="lock" size={14} color={colours.secondaryText} />
                            <DateTimeField value={stored.getStartDate()} onChange={() => { }} language={language} testID="editStart" disabled />
                        </View>
                    </EditRow>
                    <View style={[styles.separator, { backgroundColor: colours.separator }]} />
                    <EditRow
                        label={t("chargeEnd")}
                        isChanged={draft.endDate.getTime() !== storedDraft.endDate.getTime()}
                        onReset={() => update({ endDate: storedDraft.endDate })}
                        resetTestID="resetEditendDate"
                        stacked
                    >
                        <DateTimeField value={draft.endDate} onChange={endDate => update({ endDate })} language={language} testID="editEnd" />
                    </EditRow>
                </DetailCard>

                <DetailCard>
                    {numberRow('startLevel', t("startLevel"), '%')}
                    {numberRow('endLevel', t("endLevel"), '%')}
                    {numberRow('energy', t("summaryEnergy"), 'kWh')}
                    {stored.isV2G && numberRow('v2gDischarged', t("v2gEnergyReturned"), 'kWh')}
                    {numberRow('mileage', t("mileageAtChargeStart"), appPreferences.distanceUnits)}
                </DetailCard>

                <DetailCard>
                    <Text style={[subTitle3, { color: colours.secondaryText }]}>{t("currentTypeLabel")}</Text>
                    <View style={[styles.segments, { backgroundColor: colours.surface }]}>
                        {typeChoices.map(choice => {
                            const selected = draft.currentType === choice.value;
                            return (
                                <Pressable
                                    key={choice.value}
                                    testID={'currentType' + choice.value}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected }}
                                    onPress={() => update({ currentType: choice.value })}
                                    style={[
                                        styles.segment,
                                        choice.value === 'auto' && styles.autoSegment,
                                        selected && [styles.segmentSelected, { backgroundColor: colours.segmentSelected }],
                                    ]}
                                >
                                    <Text
                                        style={[subTitle3, { color: colours.text }, !selected && styles.idle]}
                                        numberOfLines={1}
                                        adjustsFontSizeToFit
                                    >
                                        {choice.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </DetailCard>

                {editor.isEdited && (
                    <Button
                        testID="resetChargeEditsButton"
                        buttonStyle={theme.buttons.neutral}
                        text={t("resetChargeEdits")}
                        icon="restore"
                        iconPosition="start"
                        onPress={editor.resetAll}
                    />
                )}
            </ScrollView>
            <SafeAreaView edges={FOOTER_EDGES} style={styles.footer}>
                <Button testID="saveChargeEditButton" text={t("saveChargeEdits")} onPress={editor.save} />
            </SafeAreaView>
        </>
    );
}

const styles = StyleSheet.create({
    content: {
        padding: spacerL,
        paddingBottom: spacerXXL,
        gap: spacerM,
    },
    locked: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS,
    },
    separator: {
        height: 1,
    },
    segments: {
        flexDirection: 'row',
        borderRadius: spacerS,
        padding: 2,
    },
    segment: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 34,
        borderRadius: spacerS,
        paddingHorizontal: spacerS,
    },
    // le libellé « Auto · AC » est plus long que « AC » / « DC »
    autoSegment: {
        flex: 1.6,
    },
    segmentSelected: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 2,
    },
    idle: {
        opacity: 0.6,
    },
    footer: {
        paddingHorizontal: spacerL,
        paddingVertical: spacerM,
    },
});

export default ChargeEditView;
