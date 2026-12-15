import { Keyboard, Pressable, StyleSheet, TextInput, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { ComponentRef, useContext, useRef, useState } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import { fontFamilyBold, fontWeightBold } from "../../kelec-model/lib/fonts";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { TFA_CODE_LENGTH } from "../controllers/useTfaFlow";

type Props = {
    email: string;
    onChangeCode: (code: string) => void;
}

const TfaCodeView = ({ email, onChangeCode }: Props) => {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);

    const [userInputCode, setUserInputCode] = useState<string>('');

    const inputRef = useRef<ComponentRef<typeof TextInput>>(null);


    const handleCodeChange = (text: string) => {
        const cleaned = text.replace(/\D/g, "").slice(0, TFA_CODE_LENGTH);
        setUserInputCode(cleaned);
        onChangeCode(cleaned);

        if (cleaned.length === TFA_CODE_LENGTH) {
            Keyboard.dismiss();
        }
    }


    const renderInputBoxes = () =>
        Array.from({ length: TFA_CODE_LENGTH }, (_, i) => {
            const isFilled = i < userInputCode.length;
            const isActive = i === userInputCode.length;
            return (
                <View
                    key={i}
                    style={[
                        styles.inputBox,
                        { backgroundColor: isFilled ? colours.card : colours.surface, borderColor: isFilled ? colours.border : colours.surface },
                        isActive && styles.activeInputBox
                    ]}
                >
                    <Text style={[styles.inputText, { color: isFilled ? colours.text : colours.secondaryText }]}>
                        {userInputCode[i] ?? "·"}
                    </Text>
                </View>
            )
        });

    return (
        <Pressable style={[styles.container, { backgroundColor: colours.card }]} onPress={() => inputRef.current?.focus()}>

            {/* input réel masqué */}
            <TextInput
                ref={inputRef}
                value={userInputCode}
                onChangeText={handleCodeChange}
                keyboardType="number-pad"
                maxLength={TFA_CODE_LENGTH}
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                style={styles.hiddenInput}
                caretHidden
                testID="tfaCodeInput"
            />
            <Text style={[styles.mainTitle, { color: colours.text }]}>{languageHandler.getTranslation("aCodeHasBeenSentToYourEmail")}</Text>
            <Text style={{ color: colours.secondaryText }}>{email}</Text>
            <View style={styles.inputBoxes}>{renderInputBoxes()}</View>
        </Pressable>
    )
};

const styles = StyleSheet.create({
    container: {
        ...surfaces.card,
        padding: cardSpacing.inset,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10
    },
    mainTitle: {
        fontSize: 20,
        textAlign: 'center',
        fontWeight: fontWeightBold,
        fontFamily: fontFamilyBold
    },
    inputBox: {
        ...surfaces.inset,
        flex: 1,
        maxWidth: 52,
        minHeight: 54,
        borderWidth: 1.5,
        alignItems: "center",
        justifyContent: "center",
    },
    activeInputBox: {
        borderColor: PRIMARY_COLOUR,
    },
    inputText: {
        fontSize: 22,
        fontWeight: fontWeightBold,
        fontFamily: fontFamilyBold,
    },
    hiddenInput: {
        position: "absolute",
        opacity: 0,
        width: 1,
        height: 1,
    },
    inputBoxes: {
        flexDirection: "row",
        width: '100%',
        justifyContent: 'center',
        gap: 6,
    },

});

export default TfaCodeView;