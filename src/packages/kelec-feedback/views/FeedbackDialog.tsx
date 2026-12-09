import { StyleSheet, View, useColorScheme } from "react-native";
import { useContext } from "react";
import { useTheme } from '@react-navigation/native';
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import { Fonts } from "../../../../theme/typography";
import Button from "../../kelec-model/view/Button";
import Dialog from "../../kelec-model/view/Dialog";
import { BLACK_COLOUR } from "../../kelec-model/lib/colours";
import { FeedbackForm } from "../models/FeedbackForm";

type Props = {
    readonly form: FeedbackForm;
    readonly visible: boolean;
    readonly onAnswer: (choiceId: string) => void;
    readonly onClose: () => void;
}

/**
 * Fenêtre d'une question (même fenêtre que renommer une voiture) : la question, puis un bouton par choix,
 * le premier en avant. testID des boutons : `feedbackChoice<id du choix>`.
 */
function FeedbackDialog({ form, visible, onAnswer, onClose }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);

    return (
        <Dialog
            visible={visible}
            icon="message-question-outline"
            title={languageHandler.getTranslation(form.titleKey)}
            onClose={onClose}
            closeTestID="feedbackClose"
            actions={(
                <View style={styles.actions}>
                    {form.choices.map((choice, index) => (
                        <Button
                            key={choice.id}
                            testID={`feedbackChoice${choice.id}`}
                            icon={choice.icon}
                            iconPosition="start"
                            text={languageHandler.getTranslation(choice.labelKey)}
                            buttonStyle={index === 0 ? theme.buttons.primary : theme.buttons.neutral}
                            onPress={() => onAnswer(choice.id)}
                        />
                    ))}
                </View>
            )}
        >
            <Text style={[styles.question, { color: BLACK_COLOUR(isDarkMode) }]}>{languageHandler.getTranslation(form.questionKey)}</Text>
        </Dialog>
    );
}

const styles = StyleSheet.create({
    question: {
        fontFamily: Fonts.regular,
        fontSize: 14,
    },
    actions: {
        gap: 10,
    },
});

export default FeedbackDialog;
