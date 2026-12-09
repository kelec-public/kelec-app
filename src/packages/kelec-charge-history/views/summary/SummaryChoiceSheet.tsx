import { ScrollView, StyleSheet } from "react-native";
import { useTheme } from '@react-navigation/native';
import BottomSheet from "../../../../screen/Common/bottomSheet/BottomSheet";
import Button from '../../../kelec-model/view/Button';

type Choice<T> = {
    value: T;
    label: string;
};

type Props<T> = {
    readonly title: string;
    readonly testID: string;
    readonly visible: boolean;
    readonly onClose: () => void;
    readonly choices: Choice<T>[];
    readonly selected: T;
    /** Choix touché : la feuille se ferme ensuite. */
    readonly onSelect: (value: T) => void;
}

/** Feuille de choix du bilan annuel (donnée affichée, année) : le choix actuel est mis en avant. */
function SummaryChoiceSheet<T extends string | number>({ title, testID, visible, onClose, choices, selected, onSelect }: Props<T>): React.JSX.Element {
    const theme = useTheme();

    return (
        <BottomSheet title={title} testID={testID} visible={visible} onClose={onClose}>
            {/* contenu monté seulement à l'ouverture */}
            {visible && (
                <ScrollView contentContainerStyle={styles.choices} showsVerticalScrollIndicator={false}>
                    {choices.map(choice => (
                        <Button
                            key={choice.value}
                            testID={`${testID}Choice${choice.value}`}
                            text={choice.label}
                            buttonStyle={choice.value === selected ? theme.buttons.primary : theme.buttons.neutral}
                            onPress={() => {
                                onSelect(choice.value);
                                onClose();
                            }}
                        />
                    ))}
                </ScrollView>
            )}
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    choices: {
        marginTop: 10,
        gap: 10,
    },
});

export default SummaryChoiceSheet;
